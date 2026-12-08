/**
 * Role-based authorization middleware factory.
 * Allows access only if req.user.role is included in the permitted roles.
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have permission to access this resource',
      });
    }
    return next();
  };
}

module.exports = authorize;
