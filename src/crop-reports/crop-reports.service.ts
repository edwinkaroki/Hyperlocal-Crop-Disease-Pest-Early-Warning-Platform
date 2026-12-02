import { Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../prisma/db.js';
function suggestCause(crop: string, symptoms: string): string | null {
  const cropName = crop.toLowerCase();
  const signs = symptoms.toLowerCase();

  if (
    cropName.includes('potato') &&
    (signs.includes('dark spots') || signs.includes('brown spots'))
  ) {
    return 'Possible potato blight; ask an agricultural extension officer to confirm.';
  }

  if (
    cropName.includes('maize') &&
    (signs.includes('shot holes') || signs.includes('chewed leaves'))
  ) {
    return 'Possible fall armyworm damage; inspect plants and seek local agricultural advice.';
  }
  if (
    cropName.includes('coffee') &&
    (signs.includes('dark sunken patches') ||
      signs.includes('dark sunken spots') ||
      signs.includes('black shrivelled berries') ||
      signs.includes('brown blotches on flowers'))
  ) {
    return 'Possible coffee berry disease; ask an agricultural extension officer to confirm.';
  }
  return null;
}
//handles business logic
@Injectable()
export class CropReportsService {
  async create(data: {
    crop: string;
    symptoms: string;
    location: string;
    ward: string;
    possibleCause?: string;
  }) {
    //Match the reported crop and symptoms to preliminary advisory rule.
    const possibleCause = suggestCause(data.crop, data.symptoms);

    return db.orm.public.CropReport.create({
      ...data,
      possibleCause: possibleCause ?? data.possibleCause,
    });
  }

  async findAll(ward?: string) {
    if (ward) {
      return db.orm.public.CropReport.where({ ward }).all();
    }

    return db.orm.public.CropReport.all();
  }
  async findAlerts() {
    const reports = await db.orm.public.CropReport.all();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentReports = reports.filter(
      (report) => new Date(report.createdAt) >= sevenDaysAgo,
    );

    const groups = new Map<
      string,
      {
        crop: string;
        ward: string;
        count: number;
        possibleCause: string | null;
      }
    >();

    for (const report of recentReports) {
      const key = `${report.crop.toLowerCase()}|${report.ward.toLowerCase()}`;
      const group = groups.get(key);

      if (group) {
        group.count += 1;
      } else {
        groups.set(key, {
          crop: report.crop,
          ward: report.ward,
          count: 1,
          possibleCause: report.possibleCause,
        });
      }
    }

    return [...groups.values()].filter((group) => group.count >= 3);
  }
  async remove(id: number) {
    const deleted = await db.orm.public.CropReport.where({ id }).delete();

    if (!deleted) {
      throw new NotFoundException(`Crop report ${id} was not found.`);
    }

    return { message: 'Crop report deleted.', id: deleted.id };
  }
}
