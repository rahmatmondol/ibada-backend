const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');
const { redisUtils, cacheKeys } = require('../config/redis');

const prisma = getPrismaClient();

/**
 * Community Service
 * Handles all community-related business logic
 */
class CommunityService {
  /**
   * Get community posts with pagination and filtering
   */
  async getPosts({ page, limit, type, filterUserId, currentUserId }) {
    try {
      const where = {
        isPublic: true
      };
      
      if (type) {
        where.postType = type;
      }
      
      if (filterUserId) {
        where.userId = filterUserId;
      }
      
      const [posts, totalCount] = await Promise.all([
        prisma.communityPost.findMany({
          where,
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                accountType: true
              }
            },
            likes: currentUserId ? {
              where: { userId: currentUserId },
              select: { id: true }
            } : false,
            _count: {
              select: {
                likes: true,
                comments: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.communityPost.count({ where })
      ]);
      
      // Format posts with user interaction data
      const formattedPosts = posts.map(post => ({
        ...post,
        isLiked: currentUserId ? post.likes.length > 0 : false,
        likesCount: post._count.likes,
        commentsCount: post._count.comments,
        mediaUrls: post.mediaUrls ? JSON.parse(post.mediaUrls) : null,
        tags: post.tags ? JSON.parse(post.tags) : null,
        likes: undefined,
        _count: undefined
      }));
      
      return {
        posts: formattedPosts,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      };
    } catch (error) {
      console.error('[ERROR] Get community posts failed:', error);
      throw error;
    }
  }

  /**
   * Create a new community post
   */
  async createPost(userId, { title, content, postType, mediaUrls, tags, isPublic }) {
    try {
      const post = await prisma.communityPost.create({
        data: {
          userId,
          title,
          content,
          postType,
          mediaUrls: mediaUrls ? JSON.stringify(mediaUrls) : null,
          tags: tags ? JSON.stringify(tags) : null,
          isPublic
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              accountType: true
            }
          }
        }
      });
      
      console.log('[COMMUNITY] Post created', userId, { postId: post.id, type: postType });
      
      return {
        ...post,
        mediaUrls: post.mediaUrls ? JSON.parse(post.mediaUrls) : null,
        tags: post.tags ? JSON.parse(post.tags) : null,
        isLiked: false,
        likesCount: 0,
        commentsCount: 0
      };
    } catch (error) {
      console.error('[ERROR] Create community post failed:', error);
      throw error;
    }
  }

  /**
   * Get a specific post by ID
   */
  async getPostById(postId, userId) {
    try {
      const post = await prisma.communityPost.findUnique({
        where: { id: postId },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              accountType: true
            }
          },
          likes: userId ? {
            where: { userId },
            select: { id: true }
          } : false,
          _count: {
            select: {
              likes: true,
              comments: true
            }
          }
        }
      });
      
      if (!post) {
        throw new ApiError(404, 'Post not found', ErrorCodes.POST_NOT_FOUND);
      }
      
      if (!post.isPublic && post.userId !== userId) {
        throw new ApiError(403, 'Access denied to private post');
      }
      
      return {
        ...post,
        isLiked: userId ? post.likes.length > 0 : false,
        likesCount: post._count.likes,
        commentsCount: post._count.comments,
        mediaUrls: post.mediaUrls ? JSON.parse(post.mediaUrls) : null,
        tags: post.tags ? JSON.parse(post.tags) : null,
        likes: undefined,
        _count: undefined
      };
    } catch (error) {
      console.error('[ERROR] Get post by ID failed:', error);
      throw error;
    }
  }

  /**
   * Update a post
   */
  async updatePost(userId, postId, updateData) {
    try {
      const post = await prisma.communityPost.findFirst({
        where: {
          id: postId,
          userId
        }
      });
      
      if (!post) {
        throw new ApiError(404, 'Post not found or access denied', ErrorCodes.POST_NOT_FOUND);
      }
      
      // Prepare update data
      const data = { ...updateData };
      if (data.mediaUrls) {
        data.mediaUrls = JSON.stringify(data.mediaUrls);
      }
      if (data.tags) {
        data.tags = JSON.stringify(data.tags);
      }
      
      const updatedPost = await prisma.communityPost.update({
        where: { id: postId },
        data,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              accountType: true
            }
          },
          _count: {
            select: {
              likes: true,
              comments: true
            }
          }
        }
      });
      
      console.log('[COMMUNITY] Post updated', userId, { postId });
      
      return {
        ...updatedPost,
        mediaUrls: updatedPost.mediaUrls ? JSON.parse(updatedPost.mediaUrls) : null,
        tags: updatedPost.tags ? JSON.parse(updatedPost.tags) : null,
        likesCount: updatedPost._count.likes,
        commentsCount: updatedPost._count.comments,
        _count: undefined
      };
    } catch (error) {
      console.error('[ERROR] Update post failed:', error);
      throw error;
    }
  }

  /**
   * Delete a post
   */
  async deletePost(userId, postId) {
    try {
      const post = await prisma.communityPost.findFirst({
        where: {
          id: postId,
          userId
        }
      });
      
      if (!post) {
        throw new ApiError(404, 'Post not found or access denied', ErrorCodes.POST_NOT_FOUND);
      }
      
      await prisma.communityPost.delete({
        where: { id: postId }
      });
      
      console.log('[COMMUNITY] Post deleted', userId, { postId });
    } catch (error) {
      console.error('[ERROR] Delete post failed:', error);
      throw error;
    }
  }

  /**
   * Toggle post like
   */
  async togglePostLike(userId, postId) {
    try {
      const post = await prisma.communityPost.findUnique({
        where: { id: postId }
      });
      
      if (!post) {
        throw new ApiError(404, 'Post not found', ErrorCodes.POST_NOT_FOUND);
      }
      
      const existingLike = await prisma.postLike.findUnique({
        where: {
          postId_userId: {
            postId,
            userId
          }
        }
      });
      
      let liked;
      
      if (existingLike) {
        // Unlike
        await prisma.postLike.delete({
          where: { id: existingLike.id }
        });
        
        await prisma.communityPost.update({
          where: { id: postId },
          data: {
            likesCount: {
              decrement: 1
            }
          }
        });
        
        liked = false;
      } else {
        // Like
        await prisma.postLike.create({
          data: {
            postId,
            userId
          }
        });
        
        await prisma.communityPost.update({
          where: { id: postId },
          data: {
            likesCount: {
              increment: 1
            }
          }
        });
        
        liked = true;
      }
      
      // Get updated likes count
      const updatedPost = await prisma.communityPost.findUnique({
        where: { id: postId },
        select: { likesCount: true }
      });
      
      console.log('[COMMUNITY] Post like toggled', userId, { postId, liked });
      
      return {
        liked,
        likesCount: updatedPost.likesCount
      };
    } catch (error) {
      console.error('[ERROR] Toggle post like failed:', error);
      throw error;
    }
  }

  /**
   * Get post comments
   */
  async getPostComments(postId, { page, limit, userId }) {
    try {
      const post = await prisma.communityPost.findUnique({
        where: { id: postId }
      });
      
      if (!post) {
        throw new ApiError(404, 'Post not found', ErrorCodes.POST_NOT_FOUND);
      }
      
      const [comments, totalCount] = await Promise.all([
        prisma.postComment.findMany({
          where: {
            postId,
            parentCommentId: null // Only top-level comments
          },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                accountType: true
              }
            },
            replies: {
              include: {
                user: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    accountType: true
                  }
                },
                likes: userId ? {
                  where: { userId },
                  select: { id: true }
                } : false,
                _count: {
                  select: {
                    likes: true
                  }
                }
              },
              orderBy: {
                createdAt: 'asc'
              }
            },
            likes: userId ? {
              where: { userId },
              select: { id: true }
            } : false,
            _count: {
              select: {
                likes: true,
                replies: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.postComment.count({
          where: {
            postId,
            parentCommentId: null
          }
        })
      ]);
      
      // Format comments with user interaction data
      const formattedComments = comments.map(comment => ({
        ...comment,
        isLiked: userId ? comment.likes.length > 0 : false,
        likesCount: comment._count.likes,
        repliesCount: comment._count.replies,
        replies: comment.replies.map(reply => ({
          ...reply,
          isLiked: userId ? reply.likes.length > 0 : false,
          likesCount: reply._count.likes,
          likes: undefined,
          _count: undefined
        })),
        likes: undefined,
        _count: undefined
      }));
      
      return {
        comments: formattedComments,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      };
    } catch (error) {
      console.error('[ERROR] Get post comments failed:', error);
      throw error;
    }
  }

  /**
   * Add comment to post
   */
  async addComment(userId, postId, { content, parentCommentId }) {
    try {
      const post = await prisma.communityPost.findUnique({
        where: { id: postId }
      });
      
      if (!post) {
        throw new ApiError(404, 'Post not found', ErrorCodes.POST_NOT_FOUND);
      }
      
      // If replying to a comment, verify it exists
      if (parentCommentId) {
        const parentComment = await prisma.postComment.findUnique({
          where: { id: parentCommentId }
        });
        
        if (!parentComment || parentComment.postId !== postId) {
          throw new ApiError(404, 'Parent comment not found', ErrorCodes.COMMENT_NOT_FOUND);
        }
      }
      
      const comment = await prisma.postComment.create({
        data: {
          postId,
          userId,
          content,
          parentCommentId
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              accountType: true
            }
          }
        }
      });
      
      // Update post comments count
      await prisma.communityPost.update({
        where: { id: postId },
        data: {
          commentsCount: {
            increment: 1
          }
        }
      });
      
      console.log('[COMMUNITY] Comment added', userId, { postId, commentId: comment.id });
      
      return {
        ...comment,
        isLiked: false,
        likesCount: 0,
        repliesCount: 0
      };
    } catch (error) {
      console.error('[ERROR] Add comment failed:', error);
      throw error;
    }
  }

  /**
   * Update comment
   */
  async updateComment(userId, commentId, { content }) {
    try {
      const comment = await prisma.postComment.findFirst({
        where: {
          id: commentId,
          userId
        }
      });
      
      if (!comment) {
        throw new ApiError(404, 'Comment not found or access denied', ErrorCodes.COMMENT_NOT_FOUND);
      }
      
      const updatedComment = await prisma.postComment.update({
        where: { id: commentId },
        data: { content },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              accountType: true
            }
          },
          _count: {
            select: {
              likes: true,
              replies: true
            }
          }
        }
      });
      
      console.log('[COMMUNITY] Comment updated', userId, { commentId });
      
      return {
        ...updatedComment,
        likesCount: updatedComment._count.likes,
        repliesCount: updatedComment._count.replies,
        _count: undefined
      };
    } catch (error) {
      console.error('[ERROR] Update comment failed:', error);
      throw error;
    }
  }

  /**
   * Delete comment
   */
  async deleteComment(userId, commentId) {
    try {
      const comment = await prisma.postComment.findFirst({
        where: {
          id: commentId,
          userId
        }
      });
      
      if (!comment) {
        throw new ApiError(404, 'Comment not found or access denied', ErrorCodes.COMMENT_NOT_FOUND);
      }
      
      await prisma.postComment.delete({
        where: { id: commentId }
      });
      
      // Update post comments count
      await prisma.communityPost.update({
        where: { id: comment.postId },
        data: {
          commentsCount: {
            decrement: 1
          }
        }
      });
      
      console.log('[COMMUNITY] Comment deleted', userId, { commentId });
    } catch (error) {
      console.error('[ERROR] Delete comment failed:', error);
      throw error;
    }
  }

  /**
   * Toggle comment like
   */
  async toggleCommentLike(userId, commentId) {
    try {
      const comment = await prisma.postComment.findUnique({
        where: { id: commentId }
      });
      
      if (!comment) {
        throw new ApiError(404, 'Comment not found', ErrorCodes.COMMENT_NOT_FOUND);
      }
      
      const existingLike = await prisma.commentLike.findUnique({
        where: {
          commentId_userId: {
            commentId,
            userId
          }
        }
      });
      
      let liked;
      
      if (existingLike) {
        // Unlike
        await prisma.commentLike.delete({
          where: { id: existingLike.id }
        });
        
        await prisma.postComment.update({
          where: { id: commentId },
          data: {
            likesCount: {
              decrement: 1
            }
          }
        });
        
        liked = false;
      } else {
        // Like
        await prisma.commentLike.create({
          data: {
            commentId,
            userId
          }
        });
        
        await prisma.postComment.update({
          where: { id: commentId },
          data: {
            likesCount: {
              increment: 1
            }
          }
        });
        
        liked = true;
      }
      
      // Get updated likes count
      const updatedComment = await prisma.postComment.findUnique({
        where: { id: commentId },
        select: { likesCount: true }
      });
      
      console.log('[COMMUNITY] Comment like toggled', userId, { commentId, liked });
      
      return {
        liked,
        likesCount: updatedComment.likesCount
      };
    } catch (error) {
      console.error('[ERROR] Toggle comment like failed:', error);
      throw error;
    }
  }

  /**
   * Get user's posts
   */
  async getUserPosts(userId, { page, limit, currentUserId }) {
    try {
      const where = {
        userId
      };
      
      // If not viewing own posts, only show public posts
      if (currentUserId !== userId) {
        where.isPublic = true;
      }
      
      const [posts, totalCount] = await Promise.all([
        prisma.communityPost.findMany({
          where,
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                accountType: true
              }
            },
            likes: currentUserId ? {
              where: { userId: currentUserId },
              select: { id: true }
            } : false,
            _count: {
              select: {
                likes: true,
                comments: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.communityPost.count({ where })
      ]);
      
      const formattedPosts = posts.map(post => ({
        ...post,
        isLiked: currentUserId ? post.likes.length > 0 : false,
        likesCount: post._count.likes,
        commentsCount: post._count.comments,
        mediaUrls: post.mediaUrls ? JSON.parse(post.mediaUrls) : null,
        tags: post.tags ? JSON.parse(post.tags) : null,
        likes: undefined,
        _count: undefined
      }));
      
      return {
        posts: formattedPosts,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      };
    } catch (error) {
      console.error('[ERROR] Get user posts failed:', error);
      throw error;
    }
  }

  /**
   * Search posts
   */
  async searchPosts({ query, type, page, limit, userId }) {
    try {
      const where = {
        isPublic: true,
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { content: { contains: query, mode: 'insensitive' } }
        ]
      };
      
      if (type) {
        where.postType = type;
      }
      
      const [posts, totalCount] = await Promise.all([
        prisma.communityPost.findMany({
          where,
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                accountType: true
              }
            },
            likes: userId ? {
              where: { userId },
              select: { id: true }
            } : false,
            _count: {
              select: {
                likes: true,
                comments: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.communityPost.count({ where })
      ]);
      
      const formattedPosts = posts.map(post => ({
        ...post,
        isLiked: userId ? post.likes.length > 0 : false,
        likesCount: post._count.likes,
        commentsCount: post._count.comments,
        mediaUrls: post.mediaUrls ? JSON.parse(post.mediaUrls) : null,
        tags: post.tags ? JSON.parse(post.tags) : null,
        likes: undefined,
        _count: undefined
      }));
      
      return {
        posts: formattedPosts,
        query,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      };
    } catch (error) {
      console.error('[ERROR] Search posts failed:', error);
      throw error;
    }
  }

  /**
   * Get trending posts
   */
  async getTrendingPosts({ limit, period, userId }) {
    try {
      const now = new Date();
      let startDate;
      
      switch (period) {
        case 'day':
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        default:
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      }
      
      const posts = await prisma.communityPost.findMany({
        where: {
          isPublic: true,
          createdAt: {
            gte: startDate
          }
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              accountType: true
            }
          },
          likes: userId ? {
            where: { userId },
            select: { id: true }
          } : false,
          _count: {
            select: {
              likes: true,
              comments: true
            }
          }
        },
        orderBy: [
          { likesCount: 'desc' },
          { commentsCount: 'desc' },
          { createdAt: 'desc' }
        ],
        take: limit
      });
      
      const formattedPosts = posts.map(post => ({
        ...post,
        isLiked: userId ? post.likes.length > 0 : false,
        likesCount: post._count.likes,
        commentsCount: post._count.comments,
        mediaUrls: post.mediaUrls ? JSON.parse(post.mediaUrls) : null,
        tags: post.tags ? JSON.parse(post.tags) : null,
        likes: undefined,
        _count: undefined
      }));
      
      return formattedPosts;
    } catch (error) {
      console.error('[ERROR] Get trending posts failed:', error);
      throw error;
    }
  }
}

module.exports = new CommunityService();