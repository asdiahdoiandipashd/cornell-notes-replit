import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useNotes } from "@/context/NotesContext";
import { useColors } from "@/hooks/useColors";
import {
  formatReviewDate,
  getProgressPercent,
  getReviewStatus,
  getStageName,
  getStageInterval,
  getTotalStages,
} from "@/services/reviewService";

export default function ReviewDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { notes, completeReview, getSubjectById } = useNotes();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const note = notes.find((n) => n.id === id);

  if (!note) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.mutedForeground, padding: 20 }}>笔记不存在</Text>
      </View>
    );
  }

  const subject = getSubjectById(note.subjectId);
  const subjectColor = subject
    ? (colors.subjectColors as string[])[subject.colorIndex % (colors.subjectColors as string[]).length]
    : colors.primary;

  const reviewStatus = getReviewStatus(note.reviewCount, note.nextReviewAt);
  const isDue = reviewStatus.type === "due";
  const isCompleted = reviewStatus.type === "completed";
  const isOverdue = isDue && reviewStatus.daysOverdue > 0;
  const progress = getProgressPercent(note.reviewCount);
  const totalStages = getTotalStages();

  function handleCompleteReview() {
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    completeReview(id!);
    router.back();
  }

  function handleEdit() {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    router.push({ pathname: "/note/[id]", params: { id: id! } });
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const statusColor = isDue
    ? isOverdue ? colors.destructive : colors.accent
    : isCompleted ? colors.primary : colors.mutedForeground;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.navbar, { paddingTop: topPad + 8, borderBottomColor: colors.border, backgroundColor: colors.background }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.navBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.foreground }]} numberOfLines={1}>
          {note.title || "复习"}
        </Text>
        <TouchableOpacity onPress={handleEdit} style={styles.navBtn}>
          <Feather name="edit-2" size={19} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {subject && (
          <View style={[styles.subjectBadge, { backgroundColor: subjectColor + "18" }]}>
            <View style={[styles.subjectDot, { backgroundColor: subjectColor }]} />
            <Text style={[styles.subjectName, { color: subjectColor }]}>{subject.name}</Text>
          </View>
        )}

        <View style={[styles.progressCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          <View style={styles.progressHeader}>
            <View style={styles.progressTitleRow}>
              <Feather name="clock" size={15} color={colors.primary} />
              <Text style={[styles.progressTitle, { color: colors.foreground }]}>复习进度</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusColor + "20", borderRadius: 100 }]}>
              <Text style={[styles.statusText, { color: statusColor }]}>{reviewStatus.label}</Text>
            </View>
          </View>

          <View style={styles.stageRow}>
            <Text style={[styles.stageText, { color: colors.mutedForeground }]}>
              {getStageName(note.reviewCount)}
            </Text>
            {!isCompleted && (
              <Text style={[styles.intervalText, { color: colors.mutedForeground }]}>
                {getStageInterval(note.reviewCount)}
              </Text>
            )}
          </View>

          <View style={[styles.progressBar, { backgroundColor: colors.muted }]}>
            <View
              style={[
                styles.progressFill,
                { backgroundColor: colors.primary, width: `${progress * 100}%` as any },
              ]}
            />
          </View>

          <View style={styles.progressMeta}>
            <Text style={[styles.progressLabel, { color: colors.mutedForeground }]}>
              已完成 {note.reviewCount}/{totalStages} 次
            </Text>
            {note.nextReviewAt && !isCompleted && (
              <Text style={[styles.nextDate, { color: colors.mutedForeground }]}>
                下次：{formatReviewDate(note.nextReviewAt)}
              </Text>
            )}
          </View>

          {isDue && (
            <TouchableOpacity
              onPress={handleCompleteReview}
              style={[styles.completeBtn, { backgroundColor: colors.primary, borderRadius: colors.radius / 2 }]}
            >
              <Feather name="check-circle" size={16} color={colors.primaryForeground} />
              <Text style={[styles.completeBtnText, { color: colors.primaryForeground }]}>完成本次复习</Text>
            </TouchableOpacity>
          )}

          {note.reviewHistory.length > 0 && (
            <View style={[styles.historySection, { borderTopColor: colors.border }]}>
              <Text style={[styles.historyTitle, { color: colors.foreground }]}>复习历史</Text>
              {note.reviewHistory.map((record, index) => (
                <View key={index} style={styles.historyItem}>
                  <View style={[styles.historyDot, { backgroundColor: colors.primary }]} />
                  <Text style={[styles.historyText, { color: colors.mutedForeground }]}>
                    第 {record.stage + 1} 次 · {formatReviewDate(record.reviewedAt)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={[styles.cornellCard, { borderColor: colors.border, borderRadius: colors.radius, overflow: "hidden" }]}>
          <View style={styles.cornellMain}>
            <View style={[styles.cueCol, { backgroundColor: colors.cueArea, borderRightColor: colors.border }]}>
              <Text style={[styles.areaLabel, { color: colors.primary }]}>关键词 / 问题</Text>
              <Text style={[styles.areaContent, { color: colors.foreground }]}>
                {note.cues || "暂无关键词"}
              </Text>
            </View>
            <View style={[styles.noteCol, { backgroundColor: colors.noteArea }]}>
              <Text style={[styles.areaLabel, { color: colors.primary }]}>课堂笔记</Text>
              <Text style={[styles.areaContent, { color: colors.foreground }]}>
                {note.notes || "暂无笔记内容"}
              </Text>
            </View>
          </View>
          <View style={[styles.summaryRow, { backgroundColor: colors.summaryArea, borderTopColor: colors.border }]}>
            <Text style={[styles.areaLabel, { color: colors.primary }]}>总结</Text>
            <Text style={[styles.areaContent, { color: colors.foreground }]}>
              {note.summary || "暂无总结"}
            </Text>
          </View>
        </View>

        {isDue && (
          <TouchableOpacity
            onPress={handleCompleteReview}
            style={[styles.completeBtnBottom, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
          >
            <Feather name="check-circle" size={18} color={colors.primaryForeground} />
            <Text style={[styles.completeBtnText, { color: colors.primaryForeground }]}>完成本次复习</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  navbar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  navBtn: { padding: 4 },
  navTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  content: {
    padding: 16,
    gap: 14,
  },
  subjectBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 100,
  },
  subjectDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  subjectName: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  progressCard: {
    padding: 16,
    borderWidth: 1,
    gap: 10,
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  progressTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  progressTitle: {
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  stageRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  stageText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  intervalText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  progressMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  nextDate: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  completeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    marginTop: 2,
  },
  completeBtnText: {
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  historySection: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 6,
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    marginBottom: 2,
  },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  historyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  historyText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  cornellCard: {
    borderWidth: 1,
  },
  cornellMain: {
    flexDirection: "row",
    minHeight: 200,
  },
  cueCol: {
    flex: 1,
    padding: 12,
    borderRightWidth: 1,
    gap: 6,
  },
  noteCol: {
    flex: 2,
    padding: 12,
    gap: 6,
  },
  summaryRow: {
    padding: 12,
    borderTopWidth: 1,
    gap: 6,
  },
  areaLabel: {
    fontSize: 11,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  areaContent: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: "Inter_400Regular",
  },
  completeBtnBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    marginTop: 4,
  },
});
