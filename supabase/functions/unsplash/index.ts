import { errorResponse, handleOptions, json, readBody, upstreamJson } from '../_shared/http.ts';

Deno.serve(async (req) => {
  const methodResponse = handleOptions(req);
  if (methodResponse) return methodResponse;

  try {
    const body = await readBody(req);
    const query = String(body?.query || 'construction house').trim().slice(0, 80);
    if (!query) return json({ error: 'Thiếu từ khóa tìm ảnh' }, 400);

    const key = Deno.env.get('UNSPLASH_ACCESS_KEY');
    if (!key) return json({ error: 'Supabase Secret UNSPLASH_ACCESS_KEY chưa được cấu hình' }, 500);

    const url = new URL('https://api.unsplash.com/search/photos');
    url.search = new URLSearchParams({ per_page: '6', orientation: 'landscape', query }).toString();
    const data = await upstreamJson(url, {
      headers: { Authorization: `Client-ID ${key}` },
    });

    return json({
      results: (data.results || []).map((photo: any) => ({
        id: photo.id,
        url: photo.urls?.small,
        alt: photo.alt_description,
        author: photo.user?.name,
        link: photo.links?.html,
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
});
