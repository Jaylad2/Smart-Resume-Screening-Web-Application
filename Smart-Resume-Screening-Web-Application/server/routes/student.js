const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { auth, authorize } = require('../middleware/auth');
const User = require('../models/User');
const Simulation = require('../models/Simulation');
const { parseResume, extractSkills, categorizeSkills, extractTextFromFile } = require('../utils/resumeParser');
const { computeSemanticScore, computeKeywordScore, computeTotalScore, generateSuggestions, generateDetailedFeedback } = require('../utils/scorer');
const { generateResumeImprovements } = require('../utils/geminiService');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', 'uploads', 'student');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `${req.user._id}-${Date.now()}${path.extname(file.originalname)}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// --- UPLOAD RESUME ---
router.post('/resume', auth, authorize('student'), upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Resume file is required' });

    const parsed = await parseResume(req.file.path);

    await User.findByIdAndUpdate(req.user._id, {
      resumeText: parsed.text,
      resumeFile: req.file.path,
      resumeOriginalName: req.file.originalname,
      resumeUploadedAt: new Date(),
      parsedData: {
        candidateName: parsed.candidateName,
        email: parsed.email,
        phone: parsed.phone,
        experience: parsed.experience,
        education: parsed.education,
        extractedSkills: parsed.extractedSkills,
        skillCategories: parsed.skillCategories,
      },
    });

    res.json({
      message: 'Resume uploaded successfully',
      data: {
        text: parsed.text,
        fileName: req.file.originalname,
        uploadedAt: new Date(),
        extractedSkills: parsed.extractedSkills,
        skillCategories: parsed.skillCategories,
        candidateName: parsed.candidateName,
        email: parsed.email,
        phone: parsed.phone,
        experience: parsed.experience,
        education: parsed.education,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- GET RESUME ---
router.get('/resume', auth, authorize('student'), async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user.resumeText) return res.json({ data: null });

    const skills = extractSkills(user.resumeText);
    const pd = user.parsedData || {};
    res.json({
      data: {
        text: user.resumeText,
        fileName: user.resumeOriginalName || null,
        uploadedAt: user.resumeUploadedAt || user.updatedAt,
        extractedSkills: pd.extractedSkills?.length ? pd.extractedSkills : skills,
        skillCategories: pd.skillCategories?.frontend ? pd.skillCategories : categorizeSkills(skills),
        candidateName: pd.candidateName || '',
        email: pd.email || '',
        phone: pd.phone || '',
        experience: pd.experience || 0,
        education: pd.education || '',
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- UPDATE RESUME TEXT ---
router.put('/resume', auth, authorize('student'), async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ message: 'Resume text is required' });

    const skills = extractSkills(text);
    const skillCategories = categorizeSkills(skills);

    await User.findByIdAndUpdate(req.user._id, {
      resumeText: text,
      parsedData: {
        candidateName: '',
        email: '',
        phone: '',
        experience: 0,
        education: '',
        extractedSkills: skills,
        skillCategories,
      },
    });

    res.json({
      message: 'Resume updated',
      data: {
        text,
        extractedSkills: skills,
        skillCategories,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- DELETE RESUME ---
router.delete('/resume', auth, authorize('student'), async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user.resumeFile) {
      try { fs.unlinkSync(user.resumeFile); } catch {}
    }
    await User.findByIdAndUpdate(req.user._id, {
      $unset: { resumeText: 1, resumeFile: 1, resumeOriginalName: 1, resumeUploadedAt: 1, parsedData: 1 },
    });
    res.json({ message: 'Resume deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- ATS SIMULATION ---
router.post('/simulate', auth, authorize('student'), async (req, res) => {
  try {
    const { jobTitle, jobDescription, requiredSkills, resumeText, experienceRequired } = req.body;
    if (!jobDescription || !resumeText) {
      return res.status(400).json({ message: 'Job description and resume text are required' });
    }

    const skills = extractSkills(resumeText);
    const kwResult = computeKeywordScore(skills, requiredSkills || []);
    const semScore = computeSemanticScore(resumeText, jobDescription);
    const total = computeTotalScore(kwResult.score, semScore);
    const detailedFeedback = generateDetailedFeedback(resumeText, jobDescription, kwResult.missing, kwResult.matched, kwResult.score, semScore);

    // Pass experience gap into suggestion generator for richer advice
    const suggestions = generateSuggestions(kwResult.missing, kwResult.score, semScore, detailedFeedback.experienceGap);

    // If user explicitly provided the required experience, override the auto-detected value
    if (experienceRequired && experienceRequired > 0) {
      const user = await require('../models/User').findById(req.user._id);
      const found = user?.parsedData?.experience || detailedFeedback.experienceGap?.found || 0;
      const gap = experienceRequired - found;
      detailedFeedback.experienceGap = gap > 0 ? { required: experienceRequired, found, gap } : null;
      if (detailedFeedback.experienceGap) {
        const expMsg = `Experience gap: this role requires ${experienceRequired} year(s) but your resume shows ${found}. Highlight internships, freelance projects, and open-source contributions to bridge the gap.`;
        if (!suggestions.includes(expMsg)) suggestions.unshift(expMsg);
      }
    }

    const simulation = await Simulation.create({
      student: req.user._id,
      jobTitle: jobTitle || 'Untitled Position',
      jobDescription,
      requiredSkills: requiredSkills || [],
      resumeText,
      atsScore: total,
      keywordScore: kwResult.score,
      semanticScore: semScore,
      matchedSkills: kwResult.matched,
      missingSkills: kwResult.missing,
      extractedSkills: skills,
      skillCategories: categorizeSkills(skills),
      suggestions,
      detailedFeedback,
    });

    res.json(simulation);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- SIMULATION HISTORY ---
router.get('/simulations', auth, authorize('student'), async (req, res) => {
  try {
    const sims = await Simulation.find({ student: req.user._id })
      .sort({ createdAt: -1 })
      .select('-resumeText -jobDescription');
    res.json(sims);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/simulations/:id', auth, authorize('student'), async (req, res) => {
  try {
    const sim = await Simulation.findOne({ _id: req.params.id, student: req.user._id });
    if (!sim) return res.status(404).json({ message: 'Simulation not found' });
    res.json(sim);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- DASHBOARD STATS ---
router.get('/stats', auth, authorize('student'), async (req, res) => {
  try {
    const sims = await Simulation.find({ student: req.user._id }).sort({ createdAt: -1 });
    const totalSimulations = sims.length;
    const avgScore = totalSimulations > 0
      ? Math.round(sims.reduce((s, sim) => s + sim.atsScore, 0) / totalSimulations)
      : 0;
    const bestScore = totalSimulations > 0 ? Math.max(...sims.map(s => s.atsScore)) : 0;
    const recentSims = sims.slice(0, 5);

    // Aggregate all skills across simulations
    const allSkills = {};
    for (const sim of sims) {
      for (const skill of sim.extractedSkills) {
        allSkills[skill] = (allSkills[skill] || 0) + 1;
      }
    }

    res.json({ totalSimulations, avgScore, bestScore, recentSims, topSkills: allSkills });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- AI RESUME IMPROVEMENT SUGGESTIONS ---
router.post('/improve', auth, authorize('student'), async (req, res) => {
  try {
    const { resumeText, targetRole } = req.body;
    
    console.log('Improve endpoint called, text length:', resumeText?.length);
    
    if (!resumeText || !resumeText.trim()) {
      return res.status(400).json({ message: 'Resume text is required' });
    }

    // Get current skills
    const skills = extractSkills(resumeText);
    console.log('Extracted skills:', skills.length);

    // Call Gemini API for improvements
    console.log('Calling Gemini API with model: gemini-2.5-flash');
    const improvements = await generateResumeImprovements({
      resumeText,
      skills,
      targetRole: targetRole || 'General tech position',
    });

    console.log('Gemini response received, score:', improvements.overallScore);

    res.json({
      message: 'Resume analysis completed',
      data: improvements,
    });
  } catch (err) {
    console.error('Resume improvement route error:', err);
    res.status(500).json({ 
      message: 'Failed to generate improvements',
      error: err.message 
    });
  }
});

module.exports = router;
