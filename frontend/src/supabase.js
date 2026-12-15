import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && anonKey ? createClient(url, anonKey) : null;

export function getSupabase() {
  if (!supabase) {
    throw new Error('Thiếu cấu hình Supabase. Hãy thiết lập VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

export function unwrap({ data, error }) {
  if (error) {
    const message = error.code === '23505'
      ? 'Dữ liệu đã tồn tại'
      : error.code === '42501'
        ? 'Bạn không có quyền thực hiện thao tác này'
        : error.message;
    throw new Error(message);
  }
  return data;
}
