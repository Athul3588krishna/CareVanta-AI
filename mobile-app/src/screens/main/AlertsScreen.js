import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { getSocket } from '../../services/socket';
import { COLORS, RADIUS, SPACING } from '../../config/theme';

export default function AlertsScreen() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await api.get('/alerts?limit=30');
      setAlerts(res.data || []);
    } catch {
      // Ignore transient errors
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
    const socket = getSocket();
    if (!socket) return undefined;

    const refresh = () => fetchAlerts();
    socket.on('alert:new', refresh);
    socket.on('alert:status_updated', refresh);
    socket.on('alert:escalated', refresh);

    return () => {
      socket.off('alert:new', refresh);
      socket.off('alert:status_updated', refresh);
      socket.off('alert:escalated', refresh);
    };
  }, [fetchAlerts]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAlerts();
    setRefreshing(false);
  };

  const updateStatus = async (alertId, status) => {
    try {
      await api.patch(`/alerts/${alertId}/status`, { status });
      fetchAlerts();
    } catch (err) {
      Alert.alert('Update Failed', err.message);
    }
  };

  const renderItem = ({ item }) => {
    const isPending = ['active', 'countdown'].includes(item.status);
    return (
      <View style={styles.card}>
        <View style={styles.topRow}>
          <Text style={styles.severity}>{item.severity?.toUpperCase()}</Text>
          <Text style={styles.status}>{item.status?.toUpperCase()}</Text>
        </View>

        <Text style={styles.message}>{item.message}</Text>
        <Text style={styles.meta}>
          User: {item.user?.name || 'N/A'} • {new Date(item.createdAt).toLocaleString()}
        </Text>

        {isPending && (
          <View style={styles.actions}>
            {user.role === 'user' ? (
              <>
                <TouchableOpacity
                  style={[styles.btn, styles.btnOutline]}
                  onPress={() => updateStatus(item._id, 'cancelled')}
                >
                  <Text style={styles.btnOutlineText}>Cancel Alert</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.btnOutline]}
                  onPress={() => updateStatus(item._id, 'false_alarm')}
                >
                  <Text style={styles.btnOutlineText}>False Alarm</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={[styles.btn, styles.btnPrimary]}
                  onPress={() => updateStatus(item._id, 'acknowledged')}
                >
                  <Text style={styles.btnPrimaryText}>Acknowledge</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.btnSuccess]}
                  onPress={() => updateStatus(item._id, 'resolved')}
                >
                  <Text style={styles.btnPrimaryText}>Resolve</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.list}
      data={alerts}
      keyExtractor={(item) => item._id}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListEmptyComponent={
        <Text style={styles.empty}>No emergency alerts recorded yet.</Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md, gap: SPACING.sm },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  severity: { color: COLORS.danger, fontWeight: '800', fontSize: 12 },
  status: { color: COLORS.primary, fontWeight: '700', fontSize: 12 },
  message: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  meta: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  actions: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm },
  btn: { flex: 1, paddingVertical: 10, borderRadius: RADIUS.sm, alignItems: 'center' },
  btnPrimary: { backgroundColor: COLORS.primary },
  btnSuccess: { backgroundColor: COLORS.success },
  btnOutline: { borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background },
  btnPrimaryText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
  btnOutlineText: { color: COLORS.text, fontWeight: '600', fontSize: 13 },
  empty: { textAlign: 'center', color: COLORS.textMuted, marginTop: SPACING.xl },
});
