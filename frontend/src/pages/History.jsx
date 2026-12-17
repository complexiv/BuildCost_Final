import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useMoney } from '../money.jsx';
import { FINISH, TYPE_LABEL, fmtDate, fmtNum } from '../format.js';
import { Alert, PageHeader, Table } from '../components/ui.jsx';

const FILTERS = [
  ['all', 'Tất cả'],
  ['construction', 'Xây mới'],
  ['renovation', 'Cải tạo'],
];

export default function History() {
  const money = useMoney();
  const [projects, setProjects] = useState([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [edit, setEdit] = useState(null);

  const load = () => {
    setError('');
    return api.get('/projects')
      .then(setProjects)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const shown = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('vi');
    return projects.filter((project) => {
      const matchesName = project.name.toLocaleLowerCase('vi').includes(needle);
      return matchesName && (filter === 'all' || project.projectType === filter);
    });
  }, [projects, query, filter]);

  const remove = async (project) => {
    if (!window.confirm(`Xóa dự án "${project.name}"?`)) return;
    setError('');
    try {
      await api.del(`/projects/${project.id}`);
      setProjects((current) => current.filter((item) => item.id !== project.id));
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="history-page">
      <PageHeader title="Lịch sử dự án" sub="Theo dõi và quản lý các dự toán bạn đã lưu.">
        <Link className="btn btn-primary" to="/construction">+ Tạo dự toán mới</Link>
      </PageHeader>

      <Alert>{error}</Alert>

      <section className="history-overview" aria-label="Tổng quan dự án">
        <div className="history-overview-copy">
          <span className="history-kicker">KHÔNG GIAN DỰ ÁN</span>
          <h2>Mọi phương án, gọn trong một nơi.</h2>
          <p>Xem lại thông tin, so sánh ngân sách và cập nhật dự án bất cứ lúc nào.</p>
        </div>
        <div className="history-total">
          <strong>{projects.length}</strong>
          <span>dự án đã lưu</span>
        </div>
      </section>

      <section className="history-toolbar" aria-label="Tìm kiếm và lọc dự án">
        <div className="history-toolbar-copy">
          <h2>Dự án của bạn</h2>
          <span className="muted small">{shown.length} kết quả</span>
        </div>
        <div className="history-controls">
          <label className="history-search">
            <span className="sr-only">Tìm dự án</span>
            <span aria-hidden="true">⌕</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm theo tên dự án..."
            />
          </label>
          <div className="history-filters" aria-label="Lọc loại dự án">
            {FILTERS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`history-filter${filter === value ? ' active' : ''}`}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {loading ? (
        <div className="card history-empty"><span className="history-empty-icon">⌛</span><h2>Đang tải dự án</h2><p className="muted">Vui lòng đợi trong giây lát.</p></div>
      ) : shown.length === 0 ? (
        <div className="card history-empty">
          <span className="history-empty-icon" aria-hidden="true">⌂</span>
          <h2>{projects.length ? 'Không tìm thấy dự án phù hợp' : 'Bắt đầu với dự án đầu tiên'}</h2>
          <p className="muted">{projects.length ? 'Hãy đổi từ khóa hoặc bộ lọc để xem thêm dự án.' : 'Tạo một dự toán và lưu lại để dễ dàng theo dõi ngân sách.'}</p>
          {!projects.length && <Link className="btn btn-primary" to="/construction">Tạo dự toán</Link>}
        </div>
      ) : (
        <div className="card history-table-card">
          <Table head={['Dự án', 'Loại hình', 'Quy mô', 'Ngân sách dự kiến', 'Ngày tạo', '']}>
            {shown.map((project) => (
              <tr key={project.id}>
                <td>
                  <Link className="history-project-link" to={`/history/${project.id}`}>
                    <span className={`history-project-icon ${project.projectType}`} aria-hidden="true">
                      {project.projectType === 'construction' ? '⌂' : '↗'}
                    </span>
                    <span><strong>{project.name}</strong><small>{project.regionName}</small></span>
                  </Link>
                </td>
                <td><span className={`history-type ${project.projectType || ''}`}>{TYPE_LABEL[project.projectType] || 'Chưa xác định'}</span></td>
                <td>{fmtNum(project.area)} m²{project.projectType === 'construction' ? ` · ${project.floors} tầng` : ''}</td>
                <td><strong className="history-cost">{money.range(project.totalMin, project.totalMax)}</strong></td>
                <td>{fmtDate(project.createdAt)}</td>
                <td className="actions">
                  <button className="btn btn-secondary btn-sm" onClick={() => setEdit({ ...project })}>Sửa</button>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(project)}>Xóa</button>
                </td>
              </tr>
            ))}
          </Table>
        </div>
      )}

      {edit && <EditModal project={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
    </div>
  );
}

function EditModal({ project, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: project.name,
    notes: project.notes || '',
    area: project.area,
    floors: project.floors,
    finishLevel: project.finishLevel,
  });
  const [error, setError] = useState('');
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const isConstruction = project.projectType === 'construction';

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const body = { name: form.name, notes: form.notes };
      if (Number(form.area) !== Number(project.area)) body.area = Number(form.area);
      if (form.finishLevel !== project.finishLevel) body.finishLevel = form.finishLevel;
      if (isConstruction && Number(form.floors) !== Number(project.floors)) body.floors = Number(form.floors);
      await api.put(`/projects/${project.id}`, body);
      onSaved();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(event) => event.stopPropagation()}>
        <h2>Sửa dự án</h2>
        <form className="stack" onSubmit={submit}>
          <Alert>{error}</Alert>
          <label className="field"><span>Tên dự án</span><input value={form.name} onChange={set('name')} required /></label>
          <label className="field"><span>Diện tích (m²)</span><input type="number" min="1" step="0.1" value={form.area} onChange={set('area')} required /></label>
          {isConstruction && <label className="field"><span>Số tầng</span><input type="number" min="1" value={form.floors} onChange={set('floors')} required /></label>}
          <label className="field">
            <span>Mức hoàn thiện</span>
            <select value={form.finishLevel} onChange={set('finishLevel')}>
              {Object.entries(FINISH).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label className="field"><span>Ghi chú</span><textarea rows="3" value={form.notes} onChange={set('notes')} /></label>
          <p className="small muted">Thay đổi diện tích, số tầng hoặc mức hoàn thiện sẽ tạo một dự toán mới.</p>
          <div className="inline">
            <button className="btn btn-primary">Lưu thay đổi</button>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          </div>
        </form>
      </div>
    </div>
  );
}
