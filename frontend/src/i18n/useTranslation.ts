import { createContext, useContext, useState, createElement } from 'react'
import { translations, type Lang, type TranslationKey } from './translations'

interface LangContextType {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: TranslationKey) => string
}

export const LangContext = createContext<LangContextType>({
  lang: 'ru',
  setLang: () => {},
  t: (key) => translations.ru[key],
})

export function useLang() {
  return useContext(LangContext)
}

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    return (localStorage.getItem('smarthome-lang') as Lang) ?? 'ru'
  })

  function setLang(l: Lang) {
    setLangState(l)
    localStorage.setItem('smarthome-lang', l)
  }

  function t(key: TranslationKey): string {
    return translations[lang][key] ?? translations.ru[key] ?? key
  }

  return createElement(LangContext.Provider, { value: { lang, setLang, t } }, children)
}
