import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  FlatList,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, X, Filter, Search, ChevronRight, DollarSign, Phone, Mail, Linkedin, MapPin, MoreVertical } from 'lucide-react-native';
import { useAuthStore } from '@/store/auth';
import { useSalesStore } from '@/store/sales';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Colors, Spacing, Typography, Radius } from '@/constants/theme';
import type { Lead, SaleStatus, OutreachType } from '@/types';

const STATUS_CONFIG: Record<SaleStatus, { label: string; variant: any }> = {
  prospect: { label: 'Prospect', variant: 'neutral' },
  contacted: { label: 'Contacted', variant: 'info' },
  pitched: { label: 'Pitched', variant: 'warning' },
  negotiating: { label: 'Negotiating', variant: 'accent' },
  closed: { label: 'Closed ✓', variant: 'success' },
  lost: { label: 'Lost', variant: 'danger' },
};

const OUTREACH_ICONS: Record<OutreachType, any> = {
  d2d: MapPin,
  cold_call: Phone,
  cold_email: Mail,
  linkedin: Linkedin,
  other: MoreVertical,
};

const STATUSES: SaleStatus[] = ['prospect', 'contacted', 'pitched', 'negotiating', 'closed', 'lost'];
const TYPES: OutreachType[] = ['cold_call', 'cold_email', 'd2d', 'linkedin', 'other'];

export default function OutreachScreen() {
  const { session } = useAuthStore();
  const { leads, fetchLeads, addLead, updateLead, deleteLead, loadingLeads } = useSalesStore();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<SaleStatus | 'all'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [type, setType] = useState<OutreachType>('cold_call');
  const [status, setStatus] = useState<SaleStatus>('prospect');
  const [openingLine, setOpeningLine] = useState('');
  const [notes, setNotes] = useState('');
  const [revenue, setRevenue] = useState('');
  const [saving, setSaving] = useState(false);

  const userId = session?.user?.id;

  useEffect(() => {
    if (userId) fetchLeads(userId);
  }, [userId]);

  const onRefresh = async () => {
    setRefreshing(true);
    if (userId) await fetchLeads(userId);
    setRefreshing(false);
  };

  const resetForm = () => {
    setName(''); setPhone(''); setEmail('');
    setType('cold_call'); setStatus('prospect');
    setOpeningLine(''); setNotes(''); setRevenue('');
  };

  const handleAddLead = async () => {
    if (!userId || !name.trim()) return;
    setSaving(true);
    await addLead({
      user_id: userId,
      name: name.trim(),
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      outreach_type: type,
      status,
      opening_line: openingLine.trim() || undefined,
      notes: notes.trim() || undefined,
      revenue: revenue ? parseFloat(revenue) : undefined,
    });
    if (userId) fetchLeads(userId);
    setSaving(false);
    setShowAddModal(false);
    resetForm();
  };

  const handleStatusUpdate = async (lead: Lead, newStatus: SaleStatus) => {
    await updateLead(lead.id, { status: newStatus });
  };

  const filteredLeads = leads.filter((l) => {
    const matchesSearch =
      !search ||
      l.name?.toLowerCase().includes(search.toLowerCase()) ||
      l.phone?.includes(search) ||
      l.email?.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filterStatus === 'all' || l.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const totalRevenue = leads
    .filter((l) => l.status === 'closed')
    .reduce((acc, l) => acc + (l.revenue ?? 0), 0);

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Cold Outreach</Text>
          <Text style={styles.subtitle}>{leads.length} leads • ${totalRevenue.toLocaleString()} closed</Text>
        </View>
        <TouchableOpacity onPress={() => setShowAddModal(true)} style={styles.addBtn}>
          <Plus size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Search size={16} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search leads..."
            placeholderTextColor={Colors.textMuted}
          />
        </View>
      </View>

      {/* Status filter tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        {(['all', ...STATUSES] as const).map((s) => (
          <TouchableOpacity
            key={s}
            onPress={() => setFilterStatus(s as any)}
            style={[styles.filterTab, filterStatus === s && styles.filterTabActive]}
          >
            <Text style={[styles.filterTabText, filterStatus === s && styles.filterTabTextActive]}>
              {s === 'all' ? 'All' : STATUS_CONFIG[s].label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Leads list */}
      <FlatList
        data={filteredLeads}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No leads yet</Text>
            <Text style={styles.emptySubtitle}>Tap + to add your first lead</Text>
          </View>
        }
        renderItem={({ item }) => (
          <LeadCard
            lead={item}
            onPress={() => { setSelectedLead(item); setShowDetailModal(true); }}
            onStatusChange={(s) => handleStatusUpdate(item, s)}
          />
        )}
      />

      {/* Add Lead Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={styles.modalHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>New Lead</Text>
                <TouchableOpacity onPress={() => { setShowAddModal(false); resetForm(); }}>
                  <X size={22} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <Input label="Name *" value={name} onChangeText={setName} placeholder="John Smith" />
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Input label="Phone" value={phone} onChangeText={setPhone} placeholder="+1 555 0123" keyboardType="phone-pad" />
                </View>
                <View style={{ flex: 1 }}>
                  <Input label="Email" value={email} onChangeText={setEmail} placeholder="john@co.com" keyboardType="email-address" autoCapitalize="none" />
                </View>
              </View>

              <Text style={styles.fieldLabel}>OUTREACH TYPE</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                {TYPES.map((t) => {
                  const Icon = OUTREACH_ICONS[t];
                  return (
                    <TouchableOpacity
                      key={t}
                      onPress={() => setType(t)}
                      style={[styles.typeChip, type === t && styles.typeChipActive]}
                    >
                      <Icon size={14} color={type === t ? Colors.accent : Colors.textMuted} />
                      <Text style={[styles.typeChipText, type === t && { color: Colors.accent }]}>
                        {t.replace('_', ' ')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.fieldLabel}>STATUS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                {STATUSES.map((s) => (
                  <TouchableOpacity
                    key={s}
                    onPress={() => setStatus(s)}
                    style={[styles.typeChip, status === s && styles.typeChipActive]}
                  >
                    <Text style={[styles.typeChipText, status === s && { color: Colors.accent }]}>
                      {STATUS_CONFIG[s].label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Input label="Opening Line" value={openingLine} onChangeText={setOpeningLine} placeholder="What did you open with?" />
              <Input label="Revenue ($)" value={revenue} onChangeText={setRevenue} placeholder="0.00" keyboardType="decimal-pad" />
              <Input label="Notes" value={notes} onChangeText={setNotes} placeholder="Any notes..." multiline numberOfLines={3} />

              <View style={styles.modalActions}>
                <Button title="Save Lead" onPress={handleAddLead} loading={saving} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Detail Modal */}
      {selectedLead && (
        <Modal visible={showDetailModal} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{selectedLead.name ?? 'Lead'}</Text>
                <TouchableOpacity onPress={() => setShowDetailModal(false)}>
                  <X size={22} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <View style={styles.detailGrid}>
                <DetailRow label="Status" value={<Badge label={STATUS_CONFIG[selectedLead.status].label} variant={STATUS_CONFIG[selectedLead.status].variant} />} />
                <DetailRow label="Type" value={selectedLead.outreach_type?.replace('_', ' ').toUpperCase()} />
                {selectedLead.phone && <DetailRow label="Phone" value={selectedLead.phone} />}
                {selectedLead.email && <DetailRow label="Email" value={selectedLead.email} />}
                {selectedLead.opening_line && <DetailRow label="Opening Line" value={`"${selectedLead.opening_line}"`} />}
                {selectedLead.revenue && <DetailRow label="Revenue" value={`$${selectedLead.revenue.toLocaleString()}`} />}
                {selectedLead.notes && <DetailRow label="Notes" value={selectedLead.notes} />}
              </View>

              <Text style={styles.fieldLabel}>UPDATE STATUS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {STATUSES.map((s) => (
                  <TouchableOpacity
                    key={s}
                    onPress={() => { handleStatusUpdate(selectedLead, s); setShowDetailModal(false); }}
                    style={[styles.typeChip, selectedLead.status === s && styles.typeChipActive]}
                  >
                    <Text style={[styles.typeChipText, selectedLead.status === s && { color: Colors.accent }]}>
                      {STATUS_CONFIG[s].label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

function LeadCard({
  lead,
  onPress,
  onStatusChange,
}: {
  lead: Lead;
  onPress: () => void;
  onStatusChange: (s: SaleStatus) => void;
}) {
  const cfg = STATUS_CONFIG[lead.status];
  const Icon = OUTREACH_ICONS[lead.outreach_type ?? 'other'];
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <Card style={styles.leadCard}>
        <View style={styles.leadTop}>
          <View style={styles.leadLeft}>
            <View style={styles.typeIcon}>
              <Icon size={14} color={Colors.accent} />
            </View>
            <View>
              <Text style={styles.leadName}>{lead.name ?? 'Unnamed'}</Text>
              <Text style={styles.leadMeta}>
                {lead.phone ?? lead.email ?? lead.outreach_type?.replace('_', ' ')}
              </Text>
            </View>
          </View>
          <View style={styles.leadRight}>
            <Badge label={cfg.label} variant={cfg.variant} />
            {lead.revenue ? (
              <Text style={styles.leadRevenue}>${lead.revenue.toLocaleString()}</Text>
            ) : null}
          </View>
        </View>
        {lead.opening_line && (
          <Text style={styles.openingLine} numberOfLines={1}>
            "{lead.opening_line}"
          </Text>
        )}
      </Card>
    </TouchableOpacity>
  );
}

function DetailRow({ label, value }: { label: string; value: any }) {
  return (
    <View style={detailStyles.row}>
      <Text style={detailStyles.label}>{label}</Text>
      {typeof value === 'string' ? (
        <Text style={detailStyles.value}>{value}</Text>
      ) : (
        value
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  title: { ...Typography.h3, color: Colors.textPrimary },
  subtitle: { ...Typography.micro, color: Colors.textMuted },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRow: { paddingHorizontal: Spacing.lg, marginBottom: Spacing.xs },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  searchInput: { flex: 1, color: Colors.textPrimary, paddingVertical: 12, ...Typography.body },
  filterScroll: { marginBottom: Spacing.xs },
  filterContent: { paddingHorizontal: Spacing.lg, gap: Spacing.xs },
  filterTab: {
    paddingVertical: 6,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterTabActive: { backgroundColor: Colors.accentGlow, borderColor: Colors.accent },
  filterTabText: { ...Typography.bodySmall, color: Colors.textSecondary, fontWeight: '500' },
  filterTabTextActive: { color: Colors.accentLight },
  list: { padding: Spacing.lg, gap: Spacing.sm, paddingBottom: Spacing.xxl },
  leadCard: { gap: Spacing.xs },
  leadTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  leadLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flex: 1 },
  typeIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.accentGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leadName: { ...Typography.h4, color: Colors.textPrimary },
  leadMeta: { ...Typography.micro, color: Colors.textMuted },
  leadRight: { alignItems: 'flex-end', gap: 4 },
  leadRevenue: { ...Typography.bodySmall, color: Colors.success, fontWeight: '700' },
  openingLine: { ...Typography.micro, color: Colors.textMuted, fontStyle: 'italic', marginLeft: 40 },
  emptyContainer: { alignItems: 'center', paddingTop: 80, gap: Spacing.sm },
  emptyTitle: { ...Typography.h3, color: Colors.textSecondary },
  emptySubtitle: { ...Typography.body, color: Colors.textMuted },

  // Modal
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  modalSheet: {
    backgroundColor: Colors.bgCard,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    maxHeight: '90%',
    gap: Spacing.md,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: Spacing.sm,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { ...Typography.h3, color: Colors.textPrimary },
  row: { flexDirection: 'row', gap: Spacing.sm },
  fieldLabel: { ...Typography.label, color: Colors.textMuted, textTransform: 'uppercase', marginBottom: 4 },
  chipScroll: { marginBottom: Spacing.xs },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: Spacing.xs,
  },
  typeChipActive: { borderColor: Colors.accent, backgroundColor: Colors.accentGlow },
  typeChipText: { ...Typography.bodySmall, color: Colors.textSecondary, fontWeight: '500' },
  modalActions: { marginTop: Spacing.sm },
  detailGrid: { gap: Spacing.sm, marginBottom: Spacing.md },
});

const detailStyles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: Spacing.xs, borderBottomWidth: 1, borderBottomColor: Colors.border },
  label: { ...Typography.bodySmall, color: Colors.textMuted, flex: 1 },
  value: { ...Typography.bodySmall, color: Colors.textPrimary, flex: 2, textAlign: 'right' },
});
