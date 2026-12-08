const express = require('express');
const bcrypt = require('bcryptjs');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { cache, DOCTORS_CACHE_KEY } = require('../config/cache');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const { name, specialization, consultationFee, email, phone, isAvailable } = req.body;

    let linkedUserId;
    if (email && phone) {
      const hashedPassword = await bcrypt.hash('123456', 10);
      const user = await User.create({
        name,
        email,
        password: hashedPassword,
        phone,
        role: 'doctor',
      });
      linkedUserId = user._id;
    }

    const doctor = await Doctor.create({
      userId: linkedUserId,
      name,
      specialization,
      consultationFee: Number(consultationFee),
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
    });

    cache.del(DOCTORS_CACHE_KEY);

    return res.status(201).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    const hasFeeUpdate = req.body && req.body.consultationFee !== undefined;

    if (hasFeeUpdate) {
      if (req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: only admin can update consultation fees.',
        });
      }
      const parsedFee = Number(req.body.consultationFee);
      if (Number.isNaN(parsedFee)) {
        return res.status(400).json({
          success: false,
          message: 'Consultation fee must be a valid number.',
        });
      }
      doctor.consultationFee = parsedFee;
    }

    if (req.body && req.body.isAvailable !== undefined) {
      doctor.isAvailable = Boolean(req.body.isAvailable);
    } else if (!hasFeeUpdate) {
      // Preserve Task 3/5 behavior: PATCH /api/v1/doctors/:id with empty body toggles availability
      doctor.isAvailable = !doctor.isAvailable;
    }

    await doctor.save();
    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
