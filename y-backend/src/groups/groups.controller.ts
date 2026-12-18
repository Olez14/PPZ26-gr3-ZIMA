import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../auth/auth.guard';
import { GroupsService } from './groups.service';

@Controller('groups')
export class GroupsController {
  constructor(private readonly groups: GroupsService) {}

  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post()
  create(@Req() req: any, @Body() body: any) {
    return this.groups.create(req.auth.userId, body);
  }

  @UseGuards(AuthGuard)
  @Get()
  list(@Req() req: any) {
    return this.groups.list(req.auth.userId);
  }

  @UseGuards(AuthGuard)
  @Get(':id')
  get(@Req() req: any, @Param('id') id: string) {
    return this.groups.get(req.auth.userId, id);
  }
}