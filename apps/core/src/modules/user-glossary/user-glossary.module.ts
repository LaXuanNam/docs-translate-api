import { Module } from "@nestjs/common";
import { UserGlossaryController } from "./user-glossary.controller";
import { UserGlossaryService } from "./user-glossary.service";
import { UserGlossaryEntryService } from "./user-glossary-entry.service";
import { FileTranslationModule } from "../file-translation/file-translation.module";
import { S3Module } from "../../s3/s3.module";

@Module({
    imports: [FileTranslationModule, S3Module],
    exports: [UserGlossaryService],
    controllers: [UserGlossaryController],
    providers: [UserGlossaryService, UserGlossaryEntryService]
})
export class UserGlossaryModule { }