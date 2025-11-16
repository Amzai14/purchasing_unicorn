import { NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import { dbConnect } from "@/lib/mongodb";
import { auth } from "../../../auth";
import { withTenantContext } from "@/lib/tenantContext";
import { checkQuota } from "@/services/quotaMiddleware";
import { incrementUsage } from "@/services/quotaService";
import Feed from "@/models/Feed";
import { Article } from "@/models/Article";

/* -------- GET: tous les feeds -------- */
export const GET = withTenantContext(async function(request) {
  try {
    // Verify authentication
    const session = await auth();
    console.log('[GET /api/feeds] Session:', session);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    const { tenantContext } = request;
    console.log('[GET /api/feeds] tenantContext:', tenantContext);
    
    if (!tenantContext || !tenantContext.tenantId) {
      console.log('[GET /api/feeds] No tenant context or tenantId');
      return NextResponse.json(
        { success: false, error: "Tenant context not found" },
        { status: 400 }
      );
    }
    
    await dbConnect();
    const feeds = await Feed.find({ tenantId: tenantContext.tenantId }).lean();
    
    // Return feeds without article counts to improve performance
    // Article counts will be fetched on-demand when viewing individual feeds
    const feedsData = feeds.map(feed => ({
      ...feed,
      _id: String(feed._id),
      articleCount: 0 // Default count, will be fetched when needed
    }));
    
    return NextResponse.json({ success: true, data: feedsData });
  } catch (error) {
    console.error("Erreur GET /api/feeds:", error);
    return NextResponse.json({ success: false, error: "Erreur serveur" }, { status: 500 });
  }
});

/* -------- POST: créer un feed -------- */
export const POST = withTenantContext(async function(request) {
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
    
    // Check quota before creating feed
    const quotaResponse = await checkQuota(request, 'feeds', 1);
    if (quotaResponse) {
      return quotaResponse;
    }
    
    await dbConnect();
    const body = await request.json();

    // Generate a unique slug from the title
    const baseSlug = body.title.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '');
    const slug = `${baseSlug}-${Date.now()}`;
    
    // Normalize intitle from either explicit intitle or startsWith from client
    const intitleValue = (body.intitle && body.intitle.trim()) || (body.startsWith && body.startsWith.trim()) || '';

    const newFeed = new Feed({
      id: uuid(),
      title: body.title,
      slug: slug,
      description: body.description,
      familleAchat: body.familleAchat,
      language: body.language,
      country: body.country,
      sourceMode: body.sourceMode,
      includeKeywords: body.includeKeywords,
      exactPhrase: body.exactPhrase,
      excludeWords: body.excludeWords,
      website: body.website,
      intitle: intitleValue,
      dateFilter: body.dateFilter,
      urls: body.urls,
      tenantId: tenantContext.tenantId, // Add tenant context
    });

    await newFeed.save();
    
    // Increment usage counter
    try {
      await incrementUsage(tenantContext.tenantId, 'feeds', 1);
    } catch (usageError) {
      console.error('Failed to increment usage counter:', usageError);
      // Don't fail the feed creation if usage tracking fails
    }
    
    return NextResponse.json({ success: true, feed: newFeed }, { status: 201 });
  } catch (error) {
    console.error("Erreur POST /api/feeds:", error);
    // Temporarily return the full error message for debugging
    return NextResponse.json({ success: false, error: error.message || "Erreur serveur inconnue" }, { status: 500 });
  }
});

/* -------- DELETE: supprimer un feed -------- */
export const DELETE = withTenantContext(async function(request) {
  try {
    // Verify authentication using NextAuth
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
    const { id } = await request.json();
    
    // Try to delete by both _id and id fields to handle different ID formats
    const deleteResult = await Feed.deleteOne({ 
      $or: [
        { _id: id, tenantId: tenantContext.tenantId },
        { id: id, tenantId: tenantContext.tenantId }
      ]
    });
    
    if (deleteResult.deletedCount === 0) {
      return NextResponse.json(
        { success: false, error: "Feed non trouvé" },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Erreur DELETE /api/feeds:", error);
    return NextResponse.json({ success: false, error: "Erreur serveur" }, { status: 500 });
  }
});
