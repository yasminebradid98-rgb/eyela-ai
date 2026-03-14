/* en local host 
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

*/
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  // On récupère les clés
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Si les clés sont absentes (pendant le build sur Vercel), 
  // on met des textes vides pour éviter que l'app ne crash.
  return createBrowserClient(
    url || '',
    anonKey || ''
  )
}