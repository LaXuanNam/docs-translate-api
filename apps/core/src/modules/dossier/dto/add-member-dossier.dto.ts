import { ApiPropertyOptional } from "@nestjs/swagger";
import { MemberDossierDto } from "./member-dossier.dto";
import { IsArray, IsOptional, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

export class AddMemberDossierDto {
    @ApiPropertyOptional({
        description: 'List of members with roles',
        type: [MemberDossierDto],
        example: [
            { user_id: 2, dossier_role_id: 1 },
            { user_id: 3, dossier_role_id: 2 },
            { user_id: 1, dossier_role_id: 3 },
        ]
    })
    @IsOptional()
    @IsArray({ message: 'Members must be an array' })
    @ValidateNested({ each: true })
    @Type(() => MemberDossierDto)
    members?: MemberDossierDto[];
}