export const RE = Object.freeze({
    BOM_START: /^\uFEFF/,
    CODE_FENCE_JSON: /```(?:json)?\s*([\s\S]*?)\s*```/gi,
    TRAILING_COMMA_IN_JSON: /,(\s*[}\]])/g,
    TRAILING_SLASHES: /\/+$/,
    DOCX_JSON_MARKER: /(?:^|\s)#DOCX_JSON(?:\s|$)/i,
    DOCX_JSON_STRIP: /\b#DOCX_JSON\b/gi,
    WS_OR_COMMA: /[\s,]/,
    SUFFIX_V1BETA: /\/v1beta$/,
    TEMPLATE_VAR_SIMPLE: /\{\{(\w+)\}\}/g,
});