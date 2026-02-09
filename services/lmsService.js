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
