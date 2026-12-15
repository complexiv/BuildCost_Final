import { errorResponse, handleOptions, json, readBody, upstreamJson } from '../_shared/http.ts';

const toRadians = (degrees: number) => degrees * Math.PI / 180;

Deno.serve(async (req) => {
  const methodResponse = handleOptions(req);
  if (methodResponse) return methodResponse;

  try {
    const body = await readBody(req);
    const lat = Number(body?.lat);
    const lon = Number(body?.lon);
    const radius = Number(body?.radius ?? 5000);
    const location = String(body?.location || '').trim().slice(0, 200);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return json({ error: 'Tọa độ tìm kiếm không hợp lệ' }, 400);
    }
    if (!Number.isInteger(radius) || radius < 500 || radius > 10000) {
      return json({ error: 'Bán kính tìm kiếm không hợp lệ' }, 400);
    }

    const key = Deno.env.get('GEOAPIFY_API_KEY');
    if (!key) return json({ error: 'Supabase Secret GEOAPIFY_API_KEY chưa được cấu hình' }, 500);

    const url = new URL('https://api.geoapify.com/v2/places');
    url.search = new URLSearchParams({
      categories: 'commercial.houseware_and_hardware,commercial.trade',
      filter: `circle:${lon},${lat},${radius}`,
      bias: `proximity:${lon},${lat}`,
      limit: '50',
      lang: 'vi',
      apiKey: key,
    }).toString();
    const data = await upstreamJson(url);
    const features = data.features || [];
    const suppliers = features.map((feature: any) => {
      const properties = feature.properties || {};
      const coordinates = feature.geometry?.coordinates || [properties.lon, properties.lat];
      const itemLon = Number(coordinates[0]);
      const itemLat = Number(coordinates[1]);
      if (!Number.isFinite(itemLat) || !Number.isFinite(itemLon)) return null;

      const dLat = toRadians(itemLat - lat);
      const dLon = toRadians(itemLon - lon);
      const a = Math.sin(dLat / 2) ** 2
        + Math.cos(toRadians(lat)) * Math.cos(toRadians(itemLat)) * Math.sin(dLon / 2) ** 2;
      const distanceKm = Number.isFinite(Number(properties.distance))
        ? Number(properties.distance) / 1000
        : 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const categories: string[] = properties.categories || [];
      const category = categories.some((value) => value.includes('building_materials'))
        ? 'Vật liệu xây dựng'
        : categories.some((value) => value.includes('hardware_and_tools'))
          ? 'Cửa hàng kim khí' : 'Cửa hàng vật liệu';
      return {
        id: properties.place_id || `${itemLat}-${itemLon}`,
        name: properties.name || 'Cửa hàng vật liệu xây dựng',
        category,
        address: [properties.address_line1, properties.address_line2, properties.city]
          .filter(Boolean).join(', '),
        lat: itemLat,
        lon: itemLon,
        distanceKm: Number(distanceKm.toFixed(2)),
        mapUrl: `https://www.openstreetmap.org/?mlat=${itemLat}&mlon=${itemLon}#map=17/${itemLat}/${itemLon}`,
      };
    }).filter(Boolean).sort((a: any, b: any) => a.distanceKm - b.distanceKm);

    return json({
      found: true,
      location: location || `${lat}, ${lon}`,
      lat,
      lon,
      searchMapUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=14/${lat}/${lon}`,
      suppliers,
    });
  } catch (error) {
    return errorResponse(error);
  }
});
