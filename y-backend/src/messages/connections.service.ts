import { Injectable } from '@nestjs/common';
import { WebSocket } from 'ws';

@Injectable()
export class ConnectionsService {
  private readonly byDevice = new Map<string, WebSocket>(); // devicePk -> połączenie
  private readonly bySocket = new Map<WebSocket, string>(); // połączenie -> devicePk

  //Kedno urządzenie ma TYLKO jedno połączenie  a stare zamykamy.
  register(devicePk: string, socket: WebSocket): void {
    const old = this.byDevice.get(devicePk);
    this.byDevice.set(devicePk, socket);
    this.bySocket.set(socket, devicePk);

    if (old !== undefined && old !== socket) {
      old.close(4001, 'Nowe połączenie');
    }
  }


  unregister(socket: WebSocket): void {
    const devicePk = this.bySocket.get(socket);
    if (devicePk === undefined) {
      return;
    }
    this.bySocket.delete(socket);

    //Usuwane tylko gdy połączenie istnieje
    if (this.byDevice.get(devicePk) === socket) {
      this.byDevice.delete(devicePk);
    }
  }

  deviceOf(socket: WebSocket): string | undefined {
    return this.bySocket.get(socket);
  }

  isOnline(devicePk: string): boolean {
    return this.byDevice.has(devicePk);
  }

  push(devicePk: string, event: string, data: unknown): boolean {
    const socket = this.byDevice.get(devicePk);
    if (socket === undefined || socket.readyState !== WebSocket.OPEN) {
      return false;
    }
    socket.send(JSON.stringify({ event, data }));
    return true;
  }
}