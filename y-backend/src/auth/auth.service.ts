import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { UsersRepository } from '../users/users.repository';

const USERNAME_RE = /^[a-z0-9_]{3,16}$/;

@Injectable()
export class AuthService {
  constructor(private readonly users: UsersRepository) {}

  async register(input: {
    username: string;
    password: string;
    identityKeyPublic: Buffer;
  }): Promise<{ userId: string; username: string }> {
    const username = input.username.trim().toLowerCase();
    if (!USERNAME_RE.test(username)) {
      throw new BadRequestException('Login musi mieć 3–16 znaków (małe litery, cyfry, _)');
    }

    if (await this.users.findByUsername(username)) {
      throw new ConflictException('Taki użytkownik już istnieje');
    }

    const authHash = Buffer.from(await hash(input.password));
    const userId = await this.users.create({
      username,
      authHash,
      identityKeyPublic: input.identityKeyPublic,
    });

    return { userId, username };
  }
  async login(input: {
    username: string;
    password: string;
  }): Promise<{ userId: string; username: string }> {
    const username = input.username.trim().toLowerCase();
    const user = await this.users.findByUsername(username);

    if (!user) {
      throw new UnauthorizedException('Nieprawidłowy login lub hasło');
    }

    const isValid = await verify(user.auth_hash.toString('utf8'), input.password);
    if (!isValid) {
      throw new UnauthorizedException('Nieprawidłowy login lub hasło');
    }

    return {
      userId: String(user.uid),
      username: user.username,
    };
  }
}