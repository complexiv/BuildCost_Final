
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import { useAuth } from '../auth.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import { Alert } from './ui.jsx';

export default function PublicLayout() {
  const { user, logout } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const [slider, setSlider] = useState({
    left: 0,
    width: 0,
    visible: false,
  });

  const navRef = useRef(null);

  // Close mobile menu when navigating
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Update active navigation slider
  useLayoutEffect(() => {
    const nav = navRef.current;

    if (!nav) return undefined;

    const updateSlider = () => {
      const activeLink = nav.querySelector('a.active');

      if (!activeLink) {
        setSlider((current) => ({
          ...current,
          visible: false,
        }));
        return;
      }

      const navRect = nav.getBoundingClientRect();
      const linkRect = activeLink.getBoundingClientRect();

      setSlider({
        left: linkRect.left - navRect.left,
        width: linkRect.width,
        visible: true,
      });
    };

    updateSlider();

    const observer = new ResizeObserver(updateSlider);

    observer.observe(nav);

    nav.querySelectorAll('a').forEach((link) => {
      observer.observe(link);
    });

    return () => observer.disconnect();
  }, [location.pathname]);

  // Logout handler
  const handleLogout = async () => {
    setLogoutError('');

    try {
      await logout();
      navigate('/');
    } catch (error) {
      setLogoutError(
        error.message || 'Không thể đăng xuất. Vui lòng thử lại.'
      );
    }
  };

  return (
    <div className="public-site">

      {/* HEADER */}
      <header
        className={`public-site-header${menuOpen ? ' menu-open' : ''}`}
      >

        {/* LOGO */}
        <Link className="logo" to="/" aria-label="Về trang chủ BuildCost">
          <span className="logo-mark" />
          BuildCost
        </Link>

        {/* NAVIGATION */}
        <nav
          ref={navRef}
          id="public-navigation"
          className={`public-nav${menuOpen ? ' open' : ''}`}
          aria-label="Điều hướng chính"
        >
          <NavLink
            to="/"
            end
            onClick={() => setMenuOpen(false)}
          >
            Trang chủ
          </NavLink>

          <NavLink
            to="/construction"
            className={({ isActive }) =>
              isActive ||
              ['/renovation', '/materials'].includes(location.pathname)
                ? 'active'
                : ''
            }
            onClick={() => setMenuOpen(false)}
          >
            Dự toán
          </NavLink>

          <NavLink
            to="/suppliers"
            onClick={() => setMenuOpen(false)}
          >
            Nhà cung cấp
          </NavLink>

          <NavLink
            to="/history"
            onClick={() => setMenuOpen(false)}
          >
            Lịch sử
          </NavLink>

          {user && (
            <>
              <NavLink to="/dashboard" onClick={() => setMenuOpen(false)}>
                Tổng quan
              </NavLink>
              <NavLink to="/compare" onClick={() => setMenuOpen(false)}>
                So sánh
              </NavLink>
              <NavLink to="/guides" onClick={() => setMenuOpen(false)}>
                Hướng dẫn
              </NavLink>
              {user.role === 'admin' && (
                <NavLink to="/admin" onClick={() => setMenuOpen(false)}>
                  Quản trị
                </NavLink>
              )}
            </>
          )}

          <NavLink
            to="/about"
            onClick={() => setMenuOpen(false)}
          >
            Giới thiệu
          </NavLink>

          <NavLink
            to="/contact"
            onClick={() => setMenuOpen(false)}
          >
            Liên hệ
          </NavLink>

          <span
            className="public-nav-slider"
            aria-hidden="true"
            style={{
              width: `${slider.width}px`,
              opacity: slider.visible ? 1 : 0,
              transform: `translateX(${slider.left}px)`,
            }}
          />
        </nav>

        {/* ACTIONS */}
        <div className="public-actions">

          <ThemeToggle />

          {user ? (
            <>
              <Link className="btn btn-secondary btn-sm" to="/account">
                Tài khoản
              </Link>
              <button
                className="btn btn-dark btn-sm"
                onClick={handleLogout}
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <Link
              className="btn btn-dark btn-sm"
              to="/login"
            >
              Đăng nhập
            </Link>
          )}

        </div>

        {/* MOBILE MENU BUTTON */}
        <button
          className="nav-toggle"
          type="button"
          aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
          aria-expanded={menuOpen}
          aria-controls="public-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

      </header>

      {/* LOGOUT ERROR */}
      {logoutError && (
        <div className="public-content">
          <Alert>{logoutError}</Alert>
        </div>
      )}

      {/* PAGE CONTENT */}
      <main className="public-content">
        <Outlet />
      </main>

      {/* FOOTER */}
      <footer className="public-site-footer">

        <Link className="logo" to="/">
          <span className="logo-mark" />
          BuildCost
        </Link>

        <span>
          Dự toán tham khảo cho kế hoạch xây dựng và cải tạo.
        </span>

        <div>
          <Link to="/about">Giới thiệu</Link>
          <Link to="/contact">Liên hệ</Link>
        </div>

      </footer>

    </div>
  );
}
