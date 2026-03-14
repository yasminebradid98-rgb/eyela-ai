"use client";
import { useState } from "react";
import { createClient } from "../../utils/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // 1. Connexion de l'utilisateur
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      alert("Erreur : " + authError.message);
      setLoading(false);
      return;
    }

    const user = authData.user;

    if (user) {
      // 2. Vérification des crédits dans le profil
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("credits")
        .eq("id", user.id)
        .single();

      if (profileError) {
        console.error("Erreur profil:", profileError.message);
        // Par sécurité, si le profil n'existe pas encore, on l'envoie vers pricing
        router.push("/pricing");
      } else {
        // 3. LOGIQUE DE REDIRECTION
        // Si l'utilisateur a au moins 1 crédit -> Direction Chat
        // Sinon (nouveau ou 0 crédit) -> Direction Pricing
        if (profile && profile.credits > 0) {
          router.push("/chat");
        } else {
          router.push("/pricing");
        }
      }
      
      router.refresh(); // Pour forcer la mise à jour des cookies/états
    }

    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
      <form onSubmit={handleLogin} className="p-8 bg-white border rounded-xl shadow-lg w-full max-w-md text-black">
        <h1 className="text-2xl font-bold mb-6 text-center">Connexion</h1>
        
        <input 
          type="email" 
          placeholder="Email" 
          className="w-full p-3 mb-4 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
          onChange={(e) => setEmail(e.target.value)} 
          required 
        />
        
        <input 
          type="password" 
          placeholder="Mot de passe" 
          className="w-full p-3 mb-6 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
          onChange={(e) => setPassword(e.target.value)} 
          required 
        />
        
        <button 
          disabled={loading} 
          className="w-full bg-green-600 text-white p-3 rounded-lg font-semibold hover:bg-green-700 transition disabled:bg-gray-400"
        >
          {loading ? "Vérification..." : "Se connecter"}
        </button>

        <p className="mt-6 text-center text-sm text-gray-600">
          Pas encore de compte ? <Link href="/register" className="text-blue-600 hover:underline">S'inscrire</Link>
        </p>
      </form>
    </div>
  );
}