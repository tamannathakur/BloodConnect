import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import api, { clearStoredToken, getStoredUser } from '../services/api';
import { COLORS, shadow } from '../theme';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function HospitalDashboardScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [bank, setBank] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [profileRes, reqRes] = await Promise.all([
        api.get('/hospital/profile'),
        api.get('/hospital/requests'),
      ]);
      setBank(profileRes.data);
      setRequests(reqRes.data);
    } catch (err) {
      console.error(err);
      if (err?.response?.status === 403) {
        await clearStoredToken();
        Alert.alert('Access denied', err?.response?.data?.msg || 'Hospital account is not approved yet.');
        navigation.replace('RoleSelection');
      }
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  useEffect(() => {
    getStoredUser().then(setUser);
    load();
    const unsub = navigation.addListener('focus', load);
    return unsub;
  }, [navigation, load]);

  const handleLogout = async () => {
    await clearStoredToken();
    navigation.replace('RoleSelection');
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const inventory = bank?.inventory ? Object.fromEntries(
    typeof bank.inventory.entries === 'function'
      ? bank.inventory.entries()
      : Object.entries(bank.inventory)
  ) : {};

  const totalStock = Object.values(inventory).reduce((sum, v) => sum + (Number(v) || 0), 0);
  const pendingDonors = requests.reduce(
    (sum, r) => sum + (r.responses?.filter((res) => res.action === 'accept').length || 0), 0
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>🏥 {bank?.name || user?.name}</Text>
            <Text style={styles.subHeading}>Hospital Dashboard</Text>
          </View>
        </View>

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: COLORS.primary }]}>
            <Text style={styles.statNumber}>{totalStock}</Text>
            <Text style={styles.statLabel}>Units in Stock</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#2C6FED' }]}>
            <Text style={styles.statNumber}>{requests.length}</Text>
            <Text style={styles.statLabel}>Active Requests</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#34C759' }]}>
            <Text style={styles.statNumber}>{pendingDonors}</Text>
            <Text style={styles.statLabel}>Donor Responses</Text>
          </View>
        </View>

        {/* Quick actions */}
        <Text style={styles.sectionTitle}>Manage</Text>
        <View style={styles.actionGrid}>
          <TouchableOpacity style={styles.actionCard} onPress={() => navigation.navigate('Inventory')}>
            <Text style={styles.actionIcon}>🩸</Text>
            <Text style={styles.actionLabel}>Blood{'\n'}Inventory</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={() => navigation.navigate('HospitalDonors')}>
            <Text style={styles.actionIcon}>👥</Text>
            <Text style={styles.actionLabel}>Donor{'\n'}Responses</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionCard, { backgroundColor: '#1C1C1E' }]} onPress={() => navigation.navigate('CreateRequest')}>
            <Text style={styles.actionIcon}>🚨</Text>
            <Text style={[styles.actionLabel, { color: COLORS.white }]}>Emergency{'\n'}Request</Text>
          </TouchableOpacity>
        </View>

        {/* Blood inventory mini-view */}
        <Text style={styles.sectionTitle}>Inventory</Text>
        <View style={styles.inventoryGrid}>
          {BLOOD_GROUPS.map((g) => {
            const qty = Number(inventory[g] || 0);
            const hasStock = qty > 0;
            return (
              <View key={g} style={[styles.inventoryCell, hasStock && styles.inventoryCellFull]}>
                <Text style={[styles.inventoryGroup, hasStock && styles.inventoryGroupFull]}>{g}</Text>
                <Text style={[styles.inventoryQty, hasStock && styles.inventoryQtyFull]}>{qty} u</Text>
              </View>
            );
          })}
        </View>

        {/* Recent requests */}
        {requests.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Recent Requests</Text>
            {requests.slice(0, 3).map((r) => (
              <View key={r._id} style={styles.reqCard}>
                <View style={styles.reqTop}>
                  <View style={styles.bloodBadge}><Text style={styles.bloodBadgeText}>{r.bloodGroup}</Text></View>
                  <Text style={styles.reqHospital}>{r.hospitalName}</Text>
                  <Text style={styles.reqStatus}>{r.status}</Text>
                </View>
                <Text style={styles.reqMeta}>
                  {r.responses?.filter((res) => res.action === 'accept').length || 0} donor(s) accepted · {r.unitsNeeded} units needed
                </Text>
              </View>
            ))}
          </>
        )}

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
  header: { marginBottom: 20 },
  greeting: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  subHeading: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  statCard: { flex: 1, borderRadius: 14, padding: 14, alignItems: 'center', ...shadow },
  statNumber: { fontSize: 24, fontWeight: '900', color: COLORS.white },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 12 },
  actionGrid: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  actionCard: {
    flex: 1, borderRadius: 16, padding: 18, alignItems: 'center',
    backgroundColor: COLORS.card, ...shadow,
  },
  actionIcon: { fontSize: 28, marginBottom: 8 },
  actionLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text, textAlign: 'center', lineHeight: 18 },
  inventoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  inventoryCell: {
    width: '22%', borderRadius: 12, padding: 10, alignItems: 'center',
    backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border,
  },
  inventoryCellFull: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  inventoryGroup: { fontSize: 14, fontWeight: '800', color: COLORS.textSecondary },
  inventoryGroupFull: { color: COLORS.primary },
  inventoryQty: { fontSize: 11, color: COLORS.placeholder, marginTop: 2 },
  inventoryQtyFull: { color: COLORS.primaryDark },
  reqCard: { backgroundColor: COLORS.card, borderRadius: 14, padding: 14, marginBottom: 10, ...shadow },
  reqTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  bloodBadge: { backgroundColor: COLORS.primary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  bloodBadgeText: { color: COLORS.white, fontWeight: '800', fontSize: 13 },
  reqHospital: { flex: 1, fontSize: 13, fontWeight: '600', color: COLORS.text },
  reqStatus: { fontSize: 11, color: COLORS.textSecondary, textTransform: 'capitalize' },
  reqMeta: { fontSize: 12, color: COLORS.textSecondary },
  logoutBtn: { paddingVertical: 14, borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center', marginTop: 16 },
  logoutText: { color: COLORS.textSecondary, fontWeight: '600', fontSize: 15 },
});
