import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';

import { KeysetPage, KeysetQuery, listAll, UNPAGED_ROW_CAP } from '../common/pagination/keyset';
import { findOrThrow, removeKeepingId } from '../common/persistence/find-or-throw';
import { omitId } from '../common/serialization/omit-id';
import { toDto, toDtos } from '../common/serialization/to-dto';
import { UserRequestNotFoundError } from './domain/user-request-errors';
import { CreateUserRequestDto } from './dto/create-user-request.dto';
import { UpdateUserRequestDto } from './dto/update-user-request.dto';
import { UserRequestResponse } from './dto/user-request.response';
import { UserRequestListQuery } from './dto/user-request-list.query';
import { UserRequest } from './entities/user-request.entity';

/** Purchase requests made for a child; an admin approves or rejects them by changing the status. */
@Injectable()
export class UserRequestService {
  constructor(
    @InjectRepository(UserRequest)
    private readonly requests: Repository<UserRequest>,
  ) {}

  async find(query: UserRequestListQuery): Promise<KeysetPage<UserRequestResponse>> {
    const { studentOnSchoolYearId, studentOnActivityId } = query;
    if (!studentOnSchoolYearId && !studentOnActivityId) {
      return this.listAll(query);
    }
    const where: FindOptionsWhere<UserRequest> = {
      ...(studentOnSchoolYearId ? { studentOnSchoolYearId } : {}),
      ...(studentOnActivityId ? { studentOnActivityId } : {}),
    };
    const rows = await this.requests.find({ where, take: UNPAGED_ROW_CAP });
    return { items: toDtos(UserRequestResponse, rows) };
  }

  async findOne(id: number): Promise<UserRequestResponse> {
    return toDto(UserRequestResponse, await this.getEntity(id));
  }

  async create(dto: CreateUserRequestDto): Promise<UserRequestResponse> {
    const saved = await this.requests.save(this.requests.create(dto));
    return toDto(UserRequestResponse, saved);
  }

  async update(id: number, dto: UpdateUserRequestDto): Promise<UserRequestResponse> {
    const { affected } = await this.requests.update(id, omitId(dto));
    if (!affected) throw new UserRequestNotFoundError(id);
    return this.findOne(id);
  }

  async remove(id: number): Promise<UserRequestResponse> {
    return toDto(UserRequestResponse, await removeKeepingId(this.requests, await this.getEntity(id)));
  }

  private listAll(query: KeysetQuery) {
    return listAll(this.requests, query, { order: { id: 'ASC' } }, (rows) => toDtos(UserRequestResponse, rows));
  }

  private async getEntity(id: number) {
    return findOrThrow(this.requests, id, UserRequestNotFoundError);
  }
}
