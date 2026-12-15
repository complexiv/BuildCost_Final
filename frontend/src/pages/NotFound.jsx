import { Link } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle.jsx';

export default function NotFound() {
  return (
    <main className="not-found-page">
      <div className="not-found-theme-toggle"><ThemeToggle /></div>
      <Link className="logo" to="/"><span className="logo-mark" />BuildCost</Link>
      <span className="not-found-code">404</span>
      <h1>Không tìm thấy trang này</h1>
      <p className="muted">Có thể đường dẫn không tồn tại hoặc trang đã được chuyển đi.</p>
      <div className="inline">
        <Link className="btn btn-primary" to="/">Về trang chủ</Link>
        <Link className="btn btn-secondary" to="/contact">Liên hệ hỗ trợ</Link>
      </div>
    </main>
  );
}
