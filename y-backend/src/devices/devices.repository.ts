import { Injectable } from '@nestjs/common';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { DatabaseService, Db } from '../database/database.service';


export interface DeviceRow extends RowDataPacket {
  id: string;
  device_id: number;
  registration_id: number;
  identity_key_public: Buffer;
}

@Injectable()
export class DevicesRepository {
  constructor(private readonly db: DatabaseService) {}

  async stats(userId: string, db: Db = this.db.pool): Promise<{ maxId: number; count: number }> {
    const [rows] = await db.execute<ResultSetHeader>(
      `SELECT COALESCE(MAX(device_id), 0) AS max_id, COUNT(*) AS cnt
         FROM devices WHERE user_id = ?`,
      [userId]
    );
    return { maxId: Number(rows[0].max_id), count: Number(rows[0].cnt) };
  }

  async create(
    d: {
      userId: string;
      deviceId: number;
      registrationId: number;
      identityKeyPublic: Buffer;
    },
    db: Db = this.db.pool
  ): Promise<string> {
    const [result] = await db.execute<ResultSetHeader>(
      `INSERT INTO devices
         (user_id, device_id, registration_id, identity_key_public, push_type, created_at)
       VALUES (?, ?, ?, ?, 3, UTC_TIMESTAMP(3))`,
      [d.userId, d.deviceId, d.registrationId, d.identityKeyPublic]
    );
    return String(result.insertId);
  }

  async remove(db: Db = this.db.pool, devicePk: string): Promise<void> {
    await db.execute(`DELETE FROM signed_prekeys WHERE device_pk = ?`, [devicePk]);
    await db.execute(`DELETE FROM one_time_prekeys WHERE device_pk = ?`, [devicePk]);
    await db.execute(`DELETE FROM messages WHERE recipient_device_pk = ?`, [devicePk]);
    await db.execute(`DELETE FROM devices WHERE id = ?`, [devicePk]);
  }



  async listByUser(userId: string, db: Db = this.db.pool): Promise<DeviceRow[]> {
    const [rows] = await db.execute<DeviceRow[]>(
      `SELECT id, device_id, registration_id, identity_key_public FROM devices WHERE user_id = ? ORDER BY device_id`,
      [userId]
    );
    return rows;
  }
}