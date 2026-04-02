const COMPATIBILITY_MAP = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
};

function normalizeBloodGroup(group) {
  return String(group || '').trim().toUpperCase();
}

function canDonateTo(donorGroup, recipientGroup) {
  const donor = normalizeBloodGroup(donorGroup);
  const recipient = normalizeBloodGroup(recipientGroup);
  if (!COMPATIBILITY_MAP[recipient]) {
    return false;
  }
  return COMPATIBILITY_MAP[recipient].includes(donor);
}

function isEligibleByDonationGap(lastDonationDate) {
  if (!lastDonationDate) return true;
  const diff = Date.now() - new Date(lastDonationDate).getTime();
  return diff >= 90 * 24 * 60 * 60 * 1000;
}

module.exports = {
  canDonateTo,
  isEligibleByDonationGap,
  normalizeBloodGroup,
};
