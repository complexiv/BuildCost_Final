import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useMoney } from '../money.jsx';
import { TYPE_LABEL, fmtDate, fmtNum } from '../format.js';
import { Alert, PageHeader, Table } from '../components/ui.jsx';

const FILTERS = [
  ['all', 'Tất cả'],
  ['construction', 'Xây mới'],
  ['renovation', 'Cải tạo'],
];

function projectTypeOf(project) {
  const type = project.projectType ?? project.project_type ?? project.type;
  return ['construction', 'renovation'].includes(type) ? type : null;
}

export default function History() {
  const money = useMoney();
  const [projects, setProjects] = useState([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setError('');
    setLoading(true);

    try {
      const data = await api.get('/projects');
      setProjects(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message || 'Không tải được lịch sử dự án');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const shown = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('vi');

    return projects.filter((project) => {
      const name = String(project.name || '').toLocaleLowerCase('vi');
      const type = projectTypeOf(project);
      return name.includes(needle) && (filter === 'all' || type === filter);
    });
  }, [projects, query, filter]);

  const remove = async (project) => {
    if (!window.confirm(`Xóa dự án "${project.name}"?`)) return;

    setError('');
    try {
      await api.del(`/projects/${project.id}`);
      setProjects((current) =>
        current.filter((item) => item.id !== project.id)
      );
    } catch (e) {
      setError(e.message || 'Không thể xóa dự án');
    }
  };

  return (
    <div className="history-page">
      <PageHeader
        title="Lịch sử dự án"
        sub="Theo dõi và quản lý các dự toán bạn đã lưu."
      >
        <Link className="btn btn-primary" to="/construction">
          + Tạo dự toán mới
        </Link>
      </PageHeader>

      <Alert>{error}</Alert>

      <section className="history-overview" aria-label="Tổng quan dự án">
        <div className="history-overview-copy">
          <span className="history-kicker">KHÔNG GIAN DỰ ÁN</span>
          <h2>Mọi phương án, gọn trong một nơi.</h2>
          <p>
            Xem lại thông tin, so sánh ngân sách và cập nhật dự án bất cứ lúc nào.
          </p>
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
        <div className="card history-empty">
          <span className="history-empty-icon" aria-hidden="true">⌛</span>
          <h2>Đang tải dự án</h2>
          <p className="muted">Vui lòng đợi trong giây lát.</p>
        </div>
      ) : error && projects.length === 0 ? (
        <div className="card history-empty">
          <h2>Không tải được lịch sử dự án</h2>
          <p className="muted">Kiểm tra kết nối rồi thử tải lại.</p>
          <button className="btn btn-secondary" type="button" onClick={load}>
            Thử lại
          </button>
        </div>
      ) : shown.length === 0 ? (
        <div className="card history-empty">
          <span className="history-empty-icon" aria-hidden="true">⌂</span>
          <h2>
            {projects.length
              ? 'Không tìm thấy dự án phù hợp'
              : 'Bắt đầu với dự án đầu tiên'}
          </h2>
          <p className="muted">
            {projects.length
              ? 'Hãy đổi từ khóa hoặc bộ lọc để xem thêm dự án.'
              : 'Tạo một dự toán và lưu lại để dễ dàng theo dõi ngân sách.'}
          </p>
          {!projects.length && (
            <Link className="btn btn-primary" to="/construction">
              Tạo dự toán
            </Link>
          )}
        </div>
      ) : (
        <div className="card history-table-card">
          <Table
            head={[
              'Dự án',
              'Loại hình',
              'Quy mô',
              'Ngân sách dự kiến',
              'Ngày tạo',
              '',
            ]}
          >
            {shown.map((project) => {
              const type = projectTypeOf(project);
              const hasEstimate =
                project.totalMin != null && project.totalMax != null;
              const hasTotalCost = project.totalCost != null;

              return (
                <tr key={project.id}>
                  <td>
                    <Link
                      className="history-project-link"
                      to={`/history/${project.id}`}
                    >
                      <span
                        className={`history-project-icon ${type || ''}`}
                        aria-hidden="true"
                      >
                        {type === 'construction'
                          ? '⌂'
                          : type === 'renovation'
                            ? '↗'
                            : '•'}
                      </span>
                      <span>
                        <strong>{project.name || 'Dự án chưa đặt tên'}</strong>
                        <small>{project.regionName || 'Chưa rõ khu vực'}</small>
                      </span>
                    </Link>
                  </td>
                  <td>
                    <span className={`history-type ${type || ''}`}>
                      {type ? TYPE_LABEL[type] : 'Chưa xác định'}
                    </span>
                  </td>
                  <td>
                    {project.area != null ? `${fmtNum(project.area)} m²` : '—'}
                    {type === 'construction' && project.floors
                      ? ` · ${project.floors} tầng`
                      : ''}
                  </td>
                  <td>
                    <strong className="history-cost">
                      {hasEstimate
                        ? money.range(project.totalMin, project.totalMax)
                        : hasTotalCost
                          ? money.fmt(project.totalCost)
                          : 'Chưa có số liệu'}
                    </strong>
                  </td>
                  <td>{project.createdAt ? fmtDate(project.createdAt) : '—'}</td>
                  <td className="actions">
                    <Link
                      className="btn btn-secondary btn-sm"
                      to={`/history/${project.id}`}
                    >
                      Chi tiết
                    </Link>
                    <button
                      className="btn btn-danger btn-sm"
                      type="button"
                      onClick={() => remove(project)}
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              );
            })}
          </Table>
        </div>
      )}
    </div>
  );
}
