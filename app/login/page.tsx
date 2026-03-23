"use client";
import { useState } from "react";
import { createClient } from "../../utils/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "../../contexts/LanguageContext";
import LangToggle from "../../components/LangToggle";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();
  const { t } = useLanguage();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      alert(t.loginError + authError.message);
      setLoading(false);
      return;
    }

    const user = authData.user;

    if (user) {
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("credits")
        .eq("id", user.id)
        .single();

      if (profileError) {
        console.error("Erreur profil:", profileError.message);
        router.push("/pricing");
      } else {
        if (profile && profile.credits > 0) {
          router.push("/chat");
        } else {
          router.push("/pricing");
        }
      }

      router.refresh();
    }

    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
      <LangToggle />
      <form onSubmit={handleLogin} className="p-8 bg-white border rounded-xl shadow-lg w-full max-w-md text-black">
        <h1 className="text-2xl font-bold mb-6 text-center">{t.loginTitle}</h1>

        <input
          type="email"
          placeholder="Email"
          className="w-full p-3 mb-4 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder={t.password}
          className="w-full p-3 mb-6 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button
          disabled={loading}
          className="w-full bg-green-600 text-white p-3 rounded-lg font-semibold hover:bg-green-700 transition disabled:bg-gray-400"
        >
          {loading ? t.verifying : t.signIn}
        </button>

        <p className="mt-6 text-center text-sm text-gray-600">
          {t.noAccount}{" "}
          <Link href="/register" className="text-blue-600 hover:underline">{t.register}</Link>
        </p>
      </form>
    </div>
  );
}
