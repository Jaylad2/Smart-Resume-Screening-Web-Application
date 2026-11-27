import { X, Lightbulb, TrendingUp, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';

export default function ResumeImprovements({ data, onClose }) {
  if (!data) return null;

  const { overallScore, strengths, improvements, missingKeywords, atsReadability, recommendedSections, summary } = data;

  const priorityColors = {
    High: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', badge: 'badge-red' },
    Medium: { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-700', badge: 'badge-yellow' },
    Low: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', badge: 'badge-blue' },
  };

  const categoryIcons = {
    Format: '📄',
    Content: '✍️',
    Keywords: '🔑',
    Impact: '💥',
    ATS: '🤖',
  };

  const atsColors = {
    Poor: 'text-red-600',
    Fair: 'text-yellow-600',
    Good: 'text-green-600',
    Excellent: 'text-emerald-600',
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-primary-600 to-primary-700 text-white px-6 py-4 flex justify-between items-center rounded-t-2xl">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6" />
            <div>
              <h2 className="text-xl font-bold">AI Resume Analysis</h2>
              <p className="text-primary-100 text-sm">Powered by Gemini AI</p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Overall Score & Summary */}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="card bg-gradient-to-br from-primary-50 to-primary-100 border-primary-200">
              <h3 className="text-sm font-semibold text-primary-700 mb-1">Overall Score</h3>
              <p className="text-4xl font-bold text-primary-600">{overallScore}<span className="text-xl">/100</span></p>
            </div>
            <div className="card bg-gradient-to-br from-green-50 to-green-100 border-green-200">
              <h3 className="text-sm font-semibold text-green-700 mb-1">ATS Readability</h3>
              <p className={`text-2xl font-bold ${atsColors[atsReadability] || 'text-gray-600'}`}>{atsReadability}</p>
            </div>
            <div className="card bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <h3 className="text-sm font-semibold text-blue-700 mb-1">Improvements</h3>
              <p className="text-4xl font-bold text-blue-600">{improvements.length}</p>
            </div>
          </div>

          {/* AI Summary */}
          <div className="card bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
            <div className="flex items-start gap-3">
              <Lightbulb className="w-5 h-5 text-purple-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-purple-900 mb-2">AI Assessment</h3>
                <p className="text-purple-800 text-sm leading-relaxed">{summary}</p>
              </div>
            </div>
          </div>

          {/* Strengths */}
          {strengths.length > 0 && (
            <div className="card border-green-200 bg-green-50/30">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <h3 className="font-bold text-green-900">Your Strengths</h3>
              </div>
              <ul className="space-y-2">
                {strengths.map((strength, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-green-800">
                    <span className="text-green-500 mt-0.5">✓</span>
                    <span>{strength}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Improvement Suggestions */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-primary-600" />
              <h3 className="font-bold text-gray-900 text-lg">Suggested Improvements</h3>
            </div>
            {improvements.length === 0 ? (
              <div className="card bg-gray-50 text-center py-8">
                <p className="text-gray-500">No specific improvements suggested at this time.</p>
                <p className="text-sm text-gray-400 mt-2">Your resume looks good overall!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {improvements
                  .sort((a, b) => {
                    const priority = { High: 3, Medium: 2, Low: 1 };
                    return priority[b.priority] - priority[a.priority];
                  })
                  .map((item, i) => {
                    const colors = priorityColors[item.priority] || priorityColors.Low;
                    return (
                      <div key={i} className={`card ${colors.bg} ${colors.border} transition-all hover:shadow-md`}>
                        <div className="flex items-start gap-3">
                          <span className="text-2xl">{categoryIcons[item.category] || '💡'}</span>
                          <div className="flex-1">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`${colors.badge} text-xs`}>{item.priority}</span>
                                <span className="badge-gray text-xs">{item.category}</span>
                              </div>
                            </div>
                            <h4 className={`font-semibold ${colors.text} text-sm mb-1`}>{item.issue}</h4>
                            <p className="text-gray-700 text-sm mb-2">{item.suggestion}</p>
                            {item.example && (
                              <div className="bg-white/60 rounded-lg p-3 text-xs">
                                <span className="font-semibold text-gray-600">Example:</span>
                                <pre className="mt-1 text-gray-700 whitespace-pre-wrap font-mono">{item.example}</pre>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Missing Keywords */}
          {missingKeywords.length > 0 && (
            <div className="card border-orange-200 bg-orange-50/30">
              <div className="flex items-center gap-2 mb-3">
                <AlertCircle className="w-5 h-5 text-orange-600" />
                <h3 className="font-bold text-orange-900">Missing Keywords</h3>
              </div>
              <p className="text-sm text-orange-800 mb-3">Consider adding these industry keywords to improve ATS matching:</p>
              <div className="flex flex-wrap gap-2">
                {missingKeywords.map((kw, i) => (
                  <span key={i} className="badge-orange text-xs">{kw}</span>
                ))}
              </div>
            </div>
          )}

          {/* Recommended Sections */}
          {recommendedSections.length > 0 && (
            <div className="card border-blue-200 bg-blue-50/30">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-blue-900">Recommended Sections</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {recommendedSections.map((section, i) => (
                  <span key={i} className="badge-blue text-xs">{section}</span>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button onClick={onClose} className="btn-secondary">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
