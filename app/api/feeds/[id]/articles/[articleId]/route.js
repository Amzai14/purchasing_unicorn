import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Article } from "@/models/Article";
import Feed from "@/models/Feed";

// Delete article from feed
export async function DELETE(request, { params }) {
  try {
    await connectDB();
    
    const { feedId, articleId } = params;

    // Find the feed
    const feed = await Feed.findById(feedId);
    if (!feed) {
      return NextResponse.json({ error: "Feed not found" }, { status: 404 });
    }

    // Find the article
    const article = await Article.findById(articleId);
    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    // Remove article from feed
    feed.articles = feed.articles.filter(id => id.toString() !== articleId);
    await feed.save();

    // Optionally delete the article completely if it's not in any other feeds
    const otherFeeds = await Feed.find({ articles: articleId });
    if (otherFeeds.length === 0) {
      await Article.findByIdAndDelete(articleId);
    }

    return NextResponse.json({ 
      success: true, 
      message: "Article deleted from feed" 
    });
  } catch (error) {
    console.error("Error deleting article from feed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
