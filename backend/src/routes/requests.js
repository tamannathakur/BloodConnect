const express = require('express');
const router = express.Router();
const BloodRequest = require('../models/BloodRequest');
const BloodBank = require('../models/BloodBank');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { getDistanceKm } = require('../utils/geo');
const { canDonateTo, isEligibleByDonationGap, normalizeBloodGroup } = require('../utils/blood');
const {
  sendExpoPushNotifications,
  sendWhatsAppNotifications,
  buildNearbyRequestPush,
  buildNearbyRequestWhatsApp,
} = require('../utils/notifications');

const DEFAULT_MATCH_RADIUS_KM = 3;

function normalizeUrgency(rawUrgency) {
  const value = String(rawUrgency || '').toLowerCase();
  if (value === 'high') return 'critical';
  if (value === 'medium') return 'urgent';
  if (value === 'low') return 'normal';
  if (['normal', 'urgent', 'critical'].includes(value)) return value;
  return 'urgent';
}

// GET /api/requests/mine — requests created by current user (must be before /:id)
router.get('/mine', auth, async (req, res) => {
  try {
    const requests = await BloodRequest.find({ requesterId: req.user.id }).sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route POST api/requests
// @desc Create blood request and notify nearby donors
// @access Private
router.post('/', auth, async (req, res) => {
  try {
    const { bloodGroup, unitsNeeded, hospitalId, urgency, location } = req.body;

    if (!bloodGroup || !unitsNeeded || !hospitalId) {
      return res.status(400).json({ msg: 'bloodGroup, unitsNeeded and hospitalId are required' });
    }

    const hospital = await BloodBank.findById(hospitalId);
    if (!hospital) {
      return res.status(400).json({ msg: 'Invalid hospital selection' });
    }
    const isApprovedHospital = hospital.status === 'approved';
    if (!isApprovedHospital) {
      return res.status(400).json({ msg: 'Invalid hospital selection' });
    }

    let resolvedLocation = location;
    if (!resolvedLocation || resolvedLocation.lat == null || resolvedLocation.lng == null) {
      const requester = await User.findById(req.user.id);
      if (requester?.location?.lat != null && requester?.location?.lng != null) {
        resolvedLocation = requester.location;
      }
    }

    if ((!resolvedLocation || resolvedLocation.lat == null || resolvedLocation.lng == null)
      && hospital.location?.lat != null
      && hospital.location?.lng != null) {
      resolvedLocation = hospital.location;
    }

    if (!resolvedLocation || resolvedLocation.lat == null || resolvedLocation.lng == null) {
      return res.status(400).json({ msg: 'location is required for hyperlocal matching' });
    }

    const reqData = new BloodRequest({
      requesterId: req.user.id,
      hospitalId: hospital._id,
      bloodGroup: normalizeBloodGroup(bloodGroup),
      unitsNeeded,
      hospitalName: hospital.name,
      urgency: normalizeUrgency(urgency),
      location: resolvedLocation,
    });
    const saved = await reqData.save();

    // match donors (role 'user' or legacy 'donor')
    const donors = await User.find({ role: { $in: ['user', 'donor'] }, availability: true });
    const radius = DEFAULT_MATCH_RADIUS_KM;
    const alreadyNotifiedSet = new Set((saved.notifiedDonorIds || []).map((id) => String(id)));
    const declinedSet = new Set(
      (saved.responses || [])
        .filter((r) => r.action === 'decline')
        .map((r) => String(r.donorId))
    );

    const matchedDonorEntries = donors
      .filter((donor) => String(donor._id) !== String(req.user.id))
      .filter((donor) => !alreadyNotifiedSet.has(String(donor._id)))
      .filter((donor) => !declinedSet.has(String(donor._id)))
      .filter((donor) => canDonateTo(donor.bloodGroup, saved.bloodGroup))
      .filter((donor) => isEligibleByDonationGap(donor.lastDonationDate))
      .map((donor) => {
        if (!donor.location || donor.location.lat == null || donor.location.lng == null) return null;
        const distanceKm = getDistanceKm(
          saved.location.lat,
          saved.location.lng,
          donor.location.lat,
          donor.location.lng
        );
        if (distanceKm > radius) return null;
        return { donor, distanceKm };
      })
      .filter(Boolean);

    const newlyNotifiedIds = matchedDonorEntries.map((entry) => entry.donor._id);
    saved.notifiedDonorIds = Array.from(
      new Set([...(saved.notifiedDonorIds || []).map((id) => String(id)), ...newlyNotifiedIds.map((id) => String(id))])
    );
    if (matchedDonorEntries.length > 0) {
      saved.status = 'matched';
    }
    await saved.save();

    console.log(`Matched ${matchedDonorEntries.length} donors for request ${saved.id}`);

    const pushMessages = matchedDonorEntries
      .map((entry) => {
        return buildNearbyRequestPush(entry.donor, saved, entry.distanceKm);
      })
      .filter(Boolean);

    const whatsappMessages = matchedDonorEntries
      .map((entry) => buildNearbyRequestWhatsApp(entry.donor, saved, entry.distanceKm))
      .filter(Boolean);

    const pushSummary = pushMessages.length > 0
      ? await sendExpoPushNotifications(pushMessages).catch((err) => {
        console.error('Push notification send failed:', err.message);
        return { sent: 0, error: err.message };
      })
      : { sent: 0 };

    const whatsappSummary = await sendWhatsAppNotifications(whatsappMessages);

    res.json({
      request: saved,
      selectedHospital: {
        id: hospital._id,
        name: hospital.name,
        address: hospital.address,
      },
      matchingRadiusKm: radius,
      matchedDonorsCount: matchedDonorEntries.length,
      matchedDonors: matchedDonorEntries.map((entry) => ({
        id: entry.donor._id,
        name: entry.donor.name,
        bloodGroup: entry.donor.bloodGroup,
        phone: entry.donor.phone,
        distanceKm: Number(entry.distanceKm.toFixed(2)),
      })),
      notifications: {
        push: pushSummary,
        whatsapp: whatsappSummary,
      },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route GET api/requests/nearby
// @desc Find requests near a location
// @access Private
router.get('/nearby', auth, async (req, res) => {
  let { lat, lng, radius = DEFAULT_MATCH_RADIUS_KM } = req.query;
  if (!lat || !lng) {
    return res.status(400).json({ msg: 'lat and lng required' });
  }
  lat = parseFloat(lat);
  lng = parseFloat(lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ msg: 'lat and lng must be valid numbers' });
  }
  radius = parseFloat(radius);
  if (!Number.isFinite(radius) || radius <= 0) {
    radius = DEFAULT_MATCH_RADIUS_KM;
  }
  try {
    const requests = await BloodRequest.find({ status: { $ne: 'closed' } }).sort({ createdAt: -1 });
    const nearby = requests
      .filter((r) => {
      if (!r.location || r.location.lat == null || r.location.lng == null) return false;
      const dist = getDistanceKm(lat, lng, r.location.lat, r.location.lng);
      return dist <= radius;
      })
      .map((r) => {
        const requestObj = r.toObject();
        requestObj.distanceKm = Number(
          getDistanceKm(lat, lng, r.location.lat, r.location.lng).toFixed(2)
        );
        return requestObj;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);

    res.json(nearby);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route GET api/requests
// @desc Get all requests
// @access Private
router.get('/', auth, async (req, res) => {
  try {
    const requests = await BloodRequest.find().sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route PATCH api/requests/:id/respond
// @desc Donor responds (accept/decline) to a blood request
// @access Private
router.patch('/:id/respond', auth, async (req, res) => {
  const { action } = req.body;
  if (req.user.role === 'hospital' || req.user.role === 'bank') {
    return res.status(403).json({ msg: 'Hospital accounts cannot respond as donors' });
  }
  if (!['accept', 'decline'].includes(action)) {
    return res.status(400).json({ msg: 'action must be accept or decline' });
  }
  try {
    const bloodRequest = await BloodRequest.findById(req.params.id);
    if (!bloodRequest) return res.status(404).json({ msg: 'Request not found' });

    const alreadyResponded = bloodRequest.responses.some(
      (r) => String(r.donorId) === String(req.user.id)
    );
    if (alreadyResponded) return res.status(400).json({ msg: 'Already responded to this request' });

    bloodRequest.responses.push({
      donorId: req.user.id,
      action,
      donationStatus: action === 'accept' ? 'accepted' : undefined,
    });
    if (action === 'accept') {
      bloodRequest.status = 'matched';
      // Record in donor history
      await User.findByIdAndUpdate(req.user.id, {
        $push: { donationHistory: { requestId: bloodRequest._id, date: new Date() } },
        $set: { lastDonationDate: new Date() },
      });
    }
    await bloodRequest.save();
    res.json({ msg: `Response recorded: ${action}`, status: bloodRequest.status });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route GET api/requests/:id
// @desc Get single request with donor responses
// @access Private
router.get('/:id', auth, async (req, res) => {
  try {
    const request = await BloodRequest.findById(req.params.id)
      .populate('responses.donorId', 'name phone bloodGroup');
    if (!request) return res.status(404).json({ msg: 'Request not found' });
    res.json(request);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;