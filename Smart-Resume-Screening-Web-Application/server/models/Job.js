const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  recruiter:          { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:              { type: String, required: true, trim: true },
  company:            { type: String, trim: true },
  jobType:            { type: String, enum: ['full-time', 'part-time', 'internship', 'contract', 'remote', 'hybrid'], default: 'full-time' },
  description:        { type: String, required: true },
  responsibilities:   { type: String, default: '' },
  requiredSkills:     [{ type: String, trim: true, lowercase: true }],
  experienceRequired: { type: Number, default: 0 },
  location:           { type: String, trim: true },
}, { timestamps: true });

module.exports = mongoose.model('Job', jobSchema);
