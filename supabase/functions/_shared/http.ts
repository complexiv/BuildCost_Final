export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export function handleOptions(req: Request) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  return null;
}

export async function readBody(req: Request) {
  try {
    return await req.json();
  } catch {
    throw new Error('Request body không hợp lệ');
  }
}

export async function upstreamJson(url: URL | string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(15000),
    headers: { Accept: 'application/json', ...(init?.headers || {}) },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.['error-type'] || data?.message || data?.error || `API bên thứ ba trả về lỗi ${response.status}`;
    throw new Error(String(message));
  }
  return data;
}

export function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : 'Đã xảy ra lỗi khi gọi API';
  return json({ error: message }, 502);
}
