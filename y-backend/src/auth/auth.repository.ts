import { Injectable } from '@nestjs/common';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { DatabaseService, Db } from '../database/database.service';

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
}