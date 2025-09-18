import { HttpStatus, Injectable } from '@nestjs/common';
import { WebAppUser } from './user.type';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { User } from '@prisma/client';
import { ContextProvider } from 'libs/utils/providers/context.provider';
import { UpdateUserProfileDto } from './dto/update-user-profile.dto';
import { pick } from 'lodash';
import TonWeb from 'tonweb';
import { ApiException } from 'libs/utils/exception';
import { ErrorCode, ItemMessage, Status } from 'libs/utils/enum';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UserService {
  constructor(private readonly prismaService: PrismaService) { }

  async getUserInfo() {
    const user = ContextProvider.getAuthUser<User>();
    // return user;
    return {
      ...user,
    };
  }

  async updateUserProfile(dto: UpdateUserProfileDto) {
    const user = ContextProvider.getAuthUser<User>();

    // await this.prismaService.user.update({
    //   where: {
    //     id: user.id,
    //   },
    //   data: {
    //     ...pick(dto, ['cityId']),
    //   },
    // });
  }

  async getAllRoles() {
    const roles = await this.prismaService.systemRole.findMany({});
    return roles;
  }

  async getAllUser() {
    return await this.prismaService.user.findMany({
      where: {
        deleted_at: null
      }
    });
  }

  async getOneUser(userId: number) {
    const user = await this.prismaService.user.findFirst({
      where: {
        user_id: userId,
        deleted_at: null
      }
    });
    if (!user) {
      throw new ApiException(
        ItemMessage.NOT_FOUND,
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT
      )
    }
    return user;
  }

  async createUser(dto: CreateUserDto) {
    const email = dto.email?.trim().toLowerCase();
    const name = dto.name?.trim();

    if (!email || !name || !dto.role_name?.trim()) {
      throw new ApiException(
        'Missing required fields: name, email, role_name',
        HttpStatus.BAD_REQUEST,
        ErrorCode.INVALID_INPUT
      );
    }

    const systemRole = await this.prismaService.systemRole.findFirst({
      where: { role_name: dto.role_name },
      select: { system_role_id: true },
    });

    if (!systemRole) {
      throw new ApiException(
        ItemMessage.NOT_FOUND,
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT
      );
    }

    try {
      const existingUser = await this.prismaService.user.findFirst({
        where: { email },
        select: {
          user_id: true,
          deleted_at: true,
        },
      });

      if (!existingUser) {
        const createdUser = await this.prismaService.user.create({
          data: {
            system_role_id: systemRole.system_role_id,
            name,
            email,
            status: Status.ACTIVE,
          },
          select: {
            user_id: true,
            name: true,
            email: true,
            status: true,
            system_role_id: true,
            created_at: true,
          },
        });
        return createdUser;
      }

      if (existingUser.deleted_at) {
        const updated = await this.prismaService.user.update({
          where: { user_id: existingUser.user_id },
          data: {
            deleted_at: null,
            name,
            status: Status.ACTIVE,
            system_role_id: systemRole.system_role_id,
          },
          select: {
            user_id: true,
            name: true,
            email: true,
            status: true,
            system_role_id: true,
            updated_at: true,
          },
        });
        return updated;
      } else {
        throw new ApiException(
          'Email already exists.',
          HttpStatus.CONFLICT,
          ErrorCode.INVALID_INPUT
        );
      }
    } catch (err: any) {
      throw new ApiException(
        `Error creating user: ${err.message || String(err)}`,
        HttpStatus.BAD_REQUEST,
        ErrorCode.INVALID_INPUT
      );
    }
  }

  async updateUser(userId: number, dto: UpdateUserDto) {
    const user = await this.getOneUser(userId);

    if (dto.email && dto.email !== user.email) {
      const existingEmail = await this.prismaService.user.findUnique({
        where: { email: dto.email },
      });

      if (existingEmail) {
        throw new ApiException(
          ItemMessage.EXIST,
          HttpStatus.BAD_REQUEST,
          ErrorCode.INVALID_INPUT,
        );
      }
    }

    let systemRoleId: number = user.system_role_id;
    if (dto.role_name) {
      const systemRole = await this.prismaService.systemRole.findFirst({
        where: { role_name: dto.role_name },
        select: { system_role_id: true },
      });

      if (!systemRole) {
        throw new ApiException(
          ItemMessage.NOT_FOUND,
          HttpStatus.NOT_FOUND,
          ErrorCode.INVALID_INPUT,
        );
      }
      systemRoleId = systemRole.system_role_id;
    }
    try {
      const updatedUser = await this.prismaService.user.update({
        where: {
          user_id: user.user_id
        },
        data: {
          system_role_id: systemRoleId,
          name: dto.name ?? user.name,
          email: dto.email ?? user.email,
          status: dto.status ?? user.status
        }
      })
      return updatedUser;
    } catch (error) {
      throw new ApiException(
        `${ItemMessage.FAIL_UPDATE}: ${error.message}`,
        HttpStatus.BAD_REQUEST,
        ErrorCode.INVALID_INPUT
      )
    }
  }

  async deleteUser(userId: number) {
    try {
      const deletedUser = this.prismaService.user.update({
        where: {
          user_id: userId,
        },
        data: {
          status: Status.INACTIVE,
          deleted_at: new Date()
        }
      })
      return deletedUser;
    } catch (error) {
      throw new ApiException(
        `${ItemMessage.FAIL_DELETE}: ${error.message}`,
        HttpStatus.BAD_REQUEST,
        ErrorCode.INVALID_INPUT
      )
    }
  }
}
