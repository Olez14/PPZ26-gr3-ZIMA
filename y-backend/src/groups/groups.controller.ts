import { Body, Controller, Get, Param, Post, Req, UseGuards, Put, HttpCode } from '@nestjs/common';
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

  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @Post(':id/members')
  addMembers(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.groups.addMembers(req.auth.userId, id, body);
  }

  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @Post(':id/members/remove')
  removeMember(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.groups.removeMember(req.auth.userId, id, body);
  }

  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @Post(':id/role')
  setRole(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.groups.setRole(req.auth.userId, id, body);
  }

  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @Put(':id/metadata')
  updateMetadata(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.groups.updateMetadata(req.auth.userId, id, body);
  }

  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(204)
  @Post(':id/leave')
  async leave(@Req() req: any, @Param('id') id: string) {
    await this.groups.leave(req.auth.userId, id);
  }
}