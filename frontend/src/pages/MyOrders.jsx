import { useEffect, useState } from 'react';
import { Clock3, PackageCheck, ReceiptText } from 'lucide-react';
import api, { fileUrl } from '../api';

const money = (amount) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(amount) || 0);

function statusClass(status) {
  if (status === 'Diproses') return 'status-processing';
  if (status === 'Selesai') return 'status-done';
  if (status === 'Ditolak') return 'status-rejected';
  return 'status-pending';
}

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/orders/mine')
      .then(({ data }) => setOrders(data))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Riwayat pesanan gagal dimuat.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="content-page">
      <div className="page-heading">
        <div><span className="eyebrow">YOUR ORDER JOURNEY</span><h1>Pesanan Saya</h1><p>Pantau status pre-order dan detail pembayaranmu.</p></div>
        <div className="heading-stamp"><ReceiptText size={23} /></div>
      </div>
      {error && <div className="notice notice-error">{error}</div>}
      {loading && <div className="empty-state">Memuat riwayat...</div>}
      {!loading && !error && orders.length === 0 && (
        <div className="empty-panel"><PackageCheck size={38} /><h2>Belum ada pesanan</h2><p>Outlet pancake favoritmu menunggu untuk ditemukan.</p></div>
      )}
      <div className="orders-grid">
        {orders.map((order) => (
          <article className="order-card" key={order.id_order}>
            <div className="order-top">
              <div><span className="eyebrow">ORDER #{String(order.id_order).padStart(4, '0')}</span><h2>{order.nama_outlet}</h2><p>{order.kecamatan}</p></div>
              <span className={`status-pill ${statusClass(order.status_pesanan)}`}>{order.status_pesanan}</span>
            </div>
            <div className="order-detail-grid">
              <span>Varian<strong>{order.varian_pesanan}</strong></span>
              <span>Jumlah<strong>{order.jumlah_porsi} porsi</strong></span>
              <span>Jarak<strong>{Number(order.jarak_km).toFixed(2)} km</strong></span>
              <span>Ongkir<strong>{money(order.ongkir)}</strong></span>
            </div>
            <div className="order-bottom">
              <div><small>Total pembayaran</small><strong className="price">{money(order.total_bayar)}</strong></div>
              <a className="proof-link" href={fileUrl(order.bukti_transfer)} target="_blank" rel="noreferrer">Lihat bukti bayar</a>
            </div>
            <div className="order-date"><Clock3 size={14} />{new Date(order.created_at).toLocaleString('id-ID')}</div>
          </article>
        ))}
      </div>
    </main>
  );
}
