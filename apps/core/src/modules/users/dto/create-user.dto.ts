import { IsEmail, IsEnum, IsNotEmpty, IsString } from "class-validator";
import { RoleOfSystem } from '@prisma/client';

export class CreateUserDto {
    @IsNotEmpty()
    @IsString()
    name: string;

    @IsNotEmpty()
    @IsEmail()
    email: string;

    @IsNotEmpty()
    @IsEnum(RoleOfSystem, { message: "role_name must be 'USER' or 'ADMIN'" })
    role_name: RoleOfSystem;
}