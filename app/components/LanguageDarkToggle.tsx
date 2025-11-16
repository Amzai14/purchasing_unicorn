"use client";
import * as React from "react";
import { useI18n } from "../i18n/useI18n";
import { Button } from "./ui/button";
import { SunIcon, MoonIcon } from "@heroicons/react/24/outline";

export function LanguageDarkToggle() {
  const { t, lang, setLang } = useI18n("en");
  const [dark, setDark] = React.useState(false);

  React.useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setDark(isDark);
  }, []);

  function toggleDark() {
    const el = document.documentElement;
    el.classList.toggle("dark");
    const isDark = el.classList.contains("dark");
    setDark(isDark);
    localStorage.setItem("theme", isDark ? "dark" : "light");
  }

  React.useEffect(() => {
    const pref = localStorage.getItem("theme");
    if (pref === "dark") {
      document.documentElement.classList.add("dark");
      setDark(true);
    }
  }, []);

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => setLang(lang === "en" ? "fr" : "en")}
        className="text-xs font-medium"
      >
        {lang === "en" ? "FR" : "EN"}
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={toggleDark}
        className="text-xs font-medium"
      >
        {dark ? (
          <SunIcon className="h-4 w-4" />
        ) : (
          <MoonIcon className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
