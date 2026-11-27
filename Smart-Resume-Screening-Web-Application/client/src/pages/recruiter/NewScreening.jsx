import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  Upload, Briefcase, Plus, X, Loader2, ChevronDown, ChevronUp,
  MapPin, Clock, Star, FileText, Trash2, CheckCircle,
} from 'lucide-react';

const JOB_TYPES = [
  { value: 'full-time',  label: 'Full-time'  },
  { value: 'part-time',  label: 'Part-time'  },
  { value: 'internship', label: 'Internship' },
  { value: 'contract',   label: 'Contract'   },
  { value: 'remote',     label: 'Remote'     },
  { value: 'hybrid',     label: 'Hybrid'     },
];

const EMPTY_JOB = { title: '', company: '', jobType: 'full-time', description: '', responsibilities: '', requiredSkills: '', experienceRequired: 0, location: '' };

export default function NewScreening() {
  const navigate = useNavigate();
  const [jobs, setJobs]               = useState([]);
  const [selectedJob, setSelectedJob] = useState('');
  const [batchName, setBatchName]     = useState('');
  const [file, setFile]               = useState(null);
  const [loading, setLoading]         = useState(false);
  const [progress, setProgress]       = useState(null);
  const [showJobForm, setShowJobForm] = useState(false);
  const [editingJob, setEditingJob]   = useState(null); // job being edited
  const [jobForm, setJobForm]         = useState(EMPTY_JOB);
  const [savingJob, setSavingJob]     = useState(false);
  const [dragOver, setDragOver]       = useState(false);

  useEffect(() => { loadJobs(); }, []);

  const loadJobs = () => api.get('/recruiter/jobs').then(r => setJobs(r.data)).catch(() => {});

  const openNewForm = () => {
    setEditingJob(null);
    setJobForm(EMPTY_JOB);
    setShowJobForm(true);
  };

  const openEditForm = (job) => {
    setEditingJob(job._id);
    setJobForm({
      title:              job.title,
      company:            job.company || '',
      jobType:            job.jobType || 'full-time',
      description:        job.description,
      responsibilities:   job.responsibilities || '',
      requiredSkills:     (job.requiredSkills || []).join(', '),
      experienceRequired: job.experienceRequired || 0,
      location:           job.location || '',
    });
    setShowJobForm(true);
  };

  const saveJob = async (e) => {
    e.preventDefault();
    setSavingJob(true);
    try {
      const payload = { ...jobForm };
      if (editingJob) {
        const res = await api.put(`/recruiter/jobs/${editingJob}`, payload);
        setJobs(prev => prev.map(j => j._id === editingJob ? res.data : j));
        setSelectedJob(editingJob);
        toast.success('Job description updated');
      } else {
        const res = await api.post('/recruiter/jobs', payload);
        setJobs([res.data, ...jobs]);
        setSelectedJob(res.data._id);
        toast.success('Job description created');
      }
      setShowJobForm(false);
      setEditingJob(null);
      setJobForm(EMPTY_JOB);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSavingJob(false);
    }
  };

  const deleteJob = async (jobId, e) => {
    e.stopPropagation();
    if (!confirm('Delete this job description?')) return;
    try {
      await api.delete(`/recruiter/jobs/${jobId}`);
      setJobs(prev => prev.filter(j => j._id !== jobId));
      if (selectedJob === jobId) setSelectedJob('');
      toast.success('Job deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped?.name.endsWith('.zip')) setFile(dropped);
    else toast.error('Please drop a .zip file');
  };

  const handleScreen = async (e) => {
    e.preventDefault();
    if (!selectedJob) return toast.error('Select a job description');
    if (!file)        return toast.error('Upload a ZIP file');

    setLoading(true);
    const formData = new FormData();
    formData.append('zipFile', file);
    formData.append('jobId',   selectedJob);
    formData.append('batchName', batchName || `Batch-${new Date().toLocaleString()}`);

    try {
      const res = await api.post('/recruiter/screen', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(`Processing ${res.data.totalResumes} resumes...`);

      const batchId = res.data.batchId;
      const poll = setInterval(async () => {
        try {
          const p = await api.get(`/recruiter/batches/${batchId}/progress`);
          setProgress(p.data);
          if (p.data.status === 'completed') {
            clearInterval(poll);
            toast.success('Screening complete!');
            navigate(`/recruiter/batch/${batchId}`);
          }
        } catch { clearInterval(poll); }
      }, 1000);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Screening failed');
      setLoading(false);
    }
  };

  const selectedJobData = jobs.find(j => j._id === selectedJob);
  const progressPct = progress ? Math.round((progress.processedResumes / progress.totalResumes) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-extrabold text-gray-900 mb-1">New Screening</h1>
      <p className="text-gray-500 mb-8">Select a job description and upload a ZIP of resumes to screen.</p>

      {/* Progress bar */}
      {progress && (
        <div className="card mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-primary-600" /> Processing resumes…
            </span>
            <span className="text-sm font-bold text-primary-600">{progress.processedResumes}/{progress.totalResumes}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div className="bg-primary-600 h-3 rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-gray-500">{progressPct}% — Gemini AI summaries generating in background</p>
            {progress.currentFile && (
              <p className="text-xs text-gray-400 truncate max-w-[50%] text-right" title={progress.currentFile}>
                ↳ {progress.currentFile}
              </p>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleScreen} className="space-y-6">

        {/* ── Job Description Section ─────────────────────────── */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-primary-600" /> Job Description
            </h3>
            <button type="button" onClick={showJobForm ? () => { setShowJobForm(false); setEditingJob(null); } : openNewForm}
              className="text-sm text-primary-600 hover:underline font-medium flex items-center gap-1">
              {showJobForm ? <><X className="w-4 h-4" /> Cancel</> : <><Plus className="w-4 h-4" /> New JD</>}
            </button>
          </div>

          {/* Inline JD form */}
          {showJobForm && (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 mb-5 space-y-4">
              <h4 className="font-semibold text-gray-800 text-sm">
                {editingJob ? 'Edit Job Description' : 'Create New Job Description'}
              </h4>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">Job Title *</label>
                  <input className="input" required placeholder="e.g. Full Stack Developer"
                    value={jobForm.title} onChange={e => setJobForm({ ...jobForm, title: e.target.value })} />
                </div>
                <div>
                  <label className="label">Company</label>
                  <input className="input" placeholder="e.g. Acme Inc."
                    value={jobForm.company} onChange={e => setJobForm({ ...jobForm, company: e.target.value })} />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="label">Job Type</label>
                  <select className="input" value={jobForm.jobType}
                    onChange={e => setJobForm({ ...jobForm, jobType: e.target.value })}>
                    {JOB_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Min Experience (years)</label>
                  <input type="number" className="input" min="0" max="30"
                    value={jobForm.experienceRequired}
                    onChange={e => setJobForm({ ...jobForm, experienceRequired: parseInt(e.target.value) || 0 })} />
                </div>
                <div>
                  <label className="label">Location</label>
                  <input className="input" placeholder="Remote / NYC"
                    value={jobForm.location} onChange={e => setJobForm({ ...jobForm, location: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="label">Required Skills * <span className="text-gray-400 font-normal">(comma separated)</span></label>
                <input className="input" required placeholder="react, node.js, mongodb, docker, typescript"
                  value={jobForm.requiredSkills} onChange={e => setJobForm({ ...jobForm, requiredSkills: e.target.value })} />
              </div>

              <div>
                <label className="label">Key Responsibilities</label>
                <textarea className="input min-h-[90px]"
                  placeholder="• Build scalable REST APIs&#10;• Collaborate with cross-functional teams&#10;• Lead code reviews..."
                  value={jobForm.responsibilities}
                  onChange={e => setJobForm({ ...jobForm, responsibilities: e.target.value })} />
              </div>

              <div>
                <label className="label">Full Job Description * <span className="text-gray-400 font-normal">(used for semantic scoring)</span></label>
                <textarea className="input min-h-[130px]" required
                  placeholder="Paste the full job description here. The more detail you provide, the more accurate the semantic matching."
                  value={jobForm.description} onChange={e => setJobForm({ ...jobForm, description: e.target.value })} />
              </div>

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={saveJob} disabled={savingJob}
                  className="btn-primary text-sm py-2 px-5 flex items-center gap-2 disabled:opacity-50">
                  {savingJob ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                  {editingJob ? 'Update JD' : 'Save JD'}
                </button>
                <button type="button" onClick={() => { setShowJobForm(false); setEditingJob(null); }}
                  className="btn-secondary text-sm py-2 px-4">Cancel</button>
              </div>
            </div>
          )}

          {/* Job list */}
          {jobs.length > 0 ? (
            <div className="space-y-2 mb-4 max-h-60 overflow-y-auto">
              {jobs.map(j => (
                <div
                  key={j._id}
                  onClick={() => setSelectedJob(j._id)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border cursor-pointer transition-all ${
                    selectedJob === j._id
                      ? 'border-primary-400 bg-primary-50 ring-1 ring-primary-300'
                      : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-gray-900 text-sm truncate">{j.title}</p>
                      <span className="text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full capitalize shrink-0">
                        {j.jobType || 'full-time'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-400">
                      {j.company && <span>{j.company}</span>}
                      {j.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{j.location}</span>}
                      {j.experienceRequired > 0 && <span>{j.experienceRequired}+ yrs</span>}
                      <span>{(j.requiredSkills || []).length} skills</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-3">
                    <button type="button" onClick={e => { e.stopPropagation(); openEditForm(j); }}
                      className="p-1.5 rounded hover:bg-primary-100 text-primary-600 transition-colors">
                      <FileText className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={e => deleteJob(j._id, e)}
                      className="p-1.5 rounded hover:bg-red-100 text-red-500 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    {selectedJob === j._id && <CheckCircle className="w-4 h-4 text-primary-600 ml-1" />}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            !showJobForm && (
              <div className="text-center py-8 text-gray-400 text-sm">
                No job descriptions yet.{' '}
                <button type="button" onClick={openNewForm} className="text-primary-600 font-medium hover:underline">
                  Create your first one
                </button>
              </div>
            )
          )}

          {/* Selected JD preview */}
          {selectedJobData && (
            <div className="mt-3 p-4 bg-primary-50 border border-primary-100 rounded-xl">
              <p className="text-xs font-semibold text-primary-700 uppercase tracking-wide mb-1">Selected JD</p>
              <p className="font-semibold text-gray-900">{selectedJobData.title}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {selectedJobData.jobType && (
                  <span className="flex items-center gap-1 text-xs bg-white border border-primary-200 text-primary-700 px-2 py-0.5 rounded-full">
                    <Clock className="w-3 h-3" /> {selectedJobData.jobType}
                  </span>
                )}
                {selectedJobData.location && (
                  <span className="flex items-center gap-1 text-xs bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded-full">
                    <MapPin className="w-3 h-3" /> {selectedJobData.location}
                  </span>
                )}
                {selectedJobData.experienceRequired > 0 && (
                  <span className="flex items-center gap-1 text-xs bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded-full">
                    <Star className="w-3 h-3" /> {selectedJobData.experienceRequired}+ yrs
                  </span>
                )}
              </div>
              {selectedJobData.requiredSkills?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {selectedJobData.requiredSkills.slice(0, 12).map(s => (
                    <span key={s} className="badge-blue text-xs">{s}</span>
                  ))}
                  {selectedJobData.requiredSkills.length > 12 && (
                    <span className="text-xs text-gray-400">+{selectedJobData.requiredSkills.length - 12} more</span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Upload Section ──────────────────────────────────── */}
        <div className="card">
          <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-4">
            <Upload className="w-5 h-5 text-primary-600" /> Upload Resumes (ZIP)
          </h3>

          <div className="mb-4">
            <label className="label">Batch Name</label>
            <input className="input" placeholder="e.g. March 2024 Engineering Batch"
              value={batchName} onChange={e => setBatchName(e.target.value)} />
          </div>

          {/* Drag-and-drop zone */}
          <label
            className={`flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-xl cursor-pointer transition-all ${
              dragOver
                ? 'border-primary-500 bg-primary-50'
                : file
                  ? 'border-green-400 bg-green-50'
                  : 'border-gray-300 hover:border-primary-400 hover:bg-primary-50/50'
            }`}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <Upload className={`w-10 h-10 mb-2 ${file ? 'text-green-500' : 'text-gray-400'}`} />
            {file ? (
              <>
                <span className="text-sm font-medium text-green-700">{file.name}</span>
                <span className="text-xs text-green-500 mt-1">{(file.size / 1024 / 1024).toFixed(1)} MB — ready to process</span>
                <button type="button" onClick={e => { e.preventDefault(); setFile(null); }}
                  className="mt-2 text-xs text-red-500 hover:underline">Remove</button>
              </>
            ) : (
              <>
                <span className="text-sm text-gray-500 font-medium">
                  {dragOver ? 'Drop your ZIP here' : 'Click or drag & drop a ZIP file'}
                </span>
                <span className="text-xs text-gray-400 mt-1">Contains .pdf, .docx, or .txt resumes — max 50 MB</span>
              </>
            )}
            <input type="file" accept=".zip" className="hidden"
              onChange={e => setFile(e.target.files[0])} />
          </label>
        </div>

        <button type="submit" disabled={loading || !selectedJob || !file}
          className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-base disabled:opacity-40">
          {loading
            ? <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</>
            : <><Upload className="w-5 h-5" /> Start Screening</>}
        </button>
      </form>
    </div>
  );
}
