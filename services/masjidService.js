const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');

const prisma = getPrismaClient();

/**
 * Masjid Service
 * Handles all masjid community-related business logic
 */
class MasjidService {
  /**
   * Toggle Pin Status
   */
  async togglePin(userId, postId) {
    try {
      const post = await prisma.masjidPost.findUnique({
        where: { id: postId },
        include: { masjid: true }
      });

      if (!post) {
        throw new ApiError(404, 'Post not found');
      }

      // Check permission: Must be Admin/Moderator of the masjid
      const membership = await prisma.masjidMember.findUnique({
        where: { masjidId_userId: { masjidId: post.masjidId, userId } }
      });

      if (!membership || !['ADMIN'].includes(membership.role)) {
        throw new ApiError(403, 'Unauthorized. Only Admins and Moderators can pin/unpin posts.');
      }

      const updatedPost = await prisma.masjidPost.update({
        where: { id: postId },
        data: { isPinned: !post.isPinned }
      });

      return updatedPost;
    } catch (error) {
      console.error('[ERROR] Toggle pin failed:', error);
      throw error;
    }
  }

  /**
   * Get masjid posts with pagination and filtering
   */
  async getPosts({ page, limit, type, filterUserId, currentUserId, masjidId }) {
    try {
      const where = {
        status: 'PUBLISHED'
      };

      // Filter by Post Type
      if (type) {
        where.postType = type;
      }
      
      // Filter by Specific User
      if (filterUserId) {
        where.userId = filterUserId;
      }

      // Handle Masjid Context & Visibility
      if (masjidId) {
        where.masjidId = masjidId;

        // Check membership to determine visibility
        let isMember = false;
        if (currentUserId) {
          const membership = await prisma.masjidMember.findUnique({
            where: { masjidId_userId: { masjidId, userId: currentUserId } }
          });
          if (membership) isMember = true;
        }

        // If not a member, restrict to public posts only
        if (!isMember) {
          where.isPublic = true;
        }
      } else {
        // Global Feed / Discovery Mode
        if (currentUserId) {
          // If user is logged in, show:
          // 1. Posts from masjids they have joined (Public & Private)
          // 2. Public posts from other masjids (Discovery)
          
          const myMemberships = await prisma.masjidMember.findMany({
            where: { userId: currentUserId },
            select: { masjidId: true }
          });
          const myMasjidIds = myMemberships.map(m => m.masjidId);

          if (myMasjidIds.length > 0) {
            where.OR = [
              { isPublic: true },
              { masjidId: { in: myMasjidIds } }
            ];
          } else {
            where.isPublic = true;
          }
        } else {
          // Guest: Public posts only
          where.isPublic = true;
        }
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
            event: {
                include: {
                    _count: {
                        select: { attendees: true }
                    },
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
            iftarSchedule: {
                select: {
                    id: true,
                    startDate: true,
                    endDate: true,
                    description: true
                }
            }
          },
          orderBy: [
            { isPinned: 'desc' },
            { createdAt: 'desc' }
          ],
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.masjidPost.count({ where })
      ]);
      
      // Format posts with user interaction data
      const formattedPosts = posts.map(post => {
        const formattedPost = {
            ...post,
            isLiked: currentUserId ? post.likes.length > 0 : false,
            likesCount: post._count.likes,
            commentsCount: post._count.comments,
            mediaUrls: post.mediaUrls ? JSON.parse(post.mediaUrls) : null,
            tags: post.tags ? JSON.parse(post.tags) : null,
            likes: undefined,
            _count: undefined,
        };

        if (formattedPost.event) {
            formattedPost.userEventStatus = formattedPost.event.attendees?.[0]?.status || null;
            formattedPost.eventAttendeesCount = formattedPost.event._count?.attendees || 0;
            // Remove internal fields
            if (formattedPost.event.attendees) delete formattedPost.event.attendees;
            if (formattedPost.event._count) delete formattedPost.event._count;
        }

        if (formattedPost.campaign) {
            formattedPost.campaignDonorsCount = formattedPost.campaign._count?.donations || 0;
            if (formattedPost.campaign._count) delete formattedPost.campaign._count;
        }

        return formattedPost;
      });
      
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
  async createPost(userId, { masjidId, title, content, postType, mediaUrls, tags, isPublic, isPinned, eventData, campaignData, iftarData }) {
    try {
      // Verify masjid exists
      if (masjidId) {
        const masjid = await prisma.masjid.findUnique({ where: { id: masjidId } });
        if (!masjid) throw new ApiError(404, 'Masjid not found');
      } else {
         throw new ApiError(400, 'Masjid ID is required');
      }

      // Check User Role
      const membership = await prisma.masjidMember.findUnique({
          where: { masjidId_userId: { masjidId, userId } }
      });

      if (!membership) {
          throw new ApiError(403, 'You are not a member of this masjid');
      }

      const role = membership.role; // MEMBER, ADMIN, MODERATOR
      const isAdmin = ['ADMIN', 'MODERATOR'].includes(role);

      // Permission Checks
      if (postType === 'EVENT' && role === 'MEMBER') {
          throw new ApiError(403, 'Members cannot create events');
      }

      // If pinning, ensure user is admin/moderator
      if (isPinned && !isAdmin) {
         isPinned = false; 
      }

      // Determine Status
      let status = 'PUBLISHED';
      if (role === 'MEMBER') {
          status = 'PENDING';
      }

      // Prepare nested writes for Event or Campaign
      let eventCreate = undefined;
      let campaignCreate = undefined;
      let iftarCreate = undefined;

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

      if (postType === 'IFTAR' && iftarData) {
          iftarCreate = {
              create: {
                  masjidId,
                  startDate: new Date(iftarData.startDate || new Date()),
                  endDate: iftarData.endDate ? new Date(iftarData.endDate) : null,
                  description: iftarData.description
              }
          };
      }

      const post = await prisma.masjidPost.create({
           data: {
               masjidId,
               userId,
               title,
               content,
               postType,
               mediaUrls: mediaUrls ? JSON.stringify(mediaUrls) : null,
               tags: tags ? JSON.stringify(tags) : null,
               isPublic: isPublic !== undefined ? isPublic : true,
               isPinned: isPinned || false,
               status,
               event: eventCreate,
               campaign: campaignCreate,
               iftarSchedule: iftarCreate
           },
           include: {
               user: {
                   select: {
                       id: true,
                       firstName: true,
                       lastName: true,
                       profilePicture: true
                   }
               },
                event: true,
                campaign: true,
                iftarSchedule: true
           }
       });

       // NOTIFICATION LOGIC
       try {
           const notificationService = require('./notificationService');
           
           if (status === 'PENDING') {
               // 1. Notify Admins/Moderators about new pending post
               const admins = await prisma.masjidMember.findMany({
                   where: {
                       masjidId,
                       role: { in: ['ADMIN', 'MODERATOR'] }
                   },
                   select: { userId: true }
               });

               for (const admin of admins) {
                   // Don't notify the user if they are also an admin (unlikely for PENDING but good practice)
                   if (admin.userId !== userId) {
                       await notificationService.createNotification(admin.userId, {
                           title: 'New Pending Post',
                           message: 'A member has created a new post requiring approval.',
                           notificationType: 'POST_APPROVAL_NEEDED',
                           data: { postId: post.id, masjidId }
                       });
                   }
               }
           } else {
               // 2. If published immediately (by admin), notify members?
               // Usually too noisy to notify ALL members for every post, but maybe for Events/Announcements?
               // Let's keep it simple for now as per requirement: "when member try to post then should be notified the admin"
           }
       } catch (notifError) {
           console.error('[WARN] Failed to send post creation notifications:', notifError);
           // Don't fail the request
       }

       return post;
     } catch (error) {
       console.error('Create masjid post service error:', error);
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
                      _count: {
                          select: { attendees: true }
                      },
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
              iftarSchedule: {
                  include: {
                      bookings: {
                          select: {
                              dayNumber: true,
                              type: true,
                              user: {
                                  select: { id: true, firstName: true, lastName: true, profilePicture: true }
                              }
                          }
                      }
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

      const formattedPost = {
          ...post,
          isLiked: currentUserId ? post.likes.length > 0 : false,
          likesCount: post._count.likes,
          commentsCount: post._count.comments,
          mediaUrls: post.mediaUrls ? JSON.parse(post.mediaUrls) : null,
          tags: post.tags ? JSON.parse(post.tags) : null,
          likes: undefined,
          _count: undefined,
          // Event specific
          userEventStatus: post.event?.attendees?.[0]?.status || null,
          eventAttendeesCount: post.event?._count?.attendees || 0,
          campaignDonorsCount: post.campaign?._count?.donations || 0
      };

      // Clean up internal relation fields from nested objects
      if (formattedPost.event) {
          if (formattedPost.event.attendees) delete formattedPost.event.attendees;
          if (formattedPost.event._count) delete formattedPost.event._count;
      }
      if (formattedPost.campaign) {
          if (formattedPost.campaign._count) delete formattedPost.campaign._count;
      }
      if (formattedPost.iftarSchedule) {
          // Process bookings for simpler frontend consumption if needed, 
          // or just leave as is. Currently sending minimal user info.
      }

      return formattedPost;
  }

  /**
   * Book Iftar Day
   */
  async bookIftarDay(userId, postId, { dayNumber, type, notes }) {
      const post = await prisma.masjidPost.findUnique({
          where: { id: postId },
          include: { iftarSchedule: true }
      });

      if (!post || !post.iftarSchedule) {
          throw new ApiError(404, 'Iftar schedule not found');
      }

      if (dayNumber < 1 || dayNumber > 30) {
          throw new ApiError(400, 'Invalid day number (1-30)');
      }

      // Check existing bookings for this day
      const existingBookings = await prisma.iftarBooking.findMany({
          where: {
              ramadanIftarId: post.iftarSchedule.id,
              dayNumber
          }
      });

      // Logic:
      // If requesting FULL: Day must be empty.
      // If requesting PARTIAL: Day must NOT have a FULL booking.
      
      const hasFullBooking = existingBookings.some(b => b.type === 'FULL');
      
      if (hasFullBooking) {
          throw new ApiError(400, 'This day is already fully booked.');
      }

      if (type === 'FULL' && existingBookings.length > 0) {
           throw new ApiError(400, 'Cannot book full day as there are already partial bookings. Join as partial or choose another day.');
      }

      // Check if user already booked this day? Maybe allow multiple partials? 
      // "2 members can book same day" - implies multiple partials allowed.
      // "if the member is select partial so other member can join"
      
      const userBooking = existingBookings.find(b => b.userId === userId);
      if (userBooking) {
           throw new ApiError(400, 'You have already booked this day.');
      }

      // Calculate actual date based on startDate + dayNumber - 1
      const startDate = new Date(post.iftarSchedule.startDate);
      const bookingDate = new Date(startDate);
      bookingDate.setDate(startDate.getDate() + (dayNumber - 1));

      const booking = await prisma.iftarBooking.create({
          data: {
              ramadanIftarId: post.iftarSchedule.id,
              userId,
              dayNumber,
              date: bookingDate,
              type, // FULL or PARTIAL
              notes
          }
      });

      return booking;
  }

  /**
   * Get Iftar Bookings (Admin/Moderator View)
   */
  async getIftarBookings(postId, userId) {
       const post = await prisma.masjidPost.findUnique({
          where: { id: postId },
          include: { iftarSchedule: true }
      });

      if (!post || !post.iftarSchedule) {
          throw new ApiError(404, 'Iftar schedule not found');
      }

      // Check permission
      const membership = await prisma.masjidMember.findUnique({
          where: { masjidId_userId: { masjidId: post.masjidId, userId } }
      });

      if (!membership || !['ADMIN', 'MODERATOR'].includes(membership.role)) {
          throw new ApiError(403, 'Unauthorized. Only Admins and Moderators can view full booking details.');
      }

      const bookings = await prisma.iftarBooking.findMany({
          where: { ramadanIftarId: post.iftarSchedule.id },
          include: {
              user: {
                  select: {
                      id: true,
                      firstName: true,
                      lastName: true,
                      email: true,
                      phone: true,
                      profilePicture: true
                  }
              }
          },
          orderBy: { dayNumber: 'asc' }
      });

      return {
          schedule: post.iftarSchedule,
          bookings
      };
  }

  /**
   * Get Pending Posts (Admin/Moderator only)
   */
  async getPendingPosts(masjidId, currentUserId) {
      // Check permission
      const membership = await prisma.masjidMember.findUnique({
          where: { masjidId_userId: { masjidId, userId: currentUserId } }
      });

      if (!membership || !['ADMIN', 'MODERATOR'].includes(membership.role)) {
          throw new ApiError(403, 'Unauthorized. Only Admins and Moderators can view pending posts.');
      }

      const posts = await prisma.masjidPost.findMany({
          where: {
              masjidId,
              status: 'PENDING'
          },
          include: {
              user: {
                  select: {
                      id: true,
                      firstName: true,
                      lastName: true,
                      profilePicture: true
                  }
              },
              event: true,
              campaign: true
          },
          orderBy: {
              createdAt: 'desc'
          }
      });

      return posts.map(post => {
        const formattedPost = {
          ...post,
          mediaUrls: post.mediaUrls ? JSON.parse(post.mediaUrls) : null,
          tags: post.tags ? JSON.parse(post.tags) : null
        };
        // Ensure no leakage in pending posts either, though unlikely to have attendees yet
        if (formattedPost.event && formattedPost.event.attendees) delete formattedPost.event.attendees;
        
        return formattedPost;
      });
  }

  /**
   * Approve or Reject Post
   */
  async approvePost(postId, currentUserId, status) {
      if (!['PUBLISHED', 'ARCHIVED'].includes(status)) {
           throw new ApiError(400, 'Invalid status. Use PUBLISHED to approve or ARCHIVED to reject/hide.');
      }

      const post = await prisma.masjidPost.findUnique({
          where: { id: postId }
      });

      if (!post) {
          throw new ApiError(404, 'Post not found');
      }

      // Check permission
      const membership = await prisma.masjidMember.findUnique({
          where: { masjidId_userId: { masjidId: post.masjidId, userId: currentUserId } }
      });

      if (!membership || !['ADMIN', 'MODERATOR'].includes(membership.role)) {
          throw new ApiError(403, 'Unauthorized. Only Admins and Moderators can approve posts.');
      }

      const updatedPost = await prisma.masjidPost.update({
          where: { id: postId },
          data: { status }
      });

      // NOTIFICATION LOGIC
      try {
          const notificationService = require('./notificationService');
          if (status === 'PUBLISHED' && post.userId !== currentUserId) {
              await notificationService.createNotification(post.userId, {
                  title: 'Post Approved',
                  message: 'Your post has been approved and published.',
                  notificationType: 'POST_APPROVED',
                  data: { postId: post.id, masjidId: post.masjidId }
              });
          } else if (status === 'ARCHIVED' && post.userId !== currentUserId) {
               await notificationService.createNotification(post.userId, {
                  title: 'Post Rejected/Archived',
                  message: 'Your post has been rejected or archived by an admin.',
                  notificationType: 'POST_REJECTED',
                  data: { postId: post.id, masjidId: post.masjidId }
              });
          }
      } catch (notifError) {
          console.error('[WARN] Failed to send post approval notification:', notifError);
      }

      return updatedPost;
  }

  /**
   * Delete a Post
   */
  async deletePost(postId, userId) {
      const post = await prisma.masjidPost.findUnique({
          where: { id: postId },
          include: { masjid: true }
      });

      if (!post) {
          throw new ApiError(404, 'Post not found');
      }

      // Check permission: Either the post author OR an admin/moderator of the masjid
      const isAuthor = post.userId === userId;
      let isAdmin = false;

      if (!isAuthor) {
          const membership = await prisma.masjidMember.findUnique({
              where: { masjidId_userId: { masjidId: post.masjidId, userId } }
          });
          if (membership && ['ADMIN', 'MODERATOR'].includes(membership.role)) {
              isAdmin = true;
          }
      }

      if (!isAuthor && !isAdmin) {
          throw new ApiError(403, 'Unauthorized to delete this post');
      }

      return prisma.masjidPost.delete({
          where: { id: postId }
      });
  }

  /**
   * Update a Post
   */
  async updatePost(postId, userId, updateData) {
      const post = await prisma.masjidPost.findUnique({
          where: { id: postId }
      });

      if (!post) {
          throw new ApiError(404, 'Post not found');
      }

      // Check permission
      let canUpdate = false;
      let isAdmin = false;

      // Author can update
      if (post.userId === userId) {
          canUpdate = true;
      }

      // Admin can update certain fields (like pinned status)
      if (!canUpdate) {
        const membership = await prisma.masjidMember.findUnique({
            where: { masjidId_userId: { masjidId: post.masjidId, userId } }
        });
        if (membership && ['ADMIN', 'MODERATOR'].includes(membership.role)) {
            isAdmin = true;
            canUpdate = true; // Admins can update any post? Or just pin?
        }
      }

      if (!canUpdate) {
          throw new ApiError(403, 'Unauthorized to update this post');
      }

      const data = { ...updateData };

      // Handle restricted fields
      // If user is NOT admin, they cannot change isPinned status
      if (data.isPinned !== undefined && !isAdmin) {
          // If user is author but not admin, check if they are trying to pin
          // We need to check admin status again if not checked above
          if (post.userId === userId && !isAdmin) {
              const membership = await prisma.masjidMember.findUnique({
                where: { masjidId_userId: { masjidId: post.masjidId, userId } }
              });
              const isUserAdmin = membership && ['ADMIN', 'MODERATOR'].includes(membership.role);
              if (!isUserAdmin) {
                 delete data.isPinned; // Silently ignore pin attempt by non-admin
              }
          }
      }

      // Handle related data updates
      const { eventData, campaignData, iftarData, ...basePostData } = data;
      const postData = { ...basePostData };

      // Clean up postData
      if (postData.mediaUrls && typeof postData.mediaUrls === 'object') {
          postData.mediaUrls = JSON.stringify(postData.mediaUrls);
      }
      if (postData.tags && typeof postData.tags === 'object') {
          postData.tags = JSON.stringify(postData.tags);
      }

      // Prepare nested updates
      if (post.postType === 'EVENT' && eventData) {
          postData.event = {
              upsert: {
                  create: {
                      masjidId: post.masjidId,
                      title: eventData.title || post.title,
                      startTime: new Date(eventData.startTime),
                      endTime: new Date(eventData.endTime),
                      location: eventData.location,
                      description: eventData.description,
                      isOnline: eventData.isOnline,
                      meetingLink: eventData.meetingLink
                  },
                  update: {
                      title: eventData.title,
                      startTime: eventData.startTime ? new Date(eventData.startTime) : undefined,
                      endTime: eventData.endTime ? new Date(eventData.endTime) : undefined,
                      location: eventData.location,
                      description: eventData.description,
                      isOnline: eventData.isOnline,
                      meetingLink: eventData.meetingLink
                  }
              }
          };
      }

      if (post.postType === 'CAMPAIGN' && campaignData) {
          postData.campaign = {
              upsert: {
                  create: {
                      masjidId: post.masjidId,
                      title: campaignData.title || post.title,
                      targetAmount: parseFloat(campaignData.targetAmount),
                      startDate: new Date(campaignData.startDate || new Date()),
                      endDate: campaignData.endDate ? new Date(campaignData.endDate) : null,
                      description: campaignData.description
                  },
                  update: {
                      title: campaignData.title,
                      targetAmount: campaignData.targetAmount ? parseFloat(campaignData.targetAmount) : undefined,
                      startDate: campaignData.startDate ? new Date(campaignData.startDate) : undefined,
                      endDate: campaignData.endDate ? new Date(campaignData.endDate) : undefined,
                      description: campaignData.description
                  }
              }
          };
      }

      if (post.postType === 'IFTAR' && iftarData) {
          postData.iftarSchedule = {
              upsert: {
                  create: {
                      masjidId: post.masjidId,
                      startDate: new Date(iftarData.startDate || new Date()),
                      endDate: iftarData.endDate ? new Date(iftarData.endDate) : null,
                      description: iftarData.description
                  },
                  update: {
                      startDate: iftarData.startDate ? new Date(iftarData.startDate) : undefined,
                      endDate: iftarData.endDate ? new Date(iftarData.endDate) : undefined,
                      description: iftarData.description
                  }
              }
          };
      }

      const updatedPost = await prisma.masjidPost.update({
          where: { id: postId },
          data: postData,
          include: {
              event: true,
              campaign: true,
              iftarSchedule: true
          }
      });

      return {
          ...updatedPost,
          mediaUrls: updatedPost.mediaUrls ? JSON.parse(updatedPost.mediaUrls) : null,
          tags: updatedPost.tags ? JSON.parse(updatedPost.tags) : null
      };
  }

  /**
   * Get masjid by ID
   */
  async getMasjidById(masjidId, userId = null) {
    try {
      const masjid = await prisma.masjid.findUnique({
        where: { id: masjidId },
        include: {
          _count: {
            select: {
              members: true
            }
          },
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  profilePicture: true
                }
              }
            }
          }
        }
      });

      if (!masjid) {
        return null;
      }

      // Check membership if user is logged in
      const membership = userId ? masjid.members.find(m => m.userId === userId) : null;

      return {
        ...masjid,
        membersCount: masjid._count.members,
        location: masjid.location ? JSON.parse(masjid.location) : null,
        isMember: !!membership,
        membershipRole: membership ? membership.role : null,
        membershipStatus: membership ? membership.status : null,
        members: masjid.members.map(m => ({
            ...m,
            user: m.user
        })),
        _count: undefined
      };
    } catch (error) {
      console.error('Get masjid by ID service error:', error);
      throw error;
    }
  }

  /**
   * Search for masjids
   */
  async searchMasjids({ page, limit, query, city, country }) {
    try {
      const where = {
        isActive: true,
        status: 'APPROVED'
      };

      if (query) {
        where.OR = [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { city: { contains: query, mode: 'insensitive' } }
        ];
      }

      if (city) {
        where.city = { contains: city, mode: 'insensitive' };
      }

      if (country) {
        where.country = { contains: country, mode: 'insensitive' };
      }

      const [masjids, totalCount] = await Promise.all([
        prisma.masjid.findMany({
          where,
          include: {
            _count: {
              select: {
                members: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.masjid.count({ where })
      ]);

      const formattedMasjids = masjids.map(masjid => ({
        ...masjid,
        membersCount: masjid._count.members,
        location: masjid.location ? JSON.parse(masjid.location) : null,
        _count: undefined
      }));

      return {
        masjids: formattedMasjids,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      };
    } catch (error) {
      console.error('Search masjids service error:', error);
      throw error;
    }
  }

  /**
   * Get masjids created by a specific user
   */
  async getCreatedMasjids({ page, limit, userId }) {
    try {
      const where = {
        members: {
          some: {
            userId: userId,
            role: 'ADMIN' // Assuming creators are admins
          }
        },
        isActive: true
      };

      const [masjids, totalCount] = await Promise.all([
        prisma.masjid.findMany({
          where,
          include: {
            _count: {
              select: {
                members: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.masjid.count({ where })
      ]);

      const formattedMasjids = masjids.map(masjid => ({
        ...masjid,
        membersCount: masjid._count.members,
        location: masjid.location ? JSON.parse(masjid.location) : null,
        _count: undefined
      }));

      return {
        masjids: formattedMasjids,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      };
    } catch (error) {
      console.error('Get created masjids service error:', error);
      throw error;
    }
  }

  /**
   * Update a masjid
   */
  async updateMasjid(masjidId, userId, updateData) {
    try {
      // Check if user is admin of the masjid
      const membership = await prisma.masjidMember.findUnique({
        where: {
          masjidId_userId: {
            masjidId,
            userId
          }
        }
      });

      if (!membership || membership.role !== 'ADMIN') {
        throw new ApiError(403, 'Not authorized to update this masjid', ErrorCodes.FORBIDDEN);
      }

      // Prepare update data
      const data = { ...updateData };
      if (data.location && typeof data.location === 'object') {
        data.location = JSON.stringify(data.location);
      }

      const masjid = await prisma.masjid.update({
        where: { id: masjidId },
        data
      });

      return {
        ...masjid,
        location: masjid.location ? JSON.parse(masjid.location) : null
      };
    } catch (error) {
      console.error('Update masjid service error:', error);
      throw error;
    }
  }

  /**
   * Delete a masjid (soft delete)
   */
  async deleteMasjid(masjidId, userId) {
    try {
      // Check if user is admin of the masjid
      const membership = await prisma.masjidMember.findUnique({
        where: {
          masjidId_userId: {
            masjidId,
            userId
          }
        }
      });

      if (!membership || membership.role !== 'ADMIN') {
        throw new ApiError(403, 'Not authorized to delete this masjid', ErrorCodes.FORBIDDEN);
      }

      // Soft delete by setting isActive to false
      const masjid = await prisma.masjid.update({
        where: { id: masjidId },
        data: { isActive: false }
      });

      return { success: true, message: 'Masjid deleted successfully' };
    } catch (error) {
      console.error('Delete masjid service error:', error);
      throw error;
    }
  }

  /**
   * Get all masjids for admin (with pagination and status filter)
   */
  async getMasjidsForAdmin({ page = 1, limit = 20, status, search }) {
    const where = {};
    
    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
        { country: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [masjids, totalCount] = await Promise.all([
      prisma.masjid.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
            members: {
                where: { role: 'ADMIN' },
                include: {
                    user: {
                        select: {
                            email: true,
                            firstName: true,
                            lastName: true,
                            phone: true
                        }
                    }
                },
                take: 1
            }
        }
      }),
      prisma.masjid.count({ where })
    ]);

    return {
      masjids,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    };
  }

  /**
   * Get Masjid By ID
   */
  async adminMasjidById(masjidId) {
      const masjid = await prisma.masjid.findUnique({
          where: { id: masjidId },
          include: {
              members: {
                  where: { role: 'ADMIN' },
                  include: {
                      user: {
                          select: {
                              id: true,
                              firstName: true,
                              lastName: true,
                              email: true,
                              phone: true,
                              profilePicture: true
                          }
                      }
                  }
              }
          }
      });

      if (!masjid) {
          throw new ApiError(404, 'Masjid not found', 'MASJID_NOT_FOUND');
      }

      return masjid;
  }

  /**
   * Create a Masjid
   */
  async createMasjid(userId, data) {
      return prisma.$transaction(async (tx) => {
          const masjid = await tx.masjid.create({
              data
          });

          await tx.masjidMember.create({
              data: {
                  userId,
                  masjidId: masjid.id,
                  role: 'ADMIN',
                  status: 'ACTIVE'
              }
          });

          return masjid;
      });
  }

  /**
   * Approve a masjid (Admin only)
   */
  async approveMasjid(masjidId) {
      const masjid = await prisma.masjid.findUnique({
          where: { id: masjidId }
      });

      if (!masjid) {
          throw new ApiError(404, 'Masjid not found', 'MASJID_NOT_FOUND');
      }

      const updatedMasjid = await prisma.masjid.update({
          where: { id: masjidId },
          data: {
              status: 'APPROVED',
              isActive: true
          }
      });

      // Notify the creator/admin
      try {
          const creatorMember = await prisma.masjidMember.findFirst({
              where: {
                  masjidId: masjidId,
                  role: 'ADMIN'
              },
              orderBy: {
                  joinedAt: 'asc'
              }
          });

          if (creatorMember) {
              // Lazy load notification service to avoid circular dependency risks
              const notificationService = require('./notificationService');
              await notificationService.createNotification(creatorMember.userId, {
                  title: 'Masjid Approved',
                  message: `Your masjid "${updatedMasjid.name}" has been approved and is now active.`,
                  notificationType: 'MASJID_APPROVED',
                  data: { masjidId: updatedMasjid.id }
              });
          }
      } catch (error) {
          console.error('[ERROR] Failed to send approval notification:', error);
          // Don't fail the approval if notification fails
      }

      return updatedMasjid;
  }

  /**
   * Join a Masjid
   */
  async joinMasjid(userId, masjidId) {
    try {
      const membership = await prisma.masjidMember.create({
        data: {
          userId,
          masjidId,
          role: 'MEMBER'
        },
        include: {
          user: {
            select: { firstName: true, lastName: true }
          },
          masjid: {
            select: { name: true }
          }
        }
      });

      // Notify Admins
      try {
        const notificationService = require('./notificationService');
        
        const admins = await prisma.masjidMember.findMany({
          where: {
            masjidId,
            role: { in: ['ADMIN', 'MODERATOR'] }
          },
          select: { userId: true }
        });

        for (const admin of admins) {
          // Don't notify self (if admin joins... unlikely but possible in some flows)
          if (admin.userId !== userId) {
            await notificationService.createNotification(admin.userId, {
              title: 'New Member Joined',
              message: `${membership.user.firstName} ${membership.user.lastName} has joined ${membership.masjid.name}.`,
              notificationType: 'MASJID_MEMBER_JOINED',
              data: { masjidId, userId }
            });
          }
        }
      } catch (notifError) {
        console.error('[WARN] Failed to send join notification:', notifError);
      }

      return membership;
    } catch (error) {
      console.error('[ERROR] Join masjid failed:', error);
      throw error;
    }
  }
  
  /**
   * Leave a Masjid
   */
  async leaveMasjid(userId, masjidId) {
    try {
      const membership = await prisma.masjidMember.findUnique({
        where: {
          masjidId_userId: {
            masjidId,
            userId
          }
        },
        include: {
          user: {
            select: { firstName: true, lastName: true }
          },
          masjid: {
            select: { name: true }
          }
        }
      });

      if (!membership) {
        throw new ApiError(404, 'Membership not found', 'MEMBERSHIP_NOT_FOUND');
      }

      await prisma.masjidMember.delete({
        where: {
          masjidId_userId: {
            masjidId,
            userId
          }
        }
      });

      // Notify Admins
      try {
        const notificationService = require('./notificationService');
        
        const admins = await prisma.masjidMember.findMany({
          where: {
            masjidId,
            role: { in: ['ADMIN', 'MODERATOR'] }
          },
          select: { userId: true }
        });

        for (const admin of admins) {
          if (admin.userId !== userId) {
            await notificationService.createNotification(admin.userId, {
              title: 'Member Left',
              message: `${membership.user.firstName} ${membership.user.lastName} has left ${membership.masjid.name}.`,
              notificationType: 'MASJID_MEMBER_LEFT',
              data: { masjidId, userId }
            });
          }
        }
      } catch (notifError) {
        console.error('[WARN] Failed to send leave notification:', notifError);
      }

      return { message: 'Left masjid successfully' };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[ERROR] Leave masjid failed:', error);
      throw new ApiError(500, 'Failed to leave masjid');
    }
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
      const comment = await prisma.postComment.create({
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

      // NOTIFICATION LOGIC
      try {
          const post = await prisma.masjidPost.findUnique({
              where: { id: postId },
              select: { userId: true, id: true, masjidId: true }
          });
          
          if (post && post.userId !== userId) {
              const notificationService = require('./notificationService');
              const commenter = await prisma.user.findUnique({ where: { id: userId }, select: { firstName: true, lastName: true } });
              const commenterName = commenter ? `${commenter.firstName} ${commenter.lastName}`.trim() : 'Someone';

              await notificationService.createNotification(post.userId, {
                  title: 'New Comment',
                  message: `${commenterName} commented on your post.`,
                  notificationType: 'POST_COMMENT',
                  data: { postId: post.id, commentId: comment.id, masjidId: post.masjidId }
              });
          }
      } catch (notifError) {
          console.error('[WARN] Failed to send comment notification:', notifError);
      }

      return comment;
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

          // NOTIFICATION LOGIC
          try {
              const post = await prisma.masjidPost.findUnique({
                  where: { id: postId },
                  select: { userId: true, id: true, masjidId: true }
              });

              if (post && post.userId !== userId) {
                  const notificationService = require('./notificationService');
                  const liker = await prisma.user.findUnique({ where: { id: userId }, select: { firstName: true, lastName: true } });
                  const likerName = liker ? `${liker.firstName} ${liker.lastName}`.trim() : 'Someone';

                  await notificationService.createNotification(post.userId, {
                      title: 'New Like',
                      message: `${likerName} liked your post.`,
                      notificationType: 'POST_LIKE',
                      data: { postId: post.id, masjidId: post.masjidId }
                  });
              }
          } catch (notifError) {
              console.error('[WARN] Failed to send like notification:', notifError);
          }

          return { isLiked: true };
      }
  }
}

module.exports = new MasjidService();
