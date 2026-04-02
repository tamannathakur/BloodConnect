const bcrypt = require('bcryptjs');
const User = require('../models/User');

async function seedAdminIfConfigured() {
  const email = String(process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || 'Platform Admin';
  const phone = String(process.env.ADMIN_PHONE || '+910000000000').trim();
  const fallbackLat = Number(process.env.ADMIN_LOCATION_LAT);
  const fallbackLng = Number(process.env.ADMIN_LOCATION_LNG);
  const location = {
    lat: Number.isFinite(fallbackLat) ? fallbackLat : 28.6139,
    lng: Number.isFinite(fallbackLng) ? fallbackLng : 77.209,
  };

  if (!email || !password) {
    console.log('Admin seed skipped (set ADMIN_EMAIL and ADMIN_PASSWORD to enable).');
    return;
  }

  const existing = await User.findOne({ email });
  if (existing) {
    let changed = false;

    if (existing.role !== 'admin') {
      existing.role = 'admin';
      changed = true;
    }
    if (!existing.phone) {
      existing.phone = phone;
      changed = true;
    }
    if (!existing.location || existing.location.lat == null || existing.location.lng == null) {
      existing.location = location;
      changed = true;
    }

    if (changed) {
      await existing.save();
      console.log(`Existing user promoted to admin: ${email}`);
    } else {
      console.log(`Admin account already exists: ${email}`);
    }
    return;
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  await User.create({
    name,
    email,
    password: hashedPassword,
    role: 'admin',
    phone,
    location,
    availability: false,
  });

  console.log(`Admin account created: ${email}`);
}

module.exports = { seedAdminIfConfigured };
