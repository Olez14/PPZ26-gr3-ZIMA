import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService, Db } from '../database/database.service';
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

  async addMembers(userId: string, groupId: string, body: any): Promise<{ version: number }> {
    this.checkGroupId(groupId);
    if (typeof body !== 'object' || body === null) {
      throw new BadRequestException('Brak danych');
    }
    const usernames = this.readUsernames(body);

    //Nazwy na id
    const ids: string[] = [];
    const missing: string[] = [];
    for (const username of usernames) {
      const user = await this.users.findByUsername(username);
      if (user === null) {
        missing.push(username);
        continue;
      }
      const id = String(user.uid);
      if (!ids.includes(id)) {
        ids.push(id);
      }
    }
    if (missing.length > 0) {
      throw new NotFoundException({
        message: 'Nie ma takich użytkowników',
        missingUsers: missing,
      });
    }

    const version = await this.db.withTransaction(async (conn) => {
      await this.requireRole(conn, groupId, userId, true);

      //Pominięcie uzytkowników juz w grupie
      const toAdd: string[] = [];
      for (const id of ids) {
        const role = await this.groups.findRole(groupId, id, conn);
        if (role === null) {
          toAdd.push(id);
        }
      }
      if (toAdd.length === 0) {
        throw new BadRequestException('Ci użytkownicy są już w grupie');
      }

      const current = await this.groups.countMembers(groupId, conn);
      if (current + toAdd.length > MAX_MEMBERS) {
        throw new BadRequestException(`Maksymalnie ${MAX_MEMBERS} członków w grupie`);
      }

      for (const id of toAdd) {
        await this.groups.addMember(groupId, id, ROLE_MEMBER, conn);
      }
      return this.groups.bumpVersion(groupId, conn);
    });

    return { version };
  }

  async removeMember(userId: string, groupId: string, body: any): Promise<{ version: number }> {
    this.checkGroupId(groupId);
    const targetId = await this.findUserId(this.readUsername(body));

    if (targetId === userId) {
      throw new BadRequestException('Aby wyjść z grupy użyj /leave');
    }

    const version = await this.db.withTransaction(async (conn) => {
      await this.requireRole(conn, groupId, userId, true);

      const targetRole = await this.groups.findRole(groupId, targetId, conn);
      if (targetRole === null) {
        throw new NotFoundException('Tego użytkownika nie ma w grupie');
      }

      await this.groups.removeMember(groupId, targetId, conn);
      return this.groups.bumpVersion(groupId, conn);
    });

    return { version };
  }

  async setRole(userId: string, groupId: string, body: any): Promise<{ version: number }> {
    this.checkGroupId(groupId);
    const username = this.readUsername(body);
    if (body.role !== 'admin' && body.role !== 'member') {
      throw new BadRequestException('role musi mieć wartość admin albo member');
    }
    const newRole = body.role === 'admin' ? ROLE_ADMIN : ROLE_MEMBER;
    const targetId = await this.findUserId(username);

    const version = await this.db.withTransaction(async (conn) => {
      await this.requireRole(conn, groupId, userId, true);

      const targetRole = await this.groups.findRole(groupId, targetId, conn);
      if (targetRole === null) {
        throw new NotFoundException('Tego użytkownika nie ma w grupie');
      }

      if (targetRole === newRole) {
        return this.groups.getVersion(groupId, conn);
      }

      if (newRole === ROLE_MEMBER) {
        const admins = await this.groups.countAdmins(groupId, conn);
        if (admins <= 1) {
          throw new BadRequestException('W grupie musi zostać co najmniej jeden admin');
        }
      }

      await this.groups.setRole(groupId, targetId, newRole, conn);
      return this.groups.bumpVersion(groupId, conn);
    });

    return { version };
  }

  async updateMetadata(userId: string, groupId: string, body: any): Promise<{ version: number }> {
    this.checkGroupId(groupId);
    if (typeof body !== 'object' || body === null) {
      throw new BadRequestException('Brak danych');
    }
    const metadata = this.readMetadata(body);
    if (metadata === null) {
      throw new BadRequestException('Brak metadata');
    }

    const version = await this.db.withTransaction(async (conn) => {
      await this.requireRole(conn, groupId, userId, true);
      await this.groups.updateMetadata(groupId, metadata, conn);
      return this.groups.bumpVersion(groupId, conn);
    });

    return { version };
  }

  //Wyjście z grupy
  async leave(userId: string, groupId: string): Promise<void> {
    this.checkGroupId(groupId);

    await this.db.withTransaction(async (conn) => {
      const role = await this.requireRole(conn, groupId, userId, false);
      const members = await this.groups.countMembers(groupId, conn);

      //Usuwamy grupe gdy ostatnia osoba wyjdzie
      if (members === 1) {
        await this.groups.deleteGroup(groupId, conn);
        return;
      }

      if (role === ROLE_ADMIN) {
        const admins = await this.groups.countAdmins(groupId, conn);
        if (admins <= 1) {
          throw new BadRequestException('W grupie musi pozostać jeden admin.');
        }
      }

      await this.groups.removeMember(groupId, userId, conn);
      await this.groups.bumpVersion(groupId, conn);
    });
  }

  private async requireRole(
    conn: Db,
    groupId: string,
    userId: string,
    needAdmin: boolean,
  ): Promise<number> {
    const exists = await this.groups.lockGroup(groupId, conn);
    if (!exists) {
      throw new NotFoundException('Nie ma takiej grupy');
    }

    const role = await this.groups.findRole(groupId, userId, conn);
    if (role === null) {
      throw new NotFoundException('Nie ma takiej grupy'); // nie zdradzamy, że grupa istnieje
    }
    if (needAdmin && role !== ROLE_ADMIN) {
      throw new BadRequestException('Tylko admin może to zrobić');
    }
    return role;
  }

  private checkGroupId(groupId: string): void {
    if (!/^[0-9]{1,20}$/.test(groupId)) {
      throw new NotFoundException('Nie ma takiej grupy');
    }
  }

  private readUsername(body: any): string {
    if (typeof body !== 'object' || body === null || typeof body.username !== 'string') {
      throw new BadRequestException('Brak username');
    }
    return body.username.trim().toLowerCase();
  }

  private async findUserId(username: string): Promise<string> {
    const user = await this.users.findByUsername(username);
    if (user === null) {
      throw new NotFoundException('Nie ma takiego użytkownika');
    }
    return String(user.uid);
  }
}