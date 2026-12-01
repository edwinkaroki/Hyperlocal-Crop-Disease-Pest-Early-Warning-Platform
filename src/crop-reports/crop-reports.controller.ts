import { Body, Controller, Get, Post } from '@nestjs/common';
import { CropReportsService } from './crop-reports.service.js';

@Controller('crop-reports')
export class CropReportsController {
  constructor(private readonly cropReportsService: CropReportsService) {}

  @Post()
  create(
    @Body()
    body: {
      crop: string;
      symptoms: string;
      location: string;
      ward: string;
      possibleCause?: string;
    },
  ) {
    return this.cropReportsService.create(body);
  }

  @Get()
  findAll() {
    return this.cropReportsService.findAll();
  }
}
