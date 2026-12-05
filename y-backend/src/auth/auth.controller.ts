import { Body, Controller, Post, Req, UseGuards, HttpCode } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';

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

  @UseGuards(AuthGuard)
  @HttpCode(204)
  @Post('logout')
  async logout(@Req() req: any) {
    await this.auth.logout(req.auth.devicePk);
  }
}