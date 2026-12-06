import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { COLORS, RADIUS, SPACING } from '../../config/theme';

export default function ProfileScreen() {
  const { user, caretakerProfile, logout, refreshProfile } = useAuth();
  const [caretakers, setCaretakers] = useState([]);

  useEffect(() => {
    if (user.role === 'user') {
      api
        .get('/caretakers?availabilityStatus=available')
        .then((res) => setCaretakers(res.data || []))
        .catch(() => {});
    }
  }, [user.role]);

  const updateAvailability = async (availabilityStatus) => {
    try {
      await api.patch('/caretakers/availability', { availabilityStatus });
      await refreshProfile();
      Alert.alert('Updated', `Availability set to ${availabilityStatus}`);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const requestCaretaker = async (caretakerId) => {
    try {
      await api.post('/assignments', {
        caretakerId,
        notes: 'Requested via CareVanta AI mobile app',
      });
      Alert.alert('Request Sent', 'Caretaker assignment request submitted.');
    } catch (err) {
      Alert.alert('Request Failed', err.message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.meta}>{user.email}</Text>
        <Text style={styles.meta}>Role: {user.role.toUpperCase()}</Text>
        {user.phone ? <Text style={styles.meta}>Phone: {user.phone}</Text> : null}
      </View>

      {user.role === 'caretaker' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Availability Status</Text>
          <View style={styles.row}>
            {['available', 'busy', 'offline'].map((status) => {
              const active = caretakerProfile?.availabilityStatus === status;
              return (
                <TouchableOpacity
                  key={status}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => updateAvailability(status)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {status.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {user.role === 'user' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Available Caretakers</Text>
          {caretakers.map((ct) => (
            <View key={ct._id} style={styles.caretakerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.ctName}>{ct.user?.name || 'Caretaker'}</Text>
                <Text style={styles.ctMeta}>{ct.user?.email}</Text>
              </View>
              <TouchableOpacity
                style={styles.requestBtn}
                onPress={() => requestCaretaker(ct._id)}
              >
                <Text style={styles.requestBtnText}>Request</Text>
              </TouchableOpacity>
            </View>
          ))}
          {caretakers.length === 0 && (
            <Text style={styles.meta}>No available caretakers listed right now.</Text>
          )}
        </View>
      )}

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, gap: SPACING.md },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  meta: { fontSize: 14, color: COLORS.textMuted },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  chipActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  chipTextActive: { color: COLORS.primary },
  caretakerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  ctName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  ctMeta: { fontSize: 12, color: COLORS.textMuted },
  requestBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  requestBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
  logoutBtn: {
    backgroundColor: COLORS.danger,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { color: COLORS.white, fontWeight: '700', fontSize: 16 },
});
