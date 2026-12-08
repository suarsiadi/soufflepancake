import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Search, LocateFixed, Clock3, Phone, Navigation, X, Upload, Plus, Minus, LoaderCircle } from 'lucide-react';
import api, { fileUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import MapView from '../components/MapView';

const districts = ['Taman Sari', 'Rangkui', 'Bukit Intan', 'Gerunggang', 'Gabek', 'Girimaya', 'Pangkal Balam'];
const money = (amount) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(amount) || 0);

function OrderModal({ outlet, userLocation, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [variant, setVariant] = useState(outlet.varian_unggulan);
  const [quantity, setQuantity] = useState(1);
  const [location, setLocation] = useState(userLocation);
  const [proof, setProof] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const getLocation = () => {
    if (!navigator.geolocation) {
      setError('Browser ini tidak mendukung geolokasi.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocation({ latitude: coords.latitude, longitude: coords.longitude });
        setError('');
      },
      () => setError('Lokasi tidak dapat diakses. Izinkan akses lokasi lalu coba lagi.'),
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!location || !proof) {
      setError('Lokasi GPS dan bukti transfer wajib dilengkapi.');
      return;
    }
    setBusy(true);
    setError('');
    const form = new FormData();
    form.append('id_outlet', outlet.id_outlet);
    form.append('varian_pesanan', variant);
    form.append('jumlah_porsi', String(quantity));
    form.append('userLat', String(location.latitude));
    form.append('userLng', String(location.longitude));
    form.append('bukti_transfer', proof);
    try {
      const { data } = await api.post('/orders', form);
      window.alert(`Pre-order berhasil dikirim. Total pembayaran: ${money(data.total_bayar)}.`);
      onClose();
      navigate('/my-orders');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Pesanan belum dapat dikirim. Coba kembali.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="order-heading">
        <div className="modal-heading">
          <div><span className="eyebrow">PRE-ORDER</span><h2 id="order-heading">Pesan pancake-mu</h2></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Tutup"><X /></button>
        </div>
        <p className="muted">{outlet.nama_outlet} · {money(outlet.harga_mulai)} / porsi</p>
        <form className="form-stack" onSubmit={submit}>
          <label>Varian
            <input value={variant} onChange={(event) => setVariant(event.target.value)} maxLength="150" required />
          </label>
          <div className="quantity-row">
            <span>Jumlah porsi</span>
            <div className="quantity-control">
              <button type="button" className="icon-button" onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus size={16} /></button>
              <strong>{quantity}</strong>
              <button type="button" className="icon-button" onClick={() => setQuantity(Math.min(100, quantity + 1))}><Plus size={16} /></button>
            </div>
          </div>
          <button type="button" className={`location-choice ${location ? 'location-ready' : ''}`} onClick={getLocation}>
            <LocateFixed size={18} /> {location ? 'Lokasi GPS siap digunakan' : 'Gunakan lokasi GPS untuk hitung ongkir'}
          </button>
          <label className="upload-field">
            <span><Upload size={17} /> Bukti transfer (JPG, PNG, WebP; maks. 8 MB)</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setProof(event.target.files?.[0] || null)} required />
            {proof && <small>{proof.name}</small>}
          </label>
          {error && <p className="form-error">{error}</p>}
          <button className="button button-full" disabled={busy}>
            {busy ? <><LoaderCircle className="spin" size={18} /> Mengirim...</> : 'Kirim Pre-Order'}
          </button>
        </form>
      </section>
    </div>
  );
}

export default function Home() {
  const [outlets, setOutlets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [district, setDistrict] = useState('');
  const [search, setSearch] = useState('');
  const [userLocation, setUserLocation] = useState(null);
  const [orderOutlet, setOrderOutlet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  const loadOutlets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (district) params.kecamatan = district;
      if (search.trim()) params.search = search.trim();
      if (userLocation) {
        params.userLat = userLocation.latitude;
        params.userLng = userLocation.longitude;
      }
      const { data } = await api.get('/outlets', { params });
      setOutlets(data);
      setSelected((current) => data.find((outlet) => outlet.id_outlet === current?.id_outlet) || data[0] || null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Outlet gagal dimuat. Pastikan API dan database aktif.');
    } finally {
      setLoading(false);
    }
  }, [district, search, userLocation]);

  useEffect(() => { loadOutlets(); }, [loadOutlets]);

  const nearMe = () => {
    if (!navigator.geolocation) {
      setError('Browser ini tidak mendukung geolokasi.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setUserLocation({ latitude: coords.latitude, longitude: coords.longitude }),
      () => setError('Lokasi tidak dapat diakses. Izinkan akses lokasi pada browser.'),
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const sortedOutlets = useMemo(() => outlets, [outlets]);
  const mapsLink = (outlet) => `https://www.google.com/maps/dir/?api=1&destination=${outlet.latitude},${outlet.longitude}`;
  const whatsappLink = (outlet) => `https://wa.me/${String(outlet.kontak_wa).replace(/\D/g, '')}`;

  return (
    <>
      <main className="explore-layout">
        <section className="map-panel">
          <div className="map-topline">
            <span className="live-dot" /> PETA OUTLET <span className="map-count">{outlets.length} lokasi</span>
          </div>
          <MapView outlets={sortedOutlets} selected={selected} onSelect={setSelected} userLocation={userLocation} />
          <div className="map-legend"><span className="legend-pin" /> Outlet Soufflé Pancake <span className="legend-blue" /> Lokasi kamu</div>
        </section>

        <section className="explore-sidebar">
          <div className="hero-copy">
            <span className="eyebrow">PANGKALPINANG · FRESH EVERY DAY</span>
            <h1>Fluffy on top.<br /><span>Happy all day.</span></h1>
            <p>Temukan pancake lembut favoritmu, langsung dari outlet terdekat.</p>
          </div>

          <div className="filter-panel">
            <label className="search-field">
              <Search size={18} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari outlet atau varian..." />
            </label>
            <div className="filter-row">
              <select aria-label="Filter kecamatan" value={district} onChange={(event) => setDistrict(event.target.value)}>
                <option value="">Semua kecamatan</option>
                {districts.map((name) => <option key={name}>{name}</option>)}
              </select>
              <button type="button" className={`gps-button ${userLocation ? 'gps-active' : ''}`} onClick={nearMe}>
                <LocateFixed size={17} /><span>Terdekat</span>
              </button>
            </div>
          </div>

          {error && <div className="notice notice-error">{error}</div>}
          <div className="results-heading"><h2>Outlet Pilihan</h2><span>{outlets.length} ditemukan</span></div>
          <div className="outlet-list">
            {loading ? <div className="empty-state"><LoaderCircle className="spin" /> Memuat outlet...</div> : null}
            {!loading && outlets.length === 0 && <div className="empty-state">Belum ada outlet sesuai pencarian.</div>}
            {!loading && outlets.map((outlet) => (
              <article key={outlet.id_outlet} className={`outlet-card ${selected?.id_outlet === outlet.id_outlet ? 'outlet-selected' : ''}`}
                onClick={() => setSelected(outlet)} onKeyDown={(event) => event.key === 'Enter' && setSelected(outlet)} tabIndex="0">
                <div className="outlet-photo">
                  {outlet.foto_url ? <img src={fileUrl(outlet.foto_url)} alt={outlet.nama_outlet} /> : <div className="photo-placeholder">SP</div>}
                  {outlet.jarak_km !== null && outlet.jarak_km !== undefined &&
                    <span className="distance-chip">{Number(outlet.jarak_km).toFixed(1)} km</span>}
                </div>
                <div className="outlet-info">
                  <div className="outlet-title-row"><span className="district-tag">{outlet.kecamatan}</span><span className="stock-tag">{outlet.stok_harian} tersedia</span></div>
                  <h3>{outlet.nama_outlet}</h3>
                  <p className="outlet-address"><MapPin size={14} />{outlet.alamat}</p>
                  <div className="outlet-meta"><span><Clock3 size={14} />{outlet.jam_operasional}</span><span>{outlet.varian_unggulan}</span></div>
                  <div className="outlet-actions">
                    <strong className="price">{money(outlet.harga_mulai)}<small> / porsi</small></strong>
                    <div className="action-links">
                      <a href={mapsLink(outlet)} target="_blank" rel="noreferrer" aria-label="Buka rute Google Maps" onClick={(event) => event.stopPropagation()}><Navigation size={16} /></a>
                      <a href={whatsappLink(outlet)} target="_blank" rel="noreferrer" aria-label="Hubungi WhatsApp" onClick={(event) => event.stopPropagation()}><Phone size={16} /></a>
                      <button type="button" className="button button-order" disabled={outlet.stok_harian < 1}
                        onClick={(event) => { event.stopPropagation(); if (!user) window.location.assign('/login'); else setOrderOutlet(outlet); }}>
                        Pre-Order
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
      {orderOutlet && <OrderModal outlet={orderOutlet} userLocation={userLocation} onClose={() => setOrderOutlet(null)} />}
    </>
  );
}
