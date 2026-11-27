const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

const SKILL_LIST = [
  // Frontend
  'html', 'css', 'javascript', 'typescript', 'react', 'angular', 'vue', 'svelte',
  'next.js', 'nuxt', 'tailwind', 'bootstrap', 'sass', 'less', 'jquery', 'redux',
  'webpack', 'vite', 'gatsby', 'ember', 'backbone', 'material-ui', 'chakra',
  // Backend
  'node.js', 'express', 'django', 'flask', 'fastapi', 'spring', 'spring boot',
  'java', 'python', 'ruby', 'rails', 'php', 'laravel', 'asp.net', '.net', 'c#',
  'go', 'rust', 'nest.js', 'koa', 'hapi', 'graphql', 'rest', 'grpc', 'microservices',
  // Database
  'mongodb', 'mysql', 'postgresql', 'sqlite', 'redis', 'firebase', 'dynamodb',
  'cassandra', 'oracle', 'elasticsearch', 'sql server', 'mariadb', 'neo4j', 'couchdb',
  'supabase', 'prisma', 'mongoose', 'sequelize', 'typeorm', 'sql',
  // DevOps / Cloud
  'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'ci/cd', 'jenkins', 'terraform',
  'ansible', 'linux', 'git', 'github', 'gitlab', 'bitbucket', 'nginx', 'apache',
  'heroku', 'vercel', 'netlify', 'cloudflare', 'prometheus', 'grafana',
  'github actions', 'circleci', 'travis ci',
  // Mobile
  'react native', 'flutter', 'swift', 'kotlin', 'android', 'ios', 'xamarin',
  'ionic', 'cordova', 'expo', 'objective-c',
  // Data / ML
  'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'keras',
  'scikit-learn', 'pandas', 'numpy', 'data analysis', 'tableau',
  'power bi', 'spark', 'hadoop', 'r', 'nlp', 'computer vision', 'opencv',
  // Soft Skills
  'leadership', 'communication', 'teamwork', 'problem solving', 'agile', 'scrum',
  'project management', 'mentoring', 'collaboration', 'time management',
  'critical thinking', 'analytical',
  // Testing
  'jest', 'mocha', 'chai', 'cypress', 'selenium', 'playwright', 'pytest',
  'junit', 'testing', 'tdd', 'bdd', 'unit testing', 'integration testing',
  // Other
  'c', 'c++', 'scala', 'perl', 'matlab', 'assembly', 'haskell', 'erlang',
  'elixir', 'clojure', 'solidity', 'blockchain', 'web3',
];

const SKILL_CATEGORIES = {
  frontend: ['html', 'css', 'javascript', 'typescript', 'react', 'angular', 'vue', 'svelte', 'next.js', 'nuxt', 'tailwind', 'bootstrap', 'sass', 'less', 'jquery', 'redux', 'webpack', 'vite', 'gatsby', 'material-ui', 'chakra', 'ember', 'backbone'],
  backend: ['node.js', 'express', 'django', 'flask', 'fastapi', 'spring', 'spring boot', 'java', 'python', 'ruby', 'rails', 'php', 'laravel', 'asp.net', '.net', 'c#', 'go', 'rust', 'nest.js', 'koa', 'hapi', 'graphql', 'rest', 'grpc', 'microservices', 'c', 'c++', 'scala', 'perl'],
  database: ['mongodb', 'mysql', 'postgresql', 'sqlite', 'redis', 'firebase', 'dynamodb', 'cassandra', 'oracle', 'elasticsearch', 'sql server', 'mariadb', 'neo4j', 'couchdb', 'supabase', 'prisma', 'mongoose', 'sequelize', 'typeorm', 'sql'],
  devops: ['docker', 'kubernetes', 'aws', 'azure', 'gcp', 'ci/cd', 'jenkins', 'terraform', 'ansible', 'linux', 'git', 'github', 'gitlab', 'bitbucket', 'nginx', 'apache', 'heroku', 'vercel', 'netlify', 'cloudflare', 'github actions', 'circleci', 'travis ci', 'prometheus', 'grafana'],
  mobile: ['react native', 'flutter', 'swift', 'kotlin', 'android', 'ios', 'xamarin', 'ionic', 'cordova', 'expo', 'objective-c'],
  softSkills: ['leadership', 'communication', 'teamwork', 'problem solving', 'agile', 'scrum', 'project management', 'mentoring', 'collaboration', 'time management', 'critical thinking', 'analytical'],
};

async function extractTextFromFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const buffer = fs.readFileSync(filePath);

  if (ext === '.pdf') {
    const data = await pdfParse(buffer);
    return data.text;
  } else if (ext === '.docx') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  } else if (ext === '.txt') {
    return buffer.toString('utf-8');
  }
  throw new Error(`Unsupported file format: ${ext}`);
}

function extractName(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 5)) {
    const clean = line.replace(/[^a-zA-Z\s.'-]/g, '').trim();
    if (clean.length >= 3 && clean.length <= 60 && /^[A-Z]/.test(clean)) {
      const words = clean.split(/\s+/);
      if (words.length >= 2 && words.length <= 5 && words.every(w => /^[A-Z]/.test(w))) {
        return clean;
      }
    }
  }
  return 'Unknown';
}

function extractEmail(text) {
  const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0] : '';
}

function extractPhone(text) {
  const match = text.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  return match ? match[0] : '';
}

function extractExperience(text) {
  const patterns = [
    /(\d+)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience|exp)/i,
    /experience\s*[:\-]?\s*(\d+)\+?\s*(?:years?|yrs?)/i,
    /(\d+)\+?\s*(?:years?|yrs?)\s*(?:in|of|working)/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return parseInt(match[1], 10);
  }
  return 0;
}

function extractEducation(text) {
  const degrees = [
    'Ph.D', 'PhD', 'Doctorate',
    'Master', 'M.S.', 'M.Sc', 'M.Tech', 'MBA', 'M.A.',
    'Bachelor', 'B.S.', 'B.Sc', 'B.Tech', 'B.E.', 'B.A.', 'BCA', 'MCA',
    'Diploma', 'Associate',
  ];
  const textLower = text.toLowerCase();
  for (const degree of degrees) {
    if (textLower.includes(degree.toLowerCase())) return degree;
  }
  return '';
}

function extractSkills(text) {
  const textLower = text.toLowerCase();
  const found = [];
  for (const skill of SKILL_LIST) {
    const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}\\b`, 'i');
    if (regex.test(textLower)) {
      found.push(skill);
    }
  }
  return [...new Set(found)];
}

function categorizeSkills(skills) {
  const categorized = {
    frontend: [],
    backend: [],
    database: [],
    devops: [],
    mobile: [],
    softSkills: [],
  };
  for (const skill of skills) {
    for (const [category, list] of Object.entries(SKILL_CATEGORIES)) {
      if (list.includes(skill)) {
        categorized[category].push(skill);
        break;
      }
    }
  }
  return categorized;
}

async function parseResume(filePath) {
  const text = await extractTextFromFile(filePath);
  const skills = extractSkills(text);
  return {
    text,
    candidateName: extractName(text),
    email: extractEmail(text),
    phone: extractPhone(text),
    experience: extractExperience(text),
    education: extractEducation(text),
    extractedSkills: skills,
    skillCategories: categorizeSkills(skills),
  };
}

module.exports = { parseResume, extractSkills, categorizeSkills, extractTextFromFile, SKILL_LIST, SKILL_CATEGORIES };
