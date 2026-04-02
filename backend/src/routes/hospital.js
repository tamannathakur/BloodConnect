const express = require('express');
const router = express.Router();
const BloodBank = require('../models/BloodBank');
const BloodRequest = require('../models/BloodRequest');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { getDistanceKm } = require('../utils/geo');

// Middleware: ensure caller is a hospital
async function requireHospital(req, res, next) {
  if (req.user.role !== 'hospital' && req.user.role !== 'bank') {
    return res.status(403).json({ msg: 'Hospital account required' });
  }
  try {
    const bank = await BloodBank.findOne({ hospitalUserId: req.user.id });
    if (!bank) return res.status(404).json({ msg: 'Hospital profile not found' });
    const accountStatus = bank.status || (bank.verified ? 'approved' : 'pending');
    if (accountStatus !== 'approved') {
      return res.status(403).json({ msg: 'Hospital account is pending approval', accountStatus });
    }
    req.hospitalBank = bank;
    next();
  } catch (err) {
    console.error(err.message);
    return res.status(500).send('Server error');
  }
}

// GET /api/hospital/profile — get hospital's BloodBank record
router.get('/profile', auth, requireHospital, async (req, res) => {
  try {
    const bank = req.hospitalBank;
    res.json(bank);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// PATCH /api/hospital/profile — update hospital info
router.patch('/profile', auth, requireHospital, async (req, res) => {
  const { name, address, phone, location } = req.body;
  try {
    const bank = await BloodBank.findOneAndUpdate(
      { hospitalUserId: req.user.id },
      { $set: { name, address, phone, location } },
      { new: true }
    );
    if (!bank) return res.status(404).json({ msg: 'Hospital profile not found' });
    res.json(bank);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// GET /api/hospital/inventory — get blood inventory
router.get('/inventory', auth, requireHospital, async (req, res) => {
  try {
    const bank = req.hospitalBank;
    res.json({ inventory: Object.fromEntries(bank.inventory || []) });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// PATCH /api/hospital/inventory — update blood inventory
router.patch('/inventory', auth, requireHospital, async (req, res) => {
  const { inventory } = req.body;
  if (!inventory || typeof inventory !== 'object') {
    return res.status(400).json({ msg: 'inventory object required' });
  }
  try {
    const bank = req.hospitalBank;
    Object.entries(inventory).forEach(([group, qty]) => {
      bank.inventory.set(group, Number(qty) || 0);
    });
    bank.availableBloodTypes = [...bank.inventory.entries()]
      .filter(([, qty]) => qty > 0)
      .map(([g]) => g);
    await bank.save();
    res.json({ inventory: Object.fromEntries(bank.inventory) });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// GET /api/hospital/requests — blood requests posted by this hospital
router.get('/requests', auth, requireHospital, async (req, res) => {
  try {
    const requests = await BloodRequest.find({ requesterId: req.user.id })
      .populate('responses.donorId', 'name phone bloodGroup')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// GET /api/hospital/donors — all donors who accepted any of this hospital's requests
router.get('/donors', auth, requireHospital, async (req, res) => {
  try {
    const requests = await BloodRequest.find({
      requesterId: req.user.id,
      'responses.action': 'accept',
    }).populate('responses.donorId', 'name phone bloodGroup email location');

    const donors = [];
    requests.forEach((r) => {
      r.responses
        .filter((resp) => resp.action === 'accept')
        .forEach((resp) => {
          donors.push({
            donor: resp.donorId,
            requestId: r._id,
            hospitalName: r.hospitalName,
            bloodGroup: r.bloodGroup,
            urgency: r.urgency,
            donationStatus: resp.donationStatus || 'accepted',
            distanceKm: (resp.donorId?.location && r.location)
              ? Number(
                getDistanceKm(
                  r.location.lat,
                  r.location.lng,
                  resp.donorId.location.lat,
                  resp.donorId.location.lng
                ).toFixed(2)
              )
              : null,
            respondedAt: resp.respondedAt,
          });
        });
    });
    res.json(donors);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// PATCH /api/hospital/requests/:requestId/donors/:donorId/status
// Update donor appointment status: arrived | completed
router.patch('/requests/:requestId/donors/:donorId/status', auth, requireHospital, async (req, res) => {
  const { status } = req.body;
  if (!['arrived', 'completed'].includes(status)) {
    return res.status(400).json({ msg: 'status must be arrived or completed' });
  }

  try {
    const request = await BloodRequest.findOne({
      _id: req.params.requestId,
      requesterId: req.user.id,
    });
    if (!request) return res.status(404).json({ msg: 'Request not found' });

    const responseIndex = request.responses.findIndex(
      (r) => String(r.donorId) === String(req.params.donorId) && r.action === 'accept'
    );
    if (responseIndex < 0) return res.status(404).json({ msg: 'Accepted donor response not found' });

    request.responses[responseIndex].donationStatus = status;
    if (status === 'completed') {
      request.status = 'closed';
    }
    await request.save();

    res.json({
      msg: 'Donation status updated',
      donationStatus: request.responses[responseIndex].donationStatus,
      requestStatus: request.status,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
