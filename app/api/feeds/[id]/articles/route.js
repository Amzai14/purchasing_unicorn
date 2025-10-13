import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import Feed from "@/models/Feed";
import { getArticlesForFeed } from "@/services/feedService";

export async function GET(request, { params }) {
  const { id } = params;
  console.log(`[API] ===== DÉBUT API /api/feeds/${id}/articles =====`);
  console.log(`[API] Récupération des articles pour le feed ID: ${id}`);

  try {
    await dbConnect();
    const feed = await Feed.findOne({ id: id });

    if (!feed) {
      console.log(`[API] Feed non trouvé avec l'ID: ${id}`);
      return NextResponse.json({ success: false, error: "Feed not found" }, { status: 404 });
    }

    console.log(`[API] Feed trouvé:`, {
      id: feed.id,
      title: feed.title,
      sourceMode: feed.sourceMode,
      includeKeywords: feed.includeKeywords,
      excludeKeywords: feed.excludeKeywords,
      urls: feed.urls,
      url: feed.url,
      language: feed.language,
      country: feed.country
    });
    
    // Vérifier si les mots-clés sont dans le bon format
    console.log(`[API] Type des mots-clés:`, {
      includeKeywordsType: typeof feed.includeKeywords,
      includeKeywordsIsArray: Array.isArray(feed.includeKeywords),
      includeKeywordsValue: feed.includeKeywords
    });

    console.log(`[API] Appel de getArticlesForFeed...`);
    const articles = await getArticlesForFeed(feed);
    console.log(`[API] ${articles.length} articles récupérés pour le feed ${feed.title}`);
    console.log(`[API] ===== FIN API /api/feeds/${id}/articles =====`);

    return NextResponse.json({ success: true, articles });
  } catch (error) {
    console.error("Erreur GET /api/feeds/[id]/articles:", error);
    return NextResponse.json({ success: false, error: "Erreur serveur" }, { status: 500 });
  }
}
