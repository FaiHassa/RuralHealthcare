import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';

export default function DoctorPatientRecords() {
  const { patientId } = useParams(); // patient ID from URL
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [patientName, setPatientName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      // Get patient info
      const { data: patient, error: patientError } = await supabase
        .from('patients')
        .select('user:profiles(full_name)')
        .eq('id', patientId)
        .single();

      if (patientError) {
        console.error(patientError);
      } else {
        setPatientName(patient.user?.full_name || 'Unknown');
      }

      // Get medical records
      const { data: recordsData, error: recordsError } = await supabase
        .from('medical_records')
        .select('*')
        .eq('patient_id', patientId)
        .order('created_at', { ascending: false });

      if (recordsError) {
        console.error(recordsError);
      } else {
        setRecords(recordsData || []);
      }
      setLoading(false);
    };
    fetchData();
  }, [patientId]);

  const getFileUrl = (filePath) => {
    const { data } = supabase.storage.from('medical-records').getPublicUrl(filePath);
    return data.publicUrl;
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading records...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mt-4">
      <div className="card shadow-sm border-0">
        <div className="card-header bg-white border-0 pt-3 pb-0 d-flex justify-content-between align-items-center">
          <h4 className="fw-semibold mb-0">
            <i className="bi bi-file-medical me-2 text-primary"></i>
            Medical Records for {patientName}
          </h4>
          <Link to="/doctor/dashboard" className="btn btn-outline-secondary btn-sm">
            <i className="bi bi-arrow-left me-1"></i>
            Back to Appointments
          </Link>
        </div>
        <div className="card-body">
          {records.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="bi bi-files display-1"></i>
              <p className="mt-3 fs-5">No records found for this patient.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>
                      <i className="bi bi-calendar me-1"></i>Date
                    </th>
                    <th>
                      <i className="bi bi-card-text me-1"></i>Description
                    </th>
                    <th>
                      <i className="bi bi-file-earmark me-1"></i>File
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <i className="bi bi-clock me-1 text-muted"></i>
                        {new Date(record.created_at).toLocaleDateString()}
                      </td>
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
    </div>
  );
}