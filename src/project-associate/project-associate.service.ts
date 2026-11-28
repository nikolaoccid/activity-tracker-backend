import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';

import { PageQuery, toPageMeta } from '../common/pagination/page-query';
import { findOrThrow } from '../common/persistence/find-or-throw';
import { omitId } from '../common/serialization/omit-id';
import { toDto, toDtos } from '../common/serialization/to-dto';
import { ProjectAssociateNotFoundError } from './domain/project-associate-errors';
import { CreateProjectAssociateDto } from './dto/create-project-associate.dto';
import {
  ProjectAssociateDetailResponse,
  ProjectAssociatePage,
  ProjectAssociateResponse,
} from './dto/project-associate.response';
import { UpdateProjectAssociateDto } from './dto/update-project-associate.dto';
import { ProjectAssociate } from './entities/project-associate.entity';

@Injectable()
export class ProjectAssociateService {
  constructor(
    @InjectRepository(ProjectAssociate)
    private readonly associates: Repository<ProjectAssociate>,
  ) {}

  async create(dto: CreateProjectAssociateDto) {
    const saved = await this.associates.save(this.associates.create(dto));
    return toDto(ProjectAssociateResponse, saved);
  }

  async findAll({ query, page, limit }: PageQuery): Promise<ProjectAssociatePage> {
    const result = await paginate<ProjectAssociate>(
      this.associates,
      { page, limit },
      {
        order: { clubName: 'ASC' },
        where: query ? this.searchBy(query) : undefined,
      },
    );
    return {
      items: toDtos(ProjectAssociateResponse, result.items),
      meta: toPageMeta(result.meta),
    };
  }

  async findOne(id: number): Promise<ProjectAssociateDetailResponse> {
    const associate = await findOrThrow(this.associates, id, ProjectAssociateNotFoundError, [
      'activity',
      'category',
    ]);
    return toDto(ProjectAssociateDetailResponse, associate);
  }

  async update(id: number, dto: UpdateProjectAssociateDto): Promise<ProjectAssociateResponse> {
    const { affected } = await this.associates.update(id, omitId(dto));
    if (!affected) throw new ProjectAssociateNotFoundError(id);
    return toDto(
      ProjectAssociateResponse,
      await findOrThrow(this.associates, id, ProjectAssociateNotFoundError),
    );
  }

  async remove(id: number): Promise<ProjectAssociateDetailResponse> {
    const associate = await findOrThrow(this.associates, id, ProjectAssociateNotFoundError, [
      'activity',
      'category',
    ]);
    return toDto(ProjectAssociateDetailResponse, await this.associates.remove(associate));
  }

  private searchBy(query: string): FindOptionsWhere<ProjectAssociate>[] {
    const like = ILike(`%${query}%`);
    return [
      { clubName: like },
      { email: like },
      { mobilePhone: like },
      { contactPerson: like },
      { category: { categoryName: like } },
      { activity: { activityName: like } },
    ];
  }
}
