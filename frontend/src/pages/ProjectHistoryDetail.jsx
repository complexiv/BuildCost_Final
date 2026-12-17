import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useMoney } from '../money.jsx';
import { FINISH, TYPE_LABEL, fmtDate, fmtNum } from '../format.js';
import { Alert, PageHeader, Table } from '../components/ui.jsx';

export default function ProjectHistoryDetail() {
  const { id } = useParams();
  const money = useMoney();
  const [project, setProject] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.get(`/projects/${id}`)
      .then((data) => { if (active) setProject(data); })
      .catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  return (
    <div className="history-detail-page">
      <Link className="history-back-link" to="/history">← Quay lại lịch sử dự án</Link>
      {loading ? (
        <div className="card history-empty"><p className="muted">Đang tải thông tin dự án...</p></div>
      ) : error ? (
        <div className="stack"><Alert>{error}</Alert><Link className="btn btn-secondary" to="/history">Về lịch sử dự án</Link></div>
      ) : project && (
        <>
          <PageHeader title={project.name} sub={`${TYPE_LABEL[project.projectType] || 'Chưa xác định'} · Tạo ngày ${fmtDate(project.createdAt)}`}>
            <Link className="btn btn-secondary" to="/history">Đóng chi tiết</Link>
          </PageHeader>

          <section className="history-detail-hero">
            <div>
              <span className="history-kicker">NGÂN SÁCH DỰ KIẾN</span>
              <h2>{money.range(project.totalMin, project.totalMax)}</h2>
              <p>Khoảng chi phí tham khảo gần nhất cho dự án này.</p>
            </div>
            <span className={`history-project-icon large ${project.projectType}`} aria-hidden="true">
              {project.projectType === 'construction' ? '⌂' : '↗'}
            </span>
          </section>

          <section className="history-detail-grid">
            <article className="card history-detail-card">
              <h2>Thông tin dự án</h2>
              <dl className="history-facts">
                <div><dt>Loại hình</dt><dd>{TYPE_LABEL[project.projectType] || 'Chưa xác định'}</dd></div>
                <div><dt>Loại công trình</dt><dd>{project.buildingType}</dd></div>
                <div><dt>Khu vực</dt><dd>{project.regionName}</dd></div>
                <div><dt>Diện tích</dt><dd>{fmtNum(project.area)} m²</dd></div>
                <div><dt>Số tầng</dt><dd>{project.projectType === 'construction' ? `${project.floors} tầng` : '—'}</dd></div>
                <div><dt>Mức hoàn thiện</dt><dd>{FINISH[project.finishLevel] || project.finishLevel}</dd></div>
              </dl>
              {project.notes && <div className="history-notes"><strong>Ghi chú</strong><p>{project.notes}</p></div>}
            </article>
            <article className="card history-detail-card">
              <h2>Lịch sử dự toán</h2>
              {!project.estimates.length ? (
                <p className="muted">Chưa có dữ liệu dự toán cho dự án này.</p>
              ) : project.estimates.map((estimate, index) => (
                <div className="history-estimate" key={estimate.id}>
                  <div className="history-estimate-heading">
                    <span><strong>{index === 0 ? 'Dự toán mới nhất' : `Lần cập nhật ${project.estimates.length - index}`}</strong><small>{fmtDate(estimate.createdAt)}</small></span>
                    <strong>{money.range(estimate.totalMin, estimate.totalMax)}</strong>
                  </div>
                  <Table head={['Hạng mục', 'Chi phí']}>
                    {estimate.breakdown.map((item) => (
                      <tr key={item.category}><td>{item.category}</td><td>{money.fmt(item.amount)}</td></tr>
                    ))}
                  </Table>
                </div>
              ))}
            </article>
          </section>
          <p className="history-disclaimer">Các con số chỉ mang tính tham khảo, chi phí thực tế có thể thay đổi theo bản vẽ và điều kiện thi công.</p>
        </>
      )}
    </div>
  );
}
