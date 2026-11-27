import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import SkillCloud from '../../components/SkillCloud';
import ScoreRing from '../../components/ScoreRing';
import {
  History, ChevronDown, ChevronUp, Download, Calendar, Target,
  TrendingUp, Award, BarChart2, Filter, CheckCircle, XCircle,
  AlertTriangle, BookOpen, Briefcase, ChevronRight,
} from 'lucide-react';

const VERDICT = {
  strong:   { label: 'Strong',   badge: 'bg-green-100  text-green-800'  },
  moderate: { label: 'Moderate', badge: 'bg-blue-100   text-blue-800'   },
  weak:     { label: 'Weak',     badge: 'bg-yellow-100 text-yellow-800' },
  poor:     { label: 'Poor',     badge: 'bg-red-100    text-red-800'    },
};

const scoreColor = (s) =>
  s >= 70 ? 'text-green-600 bg-green-50' :
  s >= 40 ? 'text-yellow-600 bg-yellow-50' :
            'text-red-600 bg-red-50';

export default function SimulationHistory() {
  const [sims, setSims]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [detail, setDetail]     = useState(null);
  const [sort, setSort]         = useState('newest');
  const [filter, setFilter]     = useState('all');

  useEffect(() => {
    api.get('/student/simulations')
      .then(r => setSims(r.data))
      .finally(() => setLoading(false));
  }, []);

  const loadDetail = async (id) => {
    if (expanded === id) { setExpanded(null); setDetail(null); return; }
    try {
      const res = await api.get(`/student/simulations/${id}`);
      setDetail(res.data);
      setExpanded(id);
    } catch { /* ignore */ }
  };

  // ── Enriched CSV export ────────────────────────────────────────
  const exportCSV = () => {
    const cols = [
      'Date', 'Job Title', 'Verdict',
      'ATS Score', 'Keyword Score', 'Semantic Score',
      'Matched Skills', 'Missing Skills', 'Total Extracted Skills',
      'Exp Required (yrs)', 'Exp Found (yrs)', 'Exp Gap',
      'Missing Sections',
    ];
    const rows = sims.map(s => {
      const df  = s.detailedFeedback || {};
      const exp = df.experienceGap   || {};
      return [
        new Date(s.createdAt).toLocaleDateString(),
        `"${(s.jobTitle || '').replace(/"/g, '""')}"`,
        df.overallVerdict || '',
        s.atsScore, s.keywordScore, s.semanticScore,
        `"${(s.matchedSkills  || []).join('; ')}"`,
        `"${(s.missingSkills  || []).join('; ')}"`,
        s.extractedSkills?.length || 0,
        exp.required ?? '',
        exp.found    ?? '',
        exp.gap      != null ? exp.gap : '',
        `"${(df.sectionGaps  || []).join('; ')}"`,
      ].join(',');
    });

    const blob = new Blob([cols.join(',') + '\n' + rows.join('\n')], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `resume_simulations_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Derived stats ──────────────────────────────────────────────
  const avgScore  = sims.length ? Math.round(sims.reduce((a, s) => a + s.atsScore, 0) / sims.length) : 0;
  const bestScore = sims.length ? Math.max(...sims.map(s => s.atsScore)) : 0;
  const trend     = sims.length >= 2 ? (sims[0].atsScore - sims[sims.length - 1].atsScore) : null;

  const sortedFiltered = [...sims]
    .filter(s => filter === 'all' || (s.detailedFeedback?.overallVerdict || '') === filter)
    .sort((a, b) => {
      if (sort === 'newest')     return new Date(b.createdAt) - new Date(a.createdAt);
      if (sort === 'oldest')     return new Date(a.createdAt) - new Date(b.createdAt);
      if (sort === 'score-high') return b.atsScore - a.atsScore;
      if (sort === 'score-low')  return a.atsScore - b.atsScore;
      return 0;
    });

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <History className="w-7 h-7 text-primary-600" /> Simulation History
          </h1>
          <p className="text-gray-500">{sims.length} simulation{sims.length !== 1 ? 's' : ''} run</p>
        </div>
        <div className="flex gap-2 shrink-0">
          {sims.length > 0 && (
            <button onClick={exportCSV}
              className="btn-secondary text-sm py-2 px-4 flex items-center gap-1.5">
              <Download className="w-4 h-4" /> Export CSV
            </button>
          )}
          <Link to="/student/simulate" className="btn-primary text-sm py-2 px-4 flex items-center gap-1.5">
            <Target className="w-4 h-4" /> New Simulation
          </Link>
        </div>
      </div>

      {sims.length === 0 ? (
        <div className="card text-center py-16 text-gray-400">
          <Target className="w-12 h-12 mx-auto mb-3" />
          <p className="mb-4 font-medium">No simulations yet.</p>
          <Link to="/student/simulate" className="btn-primary">Run Your First Simulation</Link>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            {[
              { icon: BarChart2,  label: 'Total Runs',  value: sims.length,  color: 'bg-primary-50 text-primary-600' },
              { icon: Target,     label: 'Avg Score',   value: avgScore,     color: 'bg-blue-50 text-blue-600' },
              { icon: Award,      label: 'Best Score',  value: bestScore,    color: 'bg-yellow-50 text-yellow-600' },
              {
                icon: TrendingUp,
                label: 'Overall Trend',
                value: trend !== null ? (trend >= 0 ? `+${trend}` : `${trend}`) : '—',
                color: trend > 0 ? 'bg-green-50 text-green-600' : trend < 0 ? 'bg-red-50 text-red-600' : 'bg-gray-50 text-gray-500',
              },
            ].map(s => (
              <div key={s.label} className="card flex items-center gap-3 py-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.color}`}>
                  <s.icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900">{s.value}</p>
                  <p className="text-xs text-gray-500">{s.label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Low score prompt */}
          {sims[0]?.atsScore < 50 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-5 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-800">Your latest score is below 50</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Open the simulation below → "How to Fix" tab for free learning resources, update your resume via the{' '}
                  <Link to="/student/editor" className="underline font-medium">Resume Editor</Link>, then re-run.
                </p>
              </div>
            </div>
          )}

          {/* Sort + Filter */}
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <Filter className="w-4 h-4 text-gray-400 shrink-0" />
            <select value={sort} onChange={e => setSort(e.target.value)}
              className="text-sm border border-gray-300 rounded-md px-2 py-1.5 focus:ring-1 focus:ring-primary-500 outline-none">
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="score-high">Score: High → Low</option>
              <option value="score-low">Score: Low → High</option>
            </select>
            <select value={filter} onChange={e => setFilter(e.target.value)}
              className="text-sm border border-gray-300 rounded-md px-2 py-1.5 focus:ring-1 focus:ring-primary-500 outline-none">
              <option value="all">All Verdicts</option>
              <option value="strong">Strong</option>
              <option value="moderate">Moderate</option>
              <option value="weak">Weak</option>
              <option value="poor">Poor</option>
            </select>
            <p className="text-xs text-gray-400 ml-auto">
              {sortedFiltered.length} of {sims.length} shown
            </p>
          </div>

          {/* List */}
          <div className="space-y-3">
            {sortedFiltered.map(s => {
              const vCfg = VERDICT[s.detailedFeedback?.overallVerdict] || null;
              return (
                <div key={s._id} className="card p-0 overflow-hidden hover:shadow-md transition-shadow">
                  {/* Row */}
                  <div
                    className="flex items-center gap-4 px-5 py-4 cursor-pointer"
                    onClick={() => loadDetail(s._id)}
                  >
                    <div className={`w-14 h-14 rounded-xl flex flex-col items-center justify-center font-bold shrink-0 ${scoreColor(s.atsScore)}`}>
                      <span className="text-lg leading-none">{s.atsScore}</span>
                      <span className="text-[10px] font-normal mt-0.5">ATS</span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-gray-900 truncate">{s.jobTitle}</p>
                        {vCfg && (
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${vCfg.badge}`}>
                            {vCfg.label}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(s.createdAt).toLocaleString()}
                        </span>
                        <span>KW: <strong className="text-gray-600">{s.keywordScore}</strong></span>
                        <span>SM: <strong className="text-gray-600">{s.semanticScore}</strong></span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="badge-green text-xs hidden sm:inline-flex">{s.matchedSkills?.length || 0} matched</span>
                      <span className="badge-red text-xs hidden sm:inline-flex">{s.missingSkills?.length || 0} missing</span>
                      {expanded === s._id
                        ? <ChevronUp className="w-5 h-5 text-gray-400" />
                        : <ChevronDown className="w-5 h-5 text-gray-400" />}
                    </div>
                  </div>

                  {/* Expanded detail */}
                  {expanded === s._id && detail && (
                    <div className="border-t border-gray-100 bg-gray-50/70 px-5 py-5 space-y-5">

                      {/* Score rings */}
                      <div className="flex flex-wrap gap-6">
                        {[
                          { label: 'ATS Score', score: detail.atsScore },
                          { label: 'Keywords',  score: detail.keywordScore },
                          { label: 'Semantic',  score: detail.semanticScore },
                        ].map(r => (
                          <div key={r.label} className="flex flex-col items-center">
                            <ScoreRing score={r.score} size={64} strokeWidth={5} />
                            <p className="text-xs text-gray-500 mt-3">{r.label}</p>
                          </div>
                        ))}
                      </div>

                      {/* Strengths / Weaknesses */}
                      {detail.detailedFeedback && (
                        <div className="grid sm:grid-cols-2 gap-4">
                          {detail.detailedFeedback.strengths?.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wide text-green-700 mb-2 flex items-center gap-1">
                                <CheckCircle className="w-3.5 h-3.5" /> Strengths
                              </p>
                              <ul className="space-y-1.5">
                                {detail.detailedFeedback.strengths.map((str, i) => (
                                  <li key={i} className="text-sm text-gray-700 flex items-start gap-1.5">
                                    <span className="text-green-500 shrink-0">✓</span> {str}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {detail.detailedFeedback.weaknesses?.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wide text-red-600 mb-2 flex items-center gap-1">
                                <XCircle className="w-3.5 h-3.5" /> Areas to Improve
                              </p>
                              <ul className="space-y-1.5">
                                {detail.detailedFeedback.weaknesses.map((w, i) => (
                                  <li key={i} className="text-sm text-gray-700 flex items-start gap-1.5">
                                    <span className="text-red-400 shrink-0">✗</span> {w}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Experience gap */}
                      {detail.detailedFeedback?.experienceGap?.required > 0 && (
                        <div className="flex items-start gap-3 bg-orange-50 border border-orange-200 rounded-lg px-4 py-3">
                          <Briefcase className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
                          <p className="text-sm text-orange-800">
                            <span className="font-semibold">Experience Gap:</span>{' '}
                            Role requires {detail.detailedFeedback.experienceGap.required}+ yrs;
                            your resume shows {detail.detailedFeedback.experienceGap.found ?? 'unspecified'} yrs
                            {detail.detailedFeedback.experienceGap.gap > 0 &&
                              ` — ${detail.detailedFeedback.experienceGap.gap}-year gap`}.
                          </p>
                        </div>
                      )}

                      {/* Skills cloud */}
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-2">Skills</h4>
                        <SkillCloud
                          skills={detail.extractedSkills}
                          matchedSkills={detail.matchedSkills}
                          missingSkills={detail.missingSkills}
                        />
                      </div>

                      {/* Learning resources */}
                      {detail.detailedFeedback?.missingSkillsWithResources?.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                            <BookOpen className="w-4 h-4 text-primary-500" /> Free Resources for Missing Skills
                          </h4>
                          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {detail.detailedFeedback.missingSkillsWithResources.map(({ skill, youtube, course }) => (
                              <div key={skill} className="bg-white rounded-lg border border-gray-200 px-3 py-2.5">
                                <p className="text-xs font-semibold text-gray-800 capitalize mb-1.5">{skill}</p>
                                <div className="flex gap-3 text-xs">
                                  {youtube && (
                                    <a href={youtube} target="_blank" rel="noopener noreferrer"
                                      className="text-red-600 hover:underline">YouTube</a>
                                  )}
                                  {course && (
                                    <a href={course} target="_blank" rel="noopener noreferrer"
                                      className="text-primary-600 hover:underline">Free Course</a>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Suggestions */}
                      {detail.suggestions?.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-700 mb-2">Suggestions</h4>
                          <ul className="space-y-1.5">
                            {detail.suggestions.map((sg, i) => (
                              <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                                <span className="text-primary-400 shrink-0 mt-0.5">•</span> {sg}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Action buttons */}
                      <div className="flex flex-wrap gap-2 pt-1 border-t border-gray-200">
                        <Link to="/student/editor"
                          className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1">
                          Update Resume <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                        <Link to="/student/simulate"
                          className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1">
                          Re-run Simulation <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {sortedFiltered.length === 0 && (
            <div className="card text-center py-10 text-sm text-gray-400">
              No simulations match the current filter.
            </div>
          )}
        </>
      )}
    </div>
  );
}
