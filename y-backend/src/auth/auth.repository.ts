import { Injectable } from '@nestjs/common';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { DatabaseService, Db } from '../database/database.service';


export interface ActiveTokenRow extends RowDataPacket {
  device_pk: string;
  user_id: string;
  device_id: number;
  username: string;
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
      `SELECT d.id AS device_pk, d.user_id, d.device_id, u.username
        FROM auth_tokens t
        JOIN devices d ON d.id = t.device_pk
        JOIN users u ON u.uid = d.user_id
        WHERE t.token_hash = ? AND t.revoked_at IS NULL`,
      [tokenHash],
    );
    return rows[0] ?? null;
  }

  async deleteByDevice(db: Db = this.db.pool, devicePk: string): Promise<void> {
    await db.execute(`DELETE FROM auth_tokens WHERE device_pk = ?`, [devicePk]);
  }
}