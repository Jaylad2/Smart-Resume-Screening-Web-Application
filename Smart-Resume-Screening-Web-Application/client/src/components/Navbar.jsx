import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Menu, X, FileText, LogOut, LayoutDashboard, Edit3 } from 'lucide-react';
import { useState } from 'react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center gap-2">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-9 h-9 bg-primary-600 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">Resume<span className="text-primary-600">IQ</span></span>
            </Link>
          </div>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-4">
            {user ? (
              <>
                <span className="text-sm text-gray-500">
                  {user.role === 'recruiter' ? '🏢' : '🎓'} {user.name}
                </span>
                <Link to={user.role === 'recruiter' ? '/recruiter' : '/student'}
                  className="text-sm font-medium text-gray-700 hover:text-primary-600 flex items-center gap-1">
                  <LayoutDashboard className="w-4 h-4" /> Dashboard
                </Link>
                {user.role === 'recruiter' && (
                  <Link to="/recruiter/screen" className="text-sm font-medium text-gray-700 hover:text-primary-600">
                    New Screening
                  </Link>
                )}
                {user.role === 'student' && (
                  <>
                    <Link to="/student/editor" className="text-sm font-medium text-gray-700 hover:text-primary-600 flex items-center gap-1">
                      <Edit3 className="w-4 h-4" /> Resume Editor
                    </Link>
                    <Link to="/student/simulate" className="text-sm font-medium text-gray-700 hover:text-primary-600">
                      ATS Simulator
                    </Link>
                    <Link to="/student/history" className="text-sm font-medium text-gray-700 hover:text-primary-600">
                      History
                    </Link>
                  </>
                )}
                <button onClick={handleLogout} className="btn-secondary text-sm py-2 px-4 flex items-center gap-1">
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary text-sm py-2 px-4">Log In</Link>
                <Link to="/register" className="btn-primary text-sm py-2 px-4">Sign Up</Link>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <div className="md:hidden flex items-center">
            <button onClick={() => setOpen(!open)} className="p-2 text-gray-600">
              {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-3 space-y-2">
          {user ? (
            <>
              <p className="text-sm text-gray-500 pb-2 border-b">{user.name} ({user.role})</p>
              <Link to={user.role === 'recruiter' ? '/recruiter' : '/student'} className="block text-sm py-2" onClick={() => setOpen(false)}>Dashboard</Link>
              {user.role === 'recruiter' && <Link to="/recruiter/screen" className="block text-sm py-2" onClick={() => setOpen(false)}>New Screening</Link>}
              {user.role === 'student' && (
                <>
                  <Link to="/student/editor" className="block text-sm py-2" onClick={() => setOpen(false)}>Resume Editor</Link>
                  <Link to="/student/simulate" className="block text-sm py-2" onClick={() => setOpen(false)}>ATS Simulator</Link>
                  <Link to="/student/history" className="block text-sm py-2" onClick={() => setOpen(false)}>History</Link>
                </>
              )}
              <button onClick={() => { handleLogout(); setOpen(false); }} className="text-sm text-red-600 py-2">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="block text-sm py-2" onClick={() => setOpen(false)}>Log In</Link>
              <Link to="/register" className="block text-sm py-2 text-primary-600 font-medium" onClick={() => setOpen(false)}>Sign Up</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
