const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Ananya Mehta',
    specialization: 'Cardiology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Desai',
    specialization: 'Orthopedics',
    consultationFee: 750,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Dermatology',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Rajesh Kulkarni',
    specialization: 'Neurology',
    consultationFee: 900,
    isAvailable: false,
  },
];

async function seed() {
  try {
    await connectDB();

    for (const docData of SEED_DOCTORS) {
      await Doctor.findOneAndUpdate(
        { name: docData.name },
        { $set: docData },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`[SEED] Upserted ${SEED_DOCTORS.length} doctors (including 1 unavailable).`);

    const doctorPassword = await bcrypt.hash('Doctor@123', 10);
    await User.findOneAndUpdate(
      { email: 'doctor@medislot.com' },
      {
        $set: {
          name: 'Dr. Ananya Mehta',
          email: 'doctor@medislot.com',
          password: doctorPassword,
          phone: '9876543210',
          role: 'doctor',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    const patientPassword = await bcrypt.hash('Patient@123', 10);
    await User.findOneAndUpdate(
      { email: 'patient@medislot.com' },
      {
        $set: {
          name: 'Aarav Patel',
          email: 'patient@medislot.com',
          password: patientPassword,
          phone: '9123456789',
          role: 'patient',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    await User.findOneAndUpdate(
      { email: 'riya@medislot.com' },
      {
        $set: {
          name: 'Riya Sharma',
          email: 'riya@medislot.com',
          password: patientPassword,
          phone: '9988776655',
          role: 'patient',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    console.log('[SEED] Upserted demo accounts:');
    console.log('       Doctor  -> doctor@medislot.com / Doctor@123 (role: doctor)');
    console.log('       Patient -> patient@medislot.com / Patient@123 (role: patient)');
    console.log('       Patient -> riya@medislot.com / Patient@123 (role: patient)');
  } catch (err) {
    console.error('[SEED] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seed();
