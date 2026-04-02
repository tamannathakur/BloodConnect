const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const BloodBank = require('../models/BloodBank');
const auth = require('../middleware/auth');

function signToken(userId, role) {
  return new Promise((resolve, reject) => {
    jwt.sign(
      { user: { id: userId, role } },
      process.env.JWT_SECRET,
      { expiresIn: '7d' },
      (err, token) => (err ? reject(err) : resolve(token))
    );
  });
}

// POST api/auth/register
router.post('/register', async (req, res) => {
  const {
    name,
    email,
    password,
    bloodGroup,
    phone,
    role,
    location,
    hospitalName,
    address,
    licenseNumber,
    verificationDetails,
  } = req.body;
  try {
    const normalizedEmail = String(email || '').toLowerCase().trim();
    const normalizedBloodGroup = bloodGroup ? String(bloodGroup).toUpperCase().trim() : undefined;

    if (role === 'admin') {
      return res.status(403).json({ msg: 'Admin accounts are provisioned by system setup only' });
    }

    const userRole = (role === 'hospital') ? 'hospital' : 'user';

    if (!name || !normalizedEmail || !password || !phone) {
      return res.status(400).json({ msg: 'name, email, phone and password are required' });
    }

    if (!location || location.lat == null || location.lng == null) {
      return res.status(400).json({ msg: 'location with lat/lng is required' });
    }

    if (userRole === 'user' && !normalizedBloodGroup) {
      return res.status(400).json({ msg: 'bloodGroup is required for donor/requester registration' });
    }

    if (userRole === 'hospital' && (!hospitalName || !address || !(licenseNumber || verificationDetails))) {
      return res.status(400).json({
        msg: 'hospitalName, address and licenseNumber are required for hospital registration',
      });
    }

    let user = await User.findOne({ email: normalizedEmail });
    if (user) return res.status(400).json({ msg: 'User already exists' });

    user = new User({
      name,
      email: normalizedEmail,
      password,
      bloodGroup: normalizedBloodGroup,
      phone,
      role: userRole,
      location,
    });
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    await user.save();

    // create BloodBank record for hospital accounts (approval required)
    if (userRole === 'hospital') {
      await new BloodBank({
        hospitalUserId: user._id,
        name: hospitalName || name,
        email: normalizedEmail,
        address,
        phone,
        licenseNumber: licenseNumber || verificationDetails,
        status: 'pending',
        location,
      }).save();

      return res.status(201).json({
        msg: 'Hospital account created and pending approval',
        role: 'hospital',
        accountStatus: 'pending',
        user: {
          id: user.id,
          name: user.name,
          role: userRole,
          email: user.email,
        },
      });
    }

    const token = await signToken(user.id, userRole);
    res.json({
      token,
      role: userRole,
      accountStatus: 'approved',
      user: { id: user.id, name: user.name, role: userRole, bloodGroup: user.bloodGroup, email: user.email },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// POST api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) return res.status(400).json({ msg: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: 'Invalid credentials' });

    if (user.role === 'hospital') {
      const bank = await BloodBank.findOne({ hospitalUserId: user._id });
      if (!bank) {
        return res.status(403).json({ msg: 'Hospital profile not found', role: 'hospital' });
      }
      const accountStatus = bank.status || (bank.verified ? 'approved' : 'pending');
      if (accountStatus !== 'approved') {
        return res.status(403).json({
          msg: 'Your hospital registration is under review by the administrator.',
          role: 'hospital',
          accountStatus,
        });
      }
    }

    const token = await signToken(user.id, user.role);
    res.json({
      token,
      role: user.role,
      accountStatus: user.role === 'hospital' ? 'approved' : 'approved',
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        bloodGroup: user.bloodGroup,
        email: user.email,
      },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// GET api/auth/user
router.get('/user', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// PATCH api/auth/user
router.patch('/user', auth, async (req, res) => {
  const { name, phone, bloodGroup, availability, lastDonationDate, location } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;
  if (bloodGroup !== undefined) updates.bloodGroup = String(bloodGroup).toUpperCase().trim();
  if (availability !== undefined) updates.availability = availability;
  if (lastDonationDate !== undefined) updates.lastDonationDate = lastDonationDate;
  if (location !== undefined) updates.location = location;
  try {
    const user = await User.findByIdAndUpdate(req.user.id, { $set: updates }, { new: true }).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// PATCH api/auth/push-token
router.patch('/push-token', auth, async (req, res) => {
  const { pushToken } = req.body;
  if (!pushToken) return res.status(400).json({ msg: 'pushToken required' });
  try {
    await User.findByIdAndUpdate(req.user.id, { $set: { pushToken } });
    res.json({ msg: 'Push token updated' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;