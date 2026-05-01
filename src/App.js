import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { PrivateRoute } from './components/PrivateRoute';
import Navbar from './components/Navbar'; // we'll create this next

// Pages
import Login from './pages/Login';
import Signup from './pages/Signup';
import DoctorAppointments from './pages/DoctorAppointments';
import DoctorMessages from './pages/DoctorMessages';
import PatientDashboard from './pages/PatientDashboard';
import AdminPanel from './pages/AdminPanel';
import PatientMessages from './pages/PatientMessages';
import DoctorPatientRecords from './pages/DoctorPatientRecords';

// Optional: a simple Unauthorized page
const Unauthorized = () => (
  <div className="container mt-5 text-center">
    <h2>Unauthorized</h2>
    <p>You do not have permission to view this page.</p>
  </div>
);

function App() {
  return (
    <Router>
      <AuthProvider>
        <Navbar />
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Doctor routes */}
          <Route
            path="/doctor/dashboard"
            element={
              <PrivateRoute allowedRoles={['doctor']}>
                <DoctorAppointments />
              </PrivateRoute>
            }
          />
          <Route
            path="/doctor/messages"
            element={
              <PrivateRoute allowedRoles={['doctor']}>
                <DoctorMessages />
              </PrivateRoute>
            }
          />

          {/* Patient routes */}
          <Route
            path="/patient/dashboard"
            element={
              <PrivateRoute allowedRoles={['patient']}>
                <PatientDashboard />
              </PrivateRoute>
            }
          />
          <Route
            path="/patient/messages"        // <-- new route
            element={
              <PrivateRoute allowedRoles={['patient']}>
                <PatientMessages />
              </PrivateRoute>
            }
          />
          {/* Admin routes */}
          <Route
            path="/admin/dashboard"
            element={
              <PrivateRoute allowedRoles={['admin']}>
                <AdminPanel />
              </PrivateRoute>
            }
          />
          <Route
            path="/doctor/patient-records/:patientId"
            element={
              <PrivateRoute allowedRoles={['doctor']}>
                <DoctorPatientRecords />
              </PrivateRoute>
            }
          />

          {/* Default redirect based on role (optional) */}
          <Route path="/" element={<Navigate to="/login" />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;