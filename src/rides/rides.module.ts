import { Module } from '@nestjs/common';
import { RidesService } from './rides.service';
import { RidesController } from './rides.controller';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  providers: [RidesService, PrismaService],
  controllers: [RidesController],
  exports: [RidesService],
})
export class RidesModule {}
