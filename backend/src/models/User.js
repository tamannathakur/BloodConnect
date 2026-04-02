const mongoose = require('mongoose');

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const DONOR_CAPABLE_ROLES = ['user', 'donor', 'requester'];

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  bloodGroup: {
    type: String,
    enum: BLOOD_GROUPS,
    uppercase: true,
    trim: true,
    required() {
      return DONOR_CAPABLE_ROLES.includes(this.role);
    },
  },
  phone: { type: String, required: true, trim: true },
  location: {
    lat: { type: Number, required: true, index: true, min: -90, max: 90 },
    lng: { type: Number, required: true, index: true, min: -180, max: 180 },
  },
  lastDonationDate: Date,
  donationHistory: [{
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest', required: true },
    date: { type: Date, required: true, default: Date.now },
  }],
  availability: { type: Boolean, default: true },
  role: { type: String, enum: ['user', 'hospital', 'admin', 'donor', 'requester', 'bank'], default: 'user' },
  pushToken: { type: String, trim: true },
  createdAt: { type: Date, default: Date.now },
});

UserSchema.index({ 'location.lat': 1, 'location.lng': 1 });

module.exports = mongoose.model('User', UserSchema);
