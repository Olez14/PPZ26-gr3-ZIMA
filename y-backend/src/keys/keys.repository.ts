import { Injectable } from '@nestjs/common';
import { RowDataPacket } from 'mysql2';
import { DatabaseService, Db } from '../database/database.service';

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
}