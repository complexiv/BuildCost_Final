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
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setRes(await api.post('/materials/estimate', { area: Number(f.area), floors: Number(f.floors), wastePercent: Number(f.wastePercent) }));
    } catch (ex) { setError(ex.message); setRes(null); }
  };

  return (
    <>
      <PageHeader title="Material Estimator" sub="Ước tính khối lượng vật liệu cho công trình" />
      <div className="calc-grid">
        <form className="card stack" onSubmit={submit}>
          <h2>Thông số công trình</h2>
          <Field label="Diện tích sàn mỗi tầng (m²)"><input type="number" min="1" step="0.1" value={f.area} onChange={set('area')} required /></Field>
          <Field label="Số tầng"><input type="number" min="1" max="100" value={f.floors} onChange={set('floors')} required /></Field>
          <Field label="Hệ số hao hụt (%)"><input type="number" min="0" max="50" value={f.wastePercent} onChange={set('wastePercent')} required /></Field>
          <button className="btn btn-primary">Ước tính vật liệu</button>
        </form>
        <div className="card stack">
          <Alert>{error}</Alert>
          {!res ? <p className="muted">Kết quả sẽ hiển thị tại đây.</p> : (
            <>
              <h2>Danh sách vật liệu ước tính</h2>
              <p className="muted small">Tổng diện tích sàn: {fmtNum(res.totalArea)} m²</p>
              <Table head={['Vật liệu', 'Đơn vị', 'Số lượng', 'Thành tiền']}>
                {res.items.map((i) => (
                  <tr key={i.id}><td>{i.name}</td><td>{i.unit}</td><td>{fmtNum(i.quantity)}</td><td>{money.fmt(i.amount)}</td></tr>
                ))}
                <tr className="total-row"><td colSpan="3">Tổng cộng</td><td>{money.fmt(res.total)}</td></tr>
              </Table>
              <p className="small muted">Định mức mang tính tham khảo; admin có thể cập nhật theo bảng giá.</p>
            </>
          )}
        </div>
      </div>
    </>
  );
}
