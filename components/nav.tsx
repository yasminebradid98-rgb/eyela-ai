"use client";
import { useEffect, useState } from "react";
import { createClient } from "../utils/supabase/client";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "../contexts/LanguageContext";

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [credits, setCredits] = useState(0);
  const [darkMode, setDarkMode] = useState(false);
  const supabase = createClient();
  const router = useRouter();
  const pathname = usePathname();
  const { lang, setLang, t } = useLanguage();

  useEffect(() => {
    const isDark = localStorage.getItem("theme") === "dark";
    setDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }

    const getUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUser(user);
        const { data: profile } = await supabase.from('profiles').select('credits').eq('id', user.id).single();
        setCredits(profile?.credits || 0);
      }
    };
    getUserData();
  }, []);

  const toggleTheme = () => {
    const html = document.documentElement;
    if (html.classList.contains('dark')) {
      html.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setDarkMode(false);
    } else {
      html.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setDarkMode(true);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  if (!user) return null;

  return (
    <nav className="w-full py-3 px-6 flex justify-between items-center bg-card border-b border-border sticky top-0 z-50 transition-colors duration-300">
      <div className="flex items-center gap-4">
        <div className="font-bold text-xl text-blue-600 cursor-pointer" onClick={() => router.push('/chat')}>
          Brand <span className="text-foreground opacity-40 text-sm font-normal">AI</span>
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-4">

        {/* BOUTON THEME */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 transition-colors flex items-center justify-center"
        >
          {darkMode ? (
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>

        {/* BOUTON LANGUE FR/AR */}
        <button
          onClick={() => setLang(lang === "fr" ? "ar" : "fr")}
          className="px-3 py-1.5 rounded-xl text-sm font-bold border border-border hover:bg-gray-100 dark:hover:bg-white/10 transition-colors text-foreground"
          title={lang === "fr" ? "Passer en arabe" : "Passer en français"}
        >
          {lang === "fr" ? "AR" : "FR"}
        </button>

        {pathname !== "/chat" && (
          <Link href="/chat" className="hidden md:block text-sm font-medium hover:text-blue-600 text-foreground opacity-80">
            Chat
          </Link>
        )}

        <div className="flex items-center gap-2 bg-background border border-border rounded-full px-3 py-1.5 shadow-sm">
          <span className="text-sm font-bold text-foreground">{credits}</span>
          <Link href="/pricing" className="bg-blue-600 text-white text-[10px] px-2 py-0.5 rounded-full hover:bg-blue-700 transition font-bold uppercase">
            {t.topup}
          </Link>
        </div>

        <div className="relative group">
          <div className="w-9 h-9 bg-gray-800 dark:bg-blue-600 text-white rounded-full flex items-center justify-center font-bold cursor-pointer text-sm shadow-sm ring-2 ring-transparent group-hover:ring-blue-400 transition-all">
            {user.email?.[0].toUpperCase()}
          </div>

          <div className="absolute right-0 mt-2 w-52 bg-card border border-border rounded-xl shadow-2xl opacity-0 group-hover:opacity-100 transition-all pointer-events-none group-hover:pointer-events-auto z-50 p-2">
            <div className="px-3 py-2 text-[11px] opacity-50 border-b border-border mb-1 truncate">
              {user.email}
            </div>
            <button onClick={() => router.push('/chat')} className="w-full text-left px-3 py-2 text-sm hover:bg-background rounded-lg transition-colors text-foreground">
              {t.dashboard}
            </button>
            <button onClick={handleLogout} className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg transition-colors">
              {t.logout}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
