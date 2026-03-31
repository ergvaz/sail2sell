export type SaleStatus = 'prospect' | 'contacted' | 'pitched' | 'negotiating' | 'closed' | 'lost';
export type HouseStatus = 'not_visited' | 'knocked' | 'not_home' | 'not_interested' | 'contacted' | 'callback' | 'sold';
export type OutreachType = 'd2d' | 'cold_call' | 'cold_email' | 'linkedin' | 'other';

export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  role: 'rep' | 'manager' | 'admin';
  team_id?: string;
  created_at: string;
}

export interface Profile {
  user_id: string;
  display_name: string;
  bio?: string;
  total_revenue: number;
  total_sales: number;
  closing_rate: number;
  rank?: number;
  badge?: string;
  is_public: boolean;
}

export interface Lead {
  id: string;
  user_id: string;
  name?: string;
  address?: string;
  phone?: string;
  email?: string;
  status: SaleStatus;
  outreach_type: OutreachType;
  opening_line?: string;
  notes?: string;
  revenue?: number;
  follow_up_at?: string;
  created_at: string;
  updated_at: string;
}

export interface HousePin {
  id: string;
  user_id: string;
  latitude: number;
  longitude: number;
  address?: string;
  status: HouseStatus;
  opening_line?: string;
  notes?: string;
  follow_up_at?: string;
  created_at: string;
}

export interface PracticeSession {
  id: string;
  user_id: string;
  duration_seconds: number;
  scenario: string;
  ai_score: number;
  ai_feedback: string;
  transcript?: string;
  created_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  display_name: string;
  avatar_url?: string;
  total_revenue: number;
  total_sales: number;
  closing_rate: number;
  badge?: string;
}

export interface DashboardStats {
  revenue_today: number;
  revenue_week: number;
  revenue_month: number;
  leads_today: number;
  closing_rate: number;
  doors_knocked: number;
  calls_made: number;
  follow_ups_due: number;
}
