import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';
import api, { storeToken, storeUser, getResolvedApiBaseUrl, API_BASE_URL_CANDIDATES } from '../services/api';
import { COLORS, shadow } from '../theme';

export default function LoginScreen({ navigation, route }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const selectedRole = ['hospital', 'admin'].includes(route?.params?.role) ? route.params.role : 'user';
  const isHospitalFlow = selectedRole === 'hospital';
  const isAdminFlow = selectedRole === 'admin';

  const handleLogin = async () => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token, user, role, accountStatus } = res.data;

      const actualRole = role || user?.role;
      if (isAdminFlow && actualRole !== 'admin') {
        Alert.alert('Role mismatch', 'This account is not an admin account.');
        return;
      }
      if (isHospitalFlow && actualRole !== 'hospital') {
        Alert.alert('Role mismatch', 'This account is not a hospital/blood bank account.');
        return;
      }
      if (!isHospitalFlow && !isAdminFlow && ['hospital', 'admin'].includes(actualRole)) {
        const msg = actualRole === 'hospital'
          ? 'This account is a hospital account. Please use hospital login.'
          : 'This account is an admin account. Please use admin login.';
        Alert.alert('Role mismatch', msg);
        return;
      }

      if (actualRole === 'hospital' && accountStatus && accountStatus !== 'approved') {
        Alert.alert('Approval pending', 'Your hospital registration is under review by the administrator.');
        return;
      }

      await storeToken(token);
      await storeUser({ ...user, role: actualRole, accountStatus: accountStatus || 'approved' });
      if (actualRole === 'admin') {
        navigation.replace('AdminDashboard');
      } else if (actualRole === 'hospital') {
        navigation.replace('HospitalDashboard');
      } else {
        navigation.replace('UserDashboard');
      }
    } catch (err) {
      console.error(err);
      const isTimeout = err?.code === 'ECONNABORTED' || /timeout/i.test(err?.message || '');
      const isNetworkError = !err?.response;

      if (isTimeout || isNetworkError) {
        const apiUrl = getResolvedApiBaseUrl();
        const triedUrls = API_BASE_URL_CANDIDATES.join(', ');
        Alert.alert(
          'Server unreachable',
          `Cannot reach ${apiUrl}. Tried: ${triedUrls}. If this keeps failing on a real phone, set EXPO_PUBLIC_API_URL in mobile/.env to your computer LAN IP (example: http://192.168.x.x:5000), keep phone and computer on the same Wi-Fi, and restart Expo.`
        );
        return;
      }

      const msg = err?.response?.data?.msg || 'Please check credentials and server URL.';
      if (err?.response?.status === 403 && isHospitalFlow) {
        Alert.alert('Approval pending', msg);
      } else {
        Alert.alert('Login failed', msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.kav}>
        <View style={styles.container}>
          <View style={styles.heroBox}>
            <Text style={styles.logo}>🩸</Text>
            <Text style={styles.appName}>BloodConnect</Text>
            <Text style={styles.tagline}>
              {isAdminFlow ? 'Administrator Login' : isHospitalFlow ? 'Hospital / Blood Bank Login' : 'Donor / Requester Login'}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <TextInput
              placeholder="Email address"
              placeholderTextColor={COLORS.placeholder}
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TextInput
              placeholder="Password"
              placeholderTextColor={COLORS.placeholder}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              style={styles.input}
            />
            <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleLogin} disabled={loading}>
              <Text style={styles.btnText}>{loading ? 'Logging in…' : 'Log In'}</Text>
            </TouchableOpacity>
            {!isAdminFlow ? (
              <TouchableOpacity
                style={styles.linkBtn}
                onPress={() => navigation.navigate(isHospitalFlow ? 'HospitalRegister' : 'UserRegister')}
              >
                <Text style={styles.linkText}>Don't have an account? <Text style={styles.linkBold}>Register</Text></Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.adminNote}>Admin accounts are provisioned by system setup.</Text>
            )}
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.replace('RoleSelection')}>
              <Text style={styles.backText}>Change role</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.primary },
  kav: { flex: 1 },
  container: { flex: 1, justifyContent: 'flex-end' },
  heroBox: { alignItems: 'center', paddingBottom: 40, paddingTop: 60 },
  logo: { fontSize: 56 },
  appName: { fontSize: 32, fontWeight: '800', color: COLORS.white, marginTop: 8, letterSpacing: 1 },
  tagline: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 6 },
  card: { backgroundColor: COLORS.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28, paddingBottom: 40 },
  cardTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginBottom: 20 },
  input: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: COLORS.text,
    marginBottom: 14,
  },
  btn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
    ...shadow,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: COLORS.white, fontWeight: '700', fontSize: 16 },
  linkBtn: { alignItems: 'center', marginTop: 18 },
  linkText: { color: COLORS.textSecondary, fontSize: 14 },
  linkBold: { color: COLORS.primary, fontWeight: '700' },
  adminNote: { textAlign: 'center', marginTop: 16, color: COLORS.textSecondary, fontSize: 13 },
  backBtn: { alignItems: 'center', marginTop: 12 },
  backText: { color: COLORS.placeholder, fontSize: 13 },
});