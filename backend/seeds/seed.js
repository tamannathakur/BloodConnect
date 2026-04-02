require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../src/models/User');
const BloodBank = require('../src/models/BloodBank');
const BloodRequest = require('../src/models/BloodRequest');

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const DELHI_CENTER = { lat: 28.6139, lng: 77.2090 };

function inventoryOf(seedValues = {}) {
  const inventory = {};
  BLOOD_GROUPS.forEach((group) => {
    inventory[group] = Number(seedValues[group] || 0);
  });
  return inventory;
}

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function connectDB() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI is missing in environment variables');
  }

  await mongoose.connect(mongoUri);
}

async function seedDB() {
  try {
    await connectDB();

    console.log('Clearing database...');

    await User.deleteMany({});
    await BloodBank.deleteMany({});
    await BloodRequest.deleteMany({});

    const adminEmail = String(process.env.ADMIN_EMAIL || 'admin@bloodconnect.com').toLowerCase().trim();
    const adminPasswordRaw = process.env.ADMIN_PASSWORD || 'adminpassword';
    const adminName = process.env.ADMIN_NAME || 'BloodConnect Admin';
    const adminPhone = String(process.env.ADMIN_PHONE || '+919900000000').trim();
    const seedUserPassword = process.env.SEED_USER_PASSWORD || 'password123';

    const samplePassword = await bcrypt.hash(seedUserPassword, 10);
    const adminPassword = await bcrypt.hash(adminPasswordRaw, 10);

    const demoUsers = [
      // AIIMS cluster (within ~1-2 km)
      {
        name: 'Aisha Verma',
        email: 'aisha@gmail.com',
        bloodGroup: 'O+',
        phone: '+919721997733',
        role: 'user', 
        availability: true,
        location: { lat: 28.5670, lng: 77.2095 },
        lastDonationDate: daysAgo(140),
      },
      {
        name: 'Rohan Patel',
        email: 'rohan@gmail.com',
        bloodGroup: 'O-',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5665, lng: 77.2088 },
        lastDonationDate: daysAgo(180),
      },
      {
        name: 'Meera Joshi',
        email: 'meera@gmail.com',
        bloodGroup: 'A+',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5682, lng: 77.2102 },
        lastDonationDate: daysAgo(30),
      },
      {
        name: 'Kunal Arora',
        email: 'kunal@gmail.com',
        bloodGroup: 'B+',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5690, lng: 77.2110 },
        lastDonationDate: daysAgo(120),
      },
      {
        name: 'Sana Khan',
        email: 'sana@gmail.com',
        bloodGroup: 'AB-',
        phone: '+919721997733',
        role: 'user',
        availability: false,
        location: { lat: 28.5659, lng: 77.2078 },
        lastDonationDate: daysAgo(200),
      },
      {
        name: 'Dev Malhotra',
        email: 'dev@gmail.com',
        bloodGroup: 'A-',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5687, lng: 77.2121 },
        lastDonationDate: daysAgo(150),
      },

      // Safdarjung cluster
      {
        name: 'Nidhi Sharma',
        email: 'nidhi@gmail.com',
        bloodGroup: 'A+',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5685, lng: 77.2055 },
        lastDonationDate: daysAgo(170),
      },
      {
        name: 'Rahul Batra',
        email: 'rahul@gmail.com',
        bloodGroup: 'O+',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5695, lng: 77.2060 },
        lastDonationDate: daysAgo(115),
      },
      {
        name: 'Zoya Siddiqui',
        email: 'zoya@gmail.com',
        bloodGroup: 'A-',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5700, lng: 77.2040 },
        lastDonationDate: daysAgo(45),
      },
      {
        name: 'Aman Chawla',
        email: 'aman@gmail.com',
        bloodGroup: 'B-',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5675, lng: 77.2035 },
        lastDonationDate: daysAgo(130),
      },
      {
        name: 'Isha Kapoor',
        email: 'isha@gmail.com',
        bloodGroup: 'AB+',
        phone: '+919721997733',
        role: 'user',
        availability: false,
        location: { lat: 28.5710, lng: 77.2050 },
        lastDonationDate: daysAgo(220),
      },
      {
        name: 'Tarun Dey',
        email: 'tarun@gmail.com',
        bloodGroup: 'O-',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5669, lng: 77.2067 },
        lastDonationDate: daysAgo(100),
      },

      // Max Saket cluster
      {
        name: 'Pooja Sethi',
        email: 'pooja@gmail.com',
        bloodGroup: 'B-',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5245, lng: 77.2065 },
        lastDonationDate: daysAgo(140),
      },
      {
        name: 'Gaurav Nanda',
        email: 'gaurav@gmail.com',
        bloodGroup: 'O-',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5255, lng: 77.2070 },
        lastDonationDate: daysAgo(160),
      },
      {
        name: 'Kriti Menon',
        email: 'kriti@gmail.com',
        bloodGroup: 'AB+',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5235, lng: 77.2055 },
        lastDonationDate: daysAgo(110),
      },
      {
        name: 'Manish Jain',
        email: 'manish@gmail.com',
        bloodGroup: 'A+',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5261, lng: 77.2082 },
        lastDonationDate: daysAgo(50),
      },
      {
        name: 'Heena Bansal',
        email: 'heena@gmail.com',
        bloodGroup: 'B+',
        phone: '+919721997733',
        role: 'user',
        availability: false,
        location: { lat: 28.5229, lng: 77.2048 },
        lastDonationDate: daysAgo(190),
      },
      {
        name: 'Yash Taneja',
        email: 'yash@gmail.com',
        bloodGroup: 'O+',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5240, lng: 77.2088 },
        lastDonationDate: daysAgo(125),
      },

      // Far-away cluster (outside 3 km from demo hospitals)
      {
        name: 'Farah Ali',
        email: 'farah@gmail.com',
        bloodGroup: 'O+',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.6100, lng: 77.3000 },
        lastDonationDate: daysAgo(180),
      },
      {
        name: 'Lakshya Singh',
        email: 'lakshya@gmail.com',
        bloodGroup: 'A+',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.6400, lng: 77.3500 },
        lastDonationDate: daysAgo(210),
      },
      {
        name: 'Omkar Rao',
        email: 'omkar@gmail.com',
        bloodGroup: 'B-',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.5000, lng: 77.1000 },
        lastDonationDate: daysAgo(155),
      },
      {
        name: 'Ritu Das',
        email: 'ritu@gmail.com',
        bloodGroup: 'AB-',
        phone: '+919721997733',
        role: 'user',
        availability: false,
        location: { lat: 28.4900, lng: 77.0800 },
        lastDonationDate: daysAgo(250),
      },
      {
        name: 'Naveen Gill',
        email: 'naveen@gmail.com',
        bloodGroup: 'O-',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.6500, lng: 77.3600 },
        lastDonationDate: daysAgo(20),
      },
      {
        name: 'Priti Ghosh',
        email: 'priti@gmail.com',
        bloodGroup: 'A-',
        phone: '+919721997733',
        role: 'user',
        availability: true,
        location: { lat: 28.6050, lng: 77.2900 },
        lastDonationDate: daysAgo(145),
      },
    ];

    const hospitalUsers = [
      {
        name: 'AIIMS Staff',
        email: 'staff.aiims@demo.com',
        phone: '+919900000008',
        role: 'hospital',
        availability: false,
        location: { lat: 28.5672, lng: 77.2100 },
      },
      {
        name: 'Safdarjung Staff',
        email: 'staff.safdarjung@demo.com',
        phone: '+919900000009',
        role: 'hospital',
        availability: false,
        location: { lat: 28.5689, lng: 77.2050 },
      },
      {
        name: 'Max Saket Staff',
        email: 'staff.max@demo.com',
        phone: '+919900000010',
        role: 'hospital',
        availability: false,
        location: { lat: 28.5245, lng: 77.2066 },
      },
      {
        name: 'Apollo Sarita Vihar Staff',
        email: 'staff.apollo@demo.com',
        phone: '+919900000011',
        role: 'hospital',
        availability: false,
        location: { lat: 28.5355, lng: 77.2880 },
      },
      {
        name: 'Fortis Vasant Kunj Staff',
        email: 'staff.fortis@demo.com',
        phone: '+919900000012',
        role: 'hospital',
        availability: false,
        location: { lat: 28.5204, lng: 77.1550 },
      },
    ];

    const users = await User.insertMany([
      {
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        phone: adminPhone,
        location: DELHI_CENTER,
        availability: false,
      },
      ...hospitalUsers.map((u) => ({ ...u, password: samplePassword })),
      ...demoUsers.map((u) => ({ ...u, password: samplePassword })),
    ]);

    const userByEmail = new Map(users.map((user) => [user.email, user]));

    const bloodBanks = await BloodBank.insertMany([
      {
        hospitalUserId: userByEmail.get('staff.aiims@demo.com')._id,
        name: 'AIIMS Delhi',
        email: 'aiims@demo-hospital.com',
        phone: '+919800000001',
        address: 'Ansari Nagar, New Delhi',
        licenseNumber: 'AIIMS-DEL-001',
        status: 'approved',
        verified: true,
        location: { lat: 28.5672, lng: 77.2100 },
        availableBloodTypes: ['A+', 'A-', 'B+', 'AB+', 'O+', 'O-'],
        inventory: inventoryOf({
          'A+': 10,
          'A-': 2,
          'B+': 6,
          'B-': 1,
          'AB+': 3,
          'AB-': 1,
          'O+': 12,
          'O-': 3,
        }),
      },
      {
        hospitalUserId: userByEmail.get('staff.safdarjung@demo.com')._id,
        name: 'Safdarjung Hospital',
        email: 'safdarjung@demo-hospital.com',
        phone: '+919800000002',
        address: 'Safdarjung Enclave, New Delhi',
        licenseNumber: 'SFD-DEL-002',
        status: 'approved',
        verified: true,
        location: { lat: 28.5689, lng: 77.2050 },
        availableBloodTypes: ['A+', 'B+', 'AB+', 'O+'],
        inventory: inventoryOf({
          'A+': 5,
          'A-': 1,
          'B+': 5,
          'AB+': 2,
          'O+': 8,
          'O-': 1,
        }),
      },
      {
        hospitalUserId: userByEmail.get('staff.max@demo.com')._id,
        name: 'Max Hospital Saket',
        email: 'max@demo-hospital.com',
        phone: '+919800000003',
        address: 'Saket, New Delhi',
        licenseNumber: 'MAX-DEL-003',
        status: 'approved',
        verified: true,
        location: { lat: 28.5245, lng: 77.2066 },
        availableBloodTypes: ['B-', 'O-', 'O+', 'A+'],
        inventory: inventoryOf({
          'B-': 3,
          'O-': 4,
          'A+': 3,
          'O+': 4,
        }),
      },
      {
        hospitalUserId: userByEmail.get('staff.apollo@demo.com')._id,
        name: 'Apollo Hospital Sarita Vihar',
        email: 'apollo@demo-hospital.com',
        phone: '+919800000004',
        address: 'Sarita Vihar, New Delhi',
        licenseNumber: 'APL-DEL-004',
        status: 'pending',
        verified: false,
        location: { lat: 28.5355, lng: 77.2880 },
        availableBloodTypes: ['B+', 'O+', 'AB+'],
        inventory: inventoryOf({
          'B+': 2,
          'O+': 2,
          'AB+': 1,
        }),
      },
      {
        hospitalUserId: userByEmail.get('staff.fortis@demo.com')._id,
        name: 'Fortis Hospital Vasant Kunj',
        email: 'fortis@demo-hospital.com',
        phone: '+919800000005',
        address: 'Vasant Kunj, New Delhi',
        licenseNumber: 'FRT-DEL-005',
        status: 'rejected',
        verified: false,
        location: { lat: 28.5204, lng: 77.1550 },
        availableBloodTypes: ['A+', 'O+'],
        inventory: inventoryOf({
          'A+': 1,
          'O+': 1,
        }),
      },
    ]);

    const bankByName = new Map(bloodBanks.map((bank) => [bank.name, bank]));

    const requests = await BloodRequest.insertMany([
      {
        requesterId: userByEmail.get('staff.aiims@demo.com')._id,
        hospitalId: bankByName.get('AIIMS Delhi')._id,
        hospitalName: 'AIIMS Delhi',
        bloodGroup: 'O+',
        unitsNeeded: 2,
        urgency: 'critical',
        location: { lat: 28.5674, lng: 77.2098 },
        notifiedDonorIds: [
          userByEmail.get('aisha@gmail.com')._id,
          userByEmail.get('rohan@gmail.com')._id,
        ],
        responses: [],
        status: 'open',
        createdAt: new Date('2026-03-14T08:30:00Z'),
      },
      {
        requesterId: userByEmail.get('staff.safdarjung@demo.com')._id,
        hospitalId: bankByName.get('Safdarjung Hospital')._id,
        hospitalName: 'Safdarjung Hospital',
        bloodGroup: 'A+',
        unitsNeeded: 1,
        urgency: 'urgent',
        location: { lat: 28.5689, lng: 77.2050 },
        notifiedDonorIds: [
          userByEmail.get('nidhi@gmail.com')._id,
          userByEmail.get('rahul@gmail.com')._id,
          userByEmail.get('tarun@gmail.com')._id,
        ],
        responses: [
          {
            donorId: userByEmail.get('nidhi@gmail.com')._id,
            action: 'accept',
            donationStatus: 'accepted',
            respondedAt: new Date('2026-03-13T12:20:00Z'),
          },
        ],
        status: 'matched',
        createdAt: new Date('2026-03-13T11:55:00Z'),
      },
      {
        requesterId: userByEmail.get('staff.max@demo.com')._id,
        hospitalId: bankByName.get('Max Hospital Saket')._id,
        hospitalName: 'Max Hospital Saket',
        bloodGroup: 'B-',
        unitsNeeded: 3,
        urgency: 'normal',
        location: { lat: 28.5247, lng: 77.2067 },
        notifiedDonorIds: [
          userByEmail.get('pooja@gmail.com')._id,
          userByEmail.get('gaurav@gmail.com')._id,
        ],
        responses: [],
        status: 'open',
        createdAt: new Date('2026-03-14T09:15:00Z'),
      },
      {
        requesterId: userByEmail.get('staff.aiims@demo.com')._id,
        hospitalId: bankByName.get('AIIMS Delhi')._id,
        hospitalName: 'AIIMS Delhi',
        bloodGroup: 'AB+',
        unitsNeeded: 1,
        urgency: 'urgent',
        location: { lat: 28.5673, lng: 77.2101 },
        notifiedDonorIds: [
          userByEmail.get('dev@gmail.com')._id,
          userByEmail.get('kunal@gmail.com')._id,
        ],
        responses: [
          {
            donorId: userByEmail.get('dev@gmail.com')._id,
            action: 'accept',
            donationStatus: 'completed',
            respondedAt: new Date('2026-03-10T18:05:00Z'),
          },
        ],
        status: 'closed',
        createdAt: new Date('2026-03-10T17:15:00Z'),
      },
    ]);

    await User.findByIdAndUpdate(userByEmail.get('nidhi@gmail.com')._id, {
      $set: { lastDonationDate: new Date('2026-03-13T12:20:00Z') },
      $push: {
        donationHistory: {
          requestId: requests[1]._id,
          date: new Date('2026-03-13T12:20:00Z'),
        },
      },
    });

    await User.findByIdAndUpdate(userByEmail.get('dev@gmail.com')._id, {
      $set: { lastDonationDate: new Date('2026-03-10T18:05:00Z') },
      $push: {
        donationHistory: {
          requestId: requests[3]._id,
          date: new Date('2026-03-10T18:05:00Z'),
        },
      },
    });

    console.log(`Seeded users: ${users.length}`);
    console.log(`Seeded blood banks: ${bloodBanks.length}`);
    console.log(`Seeded blood requests: ${requests.length}`);
    console.log(`Demo account password (non-admin): ${seedUserPassword}`);
    console.log(`Admin account: ${adminEmail}`);

    console.log('Database seeded successfully!');
    await mongoose.connection.close();
    process.exit(0);

  } catch (err) {
    console.error(err);
    try {
      await mongoose.connection.close();
    } catch (_e) {
      // ignore close errors
    }
    process.exit(1);
  }
}

seedDB();