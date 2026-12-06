import { Body, Controller, HttpCode, Put, Req, UseGuards, Get } from '@nestjs/common';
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
}