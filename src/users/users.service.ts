import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { KeysetPage, KeysetQuery, listAll } from '../common/pagination/keyset';
import { HashService } from '../common/security/hash.service';
import { toDto, toDtos } from '../common/serialization/to-dto';
import { UserAccount } from './domain/user-account';
import { CreateUserDto } from './dto/create-user.dto';
import { UserResponse } from './dto/user.response';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly hashService: HashService,
  ) {}

  /** New accounts always start as standard users; promoting one to admin is a deliberate database operation. */
  async create({ email, name, password }: CreateUserDto): Promise<UserResponse> {
    const saved = await this.users.save(
      this.users.create({
        email,
        name,
        passwordHash: await this.hashService.hashPassword(password),
      }),
    );
    return toDto(UserResponse, saved);
  }

  list(query: KeysetQuery): Promise<KeysetPage<UserResponse>> {
    return listAll(this.users, query, { order: { id: 'ASC' } }, (rows) =>
      toDtos(UserResponse, rows),
    );
  }

  findAccountByEmail(email: string): Promise<UserAccount | null> {
    return this.users.findOneBy({ email });
  }

  findAccountById(id: number): Promise<UserAccount | null> {
    return this.users.findOneBy({ id });
  }
}
