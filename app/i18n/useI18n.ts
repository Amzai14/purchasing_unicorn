"use client";
import en from "./en.json";
import fr from "./fr.json";

type Lang = "en" | "fr";
const dict: Record<Lang, Record<string, string>> = { en, fr };

export function useI18n(defaultLang: Lang = "en") {
  const lang = (typeof window !== "undefined"
    ? (localStorage.getItem("lang") as Lang) || defaultLang
    : defaultLang) as Lang;
  
  const t = (key: string) => dict[lang][key] ?? key;
  
  const setLang = (l: Lang) => {
    if (typeof window !== "undefined") localStorage.setItem("lang", l);
    if (typeof window !== "undefined") window.location.reload();
  };
  
  return { t, lang, setLang };
}
