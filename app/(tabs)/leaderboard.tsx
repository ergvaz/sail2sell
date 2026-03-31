import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Trophy, TrendingUp, DollarSign, Target, Crown } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/auth';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Colors, Spacing, Typography, Radius } from '@/constants/theme';
import type { LeaderboardEntry } from '@/types';

type Period = 'week' | 'month' | 'all';
type Metric = 'revenue' | 'sales' | 'closing_rate';

const MOCK_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, user_id: '1', display_name: 'Alex Rivera', total_revenue: 48200, total_sales: 34, closing_rate: 72, badge: '🏆 Top Closer' },
  { rank: 2, user_id: '2', display_name: 'Jordan Lee', total_revenue: 41500, total_sales: 28, closing_rate: 68, badge: '🔥 On Fire' },
  { rank: 3, user_id: '3', display_name: 'Sam Mitchell', total_revenue: 38900, total_sales: 31, closing_rate: 65, badge: '⚡ Rising Star' },
  { rank: 4, user_id: '4', display_name: 'Casey Morgan', total_revenue: 32100, total_sales: 24, closing_rate: 61, badge: null },
  { rank: 5, user_id: '5', display_name: 'Taylor Brooks', total_revenue: 28400, total_sales: 22, closing_rate: 58, badge: null },
  { rank: 6, user_id: '6', display_name: 'Riley Chen', total_revenue: 24700, total_sales: 19, closing_rate: 55, badge: null },
  { rank: 7, user_id: '7', display_name: 'Drew Garcia', total_revenue: 21300, total_sales: 17, closing_rate: 52, badge: null },
  { rank: 8, user_id: '8', display_name: 'Quinn Torres', total_revenue: 18900, total_sales: 15, closing_rate: 49, badge: null },
];

const RANK_COLORS: Record<number, string> = {
  1: '#FFD700',
  2: '#C0C0C0',
  3: '#CD7F32',
};

export default function LeaderboardScreen() {
  const { session } = useAuthStore();
  const [entries, setEntries] = useState<LeaderboardEntry[]>(MOCK_LEADERBOARD);
  const [period, setPeriod] = useState<Period>('month');
  const [metric, setMetric] = useState<Metric>('revenue');
  const [refreshing, setRefreshing] = useState(false);
  const [myRank, setMyRank] = useState<number | null>(null);

  const userId = session?.user?.id;

  useEffect(() => {
    loadLeaderboard();
  }, [period, metric]);

  const loadLeaderboard = async () => {
    // In production: fetch from Supabase leaderboard view
    // For now using mock data with slight variation per period
    const shuffled = [...MOCK_LEADERBOARD]
      .map((e) => ({
        ...e,
        total_revenue: Math.floor(e.total_revenue * (0.7 + Math.random() * 0.6)),
        total_sales: Math.floor(e.total_sales * (0.7 + Math.random() * 0.6)),
      }))
      .sort((a, b) => {
        if (metric === 'revenue') return b.total_revenue - a.total_revenue;
        if (metric === 'sales') return b.total_sales - a.total_sales;
        return b.closing_rate - a.closing_rate;
      })
      .map((e, i) => ({ ...e, rank: i + 1 }));
    setEntries(shuffled);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLeaderboard();
    setRefreshing(false);
  };

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Leaderboard</Text>
          <Text style={styles.subtitle}>Pull to refresh • Mock data</Text>
        </View>

        {/* Period filter */}
        <View style={styles.filterRow}>
          {(['week', 'month', 'all'] as Period[]).map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => setPeriod(p)}
              style={[styles.filterBtn, period === p && styles.filterBtnActive]}
            >
              <Text style={[styles.filterBtnText, period === p && styles.filterBtnTextActive]}>
                {p === 'all' ? 'All Time' : p === 'week' ? 'This Week' : 'This Month'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Metric selector */}
        <View style={styles.metricRow}>
          {(['revenue', 'sales', 'closing_rate'] as Metric[]).map((m) => (
            <TouchableOpacity
              key={m}
              onPress={() => setMetric(m)}
              style={[styles.metricBtn, metric === m && styles.metricBtnActive]}
            >
              {m === 'revenue' && <DollarSign size={14} color={metric === m ? Colors.accent : Colors.textMuted} />}
              {m === 'sales' && <TrendingUp size={14} color={metric === m ? Colors.accent : Colors.textMuted} />}
              {m === 'closing_rate' && <Target size={14} color={metric === m ? Colors.accent : Colors.textMuted} />}
              <Text style={[styles.metricBtnText, metric === m && styles.metricBtnTextActive]}>
                {m === 'closing_rate' ? 'Close Rate' : m.charAt(0).toUpperCase() + m.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Top 3 podium */}
        <View style={styles.podium}>
          {/* 2nd place */}
          {top3[1] && (
            <View style={styles.podiumItem}>
              <View style={[styles.avatar, { borderColor: RANK_COLORS[2] }]}>
                <Text style={styles.avatarText}>{top3[1].display_name[0]}</Text>
              </View>
              <Text style={styles.podiumName} numberOfLines={1}>{top3[1].display_name.split(' ')[0]}</Text>
              <View style={[styles.podiumBlock, styles.podiumBlock2]}>
                <Text style={[styles.podiumRank, { color: RANK_COLORS[2] }]}>2nd</Text>
                <Text style={styles.podiumValue}>{getMetricValue(top3[1], metric)}</Text>
              </View>
            </View>
          )}

          {/* 1st place */}
          {top3[0] && (
            <View style={[styles.podiumItem, styles.podiumItem1]}>
              <Crown size={24} color={RANK_COLORS[1]} />
              <View style={[styles.avatar, styles.avatar1, { borderColor: RANK_COLORS[1] }]}>
                <Text style={[styles.avatarText, styles.avatarText1]}>{top3[0].display_name[0]}</Text>
              </View>
              <Text style={styles.podiumName} numberOfLines={1}>{top3[0].display_name.split(' ')[0]}</Text>
              {top3[0].badge && <Text style={styles.badge}>{top3[0].badge}</Text>}
              <View style={[styles.podiumBlock, styles.podiumBlock1]}>
                <Text style={[styles.podiumRank, { color: RANK_COLORS[1] }]}>1st</Text>
                <Text style={styles.podiumValue}>{getMetricValue(top3[0], metric)}</Text>
              </View>
            </View>
          )}

          {/* 3rd place */}
          {top3[2] && (
            <View style={styles.podiumItem}>
              <View style={[styles.avatar, { borderColor: RANK_COLORS[3] }]}>
                <Text style={styles.avatarText}>{top3[2].display_name[0]}</Text>
              </View>
              <Text style={styles.podiumName} numberOfLines={1}>{top3[2].display_name.split(' ')[0]}</Text>
              <View style={[styles.podiumBlock, styles.podiumBlock3]}>
                <Text style={[styles.podiumRank, { color: RANK_COLORS[3] }]}>3rd</Text>
                <Text style={styles.podiumValue}>{getMetricValue(top3[2], metric)}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Rest of leaderboard */}
        <Card style={styles.listCard}>
          {rest.map((entry, i) => (
            <View key={entry.user_id} style={[styles.listRow, i === rest.length - 1 && { borderBottomWidth: 0 }]}>
              <Text style={styles.listRank}>{entry.rank}</Text>
              <View style={styles.listAvatar}>
                <Text style={styles.listAvatarText}>{entry.display_name[0]}</Text>
              </View>
              <View style={styles.listInfo}>
                <Text style={styles.listName}>{entry.display_name}</Text>
                {entry.badge && <Text style={styles.listBadge}>{entry.badge}</Text>}
              </View>
              <Text style={styles.listValue}>{getMetricValue(entry, metric)}</Text>
            </View>
          ))}
        </Card>

        {/* My stats */}
        <Card style={styles.myCard}>
          <Text style={styles.myTitle}>Your Standing</Text>
          <Text style={styles.mySubtitle}>Add more leads to climb the ranks</Text>
          <View style={styles.myStats}>
            <View style={styles.myStat}>
              <Text style={styles.myStatValue}>—</Text>
              <Text style={styles.myStatLabel}>Rank</Text>
            </View>
            <View style={styles.myStat}>
              <Text style={styles.myStatValue}>$0</Text>
              <Text style={styles.myStatLabel}>Revenue</Text>
            </View>
            <View style={styles.myStat}>
              <Text style={styles.myStatValue}>0%</Text>
              <Text style={styles.myStatLabel}>Close Rate</Text>
            </View>
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function getMetricValue(entry: LeaderboardEntry, metric: Metric): string {
  if (metric === 'revenue') return `$${(entry.total_revenue / 1000).toFixed(1)}k`;
  if (metric === 'sales') return `${entry.total_sales} sales`;
  return `${entry.closing_rate}%`;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxl },
  header: { gap: 2 },
  title: { ...Typography.h2, color: Colors.textPrimary },
  subtitle: { ...Typography.micro, color: Colors.textMuted },

  filterRow: {
    flexDirection: 'row',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: Radius.sm },
  filterBtnActive: { backgroundColor: Colors.bgElevated },
  filterBtnText: { ...Typography.bodySmall, color: Colors.textMuted, fontWeight: '500' },
  filterBtnTextActive: { color: Colors.textPrimary },

  metricRow: { flexDirection: 'row', gap: Spacing.sm },
  metricBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metricBtnActive: { borderColor: Colors.accent, backgroundColor: Colors.accentGlow },
  metricBtnText: { ...Typography.micro, color: Colors.textMuted, fontWeight: '500' },
  metricBtnTextActive: { color: Colors.accent },

  // Podium
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  podiumItem: { alignItems: 'center', flex: 1, gap: 4 },
  podiumItem1: { flex: 1.2 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.bgElevated,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar1: { width: 60, height: 60, borderRadius: 30 },
  avatarText: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  avatarText1: { fontSize: 22 },
  podiumName: { ...Typography.micro, color: Colors.textSecondary, fontWeight: '600', textAlign: 'center' },
  badge: { fontSize: 10, color: Colors.warning },
  podiumBlock: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  podiumBlock1: { paddingVertical: Spacing.lg, backgroundColor: Colors.bgElevated, borderColor: Colors.borderLight },
  podiumBlock2: { paddingVertical: Spacing.md },
  podiumBlock3: { paddingVertical: Spacing.xs },
  podiumRank: { fontSize: 11, fontWeight: '700' },
  podiumValue: { ...Typography.bodySmall, color: Colors.textPrimary, fontWeight: '700' },

  // List
  listCard: { padding: 0, overflow: 'hidden' },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  listRank: { ...Typography.h4, color: Colors.textMuted, width: 28 },
  listAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listAvatarText: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  listInfo: { flex: 1, gap: 1 },
  listName: { ...Typography.bodySmall, color: Colors.textPrimary, fontWeight: '600' },
  listBadge: { fontSize: 10, color: Colors.textMuted },
  listValue: { ...Typography.bodySmall, color: Colors.accent, fontWeight: '700' },

  // My card
  myCard: { gap: Spacing.sm },
  myTitle: { ...Typography.h4, color: Colors.textPrimary },
  mySubtitle: { ...Typography.micro, color: Colors.textMuted },
  myStats: { flexDirection: 'row', justifyContent: 'space-around', marginTop: Spacing.xs },
  myStat: { alignItems: 'center', gap: 2 },
  myStatValue: { ...Typography.h3, color: Colors.accent },
  myStatLabel: { ...Typography.micro, color: Colors.textMuted },
});
