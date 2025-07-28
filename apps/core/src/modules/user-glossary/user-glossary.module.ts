import { Module } from "@nestjs/common";
import { UserGlossaryController } from "./user-glossary.controller";
import { UserGlossaryService } from "./user-glossary.service";

@Module({
    imports: [],
    exports: [UserGlossaryService],
    controllers: [UserGlossaryController],
    providers: [UserGlossaryService]
})
export class UserGlossaryModule { }