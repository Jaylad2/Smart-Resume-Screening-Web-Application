import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import RecruiterDashboard from './pages/recruiter/Dashboard';
import NewScreening from './pages/recruiter/NewScreening';
import BatchResults from './pages/recruiter/BatchResults';
import StudentDashboard from './pages/student/Dashboard';
import ATSSimulator from './pages/student/ATSSimulator';
import SimulationHistory from './pages/student/SimulationHistory';
import ResumeEditor from './pages/student/ResumeEditor';

function App() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={user ? <Navigate to={user.role === 'recruiter' ? '/recruiter' : '/student'} /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to={user.role === 'recruiter' ? '/recruiter' : '/student'} /> : <Register />} />

          {/* Recruiter Routes */}
          <Route path="/recruiter" element={<ProtectedRoute role="recruiter"><RecruiterDashboard /></ProtectedRoute>} />
          <Route path="/recruiter/screen" element={<ProtectedRoute role="recruiter"><NewScreening /></ProtectedRoute>} />
          <Route path="/recruiter/batch/:id" element={<ProtectedRoute role="recruiter"><BatchResults /></ProtectedRoute>} />

          {/* Student Routes */}
          <Route path="/student" element={<ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute>} />
          <Route path="/student/editor" element={<ProtectedRoute role="student"><ResumeEditor /></ProtectedRoute>} />
          <Route path="/student/simulate" element={<ProtectedRoute role="student"><ATSSimulator /></ProtectedRoute>} />
          <Route path="/student/history" element={<ProtectedRoute role="student"><SimulationHistory /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
