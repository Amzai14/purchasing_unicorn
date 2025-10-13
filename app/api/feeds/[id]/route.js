import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import Feed from "@/models/Feed";

export async function GET(request, { params }) {
  const { id } = params;

  try {
    await dbConnect();
    const feed = await Feed.findOne({ id: id });

    if (!feed) {
      return NextResponse.json({ success: false, error: "Feed not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, feed });
  } catch (error) {
    console.error("Erreur GET /api/feeds/[id]:", error);
    return NextResponse.json({ success: false, error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const { id } = params;
  
  try {
    await dbConnect();
    const body = await request.json();
    
    // Find the existing feed
    const existingFeed = await Feed.findOne({ id: id });
    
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
}
