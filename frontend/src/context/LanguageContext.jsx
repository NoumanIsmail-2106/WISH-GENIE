import { createContext, useState, useContext, useEffect, useMemo } from 'react';
import { translations } from '../translation';
const LanguageContext = createContext();
const repairText = value => {
  if (typeof value !== 'string') return value;
  try {
    return decodeURIComponent(escape(value));
  } catch {
    return value;
  }
};
export function LanguageProvider({
  children
}) {
  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem('wishgenie_language');
    return saved || 'EN';
  });
  const changeLanguage = langCode => {
    setLanguage(langCode);
    localStorage.setItem('wishgenie_language', langCode);
  };
  const t = useMemo(() => Object.fromEntries(Object.entries(translations[language] || translations.EN).map(([key, value]) => [key, repairText(value)])), [language]);
  useEffect(() => {
    document.documentElement.lang = language === 'UR' ? 'ur' : language === 'AR' ? 'ar' : 'en';
    document.documentElement.dir = 'ltr';
  }, [language]);
  return <LanguageContext.Provider value={{
    language,
    changeLanguage,
    t
  }}>
      {children}
    </LanguageContext.Provider>;
}
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
}
