/** TF-IDF based scoring + keyword matching */

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s.#+\-]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 1);
}

function termFrequency(tokens) {
  const tf = {};
  for (const t of tokens) {
    tf[t] = (tf[t] || 0) + 1;
  }
  const len = tokens.length || 1;
  for (const t of Object.keys(tf)) {
    tf[t] /= len;
  }
  return tf;
}

function cosineSimilarity(vecA, vecB) {
  const allKeys = new Set([...Object.keys(vecA), ...Object.keys(vecB)]);
  let dot = 0, magA = 0, magB = 0;
  for (const key of allKeys) {
    const a = vecA[key] || 0;
    const b = vecB[key] || 0;
    dot += a * b;
    magA += a * a;
    magB += b * b;
  }
  const mag = Math.sqrt(magA) * Math.sqrt(magB);
  return mag === 0 ? 0 : dot / mag;
}

function computeSemanticScore(resumeText, jobDescription) {
  const resumeTokens = tokenize(resumeText);
  const jdTokens = tokenize(jobDescription);
  const resumeTF = termFrequency(resumeTokens);
  const jdTF = termFrequency(jdTokens);
  const similarity = cosineSimilarity(resumeTF, jdTF);
  return Math.round(similarity * 100);
}

function computeKeywordScore(extractedSkills, requiredSkills) {
  if (!requiredSkills || requiredSkills.length === 0) return { score: 0, matched: [], missing: [] };
  const normalizedExtracted = extractedSkills.map(s => s.toLowerCase().trim());
  const normalizedRequired = requiredSkills.map(s => s.toLowerCase().trim());

  const matched = normalizedRequired.filter(skill =>
    normalizedExtracted.some(es =>
      es === skill || es.includes(skill) || skill.includes(es)
    )
  );
  const missing = normalizedRequired.filter(skill =>
    !normalizedExtracted.some(es =>
      es === skill || es.includes(skill) || skill.includes(es)
    )
  );

  return {
    score: Math.round((matched.length / normalizedRequired.length) * 100),
    matched,
    missing,
  };
}

function computeTotalScore(keywordScore, semanticScore) {
  return Math.round(0.6 * keywordScore + 0.4 * semanticScore);
}

// Detect experience gap from JD vs resume
function detectExperienceGap(resumeText, jobDescription) {
  const jdYearsMatch = jobDescription.match(/(\d+)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience|exp)/i);
  const resumeYearsMatch = resumeText.match(/(\d+)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience|exp)/i);

  const jdYears = jdYearsMatch ? parseInt(jdYearsMatch[1]) : null;
  const resumeYears = resumeYearsMatch ? parseInt(resumeYearsMatch[1]) : null;

  return { jdYears, resumeYears };
}

// Check for common resume section gaps
function detectSectionGaps(resumeText) {
  const lower = resumeText.toLowerCase();
  const gaps = [];

  const sections = [
    { name: 'Contact Info', keywords: ['email', '@', 'phone', 'linkedin', 'github'] },
    { name: 'Education', keywords: ['education', 'university', 'college', 'bachelor', 'master', 'degree', 'b.tech', 'b.e', 'b.sc'] },
    { name: 'Experience', keywords: ['experience', 'work history', 'employment', 'internship'] },
    { name: 'Skills', keywords: ['skills', 'technologies', 'technical skills', 'proficiency'] },
    { name: 'Projects', keywords: ['projects', 'portfolio', 'personal projects'] },
  ];

  for (const section of sections) {
    if (!section.keywords.some(kw => lower.includes(kw))) {
      gaps.push(section.name);
    }
  }
  return gaps;
}

// Learning resource mapping for popular skills
const SKILL_RESOURCES = {
  'javascript':     { youtube: 'https://www.youtube.com/results?search_query=javascript+full+course+2024', course: 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures/' },
  'typescript':     { youtube: 'https://www.youtube.com/results?search_query=typescript+full+course', course: 'https://www.typescriptlang.org/docs/handbook/' },
  'python':         { youtube: 'https://www.youtube.com/results?search_query=python+full+course+beginners', course: 'https://www.freecodecamp.org/learn/scientific-computing-with-python/' },
  'java':           { youtube: 'https://www.youtube.com/results?search_query=java+full+course+beginners', course: 'https://www.codecademy.com/learn/learn-java' },
  'c++':            { youtube: 'https://www.youtube.com/results?search_query=c%2B%2B+full+course', course: 'https://www.learncpp.com/' },
  'c#':             { youtube: 'https://www.youtube.com/results?search_query=c+sharp+full+course', course: 'https://learn.microsoft.com/en-us/dotnet/csharp/' },
  'react':          { youtube: 'https://www.youtube.com/results?search_query=react+full+course+2024', course: 'https://react.dev/learn' },
  'angular':        { youtube: 'https://www.youtube.com/results?search_query=angular+full+course', course: 'https://angular.io/tutorial' },
  'vue':            { youtube: 'https://www.youtube.com/results?search_query=vue.js+full+course', course: 'https://vuejs.org/tutorial/' },
  'node.js':        { youtube: 'https://www.youtube.com/results?search_query=node.js+full+course', course: 'https://www.freecodecamp.org/learn/back-end-development-and-apis/' },
  'express':        { youtube: 'https://www.youtube.com/results?search_query=express.js+tutorial', course: 'https://expressjs.com/en/starter/installing.html' },
  'django':         { youtube: 'https://www.youtube.com/results?search_query=django+full+course', course: 'https://docs.djangoproject.com/en/stable/intro/tutorial01/' },
  'flask':          { youtube: 'https://www.youtube.com/results?search_query=flask+python+tutorial', course: 'https://flask.palletsprojects.com/en/latest/tutorial/' },
  'spring':         { youtube: 'https://www.youtube.com/results?search_query=spring+boot+full+course', course: 'https://spring.io/guides/gs/spring-boot/' },
  'mongodb':        { youtube: 'https://www.youtube.com/results?search_query=mongodb+full+course', course: 'https://university.mongodb.com/' },
  'mysql':          { youtube: 'https://www.youtube.com/results?search_query=mysql+full+course', course: 'https://www.mysqltutorial.org/' },
  'postgresql':     { youtube: 'https://www.youtube.com/results?search_query=postgresql+full+course', course: 'https://www.postgresqltutorial.com/' },
  'sql':            { youtube: 'https://www.youtube.com/results?search_query=sql+full+course+beginners', course: 'https://www.freecodecamp.org/learn/relational-database/' },
  'redis':          { youtube: 'https://www.youtube.com/results?search_query=redis+tutorial+crash+course', course: 'https://redis.io/docs/getting-started/' },
  'docker':         { youtube: 'https://www.youtube.com/results?search_query=docker+full+course+beginners', course: 'https://docs.docker.com/get-started/' },
  'kubernetes':     { youtube: 'https://www.youtube.com/results?search_query=kubernetes+full+course', course: 'https://kubernetes.io/docs/tutorials/' },
  'aws':            { youtube: 'https://www.youtube.com/results?search_query=aws+full+course+beginners', course: 'https://aws.amazon.com/training/digital/' },
  'azure':          { youtube: 'https://www.youtube.com/results?search_query=azure+full+course', course: 'https://learn.microsoft.com/en-us/training/azure/' },
  'gcp':            { youtube: 'https://www.youtube.com/results?search_query=google+cloud+full+course', course: 'https://cloud.google.com/training' },
  'git':            { youtube: 'https://www.youtube.com/results?search_query=git+github+full+course', course: 'https://www.freecodecamp.org/news/git-and-github-for-beginners/' },
  'linux':          { youtube: 'https://www.youtube.com/results?search_query=linux+full+course+beginners', course: 'https://www.freecodecamp.org/news/the-linux-commands-handbook/' },
  'machine learning': { youtube: 'https://www.youtube.com/results?search_query=machine+learning+full+course', course: 'https://www.freecodecamp.org/learn/machine-learning-with-python/' },
  'deep learning':  { youtube: 'https://www.youtube.com/results?search_query=deep+learning+full+course', course: 'https://www.deeplearning.ai/' },
  'tensorflow':     { youtube: 'https://www.youtube.com/results?search_query=tensorflow+full+course', course: 'https://www.tensorflow.org/tutorials' },
  'pytorch':        { youtube: 'https://www.youtube.com/results?search_query=pytorch+full+course', course: 'https://pytorch.org/tutorials/' },
  'data science':   { youtube: 'https://www.youtube.com/results?search_query=data+science+full+course', course: 'https://www.freecodecamp.org/learn/data-analysis-with-python/' },
  'graphql':        { youtube: 'https://www.youtube.com/results?search_query=graphql+full+course', course: 'https://graphql.org/learn/' },
  'rest':           { youtube: 'https://www.youtube.com/results?search_query=rest+api+tutorial', course: 'https://restfulapi.net/' },
  'tailwind':       { youtube: 'https://www.youtube.com/results?search_query=tailwind+css+full+course', course: 'https://tailwindcss.com/docs' },
  'bootstrap':      { youtube: 'https://www.youtube.com/results?search_query=bootstrap+5+full+course', course: 'https://getbootstrap.com/docs/' },
  'next.js':        { youtube: 'https://www.youtube.com/results?search_query=next.js+full+course', course: 'https://nextjs.org/learn' },
  'flutter':        { youtube: 'https://www.youtube.com/results?search_query=flutter+full+course', course: 'https://flutter.dev/docs/get-started/codelab' },
  'react native':   { youtube: 'https://www.youtube.com/results?search_query=react+native+full+course', course: 'https://reactnative.dev/docs/getting-started' },
  'figma':          { youtube: 'https://www.youtube.com/results?search_query=figma+ui+design+course', course: 'https://www.figma.com/resources/learn-design/' },
  'ci/cd':          { youtube: 'https://www.youtube.com/results?search_query=ci+cd+pipeline+tutorial', course: 'https://www.freecodecamp.org/news/what-is-ci-cd/' },
  'terraform':      { youtube: 'https://www.youtube.com/results?search_query=terraform+full+course', course: 'https://developer.hashicorp.com/terraform/tutorials' },
  'jenkins':        { youtube: 'https://www.youtube.com/results?search_query=jenkins+full+course', course: 'https://www.jenkins.io/doc/tutorials/' },
  'agile':          { youtube: 'https://www.youtube.com/results?search_query=agile+scrum+full+course', course: 'https://www.coursera.org/learn/agile-development' },
  'scrum':          { youtube: 'https://www.youtube.com/results?search_query=scrum+tutorial+beginners', course: 'https://www.scrum.org/resources/what-scrum-module' },
  'jest':           { youtube: 'https://www.youtube.com/results?search_query=jest+testing+tutorial', course: 'https://jestjs.io/docs/getting-started' },
  'cypress':        { youtube: 'https://www.youtube.com/results?search_query=cypress+testing+tutorial', course: 'https://docs.cypress.io/guides/getting-started/writing-your-first-test' },
  'selenium':       { youtube: 'https://www.youtube.com/results?search_query=selenium+full+course', course: 'https://www.selenium.dev/documentation/' },
  'ruby':           { youtube: 'https://www.youtube.com/results?search_query=ruby+programming+full+course', course: 'https://www.ruby-lang.org/en/documentation/quickstart/' },
  'php':            { youtube: 'https://www.youtube.com/results?search_query=php+full+course+beginners', course: 'https://www.php.net/manual/en/tutorial.php' },
  'go':             { youtube: 'https://www.youtube.com/results?search_query=golang+full+course', course: 'https://go.dev/tour/welcome/1' },
  'rust':           { youtube: 'https://www.youtube.com/results?search_query=rust+programming+full+course', course: 'https://doc.rust-lang.org/book/' },
  'swift':          { youtube: 'https://www.youtube.com/results?search_query=swift+programming+full+course', course: 'https://www.swift.org/getting-started/' },
  'kotlin':         { youtube: 'https://www.youtube.com/results?search_query=kotlin+full+course', course: 'https://kotlinlang.org/docs/getting-started.html' },
  'elasticsearch':  { youtube: 'https://www.youtube.com/results?search_query=elasticsearch+tutorial', course: 'https://www.elastic.co/guide/en/elasticsearch/reference/current/getting-started.html' },
  'firebase':       { youtube: 'https://www.youtube.com/results?search_query=firebase+full+course', course: 'https://firebase.google.com/docs' },
  'sass':           { youtube: 'https://www.youtube.com/results?search_query=sass+css+full+course', course: 'https://sass-lang.com/guide' },
  'redux':          { youtube: 'https://www.youtube.com/results?search_query=redux+full+course', course: 'https://redux.js.org/tutorials/essentials/part-1-overview-concepts' },
  'webpack':        { youtube: 'https://www.youtube.com/results?search_query=webpack+tutorial', course: 'https://webpack.js.org/guides/getting-started/' },
  'html':           { youtube: 'https://www.youtube.com/results?search_query=html+full+course+beginners', course: 'https://www.freecodecamp.org/learn/responsive-web-design/' },
  'css':            { youtube: 'https://www.youtube.com/results?search_query=css+full+course+beginners', course: 'https://www.freecodecamp.org/learn/responsive-web-design/' },
  'microservices':  { youtube: 'https://www.youtube.com/results?search_query=microservices+architecture+tutorial', course: 'https://microservices.io/patterns/index.html' },
  'devops':         { youtube: 'https://www.youtube.com/results?search_query=devops+full+course+beginners', course: 'https://www.freecodecamp.org/news/devops-engineering-course-for-beginners/' },
  'blockchain':     { youtube: 'https://www.youtube.com/results?search_query=blockchain+full+course', course: 'https://www.freecodecamp.org/news/build-a-blockchain-in-golang/' },
  'nlp':            { youtube: 'https://www.youtube.com/results?search_query=nlp+natural+language+processing+course', course: 'https://www.freecodecamp.org/news/natural-language-processing-tutorial-with-python-nltk/' },
  'computer vision': { youtube: 'https://www.youtube.com/results?search_query=computer+vision+full+course', course: 'https://www.freecodecamp.org/news/opencv-full-course/' },
  'pandas':         { youtube: 'https://www.youtube.com/results?search_query=pandas+python+full+tutorial', course: 'https://pandas.pydata.org/docs/getting_started/intro_tutorials/' },
  'numpy':          { youtube: 'https://www.youtube.com/results?search_query=numpy+tutorial+python', course: 'https://numpy.org/doc/stable/user/absolute_beginners.html' },
  'power bi':       { youtube: 'https://www.youtube.com/results?search_query=power+bi+full+course', course: 'https://learn.microsoft.com/en-us/training/powerplatform/power-bi' },
  'tableau':        { youtube: 'https://www.youtube.com/results?search_query=tableau+full+course', course: 'https://www.tableau.com/learn/training' },
};

function getSkillResources(skill) {
  const lower = skill.toLowerCase().trim();
  if (SKILL_RESOURCES[lower]) return SKILL_RESOURCES[lower];
  // Fuzzy match
  for (const key of Object.keys(SKILL_RESOURCES)) {
    if (lower.includes(key) || key.includes(lower)) return SKILL_RESOURCES[key];
  }
  // Fallback: generic YouTube search
  return {
    youtube: `https://www.youtube.com/results?search_query=${encodeURIComponent(skill + ' tutorial')}`,
    course: null,
  };
}

function generateSuggestions(missingSkills, keywordScore, semanticScore, experienceGap) {
  const suggestions = [];

  if (experienceGap && experienceGap.gap > 0) {
    suggestions.push(
      `Experience gap: this role requires ${experienceGap.required} year(s) but your resume shows ` +
      `${experienceGap.found || 0}. Highlight internships, freelance projects, and open-source ` +
      `contributions to bridge the gap.`
    );
  }
  if (keywordScore < 30) {
    suggestions.push('Keyword coverage is very low. Copy the exact skill names from the job description into your Skills section.');
  } else if (keywordScore < 55) {
    suggestions.push('About half the required keywords are missing. Add the skills you know to your resume.');
  }
  if (semanticScore < 30) {
    suggestions.push('Resume language is very different from the job description. Rewrite experience bullet points using the job\'s own wording.');
  } else if (semanticScore < 50) {
    suggestions.push('Tailor your experience descriptions to echo the language and priorities of the job posting.');
  }
  if (missingSkills.length > 0) {
    const top = missingSkills.slice(0, 5).join(', ');
    suggestions.push(`Focus on these missing skills: ${top}. See the "How to Fix" section for free learning resources.`);
  }
  if (keywordScore >= 70 && semanticScore >= 60) {
    suggestions.push('Great match! Quantify your achievements (e.g., "reduced load time by 40%") to stand out further.');
  }
  suggestions.push('Use action verbs — built, designed, architected, optimised, led — at the start of each bullet point.');
  suggestions.push('Keep formatting ATS-friendly: plain text, standard headings (Experience, Skills, Education), no tables or text boxes.');

  return suggestions;
}

function generateDetailedFeedback(resumeText, jobDescription, missingSkills, matchedSkills, keywordScore, semanticScore) {
  const feedback = {
    overallVerdict: '',
    experienceGap: null,
    sectionGaps: [],
    missingSkillsWithResources: [],
    strengths: [],
    weaknesses: [],
  };

  // Overall verdict
  const total = computeTotalScore(keywordScore, semanticScore);
  if (total >= 75) feedback.overallVerdict = 'strong';
  else if (total >= 50) feedback.overallVerdict = 'moderate';
  else if (total >= 30) feedback.overallVerdict = 'weak';
  else feedback.overallVerdict = 'poor';

  // Experience gap
  const expGap = detectExperienceGap(resumeText, jobDescription);
  if (expGap.jdYears !== null) {
    feedback.experienceGap = {
      required: expGap.jdYears,
      found: expGap.resumeYears,
      gap: expGap.resumeYears !== null ? expGap.jdYears - expGap.resumeYears : null,
    };
  }

  // Section gaps
  feedback.sectionGaps = detectSectionGaps(resumeText);

  // Missing skills with learning resources
  feedback.missingSkillsWithResources = missingSkills.map(skill => ({
    skill,
    ...getSkillResources(skill),
  }));

  // Strengths
  if (matchedSkills.length > 0) {
    feedback.strengths.push(`Strong match on ${matchedSkills.length} required skill${matchedSkills.length > 1 ? 's' : ''}: ${matchedSkills.slice(0, 5).join(', ')}${matchedSkills.length > 5 ? '...' : ''}`);
  }
  if (semanticScore >= 60) {
    feedback.strengths.push('Your resume language aligns well with the job description.');
  }
  if (keywordScore >= 70) {
    feedback.strengths.push('Excellent keyword coverage — most required skills are mentioned.');
  }

  // Weaknesses
  if (missingSkills.length > 0) {
    feedback.weaknesses.push(`Missing ${missingSkills.length} required skill${missingSkills.length > 1 ? 's' : ''} that the employer is looking for.`);
  }
  if (semanticScore < 40) {
    feedback.weaknesses.push('Resume language doesn\'t match the job description well. Try mirroring key phrases from the JD.');
  }
  if (feedback.sectionGaps.length > 0) {
    feedback.weaknesses.push(`Your resume may be missing these standard sections: ${feedback.sectionGaps.join(', ')}.`);
  }
  if (feedback.experienceGap && feedback.experienceGap.gap > 0) {
    feedback.weaknesses.push(`The job requires ${feedback.experienceGap.required}+ years of experience, but your resume indicates ${feedback.experienceGap.found || 'unspecified'} years.`);
  }

  return feedback;
}

module.exports = {
  computeSemanticScore,
  computeKeywordScore,
  computeTotalScore,
  generateSuggestions,
  generateDetailedFeedback,
  getSkillResources,
  SKILL_RESOURCES,
};
