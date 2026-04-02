import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import api from '../services/api';
import { COLORS, shadow } from '../theme';

export default function CreateRequestScreen({ navigation }) {
  const [bloodGroup, setBloodGroup] = useState('');
  const [unitsNeeded, setUnitsNeeded] = useState('');
  const [hospitals, setHospitals] = useState([]);
  const [hospitalSearch, setHospitalSearch] = useState('');
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [urgency, setUrgency] = useState('urgent');
  const [loading, setLoading] = useState(false);
  const [loadingHospitals, setLoadingHospitals] = useState(true);

  const filteredHospitals = useMemo(() => {
    const term = hospitalSearch.trim().toLowerCase();
    if (!term) return hospitals;
    return hospitals.filter((h) => {
      const name = String(h.name || '').toLowerCase();
      const address = String(h.address || '').toLowerCase();
      return name.includes(term) || address.includes(term);
    });
  }, [hospitals, hospitalSearch]);

  const handleSubmit = async () => {
    const parsedUnits = Number.parseInt(unitsNeeded, 10);
    if (!bloodGroup || !selectedHospital?._id || Number.isNaN(parsedUnits) || parsedUnits <= 0) {
      Alert.alert('Missing information', 'Enter blood group, units and select a registered hospital.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        bloodGroup,
        unitsNeeded: parsedUnits,
        hospitalId: selectedHospital._id,
        urgency,
      };
      const res = await api.post('/requests', payload);
      const matched = Number(res?.data?.matchedDonorsCount || 0);
      const radiusKm = Number(res?.data?.matchingRadiusKm || 3);
      const pushSent = Number(res?.data?.notifications?.push?.sent || 0);
      const whatsappSent = Number(res?.data?.notifications?.whatsapp?.sent || 0);

      Alert.alert(
        'Request Sent',
        `Matched ${matched} donor(s) within ${radiusKm} km. App push sent: ${pushSent}. WhatsApp sent: ${whatsappSent}.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      console.error(err);
      Alert.alert('Request failed', err?.response?.data?.msg || 'Unable to create request now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const hospitalsRes = await api.get('/hospitals/approved');

        const approvedHospitals = Array.isArray(hospitalsRes.data) ? hospitalsRes.data : [];
        setHospitals(approvedHospitals);
      } catch (err) {
        console.error(err);
        Alert.alert('Load failed', 'Could not load approved hospitals right now.');
      } finally {
        setLoadingHospitals(false);
      }
    })();
  }, []);

  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  const urgencyOptions = [
    { value: 'critical', label: 'Critical', color: '#E53935' },
    { value: 'urgent', label: 'Urgent', color: '#FF9500' },
    { value: 'normal', label: 'Normal', color: '#34C759' },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <FlatList
          data={[]}
          renderItem={() => null}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scroll}
          ListHeaderComponent={(
            <>
              <Text style={styles.screenTitle}>New Blood Request</Text>

              <Text style={styles.label}>Blood Group Required</Text>
              <View style={styles.chipRow}>
                {bloodGroups.map((g) => (
                  <TouchableOpacity key={g} style={[styles.chip, bloodGroup === g && styles.chipSelected]} onPress={() => setBloodGroup(g)}>
                    <Text style={[styles.chipText, bloodGroup === g && styles.chipTextSelected]}>{g}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Urgency Level</Text>
              <View style={styles.chipRow}>
                {urgencyOptions.map((o) => (
                  <TouchableOpacity
                    key={o.value}
                    style={[styles.chip, urgency === o.value && { backgroundColor: o.color, borderColor: o.color }]}
                    onPress={() => setUrgency(o.value)}
                  >
                    <Text style={[styles.chipText, urgency === o.value && styles.chipTextSelected]}>{o.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Select Registered Hospital</Text>
              <TextInput
                placeholder="Search approved hospitals"
                placeholderTextColor={COLORS.placeholder}
                value={hospitalSearch}
                onChangeText={setHospitalSearch}
                style={styles.input}
              />

              {loadingHospitals ? (
                <View style={styles.loadingHospitalsBox}>
                  <ActivityIndicator color={COLORS.primary} />
                  <Text style={styles.loadingHospitalsText}>Loading approved hospitals…</Text>
                </View>
              ) : (
                <View style={styles.hospitalListBox}>
                  {filteredHospitals.length === 0 ? (
                    <Text style={styles.emptyHospitalsText}>No approved hospitals found.</Text>
                  ) : (
                    filteredHospitals.map((item) => {
                      const isSelected = selectedHospital?._id === item._id;
                      return (
                        <TouchableOpacity
                          key={item._id}
                          style={[styles.hospitalItem, isSelected && styles.hospitalItemSelected]}
                          onPress={() => setSelectedHospital(item)}
                        >
                          <Text style={[styles.hospitalItemName, isSelected && styles.hospitalItemNameSelected]}>
                            {item.name}
                          </Text>
                          <Text style={[styles.hospitalItemAddress, isSelected && styles.hospitalItemNameSelected]}>
                            {item.address || 'Address not provided'}
                          </Text>
                        </TouchableOpacity>
                      );
                    })
                  )}
                </View>
              )}

              {selectedHospital && (
                <View style={styles.selectedHospitalBadge}>
                  <Text style={styles.selectedHospitalText}>Selected: {selectedHospital.name}</Text>
                </View>
              )}

              <Text style={styles.label}>Units Needed</Text>
              <TextInput
                placeholder="e.g. 2"
                placeholderTextColor={COLORS.placeholder}
                value={unitsNeeded}
                onChangeText={setUnitsNeeded}
                keyboardType="numeric"
                style={styles.input}
              />

              <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleSubmit} disabled={loading}>
                <Text style={styles.btnText}>{loading ? 'Sending request…' : '🩸  Send Request'}</Text>
              </TouchableOpacity>
            </>
          )}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 24, paddingBottom: 40 },
  screenTitle: { fontSize: 24, fontWeight: '800', color: COLORS.text, marginBottom: 28 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 8, marginLeft: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 22 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.card },
  chipSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  chipTextSelected: { color: COLORS.white },
  input: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: COLORS.text,
    marginBottom: 22,
    ...shadow,
  },
  loadingHospitalsBox: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 14,
  },
  loadingHospitalsText: { marginTop: 8, color: COLORS.textSecondary, fontSize: 12 },
  hospitalListBox: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 8,
    marginBottom: 14,
    ...shadow,
  },
  hospitalItem: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    marginBottom: 8,
    backgroundColor: COLORS.bg,
  },
  hospitalItemSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  hospitalItemName: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  hospitalItemNameSelected: { color: COLORS.white },
  hospitalItemAddress: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  emptyHospitalsText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', paddingVertical: 8 },
  selectedHospitalBadge: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 14,
  },
  selectedHospitalText: { color: COLORS.primary, fontSize: 13, fontWeight: '700' },
  btn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center', ...shadow },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: COLORS.white, fontWeight: '700', fontSize: 16 },
});