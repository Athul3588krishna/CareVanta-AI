import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { COLORS, RADIUS, SPACING } from '../../config/theme';

export default function MedicalScreen() {
  const { user } = useAuth();
  const [targetUserId, setTargetUserId] = useState(user.role === 'user' ? user._id : '');
  const [assignedUsers, setAssignedUsers] = useState([]);
  const [records, setRecords] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const [bloodGroup, setBloodGroup] = useState('Unknown');
  const [allergiesText, setAllergiesText] = useState('');
  const [conditionsText, setConditionsText] = useState('');
  const [doctorNotes, setDoctorNotes] = useState('');

  const loadMedicalData = useCallback(async () => {
    try {
      let activeUserId = targetUserId;
      if (user.role === 'caretaker') {
        const assignedRes = await api.get('/caretakers/me/assigned-users');
        const list = (assignedRes.data || []).map((a) => a.user).filter(Boolean);
        setAssignedUsers(list);
        if (!activeUserId && list.length > 0) {
          activeUserId = list[0]._id;
          setTargetUserId(activeUserId);
        }
      }

      if (activeUserId) {
        const res = await api.get(`/medical-records/${activeUserId}`);
        setRecords(res.data || []);
      }
    } catch {
      // Handled gracefully
    }
  }, [targetUserId, user.role]);

  useEffect(() => {
    loadMedicalData();
  }, [loadMedicalData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMedicalData();
    setRefreshing(false);
  };

  const handleAddRecord = async () => {
    if (!targetUserId) {
      Alert.alert('No User Selected', 'Please select an assigned user first.');
      return;
    }

    try {
      await api.post('/medical-records', {
        userId: targetUserId,
        bloodGroup,
        allergies: allergiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        chronicConditions: conditionsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        doctorNotes: doctorNotes.trim() || undefined,
      });
      setAllergiesText('');
      setConditionsText('');
      setDoctorNotes('');
      Alert.alert('Saved', 'Medical record added.');
      loadMedicalData();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {user.role === 'caretaker' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Select Assigned User</Text>
          <View style={styles.chipRow}>
            {assignedUsers.map((u) => (
              <TouchableOpacity
                key={u._id}
                style={[styles.chip, targetUserId === u._id && styles.chipActive]}
                onPress={() => setTargetUserId(u._id)}
              >
                <Text
                  style={[styles.chipText, targetUserId === u._id && styles.chipTextActive]}
                >
                  {u.name}
                </Text>
              </TouchableOpacity>
            ))}
            {assignedUsers.length === 0 && (
              <Text style={styles.emptyText}>No assigned users found.</Text>
            )}
          </View>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Add Medical Record</Text>
        <TextInput
          style={styles.input}
          placeholder="Blood Group (e.g. O+, A-, Unknown)"
          value={bloodGroup}
          onChangeText={setBloodGroup}
        />
        <TextInput
          style={styles.input}
          placeholder="Allergies (comma separated)"
          value={allergiesText}
          onChangeText={setAllergiesText}
        />
        <TextInput
          style={styles.input}
          placeholder="Chronic Conditions (comma separated)"
          value={conditionsText}
          onChangeText={setConditionsText}
        />
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Doctor Notes"
          value={doctorNotes}
          onChangeText={setDoctorNotes}
          multiline
        />
        <TouchableOpacity style={styles.button} onPress={handleAddRecord}>
          <Text style={styles.buttonText}>Save Record</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Medical History</Text>
        {records.map((rec) => (
          <View key={rec._id} style={styles.recordItem}>
            <Text style={styles.recordBlood}>Blood Group: {rec.bloodGroup}</Text>
            <Text style={styles.recordMeta}>
              Allergies: {(rec.allergies || []).join(', ') || 'None'}
            </Text>
            <Text style={styles.recordMeta}>
              Conditions: {(rec.chronicConditions || []).join(', ') || 'None'}
            </Text>
            {rec.doctorNotes ? (
              <Text style={styles.recordNotes}>Notes: {rec.doctorNotes}</Text>
            ) : null}
          </View>
        ))}
        {records.length === 0 && (
          <Text style={styles.emptyText}>No medical records available.</Text>
        )}
      </View>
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
    gap: SPACING.xs,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  chipText: { color: COLORS.textMuted, fontWeight: '600' },
  chipTextActive: { color: COLORS.primary },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.background,
    fontSize: 14,
  },
  multiline: { minHeight: 70, textAlignVertical: 'top' },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
  recordItem: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  recordBlood: { fontWeight: '700', color: COLORS.primary, fontSize: 14 },
  recordMeta: { color: COLORS.text, fontSize: 13, marginTop: 2 },
  recordNotes: { color: COLORS.textMuted, fontSize: 13, marginTop: 2 },
  emptyText: { color: COLORS.textMuted, fontSize: 14 },
});
