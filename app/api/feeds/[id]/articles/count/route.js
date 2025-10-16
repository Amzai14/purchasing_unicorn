import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import { auth } from "@/../../auth";
import { withTenantContext } from "@/lib/tenantContext";
import Feed from "@/models/Feed";
import { getArticlesForFeed } from "@/services/feedService";

export const GET = withTenantContext(async function(request, { params }) {
  try {
    // Verify authentication
    const session = await auth();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    const { tenantContext } = request;
    
    if (!tenantContext || !tenantContext.tenantId) {
      return NextResponse.json(
        { success: false, error: "Tenant context not found" },
        { status: 400 }
      );
    }
    
    await dbConnect();
    const feed = await Feed.findOne({ 
      _id: params.id, 
      tenantId: tenantContext.tenantId 
    });
    
    if (!feed) {
      return NextResponse.json(
        { success: false, error: "Feed not found" },
        { status: 404 }
      );
    }
    
    // Get article count for this specific feed with timeout
    let articleCount = 0;
    try {
      // Use Promise.race to add a timeout to the article fetching
      const articlesPromise = getArticlesForFeed(feed);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout')), 8000)
      );
      
      const articles = await Promise.race([articlesPromise, timeoutPromise]);
      articleCount = articles ? articles.length : 0;
    } catch (error) {
      console.log(`[API] Could not fetch article count for feed ${feed.title}:`, error.message);
      articleCount = 0;
    }
    
    return NextResponse.json({ 
      success: true, 
      data: { 
        feedId: params.id,
        articleCount 
      } 
    });
  } catch (error) {
    console.error("Erreur GET /api/feeds/[id]/articles/count:", error);
    return NextResponse.json({ success: false, error: "Erreur serveur" }, { status: 500 });
  }
});