import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { hash } from '@node-rs/argon2';
import { UsersRepository } from '../users/users.repository';

const USERNAME_RE = /^[a-z0-9_]{3,32}$/;

@Injectable()
export class AuthService {
  constructor(private readonly users: UsersRepository) {}

  async register(input: {
    username: string;
    password: string;
    identityKeyPublic: Buffer;
  }): Promise<{ userId: string }> {
    const username = input.username.trim().toLowerCase();
    if (!USERNAME_RE.test(username)) {
      throw new BadRequestException('Invalid username');
    }

    if (await this.users.findByUsername(username)) {
      throw new ConflictException('Username already taken');
    }

    const authHash = Buffer.from(await hash(input.password));
    const userId = await this.users.create({
    username,
    authHash,
    identityKeyPublic: input.identityKeyPublic,
    });

    return { userId };
  }
}