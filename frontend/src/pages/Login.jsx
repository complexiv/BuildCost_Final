import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Alert, Field } from '../components/ui.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

export function AuthShell({ title, sub, children }) {
  return (
    <div className="auth-page">
      <div className="auth-theme-toggle"><ThemeToggle /></div>
      <div className="auth-brand">
        <div className="logo big"><span className="logo-mark" />BuildCost</div>
        <h1>Ước tính chi phí xây dựng trong vài phút</h1>
        <p>Nhập thông tin cơ bản, nhận bảng dự toán theo từng hạng mục. Số liệu mang tính tham khảo.</p>
      </div>
      <div className="auth-side">
        <div className="card auth-card">
          <h2>{title}</h2>
          <p className="muted">{sub}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try { await login(email, password); navigate('/dashboard'); }
    catch (ex) { setError(ex.message); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell title="Đăng nhập" sub="Chào mừng quay lại BuildCost">
      <form onSubmit={submit} className="stack">
        <Alert>{error}</Alert>
        <Field label="Email"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required /></Field>
        <Field label="Mật khẩu"><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required /></Field>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Đang đăng nhập...' : 'Đăng nhập'}</button>
        <p className="small">Chưa có tài khoản? <Link to="/register">Đăng ký</Link></p>
      </form>
    </AuthShell>
  );
}
