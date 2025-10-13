const {
  buildGoogleQuery,
  getGoogleSearchUrl,
  getGoogleNewsRssUrl,
  extractDomain
} = require('../utils/googleQueryBuilder');

describe('googleQueryBuilder', () => {
  describe('extractDomain', () => {
    test('should extract domain from a full URL', () => {
      expect(extractDomain('https://example.com/path')).toBe('example.com');
      expect(extractDomain('http://example.com')).toBe('example.com');
      expect(extractDomain('https://www.example.com')).toBe('example.com');
    });

    test('should return domain as is if no protocol is present', () => {
      expect(extractDomain('example.com')).toBe('example.com');
    });

    test('should handle subdomains', () => {
      expect(extractDomain('https://blog.example.com')).toBe('blog.example.com');
    });

    test('should return empty string for invalid URL', () => {
      expect(extractDomain('')).toBe('');
      expect(extractDomain('   ')).toBe('');
    });
  });

  describe('buildGoogleQuery', () => {
    test('should build a basic query with only keywords', () => {
      const result = buildGoogleQuery({ keywords: '"Nikola Tesla" AND experiment' });
      expect(result).toBe('"Nikola Tesla" AND experiment');
    });

    test('should handle OR operator', () => {
      const result = buildGoogleQuery({ keywords: '"Nikola Tesla" OR "Thomas Edison"' });
      expect(result).toBe('"Nikola Tesla" OR "Thomas Edison"');
    });

    test('should add an exact phrase', () => {
      const result = buildGoogleQuery({
        keywords: 'procurement',
        exactPhrase: 'supply chain management'
      });
      expect(result).toBe('procurement "supply chain management"');
    });

    test('should add a website restriction', () => {
      const result = buildGoogleQuery({
        keywords: 'sourcing',
        website: 'lesechos.fr'
      });
      expect(result).toBe('sourcing site:lesechos.fr');
    });

    test('should add excluded words', () => {
      const result = buildGoogleQuery({
        keywords: 'apple',
        excludeWords: 'fruit, pie'
      });
      expect(result).toBe('apple -fruit -pie');
    });

    test('should handle excluded phrases', () => {
      const result = buildGoogleQuery({
        keywords: 'technology',
        excludeWords: 'consumer electronics, mobile phones'
      });
      expect(result).toBe('technology -"consumer electronics" -"mobile phones"');
    });

    test('should add intitle filter', () => {
      const result = buildGoogleQuery({
        keywords: 'electric vehicles',
        intitle: 'innovation'
      });
      expect(result).toBe('electric vehicles intitle:"innovation"');
    });

    test('should combine intitle with other filters', () => {
      const result = buildGoogleQuery({
        keywords: 'Tesla',
        intitle: 'innovation',
        excludeWords: 'stock'
      });
      expect(result).toBe('Tesla intitle:"innovation" -stock');
    });

    test('should handle intitle with exact phrase', () => {
      const result = buildGoogleQuery({
        keywords: 'technology',
        exactPhrase: 'artificial intelligence',
        intitle: 'breakthrough'
      });
      expect(result).toBe('technology "artificial intelligence" intitle:"breakthrough"');
    });

    test('should combine all filters correctly', () => {
      const result = buildGoogleQuery({
        keywords: '("supply chain" OR procurement) AND (sustainability OR ESG)',
        exactPhrase: 'strategic sourcing',
        website: 'forbes.com',
        intitle: 'innovation',
        excludeWords: 'politics, sports'
      });
      const expected = '("supply chain" OR procurement) AND (sustainability OR ESG) "strategic sourcing" site:forbes.com intitle:"innovation" -politics -sports';
      expect(result).toBe(expected);
    });

    test('should return an empty string if no parameters are provided', () => {
      const result = buildGoogleQuery({});
      expect(result).toBe('');
    });

    test('should ignore empty or whitespace-only parameters', () => {
      const result = buildGoogleQuery({
        keywords: '  ',
        exactPhrase: ' ',
        website: '',
        excludeWords: ' , '
      });
      expect(result).toBe('');
    });
  });

  describe('getGoogleSearchUrl', () => {
    test('should generate a valid Google search URL', () => {
      const query = '"Nikola Tesla" AND experiment site:forbes.com';
      const result = getGoogleSearchUrl(query);
      expect(result).toBe('https://www.google.com/search?q=%22Nikola%20Tesla%22%20AND%20experiment%20site%3Aforbes.com');
    });
  });

  describe('getGoogleNewsRssUrl', () => {
    test('should generate a valid Google News RSS URL', () => {
      const query = '"Nikola Tesla" OR "Thomas Edison"';
      const result = getGoogleNewsRssUrl(query);
      expect(result).toBe('https://news.google.com/rss/search?q=%22Nikola%20Tesla%22%20OR%20%22Thomas%20Edison%22&hl=fr&gl=FR&ceid=FR:fr');
    });
  });
});

// Integration tests to verify generated URLs are valid
describe('URL Integration', () => {
  test('generated URLs should be valid', () => {
    const query = buildGoogleQuery({
      keywords: 'test',
      excludeWords: 'exclude'
    });
    const searchUrl = getGoogleSearchUrl(query);
    const rssUrl = getGoogleNewsRssUrl(query);
    
    expect(() => new URL(searchUrl)).not.toThrow();
    expect(() => new URL(rssUrl)).not.toThrow();
  });

  test('URLs should contain the expected parameters', () => {
    const query = buildGoogleQuery({
      keywords: 'aramco',
      website: 'example.com',
      excludeWords: 'pétrole'
    });
    const searchUrl = new URL(getGoogleSearchUrl(query));
    const rssUrl = new URL(getGoogleNewsRssUrl(query));
    
    expect(searchUrl.searchParams.get('q')).toContain('site:example.com');
    expect(rssUrl.searchParams.get('q')).toContain('site:example.com');
    expect(rssUrl.searchParams.get('hl')).toBe('fr');
    expect(rssUrl.searchParams.get('gl')).toBe('FR');
  });

  test('intitle parameter should be included in generated URLs', () => {
    const query = buildGoogleQuery({
      keywords: 'electric vehicles',
      intitle: 'innovation'
    });
    const searchUrl = new URL(getGoogleSearchUrl(query));
    const rssUrl = new URL(getGoogleNewsRssUrl(query));
    
    expect(searchUrl.searchParams.get('q')).toContain('intitle:"innovation"');
    expect(rssUrl.searchParams.get('q')).toContain('intitle:"innovation"');
  });
});