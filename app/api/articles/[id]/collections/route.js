import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Article } from "@/models/Article";
import { Collection } from "@/models/Collection";

// Add article to collection
export async function POST(request, { params }) {
  try {
    await connectDB();
    
    const { collectionId } = await request.json();
    const articleId = params.id;

    if (!collectionId) {
      return NextResponse.json({ error: "Collection ID is required" }, { status: 400 });
    }

    // Find the article by hash (Google News articles use hash as ID)
    const article = await Article.findOne({ hash: articleId });
    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    // Find the collection
    const collection = await Collection.findById(collectionId);
    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    // Prepare article data for the collection
    const articleData = {
      articleId: article._id.toString(),
      title: article.title || 'Titre non disponible',
      link: article.link || article.url || '',
      sourceName: article.sourceName || article.source || 'Source inconnue',
      sourceUrl: article.sourceUrl || '',
      imageUrl: article.imageUrl || article.image || '',
      pubDate: article.pubDate || article.publishedDate || article.isoDate || new Date(),
      description: article.description || article.contentSnippet || '',
      content: article.content || ''
    };

    // Use the collection's addArticle method
    await collection.addArticle(articleData);

    return NextResponse.json({ 
      success: true, 
      message: "Article added to collection" 
    });
  } catch (error) {
    console.error("Error adding article to collection:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Remove article from collection
export async function DELETE(request, { params }) {
  try {
    await connectDB();
    
    const { collectionId } = await request.json();
    const articleId = params.id;

    if (!collectionId) {
      return NextResponse.json({ error: "Collection ID is required" }, { status: 400 });
    }

    // Find the collection
    const collection = await Collection.findById(collectionId);
    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    // Remove article from collection
    collection.articles = collection.articles.filter(id => id.toString() !== articleId);
    await collection.save();

    return NextResponse.json({ 
      success: true, 
      message: "Article removed from collection" 
    });
  } catch (error) {
    console.error("Error removing article from collection:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
