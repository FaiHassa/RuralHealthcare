import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate, Link } from 'react-router-dom';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('patient');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [region, setRegion] = useState('');
  const [village, setVillage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const somaliRegions = [
    'Awdal', 'Bakool', 'Banaadir', 'Bari', 'Bay', 'Galguduud',
    'Gedo', 'Hiiraan', 'Jubbada Dhexe', 'Jubbada Hoose', 'Mudug',
    'Nugaal', 'Sanaag', 'Shabeellaha Dhexe', 'Shabeellaha Hoose',
    'Sool', 'Togdheer', 'Woqooyi Galbeed'
  ];

  const handleSignup = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone,
          region,
          village,
          role, // send role so the trigger can use it
        },
      },
    });

    if (error) {
      alert(error.message);
    } else {
      navigate('/login', { state: { message: 'Signup successful! Please log in.' } });
    }
    setLoading(false);
  };

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <div className="card shadow-lg border-0 rounded-4">
            <div className="card-body p-4 p-lg-5">
              <div className="text-center mb-4">
                <i className="bi bi-person-plus text-primary" style={{ fontSize: '3rem' }}></i>
                <h2 className="fw-bold mt-3">Create an Account</h2>
                <p className="text-muted">Join Rural Health today</p>
              </div>

              <form onSubmit={handleSignup}>
                {/* Full Name */}
                <div className="mb-3">
                  <label htmlFor="fullName" className="form-label fw-medium">
                    <i className="bi bi-person me-1"></i>Full Name
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-lg rounded-pill"
                    id="fullName"
                    placeholder="Enter your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                {/* Email */}
                <div className="mb-3">
                  <label htmlFor="email" className="form-label fw-medium">
                    <i className="bi bi-envelope me-1"></i>Email
                  </label>
                  <input
                    type="email"
                    className="form-control form-control-lg rounded-pill"
                    id="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                {/* Phone */}
                <div className="mb-3">
                  <label htmlFor="phone" className="form-label fw-medium">
                    <i className="bi bi-telephone me-1"></i>Phone Number
                  </label>
                  <input
                    type="tel"
                    className="form-control form-control-lg rounded-pill"
                    id="phone"
                    placeholder="+252 XX XXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>

                {/* Region */}
                <div className="mb-3">
                  <label htmlFor="region" className="form-label fw-medium">
                    <i className="bi bi-geo-alt me-1"></i>Region
                  </label>
                  <select
                    className="form-select form-select-lg rounded-pill"
                    id="region"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    required
                  >
                    <option value="">Select a region</option>
                    {somaliRegions.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                {/* Village */}
                <div className="mb-3">
                  <label htmlFor="village" className="form-label fw-medium">
                    <i className="bi bi-map me-1"></i>Village / Town
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-lg rounded-pill"
                    id="village"
                    placeholder="Enter your village or town"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    required
                  />
                </div>

                {/* Role */}
                <div className="mb-3">
                  <label htmlFor="role" className="form-label fw-medium">
                    <i className="bi bi-person-badge me-1"></i>I am a
                  </label>
                  <select
                    className="form-select form-select-lg rounded-pill"
                    id="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="patient">Patient</option>
                    <option value="doctor">Doctor</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>

                {/* Password */}
                <div className="mb-3">
                  <label htmlFor="password" className="form-label fw-medium">
                    <i className="bi bi-lock me-1"></i>Password
                  </label>
                  <input
                    type="password"
                    className="form-control form-control-lg rounded-pill"
                    id="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                {/* Confirm Password */}
                <div className="mb-4">
                  <label htmlFor="confirmPassword" className="form-label fw-medium">
                    <i className="bi bi-lock-fill me-1"></i>Confirm Password
                  </label>
                  <input
                    type="password"
                    className="form-control form-control-lg rounded-pill"
                    id="confirmPassword"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="btn btn-primary btn-lg w-100 rounded-pill"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      Signing up...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-person-plus me-2"></i>
                      Sign Up
                    </>
                  )}
                </button>
              </form>

              <div className="mt-4 text-center">
                <p className="mb-0">
                  Already have an account?{' '}
                  <Link to="/login" className="text-primary fw-medium text-decoration-none">
                    Login <i className="bi bi-arrow-right-short"></i>
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}