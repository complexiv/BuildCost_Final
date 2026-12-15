import { useState } from 'react';
import { api } from '../api.js';
import { Alert, Field, PageHeader } from '../components/ui.jsx';

export default function Suppliers() {
  const [address, setAddress] = useState('');
  const [radius, setRadius] = useState('5000');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const search = async (event) => {
    event.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const query = new URLSearchParams({ address: address.trim(), radius });
      setResult(await api.get('/external/suppliers?' + query.toString()));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader title="Nhà cung cấp gần công trình" sub="Tìm cửa hàng vật liệu gần địa chỉ công trình bằng Geoapify Places." />
      <div className="supplier-layout">
        <form className="card stack supplier-search" onSubmit={search}>
          <h2>Nhập địa chỉ công trình</h2>
          <p className="small muted">Địa chỉ được định vị bằng Geoapify Geocoding. Kết quả cửa hàng phụ thuộc vào dữ liệu bản đồ.</p>
          <Field label="Địa chỉ, quận / huyện, tỉnh / thành phố">
            <input value={address} onChange={(event) => setAddress(event.target.value)} minLength="3" maxLength="200" required placeholder="Ví dụ: Quận 1, Thành phố Hồ Chí Minh" />
          </Field>
          <Field label="Bán kính tìm kiếm">
            <select value={radius} onChange={(event) => setRadius(event.target.value)}>
              <option value="1000">1 km</option>
              <option value="3000">3 km</option>
              <option value="5000">5 km</option>
            </select>
          </Field>
          <button className="btn btn-primary" disabled={loading}>{loading ? 'Đang tìm...' : 'Tìm nhà cung cấp'}</button>
        </form>
        <section className="supplier-results card stack" aria-live="polite">
          <Alert>{error}</Alert>
          {loading ? <p className="muted">Đang định vị và tìm cửa hàng quanh địa chỉ...</p> : !result ? (
            <div className="supplier-empty"><span aria-hidden="true">⌖</span><h2>Kết quả tìm kiếm sẽ hiển thị tại đây</h2><p className="muted small">Nhập địa chỉ công trình để bắt đầu tra cứu.</p></div>
          ) : (
            <>
              {!result.found ? (
                <div className="supplier-empty">
                  <h2>Không tìm thấy địa chỉ trên bản đồ</h2>
                  <p className="muted small">Thử nhập địa chỉ cụ thể hơn, bao gồm quận / huyện và tỉnh / thành phố.</p>
                </div>
              ) : (
                <>
                  <div className="supplier-result-heading">
                    <div><h2>{result.suppliers.length ? `${result.suppliers.length} địa điểm gần đây` : 'Chưa tìm thấy địa điểm'}</h2><p className="small muted">{result.location}</p></div>
                    <a className="link" href={result.searchMapUrl} target="_blank" rel="noreferrer">Xem khu vực trên bản đồ ↗</a>
                  </div>
                  {result.suppliers.length ? (
                    <div className="supplier-list">
                      {result.suppliers.map((supplier) => (
                        <article className="supplier-card" key={supplier.id}>
                          <div className="supplier-icon" aria-hidden="true">⌂</div>
                          <div className="supplier-copy">
                            <h3>{supplier.name}</h3>
                            <p className="small muted">{supplier.address || supplier.category}</p>
                            <span className="tag">{supplier.distanceKm.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} km · {supplier.category}</span>
                          </div>
                          <a className="btn btn-secondary btn-sm" href={supplier.mapUrl} target="_blank" rel="noreferrer">Chỉ đường</a>
                        </article>
                      ))}
                    </div>
                  ) : <p className="muted">Thử tăng bán kính tìm kiếm hoặc nhập một địa chỉ lân cận khác.</p>}
                  <p className="small muted supplier-credit">Dữ liệu địa điểm từ Geoapify và OpenStreetMap contributors · Địa điểm có thể chưa đầy đủ hoặc đã thay đổi.</p>
                </>
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}
