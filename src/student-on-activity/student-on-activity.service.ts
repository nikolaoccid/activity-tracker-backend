import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';

import { ActivityService } from '../activity/activity.service';
import { KeysetPage, KeysetQuery, listAll, UNPAGED_ROW_CAP } from '../common/pagination/keyset';
import { omitId } from '../common/serialization/omit-id';
import { toDto, toDtos } from '../common/serialization/to-dto';
import { StudentOnSchoolYearService } from '../student-on-school-year/student-on-school-year.service';
import { AttendanceNotFoundError, SchoolYearMismatchError } from './domain/attendance-errors';
import { isInSameSchoolYear } from './domain/enrollment-rules';
import { CreateStudentOnActivityDto } from './dto/create-student-on-activity.dto';
import {
  StudentOnActivityDetailResponse,
  StudentOnActivityResponse,
} from './dto/student-on-activity.response';
import { UpdateStudentOnActivityDto } from './dto/update-student-on-activity.dto';
import { StudentOnActivity } from './entities/student-on-activity.entity';

const WITH_ACTIVITY_AND_ENROLMENT = [
  'activity',
  'studentOnSchoolYear',
  'activity.projectAssociate',
];

/** A child attending an activity (an enrolment in a school year joined with an activity). */
@Injectable()
export class StudentOnActivityService {
  constructor(
    @InjectRepository(StudentOnActivity)
    private readonly attendances: Repository<StudentOnActivity>,
    private readonly activityService: ActivityService,
    private readonly enrolments: StudentOnSchoolYearService,
  ) {}

  async create(dto: CreateStudentOnActivityDto): Promise<StudentOnActivityResponse> {
    await this.assertSameSchoolYear(dto.activityId, dto.studentOnSchoolYearId);
    const saved = await this.attendances.save(this.attendances.create(dto));
    return toDto(StudentOnActivityResponse, saved);
  }

  listAll(query: KeysetQuery): Promise<KeysetPage<StudentOnActivityDetailResponse>> {
    return listAll(
      this.attendances,
      query,
      { relations: WITH_ACTIVITY_AND_ENROLMENT, order: { id: 'ASC' } },
      (rows) => toDtos(StudentOnActivityDetailResponse, rows),
    );
  }

  async findAllByStudentOnSchoolYear(studentOnSchoolYearId: number) {
    const rows = await this.attendances.find({
      where: { studentOnSchoolYear: { id: studentOnSchoolYearId } },
      relations: WITH_ACTIVITY_AND_ENROLMENT,
      order: { activity: { activityName: 'ASC' } },
      take: UNPAGED_ROW_CAP,
    });
    return toDtos(StudentOnActivityDetailResponse, rows);
  }

  /** Ids of the children attending an activity that matches the text, within a school year. */
  async projectUserIdsMatching(schoolYearId: number, query: string): Promise<number[]> {
    const like = ILike(`%${query}%`);
    const inYear = { studentOnSchoolYear: { schoolYear: { id: schoolYearId } } };
    const rows = await this.attendances.find({
      where: [
        { activity: { activityName: like }, ...inYear },
        { activity: { projectAssociate: { clubName: like } } },
        { activity: { projectAssociate: { category: { categoryName: like } } }, ...inYear },
      ],
      relations: ['studentOnSchoolYear', 'studentOnSchoolYear.user'],
      take: UNPAGED_ROW_CAP,
    });
    return rows.map((row) => row.studentOnSchoolYear.user.id);
  }

  async findOne(id: number): Promise<StudentOnActivityResponse> {
    return toDto(StudentOnActivityResponse, await this.getEntity(id));
  }

  /** An update without an unenrolment date re-opens the attendance. */
  async update(id: number, dto: UpdateStudentOnActivityDto): Promise<StudentOnActivityResponse> {
    const current = await this.getEntity(id);
    await this.assertSameSchoolYear(
      dto.activityId ?? current.activityId,
      dto.studentOnSchoolYearId ?? current.studentOnSchoolYearId,
    );
    await this.attendances.update(id, {
      ...omitId(dto),
      unenrollmentDate: dto.unenrollmentDate ?? null,
    });
    return this.findOne(id);
  }

  async remove(id: number): Promise<StudentOnActivityResponse> {
    return toDto(
      StudentOnActivityResponse,
      await this.attendances.remove(await this.getEntity(id)),
    );
  }

  private async getEntity(id: number) {
    const attendance = await this.attendances.findOneBy({ id });
    if (!attendance) throw new AttendanceNotFoundError(id);
    return attendance;
  }

  private async assertSameSchoolYear(activityId: number, studentOnSchoolYearId: number) {
    const [activityYear, enrolmentYear] = await Promise.all([
      this.activityService.getSchoolYearId(activityId),
      this.enrolments.getSchoolYearId(studentOnSchoolYearId),
    ]);
    if (!isInSameSchoolYear({ schoolYearId: activityYear }, { schoolYearId: enrolmentYear })) {
      throw new SchoolYearMismatchError();
    }
  }
}
