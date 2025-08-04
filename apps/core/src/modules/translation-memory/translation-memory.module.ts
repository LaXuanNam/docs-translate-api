import { Module } from "@nestjs/common";
import { TranslationMemoryService } from "./translation-memory.service";
import { TranslationMemoryController } from "./translation-memory.controller";
import { TranslationMemoryEntryService } from "./translation-memory-entry.service";
import { FileTranslationModule } from "../file-translation/file-translation.module";
import { S3Module } from "../../s3/s3.module";

@Module({
    imports: [FileTranslationModule, S3Module],
    exports: [TranslationMemoryService],
    controllers: [TranslationMemoryController],
    providers: [TranslationMemoryService, TranslationMemoryEntryService]
})
export class TranslationMemoryModule { }