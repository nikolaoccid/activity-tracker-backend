import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { SchoolYear } from '../school-year/entities/school-year.entity';
import { StudentOnSchoolYear } from '../student-on-school-year/entities/student-on-school-year.entity';
import { SchoolYearExport } from './domain/export-records';
import { buildWorkbook } from './domain/workbook';

/** Read-only report over several modules' tables, so it reads their entities directly. */
@Injectable()
export class ExportService {
  constructor(
    @InjectRepository(SchoolYear)
    private readonly schoolYears: Repository<SchoolYear>,
    @InjectRepository(StudentOnSchoolYear)
    private readonly enrolments: Repository<StudentOnSchoolYear>,
  ) {}

  /** Every school year, newest first, as an .xlsx file. */
  async exportProjectUsers(): Promise<Buffer> {
    // A full export is the point: every school year and enrolment, so no row limit here.
    // Size is bounded by the data of a single organisation (a few thousand rows).
    const years = await this.schoolYears.find({ order: { startYear: 'DESC' } });
    const sheets: SchoolYearExport[] = [];
    for (const { id, startYear } of years) {
      sheets.push({ startYear, enrolments: await this.enrolmentsOf(id) });
    }
    return Buffer.from(await buildWorkbook(sheets).xlsx.writeBuffer());
  }

  /** All enrolments of one school year, unbounded on purpose (see exportProjectUsers). */
  private enrolmentsOf(schoolYearId: number) {
    return this.enrolments.find({
      where: { schoolYear: { id: schoolYearId } },
      order: { dateOfEnrollment: 'DESC', studentOnActivity: { createdAt: 'DESC' } },
      relations: [
        'user',
        'studentOnActivity',
        'studentOnActivity.activity',
        'studentOnActivity.activity.projectAssociate',
      ],
    });
  }
}
