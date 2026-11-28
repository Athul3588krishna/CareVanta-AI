/**
 * Send a standardized JSON success response.
 * @param {import('express').Response} res
 * @param {number} statusCode
 * @param {string} message
 * @param {unknown} [data]
 * @param {Record<string, unknown>} [meta]
 */
const sendResponse = (res, statusCode, message, data = null, meta = undefined) => {
  const payload = {
    success: true,
    message,
    data,
  };

  if (meta !== undefined) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
};

module.exports = { sendResponse };
