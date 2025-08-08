import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { CreateDashboardDto } from './dto/create-dashboard.dto';
import { UpdateDashboardDto } from './dto/update-dashboard.dto';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';
import { Auth } from 'libs/utils';

@CoreControllers({
  path: 'dashboard',
  version: '1',
  tag: 'dashboard',
})
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) { }

  @Auth()
  @Get('translated-file/total')
  totalTranslatedFile() {
    return this.dashboardService.totalTranslatedFile();
  }

  @Auth()
  @Get('language/total')
  totalLanguage() {
    return this.dashboardService.totalLanguage();
  }

  @Auth()
  @Get('active-user/total')
  totalActiveUser() {
    return this.dashboardService.totalActiveUser();
  }

  @Auth()
  @Get('translation-memory/total-entrys')
  totalTranslationMemoryEntries() {
    return this.dashboardService.totalTranslationMemoryEntries();
  }

  @Auth()
  @Get('statistics')
  statistics() {
    return this.dashboardService.statisticsTranslation();
  }
}
