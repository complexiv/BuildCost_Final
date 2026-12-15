import { errorResponse, handleOptions, json, upstreamJson } from '../_shared/http.ts';

Deno.serve(async (req) => {
  const methodResponse = handleOptions(req);
  if (methodResponse) return methodResponse;

  try {
    const key = Deno.env.get('EXCHANGERATE_API_KEY');
    if (!key) return json({ error: 'Supabase Secret EXCHANGERATE_API_KEY chưa được cấu hình' }, 500);

    const url = `https://v6.exchangerate-api.com/v6/${encodeURIComponent(key)}/latest/VND`;
    const data = await upstreamJson(url);
    if (data.result !== 'success' || !data.conversion_rates) {
      throw new Error(data['error-type'] || 'Không lấy được tỷ giá');
    }

    return json({
      base: 'VND',
      updatedAt: data.time_last_update_utc,
      rates: data.conversion_rates,
    });
  } catch (error) {
    return errorResponse(error);
  }
});
