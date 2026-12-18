import { EN_DICT } from "@/lib/i18n/en"
import { HI_DICT } from "@/lib/i18n/hi"
import type { Language, TranslationDictionary } from "@/lib/i18n/types"

export type { Language, TranslationDictionary } from "@/lib/i18n/types"

export const DICTIONARIES: Record<Language, TranslationDictionary> = {
  en: EN_DICT,
  hi: HI_DICT,
}

export function getDictionary(lang: Language): TranslationDictionary {
  return DICTIONARIES[lang]
}
