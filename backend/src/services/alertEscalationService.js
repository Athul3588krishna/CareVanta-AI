const EmergencyAlert = require('../models/EmergencyAlert');
const { emitToRole, emitToUser } = require('../config/socket');

const pendingTimers = new Map();

/**
 * Schedule automatic escalation of a countdown alert to 'active' if not cancelled/resolved.
 * @param {string} alertId
 * @param {number} [delaySeconds]
 */
const scheduleCountdownEscalation = (
  alertId,
  delaySeconds = Number(process.env.ALERT_COUNTDOWN_SECONDS) || 30
) => {
  const key = String(alertId);
  clearCountdownEscalation(key);

  const timer = setTimeout(async () => {
    pendingTimers.delete(key);
    try {
      const alert = await EmergencyAlert.findById(alertId);
      if (!alert || alert.status !== 'countdown') return;

      alert.status = 'active';
      await alert.save();

      emitToUser(String(alert.user), 'alert:escalated', alert);
      emitToRole('admin', 'alert:escalated', alert);
      emitToRole('caretaker', 'alert:escalated', alert);
    } catch (err) {
      console.error(`Failed to escalate alert ${key}:`, err.message);
    }
  }, delaySeconds * 1000);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  pendingTimers.set(key, timer);
};

/**
 * Cancel any pending countdown escalation timer for an alert.
 * @param {string} alertId
 */
const clearCountdownEscalation = (alertId) => {
  const key = String(alertId);
  const existing = pendingTimers.get(key);
  if (existing) {
    clearTimeout(existing);
    pendingTimers.delete(key);
  }
};

module.exports = {
  scheduleCountdownEscalation,
  clearCountdownEscalation,
};
