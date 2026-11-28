import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { ActivityModule } from './activity/activity.module';
import { AuthModule } from './auth/auth.module';
import { CategoryModule } from './category/category.module';
import { AppConfig } from './common/config/app-config';
import { ConfigModule } from './common/config/config.module';
import { DatabaseModule } from './common/database/database.module';
import { AllExceptionsFilter } from './common/errors/all-exceptions.filter';
import { HealthModule } from './common/health/health.module';
import { LoggingModule } from './common/logging/logging.module';
import { ExportModule } from './export/export.module';
import { ProjectAssociateModule } from './project-associate/project-associate.module';
import { ProjectUserModule } from './project-user/project-user.module';
import { SchoolYearModule } from './school-year/school-year.module';
import { StatisticsModule } from './statistics/statistics.module';
import { StudentOnActivityModule } from './student-on-activity/student-on-activity.module';
import { StudentOnSchoolYearModule } from './student-on-school-year/student-on-school-year.module';
import { UserRequestModule } from './user-request/user-request.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule,
    LoggingModule,
    DatabaseModule,
    ThrottlerModule.forRootAsync({
      inject: [AppConfig],
      useFactory: ({ http }: AppConfig) => ({
        // throttler 6 counts the window in milliseconds
        throttlers: [{ ttl: http.throttleTtlSeconds * 1000, limit: http.throttleLimit }],
      }),
    }),
    HealthModule,
    AuthModule,
    UsersModule,
    SchoolYearModule,
    CategoryModule,
    ProjectUserModule,
    ProjectAssociateModule,
    ActivityModule,
    StudentOnSchoolYearModule,
    StudentOnActivityModule,
    StatisticsModule,
    ExportModule,
    UserRequestModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
