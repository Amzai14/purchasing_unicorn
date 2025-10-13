// Debug pour tester la récupération d'articles Concentrix (utilise fetch natif)

// Simuler une requête Google News pour 'concentrix'
async function testGoogleNewsConcentrix() {
  const query = 'concentrix';
  const language = 'fr';
  const country = 'FR';
  const googleNewsUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=${language}&gl=${country}&ceid=${country}:${language}`;
  
  console.log('URL Google News:', googleNewsUrl);
  
  try {
    const response = await fetch(googleNewsUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*',
        'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
        'Cache-Control': 'no-cache',
      },
      signal: AbortSignal.timeout(30000)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.text();
    
    console.log('Status:', response.status);
    console.log('Content-Type:', response.headers.get('content-type'));
    console.log('Taille de la réponse:', data.length, 'caractères');
    
    // Vérifier si c'est du XML valide
    if (data.includes('<rss') || data.includes('<feed')) {
      console.log('✅ Réponse RSS/XML valide détectée');
      
      // Compter les articles
      const itemMatches = data.match(/<item[^>]*>/g);
      const entryMatches = data.match(/<entry[^>]*>/g);
      const articleCount = (itemMatches ? itemMatches.length : 0) + (entryMatches ? entryMatches.length : 0);
      
      console.log('Nombre d\'articles trouvés:', articleCount);
      
      if (articleCount > 0) {
        console.log('✅ Articles disponibles pour concentrix');
      } else {
        console.log('⚠️ Aucun article trouvé dans le flux RSS');
      }
    } else {
      console.log('❌ Réponse non-RSS détectée');
      console.log('Début de la réponse:', data.substring(0, 500));
    }
    
  } catch (error) {
    console.error('❌ Erreur lors de la requête:', error.message);
    if (error.name === 'AbortError') {
      console.error('❌ Timeout - La requête a pris trop de temps');
    }
  }
}

// Tester aussi avec une requête plus générale
async function testGoogleNewsGeneral() {
  const query = 'actualités';
  const language = 'fr';
  const country = 'FR';
  const googleNewsUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=${language}&gl=${country}&ceid=${country}:${language}`;
  
  console.log('\n--- Test avec requête générale ---');
  console.log('URL Google News:', googleNewsUrl);
  
  try {
    const response = await fetch(googleNewsUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*',
        'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
        'Cache-Control': 'no-cache',
      },
      signal: AbortSignal.timeout(30000),
      redirect: 'follow'
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    console.log('Status:', response.status);
    const xmlData = await response.text();
    const itemMatches = xmlData.match(/<item[^>]*>/g);
    const entryMatches = xmlData.match(/<entry[^>]*>/g);
    const articleCount = (itemMatches ? itemMatches.length : 0) + (entryMatches ? entryMatches.length : 0);
    console.log('Nombre d\'articles trouvés:', articleCount);
    
  } catch (error) {
    console.error('❌ Erreur lors de la requête générale:', error.message);
  }
}

async function runTests() {
  console.log('=== Test de débogage Google News pour Concentrix ===\n');
  
  await testGoogleNewsConcentrix();
  await testGoogleNewsGeneral();
  
  console.log('\n=== Fin des tests ===');
}

runTests().catch(console.error);