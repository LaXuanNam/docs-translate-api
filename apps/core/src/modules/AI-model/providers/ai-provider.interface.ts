import { AiTestResult, TranslateTextArgs, TranslateResult, TranslateFileArgs, Segment } from "libs/utils/type";
import { CreateAIModelDto } from "../dto/create-AI-model.dto";

export interface AiProviderTesterAndTranslator {
    testConnection(dto: CreateAIModelDto): Promise<AiTestResult>;
    translateText(args: TranslateTextArgs): Promise<TranslateResult>;
    translateFile(args: TranslateFileArgs): Promise<{ segments: Segment[]; raw: any }>;
}