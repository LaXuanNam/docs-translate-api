import { Module } from "@nestjs/common";
import { TranslationMemoryService } from "./translation-memory.service";
import { TranslationMemoryController } from "./translation-memory.controller";

@Module({
    imports: [],
    exports: [TranslationMemoryService],
    controllers: [TranslationMemoryController],
    providers: [TranslationMemoryService]
})
export class TranslationMemoryModule { }