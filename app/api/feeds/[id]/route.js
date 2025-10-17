import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import Feed from "@/models/Feed";
import { withTenantContext } from "@/lib/tenantContext";
import { auth } from "../../../../auth";

export const GET = withTenantContext(async function(request, { params }) {
  const { id } = params;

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
      return NextResponse.json({ success: false, error: "Feed not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, feed });
  } catch (error) {
    console.error("Erreur GET /api/feeds/[id]:", error);
    return NextResponse.json({ success: false, error: "Erreur serveur" }, { status: 500 });
  }
});

export const PUT = withTenantContext(async function(request, { params }) {
  const { id } = params;
  
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await request.json();

    const { tenantContext } = request;
    const tenantCandidates = [
      tenantContext?.organization?.tenantId,
      tenantContext?.tenantId ? String(tenantContext.tenantId) : null,
    ].filter(Boolean);

    const orClauses = [{ id }];
    if (typeof id === 'string' && id.length === 24 && mongoose.Types.ObjectId.isValid(id)) {
      orClauses.push({ _id: new mongoose.Types.ObjectId(id) });
    }

    // Find the existing feed with tenant filter
    const existingFeed = await Feed.findOne({
      $or: orClauses,
      ...(tenantCandidates.length > 0 ? { tenantId: { $in: tenantCandidates } } : {}),
    });
    
    if (!existingFeed) {
      return NextResponse.json(
        { success: false, error: "Feed not found" },
        { status: 404 }
      );
    }
    
    // Validate required fields
    if (!body.title || typeof body.title !== 'string' || !body.title.trim()) {
      return NextResponse.json(
        { success: false, error: "Title is required" },
        { status: 400 }
      );
    }
    
    if (!body.sourceMode) {
      return NextResponse.json(
        { success: false, error: "Source mode is required" },
        { status: 400 }
      );
    }
    
    // Update the feed with new data
    existingFeed.title = body.title;
    existingFeed.description = body.description || existingFeed.description;
    existingFeed.familleAchat = body.familleAchat || existingFeed.familleAchat;
    existingFeed.language = body.language || existingFeed.language;
    existingFeed.country = body.country || existingFeed.country;
    existingFeed.sourceMode = body.sourceMode;
    existingFeed.includeKeywords = body.includeKeywords || '';
    existingFeed.exactPhrase = body.exactPhrase || '';
    existingFeed.excludeWords = body.excludeWords || '';
    existingFeed.website = body.website || '';
    existingFeed.intitle = body.intitle || '';
    existingFeed.dateFilter = body.dateFilter || '';
    existingFeed.urls = body.urls || existingFeed.urls || [];
    
    // Save the updated feed
    await existingFeed.save();
    
    return NextResponse.json(
      { success: true, feed: existingFeed },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erreur PUT /api/feeds/[id]:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Erreur serveur" },
      { status: 500 }
    );
  }
});

export const DELETE = withTenantContext(async function(request, { params }) {
  const { id } = params;
  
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

    // Try to delete the feed with tenant filter
    const deleteResult = await Feed.deleteOne({
      $or: orClauses,
      ...(tenantCandidates.length > 0 ? { tenantId: { $in: tenantCandidates } } : {}),
    });
    
    if (deleteResult.deletedCount === 0) {
      return NextResponse.json(
        { success: false, error: "Feed not found" },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { success: true, message: "Feed deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erreur DELETE /api/feeds/[id]:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Erreur serveur" },
      { status: 500 }
    );
  }
});
