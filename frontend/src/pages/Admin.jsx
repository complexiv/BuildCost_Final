import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { FINISH, TYPE_LABEL, fmtNum } from '../format.js';
import { Alert, Field, PageHeader, Table } from '../components/ui.jsx';

// Bảng CRUD dùng chung cho admin
function Crud({ title, columns, fields, empty, load, create, update, remove }) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');

  const refresh = () => load().then(setRows).catch((e) => setError(e.message));
  useEffect(() => { refresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const reset = () => { setForm(empty); setEditId(null); };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try { editId ? await update(editId, form) : await create(form); reset(); await refresh(); }
    catch (ex) { setError(ex.message); }
  };

  const del = async (r) => {
    if (!window.confirm('Xóa mục này?')) return;
    try { await remove(r.id); await refresh(); } catch (ex) { setError(ex.message); }
  };

  return (
    <div className="stack">
      <form className="card stack" onSubmit={submit}>
        <h2>{editId ? `Sửa ${title}` : `Thêm ${title}`}</h2>
        <Alert>{error}</Alert>
        <div className="form-grid">
          {fields.map((fl) => (
            <Field key={fl.key} label={fl.label}>
              {fl.type === 'select' ? (
                <select value={form[fl.key]} onChange={set(fl.key)}>{fl.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              ) : fl.type === 'textarea' ? (
                <textarea rows="6" value={form[fl.key]} onChange={set(fl.key)} required={!fl.optional} />
              ) : (
                <input type={fl.type || 'text'} step={fl.step} value={form[fl.key]} onChange={set(fl.key)} required={!fl.optional} />
              )}
            </Field>
          ))}
        </div>
        <div className="inline">
          <button className="btn btn-primary">{editId ? 'Cập nhật' : 'Thêm'}</button>
          {editId && <button type="button" className="btn btn-secondary" onClick={reset}>Hủy</button>}
        </div>
      </form>
      <div className="card">
        <Table head={[...columns.map((c) => c.label), '']}>
          {rows.map((r) => (
            <tr key={r.id}>
              {columns.map((c) => <td key={c.key}>{c.render ? c.render(r) : r[c.key]}</td>)}
              <td className="actions">
                <button className="btn btn-secondary btn-sm" onClick={() => { setEditId(r.id); setForm(Object.fromEntries(fields.map((fl) => [fl.key, r[fl.key] ?? '']))); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Sửa</button>
                <button className="btn btn-danger btn-sm" onClick={() => del(r)}>Xóa</button>
              </td>
            </tr>
          ))}
        </Table>
      </div>
    </div>
  );
}

const finishOpts = Object.entries(FINISH);
const typeOpts = Object.entries(TYPE_LABEL);

const TABS = {
  prices: () => (
    <Crud
      title="đơn giá"
      empty={{ projectType: 'construction', buildingType: '', finishLevel: 'standard', pricePerM2: '' }}
      fields={[
        { key: 'projectType', label: 'Loại dự án', type: 'select', options: typeOpts },
        { key: 'buildingType', label: 'Loại công trình / hạng mục' },
        { key: 'finishLevel', label: 'Mức hoàn thiện', type: 'select', options: finishOpts },
        { key: 'pricePerM2', label: 'Đơn giá (VNĐ/m²)', type: 'number', step: '1000' },
      ]}
      columns={[
        { key: 'projectType', label: 'Loại', render: (r) => TYPE_LABEL[r.projectType] },
        { key: 'buildingType', label: 'Công trình' },
        { key: 'finishLevel', label: 'Hoàn thiện', render: (r) => FINISH[r.finishLevel] },
        { key: 'pricePerM2', label: 'Đơn giá/m²', render: (r) => fmtNum(r.pricePerM2) },
      ]}
      load={() => api.get('/unit-prices')}
      create={(f) => api.post('/unit-prices', { ...f, pricePerM2: Number(f.pricePerM2) })}
      update={(id, f) => api.put('/unit-prices/' + id, { ...f, pricePerM2: Number(f.pricePerM2) })}
      remove={(id) => api.del('/unit-prices/' + id)}
    />
  ),
  materials: () => (
    <Crud
      title="vật liệu"
      empty={{ name: '', unit: '', qtyPerM2: '', unitPrice: '' }}
      fields={[
        { key: 'name', label: 'Tên vật liệu' },
        { key: 'unit', label: 'Đơn vị' },
        { key: 'qtyPerM2', label: 'Định mức / m² sàn', type: 'number', step: '0.001' },
        { key: 'unitPrice', label: 'Đơn giá (VNĐ)', type: 'number', step: '100' },
      ]}
      columns={[
        { key: 'name', label: 'Vật liệu' }, { key: 'unit', label: 'Đơn vị' },
        { key: 'qtyPerM2', label: 'Định mức/m²' }, { key: 'unitPrice', label: 'Đơn giá', render: (r) => fmtNum(r.unitPrice) },
      ]}
      load={() => api.get('/materials')}
      create={(f) => api.post('/materials', { ...f, qtyPerM2: Number(f.qtyPerM2), unitPrice: Number(f.unitPrice) })}
      update={(id, f) => api.put('/materials/' + id, { ...f, qtyPerM2: Number(f.qtyPerM2), unitPrice: Number(f.unitPrice) })}
      remove={(id) => api.del('/materials/' + id)}
    />
  ),
  guides: () => (
    <Crud
      title="bài viết"
      empty={{ title: '', summary: '', category: '', imageUrl: '', content: '' }}
      fields={[
        { key: 'title', label: 'Tiêu đề' },
        { key: 'summary', label: 'Tóm tắt' },
        { key: 'category', label: 'Chuyên mục' },
        { key: 'imageUrl', label: 'URL ảnh (không bắt buộc)', optional: true },
        { key: 'content', label: 'Nội dung (cách đoạn bằng dòng trống)', type: 'textarea' },
      ]}
      columns={[{ key: 'title', label: 'Tiêu đề' }, { key: 'category', label: 'Chuyên mục' }]}
      load={() => api.get('/guides')}
      create={(f) => api.post('/guides', f)}
      update={(id, f) => api.put('/guides/' + id, f)}
      remove={(id) => api.del('/guides/' + id)}
    />
  ),
};

export default function Admin() {
  const [tab, setTab] = useState('prices');
  const Tab = TABS[tab];
  return (
    <>
      <PageHeader title="Admin" sub="Quản lý bảng đơn giá, vật liệu và bài hướng dẫn" />
      <div className="chips">
        {[['prices', 'Đơn giá'], ['materials', 'Vật liệu'], ['guides', 'Bài viết']].map(([k, l]) => (
          <button key={k} className={'chip' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      <Tab key={tab} />
    </>
  );
}
