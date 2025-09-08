import { CoreControllers } from "libs/utils/decorators/controller-customer.decorator";
import { SettingService } from "./setting.service";
import { Auth } from "libs/utils";
import { Body, Get, HttpCode, HttpStatus, Patch } from "@nestjs/common";
import { PermissionTypeOfSystem } from "libs/utils/enum";
import { UpdateSettingDto } from "./dto/update-setting.dto";

@CoreControllers({
    path: 'settings',
    version: '1',
    tag: 'Setting'
})
export class SettingController {
    constructor(private readonly settingService: SettingService) { }

    @Auth([PermissionTypeOfSystem.MANAGE_SETTINGS])
    @Get()
    @HttpCode(HttpStatus.OK)
    async getSetting() {
        return await this.settingService.getSetting();
    }

    @Auth([PermissionTypeOfSystem.MANAGE_SETTINGS])
    @Patch()
    @HttpCode(HttpStatus.OK)
    async updateSetting(
        @Body() dto: UpdateSettingDto
    ) {
        return await this.settingService.updateSetting(dto);
    }
}