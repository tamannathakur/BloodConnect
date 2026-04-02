import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { COLORS, shadow } from '../theme';

export default function RoleSelectionScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.logo}>🩸</Text>
        <Text style={styles.appName}>BloodConnect</Text>
        <Text style={styles.description}>
          Connecting blood donors and patients in emergencies.
        </Text>

        <TouchableOpacity
          style={[styles.roleBtn, styles.userBtn]}
          onPress={() => navigation.navigate('UserLogin', { role: 'user' })}
        >
          <Text style={styles.roleTitle}>Continue as Donor / Requester</Text>
          <Text style={styles.roleSub}>Donate blood, respond to nearby requests, and raise requests.</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.roleBtn, styles.hospitalBtn]}
          onPress={() => navigation.navigate('HospitalLogin', { role: 'hospital' })}
        >
          <Text style={styles.roleTitle}>Continue as Hospital / Blood Bank</Text>
          <Text style={styles.roleSub}>Manage inventory, requests, and donor appointments.</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.roleBtn, styles.adminBtn]}
          onPress={() => navigation.navigate('AdminLogin', { role: 'admin' })}
        >
          <Text style={styles.roleTitle}>Continue as Admin</Text>
          <Text style={styles.roleSub}>Review hospital registrations and approve/reject partners.</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  logo: {
    fontSize: 56,
    textAlign: 'center',
    marginBottom: 8,
  },
  appName: {
    textAlign: 'center',
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.primary,
    marginBottom: 8,
  },
  description: {
    textAlign: 'center',
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 28,
    paddingHorizontal: 16,
    lineHeight: 21,
  },
  roleBtn: {
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    ...shadow,
  },
  userBtn: {
    backgroundColor: COLORS.primary,
  },
  hospitalBtn: {
    backgroundColor: '#1C1C1E',
  },
  adminBtn: {
    backgroundColor: '#0A4D68',
  },
  roleTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  roleSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    lineHeight: 18,
  },
});
