import { useState } from 'react';
import { api } from '../api.js';
import { useMoney } from '../money.jsx';
import { fmtNum } from '../format.js';
import EstimatorHeader from '../components/EstimatorHeader.jsx';
import { Alert, Field, Table } from '../components/ui.jsx';

export default function Materials() {
  const money = useMoney();
  const [form, setForm] = useState({ area: 100, floors: 3, wastePercent: 5 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const totalArea = (Number(form.area) || 0) * (Number(form.floors) || 0);

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setResult(null);
    setError('');
  };

  const estimate = async (event) => {
    event.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const data = await api.post('/materials/estimate', {
        area: Number(form.area),
        floors: Number(form.floors),
        wastePercent: Number(form.wastePercent),
      });
      setResult(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="estimator-page materials-page">
      <EstimatorHeader
        active="materials"
        title="Ước tính khối lượng vật liệu cho công trình"
        description="Nhập quy mô và tỷ lệ hao hụt để xem khối lượng vật liệu cùng chi phí tham khảo."
      />

      <div className="materials-estimator-grid">
        <form className="card materials-calculator" onSubmit={estimate} aria-busy={loading}>
          <div className="materials-card-heading">
            <span className="materials-card-icon" aria-hidden="true">01</span>
            <div><h2>Thông số công trình</h2><p className="small muted">Nhập quy mô và tỷ lệ dự phòng.</p></div>
          </div>

          <div className="materials-field-grid">
            <Field label="Diện tích sàn mỗi tầng">
              <div className="materials-input-unit">
                <input type="number" min="1" max="100000" step="0.1" value={form.area} onChange={update('area')} disabled={loading} required />
                <span>m²</span>
              </div>
            </Field>
            <Field label="Số tầng">
              <div className="materials-input-unit">
                <input type="number" min="1" max="100" step="1" value={form.floors} onChange={update('floors')} disabled={loading} required />
                <span>tầng</span>
              </div>
            </Field>
            <Field label="Hệ số hao hụt">
              <div className="materials-input-unit">
                <input type="number" min="0" max="50" step="1" value={form.wastePercent} onChange={update('wastePercent')} disabled={loading} required />
                <span>%</span>
              </div>
            </Field>
          </div>

          <div className="materials-area-preview">
            <span aria-hidden="true">⌂</span>
            <div><small>Tổng diện tích sàn</small><strong>{fmtNum(totalArea)} m²</strong></div>
            <span className="materials-area-equation">{fmtNum(Number(form.area) || 0)} × {Number(form.floors) || 0} tầng</span>
          </div>

          <div className="materials-calculator-footer">
            <p className="materials-note"><span aria-hidden="true">ⓘ</span> Hao hụt giúp dự phòng phần vật liệu thất thoát trong thi công.</p>
            <button className="btn btn-primary materials-submit" type="submit" disabled={loading} aria-busy={loading}>
              <span aria-hidden="true">{loading ? '◌' : '↗'}</span>
              {loading ? 'Đang tính toán...' : 'Ước tính vật liệu'}
            </button>
          </div>
        </form>

        <section className="card materials-results" aria-live="polite" aria-busy={loading}>
          <Alert>{error}</Alert>
          {!result ? (
            <div className="materials-empty">
              <span className="materials-empty-icon" aria-hidden="true">{loading ? '◌' : '▤'}</span>
              <h2>{loading ? 'Đang tính nhu cầu vật liệu' : 'Bảng vật liệu ước tính'}</h2>
              <p className="small muted">{loading ? 'Đang tính toán theo thông số công trình.' : 'Nhập thông số rồi chọn “Ước tính vật liệu” để xem khối lượng và chi phí.'}</p>
            </div>
          ) : (
            <>
              <div className="materials-result-heading">
                <div><span className="result-kicker">KẾT QUẢ ƯỚC TÍNH</span><h2>Danh sách vật liệu</h2></div>
                <span className="materials-result-badge">Đã tính xong</span>
              </div>
              <div className="materials-result-stats">
                <div><span>Tổng diện tích sàn</span><strong>{fmtNum(result.totalArea)} <small>m²</small></strong></div>
                <div><span>Số loại vật liệu</span><strong>{result.items.length} <small>loại</small></strong></div>
                <div><span>Tổng chi phí tham khảo</span><strong>{money.fmt(result.total)}</strong></div>
              </div>
              <p className="materials-table-hint">Vuốt ngang bảng để xem đầy đủ các cột.</p>
              <Table head={['Vật liệu', 'Đơn vị', 'Số lượng', 'Thành tiền']}>
                {result.items.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.unit}</td>
                    <td>{fmtNum(item.quantity)}</td>
                    <td className="materials-amount">{money.fmt(item.amount)}</td>
                  </tr>
                ))}
                <tr className="total-row"><td colSpan="3">Tổng cộng</td><td className="materials-amount">{money.fmt(result.total)}</td></tr>
              </Table>
              <p className="materials-disclaimer">Định mức và chi phí chỉ mang tính tham khảo, có thể thay đổi theo điều kiện thi công.</p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
