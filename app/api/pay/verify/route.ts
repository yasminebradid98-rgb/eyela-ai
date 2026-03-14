import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const { redirectionTag } = await req.json();
    
    // 1. Vérifier auprès de PayPart (Étape 3 de ta doc)
    const formData = new URLSearchParams();
    formData.append('redirectionTag', redirectionTag);

    const checkRes = await fetch("https://api.paypart.dz/api/seller/api/check_transaction", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Authorization": `Bearer ${process.env.PAYPART_TOKEN}`,
      },
      body: formData,
    });

    const data = await checkRes.json();

    // 2. Si le statut est "payed"
    if (data.payed === true) {
      // On extrait l'ID utilisateur que nous avons mis dans le tag à l'étape 2
      // Format du tag : USER_iduser_timestamp
      const parts = redirectionTag.split('_');
      const userId = parts[1]; // Maintenant c'est l'UUID comple
      // Note: Pour être plus sûr, tu devrais chercher l'user en DB via son email ou tel dans data.transaction.Buyer
      
      // Ici on utilise le Service Role pour avoir les droits d'écriture
      const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      );

      // Calcul des crédits à ajouter selon le prix
      const price = data.transaction.Invitation.price;
      let toAdd = 20; // Défaut
      if (price >= 5000) toAdd = 1000;
      else if (price >= 2000) toAdd = 100;

      // 3. INC RÉMENTATION DANS SUPABASE
      const { error } = await supabaseAdmin.rpc('increment_credits', { 
        user_id: data.transaction.metadata?.user_id || parts[1], // Il faut s'assurer de récupérer l'UUID correct
        amount_to_add: toAdd 
      });

      if (error) return NextResponse.json({ error: "Erreur Supabase" }, { status: 500 });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}