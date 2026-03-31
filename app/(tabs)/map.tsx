import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import MapView, { Marker, Callout, PROVIDER_DEFAULT } from 'react-native-maps';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Plus,
  MapPin,
  Navigation,
  X,
  ChevronDown,
} from 'lucide-react-native';
import { useAuthStore } from '@/store/auth';
import { useSalesStore } from '@/store/sales';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Colors, Spacing, Typography, Radius } from '@/constants/theme';
import type { HouseStatus } from '@/types';

const HOUSE_STATUS_CONFIG: Record<
  HouseStatus,
  { label: string; color: string; variant: any }
> = {
  not_visited: { label: 'Not Visited', color: Colors.textMuted, variant: 'neutral' },
  knocked: { label: 'Knocked', color: Colors.houseKnocked, variant: 'warning' },
  not_home: { label: 'Not Home', color: Colors.houseNotHome, variant: 'danger' },
  not_interested: { label: 'Not Interested', color: Colors.houseNotHome, variant: 'danger' },
  contacted: { label: 'Contacted', color: Colors.houseContacted, variant: 'info' },
  callback: { label: 'Callback', color: Colors.houseCallback, variant: 'accent' },
  sold: { label: 'SOLD', color: Colors.houseSold, variant: 'success' },
};

const ALL_STATUSES: HouseStatus[] = [
  'knocked',
  'not_home',
  'not_interested',
  'contacted',
  'callback',
  'sold',
];

export default function MapScreen() {
  const { session } = useAuthStore();
  const { housePins, fetchHousePins, addHousePin, updateHousePin } = useSalesStore();
  const mapRef = useRef<MapView>(null);

  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPin, setSelectedPin] = useState<any>(null);
  const [pendingCoord, setPendingCoord] = useState<{ latitude: number; longitude: number } | null>(null);

  // Add modal state
  const [newStatus, setNewStatus] = useState<HouseStatus>('knocked');
  const [newAddress, setNewAddress] = useState('');
  const [newLine, setNewLine] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const userId = session?.user?.id;

  useEffect(() => {
    if (userId) fetchHousePins(userId);
    requestLocation();
  }, [userId]);

  const requestLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const loc = await Location.getCurrentPositionAsync({});
    setLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
  };

  const centerOnUser = () => {
    if (!location || !mapRef.current) return;
    mapRef.current.animateToRegion({
      ...location,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
  };

  const handleMapLongPress = (e: any) => {
    setPendingCoord(e.nativeEvent.coordinate);
    setNewStatus('knocked');
    setNewAddress('');
    setNewLine('');
    setNewNotes('');
    setShowAddModal(true);
  };

  const handleSavePin = async () => {
    if (!pendingCoord || !userId) return;
    setSaving(true);
    await addHousePin({
      user_id: userId,
      latitude: pendingCoord.latitude,
      longitude: pendingCoord.longitude,
      address: newAddress,
      status: newStatus,
      opening_line: newLine,
      notes: newNotes,
    });
    setSaving(false);
    setShowAddModal(false);
  };

  const handlePinPress = (pin: any) => {
    setSelectedPin(pin);
    setNewStatus(pin.status);
    setNewNotes(pin.notes ?? '');
    setShowEditModal(true);
  };

  const handleUpdatePin = async () => {
    if (!selectedPin) return;
    setSaving(true);
    await updateHousePin(selectedPin.id, newStatus, newNotes);
    setSaving(false);
    setShowEditModal(false);
  };

  const stats = {
    total: housePins.length,
    sold: housePins.filter((p) => p.status === 'sold').length,
    contacted: housePins.filter((p) => p.status === 'contacted' || p.status === 'callback').length,
    knocked: housePins.filter((p) => p.status === 'knocked').length,
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>D2D Territory</Text>
          <Text style={styles.subtitle}>Long-press map to add a pin</Text>
        </View>
        <TouchableOpacity onPress={centerOnUser} style={styles.navBtn}>
          <Navigation size={20} color={Colors.accent} />
        </TouchableOpacity>
      </View>

      {/* Stats strip */}
      <View style={styles.statsStrip}>
        <StatChip label="Total" value={stats.total} color={Colors.textSecondary} />
        <StatChip label="Knocked" value={stats.knocked} color={Colors.houseKnocked} />
        <StatChip label="Contacted" value={stats.contacted} color={Colors.houseContacted} />
        <StatChip label="Sold" value={stats.sold} color={Colors.houseSold} />
      </View>

      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        userInterfaceStyle="dark"
        showsUserLocation
        showsMyLocationButton={false}
        initialRegion={
          location
            ? { ...location, latitudeDelta: 0.01, longitudeDelta: 0.01 }
            : { latitude: 37.7749, longitude: -122.4194, latitudeDelta: 0.05, longitudeDelta: 0.05 }
        }
        onLongPress={handleMapLongPress}
      >
        {housePins.map((pin) => {
          const cfg = HOUSE_STATUS_CONFIG[pin.status] ?? HOUSE_STATUS_CONFIG.knocked;
          return (
            <Marker
              key={pin.id}
              coordinate={{ latitude: pin.latitude, longitude: pin.longitude }}
              pinColor={cfg.color}
              onPress={() => handlePinPress(pin)}
            >
              <View style={[styles.pinDot, { backgroundColor: cfg.color }]} />
              <Callout>
                <View style={styles.callout}>
                  <Text style={styles.calloutStatus}>{cfg.label}</Text>
                  {pin.address && <Text style={styles.calloutAddress}>{pin.address}</Text>}
                </View>
              </Callout>
            </Marker>
          );
        })}
      </MapView>

      {/* Legend */}
      <View style={styles.legend}>
        {(['sold', 'contacted', 'callback', 'knocked', 'not_home'] as HouseStatus[]).map((s) => (
          <View key={s} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: HOUSE_STATUS_CONFIG[s].color }]} />
            <Text style={styles.legendLabel}>{HOUSE_STATUS_CONFIG[s].label}</Text>
          </View>
        ))}
      </View>

      {/* Add Pin Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add House Pin</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <X size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>STATUS</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statusScroll}>
              {ALL_STATUSES.map((s) => (
                <TouchableOpacity
                  key={s}
                  onPress={() => setNewStatus(s)}
                  style={[
                    styles.statusChip,
                    newStatus === s && {
                      backgroundColor: HOUSE_STATUS_CONFIG[s].color + '33',
                      borderColor: HOUSE_STATUS_CONFIG[s].color,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusChipText,
                      newStatus === s && { color: HOUSE_STATUS_CONFIG[s].color },
                    ]}
                  >
                    {HOUSE_STATUS_CONFIG[s].label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.fieldLabel}>ADDRESS (optional)</Text>
            <TextInput
              style={styles.textInput}
              value={newAddress}
              onChangeText={setNewAddress}
              placeholder="123 Main St"
              placeholderTextColor={Colors.textMuted}
            />

            <Text style={styles.fieldLabel}>OPENING LINE (optional)</Text>
            <TextInput
              style={styles.textInput}
              value={newLine}
              onChangeText={setNewLine}
              placeholder="What did you open with?"
              placeholderTextColor={Colors.textMuted}
            />

            <Text style={styles.fieldLabel}>NOTES</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              value={newNotes}
              onChangeText={setNewNotes}
              placeholder="Any notes..."
              placeholderTextColor={Colors.textMuted}
              multiline
            />

            <Button title="Save Pin" onPress={handleSavePin} loading={saving} />
          </Card>
        </View>
      </Modal>

      {/* Edit Pin Modal */}
      <Modal visible={showEditModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Pin</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <X size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
            {selectedPin?.address && (
              <Text style={styles.pinAddress}>{selectedPin.address}</Text>
            )}

            <Text style={styles.fieldLabel}>STATUS</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statusScroll}>
              {ALL_STATUSES.map((s) => (
                <TouchableOpacity
                  key={s}
                  onPress={() => setNewStatus(s)}
                  style={[
                    styles.statusChip,
                    newStatus === s && {
                      backgroundColor: HOUSE_STATUS_CONFIG[s].color + '33',
                      borderColor: HOUSE_STATUS_CONFIG[s].color,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusChipText,
                      newStatus === s && { color: HOUSE_STATUS_CONFIG[s].color },
                    ]}
                  >
                    {HOUSE_STATUS_CONFIG[s].label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.fieldLabel}>NOTES</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              value={newNotes}
              onChangeText={setNewNotes}
              placeholder="Any notes..."
              placeholderTextColor={Colors.textMuted}
              multiline
            />

            <Button title="Update Pin" onPress={handleUpdatePin} loading={saving} />
          </Card>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function StatChip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={chipStyles.chip}>
      <Text style={[chipStyles.value, { color }]}>{value}</Text>
      <Text style={chipStyles.label}>{label}</Text>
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
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsStrip: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  map: { flex: 1 },
  pinDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: '#fff' },
  callout: { padding: Spacing.sm, minWidth: 100 },
  calloutStatus: { fontWeight: '700', fontSize: 14 },
  calloutAddress: { fontSize: 12, color: '#666', marginTop: 2 },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: Spacing.sm,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.bgCard,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.sm,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { ...Typography.micro, color: Colors.textSecondary },

  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  modalCard: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    gap: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  modalTitle: { ...Typography.h3, color: Colors.textPrimary },
  pinAddress: { ...Typography.bodySmall, color: Colors.textSecondary, marginBottom: Spacing.xs },
  fieldLabel: { ...Typography.label, color: Colors.textMuted, textTransform: 'uppercase' },
  statusScroll: { marginBottom: Spacing.xs },
  statusChip: {
    paddingVertical: 6,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: Spacing.xs,
    backgroundColor: Colors.bgElevated,
  },
  statusChipText: { ...Typography.bodySmall, color: Colors.textSecondary, fontWeight: '500' },
  textInput: {
    backgroundColor: Colors.bgInput,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    color: Colors.textPrimary,
    padding: Spacing.md,
    ...Typography.body,
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
});

const chipStyles = StyleSheet.create({
  chip: { alignItems: 'center', flex: 1 },
  value: { fontSize: 20, fontWeight: '700' },
  label: { ...Typography.micro, color: Colors.textMuted },
});
