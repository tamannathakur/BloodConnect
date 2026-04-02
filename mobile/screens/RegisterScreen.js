import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  SafeAreaView,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import api, { storeToken, storeUser } from '../services/api';
import { COLORS } from '../theme';

const DEMO_LOCATION_OPTIONS = [
  { key: 'aiims', label: 'AIIMS Delhi zone', location: { lat: 28.5672, lng: 77.2100 } },
  { key: 'safdarjung', label: 'Safdarjung zone', location: { lat: 28.5689, lng: 77.2050 } },
  { key: 'maxSaket', label: 'Max Saket zone', location: { lat: 28.5245, lng: 77.2066 } },
  { key: 'apollo', label: 'Apollo Sarita Vihar zone', location: { lat: 28.5355, lng: 77.2880 } },
  { key: 'fortis', label: 'Fortis Vasant Kunj zone', location: { lat: 28.5204, lng: 77.1550 } },
  { key: 'far', label: 'Far away zone', location: { lat: 28.6400, lng: 77.3500 } },
];

export default function RegisterScreen({ navigation, route }) {
  const selectedRole = route?.params?.role === 'hospital' ? 'hospital' : 'user';
  const isHospitalFlow = selectedRole === 'hospital';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [phone, setPhone] = useState('');
  const [hospitalName, setHospitalName] = useState('');
  const [address, setAddress] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [locationKey, setLocationKey] = useState('aiims');
  const [loading, setLoading] = useState(false);

  const selectedLocation = DEMO_LOCATION_OPTIONS.find((option) => option.key === locationKey)?.location;

  const handleRegister = async () => {
    if (!name || !email || !phone || !password) {
      Alert.alert('Missing information', 'Please complete all required fields.');
      return;
    }
    if (!isHospitalFlow && !bloodGroup) {
      Alert.alert('Missing information', 'Please select a blood group.');
      return;
    }
    if (isHospitalFlow && (!hospitalName || !address || !licenseNumber)) {
      Alert.alert('Missing information', 'Hospital name, address, and license are required.');
      return;
    }
    if (!selectedLocation) {
      Alert.alert('Location required', 'Please select a demo location to continue.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        role: selectedRole,
        name,
        email,
        phone,
        password,
      };

      payload.location = selectedLocation;

      if (isHospitalFlow) {
        payload.hospitalName = hospitalName || name;
        payload.address = address;
        payload.licenseNumber = licenseNumber;
      } else {
        payload.bloodGroup = bloodGroup;
      }

      const res = await api.post('/auth/register', payload);

      if (isHospitalFlow) {
        Alert.alert(
          'Registration submitted',
          'Your hospital account is pending verification. Please log in after approval.',
          [{ text: 'OK', onPress: () => navigation.replace('HospitalLogin') }]
        );
        return;
      }

      const { token, user, role, accountStatus } = res.data;
      await storeToken(token);
      await storeUser({ ...user, role, accountStatus: accountStatus || 'approved' });
      navigation.replace('UserDashboard');
    } catch (err) {
      console.error(err);
      Alert.alert('Registration failed', err?.response?.data?.msg || 'Please check inputs and try again.');
    } finally {
      setLoading(false);
    }
  };

  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.logo}>🩸</Text>
            <Text style={styles.appName}>BloodConnect</Text>
            <Text style={styles.headerSub}>
              {isHospitalFlow ? 'Hospital / Blood Bank Registration' : 'Donor / Requester Registration'}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Create Account</Text>

            <Text style={styles.label}>{isHospitalFlow ? 'Contact Person Name' : 'Full Name'}</Text>
            <TextInput
              placeholder="Your full name"
              placeholderTextColor={COLORS.placeholder}
              value={name}
              onChangeText={setName}
              style={styles.input}
              autoCapitalize="words"
            />

            {isHospitalFlow && (
              <>
                <Text style={styles.label}>Hospital / Blood Bank Name</Text>
                <TextInput
                  placeholder="e.g. City General Hospital"
                  placeholderTextColor={COLORS.placeholder}
                  value={hospitalName}
                  onChangeText={setHospitalName}
                  style={styles.input}
                  autoCapitalize="words"
                />

                <Text style={styles.label}>Address</Text>
                <TextInput
                  placeholder="Full address"
                  placeholderTextColor={COLORS.placeholder}
                  value={address}
                  onChangeText={setAddress}
                  style={styles.input}
                />

                <Text style={styles.label}>License / Verification Number</Text>
                <TextInput
                  placeholder="Hospital license number"
                  placeholderTextColor={COLORS.placeholder}
                  value={licenseNumber}
                  onChangeText={setLicenseNumber}
                  style={styles.input}
                  autoCapitalize="characters"
                />
              </>
            )}

            <Text style={styles.label}>Email</Text>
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

            <Text style={styles.label}>Phone</Text>
            <TextInput
              placeholder="Phone number"
              placeholderTextColor={COLORS.placeholder}
              value={phone}
              onChangeText={setPhone}
              style={styles.input}
              keyboardType="phone-pad"
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              placeholder="Min 6 characters"
              placeholderTextColor={COLORS.placeholder}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              style={styles.input}
            />

            {!isHospitalFlow && (
              <>
                <Text style={styles.label}>Blood Group</Text>
                <View style={styles.chipRow}>
                  {bloodGroups.map((g) => (
                    <TouchableOpacity key={g} style={[styles.chip, bloodGroup === g && styles.chipSelected]} onPress={() => setBloodGroup(g)}>
                      <Text style={[styles.chipText, bloodGroup === g && styles.chipTextSelected]}>{g}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            <Text style={styles.label}>Demo Location Zone</Text>
            <View style={styles.chipRow}>
              {DEMO_LOCATION_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.key}
                  style={[styles.chip, locationKey === option.key && styles.chipSelected]}
                  onPress={() => setLocationKey(option.key)}
                >
                  <Text style={[styles.chipText, locationKey === option.key && styles.chipTextSelected]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleRegister} disabled={loading}>
              <Text style={styles.btnText}>{loading ? 'Creating account…' : 'Register'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkBtn}
              onPress={() => navigation.navigate(isHospitalFlow ? 'HospitalLogin' : 'UserLogin')}
            >
              <Text style={styles.linkText}>Already have an account? <Text style={styles.linkBold}>Log In</Text></Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.replace('RoleSelection')}>
              <Text style={styles.backText}>Change role</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.primary },
  scroll: { flexGrow: 1, justifyContent: 'flex-end' },
  header: { alignItems: 'center', paddingVertical: 28 },
  logo: { fontSize: 44 },
  appName: { fontSize: 26, fontWeight: '800', color: COLORS.white, marginTop: 6, letterSpacing: 1 },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  card: { backgroundColor: COLORS.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  cardTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6, marginLeft: 2 },
  input: { backgroundColor: COLORS.bg, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: COLORS.text, marginBottom: 16 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.bg },
  chipSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  chipTextSelected: { color: COLORS.white },
  btn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginTop: 4 },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: COLORS.white, fontWeight: '700', fontSize: 16 },
  linkBtn: { alignItems: 'center', marginTop: 18 },
  linkText: { color: COLORS.textSecondary, fontSize: 14 },
  linkBold: { color: COLORS.primary, fontWeight: '700' },
  backBtn: { alignItems: 'center', marginTop: 10 },
  backText: { color: COLORS.placeholder, fontSize: 13 },
});