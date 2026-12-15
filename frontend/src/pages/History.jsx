import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useMoney } from '../money.jsx';
import { FINISH, TYPE_LABEL, fmtDate, fmtNum } from '../format.js';
import { Alert, Field, Modal, PageHeader, Table } from '../components/ui.jsx';

export default function History() {
  const money = useMoney();
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [edit, setEdit] = useState(null);   // dự án đang sửa
  const [detail, setDetail] = useState(null); // dự án đang xem

  const load = () => api.get('/projects').then(setRows).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const remove = async (p) => {
    if (!window.confirm(`Xóa dự án "${p.name}"?`)) return;
    try { await api.del('/projects/' + p.id); load(); } catch (e) { setError(e.message); }
  };

  const openDetail = async (p) => {
    try { setDetail(await api.get('/projects/' + p.id)); } catch (e) { setError(e.message); }
  };

  const shown = rows.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader title="Project History" sub="Các dự án và dự toán đã lưu" />
      <Alert>{error}</Alert>
      <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên dự án..." />
      <div className="card">
        {shown.length === 0 ? <p className="muted">Chưa có dự án phù hợp.</p> : (
          <Table head={['Tên dự án', 'Loại', 'Diện tích', 'Chi phí ước tính', 'Ngày tạo', '']}>
            {shown.map((p) => (
              <tr key={p.id}>
                <td><button className="link" onClick={() => openDetail(p)}>{p.name}</button></td>
                <td>{TYPE_LABEL[p.projectType]}</td>
                <td>{fmtNum(p.area)} m²{p.projectType === 'construction' ? `, ${p.floors} tầng` : ''}</td>
                <td>{money.range(p.totalMin, p.totalMax)}</td>
                <td>{fmtDate(p.createdAt)}</td>
                <td className="actions">
                  <button className="btn btn-secondary btn-sm" onClick={() => setEdit({ ...p })}>Sửa</button>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(p)}>Xóa</button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </div>

      {edit && <EditModal project={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
      {detail && (
        <Modal title={detail.name} onClose={() => setDetail(null)}>
          <p className="muted small">{TYPE_LABEL[detail.projectType]} · {detail.buildingType} · {FINISH[detail.finishLevel]} · {detail.regionName}</p>
          {detail.notes && <p>{detail.notes}</p>}
          <h3>Lịch sử dự toán</h3>
          {detail.estimates.map((e) => (
            <div key={e.id} className="estimate-block">
              <strong>{money.range(e.totalMin, e.totalMax)}</strong> <span className="small muted">({fmtDate(e.createdAt)})</span>
              <ul className="breakdown">
                {e.breakdown.map((b) => <li key={b.category}><span>{b.category}</span><span>{money.fmt(b.amount)}</span></li>)}
              </ul>
            </div>
          ))}
          <button className="btn btn-secondary" onClick={() => setDetail(null)}>Đóng</button>
        </Modal>
      )}
    </>
  );
}

function EditModal({ project, onClose, onSaved }) {
  const [f, setF] = useState({
    name: project.name, notes: project.notes || '', area: project.area,
    floors: project.floors, finishLevel: project.finishLevel,
  });
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const isC = project.projectType === 'construction';

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      // Chỉ gửi trường thay đổi để backend không tạo dự toán mới khi chỉ đổi tên/ghi chú
      const body = { name: f.name, notes: f.notes };
      if (Number(f.area) !== Number(project.area)) body.area = Number(f.area);
      if (f.finishLevel !== project.finishLevel) body.finishLevel = f.finishLevel;
      if (isC && Number(f.floors) !== Number(project.floors)) body.floors = Number(f.floors);
      await api.put('/projects/' + project.id, body);
      onSaved();
    } catch (ex) { setError(ex.message); }
  };

  return (
    <Modal title="Sửa dự án" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <Alert>{error}</Alert>
        <Field label="Tên dự án"><input value={f.name} onChange={set('name')} required /></Field>
        <Field label="Diện tích (m²)"><input type="number" min="1" step="0.1" value={f.area} onChange={set('area')} required /></Field>
        {isC && <Field label="Số tầng"><input type="number" min="1" value={f.floors} onChange={set('floors')} required /></Field>}
        <Field label="Mức hoàn thiện">
          <select value={f.finishLevel} onChange={set('finishLevel')}>
            {Object.entries(FINISH).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Ghi chú"><textarea rows="3" value={f.notes} onChange={set('notes')} /></Field>
        <p className="small muted">Thay đổi diện tích, tầng hoặc mức hoàn thiện sẽ tạo một dự toán mới.</p>
        <div className="inline">
          <button className="btn btn-primary">Lưu</button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
        </div>
      </form>
    </Modal>
  );
}
