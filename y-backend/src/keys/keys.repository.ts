import { Injectable } from '@nestjs/common';
import { RowDataPacket } from 'mysql2';
import { DatabaseService, Db } from '../database/database.service';

export interface SignedPreKeyRow extends RowDataPacket {
  key_id: number;
  public_key: Buffer;
  signature: Buffer;
}

export interface OneTimePreKeyRow extends RowDataPacket {
  key_id: number;
  public_key: Buffer;
}

@Injectable()
export class KeysRepository {
  constructor(private readonly db: DatabaseService) {}

  async deactivateSignedPreKeys(devicePk: string, db: Db = this.db.pool) {
    await db.execute( `UPDATE signed_prekeys SET is_active = 0 WHERE device_pk = ?`, [devicePk]);
  }

  async insertSignedPreKey(
    devicePk: string,
    k: { keyId: number; publicKey: Buffer; signature: Buffer },
    db: Db = this.db.pool,
  ) {
    await db.execute(
        `INSERT INTO signed_prekeys
        (device_pk, key_id, public_key, signature, created_at, is_active)
        VALUES (?, ?, ?, ?, UTC_TIMESTAMP(3), 1)`,
      [devicePk, k.keyId, k.publicKey, k.signature],
    );
  }

  async countOneTime(devicePk: string, db: Db = this.db.pool): Promise<number> {
    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS prekeys_count FROM one_time_prekeys WHERE device_pk = ?`,
      [devicePk],
    );
    return Number(rows[0].prekeys_count);
  }

    async insertOneTime(
    devicePk: string,
    keys: { keyId: number; publicKey: Buffer }[],   //Bo kluczy moze byc wiecej dlatego tablica
    db: Db = this.db.pool,
    ) {
        for (const k of keys) {
            await db.execute(
            `INSERT INTO one_time_prekeys (device_pk, key_id, public_key)
            VALUES (?, ?, ?)`,
            [devicePk, k.keyId, k.publicKey],
            );
        }
    }

    async findActiveSigned(devicePk: string, db: Db = this.db.pool): Promise<SignedPreKeyRow | null> {
      const [rows] = await db.execute<SignedPreKeyRow[]>(
        `SELECT key_id, public_key, signature FROM signed_prekeys WHERE device_pk = ? AND is_active = 1 LIMIT 1`,
        [devicePk]
      );
      return rows[0] ?? null;
    }

  async takeOneTime(db: Db, devicePk: string): Promise<OneTimePreKeyRow | null> {
    const [rows] = await db.execute<OneTimePreKeyRow[]>(
      `SELECT key_id, public_key
      FROM one_time_prekeys WHERE device_pk = ?
      ORDER BY key_id LIMIT 1
      FOR UPDATE SKIP LOCKED`,  //Pobiera nastepny klucz jesli jakas transakcja go zablokowała (WAŻNE!)
      [devicePk],
    );
    const key = rows[0];
    if (!key) {
      return null;
    }

    await db.execute(`DELETE FROM one_time_prekeys WHERE device_pk = ? AND key_id = ?`, [devicePk, key.key_id]);
    return key;
  }
}