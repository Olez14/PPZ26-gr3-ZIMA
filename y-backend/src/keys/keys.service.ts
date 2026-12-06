import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { KeysRepository } from './keys.repository';
import { UsersRepository } from '../users/users.repository';
import { DevicesRepository } from '../devices/devices.repository';

const MAX_BATCH = 100;   //maksymalnie kluczy w jednym żądaniu
const MAX_STORED = 200;  //maksymalnie kluczy na JEDNO urządzenie

interface SignedPreKey {
  keyId: number;
  publicKey: Buffer;
  signature: Buffer;
}

interface OneTimePreKey {
  keyId: number;
  publicKey: Buffer;
}

export interface UserDevice {
  deviceId: number;
  registrationId: number;
  identityKey: string;
  signedPreKey: {
    keyId: number;
    publicKey: string;
    signature: string;
  };
  oneTimePreKey: {
    keyId: number;
    publicKey: string;
  } | null;
}

function toPublicKey(value: unknown): Buffer {
  if (typeof value !== 'string') {
    throw new BadRequestException('Nieprawidłowy klucz');
  }
  const buf = Buffer.from(value, 'base64');
  if (buf.length !== 33 || buf[0] !== 0x05) {
    throw new BadRequestException('Nieprawidłowy klucz');
  }
  return buf;
}

function toSignature(value: unknown): Buffer {
  if (typeof value !== 'string') {
    throw new BadRequestException('Nieprawidłowy podpis');
  }
  const buf = Buffer.from(value, 'base64');
  if (buf.length !== 64) {
    throw new BadRequestException('Nieprawidłowy podpis');
  }
  return buf;
}

//Prekey ID ma 24 bity
function toKeyId(value: unknown): number {
  if (!Number.isInteger(value) || (value as number) < 0 || (value as number) > 0xFFFFFF) {  //2 do potegi 24. Łatwiej zapisac jako hex, bo 0xF to 4 bity z samymi jedynkami
    throw new BadRequestException('Nieprawidłowy keyId');
  }
  return value as number;
}

@Injectable()
export class KeysService {
  constructor(
    private readonly db: DatabaseService,
    private readonly keys: KeysRepository,
    private readonly users: UsersRepository,
    private readonly devices: DevicesRepository,
  ) {}

  async upload(devicePk: string, body: any): Promise<void> {
    if (typeof body !== 'object' || body === null) {
      throw new BadRequestException('Brak danych');
    }

    //Walidacja kluczy
    const signed = this.readSignedPreKey(body);
    const oneTime = this.readOneTimePreKeys(body);

    if (signed === null && oneTime.length === 0) {
      throw new BadRequestException('Brak kluczy do zapisania');
    }

    //Zapis do bazy danych
    try {
      await this.saveKeys(devicePk, signed, oneTime);
    } catch (err: any) {
      if (err.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('Klucz o takim keyId już istnieje');
      }
      throw err;
    }
  }

  //Zwraca null, gdy klient nie wysłał klucza.
  private readSignedPreKey(body: any): SignedPreKey | null {
    if (body.signedPreKey === undefined) {
      return null;
    }

    const data = body.signedPreKey;
    if (typeof data !== 'object' || data === null) {
      throw new BadRequestException('Nieprawidłowy signedPreKey');
    }

    return {
      keyId: toKeyId(data.keyId),
      publicKey: toPublicKey(data.publicKey),
      signature: toSignature(data.signature),
    };
  }


  private readOneTimePreKeys(body: any): OneTimePreKey[] {
    if (body.oneTimePreKeys === undefined) {
      return [];
    }

    const list = body.oneTimePreKeys;
    if (!Array.isArray(list)) {
      throw new BadRequestException('oneTimePreKeys musi być listą');
    }
    if (list.length > MAX_BATCH) {
      throw new BadRequestException(`Maksymalnie ${MAX_BATCH} kluczy w jednym żądaniu`);
    }

    const result: OneTimePreKey[] = [];
    const usedIds: number[] = [];

    for (const key_item of list) {
      if (typeof key_item !== 'object' || key_item === null) {
        throw new BadRequestException('Nieprawidłowy klucz jednorazowy');
      }

      const keyId = toKeyId(key_item.keyId);
      if (usedIds.includes(keyId)) {
        throw new BadRequestException('Powtórzone keyId w paczce');
      }
      usedIds.push(keyId);

      result.push({ keyId, publicKey: toPublicKey(key_item.publicKey) });
    }

    return result;
  }

  //Wszystkie klucze muszą sie na raz zapisać stąd transakcja
  private async saveKeys(
    devicePk: string,
    signed: SignedPreKey | null,
    oneTime: OneTimePreKey[],
  ): Promise<void> {
    await this.db.withTransaction(async (conn) => {
      if (signed !== null) {
        await this.keys.deactivateSignedPreKeys(devicePk, conn);
        await this.keys.insertSignedPreKey(devicePk, signed, conn);
      }

      if (oneTime.length > 0) {
        const current = await this.keys.countOneTime(devicePk, conn);
        if (current + oneTime.length > MAX_STORED) {
          throw new BadRequestException('Za dużo kluczy jednorazowych dla tego urządzenia');
        }
        await this.keys.insertOneTime(devicePk, oneTime, conn);
      }
    });
  }

  async countOneTime(devicePk: string): Promise<{ count: number }> {
    const count = await this.keys.countOneTime(devicePk);
    return { count };
  }

  async getKeysByUsername(body: any) {
    // 1. Sprawdź, o kogo pytamy
    if (typeof body !== 'object' || body === null || typeof body.username !== 'string') {
      throw new BadRequestException('Brak username');
    }
    const username = body.username.trim().toLowerCase();

    const user = await this.users.findByUsername(username);
    if (user === null) {
      throw new NotFoundException('Nie ma takiego użytkownika');
    }

    const devices = await this.devices.listByUser(String(user.uid));

    //Wszystkie klucze ze wszystkich urzadzen
    const result = await this.db.withTransaction(async (conn) => {
      const list: UserDevice[] = [];

      for (const device of devices) {
        const signed = await this.keys.findActiveSigned(device.id, conn);
        if (signed === null) {
          continue; // urządzenie nie wgrało jeszcze kluczy, nie da się z nim zacząć rozmowy
        }

        const oneTime = await this.keys.takeOneTime(conn, device.id);

        list.push({
          deviceId: device.device_id,
          registrationId: device.registration_id,
          identityKey: device.identity_key_public.toString('base64'),
          signedPreKey: {
            keyId: signed.key_id,
            publicKey: signed.public_key.toString('base64'),
            signature: signed.signature.toString('base64'),
          },
          // null, jeśli pula jednorazowych się wyczerpała (protokół to dopuszcza)
          oneTimePreKey:
            oneTime === null
              ? null
              : { keyId: oneTime.key_id, publicKey: oneTime.public_key.toString('base64') },
        });
      }

      return list;
    });

    if (result.length === 0) {
      throw new NotFoundException('Użytkownik nie ma gotowych urządzeń');
    }

    return { username: user.username, devices: result };
  }
}