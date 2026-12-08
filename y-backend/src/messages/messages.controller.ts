import { Body, Controller, HttpCode, Post, Req, UseGuards, Get } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../auth/auth.guard';
import { MessagesService } from './messages.service';

@Controller('messages')
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @HttpCode(204)
  @Post('send')
  async send(@Req() req: any, @Body() body: any) {
    await this.messages.send(req.auth.devicePk, body);
  }

  @UseGuards(AuthGuard)
  @Get()
  fetch(@Req() req: any) {
    return this.messages.fetch(req.auth.devicePk);
  }

  @UseGuards(AuthGuard)
  @HttpCode(204)
  @Post('ack')
  async ack(@Req() req: any, @Body() body: any) {
    await this.messages.ack(req.auth.devicePk, body);
  }
}