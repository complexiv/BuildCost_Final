import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useMoney } from '../money.jsx';
import { FINISH } from '../format.js';
import EstimatorHeader from '../components/EstimatorHeader.jsx';
import { Alert, Field, Table } from '../components/ui.jsx';

const COST_CATEGORY_LABELS = {
  Foundation: 'Móng nhà',
  Structure: 'Kết cấu khung',
  Roofing: 'Mái nhà',
  Finishing: 'Hoàn thiện',
  Other: 'Hạng mục khác',
  Demolition: 'Tháo dỡ',
  'Plumbing & electrical': 'Điện nước',
  Materials: 'Vật liệu',
  Labor: 'Nhân công',
};

export default function Calculator({ type }) {
  const isC = type === 'construction';
  const money = useMoney();
  const { user } = useAuth();
  const [prices, setPrices] = useState([]);
  const [regions, setRegions] = useState([]);
  const [f, setF] = useState({ buildingType: '', finishLevel: 'standard', regionId: '', area: 100, floors: 3 });
  const [details, setDetails] = useState({ bedrooms: 3, bathrooms: 2, garages: 1, zip: '', notes: '', landscaping: false });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);
  const [addr, setAddr] = useState('');
  const [geoMsg, setGeoMsg] = useState('');
  const [geoError, setGeoError] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/unit-prices?type=' + type), api.get('/regions')])
      .then(([p, r]) => {
        if (!active) return;
        setPrices(p);
        setRegions(r);
        setF((current) => ({
          ...current,
          buildingType: p[0]?.buildingType || '',
          regionId: current.regionId || r[0]?.id || '',
        }));
      })
      .catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [type]);

  const types = [...new Set(prices.map((p) => p.buildingType))];
  const updateForm = (key, value) => {
    setF((current) => ({ ...current, [key]: value }));
    setResult(null);
    setSaved(false);
  };
  const updateDetail = (key, value) => {
    setDetails((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };
  const set = (key) => (event) => updateForm(key, event.target.value);
  const notes = [
    details.bedrooms && `Phòng ngủ: ${details.bedrooms}`,
    details.bathrooms && `Phòng tắm: ${details.bathrooms}`,
    details.garages && `Chỗ để xe: ${details.garages}`,
    details.zip && `Mã bưu chính: ${details.zip}`,
    addr && `Địa chỉ tham khảo: ${addr}`,
    details.landscaping && 'Có tính đến cảnh quan sân vườn',
    details.notes.trim(),
  ].filter(Boolean).join('\n');
  const payload = () => ({
    type,
    buildingType: f.buildingType,
    finishLevel: f.finishLevel,
    regionId: Number(f.regionId),
    area: Number(f.area),
    floors: isC ? Number(f.floors) : 1,
  });

  const calc = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    setSaved(false);
    try { setResult(await api.post('/estimates/preview', payload())); }
    catch (ex) { setError(ex.message); setResult(null); }
    finally { setBusy(false); }
  };

  const save = async () => {
    setError('');
    if (!name.trim()) return setError('Vui lòng đặt tên dự án trước khi lưu');
    try {
      await api.post('/projects', { ...payload(), name, notes });
      setSaved(true);
    } catch (ex) { setError(ex.message); }
  };

  const findRegion = async () => {
    const query = addr.trim();
    if (query.length < 3) {
      setGeoError(true);
      setGeoMsg('Nhập địa chỉ có ít nhất 3 ký tự.');
      return;
    }

    setGeoMsg('');
    setGeoError(false);
    setGeoLoading(true);
    try {
      const geo = await api.get('/external/geo?q=' + encodeURIComponent(query));
      if (!geo.found) {
        setGeoMsg('Không tìm thấy địa chỉ. Hãy thử nhập cụ thể hơn hoặc chọn tỉnh/thành thủ công.');
        return;
      }
      if (geo.regionId) {
        updateForm('regionId', geo.regionId);
        setGeoMsg('Đã chọn khu vực theo: ' + geo.displayName);
      } else {
        setGeoError(true);
        setGeoMsg('Đã tìm thấy địa chỉ nhưng chưa đối chiếu được tỉnh/thành. Vui lòng chọn thủ công.');
      }
    } catch (ex) {
      setGeoError(true);
      setGeoMsg(`Không thể tìm khu vực tự động (${ex.message}). Bạn vẫn có thể chọn tỉnh/thành trong danh sách.`);
    } finally {
      setGeoLoading(false);
    }
  };

  return (
    <div className="estimator-page">
      <EstimatorHeader
        active={type}
        title={isC ? 'Ước tính chi phí xây nhà, bắt đầu từ kế hoạch của bạn' : 'Ước tính chi phí cải tạo nhà'}
        description="Khám phá dự toán sơ bộ theo diện tích, mức hoàn thiện và khu vực. Điều chỉnh thông tin để lên kế hoạch phù hợp."
      />

      <div className="estimator-layout">
        <form className="estimate-form card" onSubmit={calc}>
          <div className="form-section project-section">
            <div className="section-heading">
              <span className="section-icon">01</span>
              <div><h2>Dự án của bạn</h2><p className="muted small">Bắt đầu bằng một vài thông tin cơ bản</p></div>
            </div>
            <Field label="Tên dự án (tuỳ chọn)">
              <input value={name} onChange={(event) => { setName(event.target.value); setSaved(false); }} placeholder="Ví dụ: Nhà mới của gia đình" />
            </Field>
            <Field label={isC ? 'Loại công trình' : 'Hạng mục cải tạo'}>
              <select value={f.buildingType} onChange={set('buildingType')} required disabled={loading}>
                {types.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
          </div>

          <div className="form-section">
            <div className="section-heading">
              <span className="section-icon">02</span>
              <div><h2>Mức hoàn thiện</h2><p className="muted small">Chọn chất lượng vật liệu dự kiến</p></div>
            </div>
            <div className="quality-options">
              {Object.entries(FINISH).map(([key, label], index) => (
                <button type="button" key={key} className={'quality-option' + (f.finishLevel === key ? ' selected' : '')} onClick={() => updateForm('finishLevel', key)}>
                  <span className="quality-stars">{'✦'.repeat(index + 1)}</span>
                  <strong>{label}</strong>
                  <span>{['Tiết kiệm', 'Phổ biến', 'Cao cấp'][index]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="form-section">
            <div className="section-heading">
              <span className="section-icon">03</span>
              <div><h2>Quy mô công trình</h2><p className="muted small">{isC ? 'Diện tích tính theo mỗi tầng' : 'Tổng diện tích cần cải tạo'}</p></div>
            </div>
            <div className="area-heading">
              <label htmlFor="area-slider">{isC ? 'Diện tích sàn mỗi tầng' : 'Tổng diện tích'}</label>
              <div className="area-value"><input aria-label={isC ? 'Diện tích sàn (m²)' : 'Tổng diện tích (m²)'} type="number" min="1" max="100000" step="1" value={f.area} onChange={set('area')} required /><span>m²</span></div>
            </div>
            <input id="area-slider" className="area-slider" type="range" min="20" max="2000" step="10" value={Math.min(2000, Math.max(20, Number(f.area) || 20))} onChange={set('area')} />
            <div className="range-labels"><span>20 m²</span><span>2.000 m²</span></div>
            <div className="detail-grid">
              {isC && <Field label="Số tầng">
                <select value={f.floors} onChange={set('floors')}>{Array.from({ length: 10 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1} tầng</option>)}</select>
              </Field>}
              <Field label="Phòng ngủ">
                <select value={details.bedrooms} onChange={(event) => updateDetail('bedrooms', event.target.value)}>{Array.from({ length: 8 }, (_, index) => <option key={index} value={index}>{index === 0 ? 'Không có' : `${index} phòng`}</option>)}</select>
              </Field>
              <Field label="Phòng tắm">
                <select value={details.bathrooms} onChange={(event) => updateDetail('bathrooms', event.target.value)}>{Array.from({ length: 6 }, (_, index) => <option key={index} value={index}>{index === 0 ? 'Không có' : `${index} phòng`}</option>)}</select>
              </Field>
              <Field label="Chỗ để xe">
                <select value={details.garages} onChange={(event) => updateDetail('garages', event.target.value)}>{Array.from({ length: 5 }, (_, index) => <option key={index} value={index}>{index === 0 ? 'Không có' : `${index} chỗ`}</option>)}</select>
              </Field>
            </div>
          </div>

          <div className="form-section">
            <div className="section-heading">
              <span className="section-icon">04</span>
              <div><h2>Vị trí xây dựng</h2><p className="muted small">Đơn giá thay đổi theo khu vực</p></div>
            </div>
            <div className="detail-grid location-grid">
              <Field label="Tỉnh / thành phố">
                <select value={f.regionId} onChange={set('regionId')} required disabled={loading}>
                  {regions.map((region) => <option key={region.id} value={region.id}>{region.name}</option>)}
                </select>
              </Field>
              <Field label="Mã bưu chính (tuỳ chọn)">
                <input inputMode="numeric" value={details.zip} onChange={(event) => updateDetail('zip', event.target.value)} placeholder="Nhập mã bưu chính" />
              </Field>
            </div>
            <div className="location-search">
              <input value={addr} onChange={(event) => { setAddr(event.target.value); setGeoMsg(''); setGeoError(false); }} placeholder="Nhập địa chỉ để tìm khu vực gần nhất" aria-label="Địa chỉ công trình" />
              <button type="button" className="btn btn-secondary" onClick={findRegion} disabled={geoLoading || addr.trim().length < 3}>
                {geoLoading ? 'Đang tìm...' : 'Tìm khu vực'}
              </button>
            </div>
            {geoMsg && <p className={`small geo-message${geoError ? ' error' : ''}`} role={geoError ? 'alert' : 'status'}>{geoMsg}</p>}
          </div>

          <div className="form-section extras-section">
            <div className="section-heading">
              <span className="section-icon">05</span>
              <div><h2>Chi tiết bổ sung</h2><p className="muted small">Lưu kèm với dự án để tiện tham khảo</p></div>
            </div>
            <label className="check-option">
              <input type="checkbox" checked={details.landscaping} onChange={(event) => updateDetail('landscaping', event.target.checked)} />
              <span className="check-custom" />
              <span><strong>Tính đến cảnh quan sân vườn</strong><small>Ghi nhận yêu cầu này trong ghi chú dự án</small></span>
            </label>
            <Field label="Ghi chú thêm">
              <textarea rows="3" value={details.notes} onChange={(event) => updateDetail('notes', event.target.value)} placeholder="Yêu cầu đặc biệt hoặc mong muốn của bạn..." />
            </Field>
            <p className="small muted estimate-disclaimer">Phòng ngủ, phòng tắm, chỗ để xe và cảnh quan được lưu làm ghi chú; dự toán hiện dựa trên diện tích, số tầng, mức hoàn thiện và khu vực.</p>
          </div>

          <Alert>{error}</Alert>
          <button className="btn btn-primary calculate-button" disabled={busy || loading || !types.length || !regions.length}>
            {busy ? 'Đang tính dự toán...' : 'Tính chi phí xây dựng'} <span aria-hidden="true">→</span>
          </button>
          <p className="form-footnote">Miễn phí · Không cần thanh toán · Kết quả chỉ mang tính tham khảo</p>
        </form>

        <aside className="estimate-result">
          <div className="result-card card" id="estimate-result">
            <div className="result-heading">
              <span className="result-kicker">DỰ TOÁN CỦA BẠN</span>
              <span className="result-status"><span /> Ước tính</span>
            </div>
            {!result ? (
              <div className="empty-result">
                <div className="empty-illustration"><span>⌂</span><i /><b /></div>
                <h2>Sẵn sàng lên kế hoạch?</h2>
                <p>Điền thông tin công trình để xem khoảng chi phí ước tính và bảng phân bổ theo hạng mục.</p>
                <div className="empty-points"><span>✓ Theo khu vực</span><span>✓ Phân tích từng hạng mục</span><span>✓ Lưu dự án miễn phí</span></div>
              </div>
            ) : (
              <div className="result-content">
                <span className="muted small">Khoảng chi phí dự kiến</span>
                <div className="big-number">{money.range(result.totalMin, result.totalMax)}</div>
                <p className="small muted">Dựa trên {Number(f.area).toLocaleString('vi-VN')} m²{isC ? ` × ${f.floors} tầng` : ' tổng diện tích'}, mức hoàn thiện {FINISH[f.finishLevel]}.</p>
                <div className="result-metrics">
                  <div><span>Diện tích tính toán</span><strong>{(Number(f.area) * (isC ? Number(f.floors) : 1)).toLocaleString('vi-VN')} m²</strong></div>
                  <div><span>Chi phí tham khảo / m²</span><strong>{money.range(result.totalMin / (Number(f.area) * (isC ? Number(f.floors) : 1)), result.totalMax / (Number(f.area) * (isC ? Number(f.floors) : 1)))}</strong></div>
                </div>
                <div className="result-divider" />
                <h3>Phân bổ chi phí</h3>
                <Table head={['Hạng mục', 'Ước tính']}>
                  {result.breakdown.map((item) => (
                    <tr key={item.category}><td>{COST_CATEGORY_LABELS[item.category] || item.category}</td><td>{money.fmt(item.amount)}</td></tr>
                  ))}
                </Table>
                <p className="small muted result-note">Đơn giá cơ sở {money.fmt(result.pricePerM2)}/m²; tổng dự toán đã tính hệ số khu vực. Cơ cấu hạng mục và đơn giá là dữ liệu tham khảo, không phải báo giá chính thức.</p>
                {user ? (
                  <>
                    <button className="btn btn-dark save-button" onClick={save} disabled={saved}>{saved ? 'Đã lưu dự án' : 'Lưu dự án'}</button>
                    {saved && <Alert kind="success">Đã lưu thành công. <Link to="/history">Xem dự án của bạn</Link>.</Alert>}
                  </>
                ) : <Link className="btn btn-dark save-button" to="/login">Đăng nhập để lưu dự án</Link>}
              </div>
            )}
          </div>
          <div className="trust-card"><span className="trust-icon">✓</span><p><strong>Ước tính minh bạch</strong><br />Dễ dàng điều chỉnh thông tin và tính lại bất cứ lúc nào.</p></div>
        </aside>
      </div>

      <section className="estimate-explainer" aria-labelledby="estimate-explainer-title">
        <div className="explainer-intro">
          <span className="eyebrow">HIỂU RÕ CON SỐ DỰ TOÁN</span>
          <h2 id="estimate-explainer-title">Lập ngân sách xây nhà, bắt đầu từ những yếu tố quan trọng</h2>
          <p>BuildCost giúp bạn hình dung ngân sách ban đầu trước khi trao đổi với kiến trúc sư hoặc nhà thầu. Hãy xem kết quả như một điểm khởi đầu để đặt câu hỏi và so sánh phương án.</p>
        </div>
        <div className="explainer-grid">
          <article className="explainer-card">
            <span className="explainer-number">01</span>
            <h3>Dự toán được tính như thế nào?</h3>
            <p>{isC ? 'Chi phí xây mới dựa trên diện tích mỗi tầng, số tầng, loại công trình, mức hoàn thiện và khu vực.' : 'Chi phí cải tạo dựa trên diện tích, loại hạng mục, mức hoàn thiện và khu vực bạn chọn.'}</p>
            <div className="formula">{isC ? 'Đơn giá × diện tích × số tầng × hệ số khu vực' : 'Đơn giá × diện tích × hệ số khu vực'}</div>
            <p className="small muted">Khoảng dự toán hiện thể hiện mức thấp hơn 10% và cao hơn 20% so với giá trị cơ sở.</p>
          </article>
          <article className="explainer-card">
            <span className="explainer-number">02</span>
            <h3>Những yếu tố làm thay đổi chi phí</h3>
            <ul>
              <li>Vị trí, điều kiện mặt bằng và khả năng vận chuyển vật liệu.</li>
              <li>Diện tích, số tầng, loại công trình và mức hoàn thiện.</li>
              <li>Thiết kế, chất lượng vật liệu, nhân công và thời điểm thi công.</li>
            </ul>
          </article>
          <article className="explainer-card">
            <span className="explainer-number">03</span>
            <h3>Đọc bảng phân bổ chi phí</h3>
            <p>{isC ? 'Bảng chia dự toán tham khảo thành móng, kết cấu khung, mái, hoàn thiện và các hạng mục khác.' : 'Bảng chia dự toán tham khảo thành tháo dỡ, điện nước, vật liệu, nhân công và các hạng mục khác.'}</p>
            <p className="small muted">Tỷ trọng là mô hình tham khảo, không thay thế bảng khối lượng hoặc dự toán bóc tách theo bản vẽ.</p>
          </article>
        </div>
        <div className="estimate-scope">
          <div>
            <span className="scope-label">CÔNG CỤ NÀY PHÙ HỢP ĐỂ</span>
            <p><strong>Lên ngân sách sơ bộ và so sánh phương án.</strong> Bạn có thể điều chỉnh dữ liệu đầu vào, lưu dự án và dùng kết quả để chuẩn bị trao đổi với đơn vị thi công.</p>
          </div>
          <div>
            <span className="scope-label">CẦN XÁC NHẬN RIÊNG</span>
            <p>Chi phí đất, thiết kế, giấy phép, thuế, nội thất rời, điều kiện nền móng đặc biệt và các khoản chưa nêu trong báo giá cần được xác nhận trực tiếp.</p>
          </div>
        </div>
        <div className="estimate-faq">
          <div className="faq-heading">
            <span className="eyebrow">CÂU HỎI THƯỜNG GẶP</span>
            <h2>Trước khi bắt đầu xây dựng</h2>
          </div>
          <details>
            <summary>Dự toán trên BuildCost có phải báo giá nhà thầu không?</summary>
            <p>Không. Đây là khoảng ước tính để lập kế hoạch ban đầu dựa trên thông tin bạn nhập và đơn giá tham khảo được quản trị trên hệ thống. Hãy yêu cầu nhà thầu cung cấp báo giá chi tiết theo bản vẽ và điều kiện thực tế.</p>
          </details>
          <details>
            <summary>Diện tích và số tầng được tính như thế nào?</summary>
            <p>{isC ? 'Nhập diện tích sàn của một tầng và số tầng dự kiến; hệ thống nhân hai giá trị này để ước tính tổng diện tích xây dựng.' : 'Nhập tổng diện tích khu vực dự kiến cải tạo; công cụ cải tạo không nhân thêm số tầng.'}</p>
          </details>
          <details>
            <summary>Tại sao chi phí thực tế có thể khác kết quả?</summary>
            <p>Đơn giá vật liệu và nhân công thay đổi theo thời gian, khu vực, thiết kế, điều kiện thi công và phạm vi hợp đồng. Các hạng mục đặc biệt có thể chưa được phản ánh trong mô hình tham khảo.</p>
          </details>
          <details>
            <summary>Làm sao để có dự toán chính xác hơn?</summary>
            <p>Chuẩn bị bản vẽ, thống nhất phạm vi công việc và cấp vật liệu, sau đó xin báo giá bóc tách khối lượng từ nhiều nhà thầu. Đối chiếu rõ các khoản đã bao gồm, chưa bao gồm và điều kiện phát sinh.</p>
          </details>
        </div>
        <p className="estimate-legal">Thông tin trên chỉ phục vụ tham khảo, không phải tư vấn kỹ thuật, cam kết chi phí hay báo giá thi công. Vui lòng xác minh đơn giá tại địa phương với chuyên gia đủ năng lực trước khi đưa ra quyết định.</p>
      </section>
      <footer className="estimator-footer">© BuildCost · Công cụ dự toán tham khảo cho kế hoạch xây dựng và cải tạo nhà ở</footer>
    </div>
  );
}
