import { errorResponse, handleOptions, json, readBody, upstreamJson } from '../_shared/http.ts';

Deno.serve(async (req) => {
  const methodResponse = handleOptions(req);
  if (methodResponse) return methodResponse;

  try {
    const body = await readBody(req);
    const query = String(body?.query || '').trim().slice(0, 200);
    if (query.length < 3) return json({ error: 'Nhập ít nhất 3 ký tự' }, 400);

    const key = Deno.env.get('GEOAPIFY_API_KEY');
    if (!key) return json({ error: 'Supabase Secret GEOAPIFY_API_KEY chưa được cấu hình' }, 500);

    const url = new URL('https://api.geoapify.com/v1/geocode/search');
    url.search = new URLSearchParams({
      text: query,
      format: 'json',
      limit: '1',
      filter: 'countrycode:vn',
      lang: 'vi',
      apiKey: key,
    }).toString();
    const data = await upstreamJson(url);
    const place = data.results?.[0];
    if (!place) return json({ found: false });

    return json({
      found: true,
      displayName: place.formatted || query,
      lat: Number(place.lat),
      lon: Number(place.lon),
      address: place,
    });
  } catch (error) {
    return errorResponse(error);
  }
});
