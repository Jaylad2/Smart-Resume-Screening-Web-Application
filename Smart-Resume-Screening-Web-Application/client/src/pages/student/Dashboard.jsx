import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import SkillRadar from '../../components/SkillRadar';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from 'chart.js';
import { Upload, Play, History, TrendingUp, Award, Target, FileText, Trash2, Edit3, User, Mail, Phone, Briefcase, GraduationCap, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

export default function StudentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showExtraction, setShowExtraction] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      api.get('/student/stats'),
      api.get('/student/resume'),
    ]).then(([sRes, rRes]) => {
      setStats(sRes.data);
      setResume(rRes.data.data);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('resume', file);
    try {
      const res = await api.post('/student/resume', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResume(res.data.data);
      setShowExtraction(true);
      toast.success('Resume uploaded & analyzed!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete your resume? This cannot be undone.')) return;
    setDeleting(true);
    try {
      await api.delete('/student/resume');
      setResume(null);
      setShowExtraction(false);
      toast.success('Resume deleted');
    } catch (err) {
      toast.error('Failed to delete resume');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div></div>;

  // ATS friendliness score based on parsed data quality
  const getAtsFriendliness = () => {
    if (!resume) return null;
    let score = 0;
    let checks = [];
    const skills = resume.extractedSkills || [];
    const name = resume.candidateName;
    const email = resume.email;
    const phone = resume.phone;
    const exp = resume.experience;
    const edu = resume.education;

    if (name) { score++; checks.push({ label: 'Name detected', ok: true }); }
    else checks.push({ label: 'Name not found', ok: false });

    if (email) { score++; checks.push({ label: 'Email detected', ok: true }); }
    else checks.push({ label: 'Email not found', ok: false });

    if (phone) { score++; checks.push({ label: 'Phone detected', ok: true }); }
    else checks.push({ label: 'Phone not found', ok: false });

    if (skills.length >= 5) { score++; checks.push({ label: `${skills.length} skills detected`, ok: true }); }
    else checks.push({ label: `Only ${skills.length} skills detected (aim for 5+)`, ok: false });

    if (exp > 0) { score++; checks.push({ label: 'Experience info found', ok: true }); }
    else checks.push({ label: 'Experience info not found', ok: false });

    if (edu) { score++; checks.push({ label: 'Education info found', ok: true }); }
    else checks.push({ label: 'Education info not found', ok: false });

    return { score, total: 6, checks };
  };

  const ats = getAtsFriendliness();

  // Score trend data
  const recentSims = stats?.recentSims || [];
  const trendData = recentSims.length > 1 ? {
    labels: recentSims.map(s => new Date(s.createdAt).toLocaleDateString()).reverse(),
    datasets: [{
      label: 'ATS Score',
      data: recentSims.map(s => s.atsScore).reverse(),
      borderColor: 'rgb(99, 102, 241)',
      backgroundColor: 'rgba(99, 102, 241, 0.1)',
      fill: true,
      tension: 0.4,
    }],
  } : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Student Dashboard</h1>
          <p className="text-gray-500">Welcome back, {user.name}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/student/simulate" className="btn-primary flex items-center gap-2">
            <Play className="w-5 h-5" /> ATS Simulator
          </Link>
          <Link to="/student/history" className="btn-secondary flex items-center gap-2">
            <History className="w-5 h-5" /> History
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {[
          { icon: Target, label: 'Simulations', value: stats?.totalSimulations || 0, color: 'bg-primary-50 text-primary-600' },
          { icon: TrendingUp, label: 'Avg Score', value: stats?.avgScore || 0, color: 'bg-accent-50 text-accent-600' },
          { icon: Award, label: 'Best Score', value: stats?.bestScore || 0, color: 'bg-yellow-50 text-yellow-600' },
        ].map(s => (
          <div key={s.label} className="card flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${s.color}`}>
              <s.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{s.value}</p>
              <p className="text-sm text-gray-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Resume Management Section */}
      <div className="card mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
          <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary-600" /> Your Resume
          </h3>
          {resume && (
            <div className="flex gap-2">
              <Link to="/student/editor" className="btn-secondary text-sm py-2 px-4 flex items-center gap-1.5">
                <Edit3 className="w-4 h-4" /> Edit Resume
              </Link>
              <label className="btn-secondary text-sm py-2 px-4 flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-4 h-4" /> Re-upload
                <input type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={handleUpload} />
              </label>
              <button onClick={handleDelete} disabled={deleting}
                className="btn-danger text-sm py-2 px-4 flex items-center gap-1.5 disabled:opacity-50">
                <Trash2 className="w-4 h-4" /> {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          )}
        </div>

        {resume ? (
          <div>
            {/* File info bar */}
            <div className="flex flex-wrap items-center gap-4 bg-gray-50 rounded-lg px-4 py-3 mb-5 text-sm text-gray-600">
              <span className="flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-gray-400" />
                {resume.fileName || 'Text input'}
              </span>
              {resume.uploadedAt && (
                <span>Uploaded: {new Date(resume.uploadedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
              )}
              <span className="font-medium text-primary-600">{resume.extractedSkills?.length || 0} skills detected</span>
            </div>

            {/* ATS Friendliness Check */}
            {ats && (
              <div className="mb-5">
                <button
                  onClick={() => setShowExtraction(!showExtraction)}
                  className="w-full text-left"
                >
                  <div className={`flex items-center justify-between rounded-lg px-4 py-3 ${
                    ats.score >= 5 ? 'bg-green-50 border border-green-200' :
                    ats.score >= 3 ? 'bg-yellow-50 border border-yellow-200' :
                    'bg-red-50 border border-red-200'
                  }`}>
                    <div className="flex items-center gap-3">
                      {ats.score >= 5 ? <CheckCircle className="w-5 h-5 text-green-600" /> :
                       ats.score >= 3 ? <AlertTriangle className="w-5 h-5 text-yellow-600" /> :
                       <XCircle className="w-5 h-5 text-red-600" />}
                      <div>
                        <p className={`font-semibold ${
                          ats.score >= 5 ? 'text-green-800' : ats.score >= 3 ? 'text-yellow-800' : 'text-red-800'
                        }`}>
                          ATS Readiness: {ats.score}/{ats.total}
                          {ats.score >= 5 ? ' — Great!' : ats.score >= 3 ? ' — Needs improvement' : ' — Needs work'}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">Click to {showExtraction ? 'hide' : 'view'} extraction details</p>
                      </div>
                    </div>
                    <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          ats.score >= 5 ? 'bg-green-500' : ats.score >= 3 ? 'bg-yellow-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${(ats.score / ats.total) * 100}%` }}
                      />
                    </div>
                  </div>
                </button>
              </div>
            )}

            {/* Extraction Details Panel */}
            {showExtraction && resume && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 mb-5 space-y-5">
                <h4 className="font-bold text-gray-800">Parsed Resume Data</h4>

                {/* Contact info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { icon: User, label: 'Name', value: resume.candidateName, fallback: 'Not detected' },
                    { icon: Mail, label: 'Email', value: resume.email, fallback: 'Not detected' },
                    { icon: Phone, label: 'Phone', value: resume.phone, fallback: 'Not detected' },
                    { icon: Briefcase, label: 'Experience', value: resume.experience ? `${resume.experience} years` : null, fallback: 'Not detected' },
                  ].map(item => (
                    <div key={item.label} className="bg-white rounded-lg border border-gray-100 px-3 py-2.5">
                      <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                        <item.icon className="w-3.5 h-3.5" /> {item.label}
                      </div>
                      <p className={`text-sm font-medium truncate ${item.value ? 'text-gray-900' : 'text-red-400'}`}>
                        {item.value || item.fallback}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Education */}
                <div className="bg-white rounded-lg border border-gray-100 px-3 py-2.5">
                  <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                    <GraduationCap className="w-3.5 h-3.5" /> Education
                  </div>
                  <p className={`text-sm font-medium ${resume.education ? 'text-gray-900' : 'text-red-400'}`}>
                    {resume.education || 'Not detected'}
                  </p>
                </div>

                {/* ATS checklist */}
                {ats && (
                  <div>
                    <h5 className="text-sm font-semibold text-gray-700 mb-2">ATS Parse Checklist</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ats.checks.map((c, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm">
                          {c.ok
                            ? <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                            : <XCircle className="w-4 h-4 text-red-400 shrink-0" />}
                          <span className={c.ok ? 'text-gray-700' : 'text-red-600'}>{c.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Skills */}
                <div>
                  <h5 className="text-sm font-semibold text-gray-700 mb-2">Extracted Skills ({resume.extractedSkills?.length || 0})</h5>
                  <div className="flex flex-wrap gap-2">
                    {resume.extractedSkills?.map(s => (
                      <span key={s} className="badge-blue">{s}</span>
                    ))}
                    {(!resume.extractedSkills || resume.extractedSkills.length === 0) && (
                      <p className="text-sm text-red-400">No skills detected. Consider reformatting your resume with clear skill keywords.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Skill badges quick view (when extraction panel is hidden) */}
            {!showExtraction && (
              <div className="flex flex-wrap gap-2">
                {resume.extractedSkills?.slice(0, 15).map(s => (
                  <span key={s} className="badge-blue">{s}</span>
                ))}
                {resume.extractedSkills?.length > 15 && (
                  <span className="badge bg-gray-100 text-gray-500">+{resume.extractedSkills.length - 15} more</span>
                )}
              </div>
            )}
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center h-40 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-primary-400 hover:bg-primary-50/50 transition-all">
            {uploading ? (
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            ) : (
              <>
                <Upload className="w-8 h-8 text-gray-400 mb-2" />
                <span className="text-sm text-gray-500 font-medium">Upload your resume (PDF, DOCX, TXT)</span>
                <span className="text-xs text-gray-400 mt-1">Your resume will be parsed instantly for ATS readiness</span>
              </>
            )}
            <input type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={handleUpload} />
          </label>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {/* Score trend */}
        {trendData ? (
          <div className="card">
            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary-600" /> Score Trend
            </h3>
            <Line data={trendData} options={{
              responsive: true,
              plugins: { legend: { display: false } },
              scales: { y: { beginAtZero: true, max: 100 } },
            }} />
          </div>
        ) : (
          <div className="card flex items-center justify-center text-gray-400 text-sm">
            Run ATS simulations to see your score trend here.
          </div>
        )}

        {/* Skill radar from resume */}
        {resume?.skillCategories ? (
          <div className="card">
            <h3 className="font-bold text-gray-900 mb-4">Your Skill Profile</h3>
            <div className="max-w-md mx-auto">
              <SkillRadar skillCategories={resume.skillCategories} label="Your Skills" />
            </div>
          </div>
        ) : (
          <div className="card flex items-center justify-center text-gray-400 text-sm">
            Upload a resume to see your skill profile radar.
          </div>
        )}
      </div>
    </div>
  );
}
