import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import SkillRadar from '../../components/SkillRadar';
import SkillCloud from '../../components/SkillCloud';
import CompareModal from '../../components/CompareModal';
import ScoreRing from '../../components/ScoreRing';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
} from 'chart.js';
import {
  Download, Mail, Eye, GitCompareArrows, ChevronDown, ChevronUp,
  Search, X, Sparkles, Users, Trophy, TrendingUp, Loader2, FileText, BarChart3,
} from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// ── Pre-built email templates ────────────────────────────────────────────────
const EMAIL_TEMPLATES = [
  {
    label: 'Interview Invitation',
    subject: 'Interview Invitation — {JOB_TITLE} at {COMPANY}',
    body: `Dear {CANDIDATE_NAME},

We are pleased to inform you that after reviewing your application for the {JOB_TITLE} position at {COMPANY}, you have been shortlisted for an interview!

Your ATS Score: {SCORE}/100 (Keyword: {KEYWORD_SCORE} | Semantic: {SEMANTIC_SCORE})
Matched Skills: {MATCHED_SKILLS}

We would love to schedule an interview with you at your earliest convenience. Please reply to this email with your availability for the week of {DATE}.

Warm regards,
{COMPANY} Hiring Team`,
  },
  {
    label: 'Rejection (Polite)',
    subject: 'Update on Your Application — {JOB_TITLE}',
    body: `Dear {CANDIDATE_NAME},

Thank you for your interest in the {JOB_TITLE} position at {COMPANY} and for taking the time to apply.

After carefully reviewing your application, we regret to inform you that we will not be moving forward with your candidacy at this time. We received many strong applications and this was a difficult decision.

We encourage you to apply for future openings that align with your skills. We wish you the very best in your job search.

Kind regards,
{COMPANY} Hiring Team`,
  },
  {
    label: 'Follow-up / Status Update',
    subject: 'Application Status Update — {JOB_TITLE} at {COMPANY}',
    body: `Dear {CANDIDATE_NAME},

We wanted to give you a brief update on your application for the {JOB_TITLE} role at {COMPANY}.

Your current screening score is {SCORE}/100 (Rank #{RANK}).
Skills matched: {MATCHED_SKILLS}
Skills to strengthen: {MISSING_SKILLS}

Our team is still reviewing applications and we will be in touch shortly with next steps.

Thank you for your patience.

Best regards,
{COMPANY} Hiring Team`,
  },
];

const scoreColor    = (s) => s >= 70 ? 'text-green-600' : s >= 40 ? 'text-yellow-600' : 'text-red-600';
const scoreBg       = (s) => s >= 70 ? 'bg-green-100'  : s >= 40 ? 'bg-yellow-100'  : 'bg-red-100';
const verdictLabel  = (s) => s >= 75 ? 'Strong'   : s >= 50 ? 'Moderate' : s >= 30 ? 'Weak' : 'Poor';
const verdictColor  = (s) => s >= 75 ? 'bg-green-100 text-green-700' : s >= 50 ? 'bg-blue-100 text-blue-700' : s >= 30 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700';

export default function BatchResults() {
  const { id } = useParams();
  const [batch, setBatch]                     = useState(null);
  const [loading, setLoading]                 = useState(true);
  const [expanded, setExpanded]               = useState(null);
  const [search, setSearch]                   = useState('');
  const [compareA, setCompareA]               = useState(null);
  const [compareB, setCompareB]               = useState(null);
  const [showCompare, setShowCompare]         = useState(false);

  const clearCompare = () => {
    setCompareA(null);
    setCompareB(null);
    setShowCompare(false);
  };

  const removeFromCompare = (idToRemove) => {
    if (!idToRemove) return;
    if (compareA?._id === idToRemove) {
      setCompareA(compareB || null);
      setCompareB(null);
      return;
    }
    if (compareB?._id === idToRemove) {
      setCompareB(null);
    }
  };

  const handleCompareSelect = (candidate) => {
    if (!candidate?._id) return;
    // Toggle off if already selected.
    if (compareA?._id === candidate._id || compareB?._id === candidate._id) {
      removeFromCompare(candidate._id);
      return;
    }
    if (!compareA) {
      setCompareA(candidate);
      return;
    }
    if (!compareB) {
      setCompareB(candidate);
      return;
    }
    // If both slots are filled, start a fresh comparison with latest selection.
    setCompareA(candidate);
    setCompareB(null);
    setShowCompare(false);
  };

  // Email modal
  const [emailModal, setEmailModal]           = useState(false);
  const [emailForm, setEmailForm]             = useState({ subject: '', body: '' });
  const [selectedForEmail, setSelectedForEmail] = useState(new Set());
  const [sendingEmail, setSendingEmail]       = useState(false);

  // Resume preview modal
  const [previewModal, setPreviewModal]       = useState(null); // { resultId, fileName, ext }
  const [previewLoading, setPreviewLoading]   = useState(false);
  const [previewText, setPreviewText]         = useState('');
  const [previewBlobUrl, setPreviewBlobUrl]   = useState('');
  const [previewError, setPreviewError]       = useState('');

  useEffect(() => {
    api.get(`/recruiter/batches/${id}`)
      .then(r => setBatch(r.data))
      .catch(() => toast.error('Batch not found'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    return () => {
      if (previewBlobUrl) window.URL.revokeObjectURL(previewBlobUrl);
    };
  }, [previewBlobUrl]);

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
    </div>
  );
  if (!batch) return <div className="text-center py-20 text-gray-400">Batch not found</div>;

  const results = batch.results.filter(r =>
    r.candidateName?.toLowerCase().includes(search.toLowerCase()) ||
    r.email?.toLowerCase().includes(search.toLowerCase())
  );

  // ── Stats ─────────────────────────────────────────────────────────────────
  const allResults  = batch.results;
  const avgScore    = allResults.length ? Math.round(allResults.reduce((s, r) => s + r.totalScore, 0) / allResults.length) : 0;
  const topCount    = allResults.filter(r => r.totalScore >= 70).length;
  const topCandidate = allResults[0];

  // ── Export ────────────────────────────────────────────────────────────────
  const handleExport = async (type) => {
    try {
      const res = await api.get(`/recruiter/batches/${id}/export/${type}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href      = url;
      a.download  = `${batch.batchName}.${type === 'excel' ? 'xlsx' : 'pdf'}`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success(`${type.toUpperCase()} exported`);
    } catch { toast.error('Export failed'); }
  };

  // ── Email ─────────────────────────────────────────────────────────────────
  const applyTemplate = (tpl) => setEmailForm({ subject: tpl.subject, body: tpl.body });

  const handleSendEmail = async () => {
    const recipients = batch.results
      .filter(r => selectedForEmail.has(r._id) && r.email)
      .map((r, idx) => ({
        name:          r.candidateName,
        email:         r.email,
        score:         r.totalScore,
        keywordScore:  r.keywordScore,
        semanticScore: r.semanticScore,
        rank:          batch.results.indexOf(r) + 1,
        matchedSkills: r.matchedSkills,
        missingSkills: r.missingSkills,
        experience:    r.experience,
      }));

    if (recipients.length === 0) return toast.error('No valid email recipients selected');
    setSendingEmail(true);
    try {
      await api.post('/recruiter/email', {
        recipients,
        subject: emailForm.subject,
        body:    emailForm.body,
        batchId: id,
      });
      toast.success(`Emails sent to ${recipients.length} candidates`);
      setEmailModal(false);
    } catch { toast.error('Failed to send emails'); }
    finally { setSendingEmail(false); }
  };

  const toggleSelectAll = () => {
    if (selectedForEmail.size === results.length) setSelectedForEmail(new Set());
    else setSelectedForEmail(new Set(results.map(r => r._id)));
  };

  // ── Resume Preview ────────────────────────────────────────────────────────
  const openPreview = async (r) => {
    const ext = r.fileName?.split('.').pop()?.toLowerCase();
    setPreviewModal({ resultId: r._id, fileName: r.fileName, ext });
    setPreviewText('');
    setPreviewError('');
    if (previewBlobUrl) {
      window.URL.revokeObjectURL(previewBlobUrl);
      setPreviewBlobUrl('');
    }
    if (ext === 'txt') {
      setPreviewLoading(true);
      try {
        // For txt files, fall back to resumeText stored in the result
        setPreviewText(r.resumeText || 'No text content available.');
      } finally { setPreviewLoading(false); }
      return;
    }

    setPreviewLoading(true);
    try {
      const res = await api.get(`/recruiter/resume/${id}/${r._id}/preview`, { responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(res.data);
      setPreviewBlobUrl(blobUrl);
    } catch {
      setPreviewError('Unable to load resume preview. Please try again.');
      toast.error('Resume preview failed');
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    setPreviewModal(null);
    setPreviewText('');
    setPreviewError('');
    if (previewBlobUrl) {
      window.URL.revokeObjectURL(previewBlobUrl);
      setPreviewBlobUrl('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      {/* ── Header ────────────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">{batch.batchName}</h1>
          <p className="text-gray-500 text-sm">{batch.job?.title}{batch.job?.company ? ` · ${batch.job.company}` : ''} · {batch.totalResumes} resumes · <span className="capitalize">{batch.status}</span></p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => handleExport('excel')} className="btn-secondary text-sm py-2 px-4 flex items-center gap-1">
            <Download className="w-4 h-4" /> Excel
          </button>
          <button onClick={() => handleExport('pdf')} className="btn-secondary text-sm py-2 px-4 flex items-center gap-1">
            <Download className="w-4 h-4" /> PDF
          </button>
          <button onClick={() => { setEmailModal(true); setEmailForm({ subject: '', body: '' }); }}
            className="btn-primary text-sm py-2 px-4 flex items-center gap-1">
            <Mail className="w-4 h-4" /> Bulk Email
          </button>
        </div>
      </div>

      {/* ── Score Stats Bar ───────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="card text-center py-4">
          <Users className="w-6 h-6 text-primary-500 mx-auto mb-1" />
          <p className="text-2xl font-extrabold text-gray-900">{batch.totalResumes}</p>
          <p className="text-xs text-gray-500">Total Screened</p>
        </div>
        <div className="card text-center py-4">
          <TrendingUp className="w-6 h-6 text-blue-500 mx-auto mb-1" />
          <p className={`text-2xl font-extrabold ${scoreColor(avgScore)}`}>{avgScore}</p>
          <p className="text-xs text-gray-500">Avg Score</p>
        </div>
        <div className="card text-center py-4">
          <Trophy className="w-6 h-6 text-green-500 mx-auto mb-1" />
          <p className="text-2xl font-extrabold text-green-600">{topCount}</p>
          <p className="text-xs text-gray-500">Score ≥ 70</p>
        </div>
        <div className="card text-center py-4 overflow-hidden">
          <FileText className="w-6 h-6 text-yellow-500 mx-auto mb-1" />
          <p className="text-sm font-bold text-gray-900 truncate px-2">{topCandidate?.candidateName || '—'}</p>
          <p className="text-xs text-gray-500">Top Candidate</p>
        </div>
      </div>

      {/* ── Batch Analytics ───────────────────────────────────────── */}
      {allResults.length > 0 && (() => {
        // Score distribution
        const buckets = [
          { label: '0–29 (Poor)',    min: 0,  max: 29,  color: 'rgba(239,68,68,0.7)',   border: '#ef4444' },
          { label: '30–49 (Weak)',   min: 30, max: 49,  color: 'rgba(249,115,22,0.7)',  border: '#f97316' },
          { label: '50–69 (Moderate)', min: 50, max: 69, color: 'rgba(234,179,8,0.7)',  border: '#eab308' },
          { label: '70–100 (Strong)', min: 70, max: 100, color: 'rgba(34,197,94,0.7)',  border: '#22c55e' },
        ];
        const counts   = buckets.map(b => allResults.filter(r => r.totalScore >= b.min && r.totalScore <= b.max).length);
        const distData = {
          labels: buckets.map(b => b.label),
          datasets: [{ label: 'Candidates', data: counts,
            backgroundColor: buckets.map(b => b.color),
            borderColor: buckets.map(b => b.border),
            borderWidth: 1, borderRadius: 6 }],
        };

        // Skills frequency
        const freq = {};
        allResults.forEach(r => (r.extractedSkills || []).forEach(s => { freq[s] = (freq[s] || 0) + 1; }));
        const topSkills = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 30);
        const maxFreq   = topSkills[0]?.[1] || 1;

        return (
          <div className="grid lg:grid-cols-2 gap-4 mb-6">
            {/* Score Distribution */}
            <div className="card">
              <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2 text-sm">
                <BarChart3 className="w-4 h-4 text-primary-600" /> Score Distribution
              </h3>
              <Bar data={distData} options={{
                responsive: true,
                plugins: { legend: { display: false }, tooltip: {
                  callbacks: { label: ctx => ` ${ctx.parsed.y} candidate${ctx.parsed.y !== 1 ? 's' : ''}` }
                }},
                scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
              }} />
            </div>

            {/* Skills Frequency Cloud */}
            <div className="card">
              <h3 className="font-bold text-gray-900 mb-3 text-sm">Top Skills in this Batch</h3>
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

      {/* ── Search + Compare bar ─────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
          <input className="input pl-10" placeholder="Search by name or email…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        {(compareA || compareB) && (
          <div className="flex flex-wrap items-center gap-2">
            {compareA && (
              <button
                type="button"
                onClick={() => removeFromCompare(compareA._id)}
                className="text-xs px-2.5 py-1 rounded-full bg-primary-100 text-primary-700 font-medium hover:bg-primary-200"
                title="Remove Candidate A"
              >
                {compareA.candidateName || 'Candidate A'}
              </button>
            )}
            {compareB && (
              <button
                type="button"
                onClick={() => removeFromCompare(compareB._id)}
                className="text-xs px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-medium hover:bg-emerald-200"
                title="Remove Candidate B"
              >
                {compareB.candidateName || 'Candidate B'}
              </button>
            )}
            <button type="button" onClick={clearCompare} className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-600 hover:bg-gray-200">
              Clear
            </button>
          </div>
        )}
        {compareA && compareB && (
          <button onClick={() => setShowCompare(true)} className="btn-accent text-sm py-2 px-4 flex items-center gap-1">
            <GitCompareArrows className="w-4 h-4" /> Compare Selected
          </button>
        )}
      </div>

      {/* ── Results List ─────────────────────────────────────────────── */}
      <div className="space-y-4">
        {results.map((r, idx) => {
          const rank = batch.results.indexOf(r) + 1;
          return (
            <div key={r._id} className="card hover:shadow-md transition-shadow">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">

                {/* Rank + Name */}
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${rank <= 3 ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-600'}`}>
                    #{rank}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-gray-900 truncate">{r.candidateName || 'Unknown'}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${verdictColor(r.totalScore)}`}>
                        {verdictLabel(r.totalScore)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 truncate">{r.email || 'No email'}{r.phone ? ` · ${r.phone}` : ''}</p>
                  </div>
                </div>

                {/* Scores */}
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-center">
                    <p className={`text-xl font-extrabold ${scoreColor(r.totalScore)}`}>{r.totalScore}</p>
                    <p className="text-xs text-gray-400">Total</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-bold text-gray-600">{r.keywordScore}</p>
                    <p className="text-xs text-gray-400">Keyword</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-bold text-gray-600">{r.semanticScore}</p>
                    <p className="text-xs text-gray-400">Semantic</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <input type="checkbox" className="w-4 h-4 accent-primary-600"
                    checked={selectedForEmail.has(r._id)}
                    onChange={e => {
                      const s = new Set(selectedForEmail);
                      e.target.checked ? s.add(r._id) : s.delete(r._id);
                      setSelectedForEmail(s);
                    }} />
                  <button type="button" title="Preview Resume" onClick={() => openPreview(r)}
                    className="p-1.5 rounded hover:bg-blue-100 text-blue-600 transition-colors">
                    <Eye className="w-4 h-4" />
                  </button>
                  <button type="button" title="Compare" onClick={() => handleCompareSelect(r)} className={`text-xs px-2 py-1 rounded font-medium ${compareA?._id === r._id || compareB?._id === r._id ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                    {compareA?._id === r._id || compareB?._id === r._id ? 'Selected' : 'Compare'}
                  </button>
                  <button type="button" onClick={() => setExpanded(expanded === r._id ? null : r._id)}
                    className="p-1 hover:bg-gray-100 rounded">
                    {expanded === r._id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* AI Summary Strip */}
              {r.aiSummary && (
                <div className="mt-3 flex items-start gap-2 bg-purple-50 border border-purple-100 rounded-xl px-4 py-2.5">
                  <Sparkles className="w-4 h-4 text-purple-500 mt-0.5 shrink-0" />
                  <p className="text-sm text-purple-800 leading-relaxed">{r.aiSummary}</p>
                </div>
              )}

              {/* Expanded details */}
              {expanded === r._id && (
                <div className="mt-4 pt-4 border-t space-y-4">
                  {/* Score rings */}
                  <div className="flex flex-wrap justify-around gap-4">
                    <ScoreRing score={r.totalScore}   label="ATS Score"      color="#6366f1" />
                    <ScoreRing score={r.keywordScore} label="Keyword Match"  color="#10b981" />
                    <ScoreRing score={r.semanticScore} label="Semantic"      color="#f59e0b" />
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Candidate Info</h4>
                      <div className="text-sm space-y-1 text-gray-600">
                        <p>Experience: <span className="font-medium">{r.experience ?? 'N/A'} yrs</span></p>
                        <p>Education:  <span className="font-medium">{r.education  || 'Not detected'}</span></p>
                        <p>Skills: <span className="font-medium">{r.extractedSkills?.length || 0} detected</span></p>
                      </div>

                      {/* Matched / Missing */}
                      {r.matchedSkills?.length > 0 && (
                        <>
                          <h4 className="text-sm font-semibold text-green-700 mt-4 mb-1">Matched Skills</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {r.matchedSkills.map(s => (
                              <span key={s} className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">{s}</span>
                            ))}
                          </div>
                        </>
                      )}
                      {r.missingSkills?.length > 0 && (
                        <>
                          <h4 className="text-sm font-semibold text-red-600 mt-3 mb-1">Missing Skills</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {r.missingSkills.map(s => (
                              <span key={s} className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">{s}</span>
                            ))}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="space-y-4">
                      <SkillCloud skills={r.extractedSkills} matchedSkills={r.matchedSkills} missingSkills={r.missingSkills} />
                      <SkillRadar skillCategories={r.skillCategories} label={r.candidateName} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {results.length === 0 && (
          <div className="text-center py-16 text-gray-400">No candidates match your search.</div>
        )}
      </div>

      {/* ── Compare Modal ──────────────────────────────────────────────── */}
      {showCompare && (
        <CompareModal candidateA={compareA} candidateB={compareB} batchId={id} onClose={() => setShowCompare(false)} />
      )}

      {/* ── Resume Preview Modal ──────────────────────────────────────── */}
      {previewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={closePreview}>
          <div className="bg-white rounded-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b bg-gray-50 shrink-0">
              <p className="font-semibold text-gray-800 truncate">{previewModal.fileName}</p>
              <button onClick={closePreview} className="p-1.5 hover:bg-gray-200 rounded-lg">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              {previewModal.ext === 'txt' ? (
                previewLoading
                  ? <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>
                  : <pre className="p-5 text-sm text-gray-700 whitespace-pre-wrap font-mono overflow-y-auto h-full">{previewText}</pre>
              ) : previewLoading ? (
                <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>
              ) : previewError ? (
                <div className="flex items-center justify-center h-full px-6">
                  <p className="text-sm text-red-600">{previewError}</p>
                </div>
              ) : previewBlobUrl ? (
                <iframe
                  key={previewModal.resultId}
                  src={previewBlobUrl}
                  title={previewModal.fileName}
                  className="w-full h-full border-0"
                />
              ) : (
                <div className="flex items-center justify-center h-full px-6">
                  <p className="text-sm text-gray-500">No preview content available.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Email Modal ───────────────────────────────────────────────── */}
      {emailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setEmailModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white z-10">
              <h2 className="text-lg font-bold text-gray-900">Bulk Email</h2>
              <button onClick={() => setEmailModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Recipient count */}
              <div className="flex items-center justify-between text-sm text-gray-600 bg-gray-50 rounded-xl px-4 py-2">
                <span><span className="font-semibold text-gray-900">{selectedForEmail.size}</span> candidate{selectedForEmail.size !== 1 ? 's' : ''} selected</span>
                <button onClick={toggleSelectAll} className="text-primary-600 font-medium hover:underline">
                  {selectedForEmail.size === results.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>

              {/* Pre-built templates */}
              <div>
                <p className="text-sm font-semibold text-gray-700 mb-2">Quick Templates</p>
                <div className="flex flex-wrap gap-2">
                  {EMAIL_TEMPLATES.map(tpl => (
                    <button key={tpl.label} type="button" onClick={() => applyTemplate(tpl)}
                      className="text-xs px-3 py-1.5 rounded-full border border-gray-200 hover:border-primary-400 hover:bg-primary-50 text-gray-700 transition-colors">
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Token hint */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
                <p className="text-xs font-semibold text-blue-700 mb-1">Available Tokens</p>
                <p className="text-xs text-blue-600 leading-relaxed">
                  {'{CANDIDATE_NAME}'} {'{SCORE}'} {'{KEYWORD_SCORE}'} {'{SEMANTIC_SCORE}'} {'{RANK}'}
                  {' '}{'{JOB_TITLE}'} {'{COMPANY}'} {'{MATCHED_SKILLS}'} {'{MISSING_SKILLS}'}
                  {' '}{'{EXPERIENCE}'} {'{DATE}'}
                </p>
              </div>

              {/* Subject */}
              <div>
                <label className="label">Subject</label>
                <input className="input" placeholder="Application Status Update — {JOB_TITLE}"
                  value={emailForm.subject} onChange={e => setEmailForm({ ...emailForm, subject: e.target.value })} />
              </div>

              {/* Body */}
              <div>
                <label className="label">Message Body</label>
                <textarea className="input min-h-[220px] font-mono text-sm"
                  placeholder="Dear {CANDIDATE_NAME},…"
                  value={emailForm.body}
                  onChange={e => setEmailForm({ ...emailForm, body: e.target.value })} />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button onClick={() => setEmailModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button onClick={handleSendEmail} disabled={sendingEmail || !emailForm.subject || !emailForm.body}
                  className="btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-50">
                  {sendingEmail ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending…</> : <><Mail className="w-4 h-4" /> Send Emails</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
