import { Module } from "@nestjs/common";
import { AIModelController } from "./AI-model.controller";
import { AIModelService } from "./AI-model.service";

@Module({
    imports: [],
    exports: [],
    controllers: [AIModelController],
    providers: [AIModelService]
})
export class AIModelModule {}