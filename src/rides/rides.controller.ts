import { Controller, Post, Body, Param, Put } from '@nestjs/common';
import { RidesService } from './rides.service';

@Controller('rides')
export class RidesController {
  constructor(private readonly ridesService: RidesService) {}

  @Post('request')
  async requestRide(@Body() body: any) {
    return this.ridesService.requestRide(body);
  }

  @Put(':id/accept')
  async acceptRide(@Param('id') id: string, @Body() body: { driverId: string }) {
    return this.ridesService.acceptRide(id, body.driverId);
  }

  @Put(':id/complete')
  async completeRide(@Param('id') id: string) {
    return this.ridesService.completeRide(id);
  }
}
