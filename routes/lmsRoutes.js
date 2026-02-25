const express = require('express');
const lmsController = require('../controllers/lmsController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { uploadCsv, handleUploadError } = require('../middleware/upload');

const router = express.Router();

// --- Lesson Routes ---
router.get('/lessons', authenticateToken, lmsController.getLessons);
router.post('/lessons/bulk-import/validate', authenticateToken, requireAdmin, uploadCsv, handleUploadError, lmsController.bulkValidateLessons);
router.post('/lessons/bulk-import/confirm', authenticateToken, requireAdmin, lmsController.bulkConfirmImportLessons);
router.post('/lessons/bulk-import', authenticateToken, requireAdmin, uploadCsv, handleUploadError, lmsController.bulkImportLessons);
router.get('/lessons/export', authenticateToken, requireAdmin, lmsController.exportLessons);
router.get('/lessons/example-csv', authenticateToken, requireAdmin, lmsController.downloadExampleCsv);
router.post('/lessons', authenticateToken, requireAdmin, lmsController.createLesson);
router.get('/lessons/:id', authenticateToken, lmsController.getLesson);
router.put('/lessons/:id', authenticateToken, requireAdmin, lmsController.updateLesson);
router.delete('/lessons/:id', authenticateToken, requireAdmin, lmsController.deleteLesson);

// --- Enrollment & Progress Routes ---
router.post('/enroll', authenticateToken, lmsController.enroll);
router.post('/progress', authenticateToken, lmsController.updateProgress);

// --- Testing Routes ---
router.post('/lessons/:lessonId/tests', authenticateToken, requireAdmin, lmsController.createTest);
router.get('/tests/:testId', authenticateToken, requireAdmin, lmsController.getTest);
router.put('/tests/:testId', authenticateToken, requireAdmin, lmsController.updateTest);
router.delete('/tests/:testId', authenticateToken, requireAdmin, lmsController.deleteTest);
router.post('/tests/:testId/submit', authenticateToken, lmsController.submitTest);

// --- Admin Activity & Task Routes ---
router.get('/lessons/:id/enrollments', authenticateToken, requireAdmin, lmsController.getLessonEnrollments);
router.get('/admin/activity', authenticateToken, requireAdmin, lmsController.getAdminActivity);
router.post('/admin/tasks', authenticateToken, requireAdmin, lmsController.assignTask);
router.get('/user/tasks', authenticateToken, lmsController.getUserTasks);
router.patch('/tasks/:taskId/status', authenticateToken, lmsController.updateTaskStatus);

module.exports = router;
