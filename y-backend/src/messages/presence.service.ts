import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { WebSocket } from 'ws';

const OFFLINE_DELAY_MS = 10_000; //Timeout na offline

@Injectable()
export class PresenceService implements OnModuleDestroy {

  private readonly sockets = new Map<string, Set<WebSocket>>();
  private readonly usernameOf = new Map<WebSocket, string>();
  private readonly announced = new Set<string>();
  private readonly offlineTimers = new Map<string, NodeJS.Timeout>();

  onModuleDestroy() {
    for (const timer of this.offlineTimers.values()) {
      clearTimeout(timer);
    }
  }

  connected(username: string, socket: WebSocket): void {
    const timer = this.offlineTimers.get(username);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.offlineTimers.delete(username);
    }

    let set = this.sockets.get(username);
    if (set === undefined) {
      set = new Set<WebSocket>();
      this.sockets.set(username, set);
    }
    set.add(socket);
    this.usernameOf.set(socket, username);

    if (!this.announced.has(username)) {
      this.announced.add(username);
      this.broadcast(username, true);
    }
  }


  disconnected(socket: WebSocket): void {
    const username = this.usernameOf.get(socket);
    if (username === undefined) {
      return; //Nigdy nie został uwierzytelniony
    }
    this.usernameOf.delete(socket);

    const set = this.sockets.get(username);
    if (set === undefined) {
      return;
    }
    set.delete(socket);
    if (set.size > 0) {
      return; //Inne urzadzenia sa online
    }
    this.sockets.delete(username);

    const timer = setTimeout(() => {
      this.offlineTimers.delete(username);
      if (!this.sockets.has(username)) {
        this.announced.delete(username);
        this.broadcast(username, false);
      }
    }, OFFLINE_DELAY_MS);
    this.offlineTimers.set(username, timer);
  }

  onlineUsernames(): string[] {
    return Array.from(this.announced);
  }

  private broadcast(username: string, online: boolean): void {
    const message = JSON.stringify({ event: 'presence', data: { username, online } });
    for (const [socket, owner] of this.usernameOf) {
      if (owner === username) {
        continue;
      }
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(message);
      }
    }
  }
}