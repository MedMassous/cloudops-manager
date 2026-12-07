import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { MetricsService } from './metrics.service';

@ApiTags('Metrics')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metrics: MetricsService) {}

  @Get()
  @Roles(RoleName.ADMIN, RoleName.DEVOPS, RoleName.VIEWER)
  findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 50,
    @Query('serverId') serverId?: string,
  ) {
    return this.metrics.findAll(
      Number(page),
      Number(limit),
      serverId,
    );
  }

  @Get(':id')
  @Roles(RoleName.ADMIN, RoleName.DEVOPS, RoleName.VIEWER)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.metrics.findOne(id);
  }

  @Post('simulate/:serverId')
  @Roles(RoleName.ADMIN, RoleName.DEVOPS)
  simulate(
    @Param('serverId', ParseUUIDPipe) serverId: string,
  ) {
    return this.metrics.simulate(serverId);
  }
}