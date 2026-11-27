import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, In, Not, Repository } from 'typeorm';

import { KeysetPage, listAll, UNPAGED_ROW_CAP } from '../common/pagination/keyset';
import { omitId } from '../common/serialization/omit-id';
import { toDto, toDtos } from '../common/serialization/to-dto';
import { StudentOnSchoolYearService } from '../student-on-school-year/student-on-school-year.service';
import { ActivityNotFoundError } from './domain/activity-errors';
import { ActivityDetailResponse, ActivityResponse } from './dto/activity.response';
import { ActivityListQuery } from './dto/activity-list.query';
import { CreateActivityDto } from './dto/create-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';
import { Activity } from './entities/activity.entity';

const WITH_ASSOCIATE_AND_YEAR = ['projectAssociate', 'schoolYear'];

@Injectable()
export class ActivityService {
  constructor(
    @InjectRepository(Activity)
    private readonly activities: Repository<Activity>,
    private readonly enrolments: StudentOnSchoolYearService,
  ) {}

  async create(dto: CreateActivityDto): Promise<ActivityResponse> {
    const saved = await this.activities.save(this.activities.create(dto));
    return toDto(ActivityResponse, saved);
  }

  async find(query: ActivityListQuery): Promise<KeysetPage<ActivityDetailResponse>> {
    const { query: text, schoolYearId, activityStatus, studentOnSchoolYearId } = query;
    if (!text && !schoolYearId && !activityStatus && !studentOnSchoolYearId) {
      return listAll(
        this.activities,
        query,
        { relations: WITH_ASSOCIATE_AND_YEAR, order: { activityName: 'ASC' } },
        (rows) => toDtos(ActivityDetailResponse, rows),
      );
    }

    const base: FindOptionsWhere<Activity> = {
      ...(schoolYearId ? { schoolYearId } : {}),
      ...(activityStatus ? { activityStatus } : {}),
    };
    if (studentOnSchoolYearId) {
      const attended = await this.enrolments.attendedActivityIds(studentOnSchoolYearId);
      if (attended.length > 0) base.id = Not(In(attended));
    }
    const rows = await this.activities.find({
      where: text ? this.matching(text, base) : base,
      relations: WITH_ASSOCIATE_AND_YEAR,
      order: { activityName: 'ASC' },
      take: UNPAGED_ROW_CAP,
    });
    return { items: toDtos(ActivityDetailResponse, rows) };
  }

  async findOne(id: number): Promise<ActivityDetailResponse> {
    return toDto(ActivityDetailResponse, await this.getEntity(id));
  }

  /** Narrow view for other modules that only need to know which school year an activity runs in. */
  async getSchoolYearId(id: number): Promise<number> {
    const activity = await this.activities.findOne({
      where: { id },
      select: { id: true, schoolYearId: true },
    });
    if (!activity) throw new ActivityNotFoundError(id);
    return activity.schoolYearId;
  }

  async update(id: number, dto: UpdateActivityDto): Promise<ActivityResponse> {
    const { affected } = await this.activities.update(id, omitId(dto));
    if (!affected) throw new ActivityNotFoundError(id);
    return toDto(ActivityResponse, await this.activities.findOneBy({ id }));
  }

  async remove(id: number): Promise<ActivityDetailResponse> {
    const activity = await this.getEntity(id);
    return toDto(ActivityDetailResponse, await this.activities.remove(activity));
  }

  private async getEntity(id: number) {
    const activity = await this.activities.findOne({
      where: { id },
      relations: WITH_ASSOCIATE_AND_YEAR,
    });
    if (!activity) throw new ActivityNotFoundError(id);
    return activity;
  }

  /** Text search over the activity name and its club's name and e-mail, combined with the other filters. */
  private matching(text: string, base: FindOptionsWhere<Activity>): FindOptionsWhere<Activity>[] {
    const like = ILike(`%${text}%`);
    return [
      { ...base, activityName: like },
      { ...base, projectAssociate: { clubName: like } },
      { ...base, projectAssociate: { email: like } },
    ];
  }
}
