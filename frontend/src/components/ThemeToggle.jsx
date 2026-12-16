
import { useTheme } from '../theme.jsx';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  const nextLabel = nextTheme === 'dark' ? 'Tối' : 'Sáng';

  return (
    <button
      className="theme-toggle btn btn-secondary btn-sm"
      type="button"
      aria-label={`Chuyển sang giao diện ${nextLabel.toLowerCase()}`}
      aria-pressed={theme === 'dark'}
      title={`Chuyển sang giao diện ${nextLabel.toLowerCase()}`}
      onClick={toggleTheme}
    >
      <span className="theme-toggle-icon" aria-hidden="true">
        {theme === 'dark' ? '☀' : '☾'}
      </span>

      <span>{nextLabel}</span>
    </button>
  );
}
