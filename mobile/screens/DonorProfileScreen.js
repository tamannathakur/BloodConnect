import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, Switch, StyleSheet, SafeAreaView,
  ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import api, { storeUser, getStoredUser } from '../services/api';
import { COLORS, shadow } from '../theme';

export default function DonorProfileScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const res = await api.get('/auth/user');
      setProfile(res.data);
      setAvailable(res.data.availability);
      // refresh stored user
      const stored = await getStoredUser();
      await storeUser({ ...stored, bloodGroup: res.data.bloodGroup });
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Could not load profile.');
    } finally {
      setLoading(false);
    }
  };

  const toggleAvailability = async (val) => {
    setToggling(true);
    try {
      await api.patch('/auth/user', { availability: val });
      setAvailable(val);
    } catch (err) {
      Alert.alert('Error', 'Could not update availability.');
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  const daysSinceLastDonation = profile?.lastDonationDate
    ? Math.floor((Date.now() - new Date(profile.lastDonationDate)) / (1000 * 60 * 60 * 24))
    : null;

  const eligible = daysSinceLastDonation === null || daysSinceLastDonation >= 90;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Avatar + name */}
        <View style={styles.heroCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(profile?.name || 'U')[0].toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{profile?.name}</Text>
          <Text style={styles.email}>{profile?.email}</Text>
          {profile?.phone && <Text style={styles.email}>{profile.phone}</Text>}
        </View>

        {/* Blood Group */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardLabel}>Blood Group</Text>
            <View style={styles.bloodBadge}>
              <Text style={styles.bloodBadgeText}>{profile?.bloodGroup || '—'}</Text>
            </View>
          </View>
        </View>

        {/* Availability toggle */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.cardLabel}>Donor Availability</Text>
              <Text style={styles.cardSub}>{available ? 'You are visible to requesters' : 'You are hidden from requests'}</Text>
            </View>
            <Switch
              value={available}
              onValueChange={toggleAvailability}
              disabled={toggling}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.white}
            />
          </View>
        </View>

        {/* Eligibility */}
        <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: eligible ? COLORS.success : COLORS.warning }]}>
          <Text style={styles.cardLabel}>Donation Eligibility</Text>
          {daysSinceLastDonation === null ? (
            <Text style={[styles.eligibilityText, { color: COLORS.success }]}>✅ Eligible — no previous donation recorded</Text>
          ) : eligible ? (
            <Text style={[styles.eligibilityText, { color: COLORS.success }]}>✅ Eligible — {daysSinceLastDonation} days since last donation</Text>
          ) : (
            <Text style={[styles.eligibilityText, { color: COLORS.warning }]}>⏳ Not yet eligible — {90 - daysSinceLastDonation} days remaining</Text>
          )}
          {profile?.lastDonationDate && (
            <Text style={styles.cardSub}>
              Last donation: {new Date(profile.lastDonationDate).toLocaleDateString()}
            </Text>
          )}
        </View>

        {/* Donation history */}
        {profile?.donationHistory?.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Donation History</Text>
            {profile.donationHistory.slice(0, 5).map((d, i) => (
              <View key={i} style={styles.historyRow}>
                <Text style={styles.historyDot}>🩸</Text>
                <Text style={styles.historyDate}>{new Date(d.date).toLocaleDateString()}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 20, paddingBottom: 40 },
  heroCard: {
    backgroundColor: COLORS.primary, borderRadius: 20, padding: 28,
    alignItems: 'center', marginBottom: 16, ...shadow,
  },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { fontSize: 30, color: COLORS.white, fontWeight: '800' },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.white },
  email: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  card: { backgroundColor: COLORS.card, borderRadius: 16, padding: 18, marginBottom: 12, ...shadow },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLabel: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  cardSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  bloodBadge: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8 },
  bloodBadgeText: { color: COLORS.white, fontWeight: '900', fontSize: 20 },
  eligibilityText: { fontSize: 14, fontWeight: '600', marginTop: 4 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  historyDot: { fontSize: 16 },
  historyDate: { fontSize: 14, color: COLORS.textSecondary },
});
