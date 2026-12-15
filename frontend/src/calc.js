const RATIOS = {
  construction: [
    ['Foundation', 0.15],
    ['Structure', 0.35],
    ['Roofing', 0.1],
    ['Finishing', 0.3],
    ['Other', 0.1],
  ],
  renovation: [
    ['Demolition', 0.1],
    ['Plumbing & electrical', 0.25],
    ['Materials', 0.4],
    ['Labor', 0.2],
    ['Other', 0.05],
  ],
};

export const FINISH_LEVELS = ['basic', 'standard', 'premium'];

export function computeEstimate({ type, pricePerM2, regionFactor, area, floors }) {
  const floorCount = type === 'construction' ? floors : 1;
  const base = pricePerM2 * regionFactor * area * floorCount;
  return {
    pricePerM2,
    totalMin: Math.round(base * 0.9),
    totalMax: Math.round(base * 1.2),
    totalMid: Math.round(base),
    breakdown: RATIOS[type].map(([category, ratio]) => ({ category, amount: Math.round(base * ratio) })),
  };
}

export function validateInput(input) {
  const errors = [];
  if (!['construction', 'renovation'].includes(input.type)) errors.push('type không hợp lệ');
  if (!input.buildingType) errors.push('Thiếu loại công trình');
  if (!FINISH_LEVELS.includes(input.finishLevel)) errors.push('Mức hoàn thiện không hợp lệ');
  if (!Number.isInteger(Number(input.regionId))) errors.push('Thiếu khu vực');
  const area = Number(input.area);
  if (!(area > 0 && area <= 100000)) errors.push('Diện tích phải từ 0 đến 100000 m²');
  const floors = Number(input.floors ?? 1);
  if (!Number.isInteger(floors) || floors < 1 || floors > 100) errors.push('Số tầng phải từ 1 đến 100');
  return errors;
}
