import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api.js';
import { useAuth } from './auth.jsx';
import { fmtVnd } from './format.js';

const Ctx = createContext({ fmt: fmtVnd, range: (a, b) => `${fmtVnd(a)} – ${fmtVnd(b)}`, currency: 'VND' });

// Quy đổi từ VNĐ sang tiền tệ người dùng chọn bằng tỷ giá từ ExchangeRate API.
export function MoneyProvider({ children }) {
  const { user } = useAuth();
  const [rates, setRates] = useState(null);
  useEffect(() => { api.get('/external/rates').then(setRates).catch(() => {}); }, []);
  const currency = user?.currency || 'VND';

  const fmt = useCallback((vnd) => {
    if (vnd == null) return '—';
    const rate = rates?.rates?.[currency];
    if (currency === 'VND' || !rate) return fmtVnd(vnd);
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(vnd * rate);
  }, [currency, rates]);

  const range = useCallback((a, b) => `${fmt(a)} – ${fmt(b)}`, [fmt]);
  return <Ctx.Provider value={{ fmt, range, currency, ratesReady: !!rates }}>{children}</Ctx.Provider>;
}

export const useMoney = () => useContext(Ctx);
