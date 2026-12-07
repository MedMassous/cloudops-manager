import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MetricSource, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MetricsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(page = 1, limit = 50, serverId?: string) {
    const safePage = Math.max(1, page || 1);
    const safeLimit = Math.min(100, Math.max(1, limit || 50));

    if (serverId) {
      await this.ensureServerExists(serverId);
    }

    const where: Prisma.MetricWhereInput = serverId
      ? { serverId }
      : {};

    const [data, total] = await this.prisma.$transaction([
      this.prisma.metric.findMany({
        where,
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        orderBy: { recordedAt: 'desc' },
        include: {
          server: true,
        },
      }),
      this.prisma.metric.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
      },
    };
  }

  async findOne(id: string) {
    const metric = await this.prisma.metric.findUnique({
      where: { id },
      include: {
        server: true,
      },
    });

    if (!metric) {
      throw new NotFoundException('Metric not found');
    }

    return metric;
  }

  async simulate(serverId: string) {
    await this.ensureServerExists(serverId);

    const now = Date.now();

    const records = Array.from({ length: 24 }, (_, index) => ({
      serverId,
      cpuUsage: Number((10 + Math.random() * 75).toFixed(2)),
      memoryUsage: Number((20 + Math.random() * 70).toFixed(2)),
      availability: Number((99.5 + Math.random() * 0.5).toFixed(2)),
      source: MetricSource.SIMULATED,
      recordedAt: new Date(
        now - (23 - index) * 60 * 60 * 1000,
      ),
    }));

    await this.prisma.metric.createMany({
      data: records,
    });

    return this.prisma.metric.findMany({
      where: { serverId },
      orderBy: { recordedAt: 'desc' },
      take: 24,
      include: {
        server: true,
      },
    }).then((data) => data.reverse());
  }

  private async ensureServerExists(id: string) {
    const server = await this.prisma.server.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!server) {
      throw new NotFoundException('Server not found');
    }
  }
}