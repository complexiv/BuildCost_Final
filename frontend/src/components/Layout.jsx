
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useState } from 'react';

import { useAuth } from '../auth.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import { Alert } from './ui.jsx';

const NAV = [
  ['/dashboard', 'Dashboard'],
  ['/construction', 'Construction Calculator'],
  ['/renovation', 'Renovation Calculator'],
  ['/materials', 'Material Estimator'],
  ['/compare', 'So sánh dự án'],
  ['/history', 'Lịch sử dự án'],
  ['/suppliers', 'Nhà cung cấp gần đây'],
  ['/guides', 'Cost Guide'],
  ['/account', 'Tài khoản'],
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState('');

  const items =
    user.role === 'admin'
      ? [...NAV, ['/admin', 'Admin']]
      : NAV;

  const handleLogout = async () => {
    setError('');

    try {
      await logout();
      navigate('/login');
    } catch (ex) {
      setError(ex.message || 'Không thể đăng xuất.');
    }
  };

  return (
    <div className="shell">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <a className="logo" href={window.location.href} aria-label="Tải lại trang BuildCost">
          <span className="logo-mark" />
          BuildCost
        </a>

        <nav>
          {items.map(([to, label, end]) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                'nav-item' + (isActive ? ' active' : '')
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main">

        <div className="topbar">

          <span className="user-chip">
            <span className="avatar" />
            {user.name}
          </span>

          <ThemeToggle />

          <button
            className="btn btn-secondary btn-sm"
            onClick={handleLogout}
          >
            Đăng xuất
          </button>

        </div>

        <Alert>{error}</Alert>

        <Outlet />

      </main>
    </div>
  );
}
