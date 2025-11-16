import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import Feed from "@/models/Feed";
import { getArticlesForFeed } from "@/services/feedService";
import { withTenantContext } from "@/lib/tenantContext";
import { auth } from "../../../../../auth";

export const GET = withTenantContext(async function (request, { params }) {
  const { id } = params;
  console.log(`[API] ===== START /api/feeds/${id}/articles =====`);
  console.log(`[API] Fetching articles for feed ID: ${id}`);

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
    if (typeof id === "string" && id.length === 24 && mongoose.Types.ObjectId.isValid(id)) {
      orClauses.push({ _id: new mongoose.Types.ObjectId(id) });
    }

    const feed = await Feed.findOne({
      $or: orClauses,
      ...(tenantCandidates.length > 0 ? { tenantId: { $in: tenantCandidates } } : {}),
    });

    if (!feed) {
      console.log(`[API] Feed not found with ID: ${id}`);
      return NextResponse.json({ success: false, error: "Feed not found" }, { status: 404 });
    }

    console.log(`[API] Feed found:`, {
      id: feed.id,
      title: feed.title,
      sourceMode: feed.sourceMode,
      includeKeywords: feed.includeKeywords,
      excludeKeywords: feed.excludeKeywords,
      urls: feed.urls,
      url: feed.url,
      language: feed.language,
      country: feed.country,
    });

    console.log(`[API] Keywords info:`, {
      includeKeywordsType: typeof feed.includeKeywords,
      includeKeywordsIsArray: Array.isArray(feed.includeKeywords),
      includeKeywordsValue: feed.includeKeywords,
    });

    console.log(`[API] Calling getArticlesForFeed...`);
    const articlesRaw = await getArticlesForFeed(feed);
    const articlesArray = Array.isArray(articlesRaw) ? articlesRaw : [];
    if (!Array.isArray(articlesRaw)) {
      console.warn(`[API] Unexpected result from getArticlesForFeed for feed ${feed.title}. Converted to array.`);
    }
    console.log(`[API] Retrieved ${articlesArray.length} articles for feed ${feed.title}`);

    const tagFeedId = feed._id?.toString?.() || feed.id || id;
    console.log(`[API] Tagging articles with feedId: ${tagFeedId} (feed._id: ${feed._id}, feed.id: ${feed.id}, id: ${id})`);
    let articles = articlesArray.map((article) => ({ ...article, feedId: tagFeedId }));
    
    // For Google News feeds, automatically fetch excerpts for articles that don't have them
    const isGoogleNewsFeed = feed.sourceMode === 'google-news' || feed.sourceType === 'google-news';
    if (isGoogleNewsFeed) {
      const articlesWithoutExcerpts = articles.filter(article => {
        const excerpt = article.contentSnippet || article.snippet || article.description || '';
        return !excerpt || excerpt.length < 50;
      });
      
      if (articlesWithoutExcerpts.length > 0) {
        console.log(`[API] Fetching excerpts for ${articlesWithoutExcerpts.length} Google News articles without excerpts...`);
        try {
          const { fetchExcerptsForArticles } = await import('@/services/excerptService');
          const articlesWithExcerpts = await fetchExcerptsForArticles(articlesWithoutExcerpts, 2);
          
          // Merge back into main articles array
          const excerptMap = new Map(articlesWithExcerpts.map(a => [a.url || a.link || a.id, a]));
          articles = articles.map(article => {
            const key = article.url || article.link || article.id;
            const updated = excerptMap.get(key);
            return updated ? updated : article;
          });
          
          const fetchedCount = articlesWithExcerpts.filter(a => (a.contentSnippet || '').length > 50).length;
          console.log(`[API] ✓ Fetched excerpts for ${fetchedCount} articles`);
        } catch (error) {
          console.error(`[API] Error fetching excerpts:`, error);
          // Continue without excerpts rather than failing
        }
      }
    }

    console.log(`[API] First article after tagging:`, articles[0]
      ? {
          title: articles[0].title?.substring(0, 50),
          feedId: articles[0].feedId,
          hasFeedId: Boolean(articles[0].feedId),
        }
      : "No articles");
    console.log(`[API] ===== END /api/feeds/${id}/articles =====`);

    return NextResponse.json({ data: articles });
  } catch (error) {
    console.error("Error in GET /api/feeds/[id]/articles:", error);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
});
