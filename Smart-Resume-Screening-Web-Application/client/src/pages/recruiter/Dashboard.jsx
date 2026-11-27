import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Plus, FolderOpen, FileText, TrendingUp, Users, Briefcase, Trophy } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export default function RecruiterDashboard() {
  const { user } = useAuth();
  const [batches, setBatches] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/recruiter/batches'),
      api.get('/recruiter/analytics'),
    ]).then(([bRes, aRes]) => {
      setBatches(bRes.data);
      setAnalytics(aRes.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div></div>;

  const chartData = analytics?.avgScores?.length > 0 ? {
    labels: analytics.avgScores.map(a => a.batch?.slice(0, 15)),
    datasets: [{
      label: 'Avg Score',
      data: analytics.avgScores.map(a => a.avg),
      backgroundColor: 'rgba(99, 102, 241, 0.7)',
      borderRadius: 6,
    }],
  } : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Recruiter Dashboard</h1>
          <p className="text-gray-500">Welcome back, {user.name}</p>
        </div>
        <Link to="/recruiter/screen" className="btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5" /> New Screening
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { icon: FolderOpen, label: 'Total Batches', value: analytics?.totalBatches || 0, color: 'bg-primary-50 text-primary-600' },
          { icon: Users, label: 'Resumes Screened', value: analytics?.totalScreened || 0, color: 'bg-accent-50 text-accent-600' },
          { icon: TrendingUp, label: 'Avg Score', value: analytics?.avgScores?.length ? Math.round(analytics.avgScores.reduce((s, a) => s + a.avg, 0) / analytics.avgScores.length) : 0, color: 'bg-yellow-50 text-yellow-600' },
          { icon: Briefcase, label: 'Job Descriptions', value: analytics?.totalJobs || 0, color: 'bg-purple-50 text-purple-600' },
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

      {/* Chart + Skill demand */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {chartData && (
          <div className="card">
            <h3 className="font-bold text-gray-900 mb-4">Average Scores by Batch</h3>
            <Bar data={chartData} options={{
              responsive: true,
              plugins: { legend: { display: false } },
              scales: { y: { beginAtZero: true, max: 100 } },
            }} />
          </div>
        )}
        {analytics?.skillDemand && Object.keys(analytics.skillDemand).length > 0 && (
          <div className="card">
            <h3 className="font-bold text-gray-900 mb-4">Skill Demand Across JDs</h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(analytics.skillDemand)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 20)
                .map(([skill, count]) => (
                  <span key={skill} className="badge-blue">
                    {skill} ({count})
                  </span>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Cross-batch score distribution + top candidate skills */}
      {batches.some(b => b.results?.length > 0) && (() => {
        const allResults = batches.flatMap(b => b.results || []);
        const buckets = [
          { label: '0–29\nPoor',     min: 0,  max: 29,  color: 'rgba(239,68,68,0.75)',  border: '#ef4444' },
          { label: '30–49\nWeak',    min: 30, max: 49,  color: 'rgba(249,115,22,0.75)', border: '#f97316' },
          { label: '50–69\nModerate',min: 50, max: 69,  color: 'rgba(234,179,8,0.75)',  border: '#eab308' },
          { label: '70–100\nStrong', min: 70, max: 100, color: 'rgba(34,197,94,0.75)',  border: '#22c55e' },
        ];
        const counts = buckets.map(b => allResults.filter(r => r.totalScore >= b.min && r.totalScore <= b.max).length);
        const distData = {
          labels: buckets.map(b => b.label),
          datasets: [{ label: 'Candidates', data: counts,
            backgroundColor: buckets.map(b => b.color),
            borderColor: buckets.map(b => b.border),
            borderWidth: 1, borderRadius: 8 }],
        };

        const freq = {};
        allResults.forEach(r => (r.extractedSkills || []).forEach(s => { freq[s] = (freq[s] || 0) + 1; }));
        const topSkills = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 25);
        const maxFreq = topSkills[0]?.[1] || 1;

        return (
          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            <div className="card">
              <h3 className="font-bold text-gray-900 mb-4">Score Distribution (All Batches)</h3>
              <Bar data={distData} options={{
                responsive: true,
                plugins: { legend: { display: false }, tooltip: {
                  callbacks: { label: ctx => ` ${ctx.parsed.y} candidate${ctx.parsed.y !== 1 ? 's' : ''}` }
                }},
                scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
              }} />
              <p className="text-xs text-gray-400 mt-2 text-center">{allResults.length} total candidates across {batches.length} batch{batches.length !== 1 ? 'es' : ''}</p>
            </div>
            <div className="card">
              <h3 className="font-bold text-gray-900 mb-4">Top Candidate Skills (All Batches)</h3>
              <div className="flex flex-wrap gap-2 overflow-y-auto max-h-52">
                {topSkills.map(([skill, count]) => {
                  const intensity = count / maxFreq;
                  const size = intensity > 0.7 ? 'text-base' : intensity > 0.4 ? 'text-sm' : 'text-xs';
                  const bg   = intensity > 0.7 ? 'bg-primary-100 text-primary-800' : intensity > 0.4 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600';
                  return (
                    <span key={skill} title={`${count} candidate${count !== 1 ? 's' : ''}`}
                      className={`px-2 py-1 rounded-full font-medium cursor-default ${size} ${bg}`}>
                      {skill} <span className="opacity-60 text-xs">×{count}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Top Performing Batch callout */}
      {analytics?.avgScores?.length > 0 && (() => {
        const best = analytics.avgScores.reduce((a, b) => a.avg >= b.avg ? a : b);
        return (
          <div className="card mb-6 flex items-center gap-4 bg-gradient-to-r from-primary-50 to-purple-50 border-primary-200">
            <div className="w-12 h-12 rounded-xl bg-yellow-100 flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Top Performing Batch</p>
              <p className="font-bold text-gray-900 truncate">{best.batch}</p>
              <p className="text-sm text-gray-500">{best.job} · {best.count} resumes</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-3xl font-extrabold text-primary-600">{best.avg}</p>
              <p className="text-xs text-gray-500">avg score</p>
            </div>
          </div>
        );
      })()}

      {/* Batch History */}
      <div className="card">
        <h3 className="font-bold text-gray-900 mb-4">Screening History</h3>
        {batches.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <FolderOpen className="w-12 h-12 mx-auto mb-3" />
            <p>No screenings yet. Start your first one!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="py-3 font-medium">Batch</th>
                  <th className="py-3 font-medium">Job</th>
                  <th className="py-3 font-medium">Resumes</th>
                  <th className="py-3 font-medium">Avg Score</th>
                  <th className="py-3 font-medium">Status</th>
                  <th className="py-3 font-medium">Date</th>
                  <th className="py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {batches.map(b => (
                  <tr key={b._id} className="border-b hover:bg-gray-50">
                    <td className="py-3 font-medium text-gray-900">{b.batchName}</td>
                    <td className="py-3 text-gray-600">{b.job?.title || 'N/A'}</td>
                    <td className="py-3">{b.processedResumes}/{b.totalResumes}</td>
                    <td className="py-3">
                      {b.results?.length > 0
                        ? (() => {
                            const avg = Math.round(b.results.reduce((s, r) => s + (r.totalScore || 0), 0) / b.results.length);
                            const color = avg >= 70 ? 'text-green-600' : avg >= 40 ? 'text-yellow-600' : 'text-red-600';
                            return <span className={`font-bold ${color}`}>{avg}</span>;
                          })()
                        : <span className="text-gray-400">—</span>
                      }
                    </td>
                    <td className="py-3">
                      <span className={`badge ${b.status === 'completed' ? 'badge-green' : b.status === 'processing' ? 'badge-yellow' : 'badge-red'}`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="py-3 text-gray-500">{new Date(b.createdAt).toLocaleDateString()}</td>
                    <td className="py-3">
                      <Link to={`/recruiter/batch/${b._id}`} className="text-primary-600 hover:underline font-medium">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
