const mongoose = require('mongoose');

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const inventoryDefault = () => {
  const inv = {};
  BLOOD_GROUPS.forEach((g) => { inv[g] = 0; });
  return inv;
};

const BloodBankSchema = new mongoose.Schema({
  hospitalUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  address: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  licenseNumber: { type: String, required: true, trim: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  location: {
    lat: { type: Number, required: true, min: -90, max: 90, index: true },
    lng: { type: Number, required: true, min: -180, max: 180, index: true },
  },
  availableBloodTypes: [{ type: String, enum: BLOOD_GROUPS }],
  inventory: { type: Map, of: Number, default: inventoryDefault },
  verified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

BloodBankSchema.pre('validate', function syncInventoryAndTypes(next) {
  const inventoryMap = this.inventory instanceof Map
    ? this.inventory
    : new Map(Object.entries(this.inventory || {}));

  BLOOD_GROUPS.forEach((group) => {
    const qty = Number(inventoryMap.get(group) || 0);
    inventoryMap.set(group, Number.isFinite(qty) && qty > 0 ? qty : 0);
  });
  this.inventory = inventoryMap;

  const inventoryTypes = BLOOD_GROUPS.filter((group) => Number(inventoryMap.get(group) || 0) > 0);
  if (inventoryTypes.length > 0) {
    this.availableBloodTypes = inventoryTypes;
    return next();
  }

  this.availableBloodTypes = (this.availableBloodTypes || [])
    .map((group) => String(group).toUpperCase().trim())
    .filter((group, index, arr) => BLOOD_GROUPS.includes(group) && arr.indexOf(group) === index);
  return next();
});

BloodBankSchema.index({ 'location.lat': 1, 'location.lng': 1 });

module.exports = mongoose.model('BloodBank', BloodBankSchema);
