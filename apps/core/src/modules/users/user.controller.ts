import {
  Body,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { Auth } from 'libs/utils';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';
import { UpdateUserProfileDto } from './dto/update-user-profile.dto';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PermissionTypeOfSystem } from 'libs/utils/enum';

@CoreControllers({
  path: 'users',
  version: '1',
  tag: 'User',
})
export class UserController {
  constructor(private readonly userService: UserService) { }

  @Auth()
  @Get('me')
  @HttpCode(HttpStatus.OK)
  async getMe() {
    return await this.userService.getUserInfo();
  }

  @Auth()
  @Patch('profile')
  @HttpCode(HttpStatus.OK)
  async updateProfile(@Body() dto: UpdateUserProfileDto) {
    return await this.userService.updateUserProfile(dto);
  }

  @Auth()
  @Get('rank')
  @HttpCode(HttpStatus.OK)
  async getMyRank() {
    return await this.userService.getUserInfo();
  }

  @Auth()
  @Get('roles')
  @HttpCode(HttpStatus.OK)
  async getAllRoles() {
    return await this.userService.getAllRoles();
  }

  @Auth([PermissionTypeOfSystem.MANAGE_USERS])
  @Get()
  @HttpCode(HttpStatus.OK)
  async getAllUser() {
    return await this.userService.getAllUser();
  }

  @Auth([PermissionTypeOfSystem.MANAGE_USERS])
  @Get(":userId")
  @HttpCode(HttpStatus.OK)
  async getOneUser(
    @Param('userId', ParseIntPipe) userId: number
  ) {
    return await this.userService.getOneUser(userId);
  }

  @Auth([PermissionTypeOfSystem.MANAGE_USERS])
  @Post()
  @HttpCode(HttpStatus.OK)
  async createUser(
    @Body() dto: CreateUserDto
  ) {
    return await this.userService.createUser(dto);
  }

  @Auth([PermissionTypeOfSystem.MANAGE_USERS])
  @Patch(':userId')
  @HttpCode(HttpStatus.OK)
  async updateUser(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: UpdateUserDto,
  ) {
    return await this.userService.updateUser(userId, dto);
  }

  @Auth([PermissionTypeOfSystem.MANAGE_USERS])
  @Delete(':userId')
  @HttpCode(HttpStatus.OK)
  async deleteUser(
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return await this.userService.deleteUser(userId);
  }
}
