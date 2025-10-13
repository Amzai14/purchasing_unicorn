import { getArticlesForFeed } from '../../app/services/feedService';
import * as curationService from '../../app/services/curationService';

// Mock curationService
jest.mock('../../app/services/curationService');

// Mock fetch
global.fetch = jest.fn();

const mockArticles = [
  { id: '1', title: 'Article 1', content: 'Content 1', link: 'link1', guid: 'guid1', feedId: 'feed1' },
  { id: '2', title: 'Article 2', content: 'Content 2', link: 'link2', guid: 'guid2', feedId: 'feed1' },
  { id: '3', title: 'Article 3', content: 'Content 3', link: 'link3', guid: 'guid3', feedId: 'feed2' },
  { id: '4', title: 'Article 4', content: 'Content 4', link: 'link4', guid: 'guid4', feedId: 'feed1' },
];

const mockFeeds = [
  { id: 'feed1', name: 'Feed 1', url: 'url1', type: 'rss', categoryId: 'cat1', keywords: [], exclusion_keywords: [] },
  { id: 'feed2', name: 'Feed 2', url: 'url2', type: 'rss', categoryId: 'cat2', keywords: [], exclusion_keywords: [] },
];

const mockCategories = [
  { id: 'cat1', name: 'Category 1', keywords: [], exclusion_keywords: [], sources: ['feed1'] },
  { id: 'cat2', name: 'Category 2', keywords: [], exclusion_keywords: [], sources: ['feed2'] },
];


describe('feedService - getArticlesForFeed with curation', () => {
  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();
    global.fetch.mockResolvedValue({
      ok: true,
      text: jest.fn().mockResolvedValue(`
        <rss version="2.0">
          <channel>
            <title>Mock Feed</title>
            <item><title>Article 1</title><link>link1</link><guid>guid1</guid><description>Content 1</description></item>
            <item><title>Article 2</title><link>link2</link><guid>guid2</guid><description>Content 2</description></item>
            <item><title>Article 4</title><link>link4</link><guid>guid4</guid><description>Content 4</description></item>
          </channel>
        </rss>
      `),
    });
  });

  test('should return all articles if no IDs are hidden', async () => {
    curationService.loadCurationIds.mockReturnValue(new Set());

    const result = await getArticlesForFeed('feed1', mockFeeds, mockArticles, mockCategories, false, false);
    // Expecting 3 articles from feed1 based on mock RSS and mockArticles structure
    // The mockArticles are used as a cache, getArticlesForFeed will try to fetch if cache is empty or stale
    // For this test, we assume the fetch mock provides the articles for feed1
    const expectedArticleIds = mockArticles.filter(a => a.feedId === 'feed1').map(a => a.id);
    expect(result.length).toBe(expectedArticleIds.length);
    result.forEach(article => {
      expect(expectedArticleIds.includes(article.id)).toBe(true);
    });
  });

  test('should filter out hidden articles based on ID', async () => {
    const hiddenIds = new Set(['2']); // Hide article with id '2'
    curationService.loadCurationIds.mockReturnValue(hiddenIds);

    const result = await getArticlesForFeed('feed1', mockFeeds, mockArticles, mockCategories, false, false);
    expect(result.length).toBe(mockArticles.filter(a => a.feedId === 'feed1').length - 1);
    expect(result.find(article => article.id === '2')).toBeUndefined();
    expect(result.find(article => article.id === '1')).toBeDefined();
    expect(result.find(article => article.id === '4')).toBeDefined();
  });

  test('should filter out hidden articles based on GUID if ID is not present', async () => {
    const articlesWithGuid = [
      { guid: 'guidA', title: 'Article A', feedId: 'feed1' },
      { guid: 'guidB', title: 'Article B', feedId: 'feed1' }, // This one will be hidden
      { guid: 'guidC', title: 'Article C', feedId: 'feed1' },
    ];
    global.fetch.mockResolvedValueOnce({
        ok: true,
        text: jest.fn().mockResolvedValue(`
          <rss version="2.0">
            <channel>
              <title>Mock Feed Guid</title>
              <item><title>Article A</title><link>linkA</link><guid>guidA</guid></item>
              <item><title>Article B</title><link>linkB</link><guid>guidB</guid></item>
              <item><title>Article C</title><link>linkC</link><guid>guidC</guid></item>
            </channel>
          </rss>
        `),
      });

    const hiddenIds = new Set(['guidB']);
    curationService.loadCurationIds.mockReturnValue(hiddenIds);

    // Pass empty array for cachedArticles to force fetch and processing of articlesWithGuid structure
    const result = await getArticlesForFeed('feed1', mockFeeds, [], mockCategories, false, false);
    expect(result.length).toBe(2);
    expect(result.find(article => article.guid === 'guidB')).toBeUndefined();
    expect(result.find(article => article.guid === 'guidA')).toBeDefined();
    expect(result.find(article => article.guid === 'guidC')).toBeDefined();
  });

   test('should filter out hidden articles based on link if ID and GUID are not present', async () => {
    const articlesWithLinkOnly = [
      { link: 'linkX', title: 'Article X', feedId: 'feed1' },
      { link: 'linkY', title: 'Article Y', feedId: 'feed1' }, // This one will be hidden
      { link: 'linkZ', title: 'Article Z', feedId: 'feed1' },
    ];
     global.fetch.mockResolvedValueOnce({
        ok: true,
        text: jest.fn().mockResolvedValue(`
          <rss version="2.0">
            <channel>
              <title>Mock Feed Link</title>
              <item><title>Article X</title><link>linkX</link></item>
              <item><title>Article Y</title><link>linkY</link></item>
              <item><title>Article Z</title><link>linkZ</link></item>
            </channel>
          </rss>
        `),
      });

    const hiddenIds = new Set(['linkY']);
    curationService.loadCurationIds.mockReturnValue(hiddenIds);

    const result = await getArticlesForFeed('feed1', mockFeeds, [], mockCategories, false, false);
    expect(result.length).toBe(2);
    expect(result.find(article => article.link === 'linkY')).toBeUndefined();
    expect(result.find(article => article.link === 'linkX')).toBeDefined();
    expect(result.find(article => article.link === 'linkZ')).toBeDefined();
  });

  test('should return empty array if all articles for a feed are hidden', async () => {
    const hiddenIds = new Set(['1', '2', '4']); // Hide all articles from feed1
    curationService.loadCurationIds.mockReturnValue(hiddenIds);

    const result = await getArticlesForFeed('feed1', mockFeeds, mockArticles, mockCategories, false, false);
    expect(result.length).toBe(0);
  });

  test('should not affect other feeds if one feed\'s articles are hidden', async () => {
    const hiddenIds = new Set(['1', '2', '4']); // Hide all articles from feed1
    curationService.loadCurationIds.mockReturnValue(hiddenIds);
    
    // Mock fetch for feed2
    global.fetch.mockResolvedValueOnce({
      ok: true,
      text: jest.fn().mockResolvedValue(`
        <rss version="2.0">
          <channel>
            <title>Mock Feed 2</title>
            <item><title>Article 3</title><link>link3</link><guid>guid3</guid><description>Content 3</description></item>
          </channel>
        </rss>
      `),
    });

    const resultFeed2 = await getArticlesForFeed('feed2', mockFeeds, mockArticles, mockCategories, false, false);
    // Article 3 from feed2 should still be present
    expect(resultFeed2.length).toBe(1);
    expect(resultFeed2[0].id).toBe('3'); 
  });
});