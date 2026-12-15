import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useMoney } from '../money.jsx';
import { Alert, Field, PageHeader } from '../components/ui.jsx';

const CURRENCIES = ['VND', 'USD', 'EUR', 'JPY', 'GBP', 'AUD', 'SGD'];

export default function Account() {
  const { user, setUser } = useAuth();
  const { ratesReady } = useMoney();
  const [f, setF] = useState({ name: user.name, currency: user.currency, password: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setMsg(''); setError('');
    try {
      const body = { name: f.name, currency: f.currency };
      if (f.password) body.password = f.password;
      setUser(await api.put('/auth/me', body));
      setF({ ...f, password: '' });
      setMsg('Đã lưu thay đổi');
    } catch (ex) { setError(ex.message); }
  };

  return (
    <>
      <PageHeader title="Account" sub="Quản lý tài khoản và tùy chọn" />
      <form className="card stack narrow" onSubmit={submit}>
        <h2>Thông tin cá nhân</h2>
        <Alert>{error}</Alert>
        <Alert kind="success">{msg}</Alert>
        <Field label="Họ và tên"><input value={f.name} onChange={set('name')} required /></Field>
        <Field label="Email"><input value={user.email} disabled /></Field>
        <Field label="Đơn vị tiền tệ hiển thị">
          <select value={f.currency} onChange={set('currency')}>
            {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        {f.currency !== 'VND' && !ratesReady && <p className="small muted">Chưa tải được tỷ giá, số tiền sẽ hiển thị bằng VNĐ.</p>}
        <Field label="Mật khẩu mới (để trống nếu không đổi)"><input type="password" minLength={6} value={f.password} onChange={set('password')} /></Field>
        <button className="btn btn-primary">Lưu thay đổi</button>
      </form>
    </>
  );
}
