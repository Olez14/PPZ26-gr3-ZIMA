import { Body, Controller, HttpCode, Put, Req, UseGuards, Get, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../auth/auth.guard';
import { KeysService } from './keys.service';

@Controller('keys')
export class KeysController {
  constructor(private readonly keys: KeysService) {}

  @UseGuards(AuthGuard)
  @HttpCode(204)
  @Put()
  async upload(@Req() req: any, @Body() body: any) {
    await this.keys.upload(req.auth.devicePk, body);
  }

  @UseGuards(AuthGuard)
  @Get('count')
  countOneTime(@Req() req: any) {
    return this.keys.countOneTime(req.auth.devicePk);
  }

  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(200)
  @Post('username')
  getKeysByUsername(@Body() body: any) {
    return this.keys.getKeysByUsername(body);
  }
}