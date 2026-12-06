import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import api from '../../services/api';
import { COLORS, RADIUS, SPACING } from '../../config/theme';

export default function ActivityScreen() {
  const [period, setPeriod] = useState('weekly');
  const [summary, setSummary] = useState(null);
  const [events, setEvents] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadActivity = useCallback(async () => {
    try {
      const [sumRes, eventsRes] = await Promise.all([
        api.get(`/monitoring/summary?period=${period}`),
        api.get('/monitoring/events?limit=25'),
      ]);
      setSummary(sumRes.data);
      setEvents(eventsRes.data || []);
    } catch {
      // Ignore transient errors
    }
  }, [period]);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadActivity();
    setRefreshing(false);
  };

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.list}
      data={events}
      keyExtractor={(item) => item._id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={
        <View style={styles.headerBlock}>
          <View style={styles.toggleRow}>
            {['daily', 'weekly'].map((p) => (
              <TouchableOpacity
                key={p}
                style={[styles.toggleBtn, period === p && styles.toggleActive]}
                onPress={() => setPeriod(p)}
              >
                <Text style={[styles.toggleText, period === p && styles.toggleTextActive]}>
                  {p === 'daily' ? 'Daily (24h)' : 'Weekly (7d)'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>
              Summary ({summary?.totalEvents ?? 0} total events)
            </Text>
            {(summary?.byCategory || []).map((cat) => (
              <View key={cat.category} style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{cat.category}</Text>
                <Text style={styles.summaryCount}>{cat.count}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Recent Detections</Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.eventCard}>
          <View style={styles.eventTop}>
            <Text style={styles.category}>{item.activityCategory}</Text>
            <Text style={styles.confidence}>
              {Math.round((item.confidenceScore || 0) * 100)}% conf.
            </Text>
          </View>
          <Text style={styles.meta}>
            Camera: {item.cameraId} • {new Date(item.detectedAt).toLocaleString()}
          </Text>
          {item.xaiExplanation?.summary && (
            <View style={styles.xaiBox}>
              <Text style={styles.xaiTitle}>Explainable AI (XAI):</Text>
              <Text style={styles.xaiText}>{item.xaiExplanation.summary}</Text>
            </View>
          )}
        </View>
      )}
      ListEmptyComponent={
        <Text style={styles.empty}>No monitoring events recorded yet.</Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md, gap: SPACING.sm },
  headerBlock: { gap: SPACING.sm, marginBottom: SPACING.xs },
  toggleRow: { flexDirection: 'row', gap: SPACING.sm },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: 'center',
  },
  toggleActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  toggleText: { fontWeight: '700', color: COLORS.textMuted },
  toggleTextActive: { color: COLORS.white },
  summaryCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  summaryLabel: { color: COLORS.textMuted, fontSize: 14 },
  summaryCount: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginTop: 4 },
  eventCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  eventTop: { flexDirection: 'row', justifyContent: 'space-between' },
  category: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  confidence: { fontSize: 13, fontWeight: '700', color: COLORS.secondary },
  meta: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  xaiBox: {
    marginTop: 8,
    backgroundColor: COLORS.primaryLight,
    padding: 8,
    borderRadius: RADIUS.sm,
  },
  xaiTitle: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  xaiText: { fontSize: 12, color: COLORS.text, marginTop: 2 },
  empty: { textAlign: 'center', color: COLORS.textMuted, marginTop: SPACING.lg },
});
