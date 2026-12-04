import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  register(
    @Body()
    body: {
      username: string;
      password: string;
      registrationId: number;
      identityKey: string;
    },
  ) {
    return this.auth.register({
      username: body.username,
      password: body.password,
      registrationId: body.registrationId,
      identityKeyPublic: Buffer.from(body.identityKey, 'base64'),
    });
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  login(
    @Body()
    body: {
      username: string;
      password: string;
      registrationId: number;
      identityKey: string;
    },
  ) {
    return this.auth.login({
      username: body.username,
      password: body.password,
      registrationId: body.registrationId,
      identityKeyPublic: Buffer.from(body.identityKey, 'base64'),
    });
  }
}