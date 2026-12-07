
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
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { ApplicationsService } from './applications.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';

@ApiTags('Applications')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applications: ApplicationsService) {}

  @Get()
  @Roles(RoleName.ADMIN, RoleName.DEVOPS, RoleName.VIEWER)
  findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('search') search = '',
  ) {
    return this.applications.findAll(
      Number(page),
      Number(limit),
      search,
    );
  }

  @Get(':id')
  @Roles(RoleName.ADMIN, RoleName.DEVOPS, RoleName.VIEWER)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.applications.findOne(id);
  }

  @Post()
  @Roles(RoleName.ADMIN, RoleName.DEVOPS)
  create(@Body() dto: CreateApplicationDto) {
    return this.applications.create(dto);
  }

  @Patch(':id')
  @Roles(RoleName.ADMIN, RoleName.DEVOPS)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateApplicationDto,
  ) {
    return this.applications.update(id, dto);
  }

  @Delete(':id')
  @Roles(RoleName.ADMIN)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.applications.remove(id);
  }
}
