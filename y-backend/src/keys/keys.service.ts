import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { KeysRepository } from './keys.repository';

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
}