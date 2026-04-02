import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import api, { clearStoredToken } from '../services/api';
import { COLORS, shadow } from '../theme';

const FILTERS = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

export default function AdminDashboardScreen({ navigation }) {
  const [activeFilter, setActiveFilter] = useState('pending');
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const loadHospitals = useCallback(async () => {
    try {
      const endpoint = activeFilter === 'pending'
        ? '/admin/hospitals/pending'
        : '/admin/hospitals';
      const params = activeFilter === 'pending' ? undefined : { status: activeFilter };
      const res = await api.get(endpoint, { params });
      setHospitals(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      if (err?.response?.status === 403) {
        await clearStoredToken();
        Alert.alert('Access denied', 'Admin account required.');
        navigation.replace('RoleSelection');
      } else {
        Alert.alert('Load failed', err?.response?.data?.msg || 'Could not load hospitals.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeFilter, navigation]);

  useEffect(() => {
    setLoading(true);
    loadHospitals();
  }, [activeFilter, loadHospitals]);

  const updateStatus = async (hospitalId, action) => {
    setUpdatingId(hospitalId);
    try {
      await api.patch(`/admin/hospitals/${hospitalId}/${action}`);
      await loadHospitals();
    } catch (err) {
      Alert.alert('Update failed', err?.response?.data?.msg || 'Could not update hospital status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const logout = async () => {
    Alert.alert(
      'Log out',
      'Are you sure you want to log out from admin panel?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            await clearStoredToken();
            navigation.replace('RoleSelection');
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Admin Panel</Text>
          <TouchableOpacity style={styles.headerLogoutBtn} onPress={logout}>
            <Text style={styles.headerLogoutText}>Log Out</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.sub}>Hospital Verification & Management</Text>
      </View>

      <View style={styles.filterRow}>
        {FILTERS.map((f) => {
          const selected = activeFilter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterChip, selected && styles.filterChipSelected]}
              onPress={() => setActiveFilter(f.key)}
            >
              <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>{f.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={hospitals}
        keyExtractor={(item) => String(item.id || item._id)}
        contentContainerStyle={hospitals.length ? styles.list : styles.emptyContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadHospitals();
            }}
            colors={[COLORS.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No {activeFilter} hospitals</Text>
            <Text style={styles.emptySub}>Hospital registrations will appear here.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const id = item.id || item._id;
          const status = item.status;
          const canApprove = status !== 'approved';
          const canReject = status !== 'rejected';
          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <View
                  style={[
                    styles.statusBadge,
                    status === 'approved' ? styles.statusApproved : status === 'rejected' ? styles.statusRejected : styles.statusPending,
                  ]}
                >
                  <Text style={styles.statusText}>{String(status || '').toUpperCase()}</Text>
                </View>
              </View>

              <Text style={styles.meta}>Email: {item.email || 'N/A'}</Text>
              <Text style={styles.meta}>Phone: {item.phone || 'N/A'}</Text>
              <Text style={styles.meta}>Address: {item.address || 'N/A'}</Text>
              <Text style={styles.meta}>License: {item.licenseNumber || 'N/A'}</Text>
              <Text style={styles.meta}>Registered: {item.createdAt ? new Date(item.createdAt).toLocaleString() : 'N/A'}</Text>

              <View style={styles.actionsRow}>
                {canApprove && (
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.approveBtn, updatingId === id && styles.actionBtnDisabled]}
                    disabled={updatingId === id}
                    onPress={() => updateStatus(id, 'approve')}
                  >
                    <Text style={styles.actionBtnText}>Approve</Text>
                  </TouchableOpacity>
                )}
                {canReject && (
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.rejectBtn, updatingId === id && styles.actionBtnDisabled]}
                    disabled={updatingId === id}
                    onPress={() => updateStatus(id, 'reject')}
                  >
                    <Text style={styles.actionBtnText}>Reject</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        }}
      />

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  sub: { marginTop: 2, color: COLORS.textSecondary, fontSize: 13 },
  headerLogoutBtn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  headerLogoutText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 8 },
  filterChip: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: COLORS.card,
  },
  filterChipSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterChipText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  filterChipTextSelected: { color: COLORS.white },
  list: { padding: 16, paddingBottom: 24 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyBox: { alignItems: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  emptySub: { marginTop: 4, fontSize: 13, color: COLORS.textSecondary },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    ...shadow,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: COLORS.text, marginRight: 8 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  statusPending: { backgroundColor: '#FFF3E0' },
  statusApproved: { backgroundColor: '#E8F5E9' },
  statusRejected: { backgroundColor: '#FFEBEE' },
  statusText: { fontSize: 10, fontWeight: '800', color: COLORS.text },
  meta: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 3 },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 },
  approveBtn: { backgroundColor: COLORS.success },
  rejectBtn: { backgroundColor: COLORS.primary },
  actionBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 12 },
  actionBtnDisabled: { opacity: 0.5 },
  logoutBtn: {
    margin: 16,
    marginTop: 0,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: COLORS.card,
  },
  logoutText: { color: COLORS.textSecondary, fontWeight: '700' },
});
