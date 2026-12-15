import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Alert, Field } from '../components/ui.jsx';
import { AuthShell } from './Login.jsx';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const result = await register(f.name, f.email, f.password);
      if (result.requiresEmailConfirmation) setMessage('Tài khoản đã được tạo. Hãy xác nhận email trước khi đăng nhập.');
      else navigate('/dashboard');
    }
    catch (ex) { setError(ex.message); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell title="Tạo tài khoản" sub="Lưu lịch sử dự toán của bạn">
      <form onSubmit={submit} className="stack">
        <Alert>{error}</Alert>
        <Alert kind="success">{message}</Alert>
        <Field label="Họ và tên"><input value={f.name} onChange={set('name')} required /></Field>
        <Field label="Email"><input type="email" value={f.email} onChange={set('email')} required /></Field>
        <Field label="Mật khẩu (tối thiểu 6 ký tự)"><input type="password" minLength={6} value={f.password} onChange={set('password')} required /></Field>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Đang tạo...' : 'Đăng ký'}</button>
        <p className="small">Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p>
      </form>
    </AuthShell>
  );
}
