const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');
const notificationService = require('./notificationService'); // Import NotificationService

const prisma = getPrismaClient();

/**
 * Service for handling independent Quran Group operations
 */
class QuranGroupService {
  
  /**
   * Create a new Quran Group
   */
  async createGroup(userId, data) {
    try {
      const { name, description, maxMembers = 30, assignmentMode = 'AUTO', isPrivate = false, goalCompletionDate } = data;

      // Create group and add creator as the first member (admin)
      const group = await prisma.quranGroup.create({
        data: {
          name,
          description,
          createdBy: userId,
          maxMembers: parseInt(maxMembers) || 30,
          currentMembers: 1,
          assignmentMode,
          isPrivate,
          goalCompletionDate: goalCompletionDate ? new Date(goalCompletionDate) : null,
          members: {
            create: {
              userId,
              role: 'ADMIN',
              status: 'JOINED'
            }
          }
        },
        include: {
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

      return group;
    } catch (error) {
      console.error('[QURAN_GROUP] Error creating group:', error);
      throw new ApiError(500, 'Failed to create Quran group');
    }
  }

  /**
   * Update Quran Group
   */
  async updateGroup(userId, groupId, data) {
    try {
      const { name, description, maxMembers, assignmentMode, isPrivate, goalCompletionDate } = data;

      // Check permissions
      const group = await prisma.quranGroup.findUnique({
        where: { id: groupId },
        include: { members: true }
      });

      if (!group) throw new ApiError(404, 'Group not found');

      const requesterMember = group.members.find(m => m.userId === userId);
      if (!requesterMember || requesterMember.role !== 'ADMIN') {
        throw new ApiError(403, 'Only admins can update group details');
      }

      // Update group
      const updatedGroup = await prisma.quranGroup.update({
        where: { id: groupId },
        data: {
          name,
          description,
          maxMembers: maxMembers ? parseInt(maxMembers) : undefined,
          assignmentMode,
          isPrivate,
          goalCompletionDate: goalCompletionDate ? new Date(goalCompletionDate) : undefined
        }
      });

      return updatedGroup;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[QURAN_GROUP] Error updating group:', error);
      throw new ApiError(500, 'Failed to update Quran group');
    }
  }

  /**
   * Delete Quran Group
   */
  async deleteGroup(userId, groupId) {
    try {
      // Check permissions
      const group = await prisma.quranGroup.findUnique({
        where: { id: groupId },
        include: { members: true }
      });

      if (!group) throw new ApiError(404, 'Group not found');

      const requesterMember = group.members.find(m => m.userId === userId);
      if (!requesterMember || requesterMember.role !== 'ADMIN') {
        throw new ApiError(403, 'Only admins can delete the group');
      }

      // Delete group
      await prisma.quranGroup.delete({
        where: { id: groupId }
      });

      return { message: 'Group deleted successfully' };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[QURAN_GROUP] Error deleting group:', error);
      throw new ApiError(500, 'Failed to delete Quran group');
    }
  }

  /**
   * Invite a user to the group
   */
  async inviteUser(requesterId, groupId, inviteeId) {
    try {
      // Check permissions
      const group = await prisma.quranGroup.findUnique({
        where: { id: groupId },
        include: { members: true }
      });

      if (!group) throw new ApiError(404, 'Group not found');

      const requesterMember = group.members.find(m => m.userId === requesterId);
      if (!requesterMember || requesterMember.role !== 'ADMIN') {
        throw new ApiError(403, 'Only admins can invite users');
      }

      if (group.currentMembers >= group.maxMembers) {
        throw new ApiError(400, 'Group is full');
      }

      // Check if user is already a member or invited
      const existingMember = await prisma.quranGroupMember.findUnique({
        where: {
          groupId_userId: {
            groupId,
            userId: inviteeId
          }
        }
      });

      if (existingMember) {
        if (existingMember.status === 'JOINED') throw new ApiError(400, 'User is already a member');
        if (existingMember.status === 'INVITED') throw new ApiError(400, 'User is already invited');
        if (existingMember.status === 'REQUESTED') {
            // If they requested, just approve them implicitly
            return this.approveJoinRequest(requesterId, groupId, inviteeId);
        }
      }

      // Create invitation
      const member = await prisma.quranGroupMember.create({
        data: {
          groupId,
          userId: inviteeId,
          role: 'MEMBER',
          status: 'INVITED',
          invitedBy: requesterId
        },
        include: {
          user: {
            select: { id: true, firstName: true, lastName: true, email: true }
          }
        }
      });

      // Send notification to invitee
      // Get inviter details for the message
      const inviter = await prisma.user.findUnique({ where: { id: requesterId }, select: { firstName: true, lastName: true } });
      const inviterName = inviter ? `${inviter.firstName} ${inviter.lastName}` : 'An admin';

      await notificationService.createNotification(inviteeId, {
        title: 'Group Invitation',
        message: `${inviterName} invited you to join Quran Group "${group.name}"`,
        notificationType: 'GROUP_INVITE',
        data: { groupId, groupName: group.name, inviterId: requesterId }
      });

      return member;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[QURAN_GROUP] Error inviting user:', error);
      throw new ApiError(500, 'Failed to invite user');
    }
  }

  /**
   * Request to join a group
   */
  async requestJoin(userId, groupId) {
    try {
      const group = await prisma.quranGroup.findUnique({ where: { id: groupId } });
      if (!group) throw new ApiError(404, 'Group not found');
      
      if (group.currentMembers >= group.maxMembers) {
        throw new ApiError(400, 'Group is full');
      }

      const existingMember = await prisma.quranGroupMember.findUnique({
        where: { groupId_userId: { groupId, userId } }
      });

      if (existingMember) {
        if (existingMember.status === 'JOINED') throw new ApiError(400, 'Already a member');
        if (existingMember.status === 'INVITED') {
            // Accept invite implicitly
            return this.respondToInvite(userId, groupId, 'ACCEPT');
        }
        if (existingMember.status === 'REQUESTED') throw new ApiError(400, 'Request already pending');
        if (existingMember.status === 'REJECTED') throw new ApiError(400, 'Your previous request was rejected');
      }

      const member = await prisma.quranGroupMember.create({
        data: {
          groupId,
          userId,
          role: 'MEMBER',
          status: 'REQUESTED'
        },
        include: { user: true }
      });

      // Notify Admins
      await this._notifyGroupAdmins(
          groupId,
          'New Join Request',
          `${member.user.firstName} ${member.user.lastName} requested to join the group`,
          { groupId, userId },
          userId
      );

      return member;
    } catch (error) {
        if (error instanceof ApiError) throw error;
        console.error('[QURAN_GROUP] Error requesting join:', error);
        throw new ApiError(500, 'Failed to request to join');
    }
  }

  /**
   * Respond to group invitation (Accept/Reject)
   */
  async respondToInvite(userId, groupId, action) { // action: 'ACCEPT' | 'REJECT'
    try {
      const member = await prisma.quranGroupMember.findUnique({
        where: { groupId_userId: { groupId, userId } }
      });

      if (!member || member.status !== 'INVITED') {
        throw new ApiError(404, 'No pending invitation found');
      }

      if (action === 'REJECT') {
        await prisma.quranGroupMember.delete({
            where: { id: member.id }
        });
        return { message: 'Invitation rejected' };
      }

      // Accept
      const updatedMember = await prisma.quranGroupMember.update({
        where: { id: member.id },
        data: { status: 'JOINED', joinedAt: new Date() },
        include: { user: true }
      });

      // Notify Admins
      await this._notifyGroupAdmins(
          groupId,
          'New Member Joined',
          `${updatedMember.user.firstName} ${updatedMember.user.lastName} joined the group`,
          { groupId, userId },
          userId
      );

      // Increment group count
      await prisma.quranGroup.update({
        where: { id: groupId },
        data: { currentMembers: { increment: 1 } }
      });

      // Auto-assign next available Juz if mode is AUTO
      // Check group mode
      const group = await prisma.quranGroup.findUnique({ where: { id: groupId } });
      if (group && group.assignmentMode === 'AUTO') {
          await this._assignNextAvailableJuz(groupId, userId);
      }

      return updatedMember;
    } catch (error) {
        if (error instanceof ApiError) throw error;
        console.error('[QURAN_GROUP] Error responding to invite:', error);
        throw new ApiError(500, 'Failed to respond to invitation');
    }
  }

  /**
   * Approve or Reject Join Request (Admin only)
   */
  async handleJoinRequest(requesterId, groupId, targetUserId, action) { // action: 'APPROVE' | 'REJECT'
    try {
        // Verify admin
        const requesterMember = await prisma.quranGroupMember.findUnique({
            where: { groupId_userId: { groupId, userId: requesterId } }
        });
        
        if (!requesterMember || requesterMember.role !== 'ADMIN') {
            throw new ApiError(403, 'Not authorized');
        }

        const targetMember = await prisma.quranGroupMember.findUnique({
            where: { groupId_userId: { groupId, userId: targetUserId } }
        });

        if (!targetMember || targetMember.status !== 'REQUESTED') {
            throw new ApiError(404, 'No pending request found for this user');
        }

        if (action === 'REJECT') {
            await prisma.quranGroupMember.update({
                where: { id: targetMember.id },
                data: { status: 'REJECTED' }
            });
            return { message: 'Request rejected' };
        }

        // Approve
        const updatedMember = await prisma.quranGroupMember.update({
            where: { id: targetMember.id },
            data: { status: 'JOINED', joinedAt: new Date() },
            include: { user: true }
        });

        // Notify User
        await notificationService.createNotification(targetUserId, {
            title: 'Group Join Request Approved',
            message: `Your request to join group has been approved.`,
            notificationType: 'GROUP_JOIN_APPROVED',
            data: { groupId }
        });

        // Notify other admins (excluding requester)
        await this._notifyGroupAdmins(
            groupId,
            'New Member Joined',
            `${updatedMember.user.firstName} ${updatedMember.user.lastName} joined the group`,
            { groupId, userId: targetUserId },
            requesterId
        );

        await prisma.quranGroup.update({
            where: { id: groupId },
            data: { currentMembers: { increment: 1 } }
        });

        // Auto-assign next available Juz if mode is AUTO
        // Check group mode
        const group = await prisma.quranGroup.findUnique({ where: { id: groupId } });
        if (group && group.assignmentMode === 'AUTO') {
            await this._assignNextAvailableJuz(groupId, targetUserId);
        }

        return updatedMember;

    } catch (error) {
        if (error instanceof ApiError) throw error;
        console.error('[QURAN_GROUP] Error handling join request:', error);
        throw new ApiError(500, 'Failed to handle join request');
    }
  }

  /**
   * Distribute Juzs (Auto or Manual)
   * If auto: distributes 30 juzs among joined members
   */
  async distributeJuzs(userId, groupId) {
    try {
        const group = await prisma.quranGroup.findUnique({
            where: { id: groupId },
            include: { members: { where: { status: 'JOINED' } } }
        });

        if (!group) throw new ApiError(404, 'Group not found');
        
        const requester = group.members.find(m => m.userId === userId);
        if (!requester || requester.role !== 'ADMIN') {
            throw new ApiError(403, 'Only admin can distribute Juzs');
        }

        if (group.assignmentMode === 'AUTO') {
            return this._distributeAuto(group);
        } else {
            throw new ApiError(400, 'Group is in MANUAL mode. Use assignJuzToMember instead.');
        }
    } catch (error) {
        if (error instanceof ApiError) throw error;
        console.error('[QURAN_GROUP] Error distributing Juzs:', error);
        throw new ApiError(500, 'Failed to distribute Juzs');
    }
  }

  /**
   * Helper: Auto Distribute Juzs (1 per user)
   */
  async _distributeAuto(group) {
    const members = group.members;
    const memberCount = members.length;
    if (memberCount === 0) return;

    // Clear existing assignments
    const memberIds = members.map(m => m.id);
    await prisma.quranGroupAssignment.deleteMany({
        where: { memberId: { in: memberIds } }
    });

    const totalJuz = 30;
    const assignmentsToCreate = [];
    
    // Assign 1 Juz per member (up to 30)
    for (let i = 0; i < memberCount && i < totalJuz; i++) {
        assignmentsToCreate.push({
            memberId: members[i].id,
            juzNumber: i + 1
        });
    }

    await prisma.quranGroupAssignment.createMany({
        data: assignmentsToCreate
    });

    return { message: 'Juzs distributed successfully (1 per member)', assignmentsCount: assignmentsToCreate.length };
  }

  /**
   * Manual Assignment
   */
  async assignJuzToMember(requesterId, groupId, targetMemberId, juzNumbers) { // juzNumbers: [1, 2, ...]
    try {
        const group = await prisma.quranGroup.findUnique({
            where: { id: groupId },
            include: { members: true }
        });

        if (!group) throw new ApiError(404, 'Group not found');
        
        const requester = group.members.find(m => m.userId === requesterId);
        if (!requester) throw new ApiError(403, 'You are not a member of this group');

        // Validate target member belongs to group
        const targetMember = group.members.find(m => m.id === targetMemberId);
        if (!targetMember) throw new ApiError(404, 'Member not found in group');

        // Permission check: Admin can assign to anyone; Member can only assign to themselves
        const isSelf = requester.id === targetMemberId;
        const isAdmin = requester.role === 'ADMIN';

        if (!isAdmin && !isSelf) {
            throw new ApiError(403, 'Only admins can assign Juzs to other members');
        }

        // Check if Juzs are already assigned to someone else in the group?
        // Ideally yes, but maybe overlaps are allowed? Usually not for completion groups.
        // Let's enforce uniqueness within group.
        
        const existingAssignments = await prisma.quranGroupAssignment.findMany({
            where: {
                member: { groupId },
                juzNumber: { in: juzNumbers }
            },
            include: { member: true }
        });

        const conflict = existingAssignments.find(a => a.memberId !== targetMemberId);
        if (conflict) {
            throw new ApiError(400, `Juz ${conflict.juzNumber} is already assigned to ${conflict.member.userId}`); // Should map to name ideally
        }

        // Create or update assignments
        // First delete existing assignments for this user if we are "setting" their list
        // Or should we just add? Assuming "set" logic.
        // Actually, let's just add new ones and ignore existing ones for THIS user.
        
        const newAssignments = juzNumbers.map(juz => ({
            memberId: targetMemberId,
            juzNumber: juz
        }));

        // Using transaction to handle potential conflicts safely
        await prisma.$transaction(async (tx) => {
            // Remove these juzs if they were assigned to this user already (to reset progress? or just skip?)
            // If we want to preserve progress, we should check existence.
            // For simplicity: upsert or ignore.
            // createMany with skipDuplicates is supported in some providers but standard approach:
            
            for (const juz of juzNumbers) {
                const existing = await tx.quranGroupAssignment.findUnique({
                    where: { memberId_juzNumber: { memberId: targetMemberId, juzNumber: juz } }
                });
                
                if (!existing) {
                    await tx.quranGroupAssignment.create({
                        data: { memberId: targetMemberId, juzNumber: juz }
                    });
                }
            }
        });

        return { message: 'Assignments updated' };

    } catch (error) {
        if (error instanceof ApiError) throw error;
        console.error('[QURAN_GROUP] Error assigning Juz:', error);
        throw new ApiError(500, 'Failed to assign Juz');
    }
  }

  /**
   * Leave Juz (Member leaves assigned Juz)
   */
  async leaveJuz(userId, groupId, juzNumber) {
    try {
      const group = await prisma.quranGroup.findUnique({
          where: { id: groupId },
          include: { members: true }
      });

      if (!group) throw new ApiError(404, 'Group not found');

      // Verify user is a member
      const member = group.members.find(m => m.userId === userId);
      if (!member) {
          throw new ApiError(403, 'You are not a member of this group');
      }

      // Find assignment for this member and juz
      const assignment = await prisma.quranGroupAssignment.findUnique({
          where: { memberId_juzNumber: { memberId: member.id, juzNumber } }
      });

      if (!assignment) {
          throw new ApiError(404, 'You do not have this Juz assigned');
      }

      // Delete assignment
      await prisma.quranGroupAssignment.delete({
          where: { id: assignment.id }
      });

      return { message: `Successfully left Juz ${juzNumber}` };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[QURAN_GROUP] Error leaving Juz:', error);
      throw new ApiError(500, 'Failed to leave Juz');
    }
  }

  /**
   * Remove Assignment
   */
  async removeAssignment(requesterId, groupId, targetMemberId, juzNumber) {
    try {
      const group = await prisma.quranGroup.findUnique({
          where: { id: groupId },
          include: { members: true }
      });

      if (!group) throw new ApiError(404, 'Group not found');

      // Verify requester is a member
      const requesterMember = group.members.find(m => m.userId === requesterId);
      if (!requesterMember) {
          throw new ApiError(403, 'You are not a member of this group');
      }

      // Permission check: Admin can remove anyone's; Member can only remove their own
      const isSelf = requesterMember.id === targetMemberId;
      const isAdmin = requesterMember.role === 'ADMIN';

      if (!isAdmin && !isSelf) {
          throw new ApiError(403, 'Not authorized to remove this assignment');
      }

      // Find assignment
      const assignment = await prisma.quranGroupAssignment.findUnique({
          where: { memberId_juzNumber: { memberId: targetMemberId, juzNumber } }
      });

      if (!assignment) {
          throw new ApiError(404, 'Assignment not found');
      }

      // Delete assignment
      await prisma.quranGroupAssignment.delete({
          where: { id: assignment.id }
      });

      return { message: `Juz ${juzNumber} assignment removed` };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[QURAN_GROUP] Error removing assignment:', error);
      throw new ApiError(500, 'Failed to remove assignment');
    }
  }

  /**
   * Remove Member (Kick) (Admin Only)
   */
  async removeMember(requesterId, groupId, targetMemberId) {
    try {
        // Verify Admin
        const requesterMember = await prisma.quranGroupMember.findUnique({
            where: { groupId_userId: { groupId, userId: requesterId } }
        });
        
        if (!requesterMember || requesterMember.role !== 'ADMIN') {
            throw new ApiError(403, 'Not authorized');
        }

        // Find target member
        const targetMember = await prisma.quranGroupMember.findUnique({
            where: { id: targetMemberId }
        });

        if (!targetMember) {
            throw new ApiError(404, 'Member not found');
        }
        
        if (targetMember.groupId !== groupId) {
            throw new ApiError(400, 'Member does not belong to this group');
        }

        await prisma.quranGroupMember.delete({
            where: { id: targetMemberId }
        });

        // Decrement count
        await prisma.quranGroup.update({
            where: { id: groupId },
            data: { currentMembers: { decrement: 1 } }
        });

        return { message: 'Member removed successfully' };
    } catch (error) {
        if (error instanceof ApiError) throw error;
        console.error('[QURAN_GROUP] Error removing member:', error);
        throw new ApiError(500, 'Failed to remove member');
    }
  }

  /**
   * Disable User (Ban from Group) (Admin Only)
   * Effectively removes them and sets status to REJECTED so they can't re-join easily?
   * Or if user meant global disable, that is user service.
   * Assuming Group Context: "Disable" = Ban/Reject
   */
  async disableMember(requesterId, groupId, targetMemberId) {
    try {
        // Verify Admin
        const requesterMember = await prisma.quranGroupMember.findUnique({
            where: { groupId_userId: { groupId, userId: requesterId } }
        });
        
        if (!requesterMember || requesterMember.role !== 'ADMIN') {
            throw new ApiError(403, 'Not authorized');
        }

        const targetMember = await prisma.quranGroupMember.findUnique({
            where: { id: targetMemberId }
        });

        if (!targetMember) throw new ApiError(404, 'Member not found');

        // Set status to REJECTED (Banned)
        await prisma.quranGroupMember.update({
            where: { id: targetMemberId },
            data: { status: 'REJECTED' }
        });
        
        // Remove their assignments?
        await prisma.quranGroupAssignment.deleteMany({
            where: { memberId: targetMemberId }
        });

        // Decrement count since they are no longer "JOINED" active member
        if (targetMember.status === 'JOINED') {
            await prisma.quranGroup.update({
                where: { id: groupId },
                data: { currentMembers: { decrement: 1 } }
            });
        }

        return { message: 'Member disabled (banned) successfully' };
    } catch (error) {
        if (error instanceof ApiError) throw error;
        console.error('[QURAN_GROUP] Error disabling member:', error);
        throw new ApiError(500, 'Failed to disable member');
    }
  }
  
  /**
   * Update Reading Progress
   */
  async updateProgress(userId, groupId, juzNumber, completedAyahs, lastReadAyah, isCompleted) {
    try {
        const member = await prisma.quranGroupMember.findUnique({
            where: { groupId_userId: { groupId, userId } },
            include: { user: true }
        });

        if (!member) throw new ApiError(404, 'Member not found');

        const assignment = await prisma.quranGroupAssignment.findUnique({
            where: {
                memberId_juzNumber: {
                    memberId: member.id,
                    juzNumber
                }
            }
        });

        if (!assignment) throw new ApiError(404, 'Juz not assigned to you');

        const isStarting = (!assignment.completedAyahs || assignment.completedAyahs === 0) && completedAyahs > 0;
        const isCompleting = !assignment.isCompleted && isCompleted;

        const updated = await prisma.quranGroupAssignment.update({
            where: { id: assignment.id },
            data: {
                completedAyahs,
                lastReadAyah,
                isCompleted: isCompleted || false
            }
        });

        if (isStarting) {
            await this._notifyGroupAdmins(
                groupId,
                'Juz Started',
                `${member.user.firstName} ${member.user.lastName} started Juz ${juzNumber}`,
                { groupId, juzNumber, userId },
                userId
            );
        }

        if (isCompleting) {
            // Notify Admins
            await this._notifyGroupAdmins(
                groupId,
                'Juz Completed',
                `${member.user.firstName} ${member.user.lastName} completed Juz ${juzNumber}`,
                { groupId, juzNumber, userId },
                userId
            );

            // Notify Other Members
            await this._notifyGroupMembers(
                groupId,
                'Juz Completed',
                `${member.user.firstName} ${member.user.lastName} completed Juz ${juzNumber}`,
                { groupId, juzNumber, userId },
                userId
            );

            // Check for Group Completion (Khatam)
            const completedJuzs = await prisma.quranGroupAssignment.findMany({
                where: {
                    member: { groupId },
                    isCompleted: true
                },
                select: { juzNumber: true },
                distinct: ['juzNumber']
            });

            if (completedJuzs.length === 30) {
                 await this._notifyGroupMembers(
                    groupId,
                    'Khatam Completed!',
                    `Alhamdulillah! The group has completed the Quran Khatam.`,
                    { groupId },
                    null 
                );
            }
        }

        // If completed, assign next available Juz
        if (isCompleted) {
            await this._assignNextAvailableJuz(groupId, member.id);
        }

        return updated;

    } catch (error) {
        if (error instanceof ApiError) throw error;
        console.error('[QURAN_GROUP] Error updating progress:', error);
        throw new ApiError(500, 'Failed to update progress');
    }
  }

  /**
   * Assign next available Juz to member
   */
  async _assignNextAvailableJuz(groupId, memberId) {
      try {
          // Get all current assignments in the group
          const assignments = await prisma.quranGroupAssignment.findMany({
              where: {
                  member: { groupId }
              },
              select: { juzNumber: true }
          });

          const assignedJuzs = new Set(assignments.map(a => a.juzNumber));
          let nextJuz = null;

          // Find first unassigned Juz (1-30)
          for (let i = 1; i <= 30; i++) {
              if (!assignedJuzs.has(i)) {
                  nextJuz = i;
                  break;
              }
          }

          if (nextJuz) {
              await prisma.quranGroupAssignment.create({
                  data: {
                      memberId,
                      juzNumber: nextJuz
                  }
              });
              console.log(`[QURAN_GROUP] Auto-assigned Juz ${nextJuz} to member ${memberId}`);
          } else {
              console.log(`[QURAN_GROUP] No available Juz to auto-assign for group ${groupId}`);
          }
      } catch (error) {
          console.error('[QURAN_GROUP] Error auto-assigning next Juz:', error);
          // Don't throw error to avoid blocking the progress update response
      }
  }
  
  /**
   * Get Group Details
   */
  async getGroupDetails(groupId, userId) {
    const group = await prisma.quranGroup.findUnique({
        where: { id: groupId },
        include: {
            members: {
                include: {
                    user: {
                        select: { id: true, firstName: true, lastName: true, profilePicture: true }
                    },
                    assignments: {
                        orderBy: { juzNumber: 'asc' }
                    }
                }
            },
            creator: {
                select: {
                    firstName: true,
                    lastName: true,
                    profilePicture: true
                }
            }
        }
    });

    if (!group) return null;

    // Create a map for quick lookup: juzNumber -> totalAyahs
    const juzCounts = await prisma.quranAyah.groupBy({
        by: ['juz'],
        _count: {
            id: true
        }
    });
    
    const juzTotalAyahs = {};
    juzCounts.forEach(item => {
        if (item.juz) {
            juzTotalAyahs[item.juz] = item._count.id;
        }
    });

    // Calculate group totals
    let groupCompletedAyahs = 0;
    // Calculate total ayahs in the Quran (sum of all Juz counts)
    const quranTotalAyahs = Object.values(juzTotalAyahs).reduce((sum, count) => sum + count, 0);

    // Enhance assignments with totalAyahs and percentage
    group.members.forEach(member => {
        member.assignments.forEach(assignment => {
            const total = juzTotalAyahs[assignment.juzNumber] || 0;
            const completed = assignment.completedAyahs || 0;
            
            assignment.totalAyahs = total;
            assignment.completedAyahs = completed;
            assignment.percentageCompleted = total > 0 
                ? parseFloat(((completed / total) * 100).toFixed(2)) 
                : 0;
            
            // Add to group total
            groupCompletedAyahs += completed;
        });
    });

    // Add group-level metrics
    const baseUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`;
    const groupData = {
        ...group,
        adminName: `${group.creator.firstName} ${group.creator.lastName}`.trim(),
        groupImage: `${baseUrl}/uploads/quran.png`,
        completedAyahs: groupCompletedAyahs,
        totalAyahs: quranTotalAyahs, // Total ayahs in the Quran (6236)
        percentageCompleted: quranTotalAyahs > 0 
            ? parseFloat(((groupCompletedAyahs / quranTotalAyahs) * 100).toFixed(2)) 
            : 0
    };

    // If user is a member, add detailed Juz Assignments (Grid View)
    const isMember = userId && group.members.some(m => m.userId === userId);
    
    if (isMember) {
        // Generate 1-30 Juz List
        const juzAssignments = [];
        
        // Helper to find assignment
        const findAssignment = (juzNum) => {
            for (const member of group.members) {
                const assignment = member.assignments.find(a => a.juzNumber === juzNum);
                if (assignment) return { member, assignment };
            }
            return null;
        };

        for (let i = 1; i <= 30; i++) {
            const total = juzTotalAyahs[i] || 0;
            const found = findAssignment(i);
            
            if (found) {
                const { member, assignment } = found;
                juzAssignments.push({
                    juzNumber: i,
                    totalAyahs: total,
                    isAssigned: true,
                    completedAyahs: assignment.completedAyahs,
                    percentageCompleted: assignment.percentageCompleted,
                    assignedTo: {
                        userId: member.userId,
                        name: `${member.user.firstName} ${member.user.lastName}`.trim(),
                        profilePicture: member.user.profilePicture
                    }
                });
            } else {
                juzAssignments.push({
                    juzNumber: i,
                    totalAyahs: total,
                    isAssigned: false,
                    completedAyahs: 0,
                    percentageCompleted: 0,
                    assignedTo: null
                });
            }
        }
        
        groupData.juzAssignments = juzAssignments;
    }

    return groupData;
  }

  /**
   * Get All Public Groups
   */
  async getAllPublicGroups({ page = 1, limit = 20, search }) {
    try {
      const where = {
        isPrivate: false,
        isActive: true
      };

      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } }
        ];
      }

      const [groups, total] = await Promise.all([
        prisma.quranGroup.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            _count: {
              select: { members: true }
            },
            creator: {
              select: {
                firstName: true,
                lastName: true,
                profilePicture: true
              }
            }
          }
        }),
        prisma.quranGroup.count({ where })
      ]);

      const baseUrl = process.env.HOST_URL || `http://localhost:${process.env.PORT || 3000}`;
      const formattedGroups = groups.map(group => ({
        ...group,
        adminName: `${group.creator.firstName} ${group.creator.lastName}`.trim(),
        groupImage: `${baseUrl}/uploads/quran.png` // Placeholder for Quran Group Image
      }));

      return {
        groups: formattedGroups,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('[QURAN_GROUP] Error getting public groups:', error);
      throw new ApiError(500, 'Failed to retrieve public groups');
    }
  }

  /**
   * Get User's Groups
   */
  async getUserGroups(userId, { page = 1, limit = 20 }) {
    try {
      const where = {
        members: {
          some: {
            userId,
            status: 'JOINED'
          }
        },
        isActive: true
      };

      const [groups, total] = await Promise.all([
        prisma.quranGroup.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            members: {
              where: { userId },
              include: {
                assignments: true
              }
            },
            _count: {
              select: { members: true }
            },
            creator: {
              select: {
                firstName: true,
                lastName: true,
                profilePicture: true
              }
            }
          }
        }),
        prisma.quranGroup.count({ where })
      ]);

      const baseUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`;
      const formattedGroups = groups.map(group => ({
        ...group,
        adminName: `${group.creator.firstName} ${group.creator.lastName}`.trim(),
        groupImage: `${baseUrl}/uploads/quran.png` // Placeholder
      }));

      return {
        groups: formattedGroups,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('[QURAN_GROUP] Error getting user groups:', error);
      throw new ApiError(500, 'Failed to retrieve user groups');
    }
  }
  /**
   * Get User's Sent Requests (Pending/Rejected)
   */
  async getUserRequests(userId) {
    try {
      const requests = await prisma.quranGroupMember.findMany({
        where: {
          userId,
          status: { in: ['REQUESTED', 'REJECTED'] }
        },
        include: {
          group: {
            select: {
              id: true,
              name: true,
              description: true,
              currentMembers: true,
              maxMembers: true
            }
          }
        },
        orderBy: {
          joinedAt: 'desc' // Uses joinedAt as request time
        }
      });

      return requests;
    } catch (error) {
      console.error('[QURAN_GROUP] Error getting user requests:', error);
      throw new ApiError(500, 'Failed to retrieve user requests');
    }
  }

  /**
   * Get Group's Incoming Join Requests (Admin only)
   */
  async getGroupJoinRequests(requesterId, groupId) {
    try {
      // Check if requester is admin
      const adminMember = await prisma.quranGroupMember.findUnique({
        where: { groupId_userId: { groupId, userId: requesterId } }
      });

      if (!adminMember || adminMember.role !== 'ADMIN') {
        throw new ApiError(403, 'Only admins can view join requests');
      }

      const requests = await prisma.quranGroupMember.findMany({
        where: {
          groupId,
          status: 'REQUESTED'
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              profilePicture: true
            }
          }
        },
        orderBy: {
          joinedAt: 'desc'
        }
      });

      return requests;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[QURAN_GROUP] Error getting group requests:', error);
      throw new ApiError(500, 'Failed to retrieve group requests');
    }
  }

  /**
   * Get My Group Details (User specific view)
   */
  async getMyGroupDetails(userId, groupId) {
    try {
      // 1. Fetch Group with Metadata and Creator and ALL Members
      const group = await prisma.quranGroup.findUnique({
        where: { id: groupId },
        include: {
          creator: {
            select: {
              firstName: true,
              lastName: true,
              profilePicture: true
            }
          },
          members: {
            include: {
              user: {
                select: { id: true, firstName: true, lastName: true, profilePicture: true }
              },
              assignments: {
                orderBy: { juzNumber: 'asc' }
              }
            }
          }
        }
      });

      if (!group) throw new ApiError(404, 'Group not found');
      
      // Check if user is actually a member
      const isMember = group.members.some(m => m.userId === userId);
      if (!isMember) {
          throw new ApiError(403, 'You are not a member of this group');
      }

      // 2. Calculate Group-level Stats (Total Completed Ayahs)
      // Quick Juz Total Map (or constant 6236)
      const juzCounts = await prisma.quranAyah.groupBy({
          by: ['juz'],
          _count: { id: true }
      });
      const juzTotalAyahs = {};
      juzCounts.forEach(item => {
          if (item.juz) juzTotalAyahs[item.juz] = item._count.id;
      });
      const quranTotalAyahs = Object.values(juzTotalAyahs).reduce((sum, count) => sum + count, 0) || 6236;

      let groupCompletedAyahs = 0;

      // 3. Format Response & Enhance Members
      const baseUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`;
      
      // Enhance ALL members with stats
      group.members.forEach(member => {
          member.assignments.forEach(assignment => {
              const total = juzTotalAyahs[assignment.juzNumber] || 0;
              const completed = assignment.completedAyahs || 0;
              
              assignment.totalAyahs = total;
              assignment.completedAyahs = completed;
              assignment.percentageCompleted = total > 0 
                  ? parseFloat(((completed / total) * 100).toFixed(2)) 
                  : 0;
              
              groupCompletedAyahs += completed;
          });
      });

      const groupData = {
          ...group,
          adminName: `${group.creator.firstName} ${group.creator.lastName}`.trim(),
          groupImage: `${baseUrl}/uploads/quran.png`,
          completedAyahs: groupCompletedAyahs,
          totalAyahs: quranTotalAyahs,
          percentageCompleted: quranTotalAyahs > 0 
              ? parseFloat(((groupCompletedAyahs / quranTotalAyahs) * 100).toFixed(2)) 
              : 0
      };

      // If user is a member, add detailed Juz Assignments (Grid View)
      // Note: isMember check was already done above
      
      if (isMember) {
          // Generate 1-30 Juz List
          const juzAssignments = [];
          
          // Helper to find assignment
          const findAssignment = (juzNum) => {
              for (const member of group.members) {
                  const assignment = member.assignments.find(a => a.juzNumber === juzNum);
                  if (assignment) return { member, assignment };
              }
              return null;
          };

          for (let i = 1; i <= 30; i++) {
              const total = juzTotalAyahs[i] || 0;
              const found = findAssignment(i);
              
              if (found) {
                  const { member, assignment } = found;
                  juzAssignments.push({
                      juzNumber: i,
                      totalAyahs: total,
                      isAssigned: true,
                      completedAyahs: assignment.completedAyahs,
                      percentageCompleted: assignment.percentageCompleted,
                      assignedTo: {
                          userId: member.userId,
                          name: `${member.user.firstName} ${member.user.lastName}`.trim(),
                          profilePicture: member.user.profilePicture
                      }
                  });
              } else {
                  juzAssignments.push({
                      juzNumber: i,
                      totalAyahs: total,
                      isAssigned: false,
                      completedAyahs: 0,
                      percentageCompleted: 0,
                      assignedTo: null
                  });
              }
          }
          
          groupData.juzAssignments = juzAssignments;
      }

      return groupData;

    } catch (error) {
        if (error instanceof ApiError) throw error;
        console.error('[QURAN_GROUP] Error getting my group details:', error);
        throw new ApiError(500, 'Failed to retrieve my group details');
    }
  }

  /**
   * Leave Group (Member leaves the group)
   */
  async leaveGroup(userId, groupId) {
    try {
      const group = await prisma.quranGroup.findUnique({
        where: { id: groupId },
        include: { members: { include: { user: true } } }
      });

      if (!group) throw new ApiError(404, 'Group not found');

      const member = group.members.find(m => m.userId === userId);
      if (!member) {
        throw new ApiError(403, 'You are not a member of this group');
      }

      // Remove member
      await prisma.quranGroupMember.delete({
        where: { id: member.id }
      });

      // Remove assignments
      await prisma.quranGroupAssignment.deleteMany({
        where: { memberId: member.id }
      });

      // Decrement count
      await prisma.quranGroup.update({
        where: { id: groupId },
        data: { currentMembers: { decrement: 1 } }
      });

      // Notify Admins
      await this._notifyGroupAdmins(
        groupId, 
        'Member Left', 
        `${member.user.firstName} ${member.user.lastName} left the group`, 
        { groupId, userId },
        userId 
      );

      return { message: 'Successfully left the group' };
    } catch (error) {
        if (error instanceof ApiError) throw error;
        console.error('[QURAN_GROUP] Error leaving group:', error);
        throw new ApiError(500, 'Failed to leave group');
    }
  }

  /**
   * Helper: Notify Group Admins
   */
  async _notifyGroupAdmins(groupId, title, message, data, excludeUserId) {
      try {
          const admins = await prisma.quranGroupMember.findMany({
              where: {
                  groupId,
                  role: 'ADMIN',
                  userId: { not: excludeUserId }
              },
              select: { userId: true }
          });

          for (const admin of admins) {
              await notificationService.createNotification(admin.userId, {
                  title,
                  message,
                  notificationType: 'GROUP_ACTIVITY',
                  data
              });
          }
      } catch (error) {
          console.error('[QURAN_GROUP] Error notifying admins:', error);
      }
  }

  /**
   * Helper: Notify Group Members
   */
  async _notifyGroupMembers(groupId, title, message, data, excludeUserId) {
      try {
          const members = await prisma.quranGroupMember.findMany({
              where: {
                  groupId,
                  status: 'JOINED',
                  userId: { not: excludeUserId }
              },
              select: { userId: true }
          });

          for (const member of members) {
              await notificationService.createNotification(member.userId, {
                  title,
                  message,
                  notificationType: 'GROUP_ACTIVITY',
                  data
              });
          }
      } catch (error) {
          console.error('[QURAN_GROUP] Error notifying members:', error);
      }
  }
}

module.exports = new QuranGroupService();
