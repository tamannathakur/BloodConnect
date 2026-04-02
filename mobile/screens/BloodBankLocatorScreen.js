import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, FlatList,
  ActivityIndicator, RefreshControl, TouchableOpacity, Dimensions,
} from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import api from '../services/api';
import { COLORS, shadow } from '../theme';

const { width } = Dimensions.get('window');
const MAP_HEIGHT = 260;

export default function BloodBankLocatorScreen() {
  const [banks, setBanks] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [region, setRegion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBank, setSelectedBank] = useState(null);

  const load = async () => {
    try {
      let coords = null;
      const profileRes = await api.get('/auth/user').catch(() => null);
      const profileLat = Number(profileRes?.data?.location?.lat);
      const profileLng = Number(profileRes?.data?.location?.lng);

      if (Number.isFinite(profileLat) && Number.isFinite(profileLng)) {
        coords = { lat: profileLat, lng: profileLng };
        setUserLocation(coords);
        setRegion({
          latitude: profileLat,
          longitude: profileLng,
          latitudeDelta: 0.12,
          longitudeDelta: 0.12,
        });
      }
      const endpoint = coords ? '/bloodbanks/nearby' : '/bloodbanks';
      const params = coords ? { lat: coords.lat, lng: coords.lng, radius: 25 } : {};
      const res = await api.get(endpoint, { params });
      setBanks(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const onRefresh = () => { setRefreshing(true); load(); };

  const defaultRegion = {
    latitude: 28.6139, longitude: 77.209,  // Delhi fallback
    latitudeDelta: 0.5, longitudeDelta: 0.5,
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator color={COLORS.primary} /></View>;
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Map */}
      <MapView
        style={styles.map}
        region={region || defaultRegion}
        showsUserLocation={false}
      >
        {userLocation && (
          <Marker
            coordinate={{ latitude: userLocation.lat, longitude: userLocation.lng }}
            pinColor="#1E88E5"
            title="Your profile location"
          />
        )}
        {banks.map(bank => {
          if (!bank.location?.lat || !bank.location?.lng) return null;
          return (
            <Marker
              key={bank._id}
              coordinate={{ latitude: bank.location.lat, longitude: bank.location.lng }}
              pinColor={COLORS.primary}
              onPress={() => setSelectedBank(bank)}
            >
              <Callout tooltip>
                <View style={styles.callout}>
                  <Text style={styles.calloutName}>{bank.name}</Text>
                  {bank.distanceKm != null && (
                    <Text style={styles.calloutDist}>{bank.distanceKm.toFixed(1)} km away</Text>
                  )}
                </View>
              </Callout>
            </Marker>
          );
        })}
      </MapView>

      {/* List */}
      <FlatList
        data={banks}
        keyExtractor={item => item._id}
        contentContainerStyle={banks.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}>📍</Text>
            <Text style={styles.emptyTitle}>No blood banks found nearby</Text>
            <Text style={styles.emptySub}>Try widening your search area</Text>
          </View>
        }
        renderItem={({ item }) => {
          const totalStock = item.inventory
            ? Object.values(item.inventory).reduce((s, v) => s + (Number(v) || 0), 0)
            : 0;
          const isSelected = selectedBank?._id === item._id;
          return (
            <TouchableOpacity
              style={[styles.card, isSelected && styles.cardSelected]}
              onPress={() => {
                setSelectedBank(item);
                if (item.location?.lat) {
                  setRegion({
                    latitude: item.location.lat, longitude: item.location.lng,
                    latitudeDelta: 0.04, longitudeDelta: 0.04,
                  });
                }
              }}
              activeOpacity={0.8}
            >
              <View style={styles.cardIcon}>
                <Text style={styles.cardIconText}>🏥</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.bankName}>{item.name}</Text>
                {item.address && <Text style={styles.bankAddress}>{item.address}</Text>}
                {item.phone && <Text style={styles.bankPhone}>📞 {item.phone}</Text>}
                <View style={styles.metaRow}>
                  {item.distanceKm != null && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>📍 {item.distanceKm.toFixed(1)} km</Text>
                    </View>
                  )}
                  <View style={[styles.badge, { backgroundColor: totalStock > 0 ? '#E8F5E9' : '#FFEBEE' }]}>
                    <Text style={[styles.badgeText, { color: totalStock > 0 ? COLORS.success : COLORS.primary }]}>
                      {totalStock > 0 ? `🩸 ${totalStock} units` : '⚠️ Low stock'}
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  map: { width: '100%', height: MAP_HEIGHT },
  callout: { backgroundColor: COLORS.white, borderRadius: 10, padding: 10, maxWidth: 200, ...shadow },
  calloutName: { fontWeight: '700', fontSize: 13, color: COLORS.text },
  calloutDist: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  list: { padding: 16, paddingBottom: 40 },
  emptyContainer: { padding: 40, alignItems: 'center' },
  emptyBox: { alignItems: 'center' },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptySub: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center' },
  card: {
    backgroundColor: COLORS.card, borderRadius: 16, padding: 14, marginBottom: 10,
    flexDirection: 'row', alignItems: 'flex-start', ...shadow,
  },
  cardSelected: { borderWidth: 2, borderColor: COLORS.primary },
  cardIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  cardIconText: { fontSize: 20 },
  cardBody: { flex: 1 },
  bankName: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  bankAddress: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 2 },
  bankPhone: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 6 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { backgroundColor: COLORS.primaryLight, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { fontSize: 11, fontWeight: '600', color: COLORS.primary },
});
