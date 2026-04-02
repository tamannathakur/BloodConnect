const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');
const { getDistanceKm } = require('../utils/geo');
const { canDonateTo, isEligibleByDonationGap, normalizeBloodGroup } = require('../utils/blood');

const DEFAULT_DONOR_RADIUS_KM = 3;

// @route GET api/donors
// @desc Get all donors
// @access Private
router.get('/', auth, async (req, res) => {
  try {
    const donors = await User.find({ role: { $in: ['user', 'donor'] }, availability: true }).select('-password');
    res.json(donors);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route GET api/donors/nearby
// @desc Find nearby eligible donors by blood group and location
// @access Private
router.get('/nearby', auth, async (req, res) => {
  let { lat, lng, bloodGroup, radius = DEFAULT_DONOR_RADIUS_KM } = req.query;
  if (!lat || !lng || !bloodGroup) {
    return res.status(400).json({ msg: 'lat, lng and bloodGroup required' });
  }
  lat = parseFloat(lat);
  lng = parseFloat(lng);
  radius = parseFloat(radius);
  if (!Number.isFinite(radius) || radius <= 0) {
    radius = DEFAULT_DONOR_RADIUS_KM;
  }
  try {
    const recipientGroup = normalizeBloodGroup(bloodGroup);
    const donors = await User.find({ role: { $in: ['user', 'donor'] }, availability: true });
    const filtered = donors
      .filter((d) => canDonateTo(d.bloodGroup, recipientGroup))
      .filter((d) => {
        if (!d.location || d.location.lat == null || d.location.lng == null) return false;
        if (!isEligibleByDonationGap(d.lastDonationDate)) return false;
        const dist = getDistanceKm(lat, lng, d.location.lat, d.location.lng);
        return dist <= radius;
      })
      .map((d) => {
        const donorObj = d.toObject();
        donorObj.distanceKm = Number(getDistanceKm(lat, lng, d.location.lat, d.location.lng).toFixed(2));
        return donorObj;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
    res.json(filtered);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;