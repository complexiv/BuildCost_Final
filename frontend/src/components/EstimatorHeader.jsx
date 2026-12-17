import { Link } from 'react-router-dom';

const TOOLS = [
  { id: 'construction', path: '/construction', icon: '⌂', label: 'Ước tính xây nhà' },
  { id: 'renovation', path: '/renovation', icon: '↗', label: 'Cải tạo nhà' },
  { id: 'materials', path: '/materials', icon: '▦', label: 'Dự toán vật liệu' },
];

export default function EstimatorHeader({ active, title, description }) {
  return (
    <>
      <section className="estimate-hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-mark">✦</span> CÔNG CỤ ƯỚC TÍNH MIỄN PHÍ</span>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <div className="hero-photo" role="img" aria-label="Ngôi nhà hiện đại giữa không gian xanh">
          <div className="photo-caption"><span className="photo-dot" /> Lên kế hoạch xây nhà tự tin hơn</div>
        </div>
      </section>

      <nav className="estimator-tabs" aria-label="Công cụ BuildCost">
        {TOOLS.map((tool) => (
          <Link
            key={tool.id}
            className={`tool-tab${active === tool.id ? ' active' : ''}`}
            to={tool.path}
            aria-current={active === tool.id ? 'page' : undefined}
          >
            <span aria-hidden="true">{tool.icon}</span>
            {tool.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
