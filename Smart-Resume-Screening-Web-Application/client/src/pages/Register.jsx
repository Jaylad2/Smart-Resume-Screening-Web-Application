import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Mail, Lock, User, Building2, UserPlus } from 'lucide-react';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', company: '' });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await register(form);
      toast.success(`Welcome, ${user.name}!`);
      navigate(user.role === 'recruiter' ? '/recruiter' : '/student');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4 py-12 bg-gray-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900">Create your account</h1>
          <p className="text-gray-500 mt-2">Start analyzing resumes in minutes</p>
        </div>
        <form onSubmit={handleSubmit} className="card space-y-5">
          {/* Role selector */}
          <div>
            <label className="label">I am a</label>
            <div className="grid grid-cols-2 gap-3">
              {['student', 'recruiter'].map(role => (
                <button key={role} type="button"
                  className={`py-3 px-4 rounded-lg border-2 text-sm font-semibold transition-all ${
                    form.role === role
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                  onClick={() => setForm({ ...form, role })}>
                  {role === 'student' ? '🎓 Student' : '🏢 Recruiter'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input type="text" required className="input pl-10" placeholder="John Doe"
                value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input type="email" required className="input pl-10" placeholder="you@example.com"
                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input type="password" required className="input pl-10" placeholder="Min 6 characters" minLength={6}
                value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            </div>
          </div>
          {form.role === 'recruiter' && (
            <div>
              <label className="label">Company Name</label>
              <div className="relative">
                <Building2 className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input type="text" className="input pl-10" placeholder="Acme Inc."
                  value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} />
              </div>
            </div>
          )}
          <button type="submit" disabled={loading}
            className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50">
            {loading ? <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span> : <UserPlus className="w-5 h-5" />}
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
          <p className="text-center text-sm text-gray-500">
            Already have an account? <Link to="/login" className="text-primary-600 font-semibold hover:underline">Log In</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
