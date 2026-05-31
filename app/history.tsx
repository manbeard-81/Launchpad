import { ScrollView, Text, View, TouchableOpacity, FlatList, TextInput } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useState, useCallback } from "react";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface PromptHistory {
  id: string;
  originalPrompt: string;
  enhancedPrompt: string;
  taskType: string;
  timestamp: number;
}

export default function HistoryScreen() {
  const router = useRouter();
  const colors = useColors();
  const [history, setHistory] = useState<PromptHistory[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<PromptHistory[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  const loadHistory = async () => {
    try {
      const stored = await AsyncStorage.getItem("launchpad_history");
      if (stored) {
        const data: PromptHistory[] = JSON.parse(stored);
        setHistory(data);
        applyFilters(data, searchQuery, selectedFilter);
      }
    } catch (error) {
      console.error("Error loading history:", error);
    }
  };

  const applyFilters = (data: PromptHistory[], search: string, filter: string | null) => {
    let filtered = data;

    if (search.trim()) {
      filtered = filtered.filter(
        (item) =>
          item.originalPrompt.toLowerCase().includes(search.toLowerCase()) ||
          item.enhancedPrompt.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (filter) {
      filtered = filtered.filter((item) => item.taskType === filter);
    }

    setFilteredHistory(filtered);
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    applyFilters(history, query, selectedFilter);
  };

  const handleFilterChange = (filter: string | null) => {
    setSelectedFilter(filter);
    applyFilters(history, searchQuery, filter);
  };

  const handleDeleteItem = async (id: string) => {
    try {
      const updated = history.filter((item) => item.id !== id);
      setHistory(updated);
      await AsyncStorage.setItem("launchpad_history", JSON.stringify(updated));
      applyFilters(updated, searchQuery, selectedFilter);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Error deleting item:", error);
    }
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const getTaskTypeLabel = (taskType: string): string => {
    switch (taskType) {
      case "image_generation":
        return "Image";
      case "code_generation":
        return "Code";
      case "research":
        return "Research";
      case "writing":
        return "Writing";
      default:
        return "General";
    }
  };

  const getTaskTypeColor = (taskType: string): string => {
    switch (taskType) {
      case "image_generation":
        return colors.primary;
      case "code_generation":
        return colors.success;
      case "research":
        return colors.warning;
      case "writing":
        return colors.primary;
      default:
        return colors.muted;
    }
  };

  const taskTypes = [
    { id: "image_generation", label: "Images" },
    { id: "code_generation", label: "Code" },
    { id: "research", label: "Research" },
    { id: "writing", label: "Writing" },
  ];

  return (
    <ScreenContainer className="p-6">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <View className="flex-1 gap-4">
          {/* Header */}
          <View className="gap-2 mb-2">
            <TouchableOpacity onPress={handleBack} className="mb-2">
              <Text style={{ color: colors.primary }} className="font-semibold text-base">
                ← Back
              </Text>
            </TouchableOpacity>
            <Text className="text-3xl font-bold text-foreground">History</Text>
          </View>

          {/* Search */}
          <TextInput
            value={searchQuery}
            onChangeText={handleSearch}
            placeholder="Search prompts..."
            placeholderTextColor={colors.muted}
            style={{
              backgroundColor: colors.surface,
              color: colors.foreground,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: 12,
              padding: 12,
              fontSize: 16,
            }}
          />

          {/* Filters */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="gap-2">
            <TouchableOpacity
              onPress={() => handleFilterChange(null)}
              activeOpacity={0.7}
              style={{
                backgroundColor: selectedFilter === null ? colors.primary : colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
              }}
              className="rounded-full px-4 py-2"
            >
              <Text
                style={{
                  color: selectedFilter === null ? "white" : colors.foreground,
                }}
                className="font-semibold text-sm"
              >
                All
              </Text>
            </TouchableOpacity>
            {taskTypes.map((type) => (
              <TouchableOpacity
                key={type.id}
                onPress={() => handleFilterChange(type.id)}
                activeOpacity={0.7}
                style={{
                  backgroundColor: selectedFilter === type.id ? colors.primary : colors.surface,
                  borderColor: colors.border,
                  borderWidth: 1,
                }}
                className="rounded-full px-4 py-2"
              >
                <Text
                  style={{
                    color: selectedFilter === type.id ? "white" : colors.foreground,
                  }}
                  className="font-semibold text-sm"
                >
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* History List */}
          {filteredHistory.length > 0 ? (
            <FlatList
              data={filteredHistory}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <View className="mb-3 rounded-lg border border-border p-4" style={{ backgroundColor: colors.surface }}>
                  <View className="gap-2">
                    <View className="flex-row items-center justify-between">
                      <Text className="flex-1 text-sm text-foreground font-medium" numberOfLines={2}>
                        {item.originalPrompt}
                      </Text>
                      <View
                        style={{ backgroundColor: getTaskTypeColor(item.taskType) }}
                        className="rounded-full px-3 py-1 ml-2"
                      >
                        <Text className="text-white text-xs font-semibold">
                          {getTaskTypeLabel(item.taskType)}
                        </Text>
                      </View>
                    </View>
                    <Text className="text-xs text-muted">
                      {new Date(item.timestamp).toLocaleDateString()} at{" "}
                      {new Date(item.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </Text>
                    <View className="flex-row gap-2 mt-2">
                      <TouchableOpacity
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          // Navigate to results with stored data
                        }}
                        activeOpacity={0.7}
                        className="flex-1 rounded-lg py-2 px-3 items-center"
                        style={{ backgroundColor: colors.primary }}
                      >
                        <Text className="text-white font-semibold text-xs">View</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          handleDeleteItem(item.id);
                        }}
                        activeOpacity={0.7}
                        className="flex-1 rounded-lg py-2 px-3 items-center"
                        style={{ backgroundColor: colors.error }}
                      >
                        <Text className="text-white font-semibold text-xs">Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}
            />
          ) : (
            <View className="flex-1 items-center justify-center gap-2">
              <Text className="text-lg text-muted font-semibold">No prompts found</Text>
              <Text className="text-sm text-muted">
                {history.length === 0
                  ? "Your history will appear here"
                  : "Try adjusting your search or filters"}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
