import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import CornellNoteEditor from "@/components/CornellNoteEditor";
import SubjectPicker from "@/components/SubjectPicker";
import { useAISettings } from "@/context/AISettingsContext";
import { useNotes } from "@/context/NotesContext";
import { useColors } from "@/hooks/useColors";

export default function NoteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { notes, updateNote, deleteNote } = useNotes();
  const { analyzeNotes, isAnalyzing } = useAISettings();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const note = notes.find((n) => n.id === id);

  const [title, setTitle] = useState(note?.title ?? "");
  const [cues, setCues] = useState(note?.cues ?? "");
  const [noteText, setNoteText] = useState(note?.notes ?? "");
  const [summary, setSummary] = useState(note?.summary ?? "");
  const [subjectId, setSubjectId] = useState(note?.subjectId ?? "");
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (note) setHasChanges(
      title !== note.title ||
      cues !== note.cues ||
      noteText !== note.notes ||
      summary !== note.summary ||
      subjectId !== note.subjectId
    );
  }, [title, cues, noteText, summary, subjectId, note]);

  if (!note) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.mutedForeground, padding: 20 }}>笔记不存在</Text>
      </View>
    );
  }

  function handleSave() {
    if (!id) return;
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateNote(id, { title: title || "未命名笔记", cues, notes: noteText, summary, subjectId });
    setHasChanges(false);
    router.back();
  }

  function handleDelete() {
    Alert.alert("删除笔记", "确认删除此笔记？此操作不可撤销。", [
      { text: "取消", style: "cancel" },
      {
        text: "删除",
        style: "destructive",
        onPress: () => {
          if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          deleteNote(id!);
          router.back();
        },
      },
    ]);
  }

  async function handleAIAnalyze() {
    if (!noteText.trim()) {
      Alert.alert("提示", "请先在「课堂笔记」区域写一些内容，AI 才能分析。");
      return;
    }
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const result = await analyzeNotes(noteText, title || undefined);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCues(result.cues);
      setSummary(result.summary);
    } catch (err) {
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const message = err instanceof Error ? err.message : "AI 分析出现错误，请稍后重试。";
      Alert.alert("分析失败", message);
    }
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.navbar, { paddingTop: topPad + 8, borderBottomColor: colors.border, backgroundColor: colors.background }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.navBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.foreground }]} numberOfLines={1}>
          {title || "笔记详情"}
        </Text>
        <View style={styles.navActions}>
          <TouchableOpacity onPress={handleDelete} style={styles.navBtn}>
            <Feather name="trash-2" size={20} color={colors.destructive} />
          </TouchableOpacity>
          {hasChanges && (
            <TouchableOpacity
              onPress={handleSave}
              style={[styles.saveBtn, { backgroundColor: colors.primary, borderRadius: colors.radius / 2 }]}
            >
              <Text style={[styles.saveBtnText, { color: colors.primaryForeground }]}>保存</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={[styles.subjectRow, { borderBottomColor: colors.border, backgroundColor: colors.background }]}>
        <SubjectPicker selectedId={subjectId} onSelect={setSubjectId} />
      </View>

      <CornellNoteEditor
        title={title}
        cues={cues}
        notes={noteText}
        summary={summary}
        onChangeTitle={setTitle}
        onChangeCues={setCues}
        onChangeNotes={setNoteText}
        onChangeSummary={setSummary}
        onAIAnalyze={handleAIAnalyze}
        isAnalyzing={isAnalyzing}
        scrollable={true}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  navbar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  navBtn: {
    padding: 4,
  },
  navTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  navActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  subjectRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
});
