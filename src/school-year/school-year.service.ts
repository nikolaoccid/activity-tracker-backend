import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { PageQuery, toPageMeta } from '../common/pagination/page-query';
import { toDto, toDtos } from '../common/serialization/to-dto';
import { InvalidSchoolYearError, SchoolYearNotFoundError } from './domain/school-year-errors';
import { isValidSchoolYear, matchesYearText } from './domain/school-year-rules';
import { SchoolYearDto } from './dto/school-year.dto';
import { SchoolYearPage, SchoolYearResponse } from './dto/school-year.response';
import { SchoolYear } from './entities/school-year.entity';

@Injectable()
export class SchoolYearService {
  constructor(
    @InjectRepository(SchoolYear)
    private readonly schoolYears: Repository<SchoolYear>,
  ) {}

  async create(dto: SchoolYearDto): Promise<SchoolYearResponse> {
    this.assertValid(dto);
    const saved = await this.schoolYears.save(
      this.schoolYears.create({
        startYear: dto.startYear,
        endYear: dto.endYear,
      }),
    );
    return toDto(SchoolYearResponse, saved);
  }

  /** The text filter narrows the items of the requested page; the page meta still describes the unfiltered list. */
  async findAll({ query, page, limit }: PageQuery): Promise<SchoolYearPage> {
    const result = await paginate<SchoolYear>(
      this.schoolYears,
      { page, limit },
      { order: { startYear: 'DESC' } },
    );
    const items = query
      ? result.items.filter((year) => matchesYearText(year, query))
      : result.items;
    return { items: toDtos(SchoolYearResponse, items), meta: toPageMeta(result.meta) };
  }

  async getById(id: number): Promise<SchoolYearResponse> {
    const schoolYear = await this.schoolYears.findOneBy({ id });
    if (!schoolYear) throw new SchoolYearNotFoundError(id);
    return toDto(SchoolYearResponse, schoolYear);
  }

  /** Existence check by natural key: undefined (empty response) when there is no such year. */
  async findByStartYear(startYear: number) {
    return toDto(SchoolYearResponse, await this.schoolYears.findOneBy({ startYear }));
  }

  async update(id: number, dto: SchoolYearDto): Promise<SchoolYearResponse> {
    this.assertValid(dto);
    const { affected } = await this.schoolYears.update(id, {
      startYear: dto.startYear,
      endYear: dto.endYear,
    });
    if (!affected) throw new SchoolYearNotFoundError(id);
    return this.getById(id);
  }

  async remove(id: number): Promise<SchoolYearResponse> {
    const schoolYear = await this.schoolYears.findOneBy({ id });
    if (!schoolYear) throw new SchoolYearNotFoundError(id);
    return toDto(SchoolYearResponse, await this.schoolYears.remove(schoolYear));
  }

  private assertValid(dto: SchoolYearDto) {
    if (!isValidSchoolYear(dto)) throw new InvalidSchoolYearError();
  }
}
