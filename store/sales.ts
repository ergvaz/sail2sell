import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import type { Lead, HousePin, DashboardStats, SaleStatus, HouseStatus } from '@/types';

interface SalesState {
  leads: Lead[];
  housePins: HousePin[];
  stats: DashboardStats | null;
  loadingLeads: boolean;
  loadingPins: boolean;

  fetchLeads: (userId: string) => Promise<void>;
  fetchHousePins: (userId: string) => Promise<void>;
  fetchStats: (userId: string) => Promise<void>;
  addLead: (lead: Omit<Lead, 'id' | 'created_at' | 'updated_at'>) => Promise<{ error: string | null }>;
  updateLead: (id: string, updates: Partial<Lead>) => Promise<{ error: string | null }>;
  deleteLead: (id: string) => Promise<void>;
  addHousePin: (pin: Omit<HousePin, 'id' | 'created_at'>) => Promise<{ error: string | null }>;
  updateHousePin: (id: string, status: HouseStatus, notes?: string) => Promise<void>;
}

export const useSalesStore = create<SalesState>((set, get) => ({
  leads: [],
  housePins: [],
  stats: null,
  loadingLeads: false,
  loadingPins: false,

  fetchLeads: async (userId) => {
    set({ loadingLeads: true });
    const { data } = await supabase
      .from('leads')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    set({ leads: data ?? [], loadingLeads: false });
  },

  fetchHousePins: async (userId) => {
    set({ loadingPins: true });
    const { data } = await supabase
      .from('house_pins')
      .select('*')
      .eq('user_id', userId);
    set({ housePins: data ?? [], loadingPins: false });
  },

  fetchStats: async (userId) => {
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
    const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString();

    const [todayLeads, weekLeads, monthLeads, allLeads] = await Promise.all([
      supabase.from('leads').select('revenue, status').eq('user_id', userId).gte('created_at', today),
      supabase.from('leads').select('revenue, status').eq('user_id', userId).gte('created_at', weekAgo),
      supabase.from('leads').select('revenue, status').eq('user_id', userId).gte('created_at', monthAgo),
      supabase.from('leads').select('status').eq('user_id', userId),
    ]);

    const sum = (items: any[]) =>
      items.filter((l) => l.status === 'closed').reduce((acc, l) => acc + (l.revenue ?? 0), 0);

    const total = allLeads.data?.length ?? 0;
    const closed = allLeads.data?.filter((l) => l.status === 'closed').length ?? 0;
    const closingRate = total > 0 ? Math.round((closed / total) * 100) : 0;

    set({
      stats: {
        revenue_today: sum(todayLeads.data ?? []),
        revenue_week: sum(weekLeads.data ?? []),
        revenue_month: sum(monthLeads.data ?? []),
        leads_today: todayLeads.data?.length ?? 0,
        closing_rate: closingRate,
        doors_knocked: get().housePins.length,
        calls_made: allLeads.data?.filter((l) => (l as any).outreach_type === 'cold_call').length ?? 0,
        follow_ups_due: 0,
      },
    });
  },

  addLead: async (lead) => {
    const { error } = await supabase.from('leads').insert(lead);
    return { error: error?.message ?? null };
  },

  updateLead: async (id, updates) => {
    const { error } = await supabase.from('leads').update(updates).eq('id', id);
    if (!error) {
      set((state) => ({
        leads: state.leads.map((l) => (l.id === id ? { ...l, ...updates } : l)),
      }));
    }
    return { error: error?.message ?? null };
  },

  deleteLead: async (id) => {
    await supabase.from('leads').delete().eq('id', id);
    set((state) => ({ leads: state.leads.filter((l) => l.id !== id) }));
  },

  addHousePin: async (pin) => {
    const { data, error } = await supabase.from('house_pins').insert(pin).select().single();
    if (data) set((state) => ({ housePins: [...state.housePins, data] }));
    return { error: error?.message ?? null };
  },

  updateHousePin: async (id, status, notes) => {
    await supabase.from('house_pins').update({ status, notes }).eq('id', id);
    set((state) => ({
      housePins: state.housePins.map((p) => (p.id === id ? { ...p, status, notes } : p)),
    }));
  },
}));
