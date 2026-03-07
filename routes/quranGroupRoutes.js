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

// Update Quran Group
router.put('/:groupId', 
  authenticateToken, 
  asyncHandler(quranGroupController.updateGroup.bind(quranGroupController))
);

// Delete Quran Group
router.delete('/:groupId', 
  authenticateToken, 
  asyncHandler(quranGroupController.deleteGroup.bind(quranGroupController))
);

// Get All Public Groups
router.get('/all', 
  authenticateToken, 
  asyncHandler(quranGroupController.getAllGroups.bind(quranGroupController))
);

// Get User's Groups
router.get('/my', 
  authenticateToken, 
  asyncHandler(quranGroupController.getUserGroups.bind(quranGroupController))
);

// Get User's Sent Requests
router.get('/requests/sent', 
  authenticateToken, 
  asyncHandler(quranGroupController.getUserRequests.bind(quranGroupController))
);

// Get My Group Details (User Specific)
router.get('/my/:groupId', 
  authenticateToken, 
  asyncHandler(quranGroupController.getMyGroupDetails.bind(quranGroupController))
);

// Get Group Details
router.get('/:groupId', 
  authenticateToken, 
  asyncHandler(quranGroupController.getGroupDetails.bind(quranGroupController))
);

// Get Group Join Requests (Admin)
router.get('/:groupId/requests', 
  authenticateToken, 
  asyncHandler(quranGroupController.getGroupRequests.bind(quranGroupController))
);

// Invite User (Admin)
router.post('/:groupId/invite',  
  authenticateToken, 
  asyncHandler(quranGroupController.inviteUser.bind(quranGroupController))
);

// Request to Join
router.post('/:groupId/join', 
  authenticateToken, 
  asyncHandler(quranGroupController.requestJoin.bind(quranGroupController))
);

// Respond to Invite (Accept/Reject)
router.post('/:groupId/invite/respond', 
  authenticateToken, 
  asyncHandler(quranGroupController.respondToInvite.bind(quranGroupController))
);

// Handle Join Request (Admin: Approve/Reject)
router.post('/:groupId/requests/:targetUserId', 
  authenticateToken, 
  asyncHandler(quranGroupController.handleJoinRequest.bind(quranGroupController))
);

// Distribute Juzs (Auto - Admin)
router.post('/:groupId/distribute', 
  authenticateToken, 
  asyncHandler(quranGroupController.distributeJuzs.bind(quranGroupController))
);

// Assign Juz (Manual - Admin)
router.post('/:groupId/assign', 
  authenticateToken, 
  asyncHandler(quranGroupController.assignJuz.bind(quranGroupController))
);

// Update Progress
router.patch('/:groupId/progress', 
  authenticateToken, 
  asyncHandler(quranGroupController.updateProgress.bind(quranGroupController))
);

// Leave Juz (Member)
router.delete('/:groupId/juz/:juzNumber/leave', 
  authenticateToken, 
  asyncHandler(quranGroupController.leaveJuz.bind(quranGroupController))
);

// Leave Group (Member)
router.delete('/:groupId/leave', 
  authenticateToken, 
  asyncHandler(quranGroupController.leaveGroup.bind(quranGroupController))
);

// Remove Assignment (Admin)
router.delete('/:groupId/members/:targetMemberId/assignments/:juzNumber', 
  authenticateToken, 
  asyncHandler(quranGroupController.removeAssignment.bind(quranGroupController))
);

// Remove Member (Admin)
router.delete('/:groupId/members/:targetMemberId', 
  authenticateToken, 
  asyncHandler(quranGroupController.removeMember.bind(quranGroupController))
);

// Disable Member (Admin)
router.put('/:groupId/members/:targetMemberId/disable', 
  authenticateToken, 
  asyncHandler(quranGroupController.disableMember.bind(quranGroupController))
);

module.exports = router;
