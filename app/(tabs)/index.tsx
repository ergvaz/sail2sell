import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  TrendingUp,
  DollarSign,
  Target,
  MapPin,
  Phone,
  Bell,
  ChevronRight,
  Zap,
} from 'lucide-react-native';
import { useAuthStore } from '@/store/auth';
import { useSalesStore } from '@/store/sales';
import { StatCard } from '@/components/ui/StatCard';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Colors, Spacing, Typography } from '@/constants/theme';
import type { Lead } from '@/types';

const STATUS_LABELS: Record<string, { label: string; variant: any }> = {
  prospect: { label: 'Prospect', variant: 'neutral' },
  contacted: { label: 'Contacted', variant: 'info' },
  pitched: { label: 'Pitched', variant: 'warning' },
  negotiating: { label: 'Negotiating', variant: 'accent' },
  closed: { label: 'Closed', variant: 'success' },
  lost: { label: 'Lost', variant: 'danger' },
};

function formatCurrency(value: number): string {
  if (value >= 1000) return `$${(value / 1000).toFixed(1)}k`;
  return `$${value}`;
}

export default function DashboardScreen() {
  const { session } = useAuthStore();
  const { stats, leads, fetchStats, fetchLeads, loadingLeads } = useSalesStore();
  const [refreshing, setRefreshing] = React.useState(false);

  const userId = session?.user?.id;

  const load = async () => {
    if (!userId) return;
    await Promise.all([fetchLeads(userId), fetchStats(userId)]);
  };

  useEffect(() => {
    load();
  }, [userId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const recentLeads = leads.slice(0, 5);
  const followUps = leads.filter(
    (l) => l.follow_up_at && new Date(l.follow_up_at) <= new Date()
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good hustle,</Text>
            <Text style={styles.username}>
              {session?.user?.user_metadata?.full_name?.split(' ')[0] ?? 'Rep'} 👊
            </Text>
          </View>
          <TouchableOpacity style={styles.notifBtn}>
            <Bell size={20} color={Colors.textSecondary} />
            {followUps.length > 0 && <View style={styles.notifDot} />}
          </TouchableOpacity>
        </View>

        {/* Revenue highlight */}
        <Card style={styles.revenueCard}>
          <Text style={styles.revenueLabel}>MONTHLY REVENUE</Text>
          <Text style={styles.revenueValue}>{formatCurrency(stats?.revenue_month ?? 0)}</Text>
          <View style={styles.revenueRow}>
            <TrendingUp size={14} color={Colors.success} />
            <Text style={styles.revenueSub}>
              {formatCurrency(stats?.revenue_week ?? 0)} this week •{' '}
              {formatCurrency(stats?.revenue_today ?? 0)} today
            </Text>
          </View>
        </Card>

        {/* Stat grid */}
        <View style={styles.statGrid}>
          <StatCard
            label="Closes"
            value={`${stats?.closing_rate ?? 0}%`}
            subtext="closing rate"
            accent={Colors.success}
            icon={<Target size={18} color={Colors.success} />}
          />
          <StatCard
            label="Leads"
            value={stats?.leads_today ?? 0}
            subtext="today"
            accent={Colors.info}
            icon={<Zap size={18} color={Colors.info} />}
          />
          <StatCard
            label="Doors"
            value={stats?.doors_knocked ?? 0}
            subtext="knocked"
            accent={Colors.warning}
            icon={<MapPin size={18} color={Colors.warning} />}
          />
          <StatCard
            label="Calls"
            value={stats?.calls_made ?? 0}
            subtext="made"
            accent={Colors.accentLight}
            icon={<Phone size={18} color={Colors.accentLight} />}
          />
        </View>

        {/* Follow-ups due */}
        {followUps.length > 0 && (
          <Card>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Follow-ups Due</Text>
              <Badge label={`${followUps.length}`} variant="danger" />
            </View>
            {followUps.slice(0, 3).map((lead) => (
              <LeadRow key={lead.id} lead={lead} />
            ))}
          </Card>
        )}

        {/* Recent activity */}
        <Card>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity style={styles.seeAll}>
              <Text style={styles.seeAllText}>See all</Text>
              <ChevronRight size={14} color={Colors.accent} />
            </TouchableOpacity>
          </View>
          {recentLeads.length === 0 ? (
            <Text style={styles.empty}>No leads yet. Start tracking!</Text>
          ) : (
            recentLeads.map((lead) => <LeadRow key={lead.id} lead={lead} />)
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function LeadRow({ lead }: { lead: Lead }) {
  const status = STATUS_LABELS[lead.status] ?? STATUS_LABELS.prospect;
  return (
    <View style={leadStyles.row}>
      <View style={leadStyles.info}>
        <Text style={leadStyles.name}>{lead.name ?? lead.address ?? 'Unnamed Lead'}</Text>
        <Text style={leadStyles.meta}>
          {lead.outreach_type?.replace('_', ' ').toUpperCase()} •{' '}
          {new Date(lead.created_at).toLocaleDateString()}
        </Text>
      </View>
      <View style={leadStyles.right}>
        <Badge label={status.label} variant={status.variant} />
        {lead.revenue ? (
          <Text style={leadStyles.revenue}>${lead.revenue.toLocaleString()}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  greeting: { ...Typography.body, color: Colors.textSecondary },
  username: { ...Typography.h2, color: Colors.textPrimary },
  notifBtn: { position: 'relative', padding: Spacing.xs },
  notifDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.danger,
  },
  revenueCard: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accentDark,
    gap: 4,
  },
  revenueLabel: { ...Typography.label, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase' },
  revenueValue: { fontSize: 40, fontWeight: '800', color: Colors.textPrimary, letterSpacing: -1 },
  revenueRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  revenueSub: { ...Typography.bodySmall, color: 'rgba(255,255,255,0.8)' },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  sectionTitle: { ...Typography.h4, color: Colors.textPrimary },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAllText: { ...Typography.bodySmall, color: Colors.accent },
  empty: { ...Typography.body, color: Colors.textMuted, textAlign: 'center', paddingVertical: Spacing.md },
});

const leadStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  info: { flex: 1, gap: 2 },
  name: { ...Typography.h4, color: Colors.textPrimary },
  meta: { ...Typography.micro, color: Colors.textMuted },
  right: { alignItems: 'flex-end', gap: 4 },
  revenue: { ...Typography.bodySmall, color: Colors.success, fontWeight: '600' },
});
