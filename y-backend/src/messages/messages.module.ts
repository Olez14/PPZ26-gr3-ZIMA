import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { DevicesModule } from '../devices/devices.module';
import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';
import { MessagesRepository } from './messages.repository';
import { ConnectionsService } from './connections.service';
import { MessagesGateway } from './messages.gateway';
import { PresenceService } from './presence.service';

@Module({
  imports: [AuthModule, UsersModule, DevicesModule],
  controllers: [MessagesController],
  providers: [MessagesService, MessagesRepository, ConnectionsService, MessagesGateway, PresenceService],
})
export class MessagesModule {}