const express = require('express');
const router = express.Router();
const BloodBank = require('../models/BloodBank');

// GET /api/hospitals/approved
// Return approved partner hospitals for request creation dropdowns.
router.get('/approved', async (_req, res) => {
  try {
    const hospitals = await BloodBank.find(
      { status: 'approved' },
      { name: 1, address: 1, location: 1, phone: 1 }
    ).sort({ name: 1 });

    res.json(hospitals);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
