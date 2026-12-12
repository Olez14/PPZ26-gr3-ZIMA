import { BadRequestException, ConflictException, GoneException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { DatabaseService } from '../database/database.service';
import { UsersRepository } from '../users/users.repository';
import { DevicesRepository, DeviceRow } from '../devices/devices.repository';
import { MessagesRepository, QueuedMessageRow } from './messages.repository';
import { ConnectionsService } from './connections.service';

const MAX_CIPHERTEXT = 256 * 1024; //256 KB na jedną wiadomość
const MAX_DEVICES = 10;         //TO DO: Chyba trzeba to ustawic w .env

//1 = PreKey 2 = zwykła
export interface IncomingMessage {
  deviceId: number;
  registrationId: number;
  type: number;
  content: Buffer;
}

export interface ReceivedMessage {
  id: string;
  guid: string;
  type: number;
  content: string;
  createdAt: Date;
  senderUsername: string | null;
  senderDeviceId: number | null;
}

@Injectable()
export class MessagesService {
  constructor(
    private readonly db: DatabaseService,
    private readonly messages: MessagesRepository,
    private readonly users: UsersRepository,
    private readonly devices: DevicesRepository,
    private readonly connections: ConnectionsService,
  ) {}

  async send(senderDevicePk: string, body: any): Promise<void> {
    if (typeof body !== 'object' || body === null) {
      throw new BadRequestException('Brak danych');
    }
    if (typeof body.username !== 'string') {
      throw new BadRequestException('Brak username');
    }
    const username = body.username.trim().toLowerCase();
    const incoming = this.readMessages(body);

    //Znajdowanie odbiorcy w bazie danych
    const user = await this.users.findByUsername(username);
    if (user === null) {
      throw new NotFoundException('Nie ma takiego użytkownika');
    }
    //Znajdowanie urzadzenia
    const devices = await this.devices.listByUser(String(user.uid));
    if (devices.length === 0) {
      throw new NotFoundException('Użytkownik nie ma urządzeń');
    }

    const targets: { devicePk: string; message: IncomingMessage }[] = [];
    const extraDevices: number[] = []; //nadawca wysłał do urządzenia, którego nie ma
    const staleDevices: number[] = []; //urządzenie istnieje, ale ma już inne registrationId
    const missingDevices: number[] = []; //urządzenie jest, ale nadawca o nim zapomniał

    for (const message of incoming) {
      let finded: DeviceRow | null = null;
      for (const d of devices) {
        if (d.device_id === message.deviceId) {
          finded = d;
        }
      }

      if (finded === null) {
        extraDevices.push(message.deviceId);
      } else if (finded.registration_id !== message.registrationId) {
        staleDevices.push(message.deviceId);
      } else {
        targets.push({ devicePk: String(finded.id), message: message });
      }
    }

    for (const device of devices) {
      let present = false;
      for (const message of incoming) {
        if (message.deviceId === device.device_id) {
          present = true;
        }
      }
      if (!present) {
        missingDevices.push(device.device_id);
      }
    }

    //Jeśli lista urzadzen sie nie zgadza to pobrać nowe klucze
    if (extraDevices.length > 0 || missingDevices.length > 0) {
      throw new ConflictException({
        message: 'Nieaktualna lista urządzeń odbiorcy',
        missingDevices,
        extraDevices,
      });
    }
    if (staleDevices.length > 0) {
      throw new GoneException({ message: 'Urządzenie ma nowe klucze', staleDevices });
    }

    //Wszystkie wiadomości w jednej transakcji
    const guid = randomBytes(16);   //real guid?
    const saved: { devicePk: string; id: string }[] = [];

    await this.db.withTransaction(async (conn) => {
      for (const target of targets) {
        const id = await this.messages.insert(
          {
            recipientDevicePk: target.devicePk,
            senderDevicePk,
            guid,
            type: target.message.type,
            content: target.message.content,
          },
          conn,
        );
        saved.push({ devicePk: target.devicePk, id });
      }
    });

    //Ważne: wysylanie wiadomosci dla online tylko gdy cała transakcja przejdzie.
    await this.pushToOnline(saved);
  }

  private readMessages(body: any): IncomingMessage[] {
    const list = body.messages;
    if (!Array.isArray(list) || list.length === 0) {
      throw new BadRequestException('messages musi być niepustą listą');
    }
    if (list.length > MAX_DEVICES) {
      throw new BadRequestException(`Maksymalnie ${MAX_DEVICES} wiadomości w jednym żądaniu`);
    }

    const result: IncomingMessage[] = [];
    const usedDeviceIds: number[] = [];

    for (const item of list) {
      if (typeof item !== 'object' || item === null) {
        throw new BadRequestException('Nieprawidłowa wiadomość');
      }
      if (!Number.isInteger(item.deviceId) || item.deviceId < 1 || item.deviceId > 65535) {
        throw new BadRequestException('Nieprawidłowy deviceId');
      }
      if (!Number.isInteger(item.registrationId) || item.registrationId < 0 || item.registrationId > 16383) {
        throw new BadRequestException('Nieprawidłowy registrationId');
      }
      if (item.type !== 1 && item.type !== 2) {
        throw new BadRequestException('Nieprawidłowy typ wiadomości');
      }
      if (typeof item.content !== 'string') {
        throw new BadRequestException('Brak treści wiadomości');
      }
      const content = Buffer.from(item.content, 'base64');
      if (content.length === 0 || content.length > MAX_CIPHERTEXT) {
        throw new BadRequestException('Nieprawidłowy rozmiar wiadomości');
      }
      if (usedDeviceIds.includes(item.deviceId)) {
        throw new BadRequestException('Powtórzone deviceId');
      }
      usedDeviceIds.push(item.deviceId);

      result.push({
        deviceId: item.deviceId,
        registrationId: item.registrationId,
        type: item.type,
        content,
      });
    }

    return result;
  }

  //Zwraca zaległe wiadomości urządzenia
async fetch(devicePk: string): Promise<ReceivedMessage[]> {
  const rows = await this.messages.listForDevice(devicePk);

  const result: ReceivedMessage[] = [];
  for (const row of rows) {
    result.push(this.toReceived(row));
  }
  return result;
}

//Potwierdzenie odbioru przez urzadzenie = usuwa wiadomość z kolejki
async ack(devicePk: string, body: any): Promise<void> {
  if (typeof body !== 'object' || body === null || !Array.isArray(body.ids)) {
    throw new BadRequestException('ids musi być listą');
  }
  if (body.ids.length === 0 || body.ids.length > 100) {
    throw new BadRequestException('Podaj od 1 do 100 identyfikatorów');
  }

  //Sprawdzenie id
  for (const id of body.ids) {
    if (typeof id !== 'string' || !/^[0-9]{1,20}$/.test(id)) {
      throw new BadRequestException('Nieprawidłowy identyfikator');
    }
  }

    //Wszystkie wiadomosci musza byc na raz usuniete po przeczytaniu, albo żadna.
  await this.db.withTransaction(async (conn) => {
    for (const id of body.ids) {
      await this.messages.deleteOne(devicePk, id, conn);
    }
  });
  }

  private toReceived(row: QueuedMessageRow): ReceivedMessage {
    return {
      id: String(row.id),
      guid: row.message_guid.toString('base64'),
      type: row.message_type,
      content: row.ciphertext.toString('base64'),
      createdAt: row.created_at,
      senderUsername: row.sender_username,
      senderDeviceId: row.sender_device_id,
    };
  }

  private async pushToOnline(saved: { devicePk: string; id: string }[]): Promise<void> {
    for (const item of saved) {
      if (this.connections.isOnline(item.devicePk)) {
        try {
          const row = await this.messages.findForDevice(item.devicePk, item.id);
          if (row !== null) {
            this.connections.push(item.devicePk, 'message', this.toReceived(row));
          }
        } catch (err) {
          //TO DO: Logowanie gdzie błędu wysyłania
        }
      }
    }
  }
}