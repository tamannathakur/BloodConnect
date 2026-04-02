import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { clearStoredToken } from '../services/api';
import { COLORS, shadow } from '../theme';

export default function HomeScreen({ navigation }) {
  const handleLogout = async () => {
    await clearStoredToken();
    navigation.replace('RoleSelection');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.heroBox}>
          <Text style={styles.logo}>🩸</Text>
          <Text style={styles.appName}>BloodConnect</Text>
          <Text style={styles.subtitle}>Hyperlocal blood donation network</Text>
        </View>

        <View style={styles.cardGrid}>
          <TouchableOpacity style={[styles.card, styles.cardRed]} onPress={() => navigation.navigate('NearbyRequests')}>
            <Text style={styles.cardIcon}>📍</Text>
            <Text style={styles.cardLabel}>Nearby{`\n`}Requests</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.card, styles.cardDark]} onPress={() => navigation.navigate('CreateRequest')}>
            <Text style={styles.cardIcon}>➕</Text>
            <Text style={styles.cardLabel}>Create{`\n`}Request</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, padding: 24 },
  heroBox: { alignItems: 'center', marginTop: 32, marginBottom: 40 },
  logo: { fontSize: 52 },
  appName: { fontSize: 28, fontWeight: '800', color: COLORS.text, marginTop: 8, letterSpacing: 0.5 },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 6 },
  cardGrid: { flexDirection: 'row', gap: 16 },
  card: {
    flex: 1,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140,
    ...shadow,
  },
  cardRed: { backgroundColor: COLORS.primary },
  cardDark: { backgroundColor: '#1C1C1E' },
  cardIcon: { fontSize: 32, marginBottom: 10 },
  cardLabel: { color: COLORS.white, fontWeight: '700', fontSize: 15, textAlign: 'center', lineHeight: 22 },
  logoutBtn: { marginTop: 'auto', paddingVertical: 14, borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center' },
  logoutText: { color: COLORS.textSecondary, fontWeight: '600', fontSize: 15 },
});