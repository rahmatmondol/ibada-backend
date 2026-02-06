const lmsService = require('../services/lmsService');
const { ApiError } = require('../utils/apiError');

class LMSController {
  // --- Lesson Management ---

  async getLessons(req, res, next) {
    try {
      const options = {
        page: req.query.page ? parseInt(req.query.page) : 1,
        limit: req.query.limit ? parseInt(req.query.limit) : 20,
        search: req.query.search,
        isActive: req.query.isActive,
      };

      const result = await lmsService.getLessons(options, req.user?.id);
      res.json({
        success: true,
        message: 'Lessons retrieved successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getLesson(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      const lesson = await lmsService.getLessonById(id, userId);
      res.json({
        success: true,
        message: 'Lesson retrieved successfully',
        data: lesson,
      });
    } catch (error) {
      next(error);
    }
  }

  async createLesson(req, res, next) {
    try {
      const lesson = await lmsService.createLesson(req.body);
      res.status(201).json({
        success: true,
        message: 'Lesson created successfully',
        data: lesson,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateLesson(req, res, next) {
    try {
      const { id } = req.params;
      const lesson = await lmsService.updateLesson(id, req.body);
      res.json({
        success: true,
        message: 'Lesson updated successfully',
        data: lesson,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteLesson(req, res, next) {
    try {
      const { id } = req.params;
      await lmsService.deleteLesson(id);
      res.json({
        success: true,
        message: 'Lesson deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  // --- Enrollment & Progress ---

  async enroll(req, res, next) {
    try {
      const { lessonId } = req.body;
      const userId = req.user.id;
      const enrollment = await lmsService.enrollUser(userId, lessonId);
      res.json({
        success: true,
        message: 'Enrolled in lesson successfully',
        data: enrollment,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateProgress(req, res, next) {
    try {
      const { lessonId, progress } = req.body;
      const userId = req.user.id;
      const enrollment = await lmsService.updateProgress(userId, lessonId, progress);
      res.json({
        success: true,
        message: 'Progress updated successfully',
        data: enrollment,
      });
    } catch (error) {
      next(error);
    }
  }

  // --- Testing System ---

  async createTest(req, res, next) {
    try {
      const { lessonId } = req.params;
      const test = await lmsService.createTest(lessonId, req.body);
      res.status(201).json({
        success: true,
        message: 'Test created successfully',
        data: test,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteTest(req, res, next) {
    try {
      const { testId } = req.params;
      await lmsService.deleteTest(testId);
      res.json({
        success: true,
        message: 'Test deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async submitTest(req, res, next) {
    try {
      const { testId } = req.params;
      const { answers } = req.body;
      const userId = req.user.id;
      const result = await lmsService.submitTest(userId, testId, answers);
      res.json({
        success: true,
        message: 'Test submitted successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  // --- Admin Activity & Tasks ---

  async getLessonEnrollments(req, res, next) {
    try {
      const { id } = req.params;
      const enrollments = await lmsService.getLessonEnrollments(id);
      res.json({
        success: true,
        message: 'Lesson enrollments retrieved successfully',
        data: enrollments,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAdminActivity(req, res, next) {
    try {
      const activity = await lmsService.getAdminActivity();
      res.json({
        success: true,
        message: 'Admin activity retrieved successfully',
        data: activity,
      });
    } catch (error) {
      next(error);
    }
  }

  async assignTask(req, res, next) {
    try {
      const adminId = req.user.id;
      const task = await lmsService.assignTask(adminId, req.body);
      res.status(201).json({
        success: true,
        message: 'Task assigned successfully',
        data: task,
      });
    } catch (error) {
      next(error);
    }
  }

  async getUserTasks(req, res, next) {
    try {
      const userId = req.user.id;
      const tasks = await lmsService.getUserTasks(userId);
      res.json({
        success: true,
        message: 'User tasks retrieved successfully',
        data: tasks,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateTaskStatus(req, res, next) {
    try {
      const { taskId } = req.params;
      const { status } = req.body;
      const userId = req.user.id;
      const task = await lmsService.updateTaskStatus(userId, taskId, status);
      res.json({
        success: true,
        message: 'Task status updated successfully',
        data: task,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new LMSController();
