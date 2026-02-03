const express = require('express');
const quranController = require('../controllers/quranController');
const { authenticateToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Public routes (or authenticated if preferred, using authenticateToken for consistency)
// Quran content is generally public, but keeping it consistent with app access
router.get('/surahs', authenticateToken, asyncHandler(quranController.getSurahs));
router.get('/surahs/:id', authenticateToken, asyncHandler(quranController.getSurah));

module.exports = router;
