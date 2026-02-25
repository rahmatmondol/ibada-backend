const { getPrismaClient } = require('../config/database');
const { ApiError } = require('../utils/apiError');
const notificationService = require('./notificationService');

class LMSService {
  constructor() {
    this.prisma = getPrismaClient();
  }

  // --- Lesson Management ---

  async getLessons(options = {}, userId = null) {
    const { page = 1, limit = 20, search, isActive } = options;
    const skip = (page - 1) * limit;

    const where = {};
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (isActive !== undefined) {
      where.isActive = isActive === 'true' || isActive === true;
    }

    const include = {
      _count: {
        select: { tests: true, enrollments: true },
      },
    };

    if (userId) {
      include.enrollments = {
        where: { userId },
        select: { status: true, progress: true, completedAt: true },
      };
      // We also want to know the test score if available
      include.tests = {
        include: {
          results: {
            where: { userId },
            select: { score: true, status: true, grade: true },
            take: 1, // Get latest result
            orderBy: { createdAt: 'desc' }
          }
        }
      };
    }

    const [lessonsData, total] = await Promise.all([
      this.prisma.lesson.findMany({
        where,
        skip,
        take: limit,
        orderBy: { order: 'asc' },
        include,
      }),
      this.prisma.lesson.count({ where }),
    ]);

    // Transform result to flatten user specific data if requested
    const lessons = lessonsData.map(lesson => {
      const result = { ...lesson };
      
      if (userId) {
        // Flatten enrollment
        const enrollment = lesson.enrollments?.[0];
        result.userProgress = enrollment ? {
          status: enrollment.status,
          progress: enrollment.progress,
          completedAt: enrollment.completedAt,
          isCompleted: enrollment.status === 'COMPLETED'
        } : {
          status: 'NOT_STARTED',
          progress: 0,
          completedAt: null,
          isCompleted: false
        };
        delete result.enrollments; // Remove raw array

        // Flatten test result (taking the highest score or latest status)
        // Assuming one test per lesson for simplicity in this view, or we aggregate
        const testResults = [];
        if (lesson.tests && lesson.tests.length > 0) {
          lesson.tests.forEach(test => {
            if (test.results && test.results.length > 0) {
              testResults.push({
                testId: test.id,
                title: test.title,
                score: test.results[0].score,
                status: test.results[0].status,
                grade: test.results[0].grade
              });
            }
          });
        }
        result.userTestResults = testResults;
        
        // Remove raw tests and enrollments arrays to keep response clean
        delete result.tests;
        delete result.enrollments;
      }

      return result;
    });

    return {
      lessons,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getLessonById(id, userId = null) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: {
        tests: true,
      },
    });

    if (!lesson) {
      throw ApiError.notFound('Lesson not found');
    }

    // If userId is provided, check enrollment status
    let enrollment = null;
    if (userId) {
      enrollment = await this.prisma.enrollment.findUnique({
        where: {
          userId_lessonId: {
            userId,
            lessonId: id,
          },
        },
      });
    }

    return {
      ...lesson,
      enrollment,
    };
  }

  async createLesson(data) {
    return this.prisma.lesson.create({
      data: {
        title: data.title,
        content: data.content,
        videoUrl: data.videoUrl,
        order: data.order || 0,
        isActive: data.isActive !== undefined ? data.isActive : true,
      },
    });
  }

  async updateLesson(id, data) {
    return this.prisma.lesson.update({
      where: { id },
      data,
    });
  }

  async deleteLesson(id) {
    return this.prisma.lesson.delete({
      where: { id },
    });
  }

  async bulkCreateLessons(lessonsData) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const results = [];
        for (const data of lessonsData) {
          const title = data.title ? String(data.title).trim() : '';
          const content = data.content ? String(data.content).trim() : '';
          if (!title || !content) {
            results.push({ title: title || 'Untitled', status: 'failed', error: 'Title and content are required' });
            continue;
          }

          const orderValue = data.order ?? data.orderIndex ?? 0;
          const parsedOrder = orderValue === '' || orderValue === undefined ? 0 : parseInt(orderValue, 10);
          if (Number.isNaN(parsedOrder)) {
            results.push({ title, status: 'failed', error: 'Order must be a number' });
            continue;
          }

          const rawIsActive = data.isActive;
          const isActive = rawIsActive === undefined ? true : String(rawIsActive).toLowerCase() === 'true';

          const rawVideoUrl = data.videoUrl ?? '';
          const videoUrl = String(rawVideoUrl).trim();
          let normalizedVideoUrl = null;
          if (videoUrl) {
            try {
              new URL(videoUrl);
              normalizedVideoUrl = videoUrl;
            } catch (error) {
              results.push({ title, status: 'failed', error: 'videoUrl must be a valid URL' });
              continue;
            }
          }

          const { test, errors: testErrors } = this.buildTestPayload(data);
          if (testErrors.length > 0) {
            results.push({ title, status: 'failed', error: testErrors.join(', ') });
            continue;
          }

          const lesson = await tx.lesson.create({
            data: {
              title,
              content,
              videoUrl: normalizedVideoUrl,
              order: parsedOrder,
              isActive
            }
          });

          if (test) {
            await tx.test.create({
              data: {
                lessonId: lesson.id,
                title: test.title,
                questions: test.questions,
                passingScore: test.passingScore
              }
            });
          }

          results.push({ title: lesson.title, id: lesson.id, status: 'success' });
        }
        return results;
      });
    } catch (error) {
      throw new ApiError(500, `Failed to bulk create lessons: ${error.message}`);
    }
  }

  async validateBulkLessons(lessonsData) {
    try {
      const valid = [];
      const invalid = [];

      for (const data of lessonsData) {
        const errors = [];
        const normalized = { ...data };

        if (!data.title || String(data.title).trim() === '') {
          errors.push('Title is required');
        }

        if (!data.content || String(data.content).trim() === '') {
          errors.push('Content is required');
        }

        const orderValue = data.order ?? data.orderIndex ?? 0;
        const parsedOrder = orderValue === '' || orderValue === undefined ? 0 : parseInt(orderValue, 10);
        if (Number.isNaN(parsedOrder)) {
          errors.push('Order must be a number');
        } else {
          normalized.order = parsedOrder;
        }

        if (data.isActive !== undefined) {
          normalized.isActive = String(data.isActive).toLowerCase() === 'true';
        }

        if (data.videoUrl) {
          const candidate = String(data.videoUrl).trim();
          if (candidate) {
            try {
              new URL(candidate);
              normalized.videoUrl = candidate;
            } catch (error) {
              errors.push('videoUrl must be a valid URL');
            }
          }
        }

        const { test, errors: testErrors } = this.buildTestPayload(data);
        if (testErrors.length > 0) {
          errors.push(...testErrors);
        } else if (test) {
          normalized.test = test;
        }

        if (errors.length > 0) {
          invalid.push({ row: data, errors });
        } else {
          valid.push(normalized);
        }
      }

      return { valid, invalid };
    } catch (error) {
      throw new ApiError(500, `Failed to validate lessons: ${error.message}`);
    }
  }

  buildTestPayload(data) {
    const errors = [];
    const hasValue = (value) => value !== undefined && value !== null && String(value).trim() !== '';
    const questionKeys = Object.keys(data).filter((key) => /^question_\d+$/.test(key));
    const optionKeys = Object.keys(data).filter((key) => /^options_\d+$/.test(key));
    const correctKeys = Object.keys(data).filter((key) => /^correct_\d+$/.test(key));
    const allKeys = [...new Set([...questionKeys, ...optionKeys, ...correctKeys])];
    const indices = [...new Set(allKeys.map((key) => parseInt(key.split('_')[1], 10)))]
      .filter((value) => !Number.isNaN(value))
      .filter((index) => {
        return hasValue(data[`question_${index}`]) || hasValue(data[`options_${index}`]) || hasValue(data[`correct_${index}`]);
      })
      .sort((a, b) => a - b);

    const hasNumberedQuestions = indices.length > 0;
    const hasTestData = hasNumberedQuestions || data.testTitle || data.testQuestions || data.testPassingScore;
    if (!hasTestData) {
      return { test: null, errors };
    }

    const title = data.testTitle ? String(data.testTitle).trim() : '';
    if (!title) {
      errors.push('Test title is required when test fields are provided');
    }

    let questions = null;
    if (hasNumberedQuestions) {
      const normalizedQuestions = [];
      indices.forEach((index) => {
        const questionText = data[`question_${index}`] ? String(data[`question_${index}`]).trim() : '';
        if (!questionText) {
          errors.push(`Question ${index} is required`);
          return;
        }

        const rawOptions = data[`options_${index}`] ? String(data[`options_${index}`]).trim() : '';
        if (!rawOptions) {
          errors.push(`Options ${index} are required`);
          return;
        }
        const options = rawOptions
          .split('|')
          .map((option) => option.trim())
          .filter((option) => option);
        if (options.length < 2) {
          errors.push(`Options ${index} must have at least 2 values`);
          return;
        }

        const rawCorrect = data[`correct_${index}`];
        const parsedCorrect = typeof rawCorrect === 'number' ? rawCorrect : parseInt(rawCorrect, 10);
        if (Number.isNaN(parsedCorrect)) {
          errors.push(`Correct ${index} must be a number`);
          return;
        }
        if (parsedCorrect < 1 || parsedCorrect > options.length) {
          errors.push(`Correct ${index} must be within options range`);
          return;
        }

        normalizedQuestions.push({
          question: questionText,
          options,
          correctAnswer: parsedCorrect - 1
        });
      });

      if (errors.length === 0) {
        questions = normalizedQuestions;
      }
    } else {
      const rawQuestions = data.testQuestions ? String(data.testQuestions).trim() : '';
      if (!rawQuestions) {
        errors.push('Test questions are required when test fields are provided');
      } else {
      try {
        const parsed = JSON.parse(rawQuestions);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          errors.push('Test questions must be a non-empty JSON array');
        } else {
          const normalizedQuestions = [];
          parsed.forEach((question, index) => {
            const questionText = question?.question ? String(question.question).trim() : '';
            const options = Array.isArray(question?.options) ? question.options.map(option => String(option)) : [];
            const correctAnswer = question?.correctAnswer;
            const parsedCorrectAnswer = typeof correctAnswer === 'number' ? correctAnswer : parseInt(correctAnswer, 10);
            if (!questionText) {
              errors.push(`Test question ${index + 1} is missing "question"`);
              return;
            }
            if (options.length < 2) {
              errors.push(`Test question ${index + 1} must have at least 2 options`);
              return;
            }
            if (Number.isNaN(parsedCorrectAnswer)) {
              errors.push(`Test question ${index + 1} has invalid "correctAnswer"`);
              return;
            }
            if (parsedCorrectAnswer < 1 || parsedCorrectAnswer > options.length) {
              errors.push(`Test question ${index + 1} has invalid "correctAnswer"`);
              return;
            }
            normalizedQuestions.push({
              question: questionText,
              options,
              correctAnswer: parsedCorrectAnswer - 1
            });
          });
          if (errors.length === 0) {
            questions = normalizedQuestions;
          }
        }
      } catch (error) {
        errors.push('Test questions must be valid JSON');
      }
      }
    }

    let passingScore = 70;
    if (data.testPassingScore !== undefined && data.testPassingScore !== '') {
      const parsedScore = parseInt(data.testPassingScore, 10);
      if (Number.isNaN(parsedScore)) {
        errors.push('Test passing score must be a number');
      } else {
        passingScore = parsedScore;
      }
    }

    if (errors.length > 0) {
      return { test: null, errors };
    }

    return {
      test: {
        title,
        questions,
        passingScore
      },
      errors
    };
  }

  async getAllLessonsForExport() {
    try {
      const lessons = await this.prisma.lesson.findMany({
        orderBy: { order: 'asc' },
        include: {
          tests: true
        }
      });

      return lessons;
    } catch (error) {
      throw new ApiError(500, 'Failed to fetch lessons for export');
    }
  }

  // --- Enrollment & Progress ---

  async enrollUser(userId, lessonId) {
    // Check if already enrolled
    const existing = await this.prisma.enrollment.findUnique({
      where: {
        userId_lessonId: { userId, lessonId },
      },
    });

    if (existing) {
      return existing;
    }

    return this.prisma.enrollment.create({
      data: {
        userId,
        lessonId,
        status: 'JOINED',
        progress: 0,
      },
    });
  }

  async updateProgress(userId, lessonId, progress) {
    const status = progress >= 100 ? 'COMPLETED' : 'IN_PROGRESS';
    const completedAt = progress >= 100 ? new Date() : null;

    return this.prisma.enrollment.update({
      where: {
        userId_lessonId: { userId, lessonId },
      },
      data: {
        progress,
        status,
        ...(completedAt && { completedAt }),
      },
    });
  }

  // --- Testing System ---

  async createTest(lessonId, data) {
    return this.prisma.test.create({
      data: {
        lessonId,
        title: data.title,
        questions: data.questions,
        passingScore: data.passingScore || 70,
      },
    });
  }

  async getTestById(testId) {
    const test = await this.prisma.test.findUnique({
      where: { id: testId }
    });

    if (!test) {
      throw ApiError.notFound('Test not found');
    }

    return test;
  }

  async updateTest(testId, data) {
    return this.prisma.test.update({
      where: { id: testId },
      data: {
        title: data.title,
        questions: data.questions,
        passingScore: data.passingScore || 70
      }
    });
  }

  async deleteTest(testId) {
    return this.prisma.test.delete({
      where: { id: testId },
    });
  }

  async submitTest(userId, testId, answers) {
    const test = await this.prisma.test.findUnique({
      where: { id: testId },
    });

    if (!test) {
      throw ApiError.notFound('Test not found');
    }

    // Calculate score
    const questions = test.questions;
    let correctCount = 0;
    
    questions.forEach((q, index) => {
      if (answers[index] === q.correctAnswer) {
        correctCount++;
      }
    });

    const score = Math.round((correctCount / questions.length) * 100);
    const status = score >= test.passingScore ? 'PASSED' : 'FAILED';
    
    // Simple grading logic
    let grade = 'F';
    if (score >= 90) grade = 'A';
    else if (score >= 80) grade = 'B';
    else if (score >= 70) grade = 'C';
    else if (score >= 60) grade = 'D';

    const result = await this.prisma.testResult.create({
      data: {
        testId,
        userId,
        score,
        grade,
        status,
      },
    });

    // If passed, mark the lesson enrollment as completed
    if (status === 'PASSED') {
      try {
        await this.prisma.enrollment.update({
          where: {
            userId_lessonId: {
              userId,
              lessonId: test.lessonId,
            },
          },
          data: {
            status: 'COMPLETED',
            progress: 100,
            completedAt: new Date(),
          },
        });
      } catch (error) {
        // User might not be enrolled, or enrollment record missing.
        // We can either ignore or upsert. Let's upsert to be safe.
        await this.prisma.enrollment.upsert({
          where: {
            userId_lessonId: {
              userId,
              lessonId: test.lessonId,
            },
          },
          update: {
            status: 'COMPLETED',
            progress: 100,
            completedAt: new Date(),
          },
          create: {
            userId,
            lessonId: test.lessonId,
            status: 'COMPLETED',
            progress: 100,
            completedAt: new Date(),
          },
        });
      }
    }

    return result;
  }

  // --- Admin Activity & Tasks ---

  async getLessonEnrollments(lessonId) {
    return this.prisma.enrollment.findMany({
      where: { lessonId },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true, profilePicture: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAdminActivity() {
    return this.prisma.enrollment.findMany({
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true, profilePicture: true },
        },
        lesson: {
          select: { id: true, title: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async assignTask(adminId, data) {
    const task = await this.prisma.userTask.create({
      data: {
        adminId,
        userId: data.userId,
        lessonId: data.lessonId,
        title: data.title,
        description: data.description,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        status: 'PENDING',
      },
    });

    if (task.userId) {
      await notificationService.createNotification(task.userId, {
        title: 'New Task Assigned',
        message: `A new task was assigned: ${task.title}`,
        notificationType: 'LMS_TASK_ASSIGNED',
        data: {
          taskId: task.id,
          adminId: task.adminId,
          lessonId: task.lessonId
        }
      });
    }

    return task;
  }

  async getUserTasks(userId) {
    return this.prisma.userTask.findMany({
      where: { userId },
      include: {
        lesson: {
          select: { id: true, title: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateTaskStatus(userId, taskId, status) {
    // Ensure task belongs to user
    const task = await this.prisma.userTask.findUnique({
      where: { id: taskId },
    });

    if (!task || task.userId !== userId) {
      throw ApiError.forbidden('Task not found or access denied');
    }

    const updatedTask = await this.prisma.userTask.update({
      where: { id: taskId },
      data: { status },
    });

    if (status === 'COMPLETED' && task.status !== 'COMPLETED' && task.adminId) {
      const child = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { firstName: true, lastName: true }
      });

      const childName = [child?.firstName, child?.lastName].filter(Boolean).join(' ') || 'Your child';

      await notificationService.createNotification(task.adminId, {
        title: 'Task Completed',
        message: `${childName} completed: ${task.title}`,
        notificationType: 'TASK_COMPLETED',
        data: {
          taskId: task.id,
          childId: userId,
          amolId: task.amolId
        }
      });
    }

    return updatedTask;
  }
}

module.exports = new LMSService();
