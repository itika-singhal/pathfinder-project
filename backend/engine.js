const { courses } = require('./db');

// ---- 1. Parse free-text goal into structured intent (simple keyword-based NLP) ----
// This is designed as a drop-in replacement point: swap parseGoal() internals
// with a call to an LLM API (OpenAI/Claude) for smarter intent extraction.
const DOMAIN_KEYWORDS = {
  'data-analysis': ['data analyst', 'data analysis', 'analytics', 'excel', 'sql', 'tableau', 'pandas', 'business intelligence'],
  'machine-learning': ['machine learning', 'ml', 'ai', 'artificial intelligence', 'data scientist', 'deep learning'],
  'web-dev': ['web developer', 'web development', 'frontend', 'backend', 'full stack', 'react', 'website'],
  'programming': ['programmer', 'coding', 'python', 'developer']
};

const LEVEL_KEYWORDS = {
  beginner: ['beginner', 'new', 'never coded', 'no experience', 'start from scratch', 'zero experience'],
  intermediate: ['some experience', 'intermediate', 'know basics', 'familiar with'],
  advanced: ['advanced', 'expert', 'experienced', 'professional']
};

function parseGoal(text) {
  const lower = text.toLowerCase();
  let domain = 'data-analysis'; // default
  let maxMatches = 0;
  for (const [key, keywords] of Object.entries(DOMAIN_KEYWORDS)) {
    const matches = keywords.filter(k => lower.includes(k)).length;
    if (matches > maxMatches) {
      maxMatches = matches;
      domain = key;
    }
  }

  let level = 'beginner';
  for (const [key, keywords] of Object.entries(LEVEL_KEYWORDS)) {
    if (keywords.some(k => lower.includes(k))) {
      level = key;
      break;
    }
  }

  return { domain, level, rawGoal: text };
}

// ---- 2. Recommend courses based on profile ----
function recommendCourses(profile) {
  const { domain, level, completedCourses = [] } = profile;

  const scored = courses
    .filter(c => !completedCourses.includes(c.id))
    .map(course => {
      let score = 0;
      if (course.category.toLowerCase().replace(/ /g, '-') === domain) score += 3;
      if (course.tags.includes(domain)) score += 2;
      if (course.level === level) score += 2;
      if (level === 'beginner' && course.level === 'beginner') score += 1;
      return { ...course, score };
    })
    .filter(c => c.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored;
}

// ---- 3. Generate a structured learning path with prerequisites resolved ----
function generateRoadmap(profile) {
  const recommended = recommendCourses(profile);
  const completed = new Set(profile.completedCourses || []);
  const included = new Set();
  const ordered = [];

  function addWithPrereqs(course) {
    if (!course || included.has(course.id) || completed.has(course.id)) return;
    for (const prereqId of course.prerequisites) {
      if (!completed.has(prereqId) && !included.has(prereqId)) {
        const prereqCourse = courses.find(c => c.id === prereqId);
        addWithPrereqs(prereqCourse);
      }
    }
    included.add(course.id);
    ordered.push(course);
  }

  // Take top N recommended items and resolve their prerequisite chains
  recommended.slice(0, 6).forEach(addWithPrereqs);

  const milestones = [];
  let hoursAcc = 0;
  ordered.forEach((item, idx) => {
    hoursAcc += item.duration_hours;
    if (item.type === 'project' || item.type === 'assessment' || (idx + 1) % 3 === 0) {
      milestones.push({
        afterStep: idx + 1,
        label: `Milestone: ${item.title}`,
        cumulativeHours: hoursAcc
      });
    }
  });

  return {
    steps: ordered.map((item, idx) => ({
      order: idx + 1,
      ...item
    })),
    milestones,
    totalHours: ordered.reduce((sum, c) => sum + c.duration_hours, 0)
  };
}

// ---- 4. Explain why a course was recommended ----
function explainRecommendation(course, profile) {
  const reasons = [];
  const domainLabel = profile.domain.replace(/-/g, ' ');

  if (course.category.toLowerCase().replace(/ /g, '-') === profile.domain) {
    reasons.push(`it directly matches your goal of pursuing ${domainLabel}`);
  }
  if (course.level === profile.level) {
    reasons.push(`it fits your current experience level (${profile.level})`);
  }
  if (course.prerequisites && course.prerequisites.length > 0) {
    reasons.push(`it builds on prerequisite skills you'll have covered earlier in the path`);
  }
  if (course.type === 'project') {
    reasons.push(`it gives you hands-on practice to apply what you've learned`);
  }
  if (course.type === 'assessment') {
    reasons.push(`it validates your skills before moving to the next stage`);
  }

  if (reasons.length === 0) {
    reasons.push(`it complements your learning goals and fills a relevant skill gap`);
  }

  return `Recommended because ${reasons.join(', and ')}.`;
}

module.exports = { parseGoal, recommendCourses, generateRoadmap, explainRecommendation };
