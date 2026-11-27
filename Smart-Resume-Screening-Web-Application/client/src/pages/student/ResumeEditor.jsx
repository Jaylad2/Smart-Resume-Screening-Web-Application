import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import SkillCloud from '../../components/SkillCloud';
import ResumeImprovements from '../../components/ResumeImprovements';
import { Save, ArrowLeft, Upload, Type, Eye, FileText, CheckCircle, XCircle, RotateCcw, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';

// Client-side skill extraction (mirrors backend list for real-time feedback)
const SKILL_LIST = [
  'javascript','typescript','python','java','c\\+\\+','c#','ruby','php','swift','kotlin','go','rust',
  'scala','perl','r','matlab','html','css','sass','less','react','angular','vue','svelte','next\\.js',
  'nuxt','gatsby','jquery','bootstrap','tailwind','material.ui','redux','graphql','rest','node\\.js',
  'express','django','flask','spring','laravel','asp\\.net','rails','fastapi','nestjs','mongodb',
  'mysql','postgresql','sqlite','redis','elasticsearch','firebase','dynamodb','cassandra','oracle',
  'sql.server','aws','azure','gcp','docker','kubernetes','jenkins','terraform','ansible','ci/cd',
  'git','linux','nginx','apache','react.native','flutter','ionic','xamarin','android','ios',
  'machine.learning','deep.learning','nlp','computer.vision','tensorflow','pytorch','keras',
  'pandas','numpy','scikit-learn','data.analysis','data.science','big.data','hadoop','spark',
  'power.bi','tableau','communication','leadership','teamwork','problem.solving',
  'project.management','agile','scrum','critical.thinking','time.management','adaptability',
  'figma','sketch','adobe.xd','photoshop','illustrator','ui/ux','wireframing','prototyping',
  'jira','confluence','slack','trello','vs.code','intellij','webpack','vite','babel',
  'jest','mocha','cypress','selenium','playwright',
  'microservices','serverless','blockchain','devops','devsecops','api.design',
  'socket\\.io','websockets','oauth','jwt','saas','responsive.design','accessibility','seo',
  'unit.testing','integration.testing','tdd','bdd','debugging','performance.optimization',
];

function extractSkillsLocal(text) {
  if (!text) return [];
  const lower = text.toLowerCase();
  return SKILL_LIST.filter(s => {
    const pattern = new RegExp(`\\b${s.replace(/\./g, '[.\\s]?')}\\b`, 'i');
    return pattern.test(lower);
  }).map(s => s.replace(/\\/g, '').replace(/\./g, ' '));
}

export default function ResumeEditor() {
  const [resumeText, setResumeText] = useState('');
  const [originalText, setOriginalText] = useState('');
  const [liveSkills, setLiveSkills] = useState([]);
  const [savedSkills, setSavedSkills] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('edit'); // 'edit' | 'preview'
  const [hasChanges, setHasChanges] = useState(false);
  const [fileName, setFileName] = useState(null);
  const [aiImprovements, setAiImprovements] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    api.get('/student/resume').then(res => {
      const data = res.data.data;
      if (data?.text) {
        setResumeText(data.text);
        setOriginalText(data.text);
        setSavedSkills(data.extractedSkills || []);
        setLiveSkills(extractSkillsLocal(data.text));
        setFileName(data.fileName || null);
      }
    }).finally(() => setLoading(false));
  }, []);

  // Real-time skill extraction with debounce
  const updateSkills = useCallback((text) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setLiveSkills(extractSkillsLocal(text));
    }, 300);
  }, []);

  const handleTextChange = (e) => {
    const val = e.target.value;
    setResumeText(val);
    setHasChanges(val !== originalText);
    updateSkills(val);
  };

  const handleSave = async () => {
    if (!resumeText.trim()) return toast.error('Resume text cannot be empty');
    setSaving(true);
    try {
      const res = await api.put('/student/resume', { text: resumeText });
      const data = res.data.data;
      setSavedSkills(data.extractedSkills || []);
      setOriginalText(resumeText);
      setHasChanges(false);
      toast.success('Resume saved successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('resume', file);
    try {
      const res = await api.post('/student/resume', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const data = res.data.data;
      setResumeText(data.text);
      setOriginalText(data.text);
      setSavedSkills(data.extractedSkills || []);
      setLiveSkills(extractSkillsLocal(data.text));
      setFileName(data.fileName || file.name);
      setHasChanges(false);
      toast.success('Resume uploaded! You can now edit the text.');
    } catch (err) {
      toast.error('Upload failed');
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = () => {
    if (!confirm('Discard all changes and revert to last saved version?')) return;
    setResumeText(originalText);
    setLiveSkills(extractSkillsLocal(originalText));
    setHasChanges(false);
  };

  const handleImproveWithAI = async () => {
    if (!resumeText.trim()) {
      toast.error('Please add resume text first');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await api.post('/student/improve', { 
        resumeText,
        targetRole: '' // Could add input field for this later
      });
      setAiImprovements(res.data.data);
      toast.success('AI analysis complete!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Analysis failed. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  // Compute new/removed skills compared to saved version
  const newSkills = liveSkills.filter(s => !savedSkills.includes(s));
  const removedSkills = savedSkills.filter(s => !liveSkills.includes(s));

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div></div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Link to="/student" className="text-gray-400 hover:text-gray-600 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">Resume Editor</h1>
            <p className="text-gray-500 text-sm">Edit your resume text to optimize for specific jobs. Skills update in real-time.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={handleImproveWithAI} 
            disabled={analyzing || !resumeText.trim()}
            className="btn-accent text-sm py-2 px-4 flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Sparkles className="w-4 h-4" /> {analyzing ? 'Analyzing...' : 'Improve with AI'}
          </button>
          <label className="btn-secondary text-sm py-2 px-4 flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-4 h-4" /> Upload New
            <input type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={handleUpload} />
          </label>
          {hasChanges && (
            <button onClick={handleReset} className="btn-secondary text-sm py-2 px-4 flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" /> Discard
            </button>
          )}
          <button onClick={handleSave} disabled={saving || !hasChanges}
            className="btn-primary text-sm py-2 px-4 flex items-center gap-1.5 disabled:opacity-50">
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Unsaved indicator */}
      {hasChanges && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-2 mb-4 text-sm text-yellow-700 flex items-center gap-2">
          <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
          You have unsaved changes
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Editor Panel (2 cols) */}
        <div className="lg:col-span-2 card">
          {/* Mode toggle */}
          <div className="flex items-center gap-1 mb-4 bg-gray-100 rounded-lg p-1 w-fit">
            <button
              onClick={() => setMode('edit')}
              className={`text-sm px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-all ${
                mode === 'edit' ? 'bg-white shadow-sm text-gray-900 font-medium' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Type className="w-4 h-4" /> Edit
            </button>
            <button
              onClick={() => setMode('preview')}
              className={`text-sm px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-all ${
                mode === 'preview' ? 'bg-white shadow-sm text-gray-900 font-medium' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Eye className="w-4 h-4" /> Preview
            </button>
          </div>

          {/* File info */}
          {fileName && (
            <div className="flex items-center gap-2 text-xs text-gray-400 mb-3">
              <FileText className="w-3.5 h-3.5" /> Source: {fileName}
            </div>
          )}

          {!resumeText && mode === 'edit' ? (
            <div className="text-center py-16 text-gray-400">
              <FileText className="w-10 h-10 mx-auto mb-3 opacity-50" />
              <p className="text-sm font-medium mb-1">No resume text yet</p>
              <p className="text-xs">Upload a file or start typing below</p>
              <textarea
                className="input mt-4 min-h-[200px] text-sm font-mono"
                placeholder="Paste or type your resume text here..."
                value={resumeText}
                onChange={handleTextChange}
              />
            </div>
          ) : mode === 'edit' ? (
            <textarea
              className="input min-h-[500px] text-sm font-mono leading-relaxed resize-y"
              value={resumeText}
              onChange={handleTextChange}
              placeholder="Edit your resume text..."
            />
          ) : (
            <pre className="text-sm text-gray-700 bg-gray-50 rounded-lg p-5 min-h-[500px] max-h-[600px] overflow-y-auto whitespace-pre-wrap font-mono leading-relaxed">
              {resumeText || 'Nothing to preview'}
            </pre>
          )}

          <div className="flex justify-between items-center mt-3 text-xs text-gray-400">
            <span>{resumeText.length.toLocaleString()} characters</span>
            <span>{resumeText.split(/\s+/).filter(Boolean).length.toLocaleString()} words</span>
          </div>
        </div>

        {/* Side Panel — Live Skill Feedback */}
        <div className="space-y-4">
          {/* Live skills count */}
          <div className="card">
            <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-primary-600" /> Live Skills Detected
            </h3>
            <p className="text-3xl font-bold text-primary-600 mb-1">{liveSkills.length}</p>
            <p className="text-xs text-gray-400">Skills update as you type</p>
          </div>

          {/* New skills added */}
          {newSkills.length > 0 && (
            <div className="card border-green-200 bg-green-50/50">
              <h4 className="text-sm font-semibold text-green-800 mb-2 flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4" /> New Skills Added ({newSkills.length})
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {newSkills.map(s => (
                  <span key={s} className="badge-green text-xs">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Removed skills */}
          {removedSkills.length > 0 && (
            <div className="card border-red-200 bg-red-50/50">
              <h4 className="text-sm font-semibold text-red-800 mb-2 flex items-center gap-1.5">
                <XCircle className="w-4 h-4" /> Skills Removed ({removedSkills.length})
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {removedSkills.map(s => (
                  <span key={s} className="badge-red text-xs">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* All current skills */}
          <div className="card">
            <h4 className="text-sm font-semibold text-gray-700 mb-3">All Detected Skills</h4>
            {liveSkills.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 max-h-[300px] overflow-y-auto">
                {liveSkills.map(s => (
                  <span key={s} className={`text-xs ${
                    newSkills.includes(s) ? 'badge-green' : 'badge-blue'
                  }`}>{s}</span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No skills detected yet. Start typing or upload a resume.</p>
            )}
          </div>

          {/* Tips */}
          <div className="card bg-primary-50/50 border-primary-100">
            <h4 className="text-sm font-semibold text-primary-800 mb-2">Optimization Tips</h4>
            <ul className="text-xs text-primary-700 space-y-1.5">
              <li>• Use specific skill names (e.g., "React" not "frontend framework")</li>
              <li>• Include both full names and acronyms where applicable</li>
              <li>• Match keywords from the target job description</li>
              <li>• Use standard section headers (Experience, Education, Skills)</li>
              <li>• Quantify achievements with numbers and metrics</li>
            </ul>
          </div>
        </div>
      </div>

      {/* AI Improvements Modal */}
      {aiImprovements && (
        <ResumeImprovements 
          data={aiImprovements} 
          onClose={() => setAiImprovements(null)} 
        />
      )}
    </div>
  );
}
