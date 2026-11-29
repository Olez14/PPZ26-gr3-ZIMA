import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(
    @Body()
    body: {
      username: string;
      password: string;
      identityKey: string;
    },
  ) {
    return this.auth.register({
      username: body.username,
      password: body.password,
      identityKeyPublic: Buffer.from(body.identityKey, 'base64'),
    });
  }
}