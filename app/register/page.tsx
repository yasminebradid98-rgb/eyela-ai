"use client";
import { useState } from "react";
import { createClient } from "../../utils/supabase/client";
import Link from "next/link";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const supabase = createClient();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert("Les mots de passe ne correspondent pas !");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // ICI : On dit à Supabase de renvoyer vers le callback avec instruction d'aller vers /login
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/login`,
      },
    });

    if (error) {
      alert(error.message);
    } else {
      setMessage("✅ Inscription réussie ! Un lien de confirmation a été envoyé sur votre email. Cliquez dessus pour pouvoir vous connecter.");
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
      <form onSubmit={handleRegister} className="p-8 bg-white border rounded-xl shadow-lg w-full max-w-md">
        <h1 className="text-2xl font-bold mb-6 text-center">Créer un compte</h1>
        
        {message ? (
          <div className="p-4 mb-4 text-green-700 bg-green-100 rounded-lg text-center font-medium">
            {message}
          </div>
        ) : (
          <>
            <input type="email" placeholder="Email" className="w-full p-3 mb-4 border rounded-lg"
              onChange={(e) => setEmail(e.target.value)} required />
            
            <input type="password" placeholder="Mot de passe" className="w-full p-3 mb-4 border rounded-lg"
              onChange={(e) => setPassword(e.target.value)} required />
            
            <input type="password" placeholder="Confirmer mot de passe" className="w-full p-3 mb-6 border rounded-lg"
              onChange={(e) => setConfirmPassword(e.target.value)} required />
            
            <button disabled={loading} className="w-full bg-blue-600 text-white p-3 rounded-lg font-semibold transition hover:bg-blue-700">
              {loading ? "Chargement..." : "S'inscrire"}
            </button>
          </>
        )}

        <p className="mt-6 text-center text-sm text-gray-600">
          Déjà un compte ? <Link href="/login" className="text-blue-600 hover:underline">Se connecter</Link>
        </p>
      </form>
    </div>
  );
}