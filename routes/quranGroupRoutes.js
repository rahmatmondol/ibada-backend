const express = require('express');
const router = express.Router();
const quranGroupController = require('../controllers/quranGroupController');
const { authenticateToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

// Create a new Quran Group
router.post('/', 
  authenticateToken, 
  asyncHandler(quranGroupController.createGroup.bind(quranGroupController))
);

// Join a Quran Group
router.post('/:groupId/join', 
  authenticateToken, 
  asyncHandler(quranGroupController.joinGroup.bind(quranGroupController))
);

// Get Group Details
router.get('/:groupId', 
  authenticateToken, 
  asyncHandler(quranGroupController.getGroupDetails.bind(quranGroupController))
);

// Mark Juz as Completed
router.post('/:groupId/complete', 
  authenticateToken, 
  asyncHandler(quranGroupController.completeJuz.bind(quranGroupController))
);

// Leave Group
router.post('/:groupId/leave', 
  authenticateToken, 
  asyncHandler(quranGroupController.leaveGroup.bind(quranGroupController))
);

module.exports = router;
