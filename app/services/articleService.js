
import dbConnect from '../lib/mongodb';
import Article from '../models/Article';
import User from '../models/User';

export async function createArticle(articleData) {
  await dbConnect();
  try {
    const article = await Article.create(articleData);
    return JSON.parse(JSON.stringify(article));
  } catch (error) {
    throw new Error(`Error creating article: ${error.message}`);
  }
}

export async function getArticleById(id) {
  await dbConnect();
  try {
    const article = await Article.findById(id).populate('feed');
    return JSON.parse(JSON.stringify(article));
  } catch (error) {
    throw new Error(`Error fetching article by ID: ${error.message}`);
  }
}

export async function getArticles(query = {}, options = {}) {
  await dbConnect();
  try {
    const articles = await Article.find(query)
      .populate('feed')
      .sort(options.sort || { publishedDate: -1 })
      .limit(options.limit || 10)
      .skip(options.skip || 0);
    return JSON.parse(JSON.stringify(articles));
  } catch (error) {
    throw new Error(`Error fetching articles: ${error.message}`);
  }
}

export async function updateArticle(id, updateData) {
  await dbConnect();
  try {
    const article = await Article.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
    return JSON.parse(JSON.stringify(article));
  } catch (error) {
    throw new Error(`Error updating article: ${error.message}`);
  }
}

export async function deleteArticle(id) {
  await dbConnect();
  try {
    const result = await Article.findByIdAndDelete(id);
    return JSON.parse(JSON.stringify(result));
  } catch (error) {
    throw new Error(`Error deleting article: ${error.message}`);
  }
}

export async function markArticleAsRead(articleId, userId) {
  await dbConnect();
  try {
    const article = await Article.findById(articleId);
    if (!article) {
      throw new Error('Article not found.');
    }
    if (!article.readBy.includes(userId)) {
      article.readBy.push(userId);
      await article.save();
    }
    return JSON.parse(JSON.stringify(article));
  } catch (error) {
    throw new Error(`Error marking article as read: ${error.message}`);
  }
}

export async function bookmarkArticle(articleId, userId) {
  await dbConnect();
  try {
    const article = await Article.findById(articleId);
    if (!article) {
      throw new Error('Article not found.');
    }
    if (!article.bookmarkedBy.includes(userId)) {
      article.bookmarkedBy.push(userId);
      await article.save();
    }
    return JSON.parse(JSON.stringify(article));
  } catch (error) {
    throw new Error(`Error bookmarking article: ${error.message}`);
  }
}

export async function unbookmarkArticle(articleId, userId) {
  await dbConnect();
  try {
    const article = await Article.findById(articleId);
    if (!article) {
      throw new Error('Article not found.');
    }
    article.bookmarkedBy = article.bookmarkedBy.filter(
      (id) => id.toString() !== userId.toString()
    );
    await article.save();
    return JSON.parse(JSON.stringify(article));
  } catch (error) {
    throw new Error(`Error unbookmarking article: ${error.message}`);
  }
}
