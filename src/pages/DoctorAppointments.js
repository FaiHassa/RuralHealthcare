import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

export default function DoctorAppointments() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        id,
        scheduled_at,
        status,
        reason,
        notes,
        patient:patients (
          id,
          user:profiles (full_name, phone, region, village)
        )
      `)
      .eq('doctor_id', user.id)
      .order('scheduled_at', { ascending: true });

    if (error) {
      console.error('Error fetching appointments:', error);
    } else {
      setAppointments(data || []);
    }
    setLoading(false);
  };

  const updateStatus = async (id, newStatus) => {
    const { error } = await supabase
      .from('appointments')
      .update({ status: newStatus })
      .eq('id', id);

    if (error) {
      alert('Failed to update status: ' + error.message);
    } else {
      fetchAppointments(); // refresh list
    }
  };

  const formatDate = (isoString) => {
    return new Date(isoString).toLocaleString();
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'scheduled':
        return 'bg-warning text-dark';
      case 'completed':
        return 'bg-success';
      case 'cancelled':
        return 'bg-danger';
      default:
        return 'bg-secondary';
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading appointments...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mt-4">
      <div className="card shadow-sm border-0">
        <div className="card-header bg-white border-0 pt-3 pb-0">
          <h4 className="fw-semibold mb-0">
            <i className="bi bi-calendar-check me-2 text-primary"></i>
            My Appointments
          </h4>
        </div>
        <div className="card-body">
          {appointments.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="bi bi-calendar-x display-1"></i>
              <p className="mt-3 fs-5">No appointments found.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Date & Time</th>
                    <th>Patient</th>
                    <th>Region / Village</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Actions</th>
                    <th>Medical Records</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((apt) => (
                    <tr key={apt.id}>
                      <td>
                        <i className="bi bi-clock me-1 text-muted"></i>
                        {formatDate(apt.scheduled_at)}
                      </td>
                      <td>
                        <i className="bi bi-person-circle me-1 text-primary"></i>
                        {apt.patient?.user?.full_name || 'Unknown'}
                      </td>
                      <td>
                        {apt.patient?.user?.region && apt.patient?.user?.village ? (
                          <>
                            <i className="bi bi-geo-alt me-1 text-muted"></i>
                            {apt.patient.user.region} / {apt.patient.user.village}
                          </>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>{apt.reason || <span className="text-muted">—</span>}</td>
                      <td>
                        <span className={`badge rounded-pill ${getStatusBadgeClass(apt.status)}`}>
                          {apt.status}
                        </span>
                      </td>
                      <td>
                        {apt.status === 'scheduled' ? (
                          <div className="d-flex gap-1">
                            <button
                              className="btn btn-sm btn-success"
                              onClick={() => updateStatus(apt.id, 'completed')}
                              title="Mark as completed"
                            >
                              <i className="bi bi-check2-circle me-1"></i>Complete
                            </button>
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={() => updateStatus(apt.id, 'cancelled')}
                              title="Cancel appointment"
                            >
                              <i className="bi bi-x-circle me-1"></i>Cancel
                            </button>
                          </div>
                        ) : (
                          <span className="text-muted small">
                            <i className="bi bi-lock me-1"></i>No actions
                          </span>
                        )}
                      </td>
                      <td>
                        {apt.patient?.id ? (
                          <Link
                            to={`/doctor/patient-records/${apt.patient.id}`}
                            className="btn btn-sm btn-outline-info"
                            title="View patient's medical records"
                          >
                            <i className="bi bi-file-medical me-1"></i>View Records
                          </Link>
                        ) : (
                          <span className="text-muted small">—</span>
                        )}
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