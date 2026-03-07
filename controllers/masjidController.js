const masjidService = require('../services/masjidService');
const { ApiError } = require('../utils/apiError');
const { generateImageUrl } = require('../middleware/upload');

/**
 * Masjid Controller
 * Handles all masjid community-related HTTP requests
 */
class MasjidController {
  /**
   * Get masjid posts with pagination and filtering
   */
  async getPosts(req, res, next) {
    try {
      const { page = 1, limit = 20, type, userId: filterUserId, masjidId } = req.query;
      const currentUserId = req.user?.id;

      const posts = await masjidService.getPosts({
        page: parseInt(page),
        limit: parseInt(limit),
        type,
        filterUserId,
        currentUserId,
        masjidId
      });

      res.json({
        success: true,
        message: 'Masjid posts retrieved successfully',
        data: posts
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create a new masjid post
   */
  async createPost(req, res, next) {
    try {
      const userId = req.user.id;
      let {
        masjidId,
        title,
        content,
        postType = 'ANNOUNCEMENT',
        mediaUrls,
        tags,
        isPublic = true,
        eventData,
        campaignData,
        iftarData
      } = req.body;

      if (!content && postType !== 'EVENT') { // Event might just have title/desc
        throw new ApiError(400, 'Post content is required');
      }

      if (!masjidId) {
        throw new ApiError(400, 'Masjid ID is required');
      }

      // Parse isPublic if it comes as a string (e.g. from FormData)
      if (typeof isPublic === 'string') {
        isPublic = isPublic === 'true';
      }

      // Handle JSON strings if coming from FormData
      if (typeof eventData === 'string') {
        try { eventData = JSON.parse(eventData); } catch (e) { }
      }
      if (typeof campaignData === 'string') {
        try { campaignData = JSON.parse(campaignData); } catch (e) { }
      }
      if (typeof iftarData === 'string') {
        try { iftarData = JSON.parse(iftarData); } catch (e) { }
      }

      // Handle image upload if provided
      if (req.file) {
        const imageUrl = generateImageUrl(req.file.filename, 'masjid-images');
        // If mediaUrls is not provided, initialize it as an array
        // If it is a string (from form-data), parse it or wrap in array
        let mediaArray = [];
        if (mediaUrls) {
          try {
            mediaArray = typeof mediaUrls === 'string' ? JSON.parse(mediaUrls) : mediaUrls;
            if (!Array.isArray(mediaArray)) mediaArray = [mediaArray];
          } catch (e) {
            mediaArray = [mediaUrls];
          }
        }

        mediaArray.push(imageUrl);
        mediaUrls = mediaArray;

        // Auto-set post type to IMAGE if it was just TEXT (optional logic, but postType is usually explicit now)
      }

      const post = await masjidService.createPost(userId, {
        masjidId,
        title,
        content,
        postType,
        mediaUrls,
        tags,
        isPublic,
        eventData,
        campaignData,
        iftarData
      });

      res.status(201).json({
        success: true,
        message: 'Post created successfully',
        data: post
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Pending Posts
   */
  async getPendingPosts(req, res, next) {
    try {
      const { masjidId } = req.params;
      const currentUserId = req.user.id;

      const posts = await masjidService.getPendingPosts(masjidId, currentUserId);

      res.json({
        success: true,
        data: posts
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Approve Post
   */
  async approvePost(req, res, next) {
    try {
      const { postId } = req.params;
      const { status } = req.body; // Expect { status: 'PUBLISHED' } or 'ARCHIVED'
      const currentUserId = req.user.id;

      const post = await masjidService.approvePost(postId, currentUserId, status);

      res.json({
        success: true,
        message: `Post ${status.toLowerCase()} successfully`,
        data: post
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get specific post by ID
   */
  async getPost(req, res, next) {
    try {
      const { postId } = req.params;
      const currentUserId = req.user?.id;

      const post = await masjidService.getPostById(postId, currentUserId);

      if (!post) {
        throw new ApiError(404, 'Post not found');
      }

      res.json({
        success: true,
        data: post
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Search/Discover Masjids
   */
  async searchMasjids(req, res, next) {
    try {
      const { query, page = 1, limit = 20 } = req.query;

      const result = await masjidService.searchMasjids({
        query,
        page: parseInt(page),
        limit: parseInt(limit)
      });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get masjids for admin
   */
  async getMasjidsForAdmin(req, res, next) {
    try {
      const { page, limit, status, search } = req.query;
      const result = await masjidService.getMasjidsForAdmin({
        page: page ? parseInt(page) : 1,
        limit: limit ? parseInt(limit) : 20,
        status,
        search
      });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Masjid By ID
   */
  async getMasjidById(req, res, next) {
    try {
      const { masjidId } = req.params;
      if (!masjidId) {
        throw new ApiError(400, 'Masjid ID is required');
      }
      const userId = req.user?.id; // Optional if user is logged in
      const masjid = await masjidService.getMasjidById(masjidId, userId);

      if (!masjid) {
        throw new ApiError(404, 'Masjid not found');
      }

      res.json({
        success: true,
        data: masjid
      });
    } catch (error) {
      next(error);
    }
  }

  /**
 * Get Masjid By ID
 */
  async adminMasjidById(req, res, next) {
    try {
      const { masjidId } = req.params;
      if (!masjidId) {
        throw new ApiError(400, 'Masjid ID is required');
      }
      const userId = req.user?.id; // Optional if user is logged in
      const masjid = await masjidService.adminMasjidById(masjidId);

      if (!masjid) {
        throw new ApiError(404, 'Masjid not found');
      }

      res.json({
        success: true,
        data: masjid
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create a new Masjid
   */
  async createMasjid(req, res, next) {
    try {
      const { name, address, city, country, description, location } = req.body;

      // Handle image upload for masjid cover
      let imageUrl = null;
      if (req.file) {
        imageUrl = generateImageUrl(req.file.filename, 'masjid-covers');
      }

      const masjid = await masjidService.createMasjid(req.user.id, {
        name,
        address,
        city,
        country,
        description,
        location: location ? JSON.stringify(location) : null,
        imageUrl
      });

      // Auto-join the creator as Admin?
      // For now, just create.
      // await masjidService.joinMasjid(req.user.id, masjid.id); // Maybe make them admin too?

      res.status(201).json({
        success: true,
        data: masjid
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Approve a masjid (Admin only)
   */
  async approveMasjid(req, res, next) {
    try {
      const { id } = req.params;
      const masjid = await masjidService.approveMasjid(id);

      res.json({
        success: true,
        message: 'Masjid approved successfully',
        data: masjid
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Join a Masjid
   */
  async joinMasjid(req, res, next) {
    try {
      const { masjidId } = req.params;
      const userId = req.user.id;

      const membership = await masjidService.joinMasjid(userId, masjidId);

      res.json({
        success: true,
        message: 'Joined masjid successfully',
        data: membership
      });
    } catch (error) {
      // Handle unique constraint error (already joined)
      if (error.code === 'P2002') {
        return next(new ApiError(400, 'Already a member of this masjid'));
      }
      next(error);
    }
  }

  /**
   * Leave a Masjid
   */
  async leaveMasjid(req, res, next) {
    try {
      const { masjidId } = req.params;
      const userId = req.user.id;

      await masjidService.leaveMasjid(userId, masjidId);

      res.json({
        success: true,
        message: 'Left masjid successfully'
      });
    } catch (error) {
      if (error.code === 'P2025') { // Record not found
        return next(new ApiError(404, 'Membership not found'));
      }
      next(error);
    }
  }

  /**
   * Get User's Masjids
   */
  async getMyMasjids(req, res, next) {
    try {
      const userId = req.user.id;
      const memberships = await masjidService.getUserMasjids(userId);

      // Map memberships to return cleaner masjid objects
      const masjids = memberships.map(m => ({
        ...m.masjid,
        membershipRole: m.role,
        membershipStatus: m.status,
        joinedAt: m.joinedAt
      }));

      res.json({
        success: true,
        data: masjids
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Masjids Created by User
   */
  async getCreatedMasjids(req, res, next) {
    try {
      const { page = 1, limit = 20 } = req.query;
      const userId = req.user.id;

      const result = await masjidService.getCreatedMasjids({
        userId,
        page: parseInt(page),
        limit: parseInt(limit)
      });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update a Masjid
   */
  async updateMasjid(req, res, next) {
    try {
      const { masjidId } = req.params;
      const userId = req.user.id;
      const updateData = req.body;

      // Handle image upload if present
      if (req.file) {
        updateData.imageUrl = generateImageUrl(req.file.filename, 'masjid-covers');
      }

      const masjid = await masjidService.updateMasjid(masjidId, userId, updateData);

      res.json({
        success: true,
        message: 'Masjid updated successfully',
        data: masjid
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete a Masjid
   */
  async deleteMasjid(req, res, next) {
    try {
      const { masjidId } = req.params;
      const userId = req.user.id;

      const result = await masjidService.deleteMasjid(masjidId, userId);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * RSVP to an Event
   */
  async rsvpEvent(req, res, next) {
    try {
      const { eventId } = req.params;
      const { status } = req.body; // 'GOING', 'MAYBE', 'NOT_GOING'
      const userId = req.user.id;

      if (!['GOING', 'MAYBE', 'NOT_GOING'].includes(status)) {
        throw new ApiError(400, 'Invalid status');
      }

      const attendee = await masjidService.rsvpEvent(userId, eventId, status);

      res.json({
        success: true,
        message: 'RSVP updated successfully',
        data: attendee
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Donate to a Campaign
   */
  async donateToCampaign(req, res, next) {
    try {
      const { campaignId } = req.params;
      const { amount, currency, transactionId } = req.body;
      const userId = req.user.id;

      if (!amount || amount <= 0) {
        throw new ApiError(400, 'Invalid donation amount');
      }

      const donation = await masjidService.donateToCampaign(userId, campaignId, {
        amount,
        currency,
        transactionId
      });

      res.status(201).json({
        success: true,
        message: 'Donation recorded successfully',
        data: donation
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Add a Comment
   */
  async addComment(req, res, next) {
    try {
      const { postId } = req.params;
      const { content } = req.body;
      const userId = req.user.id;

      if (!content) {
        throw new ApiError(400, 'Comment content is required');
      }

      const comment = await masjidService.addComment(userId, postId, content);

      res.status(201).json({
        success: true,
        message: 'Comment added successfully',
        data: comment
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Comments
   */
  async getComments(req, res, next) {
    try {
      const { postId } = req.params;
      const { page = 1, limit = 20 } = req.query;

      const result = await masjidService.getComments(postId, {
        page: parseInt(page),
        limit: parseInt(limit)
      });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Book Iftar Day
   */
  async bookIftarDay(req, res, next) {
    try {
      const { postId } = req.params;
      const { dayNumber, type, notes } = req.body;
      const userId = req.user.id;

      const booking = await masjidService.bookIftarDay(userId, postId, {
        dayNumber: parseInt(dayNumber),
        type,
        notes
      });

      res.status(201).json({
        success: true,
        message: 'Iftar day booked successfully',
        data: booking
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Iftar Bookings (Admin)
   */
  async getIftarBookings(req, res, next) {
    try {
      const { postId } = req.params;
      const userId = req.user.id;

      const result = await masjidService.getIftarBookings(postId, userId);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete a Post
   */
  async deletePost(req, res, next) {
    try {
      const { postId } = req.params;
      const userId = req.user.id;

      await masjidService.deletePost(postId, userId);

      res.json({
        success: true,
        message: 'Post deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update a Post
   */
  async updatePost(req, res, next) {
      try {
          const { postId } = req.params;
          const userId = req.user.id;
          let {
            masjidId,
            title,
            content,
            postType,
            mediaUrls,
            tags,
            isPublic,
            isPinned,
            eventData,
            campaignData,
            iftarData
          } = req.body;

          // Parse isPublic if it comes as a string (e.g. from FormData)
          if (typeof isPublic === 'string') {
            isPublic = isPublic === 'true';
          }
          
          // Parse isPinned if it comes as a string
          if (typeof isPinned === 'string') {
            isPinned = isPinned === 'true';
          }

          // Handle JSON strings if coming from FormData
          if (typeof eventData === 'string') {
            try { eventData = JSON.parse(eventData); } catch (e) { }
          }
          if (typeof campaignData === 'string') {
            try { campaignData = JSON.parse(campaignData); } catch (e) { }
          }
          if (typeof iftarData === 'string') {
            try { iftarData = JSON.parse(iftarData); } catch (e) { }
          }

          // Handle image upload if provided
          if (req.file) {
            const imageUrl = generateImageUrl(req.file.filename, 'masjid-images');
            // If mediaUrls is not provided, initialize it as an array
            // If it is a string (from form-data), parse it or wrap in array
            let mediaArray = [];
            if (mediaUrls) {
              try {
                mediaArray = typeof mediaUrls === 'string' ? JSON.parse(mediaUrls) : mediaUrls;
                if (!Array.isArray(mediaArray)) mediaArray = [mediaArray];
              } catch (e) {
                mediaArray = [mediaUrls];
              }
            }

            mediaArray.push(imageUrl);
            mediaUrls = mediaArray;
          }

          const post = await masjidService.updatePost(postId, userId, {
            masjidId,
            title,
            content,
            postType,
            mediaUrls,
            tags,
            isPublic,
            isPinned,
            eventData,
            campaignData,
            iftarData
          });

          res.json({
              success: true,
              message: 'Post updated successfully',
              data: post
          });
      } catch (error) {
          next(error);
      }
  }

  /**
   * Toggle Pin Status
   */
  async togglePin(req, res, next) {
    try {
      const { postId } = req.params;
      const userId = req.user.id;

      const result = await masjidService.togglePin(userId, postId);

      res.json({
        success: true,
        message: result.isPinned ? 'Post pinned successfully' : 'Post unpinned successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Toggle Like
   */
  async toggleLike(req, res, next) {
    try {
      const { postId } = req.params;
      const userId = req.user.id;

      const result = await masjidService.toggleLike(userId, postId);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new MasjidController();
