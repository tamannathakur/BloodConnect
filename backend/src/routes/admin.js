const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const BloodBank = require('../models/BloodBank');

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ msg: 'Access denied. Admin role required.' });
  }
  next();
}

function mapHospital(bank) {
  return {
    id: bank._id,
    name: bank.name,
    email: bank.email,
    phone: bank.phone,
    address: bank.address,
    licenseNumber: bank.licenseNumber,
    status: bank.status,
    createdAt: bank.createdAt,
    location: bank.location,
    hospitalUserId: bank.hospitalUserId,
  };
}

// GET /api/admin/hospitals/pending
router.get('/hospitals/pending', auth, requireAdmin, async (_req, res) => {
  try {
    const hospitals = await BloodBank.find({ status: 'pending' }).sort({ createdAt: -1 });
    res.json(hospitals.map(mapHospital));
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// GET /api/admin/hospitals?status=pending|approved|rejected
router.get('/hospitals', auth, requireAdmin, async (req, res) => {
  const { status } = req.query;
  const query = {};
  if (status) {
    const allowed = ['pending', 'approved', 'rejected'];
    if (!allowed.includes(String(status))) {
      return res.status(400).json({ msg: 'Invalid status filter' });
    }
    query.status = status;
  }

  try {
    const hospitals = await BloodBank.find(query).sort({ createdAt: -1 });
    res.json(hospitals.map(mapHospital));
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// PATCH /api/admin/hospitals/:hospitalId/approve
router.patch('/hospitals/:hospitalId/approve', auth, requireAdmin, async (req, res) => {
  try {
    const hospital = await BloodBank.findByIdAndUpdate(
      req.params.hospitalId,
      { $set: { status: 'approved', verified: true } },
      { new: true }
    );
    if (!hospital) return res.status(404).json({ msg: 'Hospital not found' });

    res.json({ msg: 'Hospital approved', hospital: mapHospital(hospital) });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// PATCH /api/admin/hospitals/:hospitalId/reject
router.patch('/hospitals/:hospitalId/reject', auth, requireAdmin, async (req, res) => {
  try {
    const hospital = await BloodBank.findByIdAndUpdate(
      req.params.hospitalId,
      { $set: { status: 'rejected', verified: false } },
      { new: true }
    );
    if (!hospital) return res.status(404).json({ msg: 'Hospital not found' });

    res.json({ msg: 'Hospital rejected', hospital: mapHospital(hospital) });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
