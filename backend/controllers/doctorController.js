const Doctor = require('../models/Doctor');
const { cache, DOCTORS_CACHE_KEY } = require('../utils/cache');

/**
 * GET /api/v1/doctors
 * Lists all doctors with 60-second node-cache caching and X-Cache header.
 */
async function getDoctors(req, res, next) {
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        count: cachedDoctors.length,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      count: doctors.length,
      doctors,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/doctors/:id
 * Toggles doctor availability (doctor role only) and invalidates the doctors cache.
 */
async function toggleDoctorAvailability(req, res, next) {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    doctor.isAvailable =
      typeof req.body?.isAvailable === 'boolean'
        ? req.body.isAvailable
        : !doctor.isAvailable;

    await doctor.save();
    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: `Doctor availability updated to ${doctor.isAvailable}`,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDoctors,
  toggleDoctorAvailability,
};
