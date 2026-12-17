import { useState } from 'react';
import { api } from '../api.js';
import { useMoney } from '../money.jsx';
import { fmtNum } from '../format.js';
import { Alert, Field, PageHeader, Table } from '../components/ui.jsx';

export default function Materials() {
  const money = useMoney();
  const [f, setF] = useState({ area: 100, floors: 3, wastePercent: 5 });
  const [res, setRes] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (key) => (event) => {
    setF((current) => ({ ...current, [key]: event.target.value }));
    setRes(null);
    setError('');
  };
  const totalFloorArea = (Number(f.area) || 0) * (Number(f.floors) || 0);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setRes(null);
    setLoading(true);
    try {
      setRes(await api.post('/materials/estimate', { area: Number(f.area), floors: Number(f.floors), wastePercent: Number(f.wastePercent) }));
    } catch (ex) { setError(ex.message); setRes(null); }
    finally { setLoading(false); }
  };

  return (
    <div className="materials-page">
      <PageHeader title="Material Estimator" sub="Ước tính khối lượng vật liệu cho công trình" />

      <section className="materials-overview" aria-label="Tổng quan diện tích">
        <div className="materials-overview-copy">
          <span className="materials-kicker">LẬP KẾ HOẠCH VẬT LIỆU</span>
          <h2>Chuẩn bị đúng vật tư cho từng công trình.</h2>
          <p>Điều chỉnh diện tích, số tầng và hao hụt để xem khối lượng cùng ngân sách tham khảo.</p>
        </div>
        <div className="materials-area-summary">
          <span className="materials-area-icon" aria-hidden="true">▦</span>
          <span className="small muted">Tổng diện tích sàn</span>
          <strong>{fmtNum(totalFloorArea)} <small>m²</small></strong>
          <span className="materials-area-detail">{fmtNum(Number(f.area) || 0)} m² × {Number(f.floors) || 0} tầng</span>
        </div>
      </section>

      <div className="materials-layout">
        <form className="card materials-form" onSubmit={submit} aria-busy={loading}>
          <div className="materials-form-heading">
            <span className="materials-section-icon" aria-hidden="true">01</span>
            <div><h2>Thông số công trình</h2><p className="small muted">Nhập quy mô để tính nhu cầu vật liệu.</p></div>
          </div>
          <div className="materials-fields">
            <Field label="Diện tích sàn mỗi tầng">
              <div className="materials-input-unit">
                <input type="number" min="1" max="100000" step="0.1" value={f.area} onChange={set('area')} disabled={loading} required />
                <span>m²</span>
              </div>
            </Field>
            <Field label="Số tầng">
              <div className="materials-input-unit">
                <input type="number" min="1" max="100" step="1" value={f.floors} onChange={set('floors')} disabled={loading} required />
                <span>tầng</span>
              </div>
            </Field>
            <Field label="Hệ số hao hụt">
              <div className="materials-input-unit">
                <input type="number" min="0" max="50" step="1" value={f.wastePercent} onChange={set('wastePercent')} disabled={loading} required />
                <span>%</span>
              </div>
            </Field>
          </div>
          <div className="materials-form-note">
            <span aria-hidden="true">ⓘ</span>
            <p>Hệ số hao hụt giúp dự phòng phần vật liệu thất thoát trong quá trình thi công.</p>
          </div>
          <button className="btn btn-primary materials-submit" type="submit" disabled={loading} aria-busy={loading}>
            <span aria-hidden="true">{loading ? '◌' : '↗'}</span>
            {loading ? 'Đang tính toán...' : 'Ước tính vật liệu'}
          </button>
        </form>

        <section className="card materials-results" aria-live="polite" aria-busy={loading}>
          <Alert>{error}</Alert>
          {!res ? (
            <div className="materials-empty">
              <span className="materials-empty-icon" aria-hidden="true">{loading ? '◌' : '▤'}</span>
              <h2>{loading ? 'Đang tính nhu cầu vật liệu' : 'Bảng vật liệu sẽ xuất hiện tại đây'}</h2>
              <p className="small muted">{loading ? 'Đang tính toán theo thông số công trình.' : 'Nhập thông số công trình rồi chọn “Ước tính vật liệu” để xem khối lượng và chi phí.'}</p>
              {!loading && <div className="materials-result-hints"><span>Khối lượng dự kiến</span><span>Chi phí tham khảo</span></div>}
            </div>
          ) : (
            <>
              <div className="materials-result-heading">
                <div>
                  <span className="materials-kicker">KẾT QUẢ ƯỚC TÍNH</span>
                  <h2>Danh sách vật liệu</h2>
                </div>
                <span className="materials-result-badge">Đã tính xong</span>
              </div>
              <div className="materials-result-stats">
                <div><span className="small muted">Tổng diện tích sàn</span><strong>{fmtNum(res.totalArea)} <small>m²</small></strong></div>
                <div><span className="small muted">Số loại vật liệu</span><strong>{res.items.length} <small>loại</small></strong></div>
                <div className="materials-total-stat"><span className="small muted">Tổng chi phí tham khảo</span><strong>{money.fmt(res.total)}</strong></div>
              </div>
              <p className="materials-table-hint">Vuốt ngang bảng để xem đầy đủ các cột.</p>
              <Table head={['Vật liệu', 'Đơn vị', 'Số lượng', 'Thành tiền']}>
                {res.items.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.unit}</td>
                    <td>{fmtNum(item.quantity)}</td>
                    <td className="materials-amount">{money.fmt(item.amount)}</td>
                  </tr>
                ))}
                <tr className="total-row"><td colSpan="3">Tổng cộng</td><td className="materials-amount">{money.fmt(res.total)}</td></tr>
              </Table>
              <p className="materials-disclaimer">Định mức và chi phí chỉ mang tính tham khảo; quản trị viên có thể cập nhật theo bảng giá.</p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
