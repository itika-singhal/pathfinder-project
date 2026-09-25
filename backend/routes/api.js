const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db, courses, getCourseById } = require('../db');
const { parseGoal, generateRoadmap, explainRecommendation } = require('../engine');

const router = express.Router();

// ---- Create / get a learner session ----
router.post('/learner', (req, res) => {
  const id = uuidv4();
  const { name } = req.body;
  db.prepare('INSERT INTO learners (id, name) VALUES (?, ?)').run(id, name || 'Learner');
  res.json({ learnerId: id });
});

// ---- Chat endpoint: learner sends free-text goal, gets profile + roadmap back ----
router.post('/chat', (req, res) => {
  const { learnerId, message } = req.body;
  if (!learnerId || !message) {
    return res.status(400).json({ error: 'learnerId and message are required' });
  }

  db.prepare('INSERT INTO chat_history (learner_id, role, message) VALUES (?, ?, ?)')
    .run(learnerId, 'user', message);

  const parsed = parseGoal(message);

  const existing = db.prepare('SELECT * FROM profiles WHERE learner_id = ?').get(learnerId);
  const completedCourses = existing ? JSON.parse(existing.completed_courses || '[]') : [];

  const profile = {
    domain: parsed.domain,
    level: parsed.level,
    completedCourses
  };

  db.prepare(`
    INSERT INTO profiles (learner_id, goal, experience_level, interests, completed_courses, raw_input)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(learner_id) DO UPDATE SET
      goal = excluded.goal,
      experience_level = excluded.experience_level,
      raw_input = excluded.raw_input,
      updated_at = datetime('now')
  `).run(learnerId, parsed.domain, parsed.level, JSON.stringify([parsed.domain]), JSON.stringify(completedCourses), message);

  const roadmap = generateRoadmap(profile);
  const roadmapId = uuidv4();
  db.prepare('INSERT INTO roadmaps (id, learner_id, items_json) VALUES (?, ?, ?)')
    .run(roadmapId, learnerId, JSON.stringify(roadmap));

  const stepsWithExplanations = roadmap.steps.map(step => ({
    ...step,
    reason: explainRecommendation(step, profile)
  }));

  const replyText = `Based on what you shared, I've identified your goal as **${parsed.domain.replace(/-/g, ' ')}** at a **${parsed.level}** level. I've built a ${roadmap.steps.length}-step learning path (~${roadmap.totalHours} hours total) to get you there.`;

  db.prepare('INSERT INTO chat_history (learner_id, role, message) VALUES (?, ?, ?)')
    .run(learnerId, 'assistant', replyText);

  res.json({
    reply: replyText,
    profile,
    roadmap: { ...roadmap, steps: stepsWithExplanations },
    roadmapId
  });
});

// ---- Get learner profile ----
router.get('/profile/:learnerId', (req, res) => {
  const profile = db.prepare('SELECT * FROM profiles WHERE learner_id = ?').get(req.params.learnerId);
  if (!profile) return res.status(404).json({ error: 'Profile not found' });
  res.json(profile);
});

// ---- Get all courses (browse) ----
router.get('/courses', (req, res) => {
  res.json(courses);
});

// ---- Get latest roadmap for a learner ----
router.get('/roadmap/:learnerId', (req, res) => {
  const row = db.prepare(`
    SELECT * FROM roadmaps WHERE learner_id = ? ORDER BY created_at DESC LIMIT 1
  `).get(req.params.learnerId);
  if (!row) return res.status(404).json({ error: 'No roadmap found' });

  const profile = db.prepare('SELECT * FROM profiles WHERE learner_id = ?').get(req.params.learnerId);
  const roadmap = JSON.parse(row.items_json);
  const stepsWithExplanations = roadmap.steps.map(step => ({
    ...step,
    reason: explainRecommendation(step, { domain: profile.experience_level ? profile.goal : 'data-analysis', level: profile.experience_level })
  }));

  res.json({ ...roadmap, steps: stepsWithExplanations, roadmapId: row.id });
});

// ---- Update progress on a course ----
router.post('/progress', (req, res) => {
  const { learnerId, courseId, status } = req.body;
  if (!learnerId || !courseId || !status) {
    return res.status(400).json({ error: 'learnerId, courseId and status are required' });
  }
  db.prepare(`
    INSERT INTO progress (learner_id, course_id, status)
    VALUES (?, ?, ?)
    ON CONFLICT(learner_id, course_id) DO UPDATE SET
      status = excluded.status,
      updated_at = datetime('now')
  `).run(learnerId, courseId, status);

  // If marked completed, add to learner's completed_courses list on profile
  if (status === 'completed') {
    const profile = db.prepare('SELECT * FROM profiles WHERE learner_id = ?').get(learnerId);
    if (profile) {
      const completed = new Set(JSON.parse(profile.completed_courses || '[]'));
      completed.add(courseId);
      db.prepare('UPDATE profiles SET completed_courses = ? WHERE learner_id = ?')
        .run(JSON.stringify([...completed]), learnerId);
    }
  }

  res.json({ success: true });
});

// ---- Get dashboard summary: progress stats for a learner ----
router.get('/dashboard/:learnerId', (req, res) => {
  const learnerId = req.params.learnerId;
  const progressRows = db.prepare('SELECT * FROM progress WHERE learner_id = ?').all(learnerId);
  const roadmapRow = db.prepare(`
    SELECT * FROM roadmaps WHERE learner_id = ? ORDER BY created_at DESC LIMIT 1
  `).get(learnerId);

  if (!roadmapRow) return res.status(404).json({ error: 'No roadmap found for learner' });

  const roadmap = JSON.parse(roadmapRow.items_json);
  const statusMap = {};
  progressRows.forEach(p => { statusMap[p.course_id] = p.status; });

  const stepsWithStatus = roadmap.steps.map(step => ({
    ...step,
    status: statusMap[step.id] || 'not_started'
  }));

  const completedCount = stepsWithStatus.filter(s => s.status === 'completed').length;
  const inProgressCount = stepsWithStatus.filter(s => s.status === 'in_progress').length;
  const total = stepsWithStatus.length;
  const percentComplete = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  const nextStep = stepsWithStatus.find(s => s.status !== 'completed');

  res.json({
    totalSteps: total,
    completedCount,
    inProgressCount,
    percentComplete,
    totalHours: roadmap.totalHours,
    nextRecommendedAction: nextStep || null,
    steps: stepsWithStatus
  });
});

// ---- Get chat history ----
router.get('/chat-history/:learnerId', (req, res) => {
  const rows = db.prepare('SELECT * FROM chat_history WHERE learner_id = ? ORDER BY created_at ASC').all(req.params.learnerId);
  res.json(rows);
});

module.exports = router;
