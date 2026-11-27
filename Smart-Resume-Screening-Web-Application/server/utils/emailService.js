const nodemailer = require('nodemailer');

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

/**
 * Replace all dynamic template tokens in a string.
 * Supported: {CANDIDATE_NAME} {EMAIL} {SCORE} {KEYWORD_SCORE}
 *            {SEMANTIC_SCORE} {RANK} {JOB_TITLE} {COMPANY}
 *            {MATCHED_SKILLS} {MISSING_SKILLS} {EXPERIENCE} {DATE}
 */
function applyTokens(template, data) {
  return template
    .replace(/\{CANDIDATE_NAME\}/g,  data.name           || 'Candidate')
    .replace(/\{EMAIL\}/g,           data.email          || '')
    .replace(/\{SCORE\}/g,           data.score          ?? 'N/A')
    .replace(/\{KEYWORD_SCORE\}/g,   data.keywordScore   ?? 'N/A')
    .replace(/\{SEMANTIC_SCORE\}/g,  data.semanticScore  ?? 'N/A')
    .replace(/\{RANK\}/g,            data.rank           ?? 'N/A')
    .replace(/\{JOB_TITLE\}/g,       data.jobTitle       || '')
    .replace(/\{COMPANY\}/g,         data.company        || '')
    .replace(/\{MATCHED_SKILLS\}/g,  (data.matchedSkills || []).join(', ') || 'N/A')
    .replace(/\{MISSING_SKILLS\}/g,  (data.missingSkills || []).join(', ') || 'none')
    .replace(/\{EXPERIENCE\}/g,      data.experience     ?? 'N/A')
    .replace(/\{DATE\}/g,            new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }));
}

async function sendBulkEmails({ recipients, subject, body, fromName, jobTitle, company }) {
  const transporter = createTransporter();
  const results     = [];

  for (const recipient of recipients) {
    try {
      const personalSubject = applyTokens(subject, { ...recipient, jobTitle, company });
      const personalBody    = applyTokens(body,    { ...recipient, jobTitle, company });

      await transporter.sendMail({
        from:    `"${fromName || 'ResumeIQ'}" <${process.env.SMTP_USER}>`,
        to:      recipient.email,
        subject: personalSubject,
        html:    personalBody,
      });
      results.push({ email: recipient.email, status: 'sent' });
    } catch (err) {
      results.push({ email: recipient.email, status: 'failed', error: err.message });
    }
  }
  return results;
}

module.exports = { sendBulkEmails, applyTokens };
