import { Controller, Get, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiProduces, ApiTags } from '@nestjs/swagger';

import { ExportService } from './export.service';

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

@Controller('export')
@ApiBearerAuth()
@ApiTags('Export')
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Get('/project-users/')
  @ApiProduces(XLSX)
  async projectUsersExport(): Promise<StreamableFile> {
    const file = await this.exportService.exportProjectUsers();
    return new StreamableFile(file, {
      type: XLSX,
      disposition: 'attachment; filename=project-users.xlsx',
    });
  }
}
