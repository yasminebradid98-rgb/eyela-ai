import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  
  // Destination forcée vers /login
  const next = searchParams.get('next') ?? '/login'

  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) { return cookieStore.get(name)?.value },
          set(name: string, value: string, options: CookieOptions) {
            cookieStore.set({ name, value, ...options })
          },
          remove(name: string, options: CookieOptions) {
            cookieStore.set({ name, value: '', ...options })
          },
        },
      }
    )

    // On échange le code pour valider l'email
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      // Succès -> Go Login avec un petit paramètre pour afficher un message
      return NextResponse.redirect(`${origin}${next}?message=verified`)
    }
  }

  // Échec -> Go Login avec erreur
  return NextResponse.redirect(`${origin}/login?error=auth_failed`)
}