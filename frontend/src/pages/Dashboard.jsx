import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useMoney } from '../money.jsx';
import { TYPE_LABEL, fmtDate } from '../format.js';
import { Alert, PageHeader, Table } from '../components/ui.jsx';

export default function Dashboard() {
  const money = useMoney();
  const [projects, setProjects] = useState([]);
  const [guideCount, setGuideCount] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/projects').then(setProjects).catch((e) => setError(e.message));
    api.get('/guides').then((g) => setGuideCount(g.length)).catch(() => {});
  }, []);

  const latest = projects[0];
  const reno = projects.filter((p) => p.projectType === 'renovation').length;

  return (
    <>
      <PageHeader title="Dashboard" sub="Tổng quan các dự toán của bạn" />
      <Alert>{error}</Alert>
      <div className="grid-4">
        <div className="card stat"><span className="muted">Tổng dự án</span><strong>{projects.length}</strong></div>
        <div className="card stat"><span className="muted">Dự toán gần nhất</span><strong>{latest ? money.fmt(latest.totalMax) : '—'}</strong><span className="small muted">{latest?.name}</span></div>
        <div className="card stat"><span className="muted">Cải tạo</span><strong>{reno}</strong></div>
        <div className="card stat"><span className="muted">Bài hướng dẫn</span><strong>{guideCount}</strong></div>
      </div>
      <div className="two-col">
        <div className="card">
          <h2>Dự án gần đây</h2>
          {projects.length === 0 ? <p className="muted">Chưa có dự án nào. Hãy thử một máy tính chi phí.</p> : (
            <Table head={['Tên dự án', 'Loại', 'Chi phí ước tính', 'Ngày tạo']}>
              {projects.slice(0, 5).map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td><td>{TYPE_LABEL[p.projectType]}</td>
                  <td>{money.range(p.totalMin, p.totalMax)}</td><td>{fmtDate(p.createdAt)}</td>
                </tr>
              ))}
            </Table>
          )}
        </div>
        <div className="card stack">
          <h2>Thao tác nhanh</h2>
          <Link className="btn btn-primary" to="/construction">Tính chi phí xây dựng</Link>
          <Link className="btn btn-secondary" to="/renovation">Tính chi phí cải tạo</Link>
          <Link className="btn btn-secondary" to="/materials">Ước tính vật liệu</Link>
        </div>
      </div>
    </>
  );
}
