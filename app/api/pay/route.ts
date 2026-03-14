import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const { amount, planName } = await req.json();
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { get(name: string) { return cookieStore.get(name)?.value } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

    // NETTOYAGE RADICAL DU TOKEN
    // On enlève tout espace ou caractère invisible
    const token = process.env.PAYPART_TOKEN?.replace(/\s/g, '');

    // CONFIGURATION DES HEADERS (On teste le format brut sans "Bearer")
    const headers = {
      "Content-Type": "application/json",
      "Authorization": `${token}`, 
    };

    console.log("Tentative d'invitation avec le token:", token?.substring(0, 10) + "...");


    const invitationResponse = await fetch("https://api.paypart.dz/api/seller/api/invitation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `${token}`, 
      },
      body: JSON.stringify({
        product: "Test Plan",
        description: "Test description",
        price: 1000, // Le minimum accepté par PayPart
        weightKg: 1,
        deliveryServices: ["noest-express"],
        // Utilisation d'une image base64 très courte et valide
        image: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
      }),
    });
    
    const invData = await invitationResponse.json();

    if (!invitationResponse.ok) {
      console.error("Réponse erreur PayPart:", invData);
      // SI CA ECHOUE ENCORE ICI : Essaie de remettre "Bearer " dans le header au dessus
      return NextResponse.json({ error: invData.message || "Erreur PayPart" }, { status: invitationResponse.status });
    }

    // GENERATION DU TAG (Doc PayPart : max 10 chars conseillés)
    const redirectionTag = Math.random().toString(36).substring(2, 12).toUpperCase();

    // CONSTRUCTION DE L'URL DE PAIEMENT
    const queryParams = new URLSearchParams({
      next: 'newTransaction',
      InvitationUuid: invData.Invitation.uuid,
      deliveryWilaya: '16 Alger',
      deliveryCommune: 'Alger',
      deliveryPlace: 'Online',
      isStopDesk: 'false',
      deliveryService: 'noest-express',
      successUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/chat?payment=success&tag=${redirectionTag}`,
      failUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/pricing?error=1`,
      redirectionTag: redirectionTag
    });

    const paymentUrl = `https://paypart.dz/app/auth?${queryParams.toString()}`;

    return NextResponse.json({ url: paymentUrl });

  } catch (err: any) {
    console.error("Erreur Catch:", err.message);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
/* chargily
import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const { amount, planName } = await req.json();
    const cookieStore = await cookies();
    
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { get(name: string) { return cookieStore.get(name)?.value } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    
    // SÉCURITÉ : On vérifie que l'utilisateur est bien connecté
    if (!user || !user.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const body = {
      amount: Number(amount),
      currency: "dzd",
      success_url: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/chat?payment=success`,
      failure_url: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/pricing?payment=error`,
      
      // On met tout dans metadata. C'est envoyé de SERVEUR à SERVEUR. 
      // L'utilisateur ne peut pas modifier ça.
      metadata: {
        user_id: user.id,      // L'ID unique du compte connecté
        user_email: user.email, // L'email du compte connecté
        plan: planName
      }
    };

    const response = await fetch("https://pay.chargily.net/test/api/v2/checkouts", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.CHARGILY_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("--- ERREUR API ---", data);
      return NextResponse.json({ error: "Erreur Chargily" }, { status: response.status });
    }

    return NextResponse.json({ url: data.checkout_url });

  } catch (error: any) {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
  */