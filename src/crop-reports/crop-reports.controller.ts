import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
} from '@nestjs/common';
import { CropReportsService } from './crop-reports.service.js';

@Controller('crop-reports')
export class CropReportsController {
  constructor(private readonly cropReportsService: CropReportsService) {}

  @Post()
  create(
    @Body() body: unknown,
  ) {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new BadRequestException('Request body must be a JSON object.');
    }

    const report = body as Record<string, unknown>;
    const requiredFields = ['crop', 'symptoms', 'location'] as const;
    const invalidFields = requiredFields.filter(
      (field) =>
        typeof report[field] !== 'string' ||
        report[field].trim().length === 0 ||
        report[field].trim().length > 500,
    );

    if (invalidFields.length > 0) {
      throw new BadRequestException(
        `${invalidFields.join(', ')} must be non-empty strings no longer than 500 characters.`,
      );
    }

    if (
      report.possibleCause !== undefined &&
      (typeof report.possibleCause !== 'string' ||
        report.possibleCause.trim().length > 500)
    ) {
      throw new BadRequestException(
        'possibleCause must be a string no longer than 500 characters.',
      );
    }

    return this.cropReportsService.create({
      crop: (report.crop as string).trim(),
      symptoms: (report.symptoms as string).trim(),
      location: (report.location as string).trim(),
      ...(typeof report.possibleCause === 'string'
        ? { possibleCause: report.possibleCause.trim() }
        : {}),
    });
  }

  @Get()
  findAll() {
    return this.cropReportsService.findAll();
  }
}
