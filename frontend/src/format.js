export const FINISH = { basic: 'Cơ bản', standard: 'Trung bình', premium: 'Cao cấp' };
export const TYPE_LABEL = { construction: 'Xây mới', renovation: 'Cải tạo' };

export function fmtVnd(v) {
  if (v == null) return '—';
  const n = Number(v);
  if (n >= 1e9) return `${(n / 1e9).toFixed(2).replace(/\.?0+$/, '')} tỷ`;
  if (n >= 1e6) return `${Math.round(n / 1e6).toLocaleString('vi-VN')} triệu`;
  return `${n.toLocaleString('vi-VN')} đ`;
}

export const fmtDate = (s) => new Date(s).toLocaleDateString('vi-VN');
export const fmtNum = (n) => Number(n).toLocaleString('vi-VN');
