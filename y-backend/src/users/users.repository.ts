import { Injectable } from '@nestjs/common';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { DatabaseService } from '../database/database.service';

export interface UserRow extends RowDataPacket {
  uid: number;
  username: string;
  auth_hash: Buffer;
  identity_key_public: Buffer;
}

export interface PublicUserRow extends RowDataPacket {
  uid: number;
  username: string;
  identity_key_public: Buffer;
}

@Injectable()
export class UsersRepository {
  constructor(private readonly db: DatabaseService) {}

  async create(user: {
    username: string;
    authHash: Buffer;
    identityKeyPublic: Buffer;
  }): Promise<string> {
    const [result] = await this.db.pool.execute<ResultSetHeader>(
      `INSERT INTO users
      (username, auth_hash, identity_key_public, created_at)
      VALUES (?, ?, ?, UTC_TIMESTAMP(3))`,
      [user.username, user.authHash, user.identityKeyPublic],
    );
    return String(result.insertId);
  }

  async findByUsername(username: string): Promise<UserRow | null> {
    const [rows] = await this.db.pool.execute<UserRow[]>(
      `SELECT uid, username, auth_hash, identity_key_public
      FROM users WHERE username = ?`,
      [username],
    );
    return rows[0] ?? null;
  }

  async findAll(): Promise<PublicUserRow[]> {
    const [rows] = await this.db.pool.execute<PublicUserRow[]>(
      `SELECT uid, username, identity_key_public
      FROM users ORDER BY uid ASC`,
    );
    return rows;
  }
}