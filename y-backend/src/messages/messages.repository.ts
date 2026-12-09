import { Injectable } from '@nestjs/common';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { DatabaseService, Db } from '../database/database.service';

export interface QueuedMessageRow extends RowDataPacket {
  id: string;
  message_guid: Buffer;
  message_type: number;
  ciphertext: Buffer;
  created_at: Date;
  sender_username: string | null;
  sender_device_id: number | null;
}

@Injectable()
export class MessagesRepository {
  constructor(private readonly db: DatabaseService) {}

  async insert(
    message: {
      recipientDevicePk: string;
      senderDevicePk: string;
      guid: Buffer;
      type: number;
      content: Buffer;
    },
    db: Db = this.db.pool,
  ): Promise<string> {
    const [result] = await db.execute<ResultSetHeader>(
        `INSERT INTO messages
        (recipient_device_pk, sender_device_pk, message_guid, message_type, flags, ciphertext, created_at)
        VALUES (?, ?, ?, ?, 0, ?, UTC_TIMESTAMP())`,
      [message.recipientDevicePk, message.senderDevicePk, message.guid, message.type, message.content],
    );
    return String(result.insertId)
  }

  //Zaległe wiadomości dla jednego urządzenia (w kolejnosci od najstarszej) // maksymalnie 100
  async listForDevice(devicePk: string, db: Db = this.db.pool): Promise<QueuedMessageRow[]> {
    const [rows] = await db.execute<QueuedMessageRow[]>(
      `SELECT m.id, m.message_guid, m.message_type, m.ciphertext, m.created_at,
              u.username AS sender_username, d.device_id AS sender_device_id
        FROM messages m
        LEFT JOIN devices d ON d.id = m.sender_device_pk
        LEFT JOIN users u ON u.uid = d.user_id
        WHERE m.recipient_device_pk = ?
        ORDER BY m.id
        LIMIT 100`,
      [devicePk],
    );
    return rows;
  }

  //Usuwa TYLKO JEDNĄ wiadomość dla JEDNEGO urządzenia
  async deleteOne(devicePk: string, id: string, db: Db = this.db.pool): Promise<void> {
    await db.execute(
      `DELETE FROM messages WHERE recipient_device_pk = ? AND id = ?`,
      [devicePk, id],
    );
  }

  async findForDevice(
    devicePk: string,
    id: string,
    db: Db = this.db.pool,
  ): Promise<QueuedMessageRow | null> {
    const [rows] = await db.execute<QueuedMessageRow[]>(
      `SELECT m.id, m.message_guid, m.message_type, m.ciphertext, m.created_at,
              u.username AS sender_username, d.device_id AS sender_device_id
        FROM messages m
        LEFT JOIN devices d ON d.id = m.sender_device_pk
        LEFT JOIN users u ON u.uid = d.user_id
        WHERE m.recipient_device_pk = ? AND m.id = ?`,
      [devicePk, id],
    );
    return rows[0] ?? null;
  }
}