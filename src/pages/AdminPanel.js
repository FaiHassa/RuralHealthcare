import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export default function AdminPanel() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching profiles:', error);
    } else {
      setProfiles(data || []);
    }
    setLoading(false);
  };

  const updateRole = async (userId, newRole) => {
    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', userId);

    if (error) {
      alert('Failed to update role: ' + error.message);
    } else {
      fetchProfiles();
    }
  };

  const deleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.'))
      return;

    const { error } = await supabase.from('profiles').delete().eq('id', userId);
    if (error) {
      alert('Failed to delete user: ' + error.message);
    } else {
      fetchProfiles();
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading users...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mt-4">
      <div className="card shadow-sm border-0">
        <div className="card-header bg-white border-0 pt-3 pb-0">
          <h4 className="fw-semibold mb-0">
            <i className="bi bi-shield-lock me-2 text-primary"></i>
            Admin Panel – User Management
          </h4>
        </div>
        <div className="card-body">
          {profiles.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="bi bi-people display-1"></i>
              <p className="mt-3 fs-5">No users found.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>
                      <i className="bi bi-person me-1"></i>Full Name
                    </th>
                    {/* <th>
                      <i className="bi bi-envelope me-1"></i>Email
                    </th> */}
                    <th>
                      <i className="bi bi-geo-alt me-1"></i>Region / Village
                    </th>
                    <th>
                      <i className="bi bi-telephone me-1"></i>Phone
                    </th>
                    <th>
                      <i className="bi bi-person-badge me-1"></i>Role
                    </th>
                    <th>
                      <i className="bi bi-sliders2 me-1"></i>Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {profiles.map((profile) => (
                    <tr key={profile.id}>
                      <td className="fw-medium">{profile.full_name}</td>
                      {/* <td>{profile.email || '—'}</td> */}
                      <td>
                        {profile.region && profile.village
                          ? `${profile.region} / ${profile.village}`
                          : '—'}
                      </td>
                      <td>{profile.phone || '—'}</td>
                      <td>
                        <span className={`badge rounded-pill ${
                          profile.role === 'admin' ? 'bg-danger' :
                          profile.role === 'doctor' ? 'bg-success' :
                          'bg-info text-dark'
                        }`}>
                          {profile.role}
                        </span>
                      </td>
                      <td>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => deleteUser(profile.id)}
                            title="Delete user"
                            aria-label="Delete user"
                          >
                            <i className="bi bi-trash-fill"></i>
                          </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}