'use client';

/**
 * Real KPI Service - Calculates actual KPIs from localStorage and service data
 * Replaces demo data with real calculations based on available data sources
 */

class RealKPIService {
  constructor() {
    this.storageKeys = {
      articles: 'achatnews_articles',
      feeds: 'achatnews_feeds',
      curation: 'achatnews_curation_hidden_ids',
      emailSends: 'achatnews_email_sends',
      sentArticles: 'achatnews_sent_articles'
    };
  }

  /**
   * Get all articles from localStorage
   */
  getAllArticles() {
    try {
      if (typeof window === 'undefined') return [];
      const articles = localStorage.getItem(this.storageKeys.articles);
      return articles ? JSON.parse(articles) : [];
    } catch (error) {
      console.error('Error getting articles from localStorage:', error);
      return [];
    }
  }

  /**
   * Get all feeds from localStorage
   */
  getAllFeeds() {
    try {
      if (typeof window === 'undefined') return [];
      const feeds = localStorage.getItem(this.storageKeys.feeds);
      return feeds ? JSON.parse(feeds) : [];
    } catch (error) {
      console.error('Error getting feeds from localStorage:', error);
      return [];
    }
  }

  /**
   * Get email tracking data
   */
  getEmailTrackingData() {
    try {
      if (typeof window === 'undefined') return [];
      const emailSends = localStorage.getItem(this.storageKeys.emailSends);
      return emailSends ? JSON.parse(emailSends) : [];
    } catch (error) {
      console.error('Error getting email tracking data:', error);
      return [];
    }
  }

  /**
   * Get curation data (hidden articles)
   */
  getCurationData() {
    try {
      if (typeof window === 'undefined') return new Set();
      const curation = localStorage.getItem(this.storageKeys.curation);
      return curation ? new Set(JSON.parse(curation)) : new Set();
    } catch (error) {
      console.error('Error getting curation data:', error);
      return new Set();
    }
  }

  /**
   * Calculate Feed Health Score
   */
  calculateFeedHealthScore() {
    const feeds = this.getAllFeeds();
    const articles = this.getAllArticles();
    
    if (feeds.length === 0) {
      return {
        score: 0,
        totalFeeds: 0,
        activeFeeds: 0,
        totalArticles: 0,
        status: 'critical',
        trend: { direction: 'stable', percentage: 0, value: 0 }
      };
    }

    const activeFeeds = feeds.filter(feed => feed.isActive !== false);
    const totalArticles = articles.length;
    const freshArticles = articles.filter(article => {
      const articleDate = new Date(article.pubDate || article.publishedDate || article.isoDate);
      const now = new Date();
      const hoursDiff = (now - articleDate) / (1000 * 60 * 60);
      return hoursDiff <= 24;
    }).length;

    const healthScore = Math.round(
      ((activeFeeds.length / feeds.length) * 40) + 
      ((freshArticles / Math.max(totalArticles, 1)) * 60)
    );

    return {
      score: healthScore,
      totalFeeds: feeds.length,
      activeFeeds: activeFeeds.length,
      totalArticles: totalArticles,
      freshArticles: freshArticles,
      status: healthScore >= 85 ? 'excellent' : healthScore >= 70 ? 'good' : healthScore >= 50 ? 'needs_attention' : 'critical',
      trend: { direction: 'stable', percentage: 0, value: 0 }
    };
  }

  /**
   * Calculate Article Freshness Rate
   */
  calculateArticleFreshnessRate() {
    const articles = this.getAllArticles();
    
    if (articles.length === 0) {
      return {
        rate: 0,
        totalArticles: 0,
        freshArticles: 0,
        status: 'critical',
        trend: { direction: 'stable', percentage: 0, value: 0 }
      };
    }

    const now = new Date();
    const freshArticles = articles.filter(article => {
      const articleDate = new Date(article.pubDate || article.publishedDate || article.isoDate);
      const hoursDiff = (now - articleDate) / (1000 * 60 * 60);
      return hoursDiff <= 24;
    });

    const freshnessRate = Math.round((freshArticles.length / articles.length) * 100);

    return {
      rate: freshnessRate,
      totalArticles: articles.length,
      freshArticles: freshArticles.length,
      status: freshnessRate >= 75 ? 'excellent' : freshnessRate >= 60 ? 'good' : freshnessRate >= 40 ? 'needs_attention' : 'critical',
      trend: { direction: 'stable', percentage: 0, value: 0 }
    };
  }

  /**
   * Calculate Deduplication Efficiency
   */
  calculateDeduplicationEfficiency() {
    const articles = this.getAllArticles();
    
    if (articles.length === 0) {
      return {
        efficiency: 0,
        totalArticles: 0,
        duplicatesDetected: 0,
        status: 'good',
        trend: { direction: 'stable', percentage: 0, value: 0 }
      };
    }

    // Simple deduplication check based on URL similarity
    const urlMap = new Map();
    let duplicatesDetected = 0;

    articles.forEach(article => {
      const url = article.url || article.link;
      if (url) {
        if (urlMap.has(url)) {
          duplicatesDetected++;
        } else {
          urlMap.set(url, true);
        }
      }
    });

    const efficiency = Math.round((duplicatesDetected / articles.length) * 100);

    return {
      efficiency: efficiency,
      totalArticles: articles.length,
      duplicatesDetected: duplicatesDetected,
      uniqueArticles: urlMap.size,
      status: efficiency <= 15 ? 'excellent' : efficiency <= 25 ? 'good' : efficiency <= 40 ? 'needs_attention' : 'critical',
      trend: { direction: 'stable', percentage: 0, value: 0 }
    };
  }

  /**
   * Calculate Keyword Precision Score
   */
  calculateKeywordPrecisionScore() {
    const feeds = this.getAllFeeds();
    const curationData = this.getCurationData();
    
    if (feeds.length === 0) {
      return {
        score: 0,
        totalFeeds: 0,
        feedsWithKeywords: 0,
        hiddenArticles: 0,
        status: 'critical',
        trend: { direction: 'stable', percentage: 0, value: 0 }
      };
    }

    const feedsWithKeywords = feeds.filter(feed => 
      (feed.includeKeywords && feed.includeKeywords.length > 0) ||
      (feed.excludeKeywords && feed.excludeKeywords.length > 0)
    );

    const hiddenArticlesCount = curationData.size;
    const precisionScore = Math.round(
      ((feedsWithKeywords.length / feeds.length) * 70) + 
      (Math.max(0, 30 - (hiddenArticlesCount / 10)))
    );

    return {
      score: precisionScore,
      totalFeeds: feeds.length,
      feedsWithKeywords: feedsWithKeywords.length,
      hiddenArticles: hiddenArticlesCount,
      status: precisionScore >= 80 ? 'excellent' : precisionScore >= 65 ? 'good' : precisionScore >= 50 ? 'needs_attention' : 'critical',
      trend: { direction: 'stable', percentage: 0, value: 0 }
    };
  }

  /**
   * Calculate Article Engagement Rate
   */
  calculateArticleEngagementRate() {
    const articles = this.getAllArticles();
    const emailSends = this.getEmailTrackingData();
    
    if (articles.length === 0) {
      return {
        rate: 0,
        totalArticles: 0,
        engagedArticles: 0,
        status: 'critical',
        trend: { direction: 'stable', percentage: 0, value: 0 }
      };
    }

    // Count articles that have been shared via email
    const sharedArticles = new Set();
    emailSends.forEach(send => {
      if (send.articles) {
        send.articles.forEach(article => {
          sharedArticles.add(article.id || article.title);
        });
      }
    });

    const engagementRate = Math.round((sharedArticles.size / articles.length) * 100);

    return {
      rate: engagementRate,
      totalArticles: articles.length,
      engagedArticles: sharedArticles.size,
      emailSends: emailSends.length,
      status: engagementRate >= 45 ? 'excellent' : engagementRate >= 30 ? 'good' : engagementRate >= 15 ? 'needs_attention' : 'critical',
      trend: { direction: 'stable', percentage: 0, value: 0 }
    };
  }

  /**
   * Calculate Digest Open Rate
   */
  calculateDigestOpenRate() {
    const emailSends = this.getEmailTrackingData();
    
    if (emailSends.length === 0) {
      return {
        rate: 0,
        totalSends: 0,
        estimatedOpens: 0,
        status: 'critical',
        trend: { direction: 'stable', percentage: 0, value: 0 }
      };
    }

    // Estimate open rate based on email sends (simplified calculation)
    const totalRecipients = emailSends.reduce((sum, send) => 
      sum + (send.recipients ? send.recipients.length : 1), 0
    );
    
    // Estimate 30% open rate for demonstration (in real implementation, this would come from tracking)
    const estimatedOpens = Math.round(totalRecipients * 0.3);
    const openRate = Math.round((estimatedOpens / totalRecipients) * 100);

    return {
      rate: openRate,
      totalSends: emailSends.length,
      totalRecipients: totalRecipients,
      estimatedOpens: estimatedOpens,
      status: openRate >= 35 ? 'excellent' : openRate >= 25 ? 'good' : openRate >= 15 ? 'needs_attention' : 'critical',
      trend: { direction: 'stable', percentage: 0, value: 0 }
    };
  }

  /**
   * Calculate Source Diversity Index
   */
  calculateSourceDiversityIndex() {
    const articles = this.getAllArticles();
    const feeds = this.getAllFeeds();
    
    if (articles.length === 0) {
      return {
        index: 0,
        uniqueSources: 0,
        totalArticles: 0,
        totalFeeds: 0,
        status: 'critical',
        trend: { direction: 'stable', percentage: 0, value: 0 }
      };
    }

    const uniqueSources = new Set();
    articles.forEach(article => {
      if (article.sourceName) {
        uniqueSources.add(article.sourceName);
      }
    });

    const diversityIndex = Math.round((uniqueSources.size / Math.max(articles.length / 10, 1)) * 100);

    return {
      index: diversityIndex,
      uniqueSources: uniqueSources.size,
      totalArticles: articles.length,
      totalFeeds: feeds.length,
      status: diversityIndex >= 80 ? 'excellent' : diversityIndex >= 60 ? 'good' : diversityIndex >= 40 ? 'needs_attention' : 'critical',
      trend: { direction: 'stable', percentage: 0, value: 0 }
    };
  }

  /**
   * Calculate LocalStorage Utilization
   */
  calculateLocalStorageUtilization() {
    try {
      if (typeof window === 'undefined') {
        return {
          utilization: 0,
          usedBytes: 0,
          availableBytes: 0,
          status: 'good',
          trend: { direction: 'stable', percentage: 0, value: 0 }
        };
      }

      let totalUsed = 0;
      Object.values(this.storageKeys).forEach(key => {
        const data = localStorage.getItem(key);
        if (data) {
          totalUsed += new Blob([data]).size;
        }
      });

      // Estimate available space (most browsers have 5-10MB limit)
      const estimatedAvailable = 5 * 1024 * 1024; // 5MB
      const utilization = Math.round((totalUsed / estimatedAvailable) * 100);

      return {
        utilization: utilization,
        usedBytes: totalUsed,
        availableBytes: estimatedAvailable,
        usedMB: Math.round(totalUsed / (1024 * 1024) * 100) / 100,
        status: utilization <= 80 ? 'excellent' : utilization <= 90 ? 'good' : 'critical',
        trend: { direction: 'stable', percentage: 0, value: 0 }
      };
    } catch (error) {
      console.error('Error calculating localStorage utilization:', error);
      return {
        utilization: 0,
        usedBytes: 0,
        availableBytes: 0,
        status: 'good',
        trend: { direction: 'stable', percentage: 0, value: 0 }
      };
    }
  }

  /**
   * Calculate all real KPIs
   */
  calculateAllKPIs() {
    try {
      const [
        feedHealth,
        articleFreshness,
        deduplicationEfficiency,
        keywordPrecision,
        articleEngagement,
        digestOpenRate,
        sourceDiversity,
        localStorageUtilization
      ] = [
        this.calculateFeedHealthScore(),
        this.calculateArticleFreshnessRate(),
        this.calculateDeduplicationEfficiency(),
        this.calculateKeywordPrecisionScore(),
        this.calculateArticleEngagementRate(),
        this.calculateDigestOpenRate(),
        this.calculateSourceDiversityIndex(),
        this.calculateLocalStorageUtilization()
      ];

      return {
        feedHealth,
        articleFreshness,
        deduplicationEfficiency,
        keywordPrecision,
        articleEngagement,
        digestOpenRate,
        sourceDiversity,
        localStorageUtilization,
        calculatedAt: new Date(),
        period: 'realtime'
      };
    } catch (error) {
      console.error('Error calculating real KPIs:', error);
      throw error;
    }
  }

  /**
   * Get basic stats for the dashboard
   */
  getBasicStats() {
    const articles = this.getAllArticles();
    const feeds = this.getAllFeeds();
    const emailSends = this.getEmailTrackingData();
    const curationData = this.getCurationData();

    return {
      totalArticles: articles.length,
      totalFeeds: feeds.length,
      activeFeeds: feeds.filter(feed => feed.isActive !== false).length,
      unreadArticles: articles.length - curationData.size,
      dailyInsights: emailSends.length,
      lastUpdated: new Date()
    };
  }
}

export default new RealKPIService();
