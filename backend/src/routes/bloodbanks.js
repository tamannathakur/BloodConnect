const express = require('express');
const router = express.Router();
const BloodBank = require('../models/BloodBank');
const BloodRequest = require('../models/BloodRequest');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { getDistanceKm } = require('../utils/geo');

// GET /api/bloodbanks — all blood banks
router.get('/', async (req, res) => {
  try {
    const banks = await BloodBank.find({
      $or: [{ status: 'approved' }, { verified: true }],
    });
    res.json(banks);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// GET /api/bloodbanks/nearby
router.get('/nearby', async (req, res) => {
  let { lat, lng, radius = 10 } = req.query;
  if (lat == null || lng == null) return res.status(400).json({ msg: 'lat and lng required' });
  lat = parseFloat(lat);
  lng = parseFloat(lng);
  radius = parseFloat(radius);
  if (Number.isNaN(lat) || Number.isNaN(lng) || Number.isNaN(radius)) {
    return res.status(400).json({ msg: 'lat, lng and radius must be numbers' });
  }
  try {
    const banks = await BloodBank.find({
      $or: [{ status: 'approved' }, { verified: true }],
    });
    const filtered = banks
      .filter((b) => b.location && b.location.lat != null && b.location.lng != null)
      .filter((b) => getDistanceKm(lat, lng, b.location.lat, b.location.lng) <= radius)
      .map((b) => {
        const obj = b.toObject();
        obj.distanceKm = Number(getDistanceKm(lat, lng, b.location.lat, b.location.lng).toFixed(2));
        return obj;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
    res.json(filtered);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// PATCH /api/bloodbanks/:id/inventory — hospital updates their blood stock
router.patch('/:id/inventory', auth, async (req, res) => {
  try {
    const bank = await BloodBank.findById(req.params.id);
    if (!bank) return res.status(404).json({ msg: 'Blood bank not found' });
    if (String(bank.hospitalUserId) !== String(req.user.id)) {
      return res.status(403).json({ msg: 'Not authorized' });
    }
    const { inventory } = req.body;
    if (!inventory || typeof inventory !== 'object') {
      return res.status(400).json({ msg: 'inventory object required' });
    }
    Object.entries(inventory).forEach(([group, qty]) => {
      bank.inventory.set(group, Number(qty) || 0);
    });
    // sync availableBloodTypes list
    bank.availableBloodTypes = [...bank.inventory.entries()]
      .filter(([, qty]) => qty > 0)
      .map(([g]) => g);
    await bank.save();
    res.json(bank);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// GET /api/bloodbanks/:id/donors — donors who accepted requests from this hospital
router.get('/:id/donors', auth, async (req, res) => {
  try {
    const bank = await BloodBank.findById(req.params.id);
    if (!bank) return res.status(404).json({ msg: 'Blood bank not found' });
    if (String(bank.hospitalUserId) !== String(req.user.id)) {
      return res.status(403).json({ msg: 'Not authorized' });
    }
    const requests = await BloodRequest.find({
      requesterId: req.user.id,
      'responses.action': 'accept',
    }).populate('responses.donorId', 'name phone bloodGroup');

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

module.exports = router;