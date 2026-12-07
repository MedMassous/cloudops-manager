
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(page = 1, limit = 20, search = '') {
    const where: Prisma.ApplicationWhereInput = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { version: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [data, total] = await this.prisma.$transaction([
      this.prisma.application.findMany({
        where,
        include: {
          environment: {
            include: { project: true },
          },
          server: true,
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      this.prisma.application.count({ where }),
    ]);

    return { data, meta: { total, page, limit } };
  }

  async findOne(id: string) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: {
        environment: {
          include: { project: true },
        },
        server: true,
      },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    return application;
  }

  async create(dto: CreateApplicationDto) {
    await this.ensureEnvironmentExists(dto.environmentId);

    if (dto.serverId) {
      await this.ensureServerMatchesEnvironment(
        dto.serverId,
        dto.environmentId,
      );
    }

    try {
      return await this.prisma.application.create({
        data: {
          name: dto.name,
          version: dto.version,
          status: dto.status,
          environmentId: dto.environmentId,
          serverId: dto.serverId,
        },
        include: {
          environment: true,
          server: true,
        },
      });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async update(id: string, dto: UpdateApplicationDto) {
    const existing = await this.prisma.application.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Application not found');
    }

    const environmentId = dto.environmentId ?? existing.environmentId;
    const serverId =
      dto.serverId !== undefined ? dto.serverId : existing.serverId;

    if (dto.environmentId) {
      await this.ensureEnvironmentExists(environmentId);
    }

    if (serverId) {
      await this.ensureServerMatchesEnvironment(serverId, environmentId);
    }

    try {
      return await this.prisma.application.update({
        where: { id },
        data: {
          name: dto.name,
          version: dto.version,
          status: dto.status,
          environmentId: dto.environmentId,
          serverId: dto.serverId,
        },
        include: {
          environment: true,
          server: true,
        },
      });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.application.delete({
      where: { id },
    });
  }

  private async ensureEnvironmentExists(id: string) {
    const environment = await this.prisma.environment.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!environment) {
      throw new NotFoundException('Environment not found');
    }
  }

  private async ensureServerMatchesEnvironment(
    serverId: string,
    environmentId: string,
  ) {
    const server = await this.prisma.server.findUnique({
      where: { id: serverId },
      select: { id: true, environmentId: true },
    });

    if (!server) {
      throw new NotFoundException('Server not found');
    }

    if (server.environmentId !== environmentId) {
      throw new BadRequestException(
        'The selected server does not belong to this environment',
      );
    }
  }

  private handlePrismaError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'An application with this name already exists in this environment',
      );
    }

    throw error;
  }
}
