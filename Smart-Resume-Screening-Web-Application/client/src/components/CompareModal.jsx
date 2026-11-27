import { useState, useEffect } from 'react';
import { X, Sparkles, Trophy, Loader2, CheckCircle, BarChart3 } from 'lucide-react';
import SkillRadar from './SkillRadar';
import api from '../services/api';

const METRICS = [
  { label: 'Total Score',    key: 'totalScore',    suffix: '/100', max: 100 },
  { label: 'Keyword Match',  key: 'keywordScore',  suffix: '/100', max: 100 },
  { label: 'Semantic Score', key: 'semanticScore', suffix: '/100', max: 100 },
  { label: 'Experience',     key: 'experience',    suffix: ' yrs' },
  { label: 'Skills Found',   fn: c => c.extractedSkills?.length || 0 },
  { label: 'Skills Matched', fn: c => c.matchedSkills?.length || 0 },
];

export default function CompareModal({ candidateA, candidateB, batchId, onClose }) {
  const [aiInsight, setAiInsight] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError,   setAiError]   = useState('');

  useEffect(() => {
    if (!candidateA || !candidateB || !batchId) return;
    setAiLoading(true);
    setAiInsight(null);
    setAiError('');
    api.post('/recruiter/compare', {
      batchId,
      resultIdA: candidateA._id,
      resultIdB: candidateB._id,
    })
      .then(r => setAiInsight(r.data))
      .catch(() => setAiError('AI comparison unavailable.'))
      .finally(() => setAiLoading(false));
  }, [candidateA?._id, candidateB?._id, batchId]);

  if (!candidateA || !candidateB) return null;

  const scoreA = candidateA.totalScore ?? 0;
  const scoreB = candidateB.totalScore ?? 0;
  const isTie = scoreA === scoreB;
  const winnerIsA = scoreA > scoreB;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={e => e.stopPropagation()}>

        {/* ── Header ──────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white z-10">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" /> Compare Candidates
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">

          {/* ── Candidate header cards ───────────────────────────── */}
          <div className="grid grid-cols-2 gap-4">
            {[candidateA, candidateB].map((c, ci) => {
              const isHigher = !isTie && (ci === 0 ? winnerIsA : !winnerIsA);
              return (
                <div key={ci} className={`text-center p-4 rounded-xl border-2 transition-all ${
                  isHigher
                    ? ci === 0 ? 'border-primary-400 bg-primary-50' : 'border-emerald-400 bg-emerald-50'
                    : 'border-gray-200 bg-gray-50'
                }`}>
                  {isTie && (
                    <p className="text-xs font-bold uppercase tracking-wide mb-1 text-gray-500">
                      Tie
                    </p>
                  )}
                  {isHigher && (
                    <p className={`text-xs font-bold uppercase tracking-wide mb-1 ${ci === 0 ? 'text-primary-600' : 'text-emerald-600'}`}>
                      Higher Score
                    </p>
                  )}
                  <p className="font-bold text-gray-900 text-lg">{c.candidateName || `Candidate ${ci === 0 ? 'A' : 'B'}`}</p>
                  <p className="text-sm text-gray-500">{c.email || '—'}</p>
                  <div className={`mt-2 text-2xl font-extrabold ${c.totalScore >= 70 ? 'text-green-600' : c.totalScore >= 40 ? 'text-yellow-600' : 'text-red-600'}`}>
                    {c.totalScore}<span className="text-sm font-normal text-gray-400">/100</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{c.experience ?? 0} yrs exp · {c.extractedSkills?.length || 0} skills</p>
                </div>
              );
            })}
          </div>

          {/* ── Score bars ───────────────────────────────────────── */}
          <div className="card bg-gradient-to-br from-gray-50 to-white">
            <h3 className="font-semibold text-gray-700 mb-4 text-xs uppercase tracking-wide flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-gray-600" />
              Score Breakdown
            </h3>
            <div className="grid grid-cols-[1fr,auto,1fr] items-center gap-4 mb-4 pb-3 border-b border-gray-200">
              <p className="text-sm font-bold text-primary-700 truncate">
                {candidateA.candidateName?.split(' ')[0] || 'Candidate A'}
              </p>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider w-28 text-center">Metric</span>
              <p className="text-sm font-bold text-emerald-700 truncate text-right">
                {candidateB.candidateName?.split(' ')[0] || 'Candidate B'}
              </p>
            </div>
            <div className="space-y-5">
              {METRICS.map(f => {
                const valA = f.fn ? f.fn(candidateA) : (candidateA[f.key] ?? 0);
                const valB = f.fn ? f.fn(candidateB) : (candidateB[f.key] ?? 0);
                const rangeMax = Math.max(f.max || 0, valA, valB, 1);
                const aWins = valA > valB;
                const bWins = valB > valA;
                const isMetricTie = valA === valB;
                const widthA = Math.min((valA / rangeMax) * 100, 100);
                const widthB = Math.min((valB / rangeMax) * 100, 100);
                const diff = Math.abs(valA - valB);

                return (
                  <div key={f.label}>
                    <div className="grid grid-cols-[1fr,auto,1fr] items-center gap-4 mb-1.5">
                      {/* A Score */}
                      <div className="flex items-center justify-between">
                        <span className={`text-base font-extrabold transition-colors ${aWins ? 'text-primary-700' : isMetricTie ? 'text-gray-600' : 'text-gray-400'}`}>
                          {valA}{f.suffix || ''}
                        </span>
                        {aWins && (
                          <div className="flex items-center gap-1 bg-primary-100 px-2 py-0.5 rounded-full">
                            <CheckCircle className="w-3.5 h-3.5 text-primary-600" />
                            <span className="text-[10px] font-bold text-primary-700">+{diff}{f.suffix || ''}</span>
                          </div>
                        )}
                      </div>
                      {/* Metric Label */}
                      <span className="text-xs text-gray-600 text-center font-semibold w-28 shrink-0 uppercase tracking-wide">
                        {f.label}
                      </span>
                      {/* B Score */}
                      <div className="flex items-center justify-between flex-row-reverse">
                        <span className={`text-base font-extrabold transition-colors ${bWins ? 'text-emerald-700' : isMetricTie ? 'text-gray-600' : 'text-gray-400'}`}>
                          {valB}{f.suffix || ''}
                        </span>
                        {bWins && (
                          <div className="flex items-center gap-1 bg-emerald-100 px-2 py-0.5 rounded-full">
                            <span className="text-[10px] font-bold text-emerald-700">+{diff}{f.suffix || ''}</span>
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Progress Bars */}
                    <div className="grid grid-cols-[1fr,auto,1fr] items-center gap-4">
                      {/* A Bar */}
                      <div className="relative">
                        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden shadow-inner">
                          <div
                            className={`h-3 rounded-full transition-all duration-700 ease-out ${
                              aWins
                                ? 'bg-gradient-to-r from-primary-500 to-primary-600 shadow-sm'
                                : isMetricTie
                                  ? 'bg-gradient-to-r from-gray-400 to-gray-500'
                                  : 'bg-gray-300'
                            }`}
                            style={{ width: `${widthA}%` }}
                          />
                        </div>
                        {widthA > 15 && (
                          <span className="absolute inset-0 flex items-center px-2 text-[9px] font-bold text-white">
                            {Math.round(widthA)}%
                          </span>
                        )}
                      </div>

                      {/* Center indicator */}
                      <div className="w-28 shrink-0 flex justify-center">
                        {isMetricTie && (
                          <span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                            TIE
                          </span>
                        )}
                      </div>

                      {/* B Bar */}
                      <div className="relative">
                        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden shadow-inner">
                          <div
                            className={`h-3 rounded-full transition-all duration-700 ease-out ${
                              bWins
                                ? 'bg-gradient-to-l from-emerald-500 to-emerald-600 shadow-sm'
                                : isMetricTie
                                  ? 'bg-gradient-to-l from-gray-400 to-gray-500'
                                  : 'bg-gray-300'
                            }`}
                            style={{ width: `${widthB}%` }}
                          />
                        </div>
                        {widthB > 15 && (
                          <span className="absolute inset-0 flex items-center justify-end px-2 text-[9px] font-bold text-white">
                            {Math.round(widthB)}%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Skills side-by-side ──────────────────────────────── */}
          <div className="grid grid-cols-2 gap-4">
            {[candidateA, candidateB].map((c, ci) => (
              <div key={ci} className="card">
                <h4 className={`text-sm font-semibold mb-3 ${ci === 0 ? 'text-primary-700' : 'text-emerald-700'}`}>
                  {c.candidateName?.split(' ')[0] || (ci === 0 ? 'A' : 'B')} — Skills
                </h4>
                {c.matchedSkills?.length > 0 && (
                  <div className="mb-2">
                    <p className="text-xs text-green-600 font-semibold mb-1">Matched ({c.matchedSkills.length})</p>
                    <div className="flex flex-wrap gap-1">
                      {c.matchedSkills.slice(0, 10).map(s => (
                        <span key={s} className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">{s}</span>
                      ))}
                    </div>
                  </div>
                )}
                {c.missingSkills?.length > 0 && (
                  <div>
                    <p className="text-xs text-red-600 font-semibold mb-1">Missing ({c.missingSkills.length})</p>
                    <div className="flex flex-wrap gap-1">
                      {c.missingSkills.slice(0, 8).map(s => (
                        <span key={s} className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">{s}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* ── Skill Radar overlay ──────────────────────────────── */}
          <div className="card">
            <h3 className="font-semibold text-gray-700 mb-4 text-xs uppercase tracking-wide">Skill Category Radar</h3>
            <div className="flex justify-center">
              <SkillRadar
                skillCategories={candidateA.skillCategories}
                label={candidateA.candidateName || 'Candidate A'}
                compareCategories={candidateB.skillCategories}
                compareLabel={candidateB.candidateName || 'Candidate B'}
              />
            </div>
          </div>

          {/* ── Gemini AI Recommendation ─────────────────────────── */}
          <div className="card border-purple-200 bg-purple-50">
            <h3 className="font-semibold text-purple-800 mb-3 flex items-center gap-2 text-xs uppercase tracking-wide">
              <Sparkles className="w-4 h-4" /> AI Hiring Recommendation
            </h3>

            {aiLoading && (
              <div className="flex items-center gap-3 py-4 text-purple-600">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-sm">Gemini is analysing both candidates…</span>
              </div>
            )}

            {!aiLoading && aiError && (
              <p className="text-sm text-gray-500">{aiError}</p>
            )}

            {!aiLoading && aiInsight && (
              <div className="space-y-3">
                {/* Winner banner */}
                {aiInsight.winnerName && aiInsight.winnerName !== 'N/A' && (
                  <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3 border border-purple-200">
                    <Trophy className="w-6 h-6 text-yellow-500 shrink-0" />
                    <div>
                      <p className="font-bold text-gray-900">Recommended: {aiInsight.winnerName}</p>
                      <p className="text-sm text-purple-700">{aiInsight.recommendation}</p>
                    </div>
                  </div>
                )}
                {/* Per-candidate strengths */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { name: candidateA.candidateName, reason: aiInsight.reasonA, ci: 0 },
                    { name: candidateB.candidateName, reason: aiInsight.reasonB, ci: 1 },
                  ].filter(item => item.reason).map(item => (
                    <div key={item.ci} className="bg-white rounded-xl px-3 py-2 border border-purple-100">
                      <p className={`text-xs font-semibold mb-1 ${item.ci === 0 ? 'text-primary-600' : 'text-emerald-600'}`}>
                        {item.name?.split(' ')[0] || (item.ci === 0 ? 'A' : 'B')}
                      </p>
                      <p className="text-xs text-gray-600 leading-relaxed">{item.reason}</p>
                    </div>
                  ))}
                </div>
                {/* Decision reasoning */}
                {aiInsight.decisionReasoning && (
                  <p className="text-sm text-purple-800 leading-relaxed bg-white rounded-xl px-4 py-3 border border-purple-100">
                    {aiInsight.decisionReasoning}
                  </p>
                )}
              </div>
            )}

            {!aiLoading && !aiInsight && !aiError && !batchId && (
              <p className="text-sm text-gray-400">AI comparison requires batch context.</p>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
