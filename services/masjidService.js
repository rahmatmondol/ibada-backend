const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');

const prisma = getPrismaClient();

/**
 * Masjid Service
 * Handles all masjid community-related business logic
 */
class MasjidService {
  /**
   * Get masjid posts with pagination and filtering
   */
  async getPosts({ page, limit, type, filterUserId, currentUserId, masjidId }) {
    try {
      const where = {
        masjidId: masjidId, // Filter by specific masjid
        status: 'PUBLISHED', // Only show published posts
        isPublic: true // Default to public, can be overridden by logic below if needed
      };
      
      // If user is a member/admin, they might see more? For now keep it simple.
      // If no masjidId provided, maybe return user's feed from all joined masjids? 
      // For MVP of "Replace Community", let's assume we are fetching for a specific masjid or "all" if not specified (global feed style).
      
      if (!masjidId) {
          // If no masjid specified, maybe return posts from masjids the user has joined?
          // Or just return all public posts for now.
          delete where.masjidId;
      }

      if (type) {
        where.postType = type;
      }
      
      if (filterUserId) {
        where.userId = filterUserId;
      }
      
      const [posts, totalCount] = await Promise.all([
        prisma.masjidPost.findMany({
          where,
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                accountType: true,
                profilePicture: true
              }
            },
            masjid: {
                select: {
                    id: true,
                    name: true,
                    imageUrl: true
                }
            },
            likes: currentUserId ? {
              where: { userId: currentUserId },
              select: { id: true }
            } : undefined,
            _count: {
              select: {
                likes: true,
                comments: true
              }
            },
            // Include related entities
            event: true,
            campaign: true
          },
          orderBy: {
            createdAt: 'desc'
          },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.masjidPost.count({ where })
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
      console.error('[ERROR] Get masjid posts failed:', error);
      throw error;
    }
  }

  /**
   * Create a new masjid post
   */
  async createPost(userId, { masjidId, title, content, postType, mediaUrls, tags, isPublic, eventData, campaignData }) {
    try {
      // Verify masjid exists
      if (masjidId) {
        const masjid = await prisma.masjid.findUnique({ where: { id: masjidId } });
        if (!masjid) throw new ApiError(404, 'Masjid not found');
      } else {
         // Fallback or Error? 
         // For now, if no masjidId, we might assign to a default or throw error.
         // Let's assume masjidId is required for a "Masjid Post".
         throw new ApiError(400, 'Masjid ID is required');
      }

      // Prepare nested writes for Event or Campaign
      let eventCreate = undefined;
      let campaignCreate = undefined;

      if (postType === 'EVENT' && eventData) {
          eventCreate = {
              create: {
                  masjidId,
                  title: eventData.title || title,
                  startTime: new Date(eventData.startTime),
                  endTime: new Date(eventData.endTime),
                  location: eventData.location,
                  description: eventData.description,
                  isOnline: eventData.isOnline,
                  meetingLink: eventData.meetingLink
              }
          };
      }

      if (postType === 'CAMPAIGN' && campaignData) {
          campaignCreate = {
              create: {
                  masjidId,
                  title: campaignData.title || title,
                  targetAmount: parseFloat(campaignData.targetAmount),
                  startDate: new Date(campaignData.startDate || new Date()),
                  endDate: campaignData.endDate ? new Date(campaignData.endDate) : null,
                  description: campaignData.description
              }
          };
      }

      const post = await prisma.masjidPost.create({
        data: {
          userId,
          masjidId,
          title,
          content,
          postType,
          mediaUrls: mediaUrls ? JSON.stringify(mediaUrls) : null,
          tags: tags ? JSON.stringify(tags) : null,
          isPublic: isPublic !== undefined ? isPublic : true,
          event: eventCreate,
          campaign: campaignCreate
        },
        include: {
            user: {
                select: { id: true, firstName: true, lastName: true, profilePicture: true }
            },
            event: true,
            campaign: true
        }
      });
      
      return post;
    } catch (error) {
      console.error('[ERROR] Create masjid post failed:', error);
      throw error;
    }
  }

  /**
   * Get details of a single post
   */
  async getPostById(postId, currentUserId) {
      const post = await prisma.masjidPost.findUnique({
          where: { id: postId },
          include: {
              user: {
                  select: { id: true, firstName: true, lastName: true, profilePicture: true }
              },
              masjid: {
                  select: { id: true, name: true, imageUrl: true }
              },
              event: {
                  include: {
                      attendees: currentUserId ? {
                          where: { userId: currentUserId }
                      } : false
                  }
              },
              campaign: {
                  include: {
                      _count: { select: { donations: true } }
                  }
              },
              _count: {
                  select: { likes: true, comments: true }
              },
              likes: currentUserId ? {
                  where: { userId: currentUserId },
                  select: { id: true }
              } : undefined
          }
      });

      if (!post) return null;

      return {
          ...post,
          isLiked: currentUserId ? post.likes.length > 0 : false,
          likesCount: post._count.likes,
          commentsCount: post._count.comments,
          mediaUrls: post.mediaUrls ? JSON.parse(post.mediaUrls) : null,
          tags: post.tags ? JSON.parse(post.tags) : null,
          likes: undefined,
          _count: undefined,
          // Event specific
          userEventStatus: post.event?.attendees?.[0]?.status || null
      };
  }

  /**
   * Create a Masjid
   */
  async createMasjid(data) {
      return prisma.masjid.create({
          data
      });
  }

  /**
   * Join a Masjid
   */
  async joinMasjid(userId, masjidId) {
      return prisma.masjidMember.create({
          data: {
              userId,
              masjidId,
              role: 'MEMBER'
          }
      });
  }
  
  /**
   * Leave a Masjid
   */
  async leaveMasjid(userId, masjidId) {
      return prisma.masjidMember.delete({
          where: {
              masjidId_userId: {
                  masjidId,
                  userId
              }
          }
      });
  }

  /**
   * Get User's Masjids
   */
  async getUserMasjids(userId) {
      return prisma.masjidMember.findMany({
          where: { userId },
          include: {
              masjid: true
          }
      });
  }

  /**
   * RSVP to an Event
   */
  async rsvpEvent(userId, eventId, status) {
      // status: 'GOING', 'MAYBE', 'NOT_GOING'
      return prisma.eventAttendee.upsert({
          where: {
              eventId_userId: {
                  eventId,
                  userId
              }
          },
          update: { status },
          create: {
              eventId,
              userId,
              status
          }
      });
  }

  /**
   * Create a Donation
   */
  async donateToCampaign(userId, campaignId, { amount, currency = 'USD', transactionId, status = 'COMPLETED' }) {
      const donation = await prisma.campaignDonation.create({
          data: {
              campaignId,
              userId, // Can be null for anonymous, but we usually pass it if logged in
              amount,
              currency,
              transactionId,
              status
          }
      });

      // Update campaign current amount
      if (status === 'COMPLETED') {
          await prisma.masjidCampaign.update({
              where: { id: campaignId },
              data: {
                  currentAmount: { increment: amount }
              }
          });
      }

      return donation;
  }

  /**
   * Add a Comment
   */
  async addComment(userId, postId, content) {
      return prisma.postComment.create({
          data: {
              userId,
              postId,
              content
          },
          include: {
              user: {
                  select: { id: true, firstName: true, lastName: true, profilePicture: true }
              }
          }
      });
  }

  /**
   * Get Comments for a Post
   */
  async getComments(postId, { page = 1, limit = 20 }) {
      const [comments, total] = await Promise.all([
          prisma.postComment.findMany({
              where: { postId },
              include: {
                  user: {
                      select: { id: true, firstName: true, lastName: true, profilePicture: true }
                  },
                  _count: { select: { likes: true } }
              },
              orderBy: { createdAt: 'desc' },
              skip: (page - 1) * limit,
              take: limit
          }),
          prisma.postComment.count({ where: { postId } })
      ]);

      return {
          comments,
          pagination: { page, limit, total, pages: Math.ceil(total / limit) }
      };
  }

  /**
   * Toggle Like on a Post
   */
  async toggleLike(userId, postId) {
      const existingLike = await prisma.postLike.findUnique({
          where: {
              postId_userId: {
                  postId,
                  userId
              }
          }
      });

      if (existingLike) {
          await prisma.postLike.delete({
              where: { id: existingLike.id }
          });
          return { isLiked: false };
      } else {
          await prisma.postLike.create({
              data: {
                  postId,
                  userId
              }
          });
          return { isLiked: true };
      }
  }
}

module.exports = new MasjidService();
