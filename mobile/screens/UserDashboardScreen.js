import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView, ActivityIndicator } from 'react-native';
import { clearStoredToken, getStoredUser } from '../services/api';
import { COLORS, shadow } from '../theme';

export default function UserDashboardScreen({ navigation }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    getStoredUser().then(setUser);
    const unsub = navigation.addListener('focus', () => getStoredUser().then(setUser));
    return unsub;
  }, [navigation]);

  const handleLogout = async () => {
    await clearStoredToken();
    navigation.replace('RoleSelection');
  };

  if (!user) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  const tiles = [
    { icon: '🩸', label: 'Nearby\nRequests', screen: 'NearbyRequests', bg: COLORS.primary },
    { icon: '➕', label: 'Create\nRequest', screen: 'CreateRequest', bg: '#1C1C1E' },
    { icon: '🏥', label: 'Blood\nBanks', screen: 'BloodBankLocator', bg: '#2C6FED' },
    { icon: '📋', label: 'My\nRequests', screen: 'MyRequests', bg: '#34C759' },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {user.name?.split(' ')[0]} 👋</Text>
            <Text style={styles.subHeading}>Ready to save a life today?</Text>
          </View>
          <TouchableOpacity style={styles.profileBtn} onPress={() => navigation.navigate('DonorProfile')}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{(user.name || 'U')[0].toUpperCase()}</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Blood group badge */}
        {user.bloodGroup && (
          <View style={styles.bloodCard}>
            <View>
              <Text style={styles.bloodLabel}>Your Blood Group</Text>
              <Text style={styles.bloodGroup}>{user.bloodGroup}</Text>
            </View>
            <Text style={styles.bloodEmoji}>🩸</Text>
          </View>
        )}

        {/* Action tiles */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.tileGrid}>
          {tiles.map((t) => (
            <TouchableOpacity
              key={t.screen}
              style={[styles.tile, { backgroundColor: t.bg }]}
              onPress={() => navigation.navigate(t.screen)}
            >
              <Text style={styles.tileIcon}>{t.icon}</Text>
              <Text style={styles.tileLabel}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Donor profile card */}
        <TouchableOpacity style={styles.profileCard} onPress={() => navigation.navigate('DonorProfile')}>
          <View style={styles.profileCardLeft}>
            <Text style={styles.profileCardIcon}>👤</Text>
            <View>
              <Text style={styles.profileCardTitle}>Donor Profile</Text>
              <Text style={styles.profileCardSub}>Availability, history & settings</Text>
            </View>
          </View>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  greeting: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  subHeading: { fontSize: 14, color: COLORS.textSecondary, marginTop: 2 },
  profileBtn: { padding: 4 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: COLORS.white, fontWeight: '800', fontSize: 18 },
  bloodCard: {
    backgroundColor: COLORS.primary, borderRadius: 16, padding: 20,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 24, ...shadow,
  },
  bloodLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginBottom: 4 },
  bloodGroup: { color: COLORS.white, fontSize: 36, fontWeight: '900' },
  bloodEmoji: { fontSize: 40 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 14 },
  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  tile: {
    width: '47%', borderRadius: 18, padding: 20,
    alignItems: 'flex-start', minHeight: 110, ...shadow,
  },
  tileIcon: { fontSize: 28, marginBottom: 10 },
  tileLabel: { color: COLORS.white, fontWeight: '700', fontSize: 14, lineHeight: 20 },
  profileCard: {
    backgroundColor: COLORS.card, borderRadius: 16, padding: 18,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 16, ...shadow,
  },
  profileCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  profileCardIcon: { fontSize: 28 },
  profileCardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  profileCardSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  chevron: { fontSize: 22, color: COLORS.textSecondary },
  logoutBtn: { paddingVertical: 14, borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center', marginTop: 8 },
  logoutText: { color: COLORS.textSecondary, fontWeight: '600', fontSize: 15 },
});
