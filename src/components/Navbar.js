import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../supabaseClient';

export default function Navbar() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  if (!user) {
    return (
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm">
        <div className="container">
          <Link className="navbar-brand fw-bold" to="/">
            <i className="bi bi-heart-pulse me-2"></i>
            Rural Health
          </Link>
          <div className="navbar-nav">
            <Link className="nav-link text-white" to="/login">
              <i className="bi bi-box-arrow-in-right me-1"></i>Login
            </Link>
            <Link className="nav-link text-white" to="/signup">
              <i className="bi bi-person-plus me-1"></i>Signup
            </Link>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm sticky-top">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/">
          <i className="bi bi-heart-pulse me-2"></i>
          Rural Health
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
          aria-controls="navbarNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            {profile?.role === 'doctor' && (
              <>
                <li className="nav-item">
                  <Link className="nav-link" to="/doctor/dashboard">
                    <i className="bi bi-calendar-check me-1"></i>Appointments
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link" to="/doctor/messages">
                    <i className="bi bi-chat-dots me-1"></i>Messages
                  </Link>
                </li>
              </>
            )}
            {profile?.role === 'patient' && (
              <>
                <li className="nav-item">
                  <Link className="nav-link" to="/patient/dashboard">
                    <i className="bi bi-speedometer2 me-1"></i>Dashboard
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link" to="/patient/messages">
                    <i className="bi bi-chat-dots me-1"></i>Messages
                  </Link>
                </li>
              </>
            )}
            {profile?.role === 'admin' && (
              <li className="nav-item">
                <Link className="nav-link" to="/admin/dashboard">
                  <i className="bi bi-shield-lock me-1"></i>Admin Panel
                </Link>
              </li>
            )}
          </ul>
          <div className="d-flex align-items-center">
            <span className="text-white me-3">
              <i className="bi bi-person-circle me-1"></i>
              {profile?.full_name || user.email}
            </span>
            <button
              className="btn btn-outline-light btn-sm"
              onClick={handleLogout}
            >
              <i className="bi bi-box-arrow-right me-1"></i>Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}