// A simple search tool that uses the google custom search API.
// You will need to create a custom search engine and get an API key.
// 1. Create a custom search engine: https://programmablesearchengine.google.com/controlpanel/all
//    - Set the search engine to search the entire web.
// 2. Get an API key: https://developers.google.com/custom-search/v1/overview#api_key
// 3. Set the following environment variables in your .env file:
//    - GOOGLE_CUSTOM_SEARCH_API_KEY
//    - GOOGLE_CUSTOM_SEARCH_ENGINE_ID

const API_KEY = process.env.GOOGLE_CUSTOM_SEARCH_API_KEY;
const ENGINE_ID = process.env.GOOGLE_CUSTOM_SEARCH_ENGINE_ID;

const API_URL = 'https://www.googleapis.com/customsearch/v1';

export interface SearchResult {
  title: string;
  link: string;
  snippet: string;
}

export async function search(query: string): Promise<SearchResult[]> {
  if (!API_KEY || !ENGINE_ID) {
    throw new Error(
      'Missing GOOGLE_CUSTOM_SEARCH_API_KEY or GOOGLE_CUSTOM_SEARCH_ENGINE_ID environment variables.'
    );
  }

  const url = `${API_URL}?key=${API_KEY}&cx=${ENGINE_ID}&q=${encodeURIComponent(
    query
  )}`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    if (!data.items) {
      return [];
    }
    return data.items.map((item: any) => ({
      title: item.title,
      link: item.link,
      snippet: item.snippet,
    }));
  } catch (error) {
    console.error('Search failed:', error);
    throw new Error('Failed to perform search.');
  }
}
