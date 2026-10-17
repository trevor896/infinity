const express = require('express');
const rateLimit = require('express-rate-limit');
const { getAnalyticsReport } = require('../controllers/adminAnalyticsController');
const { createProject, deleteProject, updateProject } = require('../controllers/projectsController');
const { getSessionStatus, login, logout, requireAdmin } = require('../middleware/adminAuth');

const router = express.Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Try again later.' },
});

router.get('/session', getSessionStatus);
router.post('/login', loginLimiter, login);
router.post('/logout', requireAdmin, logout);
router.get('/analytics', requireAdmin, getAnalyticsReport);
router.post('/projects', requireAdmin, createProject);
router.put('/projects/:id', requireAdmin, updateProject);
router.delete('/projects/:id', requireAdmin, deleteProject);

module.exports = router;