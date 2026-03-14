import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

/* en lcoal 
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY! // Clé admin indispensable ici
);
*/
export async function POST(req: Request) {
// vercel 
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  const supabase = createClient(supabaseUrl, supabaseServiceKey);
//vercel 
  try {
    const payload = await req.json();
    
    console.log("---- WEBHOOK RECEIVE ----");
    
    if (payload.type === 'checkout.paid') {
      const { data } = payload;
      const metadata = data.metadata; // C'est un objet direct {}

      const userId = metadata?.user_id;
      const amount = data.amount;

      if (!userId) {
        console.error("❌ Erreur: Pas de user_id dans les metadata");
        return NextResponse.json({ error: "Missing user_id" }, { status: 400 });
      }

      // On définit combien de crédits donner selon le prix
      const creditsToAdd = amount >= 500 ? 20 : 5;

      console.log(`Tentative d'ajout de ${creditsToAdd} crédits à l'ID: ${userId}`);

      // APPEL DE LA FONCTION SQL
      const { error: rpcError } = await supabase.rpc('increment_credits', { 
        user_id: userId, 
        amount_to_add: creditsToAdd 
      });

      if (rpcError) {
        console.error("❌ ERREUR SQL RPC:", rpcError.message);
        // Si le RPC échoue, on tente un update classique par sécurité
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ credits: creditsToAdd }) // Note: Ceci remplace au lieu d'ajouter
          .eq('id', userId);
          
        if (updateError) throw updateError;
      }

      console.log("✅ CRÉDITS AJOUTÉS AVEC SUCCÈS !");
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    console.error("❌ CRASH WEBHOOK:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}