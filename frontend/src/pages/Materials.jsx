import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useMoney } from '../money.jsx';
import { fmtNum } from '../format.js';
import { Alert, Field, Table } from '../components/ui.jsx';

const FEATURES = [
  { icon: '01', title: 'Quy mô linh hoạt', text: 'Tính nhanh theo diện tích mỗi tầng và tổng số tầng của công trình.' },
  { icon: '02', title: 'Có dự phòng hao hụt', text: 'Chủ động cộng thêm tỷ lệ hao hụt để dự trù vật tư sát thực tế hơn.' },
  { icon: '03', title: 'Rõ khối lượng, chi phí', text: 'Xem số lượng từng vật liệu cùng tổng chi phí tham khảo trong một bảng.' },
];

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
    <div className="materials-page landing-page">
      <section className="landing-hero materials-landing-hero">
        <div className="landing-hero-copy">
          <span className="eyebrow"><span className="eyebrow-mark">✦</span> LẬP KẾ HOẠCH VẬT LIỆU</span>
          <h1>Chủ động dự trù vật liệu trước ngày khởi công.</h1>
          <p>Ước tính khối lượng và ngân sách tham khảo theo quy mô công trình, ngay từ những thông số cơ bản.</p>
          <div className="landing-actions">
            <a className="btn btn-primary" href="#materials-estimator">Bắt đầu ước tính <span aria-hidden="true">→</span></a>
            <Link className="btn btn-light" to="/">Về trang chủ</Link>
          </div>
          <p className="landing-disclaimer">Miễn phí · Nhanh chóng · Kết quả chỉ mang tính tham khảo</p>
        </div>
        <div className="landing-hero-art materials-hero-art" role="img" aria-label="Minh họa công trình và kế hoạch vật liệu">
          <div className="materials-hero-metric">
            <span className="materials-hero-metric-icon" aria-hidden="true">▦</span>
            <span><small>TỔNG DIỆN TÍCH SÀN</small><strong>{fmtNum(totalArea)} m²</strong></span>
          </div>
        </div>
      </section>

      <section className="materials-estimator" id="materials-estimator" aria-labelledby="materials-title">
        <div className="landing-section-heading materials-section-heading">
          <span className="eyebrow">CÔNG CỤ ƯỚC TÍNH</span>
          <h2 id="materials-title">Tính khối lượng vật liệu cho công trình</h2>
          <p>Điều chỉnh thông số bên dưới để nhận danh sách vật liệu và chi phí dự kiến.</p>
        </div>

        <div className="materials-estimator-grid">
          <form className="card materials-calculator" onSubmit={estimate} aria-busy={loading}>
            <div className="materials-card-heading">
              <span className="materials-card-icon" aria-hidden="true">01</span>
              <div><h3>Thông số công trình</h3><p className="small muted">Nhập quy mô và tỷ lệ dự phòng.</p></div>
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
                <h3>{loading ? 'Đang tính nhu cầu vật liệu' : 'Sẵn sàng cho bản dự trù của bạn?'}</h3>
                <p className="small muted">{loading ? 'Đang tính toán theo thông số công trình.' : 'Nhập thông tin công trình rồi bắt đầu ước tính để xem kết quả tại đây.'}</p>
              </div>
            ) : (
              <>
                <div className="materials-result-heading">
                  <div><span className="eyebrow">KẾT QUẢ ƯỚC TÍNH</span><h3>Danh sách vật liệu</h3></div>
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
      </section>

      <section className="landing-features materials-features" aria-labelledby="materials-features-title">
        <div className="landing-section-heading">
          <span className="eyebrow">DỄ DÙNG, DỄ THEO DÕI</span>
          <h2 id="materials-features-title">Một bước rõ ràng hơn cho kế hoạch xây dựng</h2>
        </div>
        <div className="feature-grid">
          {FEATURES.map((feature) => (
            <article className="feature-card" key={feature.title}>
              <span className="feature-icon">{feature.icon}</span>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
