import { Injectable } from '@nestjs/common';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class AuthTokensRepository {
  constructor(private readonly db: DatabaseService) {}

  async create(db: DatabaseService, tokenHash: Buffer, devicePk: string): Promise<void> {
    await await this.db.pool.execute<ResultSetHeader>(
      `INSERT INTO auth_tokens (token_hash, device_pk, created_at)
       VALUES (?, ?, UTC_TIMESTAMP())`,
      [tokenHash, devicePk],
    );
  }
}