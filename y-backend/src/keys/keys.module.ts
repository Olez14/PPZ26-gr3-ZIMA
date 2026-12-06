import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { KeysController } from './keys.controller';
import { KeysService } from './keys.service';
import { KeysRepository } from './keys.repository';

@Module({
  imports: [AuthModule],
  controllers: [KeysController],
  providers: [KeysService, KeysRepository],
})
export class KeysModule {}
