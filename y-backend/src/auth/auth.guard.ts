import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { AuthTokensRepository } from './auth.repository';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly tokens: AuthTokensRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();

    //
    const token = (req.headers.authorization ?? '').replace('Bearer ', '');

    //W bazie trzymamy tylko hash tokenu a nie sam token!
    const tokenHash = createHash('sha256')
      .update(Buffer.from(token, 'base64url'))
      .digest();

    const row = await this.tokens.findActive(tokenHash);
    if (!row) {
      throw new UnauthorizedException();
    }

    req.auth = {
      devicePk: String(row.device_pk),
      userId: String(row.user_id),
      deviceId: row.device_id,
    };
    return true;
  }
}