'use client';

import { useState } from 'react';
import Navbar from '../../components/nav';

export default function Pricing() {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const plans = [
    { name: 'Débutant', price: 1000, messages: '20', color: 'blue' },
    { name: 'Pro', price: 2000, messages: '100', color: 'indigo' },
    { name: 'Business', price: 5000, messages: 'Illimité', color: 'black' },
  ];

  const handlePayment = async (planName: string, amount: number) => {
    setLoadingPlan(planName);
    try {
      const response = await fetch('/api/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, planName }),
      });

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert("Erreur: " + (data.error || "Impossible de générer le lien"));
      }
    } catch (error) {
      alert("Une erreur est survenue avec PayPart.");
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="bg-background min-h-screen text-foreground font-sans">
      <Navbar />
      <div className="py-20 max-w-5xl mx-auto px-4 text-center">
        <header className="mb-16">
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Acheter des crédits</h1>
          <p className="text-xl opacity-80">
            Paiement 100% sécurisé via <span className="font-bold text-red-600">PayPart</span> (CIB/Edahabia).
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans.map((plan) => (
            <div key={plan.name} className="bg-card p-8 rounded-3xl shadow-xl border border-border flex flex-col items-center">
              <h2 className="text-2xl font-bold mb-2">{plan.name}</h2>
              <div className="text-5xl font-black text-blue-600 mb-4">{plan.price} DA</div>
              <p className="opacity-60 mb-8">{plan.messages} messages IA</p>
              <button 
                onClick={() => handlePayment(plan.name, plan.price)}
                disabled={loadingPlan !== null}
                className="w-full py-4 rounded-2xl font-bold text-white bg-blue-600 hover:bg-blue-700 transition-all shadow-lg"
              >
                {loadingPlan === plan.name ? 'Chargement...' : 'Acheter'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}