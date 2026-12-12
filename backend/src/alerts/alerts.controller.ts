
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { AlertSeverity, AlertStatus, RoleName } from '@prisma/client';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { AlertsService } from './alerts.service';
import { CreateAlertDto } from './dto/create-alert.dto';
import { UpdateAlertDto } from './dto/update-alert.dto';

@ApiTags('Alerts')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @Get()
  @Roles(RoleName.ADMIN, RoleName.DEVOPS, RoleName.VIEWER)
  @ApiQuery({ name: 'serverId', required: false, type: String })
  @ApiQuery({ name: 'severity', required: false, enum: AlertSeverity })
  @ApiQuery({ name: 'status', required: false, enum: AlertStatus })
  findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('serverId') serverId?: string,
    @Query('severity') severity?: AlertSeverity,
    @Query('status') status?: AlertStatus,
  ) {
    return this.alerts.findAll(
      Number(page),
      Number(limit),
      serverId,
      severity,
      status,
    );
  }

  @Get(':id')
  @Roles(RoleName.ADMIN, RoleName.DEVOPS, RoleName.VIEWER)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.alerts.findOne(id);
  }

  @Post()
  @Roles(RoleName.ADMIN, RoleName.DEVOPS)
  create(@Body() dto: CreateAlertDto) {
    return this.alerts.create(dto);
  }

  @Patch(':id')
  @Roles(RoleName.ADMIN, RoleName.DEVOPS)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAlertDto,
  ) {
    return this.alerts.update(id, dto);
  }

  @Patch(':id/resolve')
  @Roles(RoleName.ADMIN, RoleName.DEVOPS)
  resolve(@Param('id', ParseUUIDPipe) id: string) {
    return this.alerts.resolve(id);
  }

  @Delete(':id')
  @Roles(RoleName.ADMIN)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.alerts.remove(id);
  }
}
