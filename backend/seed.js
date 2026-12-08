require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

async function seed() {
  await connectDB(process.env.MONGO_URI);

  const defaultPassword = await bcrypt.hash('123456', 10);

  const doctorsSeed = [
    {
      name: 'Dr. Ananya Sharma',
      email: 'ananya@medislot.in',
      phone: '9876543210',
      specialization: 'General Medicine',
      consultationFee: 500,
      experience: '10+ years experience',
      about:
        'MBBS, MD (Internal Medicine). Focuses on preventive health checkups, fever management, diabetes care, and chronic lifestyle conditions.',
      isAvailable: true,
    },
    {
      name: 'Dr. Rohan Patel',
      email: 'rohan@medislot.in',
      phone: '9876543211',
      specialization: 'Cardiology',
      consultationFee: 800,
      experience: '14+ years experience',
      about:
        'MBBS, DM (Cardiology). Specializes in hypertension management, ECG/echocardiography review, and non-invasive cardiac care.',
      isAvailable: true,
    },
    {
      name: 'Dr. Meera Nair',
      email: 'meera@medislot.in',
      phone: '9876543212',
      specialization: 'Dermatology',
      consultationFee: 600,
      experience: '9+ years experience',
      about:
        'MBBS, MD (Dermatology). Treats clinical skin conditions, allergies, eczema, and provides evidence-based hair and skin consultations.',
      isAvailable: false,
    },
    {
      name: 'Dr. Vikram Desai',
      email: 'vikram@medislot.in',
      phone: '9876543213',
      specialization: 'Orthopedics',
      consultationFee: 700,
      experience: '12+ years experience',
      about:
        'MBBS, MS (Orthopedics). Experienced in joint pain management, sports injuries, posture rehabilitation, and fracture follow-ups.',
      isAvailable: true,
    },
  ];

  await User.deleteOne({ email: 'doctor@medislot.in' });

  const insertedDoctors = [];
  for (const item of doctorsSeed) {
    const docUser = await User.findOneAndUpdate(
      { email: item.email },
      {
        name: item.name,
        email: item.email,
        password: defaultPassword,
        phone: item.phone,
        role: 'doctor',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const docProfile = await Doctor.findOneAndUpdate(
      { name: item.name },
      {
        userId: docUser._id,
        name: item.name,
        specialization: item.specialization,
        consultationFee: item.consultationFee,
        phone: item.phone,
        experience: item.experience,
        about: item.about,
        isAvailable: item.isAvailable,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    insertedDoctors.push(docProfile);
  }

  await User.findOneAndUpdate(
    { email: 'admin@medislot.in' },
    {
      name: 'Clinic Admin',
      email: 'admin@medislot.in',
      password: defaultPassword,
      phone: '9876543200',
      role: 'admin',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await User.findOneAndUpdate(
    { email: 'patient@medislot.in' },
    {
      name: 'Aarav Mehta',
      email: 'patient@medislot.in',
      password: defaultPassword,
      phone: '9123456789',
      role: 'patient',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log(`[SEED] Created ${insertedDoctors.length} doctors and linked User accounts (password: 123456).`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[SEED] Failed:', err);
  process.exit(1);
});
