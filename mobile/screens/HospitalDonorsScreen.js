import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, SafeAreaView,
  ActivityIndicator, RefreshControl, TouchableOpacity, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';
import { COLORS, shadow } from '../theme';

export default function HospitalDonorsScreen() {
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState({});

  const load = async () => {
    try {
      const res = await api.get('/hospital/donors');
      setDonors(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const updateStatus = async (item, status) => {
    const key = `${item.requestId}-${item.donor?._id}`;
    setUpdating((prev) => ({ ...prev, [key]: true }));
    try {
      await api.patch(`/hospital/requests/${item.requestId}/donors/${item.donor?._id}/status`, { status });
      setDonors((prev) => prev.map((d) => {
        if (d.requestId === item.requestId && d.donor?._id === item.donor?._id) {
          return { ...d, donationStatus: status };
        }
        return d;
      }));
      Alert.alert('Updated', `Donor marked as ${status}.`);
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.msg || 'Could not update donation status.');
    } finally {
      setUpdating((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator color={COLORS.primary} /></View>;
  }

  const renderItem = ({ item }) => {
    const status = item.donationStatus || 'accepted';
    const isArrived = status === 'arrived';
    const isCompleted = status === 'completed';
    const key = `${item.requestId}-${item.donor?._id}`;
    const isUpdating = !!updating[key];

    return (
      <View style={styles.card}>
        <View style={styles.cardLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(item.donor?.name || 'D')[0].toUpperCase()}</Text>
          </View>
          <View style={styles.info}>
            <Text style={styles.donorName}>{item.donor?.name || 'Unknown Donor'}</Text>
            {item.donor?.phone && <Text style={styles.phone}>📞 {item.donor.phone}</Text>}
            <Text style={styles.meta}>
              Responded to: <Text style={styles.metaBold}>{item.bloodGroup}</Text> request
            </Text>
            {item.distanceKm != null && <Text style={styles.meta}>📍 {item.distanceKm.toFixed(1)} km away</Text>}
            <Text style={styles.date}>{new Date(item.respondedAt).toLocaleDateString()}</Text>

            <View style={styles.statusRow}>
              <View
                style={[
                  styles.statusBadge,
                  status === 'completed'
                    ? styles.completedBadge
                    : status === 'arrived'
                      ? styles.arrivedBadge
                      : styles.acceptedBadge,
                ]}
              >
                <Text style={styles.statusText}>{status.toUpperCase()}</Text>
              </View>
            </View>

            {!isCompleted && (
              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.actionBtn, isArrived && styles.actionBtnDisabled]}
                  disabled={isUpdating || isArrived}
                  onPress={() => updateStatus(item, 'arrived')}
                >
                  <Text style={styles.actionBtnText}>Mark Arrived</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.completeBtn, (!isArrived || isUpdating) && styles.actionBtnDisabled]}
                  disabled={!isArrived || isUpdating}
                  onPress={() => updateStatus(item, 'completed')}
                >
                  <Text style={styles.completeBtnText}>Complete</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
        {item.donor?.bloodGroup && (
          <View style={styles.bloodBadge}>
            <Text style={styles.bloodText}>{item.donor.bloodGroup}</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      {donors.length > 0 && (
        <View style={styles.headerBanner}>
          <Text style={styles.bannerText}>{donors.length} donor{donors.length !== 1 ? 's' : ''} responded</Text>
        </View>
      )}
      <FlatList
        data={donors}
        keyExtractor={(item, i) => `${item.donor?._id || i}-${i}`}
        renderItem={renderItem}
        contentContainerStyle={donors.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[COLORS.primary]} />}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}>🩸</Text>
            <Text style={styles.emptyTitle}>No donors yet</Text>
            <Text style={styles.emptySub}>Donors who respond to your requests will appear here</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerBanner: {
    backgroundColor: COLORS.primaryLight, paddingHorizontal: 20, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  bannerText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  list: { padding: 16, paddingBottom: 40 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyBox: { alignItems: 'center' },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptySub: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center' },
  card: {
    backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', ...shadow,
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  avatar: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: COLORS.primaryLight,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  avatarText: { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  info: { flex: 1 },
  donorName: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  phone: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 2 },
  meta: { fontSize: 12, color: COLORS.textSecondary },
  metaBold: { fontWeight: '700', color: COLORS.primary },
  date: { fontSize: 11, color: COLORS.placeholder, marginTop: 2 },
  statusRow: { marginTop: 8 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start' },
  acceptedBadge: { backgroundColor: '#FFF3E0' },
  arrivedBadge: { backgroundColor: '#E3F2FD' },
  completedBadge: { backgroundColor: '#E8F5E9' },
  statusText: { fontSize: 11, fontWeight: '700', color: COLORS.text },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn: { borderWidth: 1, borderColor: COLORS.primary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
  actionBtnText: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },
  completeBtn: { backgroundColor: COLORS.primary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
  completeBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  actionBtnDisabled: { opacity: 0.5 },
  bloodBadge: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, marginLeft: 10 },
  bloodText: { color: COLORS.white, fontWeight: '900', fontSize: 16 },
});
