import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { SkipThrottle } from '@nestjs/throttler';
import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { WebSocket } from 'ws';
import { AuthTokensRepository } from '../auth/auth.repository';
import { ConnectionsService } from './connections.service';
import { MessagesService } from './messages.service';
import { PresenceService } from './presence.service';

const AUTH_TIMEOUT_MS = 5000; //TIMEOUT AUTH_TIMEOUT_MS milisekund na wysłanie tokenu
const PING_INTERVAL_MS = 30000;

@SkipThrottle() //Skip globalnego Throttlera
@WebSocketGateway({ path: '/ws', maxPayload: 64 * 1024 })
export class MessagesGateway implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy {

  private readonly alive = new Map<WebSocket, boolean>();
  private pingTimer?: NodeJS.Timeout;

  constructor(
    private readonly tokens: AuthTokensRepository,
    private readonly messages: MessagesService,
    private readonly connections: ConnectionsService,
    private readonly presence: PresenceService,
  ) {}

  onModuleInit() {
    this.pingTimer = setInterval(() => this.checkConnections(), PING_INTERVAL_MS);
  }

  onModuleDestroy() {
    clearInterval(this.pingTimer);
  }

  private checkConnections() {
    for (const [client, isAlive] of this.alive) {
      if (!isAlive) {
        this.alive.delete(client);
        client.terminate(); //Zamykamy połączenie
        continue;
      }
      this.alive.set(client, false);
      client.ping();
    }
  }


  handleConnection(client: WebSocket) {
    this.alive.set(client, true);
    client.on('pong', () => this.alive.set(client, true));

    const timer = setTimeout(() => {
      if (this.connections.deviceOf(client) === undefined) {
        client.close(4401, 'Brak uwierzytelnienia');
      }
    }, AUTH_TIMEOUT_MS);

    client.once('close', () => clearTimeout(timer));
  }

  handleDisconnect(client: WebSocket) {
    this.alive.delete(client);
    this.connections.unregister(client);
    this.presence.disconnected(client);
  }

  @SubscribeMessage('auth')
  async auth(@ConnectedSocket() client: WebSocket, @MessageBody() data: any) {
    if (this.connections.deviceOf(client) !== undefined) {
      return; //Kuż uwierzytelniony
    }
    if (typeof data !== 'object' || data === null || typeof data.token !== 'string') {
      client.close(4401, 'Nieprawidłowy token');
      return;
    }

    //To samo sprawdzenie co w AuthGuard
    const raw = Buffer.from(data.token, 'base64url');
    const tokenHash = createHash('sha256').update(raw).digest();
    const row = await this.tokens.findActive(tokenHash);
    if (row === null) {
      client.close(4401, 'Nieprawidłowy token');
      return;
    }

    if (client.readyState !== WebSocket.OPEN) {
      return;
    }

    const devicePk = String(row.device_pk);

    this.connections.register(devicePk, client);
    this.presence.connected(row.username, client);
    this.connections.push(devicePk, 'auth', { ok: true });

    this.connections.push(devicePk, 'presence_snapshot', {
      online: this.presence.onlineUsernames(),
    });

    const backlog = await this.messages.fetch(devicePk);
    for (const message of backlog) {
      this.connections.push(devicePk, 'message', message);
    }
  }

  @SubscribeMessage('ack')
  async ack(@ConnectedSocket() client: WebSocket, @MessageBody() data: any) {
    const devicePk = this.connections.deviceOf(client);
    if (devicePk === undefined) {
      client.close(4401, 'Brak uwierzytelnienia');
      return;
    }
    await this.messages.ack(devicePk, data);
  }
}