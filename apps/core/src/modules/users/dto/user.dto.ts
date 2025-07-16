import { Status } from "libs/utils/enum";

export class UserDto {
    user_id: number;
    name: string;
    email: string;
    system_role_id?: number;
    status?: Status;
    created_at?: Date;
    updated_at?: Date;
    deleted_at?: Date;
}