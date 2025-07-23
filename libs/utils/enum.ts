export const ValuesImportant = [
  'password',
  'refreshToken',
  'oldPassword',
  'newPassword',
];

export enum RoleType {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

export enum PermissionTypeOfSystem {
  TRANSLATE_DOCS = 'TRANSLATE_DOCS',
  TRANSLATE_FILE = 'TRANSLATE_FILE',
  CREATE_PROJECT = 'CREATE_PROJECT',
  READ_PROJECT = 'READ_PROJECT',
  UPDATE_PROJECT = 'UPDATE_PROJECT',
  DELETE_PROJECT = 'DELETE_PROJECT',
  CREATE_GLOSSARY = 'CREATE_GLOSSARY',
  READ_GLOSSARY = 'READ_GLOSSARY',
  UPDATE_GLOSSARY = 'UPDATE_GLOSSARY',
  DELETE_GLOSSARY = 'DELETE_GLOSSARY',
  CREATE_TRANSLATION_MEMORY = 'CREATE_TRANSLATION_MEMORY',
  READ_TRANSLATION_MEMORY = 'READ_TRANSLATION_MEMORY',
  UPDATE_TRANSLATION_MEMORY = 'UPDATE_TRANSLATION_MEMORY',
  DELETE_TRANSLATION_MEMORY = 'DELETE_TRANSLATION_MEMORY',
  CREATE_PROFILES = 'CREATE_PROFILES',
  READ_PROFILES = 'READ_PROFILES',
  UPDATE_PROFILES = 'UPDATE_PROFILES',
  DELETE_PROFILES = 'DELETE_PROFILES',
  CREATE_AI_MODELS = 'CREATE_AI_MODELS',
  READ_AI_MODELS = 'READ_AI_MODELS',
  UPDATE_AI_MODELS = 'UPDATE_AI_MODELS',
  DELETE_AI_MODELS = 'DELETE_AI_MODELS',
  MANAGE_USERS = 'MANAGE_USERS',
  MANAGE_SETTINGS = 'MANAGE_SETTINGS',
}

export enum ProjectRoleType {
  OWNER = 'OWNER',
  EDITOR = 'EDITOR',
  VIEWER = 'VIEWER',
}

export enum ProjectRolePermissionType {
  CREATE_PROJECT = 'CREATE_PROJECT',
  DELETE_PROJECT = 'DELETE_PROJECT',
  UPDATE_PROJECT = 'UPDATE_PROJECT',
  CREATE_MEMBER = 'CREATE_MEMBER',
  DELETE_MEMBER = 'DELETE_MEMBER',
  UPDATE_MEMBER = 'UPDATE_MEMBER',
  TRANSLATIONS_TEXT = 'TRANSLATIONS_TEXT',
  TRAMSLATIONS_FILE = 'TRAMSLATIONS_FILE',
  VIEWER_TEXT = 'VIEWER_TEXT',
  VIEWER_FILE = 'VIEWER_FILE',
  VIEWER_MEMBER = 'VIEWER_MEMBER',
}

export enum TokenType {
  ACCESS_TOKEN = 'ACCESS_TOKEN',
  REFRESH_TOKEN = 'REFRESH_TOKEN',
}

export enum ErrorCode {
  INVALID_INPUT = 'ERR100',
  UNAUTHORIZED_TELEGRAM = 'ERR101',
}

export enum WeatherCode {
  Thunderstorm = 'Thunderstorm',
  Drizzle = 'Drizzle',
  Rain = 'Rain',
  Snow = 'Snow',
  Clear = 'Clear',
  Clouds = 'Clouds',
  Mist = 'Mist',
  Smoke = 'Smoke',
  Haze = 'Haze',
  Dust = 'Dust',
  Sand = 'Sand',
  Fog = 'Fog',
  Ash = 'Ash',
  Squall = 'Squall',
  Tornado = 'Tornado',
}

export const COEFFICIENT = 1;

export enum ConfigValueType {
  NUMBER = 'NUMBER',
  STRING = 'STRING',
  BOOLEAN = 'BOOLEAN',
}

export enum ConfigKey {
  IS_WITHDRAW = 'IS_WITHDRAW',
  PERCENT_WITHDRAW = 'PERCENT_WITHDRAW',
  WALLET_ADDRESS_ENDPOINT = 'WALLET_ADDRESS_ENDPOINT',
  VALUE_NANOTONS_TRANSACTION = 'VALUE_NANOTONS_TRANSACTION', //Toncoin in nanotons
  VALUE_NANOTONS_WIN = 'VALUE_NANOTONS_WIN',
}

export enum StatusLog {
  INACTIVE = 'INACTIVE',
  ACTIVE = 'ACTIVE',
}

export enum Services {
  API_CORE = 'core',
}

export enum Status {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export enum Status_file {
  UPLOAD = 'UPLOAD',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
  PENDING = 'PENDING',
  DRAPT = 'DRAPT',
}

export enum Status_project {
  ACTIVE = 'ACTIVE',
  COMPLETE = 'COMPLETE',
  PAUSE = 'PAUSE',
}

export enum Status_text {
  COMPLETED = 'COMPLETED',
  DRAPT = 'DRAPT',
}

export enum Glossary_Category {
  ENGINEERING = 'ENGINEERING',
  LEGAL = 'LEGAL',
  HEALTHCARE = 'HEALTHCARE',
  BUSINESS = 'BUSINESS',
  MARKETING = 'MARKETING',
  FINANCE = 'FINANCE',
}

export enum LanguageName {
  VIETNAMESE = 'VIETNAMESE',
  ENGLISH = 'ENGLISH',
  JAPANESE = 'JAPANESE',
  KOREAN = 'KOREAN',
  CHINESE = 'CHINESE',
  FRENCH = 'FRENCH',
  GERMAN = 'GERMAN',
}

export enum LanguageCode {
  vi = 'vi',
  en = 'en',
  ja = 'ja',
  ko = 'ko',
  zh = 'zh',
  fr = 'fr',
  de = 'de',
}

export enum ItemMessage {
  EXIST = 'This item already exists',
  NOT_FOUND = 'Item not found or has been deleted',
  NOT_DELETED = 'Item not found or not deleted',
  FAIL_CREATE = 'Failed to create item',
  FAIL_UPDATE = 'Failed to update item',
  FAIL_DELETE = 'Failed to delete item',
  FAIL_RESTORE = 'Failed to restore item',
  FORBIDDEN = 'Unauthorized Access to this resource',
}

export enum AIModelProvider {
  OpenAI = 'OpenAI',
  Anthropic = 'Anthropic',
  Google = 'Google',
  Groq = 'Groq',
  xAI = 'xAI',
}
