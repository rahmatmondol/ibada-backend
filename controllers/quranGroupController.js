const quranGroupService = require('../services/quranGroupService');
const { ApiError } = require('../utils/apiError');

/**
 * Controller for Quran Group operations
 */
class QuranGroupController {

  /**
   * Create a new Quran Group
   */
  async createGroup(req, res, next) {
    try {
      const userId = req.user.id;
      const group = await quranGroupService.createGroup(userId, req.body);
      
      res.status(201).json({
        success: true,
        message: 'Quran group created successfully',
        data: group
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update Quran Group
   */
  async updateGroup(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      const group = await quranGroupService.updateGroup(userId, groupId, req.body);
      
      res.status(200).json({
        success: true,
        message: 'Quran group updated successfully',
        data: group
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete Quran Group
   */
  async deleteGroup(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      const result = await quranGroupService.deleteGroup(userId, groupId);
      
      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Group Details
   */
  async getGroupDetails(req, res, next) {
    try {
      const userId = req.user.id; // Optional if not authenticated, but route requires auth.
      const { groupId } = req.params;
      const group = await quranGroupService.getGroupDetails(groupId, userId);
      
      if (!group) {
        throw new ApiError(404, 'Group not found');
      }

      res.status(200).json({
        success: true,
        data: group
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get All Public Groups
   */
  async getAllGroups(req, res, next) {
    try {
      const { page = 1, limit = 20, search } = req.query;
      
      const result = await quranGroupService.getAllPublicGroups({
        page: parseInt(page),
        limit: parseInt(limit),
        search
      });
      
      res.status(200).json({
        success: true,
        message: 'Public groups retrieved successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get User Groups
   */
  async getUserGroups(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20 } = req.query;
      
      const result = await quranGroupService.getUserGroups(userId, {
        page: parseInt(page),
        limit: parseInt(limit)
      });
      
      res.status(200).json({
        success: true,
        message: 'User groups retrieved successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Invite User
   */
  async inviteUser(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      const { inviteeId } = req.body;
      
      if (!inviteeId) throw new ApiError(400, 'inviteeId is required');

      const result = await quranGroupService.inviteUser(userId, groupId, inviteeId);
      
      res.status(200).json({
        success: true,
        message: 'User invited successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Request to Join
   */
  async requestJoin(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      
      const result = await quranGroupService.requestJoin(userId, groupId);
      
      res.status(200).json({
        success: true,
        message: 'Join request sent successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Respond to Invite
   */
  async respondToInvite(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      const { action } = req.body; // 'ACCEPT' | 'REJECT'
      
      if (!['ACCEPT', 'REJECT'].includes(action)) {
        throw new ApiError(400, 'Invalid action. Use ACCEPT or REJECT');
      }

      const result = await quranGroupService.respondToInvite(userId, groupId, action);
      
      res.status(200).json({
        success: true,
        message: `Invitation ${action.toLowerCase()}ed`,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Handle Join Request (Admin)
   */
  async handleJoinRequest(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId, targetUserId } = req.params;
      const { action } = req.body; // 'APPROVE' | 'REJECT'
      
      if (!['APPROVE', 'REJECT'].includes(action)) {
        throw new ApiError(400, 'Invalid action. Use APPROVE or REJECT');
      }

      const result = await quranGroupService.handleJoinRequest(userId, groupId, targetUserId, action);
      
      res.status(200).json({
        success: true,
        message: `Request ${action.toLowerCase()}d`,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Distribute Juzs (Auto)
   */
  async distributeJuzs(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      
      const result = await quranGroupService.distributeJuzs(userId, groupId);
      
      res.status(200).json({
        success: true,
        message: 'Juzs distributed successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Assign Juz (Manual)
   */
  async assignJuz(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      const { targetMemberId, juzNumbers } = req.body;
      
      if (!Array.isArray(juzNumbers)) throw new ApiError(400, 'juzNumbers must be an array');

      const result = await quranGroupService.assignJuzToMember(userId, groupId, targetMemberId, juzNumbers);
      
      res.status(200).json({
        success: true,
        message: 'Juzs assigned successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update Progress
   */
  async updateProgress(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      const { juzNumber, completedAyahs, lastReadAyah, isCompleted } = req.body;
      
      if (!juzNumber) throw new ApiError(400, 'juzNumber is required');

      const result = await quranGroupService.updateProgress(userId, groupId, juzNumber, completedAyahs, lastReadAyah, isCompleted);
      
      res.status(200).json({
        success: true,
        message: 'Progress updated successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
  /**
   * Get User's Sent Requests
   */
  async getUserRequests(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await quranGroupService.getUserRequests(userId);
      
      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Group's Join Requests (Admin)
   */
  async getGroupRequests(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      
      const result = await quranGroupService.getGroupJoinRequests(userId, groupId);
      
      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
  /**
   * Leave Juz (Member)
   */
  async leaveJuz(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId, juzNumber } = req.params;
      
      const result = await quranGroupService.leaveJuz(
        userId, 
        groupId, 
        parseInt(juzNumber)
      );
      
      res.status(200).json({
        success: true,
        message: 'Successfully left Juz',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Leave Group (Member)
   */
  async leaveGroup(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      
      const result = await quranGroupService.leaveGroup(userId, groupId);
      
      res.status(200).json({
        success: true,
        message: 'Successfully left Group',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Remove Assignment
   */
  async removeAssignment(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId, targetMemberId, juzNumber } = req.params;
      
      const result = await quranGroupService.removeAssignment(
        userId, 
        groupId, 
        targetMemberId, 
        parseInt(juzNumber)
      );
      
      res.status(200).json({
        success: true,
        message: 'Assignment removed successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Remove Member (Kick)
   */
  async removeMember(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId, targetMemberId } = req.params;
      
      const result = await quranGroupService.removeMember(userId, groupId, targetMemberId);
      
      res.status(200).json({
        success: true,
        message: 'Member removed successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Disable Member (Ban)
   */
  async disableMember(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId, targetMemberId } = req.params;
      
      const result = await quranGroupService.disableMember(userId, groupId, targetMemberId);
      
      res.status(200).json({
        success: true,
        message: 'Member disabled successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get My Group Details
   */
  async getMyGroupDetails(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      
      const result = await quranGroupService.getMyGroupDetails(userId, groupId);
      
      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new QuranGroupController();
