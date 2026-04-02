const mongoose = require('mongoose');

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const BloodRequestSchema = new mongoose.Schema({
  requesterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodBank', required: true, index: true },
  bloodGroup: { type: String, required: true, enum: BLOOD_GROUPS, uppercase: true, trim: true },
  unitsNeeded: { type: Number, required: true, min: 1 },
  hospitalName: { type: String, required: true, trim: true },
  location: {
    lat: { type: Number, required: true, min: -90, max: 90, index: true },
    lng: { type: Number, required: true, min: -180, max: 180, index: true },
  },
  urgency: {
    type: String,
    enum: ['normal', 'urgent', 'critical'],
    default: 'urgent',
  },
  notifiedDonorIds: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    default: [],
  },
  responses: [{
    donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, enum: ['accept', 'decline'], required: true },
    donationStatus: { type: String, enum: ['accepted', 'arrived', 'completed'] },
    respondedAt: { type: Date, default: Date.now },
  }],
  createdAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['open', 'matched', 'closed'], default: 'open', index: true },
});

BloodRequestSchema.index({ createdAt: -1 });
BloodRequestSchema.index({ 'location.lat': 1, 'location.lng': 1 });

module.exports = mongoose.model('BloodRequest', BloodRequestSchema);
