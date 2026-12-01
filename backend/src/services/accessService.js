const Caretaker = require('../models/Caretaker');
const Assignment = require('../models/Assignment');

/**
 * Retrieve active user IDs assigned to a caretaker (by their User ID).
 * @param {string} caretakerUserId
 * @returns {Promise<import('mongoose').Types.ObjectId[]>}
 */
const getAssignedUserIdsForCaretaker = async (caretakerUserId) => {
  const caretaker = await Caretaker.findOne({ user: caretakerUserId }).select('_id');
  if (!caretaker) return [];

  const assignments = await Assignment.find({
    caretaker: caretaker._id,
    status: 'active',
  }).select('user');

  return assignments.map((a) => a.user);
};

/**
 * Check if a caretaker (by User ID) has an active assignment for the target user.
 * @param {string} caretakerUserId
 * @param {string} targetUserId
 * @returns {Promise<boolean>}
 */
const isCaretakerAssignedToUser = async (caretakerUserId, targetUserId) => {
  const caretaker = await Caretaker.findOne({ user: caretakerUserId }).select('_id');
  if (!caretaker) return false;

  const exists = await Assignment.exists({
    caretaker: caretaker._id,
    user: targetUserId,
    status: 'active',
  });

  return Boolean(exists);
};

/**
 * Get active caretaker assignments (populated with caretaker & user info) for a user.
 * @param {string} targetUserId
 */
const getActiveAssignmentsForUser = async (targetUserId) => {
  return Assignment.find({ user: targetUserId, status: 'active' }).populate({
    path: 'caretaker',
    populate: { path: 'user', select: 'name email phone' },
  });
};

module.exports = {
  getAssignedUserIdsForCaretaker,
  isCaretakerAssignedToUser,
  getActiveAssignmentsForUser,
};
