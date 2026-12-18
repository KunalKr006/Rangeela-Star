"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react"
import {
  getDictionary,
  type Language,
  type TranslationDictionary,
} from "@/lib/i18n"

const STORAGE_KEY = "rangeela-star-lang"
const LANGUAGE_EVENT = "rangeela-star-lang-change"

function readStoredLanguage(): Language {
  if (typeof window === "undefined") return "en"
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    return saved === "hi" ? "hi" : "en"
  } catch {
    return "en"
  }
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {}
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) callback()
  }
  window.addEventListener("storage", onStorage)
  window.addEventListener(LANGUAGE_EVENT, callback)
  return () => {
    window.removeEventListener("storage", onStorage)
    window.removeEventListener(LANGUAGE_EVENT, callback)
  }
}

interface LanguageContextValue {
  language: Language
  setLanguage: (next: Language) => void
  toggleLanguage: () => void
  t: TranslationDictionary
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const language = useSyncExternalStore<Language>(
    subscribe,
    readStoredLanguage,
    () => "en"
  )

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const setLanguage = useCallback((next: Language) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
      document.cookie = `${STORAGE_KEY}=${next}; path=/; max-age=31536000; SameSite=Lax`
    } catch {
      // Ignore storage access errors in restricted browsing contexts.
    }
    document.documentElement.lang = next
    window.dispatchEvent(new Event(LANGUAGE_EVENT))
  }, [])

  const toggleLanguage = useCallback(() => {
    const current = readStoredLanguage()
    setLanguage(current === "en" ? "hi" : "en")
  }, [setLanguage])

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      t: getDictionary(language),
    }),
    [language, setLanguage, toggleLanguage]
  )

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) {
    throw new Error("useLanguage must be used inside LanguageProvider")
  }
  return ctx
}
