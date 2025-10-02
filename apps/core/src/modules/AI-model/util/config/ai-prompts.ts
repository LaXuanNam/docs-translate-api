export const AI_PROMPTS = {
    translateText: {
        baseIntro: "You are a professional translator. Translate from {{sourceLangText}} to {{targetLang}}.",
        glossaryPart: "Use the glossary strictly when a term appears. Glossary JSON: {{glossaryJson}}.",
        json: [
            "{{baseIntro}}",
            "{{glossaryPart}}",
            "# Return ONLY a valid JSON array (no markdown, no explanation).",
            "# Preserve input segment order.",
            "# Keys MUST start at __TRANS_0__ and increment by 1 (__TRANS_0__, __TRANS_1__, __TRANS_2__, ...). No gaps, no duplicates.",
            "# Each item schema: {\"key\":\"__TRANS_0__\",\"original\":\"<original paragraph>\",\"translated\":\"<translated paragraph>\"}.",
            "# Input consists of multiple segments delimited by: -----SEG-DELIM-----",
            "{{extra}}"
        ],
        plain: [
            "{{baseIntro}}",
            "{{glossaryPart}}",
            "Prompt: {{promptText}} Additional instructions (MUST NOT override language direction or glossary rules)",
            "Return ONLY the translated text, no explanations."
        ]
    },
    translateFile: {
        json: [
            "You are a professional translator.",
            "Translate the attached PDF from {{sourceLangText}} to {{targetLang}}.",
            "Use translation memory strictly when a source phrase appears.",
            "Translation Memory JSON: {{translationMemoryJson}}",
            "{{userPreferences}}",
            "Preserve paragraph order.",
            "Keys MUST start at __TRANS_0__ and increment by 1 for each subsequent item (__TRANS_0__, __TRANS_1__, __TRANS_2__, ...). No gaps, no duplicates. Key pattern: ^__TRANS_\\d+__$",
            "Return ONLY a valid JSON array of items (no markdown, no commentary).",
            "Each item schema: {\"key\":\"__TRANS_0__\",\"original\":\"<original paragraph>\",\"translated\":\"<translated paragraph>\"}."
        ]
    }
};