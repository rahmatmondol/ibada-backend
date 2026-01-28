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
          campaignData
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
          try { eventData = JSON.parse(eventData); } catch(e) {}
      }
      if (typeof campaignData === 'string') {
          try { campaignData = JSON.parse(campaignData); } catch(e) {}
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
        campaignData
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

          const masjid = await masjidService.createMasjid({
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
          
          res.json({
              success: true,
              data: memberships
          });
      } catch (error) {
          next(error);
      }
  }
}

module.exports = new MasjidController();
