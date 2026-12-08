const mongoose = require('mongoose');
const { ALLOWED_TIME_SLOTS, ALLOWED_VISIT_TYPES } = require('../models/Appointment');
const { parseNormalizedUTCDate, getTodayMidnightUTC } = require('../utils/dateUtils');

/**
 * Validates POST /api/v1/appointments body before any database query runs.
 */
function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Valid doctorId is required',
    });
  }

  const normalizedDate = parseNormalizedUTCDate(date);
  if (!normalizedDate) {
    return res.status(400).json({
      success: false,
      message: 'A valid appointment date (YYYY-MM-DD) is required',
    });
  }

  if (normalizedDate < getTodayMidnightUTC()) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past',
    });
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_TIME_SLOTS.join(', ')}`,
    });
  }

  if (visitType !== undefined && !ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: `visitType must be one of: ${ALLOWED_VISIT_TYPES.join(', ')}`,
    });
  }

  req.normalizedDate = normalizedDate;
  return next();
}

module.exports = validateAppointment;
