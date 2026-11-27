import { useState, useEffect, useRef } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import SkillRadar from '../../components/SkillRadar';
import SkillCloud from '../../components/SkillCloud';
import ScoreRing from '../../components/ScoreRing';
import {
  Play, Upload, Lightbulb, Edit3, Save, CheckCircle, XCircle,
  AlertTriangle, Award, BookOpen, Youtube, ExternalLink, ChevronRight,
  Briefcase, TrendingUp, TrendingDown, Info,
} from 'lucide-react';

/* ─── Verdict config ──────────────────────────────────────────── */
const VERDICT = {
  excellent: { label: 'Excellent Match',        color: 'bg-green-50  border-green-300',  text: 'text-green-800',  icon: Award,         badge: 'badge-green'  },
  good:      { label: 'Good Match',             color: 'bg-blue-50   border-blue-300',   text: 'text-blue-800',   icon: CheckCircle,   badge: 'badge-blue'   },
  fair:      { label: 'Needs Improvement',      color: 'bg-yellow-50 border-yellow-300', text: 'text-yellow-800', icon: AlertTriangle,  badge: 'badge-yellow' },
  poor:      { label: 'Low Match — Needs Work', color: 'bg-red-50    border-red-300',    text: 'text-red-800',    icon: XCircle,       badge: 'badge-red'    },
  strong:    { label: 'Strong Match',           color: 'bg-green-50  border-green-300',  text: 'text-green-800',  icon: Award,         badge: 'badge-green'  },
  moderate:  { label: 'Moderate Match',         color: 'bg-blue-50   border-blue-300',   text: 'text-blue-800',   icon: CheckCircle,   badge: 'badge-blue'   },
  weak:      { label: 'Weak Match',             color: 'bg-yellow-50 border-yellow-300', text: 'text-yellow-800', icon: AlertTriangle,  badge: 'badge-yellow' },
};
const getVerdict = (v) => VERDICT[v] || VERDICT.poor;

/* ─── Tab definitions ─────────────────────────────────────────── */
const TABS = [
  { id: 'overview',    label: 'Overview'      },
  { id: 'gap',         label: 'Gap Analysis'  },
  { id: 'fix',         label: 'How to Fix'    },
  { id: 'suggestions', label: 'Suggestions'  },
];

export default function ATSSimulator() {
  const [resumeText, setResumeText]   = useState('');
  const [hasResume, setHasResume]     = useState(false);
  const [editing, setEditing]         = useState(false);
  const [jobForm, setJobForm]         = useState({
    jobTitle: '', jobDescription: '', requiredSkills: '', experienceRequired: '',
  });
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [activeTab, setActiveTab]     = useState('overview');
  const resultsRef = useRef(null);

  useEffect(() => {
    api.get('/student/resume').then(res => {
      if (res.data.data?.text) { setResumeText(res.data.data.text); setHasResume(true); }
    }).finally(() => setPageLoading(false));
  }, []);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('resume', file);
    try {
      const res = await api.post('/student/resume', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResumeText(res.data.data.text);
      setHasResume(true);
      toast.success('Resume loaded!');
    } catch { toast.error('Upload failed'); }
    finally { e.target.value = ''; }
  };

  const handleSaveEdit = async () => {
    try {
      await api.put('/student/resume', { text: resumeText });
      setEditing(false);
      toast.success('Resume text updated');
    } catch { toast.error('Save failed'); }
  };

  const handleSimulate = async () => {
    if (!resumeText) return toast.error('Upload or paste your resume first');
    if (!jobForm.jobDescription) return toast.error('Enter a job description');
    setLoading(true);
    setResult(null);
    try {
      const skills = jobForm.requiredSkills.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
      const res = await api.post('/student/simulate', {
        jobTitle:           jobForm.jobTitle,
        jobDescription:     jobForm.jobDescription,
        requiredSkills:     skills,
        resumeText,
        experienceRequired: jobForm.experienceRequired ? Number(jobForm.experienceRequired) : 0,
      });
      setResult(res.data);
      setActiveTab('overview');
      toast.success('Simulation complete!');
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Simulation failed');
    } finally { setLoading(false); }
  };

  if (pageLoading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
    </div>
  );

  const fd   = result?.detailedFeedback || {};
  const vCfg = getVerdict(fd.overallVerdict);
  const VIcon = vCfg.icon;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-extrabold text-gray-900 mb-1">ATS Score Simulator</h1>
      <p className="text-gray-500 mb-8">Test your resume against any job description and get instant, targeted feedback.</p>

      {/* ── Input section ── */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">

        {/* Resume panel */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-gray-900">Your Resume</h3>
            <div className="flex gap-3">
              {hasResume && (
                <button onClick={() => { if (editing) handleSaveEdit(); else setEditing(true); }}
                  className="text-sm text-primary-600 hover:underline font-medium flex items-center gap-1">
                  {editing ? <><Save className="w-4 h-4" /> Save</> : <><Edit3 className="w-4 h-4" /> Edit</>}
                </button>
              )}
              <label className="text-sm text-primary-600 hover:underline font-medium cursor-pointer flex items-center gap-1">
                <Upload className="w-4 h-4" /> Upload
                <input type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={handleUpload} />
              </label>
            </div>
          </div>

          {editing ? (
            <textarea className="input min-h-[300px] text-sm font-mono"
              value={resumeText} onChange={e => setResumeText(e.target.value)} />
          ) : hasResume ? (
            <pre className="text-sm text-gray-600 bg-gray-50 rounded-lg p-4 max-h-[350px] overflow-y-auto whitespace-pre-wrap font-mono">
              {resumeText.slice(0, 3000)}{resumeText.length > 3000 ? '\n...(truncated for preview)' : ''}
            </pre>
          ) : (
            <div className="text-center py-10 text-gray-400">
              <Upload className="w-8 h-8 mx-auto mb-2" />
              <p className="text-sm mb-3">Upload a resume or paste text below</p>
              <textarea className="input min-h-[140px] text-sm" placeholder="Paste your resume text here..."
                value={resumeText} onChange={e => { setResumeText(e.target.value); setHasResume(!!e.target.value); }} />
            </div>
          )}
        </div>

        {/* Job description panel */}
        <div className="card">
          <h3 className="font-bold text-gray-900 mb-4">Job Description</h3>
          <div className="space-y-3">
            <div>
              <label className="label">Job Title</label>
              <input className="input" placeholder="e.g. Full Stack Developer"
                value={jobForm.jobTitle}
                onChange={e => setJobForm({ ...jobForm, jobTitle: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Required Skills <span className="text-gray-400 font-normal">(comma-separated)</span></label>
                <input className="input" placeholder="react, node.js, docker"
                  value={jobForm.requiredSkills}
                  onChange={e => setJobForm({ ...jobForm, requiredSkills: e.target.value })} />
              </div>
              <div>
                <label className="label">Years of Experience Required</label>
                <input className="input" type="number" min="0" max="30" placeholder="e.g. 3"
                  value={jobForm.experienceRequired}
                  onChange={e => setJobForm({ ...jobForm, experienceRequired: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="label">Full Job Description *</label>
              <textarea className="input min-h-[180px]" placeholder="Paste the full job description here..."
                value={jobForm.jobDescription}
                onChange={e => setJobForm({ ...jobForm, jobDescription: e.target.value })} />
            </div>
          </div>
          <button onClick={handleSimulate} disabled={loading}
            className="btn-primary w-full mt-4 flex items-center justify-center gap-2 disabled:opacity-50">
            {loading
              ? <><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" /> Analyzing...</>
              : <><Play className="w-5 h-5" /> Run ATS Simulation</>}
          </button>
        </div>
      </div>

      {/* ── Results section ── */}
      {result && (
        <div ref={resultsRef} className="space-y-6">

          {/* Verdict banner */}
          <div className={`flex items-center gap-4 rounded-xl border px-5 py-4 ${vCfg.color}`}>
            <VIcon className={`w-8 h-8 shrink-0 ${vCfg.text}`} />
            <div className="flex-1">
              <p className={`text-lg font-bold ${vCfg.text}`}>{vCfg.label}</p>
              <p className="text-sm text-gray-600">
                ATS Score: <strong>{result.atsScore}</strong> &nbsp;|&nbsp;
                Keyword: <strong>{result.keywordScore}</strong> &nbsp;|&nbsp;
                Semantic: <strong>{result.semanticScore}</strong>
              </p>
            </div>
            <span className={`text-3xl font-black ${vCfg.text}`}>{result.atsScore}<span className="text-base font-normal">/100</span></span>
          </div>

          {/* Score rings */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { score: result.atsScore,      label: 'ATS Score',          sub: 'Combined' },
              { score: result.keywordScore,  label: 'Keyword Match',      sub: `${result.matchedSkills?.length || 0}/${(result.matchedSkills?.length || 0) + (result.missingSkills?.length || 0)} skills` },
              { score: result.semanticScore, label: 'Semantic Relevance', sub: 'Content alignment' },
            ].map(s => (
              <div key={s.label} className="card flex flex-col items-center py-5">
                <ScoreRing score={s.score} size={90} strokeWidth={7} />
                <p className="text-sm font-semibold text-gray-700 mt-5">{s.label}</p>
                <p className="text-xs text-gray-400">{s.sub}</p>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200">
            <nav className="flex gap-1 -mb-px">
              {TABS.map(tab => (
                <button key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-primary-600 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}>
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab: Overview */}
          {activeTab === 'overview' && (
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Strengths */}
              {fd.strengths?.length > 0 && (
                <div className="card">
                  <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-green-600" /> Strengths
                  </h3>
                  <ul className="space-y-2">
                    {fd.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                        <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" /> {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {/* Weaknesses */}
              {fd.weaknesses?.length > 0 && (
                <div className="card">
                  <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <TrendingDown className="w-5 h-5 text-red-500" /> Areas to Improve
                  </h3>
                  <ul className="space-y-2">
                    {fd.weaknesses.map((w, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                        <XCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" /> {w}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {/* Skill cloud */}
              <div className="card lg:col-span-2">
                <h3 className="font-bold text-gray-900 mb-3">Skills at a Glance</h3>
                <p className="text-sm text-gray-500 mb-3">
                  <span className="text-green-600 font-medium">{result.matchedSkills?.length || 0} matched</span>
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="text-red-500 font-medium">{result.missingSkills?.length || 0} missing</span>
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="text-gray-600">{result.extractedSkills?.length || 0} extracted from resume</span>
                </p>
                <SkillCloud
                  skills={result.extractedSkills}
                  matchedSkills={result.matchedSkills}
                  missingSkills={result.missingSkills}
                />
              </div>
              {/* Skill radar */}
              {result.skillCategories && (
                <div className="card lg:col-span-2 max-w-md mx-auto w-full">
                  <h3 className="font-bold text-gray-900 mb-3">Skill Category Radar</h3>
                  <SkillRadar skillCategories={result.skillCategories} label="Your Skills" />
                </div>
              )}
            </div>
          )}

          {/* Tab: Gap Analysis */}
          {activeTab === 'gap' && (
            <div className="space-y-5">
              {/* Experience gap */}
              {fd.experienceGap ? (
                <div className="card border-orange-200 bg-orange-50">
                  <h3 className="font-bold text-orange-800 mb-3 flex items-center gap-2">
                    <Briefcase className="w-5 h-5" /> Experience Gap Detected
                  </h3>
                  <div className="flex flex-wrap gap-6 mb-3">
                    <div className="text-center">
                      <p className="text-2xl font-black text-orange-700">{fd.experienceGap.required}</p>
                      <p className="text-xs text-orange-600">Years Required</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-black text-gray-700">{fd.experienceGap.found ?? '?'}</p>
                      <p className="text-xs text-gray-500">Years on Resume</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-black text-red-600">{fd.experienceGap.gap > 0 ? `-${fd.experienceGap.gap}` : '0'}</p>
                      <p className="text-xs text-red-500">Gap</p>
                    </div>
                  </div>
                  <p className="text-sm text-orange-700">
                    Consider highlighting internships, personal projects, freelance work, and contributions to open-source to demonstrate relevant hands-on experience.
                  </p>
                </div>
              ) : (
                <div className="card border-green-200 bg-green-50 flex items-center gap-3">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <p className="text-sm text-green-800 font-medium">No experience gap detected based on available data.</p>
                </div>
              )}

              {/* Missing skills */}
              {result.missingSkills?.length > 0 ? (
                <div className="card">
                  <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <XCircle className="w-5 h-5 text-red-500" /> Missing Required Skills ({result.missingSkills.length})
                  </h3>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {result.missingSkills.map(s => (
                      <span key={s} className="badge-red">{s}</span>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400 flex items-center gap-1">
                    <Info className="w-3.5 h-3.5" />
                    These are skills explicitly listed in the job requirements that were not found in your resume.
                    Switch to the "How to Fix" tab for free learning resources.
                  </p>
                </div>
              ) : (
                <div className="card border-green-200 bg-green-50 flex items-center gap-3">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <p className="text-sm text-green-800 font-medium">All required skills were found in your resume!</p>
                </div>
              )}

              {/* Missing keywords in JD context */}
              {fd.missingKeywordsInContext?.length > 0 && (
                <div className="card">
                  <h3 className="font-bold text-gray-900 mb-1 flex items-center gap-2">
                    <Info className="w-5 h-5 text-primary-500" /> High-frequency JD Keywords Not in Resume
                  </h3>
                  <p className="text-xs text-gray-400 mb-3">
                    These words appear repeatedly in the job description but are absent from your resume. Adding them (where truthful) will boost your semantic score.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {fd.missingKeywordsInContext.map(kw => (
                      <span key={kw} className="badge-yellow">{kw}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Section gaps */}
              {fd.sectionGaps?.length > 0 && (
                <div className="card border-yellow-200 bg-yellow-50">
                  <h3 className="font-bold text-yellow-800 mb-3 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" /> Resume Section Issues
                  </h3>
                  <ul className="space-y-2">
                    {fd.sectionGaps.map((g, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-yellow-800">
                        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> {g}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Tab: How to Fix */}
          {activeTab === 'fix' && (
            <div>
              {fd.missingSkillsWithResources?.length > 0 ? (
                <>
                  <p className="text-sm text-gray-500 mb-4">
                    For each missing skill, free learning resources are listed below. Study these, add the skill to your resume, and re-run the simulation to track your improvement.
                  </p>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {fd.missingSkillsWithResources.map(({ skill, youtube, course }) => (
                      <div key={skill} className="card hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-2 mb-3">
                          <span className="w-8 h-8 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                            <XCircle className="w-4 h-4" />
                          </span>
                          <p className="font-semibold text-gray-900 capitalize">{skill}</p>
                        </div>
                        <div className="space-y-2">
                          {youtube && (
                            <a href={youtube} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-2 text-sm text-red-600 hover:text-red-700 hover:underline">
                              <Youtube className="w-4 h-4 shrink-0" />
                              Watch on YouTube
                              <ExternalLink className="w-3 h-3 ml-auto" />
                            </a>
                          )}
                          {course && (
                            <a href={course} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 hover:underline">
                              <BookOpen className="w-4 h-4 shrink-0" />
                              Free course / docs
                              <ExternalLink className="w-3 h-3 ml-auto" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="card text-center py-12">
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                  <p className="font-semibold text-gray-800">No missing skills to study!</p>
                  <p className="text-sm text-gray-500 mt-1">All required skills were found in your resume.</p>
                </div>
              )}
            </div>
          )}

          {/* Tab: Suggestions */}
          {activeTab === 'suggestions' && (
            <div className="card">
              <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-yellow-500" /> Targeted Suggestions
              </h3>
              {result.suggestions?.length > 0 ? (
                <ul className="space-y-3">
                  {result.suggestions.map((s, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <span className="w-6 h-6 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span className="text-gray-700 leading-relaxed">{s}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-400">No suggestions generated.</p>
              )}
              {/* Quick link to How to Fix */}
              {result.missingSkills?.length > 0 && (
                <button onClick={() => setActiveTab('fix')}
                  className="mt-5 flex items-center gap-2 text-sm text-primary-600 font-medium hover:underline">
                  <ChevronRight className="w-4 h-4" /> View free learning resources for missing skills
                </button>
              )}
            </div>
          )}

        </div>
      )}
    </div>
  );
}
