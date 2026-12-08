const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');
const Appointment = require('./models/Appointment');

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

    const doctorDocs = [];
    for (const docData of SEED_DOCTORS) {
      const doc = await Doctor.findOneAndUpdate(
        { name: docData.name },
        { $set: docData },
        { upsert: true, new: true, runValidators: true }
      );
      doctorDocs.push(doc);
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
    const primaryPatient = await User.findOneAndUpdate(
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

    const adminPassword = await bcrypt.hash('Admin@123', 10);
    await User.findOneAndUpdate(
      { email: 'admin@medislot.com' },
      {
        $set: {
          name: 'Clinic Admin',
          email: 'admin@medislot.com',
          password: adminPassword,
          phone: '9000000000',
          role: 'admin',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    const existingAppointments = await Appointment.countDocuments();
    if (existingAppointments === 0) {
      const now = new Date();
      const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
      const tomorrowUtc = new Date(todayUtc.getTime() + 86400000);
      const dayAfterUtc = new Date(todayUtc.getTime() + 2 * 86400000);

      await Appointment.insertMany([
        {
          appointmentNo: 'MS20261208001',
          patientId: primaryPatient._id,
          doctorId: doctorDocs[0]._id,
          date: tomorrowUtc,
          timeSlot: '09:30',
          visitType: 'video',
          fee: Math.round(doctorDocs[0].consultationFee * 0.8),
          status: 'booked',
        },
        {
          appointmentNo: 'MS20261208002',
          patientId: primaryPatient._id,
          doctorId: doctorDocs[1]._id,
          date: dayAfterUtc,
          timeSlot: '11:00',
          visitType: 'in-person',
          fee: doctorDocs[1].consultationFee,
          status: 'checked-in',
        },
        {
          appointmentNo: 'MS20261208003',
          patientId: primaryPatient._id,
          doctorId: doctorDocs[2]._id,
          date: todayUtc,
          timeSlot: '10:30',
          visitType: 'video',
          fee: Math.round(doctorDocs[2].consultationFee * 0.8),
          status: 'completed',
        },
      ]);
      console.log('[SEED] Inserted 3 sample appointments for Aarav Patel.');
    }

    console.log('[SEED] Upserted demo accounts:');
    console.log('       Doctor  -> doctor@medislot.com / Doctor@123 (role: doctor)');
    console.log('       Patient -> patient@medislot.com / Patient@123 (role: patient)');
    console.log('       Patient -> riya@medislot.com / Patient@123 (role: patient)');
    console.log('       Admin   -> admin@medislot.com / Admin@123 (role: admin)');
  } catch (err) {
    console.error('[SEED] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seed();
