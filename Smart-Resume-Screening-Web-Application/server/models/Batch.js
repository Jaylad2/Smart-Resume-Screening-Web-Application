const mongoose = require('mongoose');

const resumeResultSchema = new mongoose.Schema({
  fileName: String,
  filePath: String,
  candidateName: String,
  email: String,
  phone: String,
  extractedSkills: [String],
  experience: Number,
  education: String,
  resumeText: String,
  keywordScore: Number,
  semanticScore: Number,
  totalScore: Number,
  matchedSkills: [String],
  missingSkills: [String],
  skillCategories: {
    frontend:   [String],
    backend:    [String],
    database:   [String],
    devops:     [String],
    mobile:     [String],
    softSkills: [String],
  },
  aiSummary: { type: String, default: '' },
}, { _id: true });

const batchSchema = new mongoose.Schema({
  recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  batchName: { type: String, required: true },
  totalResumes: { type: Number, default: 0 },
  processedResumes: { type: Number, default: 0 },
  status: { type: String, enum: ['processing', 'completed', 'failed'], default: 'processing' },
  currentFile: { type: String, default: '' },
  results: [resumeResultSchema],
}, { timestamps: true });

module.exports = mongoose.model('Batch', batchSchema);
