import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(req: Request) {
  const groq = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1",
  });
  try {
    // 1. Initialisation Supabase Admin
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("Clés Supabase manquantes");
      return new Response("Configuration Error", { status: 500 });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // 2. Récupération des données (ajout de imageUrl et pdfText)
    const { message, userId, chatId, imageUrl, pdfText } = await req.json();

    // On autorise l'envoi si on a soit un message, soit une image, soit un PDF
    if ((!message && !imageUrl && !pdfText) || !userId || !chatId) {
      return NextResponse.json({ error: "Données manquantes" }, { status: 400 });
    }

    // 3. Vérification des crédits
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("credits")
      .eq("id", userId)
      .single();

    if (!profile || profile.credits <= 0) {
      return NextResponse.json({ error: "Crédits insuffisants" }, { status: 403 });
    }

    // 4.  Récupération de l'historique (limité aux 10 derniers messages)
    const { data: oldMessages } = await supabaseAdmin
      .from("messages")
      .select("role, content")
      .eq("chat_id", chatId)
      .order("created_at", { ascending: true })
      .limit(10);

    // 5. Préparation du contenu Multimodal + Texte de PDF
    const userContent: any[] = [];
    
    // Si on a du texte de PDF, on l'injecte comme bloc de contexte prioritaire
    if (pdfText) {
      userContent.push({ 
        type: "text", 
        text: `Voici le contenu d'un document PDF que je viens de te transmettre. Analyse-le attentivement pour répondre à mes questions :\n\n--- DÉBUT DU DOCUMENT ---\n${pdfText}\n--- FIN DU DOCUMENT ---` 
      });
    }
    
    if (message) {
      userContent.push({ type: "text", text: message });
    }
    
    if (imageUrl) {
      console.log("📸 Image détectée pour Groq:", imageUrl);
      userContent.push({
        type: "image_url",
        image_url: { url: imageUrl }
      });
    }

    // 6. Construction des messages pour Groq
    const messagesForGroq = [
      { 
        role: "system", 
        content: `Tu es Brand AI, expert en marketing pour entrepreneurs algériens. 
        Tu communiques en Arabe (Darija ou standard), Français ou Anglais.
        
        CAPACITÉS :
        - VISION : Tu peux analyser des logos, affiches ou photos de produits.
        - DOCUMENTS : Tu peux lire et résumer des documents PDF (le texte te sera transmis dans le message utilisateur).
        
        INSTRUCTION GÉNÉRATION IMAGE :
        Si l'utilisateur demande de CRÉER un visuel :
        Réponds UNIQUEMENT avec : "GENERATE_IMAGE: [Prompt détaillé en anglais] | SIZE: [format]"
        Formats : story (9:16), post (4:5), banniere (16:9), carre (1:1), affiche (2:3).`
      },
      ...(oldMessages?.map(m => ({
        role: m.role === 'model' ? 'assistant' : m.role,
        content: m.content
      })) || []),
      { role: "user", content: userContent }
    ];

    // 7. Appel à Groq avec Llama 4 Scout
    // On baisse un peu la température (0.5) pour être plus précis lors de l'analyse de documents
    const completion = await groq.chat.completions.create({
      model: "meta-llama/llama-4-scout-17b-16e-instruct",
      messages: messagesForGroq as any,
      temperature: 0.5,
      max_completion_tokens: 1024,
    });

    const responseText = completion.choices[0]?.message?.content || "Désolé, je n'ai pas pu générer de réponse.";

    // 8. Sauvegarde dans Supabase
    // On adapte le texte sauvegardé pour l'historique
    let userMessageToSave = message || "";
    if (imageUrl) userMessageToSave += " [Image jointe]";
    if (pdfText) userMessageToSave += " [Document PDF analysé]";

    const { error: saveError } = await supabaseAdmin.from("messages").insert([
      { chat_id: chatId, role: "user", content: userMessageToSave.trim() },
      { chat_id: chatId, role: "model", content: responseText }
    ]);

    if (saveError) console.error("Erreur sauvegarde Supabase:", saveError.message);

    // 9. Déduction du crédit
    await supabaseAdmin.rpc("decrement_credits", {
      user_id: userId,
      amount_to_remove: 1,
    });

    return NextResponse.json({ response: responseText });

  } catch (error: any) {
    console.error("--- ERREUR CRITIQUE CHAT ---", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}