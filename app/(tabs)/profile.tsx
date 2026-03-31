import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  User,
  DollarSign,
  Target,
  TrendingUp,
  Trophy,
  Share2,
  Settings,
  LogOut,
  ChevronRight,
  Mic,
  MapPin,
  Phone,
  Star,
  Eye,
  EyeOff,
} from 'lucide-react-native';
import { router } from 'expo-router';
import { useAuthStore } from '@/store/auth';
import { useSalesStore } from '@/store/sales';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Colors, Spacing, Typography, Radius } from '@/constants/theme';

export default function ProfileScreen() {
  const { session, signOut } = useAuthStore();
  const { stats, leads, fetchLeads, fetchStats } = useSalesStore();
  const [isPublic, setIsPublic] = useState(true);
  const [practiceCount, setPracticeCount] = useState(0);
  const [avgScore, setAvgScore] = useState(0);

  const userId = session?.user?.id;
  const displayName = session?.user?.user_metadata?.full_name ?? 'Sales Rep';
  const email = session?.user?.email ?? '';
  const initials = displayName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();

  const closedLeads = leads.filter((l) => l.status === 'closed');
  const totalRevenue = closedLeads.reduce((acc, l) => acc + (l.revenue ?? 0), 0);
  const closingRate = leads.length > 0 ? Math.round((closedLeads.length / leads.length) * 100) : 0;

  useEffect(() => {
    if (!userId) return;
    fetchLeads(userId);
    fetchStats(userId);
    loadPracticeStats();
  }, [userId]);

  const loadPracticeStats = async () => {
    if (!userId) return;
    const { data } = await supabase
      .from('practice_sessions')
      .select('ai_score')
      .eq('user_id', userId);
    if (data && data.length > 0) {
      setPracticeCount(data.length);
      setAvgScore(Math.round(data.reduce((a, s) => a + s.ai_score, 0) / data.length));
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const statItems = [
    { icon: <DollarSign size={18} color={Colors.success} />, label: 'Total Revenue', value: `$${totalRevenue.toLocaleString()}`, accent: Colors.success },
    { icon: <TrendingUp size={18} color={Colors.info} />, label: 'Total Sales', value: `${closedLeads.length}`, accent: Colors.info },
    { icon: <Target size={18} color={Colors.warning} />, label: 'Closing Rate', value: `${closingRate}%`, accent: Colors.warning },
    { icon: <MapPin size={18} color={Colors.houseKnocked} />, label: 'Doors Knocked', value: `${stats?.doors_knocked ?? 0}`, accent: Colors.houseKnocked },
    { icon: <Phone size={18} color={Colors.accentLight} />, label: 'Calls Made', value: `${stats?.calls_made ?? 0}`, accent: Colors.accentLight },
    { icon: <Mic size={18} color={Colors.accent} />, label: 'Practice Sessions', value: `${practiceCount}`, accent: Colors.accent },
  ];

  const badges = getBadges(closedLeads.length, closingRate, practiceCount);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Avatar & name */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.displayName}>{displayName}</Text>
          <Text style={styles.emailText}>{email}</Text>
          {badges.length > 0 && (
            <View style={styles.badgeRow}>
              {badges.map((b) => (
                <Badge key={b.label} label={b.label} variant={b.variant} />
              ))}
            </View>
          )}
        </View>

        {/* Public profile toggle */}
        <Card style={styles.publicCard}>
          <View style={styles.publicRow}>
            <View style={styles.publicInfo}>
              {isPublic ? <Eye size={18} color={Colors.accent} /> : <EyeOff size={18} color={Colors.textMuted} />}
              <View>
                <Text style={styles.publicTitle}>Public Profile</Text>
                <Text style={styles.publicSub}>Others can see your stats on the leaderboard</Text>
              </View>
            </View>
            <Switch
              value={isPublic}
              onValueChange={setIsPublic}
              trackColor={{ false: Colors.bgElevated, true: Colors.accentGlow }}
              thumbColor={isPublic ? Colors.accent : Colors.textMuted}
            />
          </View>
        </Card>

        {/* Stats grid */}
        <Text style={styles.sectionTitle}>Your Stats</Text>
        <View style={styles.statsGrid}>
          {statItems.map((item) => (
            <Card key={item.label} style={styles.statCard}>
              <View style={[styles.statIcon, { backgroundColor: item.accent + '22' }]}>{item.icon}</View>
              <Text style={styles.statValue}>{item.value}</Text>
              <Text style={styles.statLabel}>{item.label}</Text>
            </Card>
          ))}
        </View>

        {/* Practice score */}
        {practiceCount > 0 && (
          <Card style={styles.practiceCard}>
            <View style={styles.practiceRow}>
              <Star size={20} color={Colors.warning} />
              <View>
                <Text style={styles.practiceTitle}>AI Practice Score</Text>
                <Text style={styles.practiceSub}>{practiceCount} sessions completed</Text>
              </View>
              <Text style={styles.practiceScore}>{avgScore}/100</Text>
            </View>
          </Card>
        )}

        {/* Badges */}
        {badges.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Achievements</Text>
            <Card style={styles.achievementsCard}>
              {badges.map((b, i) => (
                <View key={b.label} style={[styles.achievRow, i < badges.length - 1 && { borderBottomWidth: 1, borderBottomColor: Colors.border }]}>
                  <Text style={styles.achievEmoji}>{b.emoji}</Text>
                  <View>
                    <Text style={styles.achievTitle}>{b.label}</Text>
                    <Text style={styles.achievDesc}>{b.desc}</Text>
                  </View>
                </View>
              ))}
            </Card>
          </>
        )}

        {/* Menu */}
        <Text style={styles.sectionTitle}>Account</Text>
        <Card style={styles.menuCard}>
          <MenuItem icon={<Share2 size={18} color={Colors.accent} />} label="Share Profile" onPress={() => {}} />
          <MenuItem icon={<Trophy size={18} color={Colors.warning} />} label="View Leaderboard" onPress={() => router.push('/(tabs)/leaderboard')} />
          <MenuItem icon={<Settings size={18} color={Colors.textSecondary} />} label="Settings" onPress={() => {}} />
          <MenuItem icon={<LogOut size={18} color={Colors.danger} />} label="Sign Out" onPress={handleSignOut} danger last />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuItem({
  icon, label, onPress, danger, last,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  danger?: boolean;
  last?: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={[menuStyles.row, last && { borderBottomWidth: 0 }]}
    >
      <View style={menuStyles.left}>
        {icon}
        <Text style={[menuStyles.label, danger && { color: Colors.danger }]}>{label}</Text>
      </View>
      <ChevronRight size={16} color={Colors.textMuted} />
    </TouchableOpacity>
  );
}

function getBadges(sales: number, closingRate: number, practiceSessions: number) {
  const badges = [];
  if (sales >= 10) badges.push({ label: '10+ Sales', emoji: '🏅', variant: 'success' as const, desc: 'Closed 10 or more deals' });
  if (sales >= 50) badges.push({ label: 'Half Century', emoji: '🔥', variant: 'warning' as const, desc: 'Closed 50+ deals — legend' });
  if (closingRate >= 60) badges.push({ label: 'Closer 60%+', emoji: '🎯', variant: 'accent' as const, desc: '60% closing rate achieved' });
  if (practiceSessions >= 5) badges.push({ label: 'Grinder', emoji: '💪', variant: 'info' as const, desc: '5+ AI practice sessions' });
  return badges;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.lg, gap: Spacing.lg, paddingBottom: Spacing.xxl },
  profileHeader: { alignItems: 'center', gap: Spacing.sm, paddingTop: Spacing.md },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  avatarText: { fontSize: 32, fontWeight: '800', color: Colors.textPrimary },
  displayName: { ...Typography.h2, color: Colors.textPrimary },
  emailText: { ...Typography.bodySmall, color: Colors.textMuted },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.xs },
  publicCard: {},
  publicRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  publicInfo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flex: 1 },
  publicTitle: { ...Typography.h4, color: Colors.textPrimary },
  publicSub: { ...Typography.micro, color: Colors.textMuted },
  sectionTitle: { ...Typography.h4, color: Colors.textPrimary },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  statCard: { width: '47%', alignItems: 'flex-start', gap: 4 },
  statIcon: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  statValue: { ...Typography.h3, color: Colors.textPrimary },
  statLabel: { ...Typography.micro, color: Colors.textMuted },
  practiceCard: {},
  practiceRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  practiceTitle: { ...Typography.h4, color: Colors.textPrimary },
  practiceSub: { ...Typography.micro, color: Colors.textMuted },
  practiceScore: { ...Typography.h2, color: Colors.warning, marginLeft: 'auto' },
  achievementsCard: { gap: Spacing.sm },
  achievRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.xs },
  achievEmoji: { fontSize: 28 },
  achievTitle: { ...Typography.bodySmall, color: Colors.textPrimary, fontWeight: '600' },
  achievDesc: { ...Typography.micro, color: Colors.textMuted },
  menuCard: { padding: 0, overflow: 'hidden' },
});

const menuStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  label: { ...Typography.body, color: Colors.textPrimary },
});
