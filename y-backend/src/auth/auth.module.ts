import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthTokensRepository } from './auth.repository';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { DevicesModule } from '../devices/devices.module';
import { AuthGuard } from './auth.guard';

@Module({
  imports: [UsersModule, DevicesModule],
  controllers: [AuthController],
  providers: [AuthService, AuthTokensRepository, AuthGuard],
  exports: [AuthGuard, AuthTokensRepository],
})
export class AuthModule {}