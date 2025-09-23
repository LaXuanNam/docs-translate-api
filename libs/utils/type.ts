import { WebAppUser } from 'apps/core/src/modules/users/user.type';
import { WeatherCode } from './enum';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Constructor<T = any, Arguments extends unknown[] = any[]> = new (
  ...arguments_: Arguments
) => T;

export type KeyOfType<Entity, U> = {
  [P in keyof Required<Entity>]: Required<Entity>[P] extends U
  ? P
  : Required<Entity>[P] extends U[]
  ? P
  : never;
}[keyof Entity];

export type WebAppInitData = {
  user: WebAppUser;
  chat_instance: string;
  start_param?: string;
  auth_date: string;
  hash: string;
};

export type WeatherData = {
  id: number;
  main: WeatherCode;
  description: string;
  icon: string;
};

export type Segment = {
  key: string;
  original: string;
  translated: string;
};

export type SegmentPDF = {
  key: string;
  original: {
    type: string;
    text: string;
    page_idx: number;
  };
  translated: {
    type: string;
    text: string;
    page_idx: number;
  };
}

export type AnySeg = Segment | SegmentPDF;

export type AiTestResult = {
  ok: boolean;
  provider: string;
  name_model: string;
  custom_endPoint: string;
  status: number;
  latencyMs: number;
  sampleOutput?: string;
  error?: { code?: string; message: string };
};

export type TranslateTextArgs = {
  apiKey: string;
  name_model: string;
  custom_endPoint?: string;
  text: string;
  sourceLang?: string;
  targetLang: string;
  glossary?: Record<string, string>;
  prompt_text?: string;
  temperature?: number;
  top_p?: number;
  max_token?: number;
};

export type TranslateResult = {
  translated_text: string;
  raw?: any;
};

export interface TranslateFileArgs {
  apiKey: string;
  name_model: string;
  custom_endPoint?: string;
  buffer: Buffer;
  filename: string;
  mimeType: 'application/pdf';
  sourceLang?: string;
  targetLang: string;
  translation_memory?: Record<string, string>;
  prompt_text?: string;
  temperature?: number;
  top_p?: number;
  max_token?: number;
}
