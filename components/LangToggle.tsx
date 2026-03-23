"use client";
import { useLanguage } from "../contexts/LanguageContext";

export default function LangToggle() {
  const { lang, setLang } = useLanguage();
  return (
    <button
      onClick={() => setLang(lang === "fr" ? "ar" : "fr")}
      className="fixed top-4 right-4 z-50 px-3 py-1.5 rounded-xl text-sm font-bold border border-gray-300 bg-white hover:bg-gray-100 transition-colors text-gray-700 shadow-sm"
      title={lang === "fr" ? "Passer en arabe" : "Passer en français"}
    >
      {lang === "fr" ? "AR" : "FR"}
    </button>
  );
}
