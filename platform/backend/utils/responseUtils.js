/**
 * Standardized Response Utilities
 */

function successResponse(res, data = null, message = 'සාර්ථකයි (Success)', statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
}

function errorResponse(res, message = 'දෝෂයක් සිදු විය (An error occurred)', statusCode = 400, errors = null) {
  const payload = {
    success: false,
    message
  };

  if (errors) {
    payload.errors = errors;
  }

  return res.status(statusCode).json(payload);
}

module.exports = {
  successResponse,
  errorResponse
};
