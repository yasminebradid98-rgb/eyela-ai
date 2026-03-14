import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const fullPrompt = searchParams.get("prompt") || "";
  
  // Dimensions par défaut (Carré)
  let width = 1024;
  let height = 1024;

  // Extraction de la taille
  if (fullPrompt.includes("| SIZE: story")) {
    width = 720; height = 1280;
  } else if (fullPrompt.includes("| SIZE: post")) {
    width = 1080; height = 1350;
  } else if (fullPrompt.includes("| SIZE: banniere")) {
    width = 1280; height = 720;
  } else if (fullPrompt.includes("| SIZE: affiche")) {
    width = 800; height = 1200;
  }

  // On nettoie le prompt pour enlever la partie SIZE avant l'envoi
  const cleanPrompt = fullPrompt.split("| SIZE:")[0].trim();

  const url = `https://gen.pollinations.ai/image/${encodeURIComponent(cleanPrompt)}?model=flux&width=${width}&height=${height}&nologo=true`;

  try {
    const response = await fetch(url, {
      headers: { 'Authorization': `Bearer ${process.env.POLLINATIONS_API_KEY}` }
    });
    const blob = await response.blob();
    return new NextResponse(blob, { headers: { "Content-Type": "image/png" } });
  } catch (error) {
    return new NextResponse("Erreur", { status: 500 });
  }
}