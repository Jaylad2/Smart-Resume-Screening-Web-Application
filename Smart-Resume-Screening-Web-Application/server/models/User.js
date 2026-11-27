const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['student', 'recruiter'], required: true },
  company: { type: String, trim: true },
  resumeText: { type: String },
  resumeFile: { type: String },
  resumeOriginalName: { type: String },
  resumeUploadedAt: { type: Date },
  parsedData: {
    candidateName: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    experience: { type: Number, default: 0 },
    education: { type: String, default: '' },
    extractedSkills: [String],
    skillCategories: {
      frontend: [String],
      backend: [String],
      database: [String],
      devops: [String],
      mobile: [String],
      softSkills: [String],
    },
  },
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
