const Notification = require('../models/Notification');
const { emitToUser } = require('../config/socket');

/**
 * Persist a notification in MongoDB and push it in real time via Socket.IO.
 * @param {Object} params
 * @param {string} params.recipientId
 * @param {'emergency_alert'|'assignment_update'|'monitoring_alert'|'system'} params.type
 * @param {string} params.title
 * @param {string} params.message
 * @param {{ entityType: string, entityId: string }} [params.relatedEntity]
 * @param {string} [params.socketEvent='notification:new']
 */
const createAndEmitNotification = async ({
  recipientId,
  type,
  title,
  message,
  relatedEntity,
  socketEvent = 'notification:new',
}) => {
  const notification = await Notification.create({
    recipient: recipientId,
    type,
    title,
    message,
    relatedEntity,
  });

  emitToUser(String(recipientId), socketEvent, notification);
  return notification;
};

module.exports = { createAndEmitNotification };
