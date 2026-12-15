import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { fmtDate } from '../format.js';
import { Alert } from '../components/ui.jsx';

export default function GuideDetail() {
  const { id } = useParams();
  const [g, setG] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api.get('/guides/' + id).then(setG).catch((e) => setError(e.message)); }, [id]);

  return (
    <div className="article">
      <Link to="/guides" className="small">← Quay lại Cost Guide</Link>
      <Alert>{error}</Alert>
      {g && (
        <>
          <span className="tag">{g.category}</span>
          <h1>{g.title}</h1>
          <p className="muted small">{g.authorName} · {fmtDate(g.createdAt)}</p>
          {g.imageUrl && <img className="article-img" src={g.imageUrl} alt="" />}
          {g.content.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
        </>
      )}
    </div>
  );
}
