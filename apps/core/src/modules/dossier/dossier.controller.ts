import { Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Query } from '@nestjs/common';
import { DossierService } from './dossier.service';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';
import { Auth, AuthDossier } from 'libs/utils';
import { CreateDossierDto } from './dto/create-dossier.dto';
import { UpdateDossierDto } from './dto/update-dossier.dto';
import { DossierPermissionType } from 'libs/utils/enum';
import { AddResourceDto } from './dto/add-resource.dto';
import { AddMemberDossierDto } from './dto/add-member-dossier.dto';
import { getAllDossierDto } from './dto/get-all-dossier.dto';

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
  listDossierAll(@Query() query: getAllDossierDto) {
    return this.dossierService.listDossierAll(query);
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

  @Auth()
  @Get('detail/:id')
  @HttpCode(HttpStatus.OK)
  getDossierDetail(@Param('id') id: string) {
    return this.dossierService.getDossierDetail(+id);
  }

  @Auth()
  @AuthDossier([DossierPermissionType.UPDATE_DOSSIER])
  @Patch('update/:id')
  @HttpCode(HttpStatus.OK)
  updateDossier(@Body() body: UpdateDossierDto, @Param('id') id: string) {
    return this.dossierService.updateDossier(body, +id);
  }

  @Auth()
  @AuthDossier([DossierPermissionType.DELETE_DOSSIER])
  @Delete('delete/:id')
  @HttpCode(HttpStatus.OK)
  deleteDossier(@Param('id') id: string) {
    return this.dossierService.deleteDossier(+id);
  }

  @Auth()
  @AuthDossier([DossierPermissionType.ADD_RESOURCE])
  @Post('add-resource/:id')
  @HttpCode(HttpStatus.OK)
  addResource(@Param('id') id: string, @Body() body: AddResourceDto) {
    return this.dossierService.addResource(+id, body);
  }

  @Auth()
  @AuthDossier([DossierPermissionType.ADD_MEMBER])
  @Post('add-members/:id')
  @HttpCode(HttpStatus.OK)
  addMembers(@Param('id') id: string, @Body() body: AddMemberDossierDto) {
    return this.dossierService.addMembers(+id, body);
  }

  @Auth()
  @AuthDossier([DossierPermissionType.DELETE_RESOURCE, DossierPermissionType.DELETE_MEMBER])
  @Delete('delete-resource')
  @HttpCode(HttpStatus.OK)
  deleteResource(
    @Query('dossier_id') dossier_id: string,
    @Query('glossary_id') glossary_id?: string,
    @Query('tm_id') tm_id?: string,
    @Query('user_id') user_id?: string,
  ) {
    return this.dossierService.deleteResource({
      dossier_id: Number(dossier_id),
      glossary_id: glossary_id ? Number(glossary_id) : undefined,
      tm_id: tm_id ? Number(tm_id) : undefined,
      user_id: user_id ? Number(user_id) : undefined,
    });
  }

  @Auth()
  @AuthDossier([DossierPermissionType.UPDATE_MEMBER])
  @Patch('update-role-member')
  @HttpCode(HttpStatus.OK)
  updateRoleMember(@Body() body: { dossier_id: number, user_id: number, role_id: number }) {
    return this.dossierService.updateRoleMember(body);
  }

  @Auth()
  @AuthDossier([DossierPermissionType.READ_RESOURCE])
  @Get('detail-resource')
  @HttpCode(HttpStatus.OK)
  getDossierDetailResource(@Body() body: { dossier_id: number, glossary_id?: number, tm_id?: number }) {
    return this.dossierService.getDossierDetailResource(body);
  }
}
