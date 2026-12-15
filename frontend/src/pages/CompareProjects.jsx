import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useMoney } from '../money.jsx';
import { FINISH, TYPE_LABEL, fmtDate, fmtNum } from '../format.js';
import { Alert, PageHeader } from '../components/ui.jsx';

const MAX_PROJECTS = 3;

export default function CompareProjects() {
  const money = useMoney();
  const [projects, setProjects] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get('/projects')
      .then((data) => { if (active) setProjects(data); })
      .catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const selected = useMemo(
    () => selectedIds.map((id) => projects.find((project) => project.id === id)).filter(Boolean),
    [projects, selectedIds]
  );

  const toggle = (id) => {
    setSelectedIds((current) => current.includes(id)
      ? current.filter((value) => value !== id)
      : current.length < MAX_PROJECTS ? [...current, id] : current);
  };

  const rows = [
    ['Loại dự án', (project) => TYPE_LABEL[project.projectType] || project.projectType],
    ['Loại công trình', (project) => project.buildingType],
    ['Khu vực', (project) => project.regionName],
    ['Diện tích', (project) => `${fmtNum(project.area)} m²`],
    ['Số tầng', (project) => project.projectType === 'construction' ? `${project.floors} tầng` : '—'],
    ['Mức hoàn thiện', (project) => FINISH[project.finishLevel] || project.finishLevel],
    ['Khoảng chi phí', (project) => money.range(project.totalMin, project.totalMax)],
    ['Ngày tạo', (project) => fmtDate(project.createdAt)],
  ];

  return (
    <>
      <PageHeader title="So sánh dự án" sub={`Chọn tối đa ${MAX_PROJECTS} dự án đã lưu để đối chiếu cạnh nhau.`}>
        <Link className="btn btn-secondary" to="/history">Lịch sử dự án</Link>
      </PageHeader>
      <Alert>{error}</Alert>
      {loading ? <div className="card muted">Đang tải dự án...</div> : projects.length === 0 ? (
        <div className="card compare-empty stack">
          <h2>Bạn chưa có dự án để so sánh</h2>
          <p className="muted">Tạo dự toán và lưu dự án, sau đó quay lại đây để đặt các phương án cạnh nhau.</p>
          <Link className="btn btn-primary" to="/construction">Tạo dự toán</Link>
        </div>
      ) : (
        <>
          <section className="card stack">
            <div className="compare-heading">
              <div><h2>Dự án đã lưu</h2><p className="muted small">Đã chọn {selected.length} / {MAX_PROJECTS}</p></div>
              {selected.length > 0 && <button className="link" onClick={() => setSelectedIds([])}>Bỏ chọn tất cả</button>}
            </div>
            <div className="project-pick-grid">
              {projects.map((project) => {
                const checked = selectedIds.includes(project.id);
                const disabled = !checked && selectedIds.length >= MAX_PROJECTS;
                return (
                  <label className={`project-pick${checked ? ' selected' : ''}${disabled ? ' disabled' : ''}`} key={project.id}>
                    <input type="checkbox" checked={checked} disabled={disabled} onChange={() => toggle(project.id)} />
                    <span className="check-custom" />
                    <span className="project-pick-copy">
                      <strong>{project.name}</strong>
                      <small>{TYPE_LABEL[project.projectType]} · {project.regionName}</small>
                      <small>{money.range(project.totalMin, project.totalMax)}</small>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
          {selected.length >= 2 ? (
            <section className="card compare-table-card">
              <h2>Kết quả so sánh</h2>
              <div className="table-wrap">
                <table className="table compare-table">
                  <thead><tr><th>Thông tin</th>{selected.map((project) => <th key={project.id}>{project.name}</th>)}</tr></thead>
                  <tbody>{rows.map(([label, value]) => (
                    <tr key={label}><th scope="row">{label}</th>{selected.map((project) => <td key={project.id}>{value(project)}</td>)}</tr>
                  ))}</tbody>
                </table>
              </div>
              <p className="small muted">Các khoảng chi phí chỉ mang tính tham khảo, không phải báo giá thi công.</p>
            </section>
          ) : (
            <div className="compare-hint"><span aria-hidden="true">↗</span> Chọn ít nhất 2 dự án để bắt đầu so sánh.</div>
          )}
        </>
      )}
    </>
  );
}
