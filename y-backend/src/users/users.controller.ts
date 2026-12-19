import {Controller, Get} from '@nestjs/common';
import { UsersRepository } from './users.repository';

@Controller("users")
export class UsersController {
    constructor(private readonly users: UsersRepository){}

    @Get()
  async findAll() {
    const rows = await this.users.findAll();
    return rows.map((u) => ({
      id: String(u.uid),
      username: u.username,
      identityKey: u.identity_key_public?.toString('base64') ?? '',
    }));
}
}