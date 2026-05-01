import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import MedicalRecordUpload from '../components/MedicalRecordUpload';

export default function PatientDashboard() {
  const { user } = useAuth();
  const [patientId, setPatientId] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);

  // Get patient id from user id
  useEffect(() => {
    const fetchPatientId = async () => {
      const { data, error } = await supabase
        .from('patients')
        .select('id')
        .eq('user_id', user.id)
        .single();
      if (error) console.error(error);
      else setPatientId(data.id);
    };
    fetchPatientId();
  }, [user]);

  // Fetch appointments
  const fetchAppointments = async () => {
    if (!patientId) return;
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        id,
        scheduled_at,
        status,
        reason,
        doctor:profiles(full_name)
      `)
      .eq('patient_id', patientId)
      .order('scheduled_at', { ascending: true });

    if (error) console.error(error);
    else setAppointments(data || []);
  };

  // Fetch medical records
  const fetchMedicalRecords = async () => {
    if (!patientId) return;
    const { data, error } = await supabase
      .from('medical_records')
      .select('*')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false });

    if (error) console.error(error);
    else setMedicalRecords(data || []);
  };

  // Load appointments and records when patientId changes
  useEffect(() => {
    if (!patientId) return;
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchAppointments(), fetchMedicalRecords()]);
      setLoading(false);
    };
    load();
  }, [patientId]);

  // Fetch list of doctors
  useEffect(() => {
    const fetchDoctors = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('role', 'doctor');
      if (error) console.error(error);
      else setDoctors(data || []);
    };
    fetchDoctors();
  }, []);

  const handleSchedule = async (e) => {
    e.preventDefault();
    if (!patientId || !selectedDoctor || !scheduledAt) return;

    const { error } = await supabase.from('appointments').insert([
      {
        patient_id: patientId,
        doctor_id: selectedDoctor,
        scheduled_at: scheduledAt,
        reason,
      },
    ]);

    if (error) {
      alert('Failed to schedule appointment: ' + error.message);
    } else {
      alert('Appointment scheduled!');
      setShowScheduleForm(false);
      setSelectedDoctor('');
      setScheduledAt('');
      setReason('');
      await fetchAppointments();
    }
  };

  // Helper to get public URL for a file
  const getFileUrl = (filePath) => {
    const { data } = supabase.storage.from('medical-records').getPublicUrl(filePath);
    return data.publicUrl;
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mt-4">
      <div className="d-flex align-items-center mb-4">
        <i className="bi bi-person-circle fs-1 me-3 text-primary"></i>
        <h2 className="fw-semibold">Patient Dashboard</h2>
      </div>

      {/* Appointments Section */}
      <div className="card shadow-sm border-0 mb-4">
        <div className="card-header bg-white border-0 pt-3 pb-0 d-flex justify-content-between align-items-center">
          <h4 className="fw-semibold mb-0">
            <i className="bi bi-calendar-week me-2 text-primary"></i>
            My Appointments
          </h4>
          <button
            className={`btn ${showScheduleForm ? 'btn-outline-secondary' : 'btn-primary'}`}
            onClick={() => setShowScheduleForm(!showScheduleForm)}
          >
            <i className={`bi ${showScheduleForm ? 'bi-x' : 'bi-plus-circle'} me-1`}></i>
            {showScheduleForm ? 'Cancel' : 'Schedule New'}
          </button>
        </div>
        <div className="card-body">
          {showScheduleForm && (
            <form onSubmit={handleSchedule} className="mb-4 p-3 bg-light rounded-3 border">
              <h5 className="mb-3">
                <i className="bi bi-calendar-plus me-2 text-primary"></i>
                Schedule an Appointment
              </h5>
              <div className="mb-3">
                <label htmlFor="doctor" className="form-label fw-medium">Doctor</label>
                <select
                  className="form-select"
                  id="doctor"
                  value={selectedDoctor}
                  onChange={(e) => setSelectedDoctor(e.target.value)}
                  required
                >
                  <option value="">Select a doctor</option>
                  {doctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.full_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mb-3">
                <label htmlFor="scheduledAt" className="form-label fw-medium">Date & Time</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  id="scheduledAt"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  required
                />
              </div>
              <div className="mb-3">
                <label htmlFor="reason" className="form-label fw-medium">Reason (optional)</label>
                <textarea
                  className="form-control"
                  id="reason"
                  rows="2"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Brief description of your visit"
                ></textarea>
              </div>
              <button type="submit" className="btn btn-success">
                <i className="bi bi-check2-circle me-1"></i>
                Confirm Schedule
              </button>
            </form>
          )}

          {appointments.length === 0 ? (
            <div className="text-center py-4 text-muted">
              <i className="bi bi-calendar-x display-6"></i>
              <p className="mt-2 mb-0">No appointments found.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Date & Time</th>
                    <th>Doctor</th>
                    <th>Reason</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((apt) => (
                    <tr key={apt.id}>
                      <td>{new Date(apt.scheduled_at).toLocaleString()}</td>
                      <td>{apt.doctor?.full_name || 'Unknown'}</td>
                      <td>{apt.reason || '—'}</td>
                      <td>
                        <span className={`badge rounded-pill ${
                          apt.status === 'scheduled' ? 'bg-warning text-dark' :
                          apt.status === 'completed' ? 'bg-success' :
                          apt.status === 'cancelled' ? 'bg-danger' : 'bg-secondary'
                        }`}>
                          {apt.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Medical Records Section */}
      {patientId && (
        <div className="card shadow-sm border-0 mb-4">
          <div className="card-header bg-white border-0 pt-3 pb-0">
            <h4 className="fw-semibold mb-0">
              <i className="bi bi-file-medical me-2 text-primary"></i>
              My Medical Records
            </h4>
          </div>
          <div className="card-body">
            {medicalRecords.length === 0 ? (
              <div className="text-center py-4 text-muted">
                <i className="bi bi-files display-6"></i>
                <p className="mt-2 mb-0">No records uploaded yet.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Date</th>
                      <th>Description</th>
                      <th>File</th>
                    </tr>
                  </thead>
                  <tbody>
                    {medicalRecords.map((record) => (
                      <tr key={record.id}>
                        <td>{new Date(record.created_at).toLocaleDateString()}</td>
                        <td>{record.description}</td>
                        <td>
                          <a
                            href={getFileUrl(record.file_path)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-outline-primary"
                          >
                            <i className="bi bi-eye me-1"></i>View
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Upload Section */}
      {patientId && (
        <div className="card shadow-sm border-0">
          <div className="card-header bg-white border-0 pt-3 pb-0">
            <h4 className="fw-semibold mb-0">
              <i className="bi bi-cloud-upload me-2 text-primary"></i>
              Upload New Record
            </h4>
          </div>
          <div className="card-body">
            <MedicalRecordUpload
              patientId={patientId}
              onUploadComplete={() => {
                fetchMedicalRecords();
                alert('Record uploaded successfully');
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}