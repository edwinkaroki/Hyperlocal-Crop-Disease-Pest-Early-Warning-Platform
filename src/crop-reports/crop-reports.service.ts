import { Injectable } from '@nestjs/common';
import { db } from '../prisma/db.js';

@Injectable()
export class CropReportsService {
  async create(data: {
    crop: string;
    symptoms: string;
    location: string;
    possibleCause?: string;
  }) {
    return db.orm.public.CropReport.create(data);
  }

  async findAll() {
    return db.orm.public.CropReport.all();
  }
}
