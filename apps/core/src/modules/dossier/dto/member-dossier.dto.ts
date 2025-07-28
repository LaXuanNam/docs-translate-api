import { ApiProperty } from "@nestjs/swagger";
import { IsNumber } from "class-validator";

export class MemberDossierDto {
    @ApiProperty({ description: 'User ID', example: 2 })
    @IsNumber({}, { message: 'User ID must be a number' })
    user_id: number;

    @ApiProperty({ description: 'Dossier role ID', example: 1 })
    @IsNumber({}, { message: 'Dossier role ID must be a number' })
    dossier_role_id: number;
}