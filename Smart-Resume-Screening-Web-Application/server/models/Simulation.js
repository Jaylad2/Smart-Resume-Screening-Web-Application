const mongoose = require('mongoose');

const simulationSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  jobTitle: { type: String, required: true },
  jobDescription: { type: String, required: true },
  requiredSkills: [String],
  resumeText: { type: String, required: true },
  atsScore: { type: Number, required: true },
  keywordScore: { type: Number },
  semanticScore: { type: Number },
  matchedSkills: [String],
  missingSkills: [String],
  extractedSkills: [String],
  skillCategories: {
    frontend: [String],
    backend: [String],
    database: [String],
    devops: [String],
    mobile: [String],
    softSkills: [String],
  },
  suggestions: [String],
  detailedFeedback: {
    overallVerdict: { type: String },
    experienceGap: {
      required: Number,
      found: Number,
      gap: Number,
    },
    sectionGaps: [String],
    missingSkillsWithResources: [{
      skill: String,
      youtube: String,
      course: String,
    }],
    strengths: [String],
    weaknesses: [String],
  },
}, { timestamps: true });

module.exports = mongoose.model('Simulation', simulationSchema);
