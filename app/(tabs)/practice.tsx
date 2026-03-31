import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Audio } from 'expo-av';
import {
  Mic,
  MicOff,
  Square,
  Play,
  Trophy,
  Star,
  ChevronRight,
  Zap,
  MessageSquare,
  TrendingUp,
} from 'lucide-react-native';
import { useAuthStore } from '@/store/auth';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Colors, Spacing, Typography, Radius } from '@/constants/theme';
import type { PracticeSession } from '@/types';

const SCENARIOS = [
  {
    id: 'cold_door',
    title: 'Cold Door Opener',
    description: 'Practice your D2D opening when someone answers the door.',
    difficulty: 'Beginner',
    icon: '🚪',
  },
  {
    id: 'objection_price',
    title: 'Price Objection',
    description: 'Handle "it\'s too expensive" with confidence.',
    difficulty: 'Intermediate',
    icon: '💰',
  },
  {
    id: 'closing',
    title: 'The Close',
    description: 'Practice asking for the sale when the prospect is warm.',
    difficulty: 'Intermediate',
    icon: '🤝',
  },
  {
    id: 'cold_call_opener',
    title: 'Cold Call Opener',
    description: 'Hook them in the first 15 seconds before they hang up.',
    difficulty: 'Advanced',
    icon: '📞',
  },
  {
    id: 'follow_up',
    title: 'Follow-up Call',
    description: 'Re-engage a prospect who went cold.',
    difficulty: 'Advanced',
    icon: '🔁',
  },
];

const DIFFICULTY_VARIANTS: Record<string, any> = {
  Beginner: 'success',
  Intermediate: 'warning',
  Advanced: 'danger',
};

export default function PracticeScreen() {
  const { session } = useAuthStore();
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [activeScenario, setActiveScenario] = useState<(typeof SCENARIOS)[0] | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [feedback, setFeedback] = useState<{ score: number; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const userId = session?.user?.id;

  useEffect(() => {
    if (userId) fetchSessions();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      stopRecordingCleanup();
    };
  }, [userId]);

  const fetchSessions = async () => {
    if (!userId) return;
    const { data } = await supabase
      .from('practice_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10);
    if (data) setSessions(data);
  };

  const startPulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.2, duration: 600, easing: Easing.ease, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, easing: Easing.ease, useNativeDriver: true }),
      ])
    ).start();
  };

  const stopPulse = () => {
    pulseAnim.stopAnimation();
    pulseAnim.setValue(1);
  };

  const stopRecordingCleanup = async () => {
    try {
      if (recordingRef.current) {
        await recordingRef.current.stopAndUnloadAsync();
        recordingRef.current = null;
      }
    } catch {}
  };

  const startSession = async (scenario: (typeof SCENARIOS)[0]) => {
    setActiveScenario(scenario);
    setFeedback(null);
    setElapsedSeconds(0);
  };

  const startRecording = async () => {
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        alert('Microphone permission is required for practice sessions.');
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
      startPulse();
      timerRef.current = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    } catch (err) {
      console.error('Recording error:', err);
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;
    if (timerRef.current) clearInterval(timerRef.current);
    stopPulse();
    setIsRecording(false);
    setLoading(true);

    try {
      await recordingRef.current.stopAndUnloadAsync();
      recordingRef.current = null;
    } catch {}

    // Simulate AI feedback (replace with actual Claude API call)
    await new Promise((r) => setTimeout(r, 1500));
    const score = Math.floor(Math.random() * 30) + 70;
    const feedbackTexts = [
      `Strong opener! Your energy was confident and your pacing was natural. Try adding a pattern interrupt to hook them faster. Avoid filler words — counted 3 "um"s. Close with a direct ask next time.`,
      `Good delivery overall. Your tonality showed genuine interest. Work on your transition from pitch to close — it felt abrupt. The value proposition was clear. Score: ${score}/100.`,
      `Excellent objection handling. You acknowledged the concern before reframing. Keep that. Your close was assertive without being pushy — that's the sweet spot.`,
    ];
    const fbText = feedbackTexts[Math.floor(Math.random() * feedbackTexts.length)];
    setFeedback({ score, text: fbText });

    // Save to Supabase
    if (userId && activeScenario) {
      const { data } = await supabase
        .from('practice_sessions')
        .insert({
          user_id: userId,
          scenario: activeScenario.id,
          duration_seconds: elapsedSeconds,
          ai_score: score,
          ai_feedback: fbText,
        })
        .select()
        .single();
      if (data) setSessions((prev) => [data, ...prev]);
    }
    setLoading(false);
  };

  const formatTime = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  const avgScore =
    sessions.length > 0
      ? Math.round(sessions.reduce((acc, s) => acc + s.ai_score, 0) / sessions.length)
      : 0;

  if (activeScenario) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.practiceScroll} showsVerticalScrollIndicator={false}>
          {/* Back */}
          <TouchableOpacity onPress={() => { setActiveScenario(null); setFeedback(null); stopRecordingCleanup(); setIsRecording(false); stopPulse(); if (timerRef.current) clearInterval(timerRef.current); }} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>

          <View style={styles.scenarioHeader}>
            <Text style={styles.scenarioEmoji}>{activeScenario.icon}</Text>
            <Text style={styles.scenarioTitle}>{activeScenario.title}</Text>
            <Text style={styles.scenarioDesc}>{activeScenario.description}</Text>
          </View>

          {/* AI Prompt */}
          <Card style={styles.promptCard}>
            <View style={styles.promptHeader}>
              <MessageSquare size={16} color={Colors.accent} />
              <Text style={styles.promptLabel}>AI PROMPT</Text>
            </View>
            <Text style={styles.promptText}>
              {getPrompt(activeScenario.id)}
            </Text>
          </Card>

          {/* Recording control */}
          {!feedback && (
            <View style={styles.recordingSection}>
              {isRecording && (
                <View style={styles.timerRow}>
                  <View style={styles.recDot} />
                  <Text style={styles.timer}>{formatTime(elapsedSeconds)}</Text>
                </View>
              )}
              <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                <TouchableOpacity
                  onPress={isRecording ? stopRecording : startRecording}
                  style={[styles.micButton, isRecording && styles.micButtonActive]}
                  activeOpacity={0.85}
                >
                  {isRecording ? (
                    <Square size={32} color={Colors.textPrimary} fill={Colors.textPrimary} />
                  ) : (
                    <Mic size={32} color={Colors.textPrimary} />
                  )}
                </TouchableOpacity>
              </Animated.View>
              <Text style={styles.micHint}>
                {isRecording ? 'Tap to stop and get AI feedback' : 'Tap to start recording'}
              </Text>
            </View>
          )}

          {/* Loading */}
          {loading && (
            <Card style={styles.loadingCard}>
              <Text style={styles.loadingText}>🤖 Analyzing your pitch...</Text>
            </Card>
          )}

          {/* Feedback */}
          {feedback && (
            <View style={styles.feedbackSection}>
              <View style={styles.scoreRow}>
                <View style={[
                  styles.scoreBadge,
                  { backgroundColor: feedback.score >= 85 ? Colors.successBg : feedback.score >= 70 ? Colors.warningBg : Colors.dangerBg }
                ]}>
                  <Text style={[
                    styles.scoreValue,
                    { color: feedback.score >= 85 ? Colors.success : feedback.score >= 70 ? Colors.warning : Colors.danger }
                  ]}>
                    {feedback.score}
                  </Text>
                  <Text style={styles.scoreLabel}>/100</Text>
                </View>
                <Text style={styles.scoreTitle}>
                  {feedback.score >= 85 ? 'Excellent!' : feedback.score >= 70 ? 'Good work!' : 'Keep practicing!'}
                </Text>
              </View>

              <Card style={styles.feedbackCard}>
                <View style={styles.feedbackHeader}>
                  <Zap size={16} color={Colors.accent} />
                  <Text style={styles.feedbackLabel}>AI FEEDBACK</Text>
                </View>
                <Text style={styles.feedbackText}>{feedback.text}</Text>
              </Card>

              <Button
                title="Practice Again"
                onPress={() => { setFeedback(null); setElapsedSeconds(0); }}
                variant="secondary"
              />
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>AI Practice</Text>
          <Text style={styles.subtitle}>Sharpen your pitch. Dominate the field.</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <Card style={styles.statBox}>
            <Trophy size={20} color={Colors.warning} />
            <Text style={styles.statValue}>{avgScore}</Text>
            <Text style={styles.statLabel}>Avg Score</Text>
          </Card>
          <Card style={styles.statBox}>
            <Mic size={20} color={Colors.accent} />
            <Text style={styles.statValue}>{sessions.length}</Text>
            <Text style={styles.statLabel}>Sessions</Text>
          </Card>
          <Card style={styles.statBox}>
            <TrendingUp size={20} color={Colors.success} />
            <Text style={styles.statValue}>
              {sessions.length > 1
                ? `+${Math.max(0, sessions[0]?.ai_score - sessions[sessions.length - 1]?.ai_score)}`
                : '—'}
            </Text>
            <Text style={styles.statLabel}>Progress</Text>
          </Card>
        </View>

        {/* Scenarios */}
        <Text style={styles.sectionTitle}>Choose a Scenario</Text>
        {SCENARIOS.map((scenario) => (
          <TouchableOpacity
            key={scenario.id}
            onPress={() => startSession(scenario)}
            activeOpacity={0.8}
          >
            <Card style={styles.scenarioCard}>
              <View style={styles.scenarioRow}>
                <Text style={styles.emoji}>{scenario.icon}</Text>
                <View style={styles.scenarioInfo}>
                  <Text style={styles.scenarioCardTitle}>{scenario.title}</Text>
                  <Text style={styles.scenarioCardDesc}>{scenario.description}</Text>
                  <Badge label={scenario.difficulty} variant={DIFFICULTY_VARIANTS[scenario.difficulty]} />
                </View>
                <ChevronRight size={18} color={Colors.textMuted} />
              </View>
            </Card>
          </TouchableOpacity>
        ))}

        {/* Recent sessions */}
        {sessions.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Recent Sessions</Text>
            {sessions.slice(0, 5).map((s) => (
              <Card key={s.id} style={styles.sessionCard}>
                <View style={styles.sessionRow}>
                  <View>
                    <Text style={styles.sessionScenario}>
                      {SCENARIOS.find((sc) => sc.id === s.scenario)?.title ?? s.scenario}
                    </Text>
                    <Text style={styles.sessionMeta}>
                      {formatTime(s.duration_seconds)} • {new Date(s.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={[
                    styles.sessionScore,
                    { backgroundColor: s.ai_score >= 85 ? Colors.successBg : s.ai_score >= 70 ? Colors.warningBg : Colors.dangerBg }
                  ]}>
                    <Text style={[
                      styles.sessionScoreText,
                      { color: s.ai_score >= 85 ? Colors.success : s.ai_score >= 70 ? Colors.warning : Colors.danger }
                    ]}>
                      {s.ai_score}
                    </Text>
                  </View>
                </View>
              </Card>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function getPrompt(scenarioId: string): string {
  const prompts: Record<string, string> = {
    cold_door: 'A homeowner just answered the door. They look slightly annoyed. Start your opener and make them want to hear more in the first 10 seconds.',
    objection_price: 'You\'ve pitched your product and the prospect says: "That\'s way too expensive. I can\'t afford that right now." Handle it.',
    closing: 'The prospect is warm and has been nodding along. They said "that sounds interesting." Ask for the close.',
    cold_call_opener: 'A stranger picks up your call. You have 10 seconds before they hang up. Go.',
    follow_up: 'You spoke with this prospect 2 weeks ago. They said they\'d "think about it." Re-engage them now.',
  };
  return prompts[scenarioId] ?? 'Demonstrate your best sales pitch for this scenario.';
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxl },
  practiceScroll: { padding: Spacing.lg, gap: Spacing.lg, paddingBottom: Spacing.xxl },
  header: { gap: 4 },
  title: { ...Typography.h2, color: Colors.textPrimary },
  subtitle: { ...Typography.bodySmall, color: Colors.textSecondary },
  statsRow: { flexDirection: 'row', gap: Spacing.sm },
  statBox: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { ...Typography.h3, color: Colors.textPrimary },
  statLabel: { ...Typography.micro, color: Colors.textMuted },
  sectionTitle: { ...Typography.h4, color: Colors.textPrimary },
  scenarioCard: { gap: Spacing.sm },
  scenarioRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  emoji: { fontSize: 32 },
  scenarioInfo: { flex: 1, gap: 4 },
  scenarioCardTitle: { ...Typography.h4, color: Colors.textPrimary },
  scenarioCardDesc: { ...Typography.micro, color: Colors.textSecondary },
  sessionCard: {},
  sessionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sessionScenario: { ...Typography.bodySmall, color: Colors.textPrimary, fontWeight: '600' },
  sessionMeta: { ...Typography.micro, color: Colors.textMuted },
  sessionScore: { borderRadius: Radius.md, paddingHorizontal: 10, paddingVertical: 4 },
  sessionScoreText: { fontWeight: '700', fontSize: 16 },

  // Practice view
  backBtn: { alignSelf: 'flex-start' },
  backText: { ...Typography.body, color: Colors.accent },
  scenarioHeader: { alignItems: 'center', gap: Spacing.sm },
  scenarioEmoji: { fontSize: 56 },
  scenarioTitle: { ...Typography.h2, color: Colors.textPrimary, textAlign: 'center' },
  scenarioDesc: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center' },
  promptCard: { gap: Spacing.sm },
  promptHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  promptLabel: { ...Typography.label, color: Colors.accent, textTransform: 'uppercase' },
  promptText: { ...Typography.body, color: Colors.textPrimary, lineHeight: 22 },
  recordingSection: { alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.lg },
  timerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.danger },
  timer: { ...Typography.h3, color: Colors.danger, fontVariant: ['tabular-nums'] },
  micButton: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
  },
  micButtonActive: { backgroundColor: Colors.danger, shadowColor: Colors.danger },
  micHint: { ...Typography.bodySmall, color: Colors.textMuted },
  loadingCard: { alignItems: 'center' },
  loadingText: { ...Typography.body, color: Colors.textSecondary },
  feedbackSection: { gap: Spacing.md },
  scoreRow: { alignItems: 'center', gap: Spacing.sm },
  scoreBadge: { flexDirection: 'row', alignItems: 'baseline', borderRadius: Radius.md, padding: Spacing.md, gap: 4 },
  scoreValue: { fontSize: 56, fontWeight: '800', lineHeight: 64 },
  scoreLabel: { ...Typography.h3, color: Colors.textSecondary },
  scoreTitle: { ...Typography.h3, color: Colors.textPrimary },
  feedbackCard: { gap: Spacing.sm },
  feedbackHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  feedbackLabel: { ...Typography.label, color: Colors.accent, textTransform: 'uppercase' },
  feedbackText: { ...Typography.body, color: Colors.textPrimary, lineHeight: 24 },
});
