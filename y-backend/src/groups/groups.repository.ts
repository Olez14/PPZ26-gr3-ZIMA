import { Injectable } from '@nestjs/common';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { DatabaseService, Db } from '../database/database.service';

export interface GroupRow extends RowDataPacket {
  id: string;
  version: number;
  encrypted_metadata: Buffer | null;
  role: number;
  member_count: string;
}

export interface MemberRow extends RowDataPacket {
  username: string;
  role: number;
}

@Injectable()
export class GroupsRepository {
  constructor(private readonly db: DatabaseService) {}

  async createGroup(createdBy: string, metadata: Buffer | null, db: Db): Promise<string> {
    const [result] = await db.execute<ResultSetHeader>(
      `INSERT INTO chat_groups (encrypted_metadata, version, created_by, created_at) VALUES (?, 1, ?, UTC_TIMESTAMP(3))`,
      [metadata, createdBy],
    );
    return String(result.insertId);
  }

  async addMember(groupId: string, userId: string, role: number, db: Db): Promise<void> {
    await db.execute(
      `INSERT INTO chat_group_members (group_id, user_id, role, joined_at) VALUES (?, ?, ?, UTC_TIMESTAMP(3))`,
      [groupId, userId, role],
    );
  }

  async listForUser(userId: string): Promise<GroupRow[]> {
    const [rows] = await this.db.pool.execute<GroupRow[]>(
      `SELECT g.id, g.version, g.encrypted_metadata, m.role,
              (SELECT COUNT(*) FROM chat_group_members c WHERE c.group_id = g.id) AS member_count
         FROM chat_group_members m
         JOIN chat_groups g ON g.id = m.group_id
        WHERE m.user_id = ?
        ORDER BY g.id`,
      [userId],
    );
    return rows;
  }

  //Jedna grupa jeśli użytkownik jest jej członkiem (jeśli nie to null)
  async findForUser(groupId: string, userId: string): Promise<GroupRow | null> {
    const [rows] = await this.db.pool.execute<GroupRow[]>(
      `SELECT g.id, g.version, g.encrypted_metadata, m.role,
              (SELECT COUNT(*) FROM chat_group_members c WHERE c.group_id = g.id) AS member_count
         FROM chat_group_members m
         JOIN chat_groups g ON g.id = m.group_id
        WHERE m.group_id = ? AND m.user_id = ?`,
      [groupId, userId],
    );
    return rows[0] ?? null;
  }

  async listMembers(groupId: string): Promise<MemberRow[]> {
    const [rows] = await this.db.pool.execute<MemberRow[]>(
        `SELECT u.username, m.role
        FROM chat_group_members m
        JOIN users u ON u.uid = m.user_id
        WHERE m.group_id = ?
        ORDER BY m.role DESC, u.username`,
        [groupId],
    );
    return rows;
  }
}