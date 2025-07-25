import { Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { DossierService } from './dossier.service';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';
import { Auth } from 'libs/utils';
import { CreateDossierDto } from './dto/create-dossier.dto';

@CoreControllers({
  path: 'dossier',
  version: '1',
  tag: 'Dossier'
})
export class DossierController {
  constructor(private readonly dossierService: DossierService) { }

  @Auth()
  @Get()
  @HttpCode(HttpStatus.OK)
  listDossierAll() {
    return this.dossierService.listDossierAll();
  }

  @Auth()
  @Post('create')
  @HttpCode(HttpStatus.OK)
  createDossier(@Body() body: CreateDossierDto) {
    return this.dossierService.createDossier(body);
  }

  @Auth()
  @Get('options')
  @HttpCode(HttpStatus.OK)
  getDossierOptions() {
    return this.dossierService.getDossierOptions();
  }
}
