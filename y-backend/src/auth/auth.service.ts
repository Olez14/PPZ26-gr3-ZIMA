import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes, createHash } from 'node:crypto';
import { randomBytes, createHash } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { UsersRepository } from '../users/users.repository';
import { DevicesRepository } from '../devices/devices.repository';
import { AuthTokensRepository } from './auth.repository';
import { DatabaseService, Db } from '../database/database.service';
import { DevicesRepository } from '../devices/devices.repository';
import { AuthTokensRepository } from './auth.repository';
import { DatabaseService, Db } from '../database/database.service';

const USERNAME_RE = /^[a-z0-9_]{3,16}$/;
const MAX_DEVICES = 10;
const MAX_DEVICES = 10;

@Injectable()
export class AuthService {
  constructor(
  private readonly users: UsersRepository,
  private readonly devices: DevicesRepository,
  private readonly tokens: AuthTokensRepository,
  private readonly db: DatabaseService,
  ) {}

  //Warto zauwazyc ze pierwszy bajt w Kluczu Signala to 0x05 
  //registrationId to 14 bitów = 16383
  //Łączna długosc klucza Signala to 33 bajty
  private validateDevice(registrationId: number, identityKeyPublic: Buffer) {
    if (!Number.isInteger(registrationId) || registrationId < 0 || registrationId > 16383) {
      throw new BadRequestException('Nieprawidłowy registrationId');
    }
    if (identityKeyPublic.length !== 33 || identityKeyPublic[0] !== 0x05) {
      throw new BadRequestException('Nieprawidłowy klucz tożsamości');
    }
  }

  // Tworzy urządzenie i token
  private async createDeviceSession(
    conn: Db,
    userId: string,
    device: { registrationId: number; identityKeyPublic: Buffer },
  ): Promise<{ deviceId: number; token: string }> {

    const { maxId, count } = await this.devices.stats(userId, conn);
    if (count >= MAX_DEVICES) {
      throw new ConflictException('Osiągnięto limit urządzeń');
    }
    const deviceId = maxId + 1;

    const devicePk = await this.devices.create({
      userId,
      deviceId,
      registrationId: device.registrationId,
      identityKeyPublic: device.identityKeyPublic,
    }, conn);

    const token = randomBytes(32);
    const tokenHash = createHash('sha256').update(token).digest();
    await this.tokens.create(conn, tokenHash, devicePk);

    return { deviceId, token: token.toString('base64url') };
  }

  async register(
    input: {
    username: string;
    password: string;
    registrationId: number;
    identityKeyPublic: Buffer;
  }): Promise<{ userId: string; username: string }> {
    const username = input.username.trim().toLowerCase();
    if (!USERNAME_RE.test(username)) {
      throw new BadRequestException('Login musi mieć 3–16 znaków (małe litery, cyfry, _)');
    }

    this.validateDevice(input.registrationId, input.identityKeyPublic);

    if (await this.users.findByUsername(username)) {
      throw new ConflictException('Taki użytkownik już istnieje');
    }

    const authHash = Buffer.from(await hash(input.password));

    return this.db.withTransaction(async (conn) => {
      const userId = await this.users.create(conn, { username, authHash });
      const session = await this.createDeviceSession(conn, userId, input);
      return { userId, username, ...session };
    })
  }

  async login(
    input: {
    username: string;
    password: string;
    registrationId: number;
    identityKeyPublic: Buffer;
  }): Promise<{ userId: string; username: string }> {
    this.validateDevice(input.registrationId, input.identityKeyPublic)

    const username = input.username.trim().toLowerCase();
    const user = await this.users.findByUsername(username);

    if (!user) {
      throw new UnauthorizedException('Nieprawidłowy login lub hasło');
    }

    const isValid = await verify(user.auth_hash.toString('utf8'), input.password);
    if (!isValid) {
      throw new UnauthorizedException('Nieprawidłowy login lub hasło');
    }

    const userId = String(user.uid)
    const session = await this.db.withTransaction(async (conn) => 
      this.createDeviceSession(conn, userId, input)
    )
    

    return { userId: userId, username: user.username, ...session };
  }

  async logout(devicePk: string): Promise<void> {
  await this.db.withTransaction(async (conn) => {
    await this.tokens.deleteByDevice(conn, devicePk);
    await this.devices.remove(conn, devicePk);
  });
}
}