import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import Feed from "@/models/Feed";
import { getArticlesForFeed } from "@/services/feedService";
import { withTenantContext } from "@/lib/tenantContext";
import { auth } from "../../../../../auth";

export const GET = withTenantContext(async function(request, { params }) {
  const { id } = params;
  console.log(`[API] ===== DÉBUT API /api/feeds/${id}/articles =====`);
  console.log(`[API] Récupération des articles pour le feed ID: ${id}`);

  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { tenantContext } = request;
    const tenantCandidates = [
      tenantContext?.organization?.tenantId,
      tenantContext?.tenantId ? String(tenantContext.tenantId) : null,
    ].filter(Boolean);

    const orClauses = [{ id }];
    if (typeof id === 'string' && id.length === 24 && mongoose.Types.ObjectId.isValid(id)) {
      orClauses.push({ _id: new mongoose.Types.ObjectId(id) });
    }

    const feed = await Feed.findOne({
      $or: orClauses,
      ...(tenantCandidates.length > 0 ? { tenantId: { $in: tenantCandidates } } : {}),
    });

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
    const articlesRaw = await getArticlesForFeed(feed);
    console.log(`[API] ${articlesRaw.length} articles récupérés pour le feed ${feed.title}`);
    // Tag each article with the originating feed id to help client-side filtering
    const tagFeedId = (feed._id?.toString?.() || feed.id || id);
    console.log(`[API] Tagging articles with feedId: ${tagFeedId} (feed._id: ${feed._id}, feed.id: ${feed.id}, id: ${id})`);
    const articles = Array.isArray(articlesRaw)
      ? articlesRaw.map(a => ({ ...a, feedId: tagFeedId })) // Always use the current feed's ID
      : [];
    console.log(`[API] First article after tagging:`, articles[0] ? { 
      title: articles[0].title?.substring(0, 50), 
      feedId: articles[0].feedId,
      hasFeedId: !!articles[0].feedId 
    } : 'No articles');
    console.log(`[API] ===== FIN API /api/feeds/${id}/articles =====`);

    return NextResponse.json({ success: true, articles });
  } catch (error) {
    console.error("Erreur GET /api/feeds/[id]/articles:", error);
    return NextResponse.json({ success: false, error: "Erreur serveur" }, { status: 500 });
  }
});
