"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type Language = "en" | "kn";
type LanguageContextValue = { language: Language; setLanguage: (language: Language) => void };
const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem("site-language");
    if (saved === "kn") setLanguageState("kn");
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function setLanguage(next: Language) {
    window.localStorage.setItem("site-language", next);
    setLanguageState(next);
  }

  return <LanguageContext.Provider value={{ language, setLanguage }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider.");
  return context;
}

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  return (
    <div role="group" aria-label="Choose language" className="inline-flex rounded-lg border border-navy-700 bg-navy-900 p-1 text-sm">
      <button type="button" aria-pressed={language === "en"} onClick={() => setLanguage("en")} className={`rounded-md px-3 py-1.5 ${language === "en" ? "bg-gold-500 font-semibold text-navy-950" : "text-slate-300 hover:text-white"}`}>E</button>
      <button type="button" aria-pressed={language === "kn"} onClick={() => setLanguage("kn")} className={`rounded-md px-3 py-1.5 ${language === "kn" ? "bg-gold-500 font-semibold text-navy-950" : "text-slate-300 hover:text-white"}`}>ಕ</button>
    </div>
  );
}
