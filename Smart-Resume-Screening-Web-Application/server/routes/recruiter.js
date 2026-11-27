const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const AdmZip = require('adm-zip');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const { auth, authorize } = require('../middleware/auth');
const Job = require('../models/Job');
const Batch = require('../models/Batch');
const { parseResume } = require('../utils/resumeParser');
const { computeSemanticScore, computeKeywordScore, computeTotalScore } = require('../utils/scorer');
const { sendBulkEmails } = require('../utils/emailService');
const { generateCandidateSummary, generateCandidateComparison } = require('../utils/geminiService');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', 'uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

// ── JOB CRUD ──────────────────────────────────────────────────────────

router.post('/jobs', auth, authorize('recruiter'), async (req, res) => {
  try {
    const { title, company, jobType, description, responsibilities, requiredSkills, experienceRequired, location } = req.body;
    const skills = Array.isArray(requiredSkills)
      ? requiredSkills
      : (requiredSkills || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    const job = await Job.create({
      recruiter: req.user._id,
      title, company, jobType, description, responsibilities,
      requiredSkills: skills, experienceRequired, location,
    });
    res.status(201).json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/jobs', auth, authorize('recruiter'), async (req, res) => {
  try {
    const jobs = await Job.find({ recruiter: req.user._id }).sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/jobs/:id', auth, authorize('recruiter'), async (req, res) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, recruiter: req.user._id });
    if (!job) return res.status(404).json({ message: 'Job not found' });
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/jobs/:id', auth, authorize('recruiter'), async (req, res) => {
  try {
    const { title, company, jobType, description, responsibilities, requiredSkills, experienceRequired, location } = req.body;
    const skills = Array.isArray(requiredSkills)
      ? requiredSkills
      : (requiredSkills || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, recruiter: req.user._id },
      { title, company, jobType, description, responsibilities, requiredSkills: skills, experienceRequired, location },
      { new: true }
    );
    if (!job) return res.status(404).json({ message: 'Job not found' });
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/jobs/:id', auth, authorize('recruiter'), async (req, res) => {
  try {
    const job = await Job.findOneAndDelete({ _id: req.params.id, recruiter: req.user._id });
    if (!job) return res.status(404).json({ message: 'Job not found' });
    res.json({ message: 'Job deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── BATCH SCREENING ───────────────────────────────────────────────────

router.post('/screen', auth, authorize('recruiter'), upload.single('zipFile'), async (req, res) => {
  try {
    const { jobId, batchName } = req.body;
    if (!req.file) return res.status(400).json({ message: 'ZIP file is required' });

    const job = await Job.findOne({ _id: jobId, recruiter: req.user._id });
    if (!job) return res.status(404).json({ message: 'Job not found' });

    const zip = new AdmZip(req.file.path);
    const entries = zip.getEntries().filter(e =>
      !e.isDirectory && /\.(pdf|docx|txt)$/i.test(e.entryName) && !e.entryName.startsWith('__MACOSX')
    );

    if (entries.length === 0) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'No valid resume files found in ZIP' });
    }

    const batch = await Batch.create({
      recruiter: req.user._id,
      job: job._id,
      batchName: batchName || `Batch-${Date.now()}`,
      totalResumes: entries.length,
      status: 'processing',
    });

    res.json({ batchId: batch._id, totalResumes: entries.length, message: 'Processing started' });

    // ── Background processing ──────────────────────────────────────
    (async () => {
      const extractDir = path.join(__dirname, '..', 'uploads', `batch-${batch._id}`);
      fs.mkdirSync(extractDir, { recursive: true });

      for (const entry of entries) {
        try {
          const fileName = path.basename(entry.entryName);
          const filePath = path.join(extractDir, fileName);
          fs.writeFileSync(filePath, entry.getData());

          batch.currentFile = fileName;
          await batch.save();

          const parsed   = await parseResume(filePath);
          const kwResult = computeKeywordScore(parsed.extractedSkills, job.requiredSkills);
          const semScore = computeSemanticScore(parsed.text, job.description);
          const total    = computeTotalScore(kwResult.score, semScore);

          // AI candidate summary — non-blocking
          const aiSummary = await generateCandidateSummary({
            candidateName: parsed.candidateName,
            jobTitle:      job.title,
            jobType:       job.jobType,
            totalScore:    total,
            keywordScore:  kwResult.score,
            semanticScore: semScore,
            matchedSkills: kwResult.matched,
            missingSkills: kwResult.missing,
            experience:    parsed.experience,
            education:     parsed.education,
          });

          batch.results.push({
            fileName,
            filePath,
            candidateName:  parsed.candidateName,
            email:          parsed.email,
            phone:          parsed.phone,
            extractedSkills: parsed.extractedSkills,
            experience:     parsed.experience,
            education:      parsed.education,
            resumeText:     parsed.text,
            keywordScore:   kwResult.score,
            semanticScore:  semScore,
            totalScore:     total,
            matchedSkills:  kwResult.matched,
            missingSkills:  kwResult.missing,
            skillCategories: parsed.skillCategories,
            aiSummary,
          });
          batch.processedResumes += 1;
          await batch.save();
        } catch {
          batch.processedResumes += 1;
          await batch.save();
        }
      }

      batch.results.sort((a, b) => b.totalScore - a.totalScore);
      batch.status = 'completed';
      await batch.save();

      try { fs.unlinkSync(req.file.path); } catch (_) {}
    })();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── BATCHES ───────────────────────────────────────────────────────────

router.get('/batches', auth, authorize('recruiter'), async (req, res) => {
  try {
    const batches = await Batch.find({ recruiter: req.user._id })
      .populate('job', 'title company jobType')
      .sort({ createdAt: -1 })
      .select('-results.resumeText');
    res.json(batches);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/batches/:id', auth, authorize('recruiter'), async (req, res) => {
  try {
    const batch = await Batch.findOne({ _id: req.params.id, recruiter: req.user._id }).populate('job');
    if (!batch) return res.status(404).json({ message: 'Batch not found' });
    res.json(batch);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/batches/:id/progress', auth, authorize('recruiter'), async (req, res) => {
  try {
    const batch = await Batch.findOne({ _id: req.params.id, recruiter: req.user._id })
      .select('totalResumes processedResumes status currentFile');
    if (!batch) return res.status(404).json({ message: 'Batch not found' });
    res.json(batch);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/batches/:id', auth, authorize('recruiter'), async (req, res) => {
  try {
    const batch = await Batch.findOneAndDelete({ _id: req.params.id, recruiter: req.user._id });
    if (!batch) return res.status(404).json({ message: 'Batch not found' });
    const dir = path.join(__dirname, '..', 'uploads', `batch-${req.params.id}`);
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
    res.json({ message: 'Batch deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── RESUME PREVIEW ─────────────────────────────────────────────────────

router.get('/resume/:batchId/:resultId/preview', auth, authorize('recruiter'), async (req, res) => {
  try {
    const batch = await Batch.findOne({ _id: req.params.batchId, recruiter: req.user._id });
    if (!batch) return res.status(404).json({ message: 'Not found' });
    const result = batch.results.id(req.params.resultId);
    if (!result) return res.status(404).json({ message: 'Resume not found' });
    if (result.filePath && fs.existsSync(result.filePath)) {
      return res.sendFile(path.resolve(result.filePath));
    }
    res.status(404).json({ message: 'File not found on disk' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── EXPORT EXCEL ───────────────────────────────────────────────────────

router.get('/batches/:id/export/excel', auth, authorize('recruiter'), async (req, res) => {
  try {
    const batch = await Batch.findOne({ _id: req.params.id, recruiter: req.user._id }).populate('job', 'title company jobType');
    if (!batch) return res.status(404).json({ message: 'Not found' });

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('Results');
    ws.columns = [
      { header: 'Rank',             key: 'rank',    width: 8  },
      { header: 'Candidate',        key: 'name',    width: 25 },
      { header: 'Email',            key: 'email',   width: 30 },
      { header: 'Phone',            key: 'phone',   width: 18 },
      { header: 'Experience (yrs)', key: 'exp',     width: 16 },
      { header: 'Education',        key: 'edu',     width: 22 },
      { header: 'Keyword Score',    key: 'ks',      width: 14 },
      { header: 'Semantic Score',   key: 'ss',      width: 14 },
      { header: 'Total Score',      key: 'ts',      width: 12 },
      { header: 'Matched Skills',   key: 'matched', width: 45 },
      { header: 'Missing Skills',   key: 'missing', width: 45 },
      { header: 'AI Summary',       key: 'ai',      width: 60 },
    ];
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8EAFF' } };

    batch.results.forEach((r, i) => {
      const row = ws.addRow({
        rank:    i + 1,
        name:    r.candidateName,
        email:   r.email,
        phone:   r.phone,
        exp:     r.experience,
        edu:     r.education,
        ks:      r.keywordScore,
        ss:      r.semanticScore,
        ts:      r.totalScore,
        matched: (r.matchedSkills || []).join(', '),
        missing: (r.missingSkills || []).join(', '),
        ai:      r.aiSummary || '',
      });
      const sc = row.getCell('ts');
      if (r.totalScore >= 70) sc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD4EDDA' } };
      else if (r.totalScore >= 40) sc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF3CD' } };
      else sc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8D7DA' } };
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${batch.batchName}.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── EXPORT PDF ─────────────────────────────────────────────────────────

router.get('/batches/:id/export/pdf', auth, authorize('recruiter'), async (req, res) => {
  try {
    const batch = await Batch.findOne({ _id: req.params.id, recruiter: req.user._id }).populate('job', 'title company jobType');
    if (!batch) return res.status(404).json({ message: 'Not found' });

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${batch.batchName}.pdf"`);
    doc.pipe(res);

    doc.fontSize(20).font('Helvetica-Bold').text('Resume Screening Report', { align: 'center' });
    doc.moveDown(0.4);
    doc.fontSize(11).font('Helvetica')
      .text(`Job: ${batch.job?.title || 'N/A'} (${batch.job?.jobType || ''}) | Company: ${batch.job?.company || 'N/A'}`)
      .text(`Batch: ${batch.batchName} | Resumes: ${batch.totalResumes}`)
      .text(`Generated: ${new Date().toLocaleDateString()}`);
    doc.moveDown();

    batch.results.forEach((r, i) => {
      if (doc.y > 680) doc.addPage();
      doc.fontSize(11).font('Helvetica-Bold').text(`#${i + 1}  ${r.candidateName || 'Unknown'} — Score: ${r.totalScore}/100`);
      doc.font('Helvetica').fontSize(9)
        .text(`Email: ${r.email || '—'} | Phone: ${r.phone || '—'} | Exp: ${r.experience || 0} yrs | Education: ${r.education || '—'}`)
        .text(`Keyword: ${r.keywordScore} | Semantic: ${r.semanticScore}`)
        .text(`Matched: ${(r.matchedSkills || []).join(', ') || '—'}`)
        .text(`Missing: ${(r.missingSkills || []).join(', ') || 'none'}`);
      if (r.aiSummary) {
        doc.moveDown(0.2);
        doc.fontSize(8).fillColor('#555555').text(`AI: ${r.aiSummary}`).fillColor('#000000');
      }
      doc.moveDown(0.5);
    });

    doc.end();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── BULK EMAIL ─────────────────────────────────────────────────────────

router.post('/email', auth, authorize('recruiter'), async (req, res) => {
  try {
    const { recipients, subject, body, batchId } = req.body;
    if (!recipients?.length || !subject || !body) {
      return res.status(400).json({ message: 'Recipients, subject, and body are required' });
    }

    let jobTitle = '', company = '';
    if (batchId) {
      const batch = await Batch.findOne({ _id: batchId, recruiter: req.user._id }).populate('job', 'title company');
      jobTitle = batch?.job?.title  || '';
      company  = batch?.job?.company || '';
    }

    const results = await sendBulkEmails({
      recipients,
      subject,
      body,
      fromName: req.user.company || req.user.name,
      jobTitle,
      company,
    });
    res.json({ results });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── ANALYTICS ──────────────────────────────────────────────────────────

router.get('/analytics', auth, authorize('recruiter'), async (req, res) => {
  try {
    const [batches, jobs] = await Promise.all([
      Batch.find({ recruiter: req.user._id, status: 'completed' }).populate('job', 'title'),
      Job.find({ recruiter: req.user._id }),
    ]);

    const totalScreened = batches.reduce((sum, b) => sum + b.totalResumes, 0);
    const avgScores = batches.map(b => {
      const avg = b.results.length > 0
        ? Math.round(b.results.reduce((s, r) => s + r.totalScore, 0) / b.results.length) : 0;
      return { batch: b.batchName, job: b.job?.title, avg, count: b.results.length, date: b.createdAt };
    });

    const skillDemand = {};
    for (const job of jobs) {
      for (const skill of job.requiredSkills) {
        skillDemand[skill] = (skillDemand[skill] || 0) + 1;
      }
    }

    res.json({ totalBatches: batches.length, totalScreened, totalJobs: jobs.length, avgScores, skillDemand });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── AI CANDIDATE COMPARISON ─────────────────────────────────────────────────

router.post('/compare', auth, authorize('recruiter'), async (req, res) => {
  try {
    const { batchId, resultIdA, resultIdB } = req.body;
    if (!batchId || !resultIdA || !resultIdB) {
      return res.status(400).json({ message: 'batchId, resultIdA and resultIdB are required' });
    }
    const batch = await Batch.findOne({ _id: batchId, recruiter: req.user._id }).populate('job', 'title jobType');
    if (!batch) return res.status(404).json({ message: 'Batch not found' });

    const candidateA = batch.results.id(resultIdA);
    const candidateB = batch.results.id(resultIdB);
    if (!candidateA || !candidateB) return res.status(404).json({ message: 'One or both candidates not found' });

    const insight = await generateCandidateComparison({
      candidateA, candidateB,
      jobTitle: batch.job?.title || 'the role',
      jobType:  batch.job?.jobType || 'full-time',
    });
    res.json(insight);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
