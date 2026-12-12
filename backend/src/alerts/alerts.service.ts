
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AlertSeverity,
  AlertStatus,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAlertDto } from './dto/create-alert.dto';
import { UpdateAlertDto } from './dto/update-alert.dto';

@Injectable()
export class AlertsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    page = 1,
    limit = 20,
    serverId?: string,
    severity?: AlertSeverity,
    status?: AlertStatus,
  ) {
    const safePage = Math.max(1, page || 1);
    const safeLimit = Math.min(100, Math.max(1, limit || 20));

    if (serverId) {
      await this.ensureServerExists(serverId);
    }

    if (severity && !Object.values(AlertSeverity).includes(severity)) {
      throw new BadRequestException('Invalid alert severity');
    }

    if (status && !Object.values(AlertStatus).includes(status)) {
      throw new BadRequestException('Invalid alert status');
    }

    const where: Prisma.AlertWhereInput = {
      ...(serverId ? { serverId } : {}),
      ...(severity ? { severity } : {}),
      ...(status ? { status } : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.alert.findMany({
        where,
        include: { server: true },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.alert.count({ where }),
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
    const alert = await this.prisma.alert.findUnique({
      where: { id },
      include: { server: true },
    });

    if (!alert) {
      throw new NotFoundException('Alert not found');
    }

    return alert;
  }

  async create(dto: CreateAlertDto) {
    await this.ensureServerExists(dto.serverId);

    return this.prisma.alert.create({
      data: {
        title: dto.title,
        message: dto.message,
        severity: dto.severity,
        serverId: dto.serverId,
      },
      include: { server: true },
    });
  }

  async update(id: string, dto: UpdateAlertDto) {
    await this.findOne(id);

    if (dto.serverId) {
      await this.ensureServerExists(dto.serverId);
    }

    return this.prisma.alert.update({
      where: { id },
      data: {
        title: dto.title,
        message: dto.message,
        severity: dto.severity,
        serverId: dto.serverId,
      },
      include: { server: true },
    });
  }

  async resolve(id: string) {
    await this.findOne(id);

    return this.prisma.alert.update({
      where: { id },
      data: {
        status: AlertStatus.RESOLVED,
        resolvedAt: new Date(),
      },
      include: { server: true },
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.alert.delete({
      where: { id },
    });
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
