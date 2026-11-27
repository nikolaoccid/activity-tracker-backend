import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsOrder, FindOptionsWhere, ILike, Repository } from 'typeorm';

import { KeysetPage, KeysetQuery, listAll } from '../common/pagination/keyset';
import { InMemoryPage } from '../common/pagination/pagination';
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
    const base: FindOptionsWhere<StudentOnSchoolYear> = {
      schoolYearId,
      ...(status ? { status } : {}),
    };
    const order: FindOptionsOrder<StudentOnSchoolYear> =
      sortBy === 'dateOfEnrollment'
        ? { dateOfEnrollment: 'DESC' }
        : { user: { childSurname: 'ASC' } };

    const rows = await this.enrolments.find({
      where: query ? this.matching(query, base) : base,
      relations: ['user'],
      order,
    });
    const users = rows.map((row) => ({
      ...row.user,
      schoolYearStatus: row.status,
    }));
    const { items, meta } = new InMemoryPage(users, { page, limit }).getPage();
    return { items: toDtos(EnrolledUserResponse, items), meta };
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

  async update(
    id: number,
    dto: UpdateStudentOnSchoolYearDto,
  ): Promise<StudentOnSchoolYearResponse> {
    const { affected } = await this.enrolments.update(id, omitId(dto));
    if (!affected) throw new EnrolmentNotFoundError(id);
    return this.findOne(id);
  }

  async remove(id: number): Promise<StudentOnSchoolYearResponse> {
    return toDto(
      StudentOnSchoolYearResponse,
      await this.enrolments.remove(await this.getEntity(id)),
    );
  }

  private async getEntity(id: number) {
    const enrolment = await this.enrolments.findOneBy({ id });
    if (!enrolment) throw new EnrolmentNotFoundError(id);
    return enrolment;
  }

  /** The child's own fields, or the activities, clubs and categories the child attends. */
  private matching(
    text: string,
    base: FindOptionsWhere<StudentOnSchoolYear>,
  ): FindOptionsWhere<StudentOnSchoolYear>[] {
    const like = ILike(`%${text}%`);
    const activity = (where: FindOptionsWhere<StudentOnSchoolYear>['studentOnActivity']) => ({
      ...base,
      studentOnActivity: where,
    });
    return [
      activity({ activity: { activityName: like } }),
      activity({ activity: { projectAssociate: { clubName: like } } }),
      activity({
        activity: { projectAssociate: { category: { categoryName: like } } },
      }),
      ...[
        'oib',
        'childName',
        'childSurname',
        'guardianName',
        'guardianSurname',
        'email',
        'mobilePhone',
        'school',
        'address',
        'city',
      ].map((field) => ({ ...base, user: { [field]: like } })),
    ];
  }
}
