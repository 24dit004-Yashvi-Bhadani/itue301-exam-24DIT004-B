const express = require('express');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

function generateAppointmentNo() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
}

async function resolveDoctorProfile(userId) {
  let doctor = await Doctor.findOne({ userId });
  if (!doctor) {
    const user = await User.findById(userId).lean();
    if (user) {
      doctor = await Doctor.findOne({ name: user.name });
    }
  }
  return doctor;
}

async function verifyParticipantAccess(appointment, reqUser) {
  if (reqUser.role === 'patient') {
    const patientObjId = appointment.patientId?._id || appointment.patientId;
    return patientObjId.toString() === reqUser.id;
  }
  if (reqUser.role === 'doctor') {
    const docProfile = await resolveDoctorProfile(reqUser.id);
    const doctorObjId = appointment.doctorId?._id || appointment.doctorId;
    return Boolean(docProfile && doctorObjId.toString() === docProfile._id.toString());
  }
  return false;
}

router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.validatedAppointment;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: !doctor
          ? 'Selected doctor does not exist.'
          : 'Selected doctor is currently unavailable.',
      });
    }

    const existingClash = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingClash) {
      return res.status(409).json({
        success: false,
        message: 'This slot is already booked for the selected doctor.',
      });
    }

    const computedFee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId: doctor._id,
      date,
      timeSlot,
      visitType,
      fee: computedFee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization consultationFee phone experience about');

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: date.toISOString().slice(0, 10),
      timeSlot,
    });

    return res.status(201).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization consultationFee phone experience about');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
});

// Doctors only see their own assigned appointments; Admins see all clinic appointments
router.get('/', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'doctor') {
      const docProfile = await resolveDoctorProfile(req.user.id);
      if (!docProfile) {
        return res.status(200).json({
          success: true,
          appointments: [],
        });
      }
      filter.doctorId = docProfile._id;
    }

    const appointments = await Appointment.find(filter)
      .sort({ date: -1, timeSlot: 1 })
      .populate('doctorId', 'name specialization consultationFee phone experience about')
      .populate('patientId', 'name phone email');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only booked appointments can be cancelled.',
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization consultationFee phone experience about');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const docProfile = await resolveDoctorProfile(req.user.id);
    if (!docProfile || appointment.doctorId.toString() !== docProfile._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only update appointments assigned to you.',
      });
    }

    const expectedNext = NEXT_STATUS[appointment.status];
    if (!expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Cannot advance status from "${appointment.status}".`,
      });
    }

    if (req.body?.status && req.body.status !== expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition. Next allowed status after "${appointment.status}" is "${expectedNext}".`,
      });
    }

    appointment.status = expectedNext;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization consultationFee phone experience about');
    await appointment.populate('patientId', 'name phone email');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id/messages', authGuard, authorize('patient', 'doctor'), async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const allowed = await verifyParticipantAccess(appointment, req.user);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you cannot access this consultation conversation.',
      });
    }

    return res.status(200).json({
      success: true,
      appointmentNo: appointment.appointmentNo,
      status: appointment.status,
      messages: appointment.messages || [],
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/messages', authGuard, authorize('patient', 'doctor'), async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || !String(text).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message text cannot be empty.',
      });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const allowed = await verifyParticipantAccess(appointment, req.user);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you cannot send messages in this consultation.',
      });
    }

    if (appointment.status !== 'in-consultation') {
      return res.status(400).json({
        success: false,
        message: 'Conversation is only active while appointment is in consultation.',
      });
    }

    const sender = await User.findById(req.user.id).lean();
    appointment.messages.push({
      senderId: req.user.id,
      senderName: sender?.name || req.user.role,
      senderRole: req.user.role,
      text: String(text).trim(),
    });

    await appointment.save();

    return res.status(201).json({
      success: true,
      messages: appointment.messages,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
