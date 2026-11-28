import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';
import { In, Repository } from 'typeorm';

import { toPageMeta } from '../common/pagination/page-query';
import { InMemoryPage } from '../common/pagination/pagination';
import { findOrThrow } from '../common/persistence/find-or-throw';
import { omitId } from '../common/serialization/omit-id';
import { toDto, toDtos } from '../common/serialization/to-dto';
import { StudentOnActivityService } from '../student-on-activity/student-on-activity.service';
import { ProjectUserNotFoundError } from './domain/project-user-errors';
import { CreateProjectUserDto } from './dto/create-project-user.dto';
import {
  ProjectUserPage,
  ProjectUserResponse,
  ProjectUserWithEnrolmentsResponse,
} from './dto/project-user.response';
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

  async findAll({
    query,
    page,
    limit,
    schoolYearId,
  }: ProjectUserListQuery): Promise<ProjectUserPage> {
    if (query && schoolYearId) {
      return this.searchIncludingActivities(query, schoolYearId, page, limit);
    }
    const result = await paginate<ProjectUser>(
      this.projectUsers,
      { page, limit },
      {
        order: { childSurname: 'ASC' },
        relations: ['studentOnSchoolYear'],
        where: query ? searchProjectUsers(query) : undefined,
      },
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
    return toDto(ProjectUserResponse, await this.projectUsers.remove(user));
  }

  private async searchIncludingActivities(
    query: string,
    schoolYearId: number,
    page: number,
    limit: number,
  ): Promise<ProjectUserPage> {
    const idsFromActivities = await this.studentOnActivityService.projectUserIdsMatching(
      schoolYearId,
      query,
    );
    const users = await this.projectUsers.find({
      order: { childSurname: 'ASC' },
      relations: ['studentOnSchoolYear'],
      where: [{ id: In(idsFromActivities) }, ...searchProjectUsers(query)],
    });
    const { items, meta } = new InMemoryPage(users, { page, limit }).getPage();
    return { items: toDtos(ProjectUserWithEnrolmentsResponse, items), meta };
  }
}
