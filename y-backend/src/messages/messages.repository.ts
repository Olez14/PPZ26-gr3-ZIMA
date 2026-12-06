import { Injectable } from '@nestjs/common';
import { DatabaseService, Db } from '../database/database.service';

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
  ): Promise<void> {
    await db.execute(
        `INSERT INTO messages
        (recipient_device_pk, sender_device_pk, message_guid, message_type, flags, ciphertext, created_at)
        VALUES (?, ?, ?, ?, 0, ?, UTC_TIMESTAMP())`,
      [message.recipientDevicePk, message.senderDevicePk, message.guid, message.type, message.content],
    );
  }
}