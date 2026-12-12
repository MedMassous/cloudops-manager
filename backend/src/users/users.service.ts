import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RoleName } from '@prisma/client';
import { hash } from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(page = 1, limit = 20, search = '') {
    page = Math.max(1, page);
    limit = Math.min(100, Math.max(1, limit));

    const where: Prisma.UserWhereInput = search
      ? {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [data, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { fullName: 'asc' },
        select: {
          id: true,
          fullName: true,
          email: true,
          isActive: true,
          createdAt: true,
          role: { select: { name: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { data, meta: { total, page, limit } };
  }

  async create(dto: CreateUserDto) {
    const email = dto.email.toLowerCase().trim();

    const existing = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      throw new ConflictException('Email is already registered.');
    }

    const role = await this.prisma.role.findUnique({
      where: { name: dto.role },
    });

    if (!role) {
      throw new BadRequestException('Invalid user role.');
    }

    const user = await this.prisma.user.create({
      data: {
        fullName: dto.fullName.trim(),
        email,
        passwordHash: await hash(dto.password, 12),
        roleId: role.id,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        isActive: true,
        createdAt: true,
        role: { select: { name: true } },
      },
    });

    return user;
  }

  async update(id: string, dto: UpdateUserDto, currentUserId: string) {
    const existing = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });

    if (!existing) {
      throw new NotFoundException('User not found.');
    }

    if (
      id === currentUserId &&
      (dto.role !== undefined && dto.role !== RoleName.ADMIN ||
        dto.isActive === false)
    ) {
      throw new ForbiddenException(
        'You cannot change your own admin role or deactivate your account.',
      );
    }

    const removingAdmin =
      existing.role.name === RoleName.ADMIN &&
      existing.isActive &&
      (dto.role !== undefined && dto.role !== RoleName.ADMIN ||
        dto.isActive === false);

    if (removingAdmin) {
      await this.ensureAnotherActiveAdminExists();
    }

    const data: Prisma.UserUpdateInput = {};

    if (dto.fullName !== undefined) {
      data.fullName = dto.fullName.trim();
    }

    if (dto.email !== undefined) {
      data.email = dto.email.toLowerCase().trim();
    }

    if (dto.password !== undefined) {
      data.passwordHash = await hash(dto.password, 12);
    }

    if (dto.isActive !== undefined) {
      data.isActive = dto.isActive;
    }

    if (dto.role !== undefined) {
      const role = await this.prisma.role.findUnique({
        where: { name: dto.role },
      });

      if (!role) {
        throw new BadRequestException('Invalid user role.');
      }

      data.role = { connect: { id: role.id } };
    }

    try {
      return await this.prisma.user.update({
        where: { id },
        data,
        select: {
          id: true,
          fullName: true,
          email: true,
          isActive: true,
          createdAt: true,
          role: { select: { name: true } },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email is already registered.');
      }

      throw error;
    }
  }

  async remove(id: string, currentUserId: string) {
    if (id === currentUserId) {
      throw new ForbiddenException('You cannot delete your own account.');
    }

    const existing = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });

    if (!existing) {
      throw new NotFoundException('User not found.');
    }

    if (existing.role.name === RoleName.ADMIN && existing.isActive) {
      await this.ensureAnotherActiveAdminExists();
    }

    await this.prisma.user.delete({ where: { id } });

    return { message: 'User deleted successfully.' };
  }

  private async ensureAnotherActiveAdminExists() {
    const count = await this.prisma.user.count({
      where: {
        isActive: true,
        role: { name: RoleName.ADMIN },
      },
    });

    if (count <= 1) {
      throw new ForbiddenException(
        'You cannot remove the last active administrator.',
      );
    }
  }
}