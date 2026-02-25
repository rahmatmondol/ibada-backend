const lmsService = require('../services/lmsService');
const { ApiError } = require('../utils/apiError');
const csv = require('csv-parser');
const { Parser } = require('json2csv');
const fs = require('fs');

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

  async bulkValidateLessons(req, res, next) {
    try {
      if (!req.file) {
        throw new ApiError(400, 'CSV file is required');
      }

      const results = [];

      fs.createReadStream(req.file.path)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', async () => {
          try {
            const validationResults = await lmsService.validateBulkLessons(results);

            fs.unlinkSync(req.file.path);

            res.json({
              success: true,
              message: 'Validation completed',
              data: validationResults
            });
          } catch (error) {
            if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
            next(error);
          }
        });
    } catch (error) {
      next(error);
    }
  }

  async bulkConfirmImportLessons(req, res, next) {
    try {
      const { items } = req.body;
      if (!Array.isArray(items)) {
        throw new ApiError(400, 'items array is required');
      }

      const validationResults = await lmsService.validateBulkLessons(items);

      if (validationResults.invalid.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          data: validationResults
        });
      }

      if (validationResults.valid.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No valid lessons to import',
          data: validationResults
        });
      }

      const bulkResults = await lmsService.bulkCreateLessons(validationResults.valid);
      return res.json({
        success: true,
        message: 'Bulk import completed',
        data: bulkResults
      });
    } catch (error) {
      next(error);
    }
  }

  async bulkImportLessons(req, res, next) {
    try {
      if (!req.file) {
        throw new ApiError(400, 'CSV file is required');
      }

      const results = [];

      fs.createReadStream(req.file.path)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', async () => {
          try {
            const bulkResults = await lmsService.bulkCreateLessons(results);

            fs.unlinkSync(req.file.path);

            res.json({
              success: true,
              message: 'Bulk import completed',
              data: bulkResults
            });
          } catch (error) {
            if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
            next(error);
          }
        });
    } catch (error) {
      next(error);
    }
  }

  async exportLessons(req, res, next) {
    try {
      const lessons = await lmsService.getAllLessonsForExport();
      const maxQuestions = Math.max(1, lessons.reduce((max, lesson) => {
        const test = lesson.tests?.[0];
        const count = Array.isArray(test?.questions) ? test.questions.length : 0;
        return Math.max(max, count);
      }, 0));

      const fields = [
        'id',
        'title',
        'content',
        'videoUrl',
        'order',
        'isActive',
        'testTitle',
        'testPassingScore',
      ];

      for (let i = 1; i <= maxQuestions; i += 1) {
        fields.push(`question_${i}`);
        fields.push(`options_${i}`);
        fields.push(`correct_${i}`);
      }

      const rows = lessons.map((lesson) => {
        const test = lesson.tests?.[0];
        const row = {
          id: lesson.id,
          title: lesson.title,
          content: lesson.content,
          videoUrl: lesson.videoUrl || '',
          order: lesson.order,
          isActive: lesson.isActive,
          testTitle: test?.title || '',
          testPassingScore: test?.passingScore ?? '',
        };

        const questions = Array.isArray(test?.questions) ? test.questions : [];
        for (let i = 1; i <= maxQuestions; i += 1) {
          const question = questions[i - 1];
          row[`question_${i}`] = question?.question || '';
          row[`options_${i}`] = Array.isArray(question?.options) ? question.options.join('|') : '';
          row[`correct_${i}`] = typeof question?.correctAnswer === 'number' ? question.correctAnswer + 1 : '';
        }

        return row;
      });

      const json2csvParser = new Parser({ fields });
      const csvData = json2csvParser.parse(rows);

      res.header('Content-Type', 'text/csv');
      res.attachment('lms-lessons-export.csv');
      return res.send(csvData);
    } catch (error) {
      next(error);
    }
  }

  async downloadExampleCsv(req, res, next) {
    try {
      const fields = [
        'title',
        'content',
        'videoUrl',
        'order',
        'isActive',
        'testTitle',
        'testPassingScore',
        'question_1',
        'options_1',
        'correct_1',
        'question_2',
        'options_2',
        'correct_2'
      ];
      const exampleData = [
        {
          title: 'Introduction to Salah',
          content: 'Learn the steps and meaning of daily prayers.',
          videoUrl: '',
          order: 1,
          isActive: true,
          testTitle: 'Salah Basics Quiz',
          testPassingScore: 70,
          question_1: 'How many obligatory prayers are there in a day?',
          options_1: '3|5|6|7',
          correct_1: 1,
          question_2: 'What is the name of the night prayer?',
          options_2: 'Fajr|Isha|Maghrib|Asr',
          correct_2: 1
        },
        {
          title: 'Quran Basics',
          content: 'Overview of Quran structure and recitation tips.',
          videoUrl: 'https://example.com/lesson-video',
          order: 2,
          isActive: true,
          testTitle: 'Quran Basics Quiz',
          testPassingScore: 80,
          question_1: 'How many surahs are in the Quran?',
          options_1: '104|114|124|134',
          correct_1: 1,
          question_2: '',
          options_2: '',
          correct_2: ''
        }
      ];

      const json2csvParser = new Parser({ fields });
      const csvData = json2csvParser.parse(exampleData);

      res.header('Content-Type', 'text/csv');
      res.attachment('lms-lessons-import-example.csv');
      return res.send(csvData);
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

  async getTest(req, res, next) {
    try {
      const { testId } = req.params;
      const test = await lmsService.getTestById(testId);
      res.json({
        success: true,
        message: 'Test retrieved successfully',
        data: test,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateTest(req, res, next) {
    try {
      const { testId } = req.params;
      const test = await lmsService.updateTest(testId, req.body);
      res.json({
        success: true,
        message: 'Test updated successfully',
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
