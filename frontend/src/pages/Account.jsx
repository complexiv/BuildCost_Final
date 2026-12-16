import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useMoney } from '../money.jsx';
import { Alert } from '../components/ui.jsx';

const CURRENCIES = ['VND', 'USD', 'EUR', 'JPY', 'GBP', 'AUD', 'SGD'];

export default function Account() {
  const { user, setUser } = useAuth();
  const { ratesReady } = useMoney();
  const [form, setForm] = useState({ name: user.name, currency: user.currency, password: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    try {
      const body = { name: form.name, currency: form.currency };
      if (form.password) body.password = form.password;
      const updatedUser = await api.put('/auth/me', body);
      setUser(updatedUser);
      setForm((current) => ({ ...current, password: '' }));
      setMessage('Thông tin tài khoản đã được cập nhật.');
    } catch (e) {
      setError(e.message);
    }
  };

  const initials = user.name.trim().split(/\s+/).slice(-2).map((part) => part[0]).join('').toLocaleUpperCase('vi');

  return (
    <div className="account-page">
      <header className="account-heading">
        <div>
          <span className="history-kicker">CÀI ĐẶT CÁ NHÂN</span>
          <h1>Tài khoản</h1>
          <p>Quản lý thông tin và tùy chỉnh trải nghiệm BuildCost của bạn.</p>
        </div>
        <Link className="btn btn-secondary" to="/history">Xem dự án đã lưu</Link>
      </header>

      <section className="account-identity">
        <span className="account-avatar" aria-hidden="true">{initials || 'BC'}</span>
        <div className="account-identity-copy">
          <strong>{user.name}</strong>
          <span>{user.email}</span>
        </div>
        <span className="account-status"><i /> Tài khoản đang hoạt động</span>
      </section>

      <Alert>{error}</Alert>
      <Alert kind="success">{message}</Alert>

      <form className="account-form" onSubmit={submit}>
        <section className="card account-section">
          <div className="account-section-heading">
            <span className="account-section-icon" aria-hidden="true">01</span>
            <div><h2>Thông tin cá nhân</h2><p>Thông tin hiển thị trên hồ sơ tài khoản.</p></div>
          </div>
          <div className="account-fields">
            <label className="field">
              <span>Họ và tên</span>
              <input value={form.name} onChange={set('name')} autoComplete="name" required />
            </label>
            <label className="field">
              <span>Email</span>
              <input value={user.email} disabled autoComplete="email" />
              <small>Email được dùng để đăng nhập và không thể thay đổi tại đây.</small>
            </label>
          </div>
        </section>

        <section className="card account-section">
          <div className="account-section-heading">
            <span className="account-section-icon" aria-hidden="true">02</span>
            <div><h2>Tùy chọn hiển thị</h2><p>Chọn loại tiền tệ cho các con số dự toán.</p></div>
          </div>
          <div className="account-fields">
            <label className="field">
              <span>Đơn vị tiền tệ</span>
              <select value={form.currency} onChange={set('currency')}>
                {CURRENCIES.map((currency) => <option key={currency}>{currency}</option>)}
              </select>
            </label>
            {form.currency !== 'VND' && !ratesReady && (
              <p className="account-hint">Chưa tải được tỷ giá, số tiền sẽ tiếp tục hiển thị bằng VNĐ.</p>
            )}
          </div>
        </section>

        <section className="card account-section">
          <div className="account-section-heading">
            <span className="account-section-icon" aria-hidden="true">03</span>
            <div><h2>Bảo mật</h2><p>Để trống nếu bạn không muốn đổi mật khẩu.</p></div>
          </div>
          <div className="account-fields">
            <label className="field">
              <span>Mật khẩu mới</span>
              <input type="password" minLength={6} value={form.password} onChange={set('password')} autoComplete="new-password" />
            </label>
          </div>
        </section>

        <div className="account-save-row">
          <span className="muted small">Các thay đổi chỉ được áp dụng sau khi lưu.</span>
          <button className="btn btn-primary">Lưu thay đổi</button>
        </div>
      </form>
    </div>
  );
}
