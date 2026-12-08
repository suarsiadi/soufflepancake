import { Link, NavLink, useNavigate } from 'react-router-dom';
import { MapPin, LogOut, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const logout = () => {
    signOut();
    navigate('/');
  };

  return (
    <header className="topbar">
      <Link to="/" className="brand">
        <span className="brand-icon"><MapPin size={19} /></span>
        <span>Soufflé <b>Pancake</b></span>
      </Link>
      <nav className="nav-links">
        <NavLink to="/" end>Eksplorasi</NavLink>
        {user && user.role === 'user' && <NavLink to="/my-orders">Pesanan Saya</NavLink>}
        {user && user.role === 'admin' && <NavLink to="/admin">Dashboard Admin</NavLink>}
      </nav>
      <div className="nav-account">
        {user ? (
          <>
            <span className="user-greeting">Hai, {user.nama_lengkap.split(' ')[0]}</span>
            <button type="button" className="icon-button" onClick={logout} aria-label="Keluar"><LogOut size={18} /></button>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-login">Masuk</Link>
            <Link to="/register" className="button button-small">Daftar <ShoppingBag size={15} /></Link>
          </>
        )}
      </div>
    </header>
  );
}
