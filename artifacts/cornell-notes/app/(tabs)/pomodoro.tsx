import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";

import { useColors } from "@/hooks/useColors";

type Phase = "work" | "short_break" | "long_break";

const PHASE_CONFIG: Record<Phase, { label: string; duration: number }> = {
  work: { label: "专注", duration: 25 * 60 },
  short_break: { label: "短休息", duration: 5 * 60 },
  long_break: { label: "长休息", duration: 15 * 60 },
};

const SESSIONS_BEFORE_LONG_BREAK = 4;

const RING_RADIUS = 90;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function PomodoroScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<Phase>("work");
  const [timeLeft, setTimeLeft] = useState(PHASE_CONFIG.work.duration);
  const [running, setRunning] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const config = PHASE_CONFIG[phase];
  const total = config.duration;
  const progress = (total - timeLeft) / total;
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const advancePhase = useCallback(
    (currentPhase: Phase, currentSessionCount: number) => {
      clearTimer();
      setRunning(false);
      if (currentPhase === "work") {
        const newCount = currentSessionCount + 1;
        setSessionCount(newCount);
        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        if (newCount % SESSIONS_BEFORE_LONG_BREAK === 0) {
          setPhase("long_break");
          setTimeLeft(PHASE_CONFIG.long_break.duration);
        } else {
          setPhase("short_break");
          setTimeLeft(PHASE_CONFIG.short_break.duration);
        }
      } else {
        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        }
        setPhase("work");
        setTimeLeft(PHASE_CONFIG.work.duration);
      }
    },
    [clearTimer]
  );

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          advancePhase(phase, sessionCount);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return clearTimer;
  }, [running, phase, sessionCount, advancePhase, clearTimer]);

  function handleToggle() {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setRunning((r) => !r);
  }

  function handleReset() {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    clearTimer();
    setRunning(false);
    setTimeLeft(config.duration);
  }

  function handleSelectPhase(p: Phase) {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    clearTimer();
    setRunning(false);
    setPhase(p);
    setTimeLeft(PHASE_CONFIG[p].duration);
  }

  function handleSkip() {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    advancePhase(phase, sessionCount);
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : 84;

  const ringColor =
    phase === "work"
      ? colors.primary
      : phase === "short_break"
      ? colors.accent
      : "#34d399";

  const ringBg =
    phase === "work"
      ? colors.primary + "18"
      : phase === "short_break"
      ? colors.accent + "18"
      : "#34d39918";

  const sessionsMod = sessionCount % SESSIONS_BEFORE_LONG_BREAK;
  const sessionsInCycle = sessionsMod === 0 && sessionCount > 0 ? SESSIONS_BEFORE_LONG_BREAK : sessionsMod;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 16,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>番茄钟</Text>
        {sessionCount > 0 && (
          <View style={[styles.todayBadge, { backgroundColor: ringColor + "18", borderRadius: 100 }]}>
            <Text style={[styles.todayText, { color: ringColor }]}>
              今日 {sessionCount} 个
            </Text>
          </View>
        )}
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.phaseSelector}>
          {(["work", "short_break", "long_break"] as Phase[]).map((p) => {
            const isActive = phase === p;
            const pColor =
              p === "work" ? colors.primary : p === "short_break" ? colors.accent : "#34d399";
            return (
              <TouchableOpacity
                key={p}
                onPress={() => handleSelectPhase(p)}
                style={[
                  styles.phaseChip,
                  {
                    backgroundColor: isActive ? pColor : colors.muted,
                    borderRadius: 100,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.phaseChipText,
                    { color: isActive ? "#fff" : colors.mutedForeground },
                  ]}
                >
                  {PHASE_CONFIG[p].label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.ringWrapper, { backgroundColor: ringBg, borderRadius: 132 }]}>
          <Svg width={240} height={240} style={styles.svgRing}>
            <Circle
              cx={120}
              cy={120}
              r={RING_RADIUS}
              fill="none"
              stroke={ringColor + "30"}
              strokeWidth={10}
            />
            <Circle
              cx={120}
              cy={120}
              r={RING_RADIUS}
              fill="none"
              stroke={ringColor}
              strokeWidth={10}
              strokeLinecap="round"
              strokeDasharray={`${CIRCUMFERENCE}`}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 120 120)"
            />
          </Svg>
          <View style={styles.timerInner}>
            <Text style={[styles.timeDisplay, { color: colors.foreground }]}>
              {formatTime(timeLeft)}
            </Text>
            <Text style={[styles.phaseLabel, { color: colors.mutedForeground }]}>
              {config.label}
            </Text>
          </View>
        </View>

        <View style={styles.controls}>
          <TouchableOpacity
            onPress={handleReset}
            style={[styles.controlBtn, { backgroundColor: colors.muted, borderRadius: colors.radius }]}
          >
            <Feather name="rotate-ccw" size={20} color={colors.mutedForeground} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleToggle}
            style={[styles.playBtn, { backgroundColor: ringColor, borderRadius: 44 }]}
          >
            <Feather name={running ? "pause" : "play"} size={30} color="#fff" style={running ? undefined : { marginLeft: 4 }} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleSkip}
            style={[styles.controlBtn, { backgroundColor: colors.muted, borderRadius: colors.radius }]}
          >
            <Feather name="skip-forward" size={20} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        <View style={styles.dotsRow}>
          {Array.from({ length: SESSIONS_BEFORE_LONG_BREAK }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: i < sessionsInCycle ? colors.primary : colors.muted,
                  borderRadius: 6,
                },
              ]}
            />
          ))}
        </View>

        <View
          style={[
            styles.statsCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius,
            },
          ]}
        >
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.foreground }]}>
                {sessionCount}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
                番茄数
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.foreground }]}>
                {sessionsInCycle}/{SESSIONS_BEFORE_LONG_BREAK}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
                距长休息
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.foreground }]}>
                {sessionCount * 25}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
                专注分钟
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.tipCard, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}>
          <Feather name="info" size={14} color={colors.secondaryForeground} />
          <Text style={[styles.tipText, { color: colors.secondaryForeground }]}>
            每完成 {SESSIONS_BEFORE_LONG_BREAK} 个番茄，自动进入 15 分钟长休息
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    fontFamily: "Inter_700Bold",
  },
  todayBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  todayText: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  content: {
    alignItems: "center",
    paddingTop: 28,
    paddingHorizontal: 20,
    gap: 28,
  },
  phaseSelector: {
    flexDirection: "row",
    gap: 8,
  },
  phaseChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  phaseChipText: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  ringWrapper: {
    width: 264,
    height: 264,
    alignItems: "center",
    justifyContent: "center",
  },
  svgRing: {
    position: "absolute",
  },
  timerInner: {
    alignItems: "center",
    gap: 4,
  },
  timeDisplay: {
    fontSize: 58,
    fontWeight: "800",
    fontFamily: "Inter_700Bold",
    letterSpacing: -2,
  },
  phaseLabel: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  controlBtn: {
    width: 54,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  playBtn: {
    width: 88,
    height: 88,
    alignItems: "center",
    justifyContent: "center",
  },
  dotsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: -8,
  },
  dot: {
    width: 12,
    height: 12,
  },
  statsCard: {
    width: "100%",
    borderWidth: 1,
    padding: 20,
  },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  stat: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  statDivider: {
    width: 1,
    height: 40,
  },
  tipCard: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 14,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontFamily: "Inter_400Regular",
  },
});
