const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');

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
      const { name, description, maxMembers = 30 } = data;

      // Create group and add creator as the first member (admin)
      // Creator also gets the first Juz (1) by default or random? 
      // User requirement: "after the all memers join then the group will be privat and each member auto asign 1 juz per user"
      // So initially we just add them. Assignment happens later or progressively.
      // Let's implement auto-assignment as they join if that's the preferred flow, 
      // OR wait for full group.
      // User said: "each member auto asign 1 juz per user so after join they will see there tast juz"
      // This implies assignment happens UPON JOINING or when group starts.
      // But also "after the all memers join then the group will be privat and each member auto asign"
      // Let's assign on join to be safe and ensure unique juzs are taken.

      // First, check if user is already in a group? (Optional constraint)

      const group = await prisma.quranGroup.create({
        data: {
          name,
          description,
          createdBy: userId,
          maxMembers: maxMembers || 30,
          currentMembers: 1,
          members: {
            create: {
              userId,
              assignedJuz: 1 // Creator gets Juz 1 by default for now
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
      throw new ApiError(500, 'Failed to create Quran group', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Join a Quran Group
   */
  async joinGroup(userId, groupId) {
    try {
      const group = await prisma.quranGroup.findUnique({
        where: { id: groupId },
        include: {
          members: true
        }
      });

      if (!group) {
        throw new ApiError(404, 'Group not found');
      }

      if (group.isPrivate || !group.isActive) {
        throw new ApiError(400, 'Cannot join this group');
      }

      if (group.currentMembers >= group.maxMembers) {
        throw new ApiError(400, 'Group is full');
      }

      const existingMember = await prisma.quranGroupMember.findUnique({
        where: {
          groupId_userId: {
            groupId,
            userId
          }
        }
      });

      if (existingMember) {
        throw new ApiError(400, 'You are already a member of this group');
      }

      // Assign next available Juz
      const assignedJuzs = group.members.map(m => m.assignedJuz).filter(j => j !== null);
      let nextJuz = 1;
      // Find first unassigned Juz from 1 to 30
      for (let i = 1; i <= 30; i++) {
        if (!assignedJuzs.includes(i)) {
          nextJuz = i;
          break;
        }
      }

      // If we somehow ran out of juzs (e.g. maxMembers > 30), assignedJuz could be null or loop
      if (group.maxMembers > 30 && nextJuz > 30) {
        nextJuz = null; // No juz available
      }

      const newMember = await prisma.quranGroupMember.create({
        data: {
          groupId,
          userId,
          assignedJuz: nextJuz
        },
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
      });

      // Update group count and check if full
      const isFull = (group.currentMembers + 1) >= group.maxMembers;
      await prisma.quranGroup.update({
        where: { id: groupId },
        data: {
          currentMembers: { increment: 1 },
          isPrivate: isFull // Auto-private when full
        }
      });

      return newMember;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to join group', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get Group Details with Member Progress
   */
  async getGroupDetails(groupId) {
    try {
      const group = await prisma.quranGroup.findUnique({
        where: { id: groupId },
        include: {
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true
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
            },
            orderBy: { assignedJuz: 'asc' }
          }
        }
      });

      if (!group) throw new ApiError(404, 'Group not found');
      return group;
    } catch (error) {
      throw new ApiError(500, 'Failed to fetch group details');
    }
  }

  /**
   * Mark Juz as Completed
   */
  async completeJuz(userId, groupId) {
    try {
      const member = await prisma.quranGroupMember.findUnique({
        where: {
          groupId_userId: {
            groupId,
            userId
          }
        }
      });

      if (!member) throw new ApiError(404, 'Member not found');
      if (member.isCompleted) throw new ApiError(400, 'Juz already completed');

      // Mark member complete
      const updatedMember = await prisma.quranGroupMember.update({
        where: { id: member.id },
        data: {
          isCompleted: true,
          completedAt: new Date()
        }
      });

      // Check if ALL members have completed
      const group = await prisma.quranGroup.findUnique({
        where: { id: groupId },
        include: { members: true }
      });

      const allCompleted = group.members.every(m => m.isCompleted);

      if (allCompleted) {
        await prisma.quranGroup.update({
          where: { id: groupId },
          data: {
            isCompleted: true,
            completedAt: new Date()
          }
        });
      }

      return updatedMember;
    } catch (error) {
      throw new ApiError(500, 'Failed to update progress');
    }
  }

  /**
   * Leave Group (Optional - reassign juz?)
   */
  async leaveGroup(userId, groupId) {
      // Implementation depends on requirements:
      // If user leaves, their juz becomes free.
      // Group count decreases.
      // Private status might toggle back if it was full?
      
      const member = await prisma.quranGroupMember.findUnique({
          where: { groupId_userId: { groupId, userId } }
      });
      
      if (!member) throw new ApiError(404, 'Member not found');

      await prisma.quranGroupMember.delete({
          where: { id: member.id }
      });

      await prisma.quranGroup.update({
          where: { id: groupId },
          data: {
              currentMembers: { decrement: 1 },
              isPrivate: false // Re-open group if someone leaves
          }
      });

      return { success: true };
  }
}

module.exports = new QuranGroupService();
