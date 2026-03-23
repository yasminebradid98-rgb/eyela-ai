"use client";
import { useState } from "react";
import { createClient } from "../../utils/supabase/client";
import Link from "next/link";
import { useLanguage } from "../../contexts/LanguageContext";
import LangToggle from "../../components/LangToggle";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const { t } = useLanguage();

  const supabase = createClient();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert(t.passwordMismatch);
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/login`,
      },
    });

    if (error) {
      alert(error.message);
    } else {
      setMessage(t.registerSuccess);
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
      <LangToggle />
      <form onSubmit={handleRegister} className="p-8 bg-white border rounded-xl shadow-lg w-full max-w-md">
        <h1 className="text-2xl font-bold mb-6 text-center">{t.registerTitle}</h1>

        {message ? (
          <div className="p-4 mb-4 text-green-700 bg-green-100 rounded-lg text-center font-medium">
            {message}
          </div>
        ) : (
          <>
            <input type="email" placeholder="Email" className="w-full p-3 mb-4 border rounded-lg"
              onChange={(e) => setEmail(e.target.value)} required />

            <input type="password" placeholder={t.password} className="w-full p-3 mb-4 border rounded-lg"
              onChange={(e) => setPassword(e.target.value)} required />

            <input type="password" placeholder={t.confirmPassword} className="w-full p-3 mb-6 border rounded-lg"
              onChange={(e) => setConfirmPassword(e.target.value)} required />

            <button disabled={loading} className="w-full bg-blue-600 text-white p-3 rounded-lg font-semibold transition hover:bg-blue-700">
              {loading ? t.loading : t.registerBtn}
            </button>
          </>
        )}

        <p className="mt-6 text-center text-sm text-gray-600">
          {t.alreadyAccount}{" "}
          <Link href="/login" className="text-blue-600 hover:underline">{t.signIn}</Link>
        </p>
      </form>
    </div>
  );
}
