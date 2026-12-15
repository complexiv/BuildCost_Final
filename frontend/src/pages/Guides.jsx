import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Alert, PageHeader } from '../components/ui.jsx';

export default function Guides() {
  const [guides, setGuides] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [cat, setCat] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/guides').then(setGuides).catch((e) => setError(e.message));
    // Ảnh dự phòng từ Unsplash cho bài chưa có ảnh (bỏ qua nếu backend chưa có API key)
    api.get('/external/images?query=' + encodeURIComponent('house construction')).then((r) => setPhotos(r.results || [])).catch(() => {});
  }, []);

  const cats = [...new Set(guides.map((g) => g.category))];
  const shown = cat ? guides.filter((g) => g.category === cat) : guides;

  return (
    <>
      <PageHeader title="Cost Guide" sub="Bài viết hướng dẫn chi phí xây dựng" />
      <Alert>{error}</Alert>
      <div className="chips">
        <button className={'chip' + (!cat ? ' on' : '')} onClick={() => setCat('')}>Tất cả</button>
        {cats.map((c) => <button key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}
      </div>
      <div className="grid-3">
        {shown.map((g, i) => {
          const photo = !g.imageUrl && photos.length ? photos[i % photos.length] : null;
          const src = g.imageUrl || photo?.url;
          return (
            <Link key={g.id} to={'/guides/' + g.id} className="card guide-card">
              <div className="guide-img" style={src ? { backgroundImage: `url(${src})` } : undefined} />
              <div className="guide-body">
                <span className="tag">{g.category}</span>
                <h3>{g.title}</h3>
                <p className="muted small">{g.summary}</p>
                {photo && <p className="credit">Ảnh: {photo.author} / Unsplash</p>}
              </div>
            </Link>
          );
        })}
      </div>
      {shown.length === 0 && !error && <p className="muted">Chưa có bài viết.</p>}
    </>
  );
}
