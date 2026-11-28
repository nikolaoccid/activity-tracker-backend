import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { KeysetPage, KeysetQuery, listAll } from '../common/pagination/keyset';
import { toPageMeta } from '../common/pagination/page-query';
import { findOrThrow, removeKeepingId } from '../common/persistence/find-or-throw';
import { omitId } from '../common/serialization/omit-id';
import { toDto, toDtos } from '../common/serialization/to-dto';
import { AlreadyEnrolledError, EnrolmentNotFoundError } from './domain/enrolment-errors';
import { CreateStudentOnSchoolYearDto } from './dto/create-student-on-school-year.dto';
import { EnrolledUsersQuery } from './dto/enrolled-users.query';
import { EnrolmentListQuery } from './dto/enrolment-list.query';
import {
  EnrolledUserResponse,
  EnrolledUsersPage,
  StudentOnSchoolYearDetailResponse,
  StudentOnSchoolYearResponse,
} from './dto/student-on-school-year.response';
import { UpdateStudentOnSchoolYearDto } from './dto/update-student-on-school-year.dto';
import { enrolledUsersOrder, enrolledUsersWhere } from './enrolled-users-search';
import { StudentOnSchoolYear } from './entities/student-on-school-year.entity';

/** A child's enrolment in one school year. */
@Injectable()
export class StudentOnSchoolYearService {
  constructor(
    @InjectRepository(StudentOnSchoolYear)
    private readonly enrolments: Repository<StudentOnSchoolYear>,
  ) {}

  async create(dto: CreateStudentOnSchoolYearDto): Promise<StudentOnSchoolYearResponse> {
    const existing = await this.enrolments.findOneBy({
      userId: dto.userId,
      schoolYearId: dto.schoolYearId,
    });
    if (existing) throw new AlreadyEnrolledError();
    const saved = await this.enrolments.save(this.enrolments.create(dto));
    return toDto(StudentOnSchoolYearResponse, saved);
  }

  listAll(query: KeysetQuery): Promise<KeysetPage<StudentOnSchoolYearResponse>> {
    return listAll(this.enrolments, query, { order: { id: 'ASC' } }, (rows) =>
      toDtos(StudentOnSchoolYearResponse, rows),
    );
  }

  /** Lookup by natural key: undefined (empty response) when the child is not enrolled in that year. */
  async findByUserAndSchoolYear({ userId = 0, schoolYearId = 0 }: EnrolmentListQuery) {
    return toDto(
      StudentOnSchoolYearDetailResponse,
      await this.enrolments.findOne({
        where: { userId, schoolYearId },
        relations: ['schoolYear', 'user'],
      }),
    );
  }

  /** Children enrolled in a school year, searchable and sorted, one page at a time. */
  async findEnrolledUsers(
    schoolYearId: number,
    { query, status, sortBy, page, limit }: EnrolledUsersQuery,
  ): Promise<EnrolledUsersPage> {
    const result = await paginate<StudentOnSchoolYear>(
      this.enrolments,
      { page, limit },
      {
        where: enrolledUsersWhere(schoolYearId, status, query),
        relations: ['user'],
        order: enrolledUsersOrder(sortBy),
      },
    );
    const users = result.items.map((row) => ({ ...row.user, schoolYearStatus: row.status }));
    return { items: toDtos(EnrolledUserResponse, users), meta: toPageMeta(result.meta) };
  }

  async findOne(id: number): Promise<StudentOnSchoolYearResponse> {
    return toDto(StudentOnSchoolYearResponse, await this.getEntity(id));
  }

  /** Narrow view for other modules that only need to know which school year an enrolment belongs to. */
  async getSchoolYearId(id: number): Promise<number> {
    return (await this.getEntity(id)).schoolYearId;
  }

  async attendedActivityIds(id: number): Promise<number[]> {
    const enrolment = await this.enrolments.findOne({
      where: { id },
      relations: ['studentOnActivity'],
    });
    return (enrolment?.studentOnActivity ?? []).map((attendance) => attendance.activityId);
  }

  async update(id: number, dto: UpdateStudentOnSchoolYearDto): Promise<StudentOnSchoolYearResponse> {
    const { affected } = await this.enrolments.update(id, omitId(dto));
    if (!affected) throw new EnrolmentNotFoundError(id);
    return this.findOne(id);
  }

  async remove(id: number): Promise<StudentOnSchoolYearResponse> {
    return toDto(StudentOnSchoolYearResponse, await removeKeepingId(this.enrolments, await this.getEntity(id)));
  }

  private async getEntity(id: number) {
    return findOrThrow(this.enrolments, id, EnrolmentNotFoundError);
  }
}
