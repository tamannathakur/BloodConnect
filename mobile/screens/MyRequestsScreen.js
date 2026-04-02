import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, SafeAreaView,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';
import { COLORS, shadow } from '../theme';

const STATUS_COLOR = {
  open: COLORS.success,
  matched: '#2196F3',
  closed: COLORS.textSecondary,
};

const STATUS_LABEL = {
  open: 'Open',
  matched: 'Matched',
  closed: 'Closed',
};

const URGENCY_COLOR = {
  normal: '#4CAF50',
  urgent: '#FF9800',
  critical: COLORS.primary,
  low: '#4CAF50',
  medium: '#FF9800',
  high: COLORS.primary,
};

export default function MyRequestsScreen() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/requests/mine');
      setRequests(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const onRefresh = () => { setRefreshing(true); load(); };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator color={COLORS.primary} /></View>;
  }

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.bloodBadge}>
          <Text style={styles.bloodText}>{item.bloodGroup}</Text>
        </View>
        <View style={styles.statusRow}>
          <View style={[styles.urgencyDot, { backgroundColor: URGENCY_COLOR[item.urgency] || COLORS.textSecondary }]} />
          <Text style={styles.urgencyLabel}>{item.urgency}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLOR[item.status] + '22' }]}>
          <Text style={[styles.statusText, { color: STATUS_COLOR[item.status] }]}>
            {STATUS_LABEL[item.status] || item.status}
          </Text>
        </View>
      </View>
      <Text style={styles.units}>{item.unitsNeeded} unit{item.unitsNeeded !== 1 ? 's' : ''} needed</Text>
      {item.hospitalName && <Text style={styles.meta}>🏥 {item.hospitalName}</Text>}
      {item.notes ? <Text style={styles.notes}>{item.notes}</Text> : null}
      <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString()}</Text>
      {item.status === 'matched' && item.responses?.filter(r => r.action === 'accept').length > 0 && (
        <View style={styles.donorsSection}>
          <Text style={styles.donorsHeader}>Accepted donors:</Text>
          {item.responses
            .filter(r => r.action === 'accept')
            .map((r, i) => (
              <Text key={i} style={styles.donorName}>
                • {r.donorId?.name || 'Donor'} {r.donorId?.phone ? `— ${r.donorId.phone}` : ''}
              </Text>
            ))}
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={requests}
        keyExtractor={item => item._id}
        renderItem={renderItem}
        contentContainerStyle={requests.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyTitle}>No requests yet</Text>
            <Text style={styles.emptySub}>Requests you create will appear here</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16, paddingBottom: 40 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyBox: { alignItems: 'center' },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptySub: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center' },
  card: { backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 12, ...shadow },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  bloodBadge: { backgroundColor: COLORS.primaryLight, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
  bloodText: { color: COLORS.primary, fontWeight: '900', fontSize: 16 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 },
  urgencyDot: { width: 8, height: 8, borderRadius: 4 },
  urgencyLabel: { fontSize: 12, color: COLORS.textSecondary, textTransform: 'capitalize' },
  statusBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12, fontWeight: '700' },
  units: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  meta: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 2 },
  notes: { fontSize: 13, color: COLORS.textSecondary, fontStyle: 'italic', marginTop: 4 },
  date: { fontSize: 11, color: COLORS.placeholder, marginTop: 6 },
  donorsSection: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  donorsHeader: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  donorName: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 2 },
});
