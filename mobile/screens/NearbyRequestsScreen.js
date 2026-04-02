import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, Alert, ActivityIndicator,
  SafeAreaView, TouchableOpacity, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api, { getStoredUser } from '../services/api';
import { COLORS, shadow } from '../theme';

const URGENCY_COLOR = { normal: '#4CAF50', urgent: '#FF9800', critical: '#E53935' };
const NEARBY_RADIUS_KM = 3;

function formatTimeAgo(value) {
  if (!value) return null;
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return null;

  const elapsedMs = Date.now() - timestamp;
  const minutes = Math.floor(elapsedMs / (60 * 1000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;

  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

export default function NearbyRequestsScreen() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [responding, setResponding] = useState({});
  const [currentUserId, setCurrentUserId] = useState(null);
  const [locationHint, setLocationHint] = useState('profile location');

  const load = async () => {
    try {
      const stored = await getStoredUser();
      if (stored?.id) setCurrentUserId(stored.id);

      const profileRes = await api.get('/auth/user');
      const profileLat = Number(profileRes?.data?.location?.lat);
      const profileLng = Number(profileRes?.data?.location?.lng);

      if (!Number.isFinite(profileLat) || !Number.isFinite(profileLng)) {
        setRequests([]);
        Alert.alert(
          'Profile location missing',
          'This demo uses static profile locations. Update your profile with latitude and longitude to load nearby requests.'
        );
      } else {
        const res = await api.get('/requests/nearby', {
          params: { lat: profileLat, lng: profileLng, radius: NEARBY_RADIUS_KM },
        });
        setRequests(Array.isArray(res.data) ? res.data : []);
        setLocationHint('profile location');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Load failed', 'Could not fetch nearby requests.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const respond = async (requestId, action) => {
    setResponding(prev => ({ ...prev, [requestId]: action }));
    try {
      await api.patch(`/requests/${requestId}/respond`, { action });
      setRequests(prev =>
        prev.map(r => r._id === requestId
          ? { ...r, _myResponse: action, status: action === 'accept' ? 'matched' : r.status }
          : r
        )
      );
      if (action === 'accept') {
        Alert.alert('Thank you!', 'Your response has been recorded. The requester will be notified.');
      }
    } catch (err) {
      const msg = err.response?.data?.msg || 'Could not submit your response.';
      Alert.alert('Error', msg);
    } finally {
      setResponding(prev => { const n = { ...prev }; delete n[requestId]; return n; });
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Finding nearby requests…</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={requests}
        keyExtractor={(item) => item._id}
        contentContainerStyle={requests.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[COLORS.primary]} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🎉</Text>
            <Text style={styles.emptyText}>No requests nearby</Text>
            <Text style={styles.emptySubtext}>There are no active blood requests within {NEARBY_RADIUS_KM} km of your {locationHint}</Text>
          </View>
        }
        renderItem={({ item }) => {
          const myResponse = item._myResponse
            || item.responses?.find(r => r.donorId === currentUserId || r.donorId?._id === currentUserId)?.action;
          const isResponding = !!responding[item._id];
          const isClosed = item.status === 'closed';

          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.bloodBadge}>
                  <Text style={styles.bloodBadgeText}>{item.bloodGroup}</Text>
                </View>
                <View style={[styles.urgencyBadge, { backgroundColor: URGENCY_COLOR[item.urgency] || COLORS.primary }]}>
                  <Text style={styles.urgencyText}>{item.urgency?.toUpperCase()}</Text>
                </View>
                {item.status !== 'open' && (
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusBadgeText}>{item.status}</Text>
                  </View>
                )}
              </View>

              {item.hospitalName && <Text style={styles.hospital}>🏥 {item.hospitalName}</Text>}
              {item.distanceKm != null && (
                <Text style={styles.distance}>📍 {item.distanceKm.toFixed(1)} km away</Text>
              )}
              {item.unitsNeeded && (
                <Text style={styles.units}>💉 {item.unitsNeeded} unit{item.unitsNeeded > 1 ? 's' : ''} needed</Text>
              )}
              {item.createdAt && (
                <Text style={styles.time}>⏱ {formatTimeAgo(item.createdAt)}</Text>
              )}
              {item.notes ? <Text style={styles.notes}>{item.notes}</Text> : null}

              {/* Response buttons */}
              {!isClosed && (
                myResponse ? (
                  <View style={[styles.respondedBadge, { backgroundColor: myResponse === 'accept' ? '#E8F5E9' : '#FFEBEE' }]}>
                    <Text style={[styles.respondedText, { color: myResponse === 'accept' ? COLORS.success : COLORS.primary }]}>
                      {myResponse === 'accept' ? '✅ You accepted this request' : '❌ You declined this request'}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      style={[styles.declineBtn, isResponding && styles.btnDisabled]}
                      onPress={() => respond(item._id, 'decline')}
                      disabled={isResponding}
                    >
                      {responding[item._id] === 'decline'
                        ? <ActivityIndicator color={COLORS.primary} size="small" />
                        : <Text style={styles.declineBtnText}>Decline</Text>}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.acceptBtn, isResponding && styles.btnDisabled]}
                      onPress={() => respond(item._id, 'accept')}
                      disabled={isResponding}
                    >
                      {responding[item._id] === 'accept'
                        ? <ActivityIndicator color={COLORS.white} size="small" />
                        : <Text style={styles.acceptBtnText}>🩸 Accept</Text>}
                    </TouchableOpacity>
                  </View>
                )
              )}
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  list: { padding: 16, paddingBottom: 32 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg },
  loadingText: { marginTop: 12, color: COLORS.textSecondary, fontSize: 14 },
  card: { backgroundColor: COLORS.card, borderRadius: 16, padding: 18, marginBottom: 14, ...shadow },
  cardTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10, flexWrap: 'wrap' },
  bloodBadge: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6 },
  bloodBadgeText: { color: COLORS.white, fontWeight: '800', fontSize: 18 },
  urgencyBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  urgencyText: { color: COLORS.white, fontWeight: '700', fontSize: 11, letterSpacing: 0.5 },
  statusBadge: { backgroundColor: '#E0E0E0', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  statusBadgeText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  hospital: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  distance: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 4 },
  units: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 4 },
  time: { fontSize: 12, color: COLORS.placeholder, marginBottom: 4 },
  notes: { fontSize: 13, color: COLORS.textSecondary, fontStyle: 'italic', marginBottom: 4 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  acceptBtn: { flex: 1, backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  acceptBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 14 },
  declineBtn: { flex: 1, backgroundColor: COLORS.primaryLight, borderRadius: 12, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: COLORS.primary },
  declineBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  btnDisabled: { opacity: 0.5 },
  respondedBadge: { marginTop: 10, borderRadius: 10, padding: 10, alignItems: 'center' },
  respondedText: { fontSize: 13, fontWeight: '600' },
  empty: { alignItems: 'center', marginTop: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  emptySubtext: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', paddingHorizontal: 32 },
});