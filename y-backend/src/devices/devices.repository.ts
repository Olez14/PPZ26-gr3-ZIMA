import { Injectable } from '@nestjs/common';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class DevicesRepository {
  constructor(private readonly db: DatabaseService) {}

  async stats(db: DatabaseService, userId: string): Promise<{ maxId: number; count: number }> {
    const [rows] = await this.db.pool.execute<ResultSetHeader>(
      `SELECT COALESCE(MAX(device_id), 0) AS max_id, COUNT(*) AS cnt
         FROM devices WHERE user_id = ?`,
      [userId],
    );
    return { maxId: Number(rows[0].max_id), count: Number(rows[0].cnt) };
  }

  async create(
    db: DatabaseService,
    d: {
      userId: string;
      deviceId: number;
      registrationId: number;
      identityKeyPublic: Buffer;
    },
  ): Promise<string> {
    const [result] = await this.db.pool.execute<ResultSetHeader>(
      `INSERT INTO devices
         (user_id, device_id, registration_id, identity_key_public, push_type, created_at)
       VALUES (?, ?, ?, ?, 3, UTC_TIMESTAMP(3))`,
      [d.userId, d.deviceId, d.registrationId, d.identityKeyPublic],
    );
    return String(result.insertId);
  }
}