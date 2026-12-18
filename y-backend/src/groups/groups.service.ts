import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { UsersRepository } from '../users/users.repository';
import { GroupRow, GroupsRepository } from './groups.repository';

const MAX_MEMBERS = 30;
const MAX_METADATA = 4096;
const ROLE_MEMBER = 0;
const ROLE_ADMIN = 1;

export interface GroupSummary {
  id: string;
  version: number;
  metadata: string | null;
  role: 'admin' | 'member';
  memberCount: number;
}

export interface GroupMember {
  username: string;
  role: 'admin' | 'member';
}

export interface GroupDetails extends GroupSummary {
  members: GroupMember[];
}

@Injectable()
export class GroupsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly groups: GroupsRepository,
    private readonly users: UsersRepository,
  ) {}

  async create(userId: string, body: any): Promise<{ groupId: string }> {
    if (typeof body !== 'object' || body === null) {
      throw new BadRequestException('Brak danych');
    }

    const metadata = this.readMetadata(body);
    const usernames = this.readUsernames(body);

    const memberIds: string[] = [];
    const missing: string[] = [];
    for (const username of usernames) {
      const user = await this.users.findByUsername(username);
      if (user === null) {
        missing.push(username);
        continue;
      }
      const id = String(user.uid);
      if (id !== userId && !memberIds.includes(id)) {
        memberIds.push(id);
      }
    }

    if (missing.length > 0) {
      throw new NotFoundException({
        message: 'Nie ma takich użytkowników',
        missingUsers: missing,
      });
    }
    if (memberIds.length === 0) {
      throw new BadRequestException('Dodaj co najmniej jednego członka');
    }
    if (memberIds.length + 1 > MAX_MEMBERS) {
      throw new BadRequestException(`Maksymalnie ${MAX_MEMBERS} członków w grupie`);
    }

    //Grupa i wszyscy członkowie w jednej transakcji
    const groupId = await this.db.withTransaction(async (conn) => {
      const id = await this.groups.createGroup(userId, metadata, conn);
      await this.groups.addMember(id, userId, ROLE_ADMIN, conn);        //Dodajemy siebie jako admina
      for (const memberId of memberIds) {
        await this.groups.addMember(id, memberId, ROLE_MEMBER, conn);
      }
      return id;
    });

    return { groupId };
  }


  async list(userId: string): Promise<GroupSummary[]> {
    const rows = await this.groups.listForUser(userId);

    const result: GroupSummary[] = [];
    for (const row of rows) {
      result.push(this.toSummary(row));
    }
    return result;
  }


  async get(userId: string, groupId: string): Promise<GroupDetails> {
    if (!/^[0-9]{1,20}$/.test(groupId)) {
      throw new NotFoundException('Nie ma takiej grupy');
    }

    // Nie-członek dostaje to samo co przy nieistniejącej grupie
    const row = await this.groups.findForUser(groupId, userId);
    if (row === null) {
      throw new NotFoundException('Nie ma takiej grupy');
    }

    const memberRows = await this.groups.listMembers(groupId);
    const members: GroupMember[] = [];
    for (const m of memberRows) {
      members.push({
        username: m.username,
        role: m.role === ROLE_ADMIN ? 'admin' : 'member',
      });
    }

    return { ...this.toSummary(row), members };
  }

  private toSummary(row: GroupRow): GroupSummary {
    return {
      id: String(row.id),
      version: row.version,
      metadata: row.encrypted_metadata === null ? null : row.encrypted_metadata.toString('base64'),
      role: row.role === ROLE_ADMIN ? 'admin' : 'member',
      memberCount: Number(row.member_count),
    };
  }

  //Lista usernamesów w grupie
  private readUsernames(body: any): string[] {
    if (!Array.isArray(body.members) || body.members.length === 0) {
      throw new BadRequestException('members musi być niepustą listą');
    }
    if (body.members.length > MAX_MEMBERS) {
      throw new BadRequestException(`Maksymalnie ${MAX_MEMBERS} członków w grupie`);
    }

    const result: string[] = [];
    for (const item of body.members) {
      if (typeof item !== 'string') {
        throw new BadRequestException('Nieprawidłowa nazwa użytkownika');
      }
      const username = item.trim().toLowerCase();
      if (!result.includes(username)) {
        result.push(username);
      }
    }
    return result;
  }

  //W razie zaszyfrowanej nazwy grupy
  private readMetadata(body: any): Buffer | null {
    if (body.metadata === undefined || body.metadata === null) {
      return null;
    }
    if (typeof body.metadata !== 'string') {
      throw new BadRequestException('Nieprawidłowe metadata');
    }
    const buf = Buffer.from(body.metadata, 'base64');
    if (buf.length === 0 || buf.length > MAX_METADATA) {
      throw new BadRequestException('Nieprawidłowy rozmiar metadata');
    }
    return buf;
  }
}