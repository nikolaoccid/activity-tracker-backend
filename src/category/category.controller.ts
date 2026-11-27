import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';

import { KeysetQuery, respondWithPage } from '../common/pagination/keyset';
import { PageQuery } from '../common/pagination/page-query';
import { CategoryService } from './category.service';
import { CategoryDto } from './dto/category.dto';
import { CategoryPage, CategoryResponse } from './dto/category.response';

@Controller('category')
@ApiTags('Category')
@ApiBearerAuth()
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Post()
  create(@Body() dto: CategoryDto): Promise<CategoryResponse> {
    return this.categoryService.create(dto);
  }

  @Get()
  findAll(@Query() query: PageQuery): Promise<CategoryPage> {
    return this.categoryService.findAll(query);
  }

  @Get('all')
  async getAllCategories(
    @Query() query: KeysetQuery,
    @Res({ passthrough: true }) response: Response,
  ): Promise<CategoryResponse[]> {
    return respondWithPage(response, await this.categoryService.listAll(query));
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<CategoryResponse> {
    return this.categoryService.findOne(id);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CategoryDto,
  ): Promise<CategoryResponse> {
    return this.categoryService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<CategoryResponse> {
    return this.categoryService.remove(id);
  }
}
