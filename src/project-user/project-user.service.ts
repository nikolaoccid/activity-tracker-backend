import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';
import { In, Repository } from 'typeorm';

import { toPageMeta } from '../common/pagination/page-query';
import { findOrThrow, removeKeepingId } from '../common/persistence/find-or-throw';
import { omitId } from '../common/serialization/omit-id';
import { toDto, toDtos } from '../common/serialization/to-dto';
import { StudentOnActivityService } from '../student-on-activity/student-on-activity.service';
import { ProjectUserNotFoundError } from './domain/project-user-errors';
import { CreateProjectUserDto } from './dto/create-project-user.dto';
import { ProjectUserPage, ProjectUserResponse, ProjectUserWithEnrolmentsResponse } from './dto/project-user.response';
import { ProjectUserListQuery } from './dto/project-user-list.query';
import { UpdateProjectUserDto } from './dto/update-project-user.dto';
import { ProjectUser } from './entities/project-user.entity';
import { searchProjectUsers } from './project-user-search';

@Injectable()
export class ProjectUserService {
  constructor(
    @InjectRepository(ProjectUser)
    private readonly projectUsers: Repository<ProjectUser>,
    private readonly studentOnActivityService: StudentOnActivityService,
  ) {}

  async create(dto: CreateProjectUserDto) {
    const saved = await this.projectUsers.save(
      this.projectUsers.create({ ...dto, school: dto.school ?? '', email: dto.email ?? '' }),
    );
    return toDto(ProjectUserResponse, saved);
  }

  async findAll({ query, page, limit, schoolYearId }: ProjectUserListQuery): Promise<ProjectUserPage> {
    const where = query ? await this.searchWhere(query, schoolYearId) : undefined;
    const result = await paginate<ProjectUser>(
      this.projectUsers,
      { page, limit },
      { order: { childSurname: 'ASC' }, relations: ['studentOnSchoolYear'], where },
    );
    return {
      items: toDtos(ProjectUserWithEnrolmentsResponse, result.items),
      meta: toPageMeta(result.meta),
    };
  }

  async findOne(id: number): Promise<ProjectUserResponse> {
    const user = await findOrThrow(this.projectUsers, id, ProjectUserNotFoundError);
    return toDto(ProjectUserResponse, user);
  }

  async update(id: number, dto: UpdateProjectUserDto): Promise<ProjectUserResponse> {
    const { affected } = await this.projectUsers.update(id, omitId(dto));
    if (!affected) throw new ProjectUserNotFoundError(id);
    return this.findOne(id);
  }

  async remove(id: number): Promise<ProjectUserResponse> {
    const user = await findOrThrow(this.projectUsers, id, ProjectUserNotFoundError);
    return toDto(ProjectUserResponse, await removeKeepingId(this.projectUsers, user));
  }

  /** With a school year the search also matches the activities a child attends in that year. */
  private async searchWhere(query: string, schoolYearId?: number) {
    if (!schoolYearId) return searchProjectUsers(query);
    const idsFromActivities = await this.studentOnActivityService.projectUserIdsMatching(schoolYearId, query);
    return [{ id: In(idsFromActivities) }, ...searchProjectUsers(query)];
  }
}
