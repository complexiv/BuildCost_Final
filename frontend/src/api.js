
import { computeEstimate, validateInput } from './calc.js';
import { getSupabase, unwrap } from './supabase.js';

const FINISH_ORDER = { basic: 0, standard: 1, premium: 2 };

function fail(message, status) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

function check(result) {
  return unwrap(result);
}

function mapRegion(row) {
  return { id: Number(row.id), name: row.name, costFactor: Number(row.cost_factor) };
}

function mapPrice(row) {
  return {
    id: row.id,
    projectType: row.project_type ?? row.projectType ?? row.type ?? null,
    buildingType: row.building_type,
    finishLevel: row.finish_level,
    pricePerM2: Number(row.price_per_m2),
  };
}

function mapMaterial(row) {
  return {
    id: row.id,
    name: row.name,
    unit: row.unit,
    qtyPerM2: Number(row.qty_per_m2),
    unitPrice: Number(row.unit_price),
  };
}

function mapGuide(row) {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    category: row.category,
    content: row.content,
    imageUrl: row.image_url,
    createdAt: row.created_at,
    authorName: row.author_name,
  };
}

function firstValue(row, keys) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null) return row[key];
  }
  return null;
}

function optionalNumber(value) {
  if (value == null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function googleMapsUrl(lat, lon, directions = false) {
  const coordinates = encodeURIComponent(`${lat},${lon}`);
  return directions
    ? `https://www.google.com/maps/dir/?api=1&destination=${coordinates}`
    : `https://www.google.com/maps/search/?api=1&query=${coordinates}`;
}

function mapEstimate(row) {
  const totalMin = optionalNumber(firstValue(row, ['total_min', 'totalMin']));
  const totalMax = optionalNumber(firstValue(row, ['total_max', 'totalMax']));

  return {
    id: row.id,
    totalMin,
    totalMax,
    totalCost: optionalNumber(firstValue(row, [
      'estimated_cost',
      'estimatedCost',
      'cost',
      'total',
    ])),
    breakdown: Array.isArray(row.breakdown) ? row.breakdown : [],
    createdAt: firstValue(row, ['created_at', 'createdAt', 'updated_at']),
  };
}

function mapProject(row, estimates = [], includeEstimates = false, regionName) {
  const latestEstimate = estimates[0];
  const area = optionalNumber(firstValue(row, [
    'area',
    'total_area',
    'building_area',
  ]));
  const totalCost = optionalNumber(firstValue(row, [
    'estimated_cost',
    'estimatedCost',
    'cost',
  ]));

  return {
    id: row.id,
    name: firstValue(row, ['name', 'title']) || 'Dự án chưa đặt tên',
    projectType: firstValue(row, ['project_type', 'projectType', 'type']),
    buildingType: firstValue(row, ['building_type', 'buildingType']),
    finishLevel: firstValue(row, ['finish_level', 'finishLevel']),
    area,
    floors: firstValue(row, ['floors', 'floor_count']),
    notes: row.notes,
    createdAt: firstValue(row, ['created_at', 'createdAt', 'updated_at']),
    regionId: firstValue(row, ['region_id', 'regionId']),
    regionName,
    totalMin: latestEstimate?.totalMin
      ?? optionalNumber(firstValue(row, ['total_min', 'totalMin'])),
    totalMax: latestEstimate?.totalMax
      ?? optionalNumber(firstValue(row, ['total_max', 'totalMax'])),
    totalCost: latestEstimate?.totalCost ?? totalCost,
    ...(includeEstimates ? { estimates } : {}),
  };
}

async function invokeExternal(functionName, body = {}) {
  const { data, error } = await getSupabase().functions.invoke(functionName, { body });

  if (error) {
    let message = error.message || 'Không gọi được Supabase Edge Function';
    const response = error.context;

    if (response && typeof response.clone === 'function') {
      const payload = await response.clone().json().catch(() => null);

      if (typeof payload?.error === 'string' && payload.error.trim()) {
        message = payload.error;
      }
    }

    throw new Error(message);
  }

  if (data?.error) throw new Error(data.error);
  return data;
}

function normalizeRegion(value) {
  return String(value)
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/thanh pho |tp\. ?|tinh /g, '')
    .trim();
}

async function externalGet(path, params) {
  if (path === '/external/rates') {
    return invokeExternal('exchange-rate');
  }

  if (path === '/external/images') {
    const query = (params.get('query') || 'construction house').slice(0, 80);
    return invokeExternal('unsplash', { query });
  }

  if (path === '/external/geo') {
    const query = (params.get('q') || '').trim();

    if (query.length < 3) {
      fail('Nhập ít nhất 3 ký tự', 400);
    }

    const place = await invokeExternal('geocoding', { query });

    if (!place?.found) return { found: false };

    const regions = (await getRegions()).map(mapRegion);
    const addressText = `${place.displayName || ''} ${
      place.address?.formatted || ''
    } ${place.address?.city || ''} ${place.address?.state || ''}`;

    const address = normalizeRegion(addressText);

    const match = regions.find(
      (region) =>
        !/khac/.test(normalizeRegion(region.name)) &&
        address.includes(normalizeRegion(region.name))
    );

    const fallback = regions.find((region) =>
      /khac/.test(normalizeRegion(region.name))
    );

    return {
      found: true,
      displayName: place.displayName,
      lat: Number(place.lat),
      lon: Number(place.lon),
      regionId: (match || fallback)?.id ?? null,
    };
  }

  if (path === '/external/suppliers') {
    const address = (params.get('address') || '').trim().slice(0, 200);
    const radius = Number(params.get('radius') || 5000);

    if (address.length < 3) {
      fail('Nhập địa chỉ có ít nhất 3 ký tự', 400);
    }

    if (!Number.isInteger(radius) || radius < 500 || radius > 10000) {
      fail('Bán kính tìm kiếm không hợp lệ', 400);
    }

    const place = await invokeExternal('geocoding', { query: address });

    if (!place?.found) {
      return { found: false, location: null, suppliers: [] };
    }

    const result = await invokeExternal('places', {
      lat: Number(place.lat),
      lon: Number(place.lon),
      radius,
      location: place.displayName,
    });

    return {
      ...result,
      searchMapUrl: googleMapsUrl(Number(place.lat), Number(place.lon)),
      suppliers: result.suppliers.map((supplier) => ({
        ...supplier,
        mapUrl: googleMapsUrl(supplier.lat, supplier.lon, true),
      })),
    };
  }

  fail(`Không hỗ trợ API ${path}`, 404);
}

async function getRegions() {
  const client = getSupabase();

  return check(
    await client.from('regions').select('*').order('id')
  );
}

async function getPrices(type) {
  const client = getSupabase();
  let query = client.from('unit_prices').select('*');

  if (type) query = query.eq('project_type', type);

  const rows = check(
    await query.order('project_type').order('building_type')
  );

  return rows.map(mapPrice).sort(
    (a, b) =>
      a.projectType.localeCompare(b.projectType) ||
      a.buildingType.localeCompare(b.buildingType) ||
      FINISH_ORDER[a.finishLevel] - FINISH_ORDER[b.finishLevel]
  );
}

async function getMaterials() {
  const client = getSupabase();

  return check(
    await client.from('materials').select('*').order('id')
  ).map(mapMaterial);
}

async function getGuides(id, category) {
  const client = getSupabase();
  let query = client.from('cost_guides').select('*');

  if (id) query = query.eq('id', id);
  if (category) query = query.eq('category', category);

  query = query
    .order('created_at', { ascending: false })
    .order('id', { ascending: false });

  const rows = check(await query);

  if (id && !rows.length) fail('Không tìm thấy bài viết', 404);

  return id ? mapGuide(rows[0]) : rows.map(mapGuide);
}

async function getProjects(id, includeEstimates = false) {
  const client = getSupabase();
  let query = client.from('projects').select('*');
  if (id) query = query.eq('id', id);

  const rows = check(await query);

  if (id && !rows.length) {
    fail('Không tìm thấy dự án', 404);
  }

  const projectIds = rows.map((row) => row.id).filter(Boolean);
  const [regions, estimateRows] = await Promise.all([
    getRegions(),
    projectIds.length
      ? client
          .from('estimates')
          .select('*')
          .in('project_id', projectIds)
          .then(check)
      : Promise.resolve([]),
  ]);
  const regionNames = new Map(regions.map((region) => [String(region.id), region.name]));
  const estimatesByProject = new Map();

  for (const row of estimateRows) {
    const projectId = String(firstValue(row, ['project_id', 'projectId']));
    const estimates = estimatesByProject.get(projectId) || [];
    estimates.push(mapEstimate(row));
    estimatesByProject.set(projectId, estimates);
  }

  for (const estimates of estimatesByProject.values()) {
    estimates.sort((a, b) => {
      const dateDifference =
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      return Number.isNaN(dateDifference)
        ? Number(b.id || 0) - Number(a.id || 0)
        : dateDifference;
    });
  }

  const mapped = rows
    .map((row) => {
      const projectId = String(row.id);
      const projectEstimates = estimatesByProject.get(projectId) || [];
      const regionId = firstValue(row, ['region_id', 'regionId']);
      return mapProject(
        row,
        projectEstimates,
        includeEstimates,
        regionNames.get(String(regionId)) || row.regionName || row.region_name
      );
    })
    .sort((a, b) => {
      const dateDifference =
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      return Number.isNaN(dateDifference)
        ? 0
        : dateDifference;
    });

  return id ? mapped[0] : mapped;
}

async function estimateFor(input) {
  const errors = validateInput(input);

  if (errors.length) fail(errors.join('. '), 400);

  const [prices, regions] = await Promise.all([
    getPrices(input.type),
    getRegions(),
  ]);

  const price = prices.find(
    (row) =>
      row.buildingType === input.buildingType &&
      row.finishLevel === input.finishLevel
  );

  if (!price) {
    fail('Chưa có đơn giá cho lựa chọn này', 400);
  }

  const region = regions
    .map(mapRegion)
    .find((row) => row.id === Number(input.regionId));

  if (!region) {
    fail('Khu vực không tồn tại', 400);
  }

  return computeEstimate({
    type: input.type,
    pricePerM2: price.pricePerM2,
    regionFactor: region.costFactor,
    area: Number(input.area),
    floors: Number(input.floors ?? 1),
  });
}

async function estimateMaterials(input) {
  const area = Number(input.area);
  const floors = Number(input.floors ?? 1);
  const waste = Number(input.wastePercent ?? 5);

  if (!(area > 0 && area <= 100000)) {
    fail('Diện tích không hợp lệ', 400);
  }

  if (!Number.isInteger(floors) || floors < 1 || floors > 100) {
    fail('Số tầng không hợp lệ', 400);
  }

  if (!(waste >= 0 && waste <= 50)) {
    fail('Hao hụt phải từ 0 đến 50%', 400);
  }

  const totalArea = area * floors;

  const items = (await getMaterials()).map((material) => {
    const quantity = Math.ceil(
      material.qtyPerM2 * totalArea * (1 + waste / 100)
    );

    return {
      id: material.id,
      name: material.name,
      unit: material.unit,
      quantity,
      unitPrice: material.unitPrice,
      amount: quantity * material.unitPrice,
    };
  });

  return {
    totalArea,
    items,
    total: items.reduce((sum, item) => sum + item.amount, 0),
  };
}

async function saveProject(input) {
  const client = getSupabase();
  const errors = validateInput(input);

  if (!input.name?.trim()) {
    errors.push('Vui lòng đặt tên dự án');
  }

  if (errors.length) fail(errors.join('. '), 400);

  const estimate = await estimateFor(input);

  const id = check(
    await client.rpc('create_project_with_estimate', {
      p_region_id: Number(input.regionId),
      p_name: input.name.trim(),
      p_project_type: input.type,
      p_building_type: input.buildingType,
      p_finish_level: input.finishLevel,
      p_area: Number(input.area),
      p_floors:
        input.type === 'construction'
          ? Number(input.floors ?? 1)
          : 1,
      p_notes: input.notes || null,
      p_price_per_m2: estimate.pricePerM2,
      p_total_min: estimate.totalMin,
      p_total_max: estimate.totalMax,
      p_breakdown: estimate.breakdown,
    })
  );

  return { id, ...estimate };
}

function pricePayload(body) {
  if (!['construction', 'renovation'].includes(body.projectType)) {
    fail('projectType không hợp lệ', 400);
  }

  if (!body.buildingType?.trim()) {
    fail('Thiếu loại công trình', 400);
  }

  if (!FINISH_ORDER.hasOwnProperty(body.finishLevel)) {
    fail('finishLevel không hợp lệ', 400);
  }

  if (!(Number(body.pricePerM2) > 0)) {
    fail('Đơn giá phải lớn hơn 0', 400);
  }

  return {
    project_type: body.projectType,
    building_type: body.buildingType.trim(),
    finish_level: body.finishLevel,
    price_per_m2: Math.round(Number(body.pricePerM2)),
  };
}

function materialPayload(body) {
  if (!body.name?.trim()) {
    fail('Thiếu tên vật liệu', 400);
  }

  if (!body.unit?.trim()) {
    fail('Thiếu đơn vị', 400);
  }

  if (!(Number(body.qtyPerM2) > 0)) {
    fail('Định mức phải lớn hơn 0', 400);
  }

  if (!(Number(body.unitPrice) >= 0)) {
    fail('Đơn giá không hợp lệ', 400);
  }

  return {
    name: body.name.trim(),
    unit: body.unit.trim(),
    qty_per_m2: Number(body.qtyPerM2),
    unit_price: Math.round(Number(body.unitPrice)),
  };
}

function guidePayload(body) {
  if (!body.title?.trim()) {
    fail('Thiếu tiêu đề', 400);
  }

  if (!body.summary?.trim()) {
    fail('Thiếu tóm tắt', 400);
  }

  if (!body.category?.trim()) {
    fail('Thiếu chuyên mục', 400);
  }

  if (!body.content?.trim()) {
    fail('Thiếu nội dung', 400);
  }

  return {
    title: body.title.trim(),
    summary: body.summary.trim(),
    category: body.category.trim(),
    content: body.content,
    image_url: body.imageUrl || null,
  };
}

async function currentAuthor() {
  const client = getSupabase();
  const { data, error } = await client.auth.getUser();

  if (error) throw error;

  const profile = check(
    await client
      .from('profiles')
      .select('name')
      .eq('id', data.user.id)
      .single()
  );

  return { id: data.user.id, name: profile.name };
}

async function updateProject(id, body) {
  const client = getSupabase();

  const existing = check(
    await client
      .from('projects')
      .select('*')
      .eq('id', id)
      .maybeSingle()
  );

  if (!existing) {
    fail('Không tìm thấy dự án', 404);
  }

  const merged = {
    // Không dựa vào projects.project_type nếu schema không có cột này.
    type:
      existing.project_type ??
      existing.projectType ??
      existing.type ??
      null,
    buildingType: body.buildingType ?? existing.building_type,
    finishLevel: body.finishLevel ?? existing.finish_level,
    regionId: body.regionId ?? existing.region_id,
    area: body.area ?? existing.area,
    floors: body.floors ?? existing.floors,
  };

  const errors = merged.type ? validateInput(merged) : [];

  const name =
    body.name !== undefined
      ? String(body.name).trim()
      : existing.name;

  if (!name) {
    errors.push('Tên dự án không được để trống');
  }

  if (errors.length) fail(errors.join('. '), 400);

  const changed = [
    'buildingType',
    'finishLevel',
    'regionId',
    'area',
    'floors',
  ].some((key) => body[key] !== undefined);

  const estimate =
    changed && merged.type
      ? await estimateFor(merged)
      : null;

  const updates = {
    p_project_id: id,
    p_name: name,
    p_notes:
      body.notes !== undefined
        ? body.notes
        : existing.notes,
    p_building_type: merged.buildingType,
    p_finish_level: merged.finishLevel,
    p_region_id: Number(merged.regionId),
    p_area: Number(merged.area),
    p_floors:
      merged.type === 'construction'
        ? Number(merged.floors)
        : Number(merged.floors ?? 1),
    p_add_estimate: !!estimate,
    p_price_per_m2: estimate?.pricePerM2 ?? null,
    p_total_min: estimate?.totalMin ?? null,
    p_total_max: estimate?.totalMax ?? null,
    p_breakdown: estimate?.breakdown ?? null,
  };

  check(
    await client.rpc('update_project_with_estimate', updates)
  );

  return { ok: true, recalculated: !!estimate };
}

async function apiGet(path) {
  const url = new URL(path, window.location.origin);
  const route = url.pathname;

  if (route.startsWith('/external/')) {
    return externalGet(route, url.searchParams);
  }

  if (route === '/regions') {
    return (await getRegions()).map(mapRegion);
  }

  if (route === '/unit-prices') {
    return getPrices(url.searchParams.get('type'));
  }

  if (route === '/materials') {
    return getMaterials();
  }

  if (route === '/guides') {
    return getGuides(null, url.searchParams.get('category'));
  }

  if (route.startsWith('/guides/')) {
    return getGuides(
      decodeURIComponent(route.slice('/guides/'.length))
    );
  }

  if (route === '/projects') {
    return getProjects();
  }

  if (route.startsWith('/projects/')) {
    return getProjects(
      decodeURIComponent(route.slice('/projects/'.length)),
      true
    );
  }

  fail(`Không hỗ trợ API ${route}`, 404);
}

async function apiPost(path, body) {
  const client = getSupabase();

  if (path === '/estimates/preview') {
    return estimateFor(body);
  }

  if (path === '/materials/estimate') {
    return estimateMaterials(body);
  }

  if (path === '/projects') {
    return saveProject(body);
  }

  if (path === '/unit-prices') {
    const row = check(
      await client
        .from('unit_prices')
        .insert(pricePayload(body))
        .select('id')
        .single()
    );

    return { id: row.id };
  }

  if (path === '/materials') {
    const row = check(
      await client
        .from('materials')
        .insert(materialPayload(body))
        .select('id')
        .single()
    );

    return { id: row.id };
  }

  if (path === '/guides') {
    const author = await currentAuthor();

    const row = check(
      await client
        .from('cost_guides')
        .insert({
          ...guidePayload(body),
          author_id: author.id,
          author_name: author.name,
        })
        .select('id')
        .single()
    );

    return { id: row.id };
  }

  fail(`Không hỗ trợ API ${path}`, 404);
}

async function apiPut(path, body) {
  const client = getSupabase();

  if (path === '/auth/me') {
    const { data, error } = await client.auth.getUser();

    if (error) throw error;

    const profilePatch = {};

    if (body.name !== undefined) {
      profilePatch.name = body.name.trim();
    }

    if (
      body.currency !== undefined &&
      /^[A-Z]{3}$/.test(body.currency)
    ) {
      profilePatch.currency = body.currency;
    }

    if (Object.keys(profilePatch).length) {
      check(
        await client
          .from('profiles')
          .update(profilePatch)
          .eq('id', data.user.id)
      );
    }

    if (body.password) {
      const { error: passwordError } =
        await client.auth.updateUser({
          password: body.password,
        });

      if (passwordError) throw passwordError;
    }

    const profile = check(
      await client
        .from('profiles')
        .select('id,name,currency,role')
        .eq('id', data.user.id)
        .single()
    );

    return { ...profile, email: data.user.email };
  }

  const projectMatch = path.match(/^\/projects\/([^/]+)$/);

  if (projectMatch) {
    return updateProject(
      decodeURIComponent(projectMatch[1]),
      body
    );
  }

  const priceMatch = path.match(/^\/unit-prices\/([^/]+)$/);

  if (priceMatch) {
    const result = await client
      .from('unit_prices')
      .update(pricePayload(body))
      .eq('id', priceMatch[1])
      .select('id')
      .maybeSingle();

    const row = check(result);

    if (!row) {
      fail('Không tìm thấy đơn giá', 404);
    }

    return { ok: true };
  }

  const materialMatch = path.match(/^\/materials\/([^/]+)$/);

  if (materialMatch) {
    const result = await client
      .from('materials')
      .update(materialPayload(body))
      .eq('id', materialMatch[1])
      .select('id')
      .maybeSingle();

    const row = check(result);

    if (!row) {
      fail('Không tìm thấy vật liệu', 404);
    }

    return { ok: true };
  }

  const guideMatch = path.match(/^\/guides\/([^/]+)$/);

  if (guideMatch) {
    const result = await client
      .from('cost_guides')
      .update(guidePayload(body))
      .eq('id', guideMatch[1])
      .select('id')
      .maybeSingle();

    const row = check(result);

    if (!row) {
      fail('Không tìm thấy bài viết', 404);
    }

    return { ok: true };
  }

  fail(`Không hỗ trợ API ${path}`, 404);
}

async function apiDelete(path) {
  const client = getSupabase();
  const match = path.match(
    /^\/(projects|unit-prices|materials|guides)\/([^/]+)$/
  );

  if (!match) {
    fail(`Không hỗ trợ API ${path}`, 404);
  }

  const table =
    match[1] === 'projects'
      ? 'projects'
      : match[1] === 'unit-prices'
        ? 'unit_prices'
        : match[1] === 'materials'
          ? 'materials'
          : 'cost_guides';

  const row = check(
    await client
      .from(table)
      .delete()
      .eq('id', decodeURIComponent(match[2]))
      .select('id')
      .maybeSingle()
  );

  if (!row) {
    fail(
      `Không tìm thấy ${
        match[1] === 'unit-prices'
          ? 'đơn giá'
          : match[1] === 'cost_guides'
            ? 'bài viết'
            : 'mục'
      }`,
      404
    );
  }

  return { ok: true };
}

export const api = {
  get: apiGet,
  post: apiPost,
  put: apiPut,
  del: apiDelete,
};
