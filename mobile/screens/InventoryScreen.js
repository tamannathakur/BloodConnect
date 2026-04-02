import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';
import { COLORS, shadow } from '../theme';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function InventoryScreen() {
  const [inventory, setInventory] = useState({});
  const [edits, setEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/hospital/inventory');
      const inv = res.data.inventory || {};
      setInventory(inv);
      const initial = {};
      BLOOD_GROUPS.forEach(g => { initial[g] = String(inv[g] ?? 0); });
      setEdits(initial);
    } catch (err) {
      Alert.alert('Error', 'Could not load inventory.');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const adjust = (group, delta) => {
    setEdits(prev => {
      const current = parseInt(prev[group] ?? '0', 10);
      const next = Math.max(0, current + delta);
      return { ...prev, [group]: String(next) };
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = {};
      BLOOD_GROUPS.forEach(g => { payload[g] = parseInt(edits[g] ?? '0', 10); });
      await api.patch('/hospital/inventory', { inventory: payload });
      setInventory(payload);
      Alert.alert('Saved', 'Inventory updated successfully.');
    } catch (err) {
      Alert.alert('Error', 'Could not save inventory.');
    } finally {
      setSaving(false);
    }
  };

  const totalUnits = BLOOD_GROUPS.reduce((sum, g) => sum + (parseInt(edits[g] ?? '0', 10) || 0), 0);

  if (loading) {
    return <View style={styles.center}><ActivityIndicator color={COLORS.primary} /></View>;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* Summary card */}
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{totalUnits}</Text>
            <Text style={styles.summaryLabel}>Total Units on Hand</Text>
          </View>

          {/* Blood group grid */}
          <Text style={styles.sectionTitle}>Blood Group Stock</Text>
          <View style={styles.grid}>
            {BLOOD_GROUPS.map(group => {
              const val = parseInt(edits[group] ?? '0', 10) || 0;
              const stockLevel = val === 0 ? 'empty' : val < 5 ? 'low' : 'good';
              const bgColor = stockLevel === 'good' ? '#E8F5E9' : stockLevel === 'low' ? '#FFF3E0' : '#FFEBEE';
              const textColor = stockLevel === 'good' ? COLORS.success : stockLevel === 'low' ? COLORS.warning : COLORS.primary;
              return (
                <View key={group} style={[styles.cell, { backgroundColor: bgColor }]}>
                  <Text style={[styles.cellGroup, { color: textColor }]}>{group}</Text>
                  <View style={styles.counterRow}>
                    <TouchableOpacity style={styles.btn} onPress={() => adjust(group, -1)}>
                      <Text style={styles.btnText}>−</Text>
                    </TouchableOpacity>
                    <TextInput
                      style={styles.input}
                      value={edits[group]}
                      onChangeText={v => setEdits(prev => ({ ...prev, [group]: v.replace(/[^0-9]/g, '') }))}
                      keyboardType="numeric"
                      textAlign="center"
                    />
                    <TouchableOpacity style={[styles.btn, { backgroundColor: textColor }]} onPress={() => adjust(group, 1)}>
                      <Text style={[styles.btnText, { color: COLORS.white }]}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Save */}
          <TouchableOpacity style={styles.saveBtn} onPress={save} disabled={saving}>
            {saving ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.saveBtnText}>Save Inventory</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 20, paddingBottom: 40 },
  summaryCard: {
    backgroundColor: COLORS.primary, borderRadius: 20, padding: 28, alignItems: 'center', marginBottom: 24, ...shadow,
  },
  summaryNum: { fontSize: 48, fontWeight: '900', color: COLORS.white },
  summaryLabel: { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  cell: { width: '47%', borderRadius: 16, padding: 14, ...shadow },
  cellGroup: { fontSize: 20, fontWeight: '900', textAlign: 'center', marginBottom: 10 },
  counterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  btn: {
    width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  btnText: { fontSize: 20, fontWeight: '700', color: COLORS.text, lineHeight: 22 },
  input: {
    flex: 1, marginHorizontal: 6, borderBottomWidth: 1, borderBottomColor: COLORS.border,
    fontSize: 18, fontWeight: '700', color: COLORS.text, paddingVertical: 2,
  },
  saveBtn: {
    backgroundColor: COLORS.primary, borderRadius: 16, padding: 18, alignItems: 'center', ...shadow,
  },
  saveBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
});
