const ALLOWED = [/^\/photos\/random$/, /^\/search\/photos$/, /^\/photos\/[\w-]+\/download$/];

const LOREM_PATHS = { '/lorem': '/api/v1/lorem', '/lorem/health': '/health' };

const SEARCH_TTL = 3600;

const isLimited = async (limiter, request) => {
  const { success } = await limiter.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' });
  return !success;
};

const tooManyRequests = () => new Response('Too many requests', { status: 429, headers: { 'Retry-After': '60' } });

// The key gives this app a higher rate limit, so it must never reach the browser
const fetchLorem = (path, search, env) =>
  fetch(`${env.LOREM_API_URL}${path}${search}`, {
    headers: env.LOREM_API_KEY ? { Authorization: `Bearer ${env.LOREM_API_KEY}` } : {},
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api/, '');

    if (request.method === 'GET' && Object.hasOwn(LOREM_PATHS, path)) {
      if (await isLimited(env.LOREM_LIMITER, request)) return tooManyRequests();
      return fetchLorem(LOREM_PATHS[path], url.search, env);
    }

    if (request.method !== 'GET' || !ALLOWED.some((re) => re.test(path))) {
      return new Response('Not found', { status: 404 });
    }

    if (await isLimited(env.API_LIMITER, request)) return tooManyRequests();

    // Random photos must stay uncached or Shuffle would repeat itself
    const cacheable = path === '/search/photos';

    const upstream = await fetch(`https://api.unsplash.com${path}${url.search}`, {
      headers: { Authorization: `Client-ID ${env.UNSPLASH_ACCESS_KEY}`, 'Accept-Version': 'v1' },
      ...(cacheable && { cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': SEARCH_TTL, '300-599': -1 } } }),
    });
    if (!cacheable || !upstream.ok) return upstream;

    const response = new Response(upstream.body, upstream);
    response.headers.set('Cache-Control', `private, max-age=${SEARCH_TTL}`);
    return response;
  },
};
