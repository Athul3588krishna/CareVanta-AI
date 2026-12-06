import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { getSocket } from '../../services/socket';
import { COLORS, RADIUS, SPACING } from '../../config/theme';

export default function DashboardScreen({ navigation }) {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [summaryRes, alertsRes] = await Promise.all([
        api.get('/monitoring/summary?period=daily'),
        api.get('/alerts?limit=5'),
      ]);
      setSummary(summaryRes.data);
      setActiveAlerts(
        (alertsRes.data || []).filter((a) => ['active', 'countdown'].includes(a.status))
      );

      if (user.role === 'caretaker') {
        const assignedRes = await api.get('/caretakers/me/assigned-users');
        setAssignments(assignedRes.data || []);
      } else {
        const assignRes = await api.get('/assignments?status=active');
        setAssignments(assignRes.data || []);
      }
    } catch {
      // Handled gracefully on initial load
    }
  }, [user.role]);

  useEffect(() => {
    loadDashboard();
    const socket = getSocket();
    if (!socket) return undefined;

    const handleAlertUpdate = () => loadDashboard();
    socket.on('alert:new', handleAlertUpdate);
    socket.on('alert:escalated', handleAlertUpdate);
    socket.on('alert:status_updated', handleAlertUpdate);

    return () => {
      socket.off('alert:new', handleAlertUpdate);
      socket.off('alert:escalated', handleAlertUpdate);
      socket.off('alert:status_updated', handleAlertUpdate);
    };
  }, [loadDashboard]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
  };

  const triggerSos = () => {
    Alert.alert(
      'Trigger Emergency SOS?',
      'This will immediately notify your assigned caretakers.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send SOS',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.post('/alerts', {
                severity: 'critical',
                status: 'active',
                message: 'Manual SOS triggered from mobile app',
              });
              Alert.alert('SOS Sent', 'Emergency alert has been dispatched.');
              loadDashboard();
            } catch (err) {
              Alert.alert('Failed', err.message);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.headerCard}>
        <Text style={styles.greeting}>Hello, {user.name}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleBadgeText}>{user.role.toUpperCase()}</Text>
        </View>
      </View>

      {user.role === 'user' && (
        <TouchableOpacity style={styles.sosButton} onPress={triggerSos}>
          <Text style={styles.sosTitle}>EMERGENCY SOS</Text>
          <Text style={styles.sosSub}>Tap to alert your caretaker immediately</Text>
        </TouchableOpacity>
      )}

      {activeAlerts.length > 0 && (
        <TouchableOpacity
          style={styles.alertBanner}
          onPress={() => navigation.navigate('Alerts')}
        >
          <Text style={styles.alertBannerTitle}>
            {activeAlerts.length} Active Emergency Alert{activeAlerts.length > 1 ? 's' : ''}
          </Text>
          <Text style={styles.alertBannerSub}>Tap to view or respond</Text>
        </TouchableOpacity>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>24-Hour Monitoring Status</Text>
        <Text style={styles.statBig}>{summary?.totalEvents ?? 0} Events</Text>
        {(summary?.byCategory || []).map((item) => (
          <View key={item.category} style={styles.row}>
            <Text style={styles.rowLabel}>{item.category}</Text>
            <Text style={styles.rowValue}>{item.count}</Text>
          </View>
        ))}
        {(!summary?.byCategory || summary.byCategory.length === 0) && (
          <Text style={styles.emptyText}>No monitoring events recorded in the last 24 hours.</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {user.role === 'caretaker' ? 'Assigned Users' : 'Assigned Caretakers'}
        </Text>
        {assignments.map((item) => {
          const person =
            user.role === 'caretaker' ? item.user : item.caretaker?.user;
          return (
            <View key={item._id} style={styles.personItem}>
              <Text style={styles.personName}>{person?.name || 'Unknown'}</Text>
              <Text style={styles.personMeta}>
                {person?.phone || person?.email || 'No contact info'} • Care: {item.careStatus}
              </Text>
            </View>
          );
        })}
        {assignments.length === 0 && (
          <Text style={styles.emptyText}>No active assignments yet.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, gap: SPACING.md },
  headerCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  roleBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  roleBadgeText: { color: COLORS.primary, fontWeight: '700', fontSize: 12 },
  sosButton: {
    backgroundColor: COLORS.danger,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  sosTitle: { color: COLORS.white, fontSize: 22, fontWeight: '800', letterSpacing: 1 },
  sosSub: { color: COLORS.dangerLight, fontSize: 13, marginTop: 4 },
  alertBanner: {
    backgroundColor: COLORS.warningLight,
    borderColor: COLORS.warning,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  alertBannerTitle: { color: COLORS.warning, fontWeight: '800', fontSize: 16 },
  alertBannerSub: { color: COLORS.text, fontSize: 13, marginTop: 2 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  statBig: { fontSize: 24, fontWeight: '800', color: COLORS.primary, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  rowLabel: { color: COLORS.text, fontSize: 14 },
  rowValue: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  personItem: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  personName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  personMeta: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  emptyText: { color: COLORS.textMuted, fontSize: 14 },
});
