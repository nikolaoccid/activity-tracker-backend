import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UserRequest } from './entities/user-request.entity';
import { UserRequestController } from './user-request.controller';
import { UserRequestService } from './user-request.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserRequest])],
  providers: [UserRequestService],
  controllers: [UserRequestController],
})
export class UserRequestModule {}
