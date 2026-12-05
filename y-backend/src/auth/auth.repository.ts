import { Injectable } from '@nestjs/common';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { DatabaseService, Db } from '../database/database.service';


export interface ActiveTokenRow extends RowDataPacket {
  device_pk: string;
  user_id: string;
  device_id: number;
}

@Injectable()
export class AuthTokensRepository {
  constructor(private readonly db: DatabaseService) {}

  async create(db: Db = this.db.pool, tokenHash: Buffer, devicePk: string): Promise<void> {
    await db.execute<ResultSetHeader>(
      `INSERT INTO auth_tokens (token_hash, device_pk, created_at)
       VALUES (?, ?, UTC_TIMESTAMP())`,
      [tokenHash, devicePk],
    );
  }

  async findActive(tokenHash: Buffer): Promise<ActiveTokenRow | null> {
  const [rows] = await this.db.pool.execute<ActiveTokenRow[]>(
    `SELECT devices.id AS device_pk, devices.user_id, devices.device_id
       FROM auth_tokens
       JOIN devices ON devices.id = auth_tokens.device_pk
      WHERE auth_tokens.token_hash = ? AND auth_tokens.revoked_at IS NULL`,
    [tokenHash],
  );
  return rows[0] ?? null;
    }
async deleteByDevice(db: Db = this.db.pool, devicePk: string): Promise<void> {
  await db.execute(`DELETE FROM auth_tokens WHERE device_pk = ?`, [devicePk]);
}
}