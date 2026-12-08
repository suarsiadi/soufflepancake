import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Store, ClipboardCheck, Plus, Pencil, Trash2, Upload, MapPinned, LoaderCircle, ExternalLink } from 'lucide-react';
import api, { fileUrl } from '../api';
import MapView, { initialCenter } from '../components/MapView';

const districts = ['Taman Sari', 'Rangkui', 'Bukit Intan', 'Gerunggang', 'Gabek', 'Girimaya', 'Pangkal Balam'];
const money = (amount) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(amount) || 0);
const emptyOutlet = () => ({
  nama_outlet: '', kecamatan: districts[0], alamat: '', varian_unggulan: '',
  harga_mulai: '', jam_operasional: '10.00 - 22.00', stok_harian: '',
  kontak_wa: '', latitude: initialCenter[0], longitude: initialCenter[1]
});

function OutletEditor({ editing, onSaved, onCancel }) {
  const [values, setValues] = useState(editing ? { ...editing } : emptyOutlet());
  const [picked, setPicked] = useState(editing || null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const setField = (event) => setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  const pickCoordinate = (point) => {
    setValues((current) => ({ ...current, ...point }));
    setPicked(point);
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    form.set('latitude', values.latitude);
    form.set('longitude', values.longitude);
    try {
      if (editing) await api.put(`/outlets/${editing.id_outlet}`, form);
      else await api.post('/outlets', form);
      onSaved();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Outlet belum dapat disimpan.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="admin-editor" onSubmit={save}>
      <div className="editor-heading"><div><span className="eyebrow">{editing ? 'UPDATE OUTLET' : 'NEW LOCATION'}</span><h2>{editing ? 'Edit Outlet' : 'Tambah Outlet'}</h2></div>
        <button type="button" className="text-button" onClick={onCancel}>Tutup</button></div>
      <div className="editor-grid">
        <label>Nama outlet<input name="nama_outlet" maxLength="120" value={values.nama_outlet} onChange={setField} required /></label>
        <label>Kecamatan<select name="kecamatan" value={values.kecamatan} onChange={setField}>{districts.map((district) => <option key={district}>{district}</option>)}</select></label>
        <label>Varian unggulan<input name="varian_unggulan" maxLength="150" value={values.varian_unggulan} onChange={setField} required /></label>
        <label>Harga mulai (Rp)<input name="harga_mulai" type="number" min="0" value={values.harga_mulai} onChange={setField} required /></label>
        <label>Jam operasional<input name="jam_operasional" maxLength="50" value={values.jam_operasional} onChange={setField} required /></label>
        <label>Stok harian<input name="stok_harian" type="number" min="0" value={values.stok_harian} onChange={setField} required /></label>
        <label>Kontak WhatsApp<input name="kontak_wa" maxLength="20" value={values.kontak_wa} onChange={setField} placeholder="62812..." required /></label>
        <label>Foto outlet <span className="label-optional">(opsional)</span><span className="file-input"><Upload size={15} /><input type="file" name="foto" accept="image/jpeg,image/png,image/webp" /></span></label>
        <label className="editor-span">Alamat<textarea name="alamat" rows="2" value={values.alamat} onChange={setField} required /></label>
      </div>
      <div className="picker-heading"><MapPinned size={17} /><strong>Pilih lokasi outlet</strong><span>Klik titik pada peta untuk mengisi koordinat.</span></div>
      <div className="picker-map">
        <MapView picker selected={picked} onPick={pickCoordinate} />
      </div>
      <div className="coordinate-row">
        <label>Latitude<input type="number" step="any" name="latitude" value={values.latitude} onChange={setField} required /></label>
        <label>Longitude<input type="number" step="any" name="longitude" value={values.longitude} onChange={setField} required /></label>
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="editor-actions"><button type="button" className="button button-quiet" onClick={onCancel}>Batal</button>
        <button className="button" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan Outlet'}</button></div>
    </form>
  );
}

function statusClass(status) {
  if (status === 'Diproses') return 'status-processing';
  if (status === 'Selesai') return 'status-done';
  if (status === 'Ditolak') return 'status-rejected';
  return 'status-pending';
}

export default function Admin() {
  const [tab, setTab] = useState('analytics');
  const [summary, setSummary] = useState(null);
  const [outlets, setOutlets] = useState([]);
  const [orders, setOrders] = useState([]);
  const [editor, setEditor] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [summaryResponse, outletResponse, orderResponse] = await Promise.all([
        api.get('/orders/admin/summary'),
        api.get('/outlets'),
        api.get('/orders/admin/all')
      ]);
      setSummary(summaryResponse.data);
      setOutlets(outletResponse.data);
      setOrders(orderResponse.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Data dashboard gagal dimuat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const changeStatus = async (order, status_pesanan) => {
    setError('');
    try {
      await api.patch(`/orders/${order.id_order}/status`, { status_pesanan });
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Status pesanan gagal diperbarui.');
    }
  };

  const deleteOutlet = async (outlet) => {
    if (!window.confirm(`Hapus outlet "${outlet.nama_outlet}"?`)) return;
    setError('');
    try {
      await api.delete(`/outlets/${outlet.id_outlet}`);
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Outlet gagal dihapus.');
    }
  };

  return (
    <main className="content-page admin-page">
      <div className="page-heading">
        <div><span className="eyebrow">SOUFFLÉ PANCAKE · CONTROL ROOM</span><h1>Dashboard Admin</h1><p>Kelola outlet, pesanan, dan performa bisnis.</p></div>
        <div className="heading-stamp"><BarChart3 size={23} /></div>
      </div>
      <div className="admin-tabs">
        <button className={tab === 'analytics' ? 'tab-active' : ''} onClick={() => setTab('analytics')}><BarChart3 size={17} />Analitik & Keuangan</button>
        <button className={tab === 'outlets' ? 'tab-active' : ''} onClick={() => setTab('outlets')}><Store size={17} />Kelola Outlet <span>{outlets.length}</span></button>
        <button className={tab === 'orders' ? 'tab-active' : ''} onClick={() => setTab('orders')}><ClipboardCheck size={17} />Verifikasi Pesanan <span>{orders.filter((order) => order.status_pesanan === 'Menunggu Verifikasi').length}</span></button>
      </div>
      {error && <div className="notice notice-error">{error}</div>}
      {loading && <div className="loading-line"><LoaderCircle className="spin" /> Memuat data dashboard...</div>}

      {!loading && tab === 'analytics' && summary && (
        <section>
          <div className="kpi-grid">
            <article className="kpi-card"><span>TOTAL ORDER</span><strong>{Number(summary.total_order).toLocaleString('id-ID')}</strong><small>Seluruh pesanan terdaftar</small></article>
            <article className="kpi-card"><span>PENDAPATAN BRUTO</span><strong>{money(summary.pendapatan_bruto)}</strong><small>Nilai pesanan, tidak termasuk order ditolak</small></article>
            <article className="kpi-card"><span>PENDAPATAN BERSIH PRODUK</span><strong>{money(summary.pendapatan_bersih_produk)}</strong><small>Di luar biaya ongkir</small></article>
          </div>
          <section className="panel-section">
            <div className="section-title"><div><span className="eyebrow">BEST SELLERS</span><h2>Top Outlet</h2></div><Store size={20} /></div>
            {summary.top_outlets.length === 0 ? <p className="muted">Belum ada data outlet untuk ditampilkan.</p> : (
              <div className="top-outlets">{summary.top_outlets.map((outlet, index) => (
                <article key={outlet.id_outlet} className="top-outlet-row">
                  <span className="rank-number">0{index + 1}</span><strong>{outlet.nama_outlet}</strong>
                  <span>{outlet.total_order} order</span><b>{money(outlet.pendapatan_produk)}</b>
                </article>
              ))}</div>
            )}
          </section>
        </section>
      )}

      {!loading && tab === 'outlets' && (
        <section className="panel-section">
          <div className="section-title"><div><span className="eyebrow">OUTLET DIRECTORY</span><h2>Semua Outlet</h2></div>
            <button className="button" onClick={() => setEditor({ mode: 'create' })}><Plus size={17} />Tambah outlet</button></div>
          {editor && <OutletEditor key={editor.mode === 'edit' ? editor.outlet.id_outlet : 'create'}
            editing={editor.mode === 'edit' ? editor.outlet : null} onCancel={() => setEditor(null)}
            onSaved={() => { setEditor(null); loadData(); }} />}
          <div className="admin-outlet-grid">
            {outlets.map((outlet) => (
              <article className="admin-outlet-card" key={outlet.id_outlet}>
                {outlet.foto_url && <img src={fileUrl(outlet.foto_url)} alt={outlet.nama_outlet} />}
                <div><span className="district-tag">{outlet.kecamatan}</span><h3>{outlet.nama_outlet}</h3>
                  <p>{outlet.alamat}</p><small>{outlet.stok_harian} porsi · {money(outlet.harga_mulai)} mulai</small></div>
                <div className="card-tools"><button className="icon-button" aria-label="Edit outlet" onClick={() => setEditor({ mode: 'edit', outlet })}><Pencil size={16} /></button>
                  <button className="icon-button danger-icon" aria-label="Hapus outlet" onClick={() => deleteOutlet(outlet)}><Trash2 size={16} /></button></div>
              </article>
            ))}
            {outlets.length === 0 && <p className="muted">Belum ada outlet. Tambahkan lokasi pertama.</p>}
          </div>
        </section>
      )}

      {!loading && tab === 'orders' && (
        <section className="panel-section">
          <div className="section-title"><div><span className="eyebrow">INCOMING ORDERS</span><h2>Verifikasi Pesanan</h2></div><ClipboardCheck size={21} /></div>
          {orders.length === 0 ? <p className="muted">Belum ada pesanan masuk.</p> : (
            <div className="table-wrap">
              <table className="orders-table">
                <thead><tr><th>Pesanan</th><th>Pelanggan</th><th>Outlet</th><th>Pembayaran</th><th>Bukti</th><th>Status & aksi</th></tr></thead>
                <tbody>{orders.map((order) => (
                  <tr key={order.id_order}>
                    <td><strong>#{order.id_order} · {order.jumlah_porsi} porsi</strong><small>{order.varian_pesanan}</small><small>{new Date(order.created_at).toLocaleString('id-ID')}</small></td>
                    <td>{order.nama_lengkap}<small>{order.email}</small></td>
                    <td>{order.nama_outlet}</td>
                    <td><strong>{money(order.total_bayar)}</strong><small>Ongkir {money(order.ongkir)}</small></td>
                    <td><a href={fileUrl(order.bukti_transfer)} target="_blank" rel="noreferrer" className="proof-preview">
                      <img src={fileUrl(order.bukti_transfer)} alt={`Bukti transfer order ${order.id_order}`} /><ExternalLink size={14} /></a></td>
                    <td><span className={`status-pill ${statusClass(order.status_pesanan)}`}>{order.status_pesanan}</span>
                      <div className="status-actions">
                        {order.status_pesanan === 'Menunggu Verifikasi' && <>
                          <button onClick={() => changeStatus(order, 'Diproses')}>ACC</button>
                          <button className="reject-action" onClick={() => changeStatus(order, 'Ditolak')}>Tolak</button>
                        </>}
                        {order.status_pesanan === 'Diproses' && <button onClick={() => changeStatus(order, 'Selesai')}>Selesai</button>}
                      </div></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
