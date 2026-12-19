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

  //Blokuje wiersz grupy az do końca transakcji
  async lockGroup(groupId: string, db: Db): Promise<boolean> {
    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT id FROM chat_groups WHERE id = ? FOR UPDATE`,
      [groupId],
    );
    return rows.length > 0;
  }

  async findRole(groupId: string, userId: string, db: Db): Promise<number | null> {
    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT role FROM chat_group_members WHERE group_id = ? AND user_id = ?`,
      [groupId, userId],
    );
    if (rows.length === 0) {
      return null;
    }
    return Number(rows[0].role);
  }

  async countMembers(groupId: string, db: Db): Promise<number> {
    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM chat_group_members WHERE group_id = ?`,
      [groupId],
    );
    return Number(rows[0].cnt);
  }

  async countAdmins(groupId: string, db: Db): Promise<number> {
    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM chat_group_members WHERE group_id = ? AND role = 1`, [groupId]);
    return Number(rows[0].cnt);
  }

  async removeMember(groupId: string, userId: string, db: Db): Promise<void> {
    await db.execute(
      `DELETE FROM chat_group_members WHERE group_id = ? AND user_id = ?`, [groupId, userId]);
  }

  async setRole(groupId: string, userId: string, role: number, db: Db): Promise<void> {
    await db.execute(
      `UPDATE chat_group_members SET role = ? WHERE group_id = ? AND user_id = ?`, [role, groupId, userId]);
  }

  async updateMetadata(groupId: string, metadata: Buffer, db: Db): Promise<void> {
    await db.execute(`UPDATE chat_groups SET encrypted_metadata = ? WHERE id = ?`, [metadata, groupId]);
  }

  async deleteGroup(groupId: string, db: Db): Promise<void> {
    await db.execute(`DELETE FROM chat_group_members WHERE group_id = ?`, [groupId]);
    await db.execute(`DELETE FROM chat_groups WHERE id = ?`, [groupId]);
  }

  async getVersion(groupId: string, db: Db): Promise<number> {
    const [rows] = await db.execute<RowDataPacket[]> (`SELECT version FROM chat_groups WHERE id = ?`, [groupId]);
    return Number(rows[0].version);
  }

  async bumpVersion(groupId: string, db: Db): Promise<number> {
    await db.execute(`UPDATE chat_groups SET version = version + 1 WHERE id = ?`,[groupId]);
    return this.getVersion(groupId, db);
  }
}