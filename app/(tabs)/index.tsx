import { ScrollView, Text, View, TouchableOpacity, FlatList, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";

interface PromptHistory {
  id: string;
  originalPrompt: string;
  enhancedPrompt: string;
  taskType: string;
  timestamp: number;
}

export default function HomeScreen() {
  const router = useRouter();
  const colors = useColors();
  const [recentPrompts, setRecentPrompts] = useState<PromptHistory[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    loadRecentPrompts();
  }, []);

  const loadRecentPrompts = async () => {
    try {
      const stored = await AsyncStorage.getItem("launchpad_history");
      if (stored) {
        const history: PromptHistory[] = JSON.parse(stored);
        setTotalCount(history.length);
        setRecentPrompts(history.slice(0, 3));
      }
    } catch (error) {
      console.error("Error loading history:", error);
    }
  };

  const handleNewPrompt = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/prompt-input");
  };

  const handleViewHistory = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/history");
  };

  const handleRecentPrompt = (prompt: PromptHistory) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: "/results",
      params: {
        id: prompt.id,
      },
    });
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

  return (
    <ScreenContainer className="p-6">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <View className="flex-1 gap-8">
          {/* Hero Section */}
          <View className="items-center gap-3 mt-4">
            <Text className="text-4xl font-bold text-foreground">Launchpad</Text>
            <Text className="text-base text-muted text-center leading-relaxed">
              Enhance your AI prompts and launch them to the right tool
            </Text>
          </View>

          {/* Stats Section */}
          <View className="bg-surface rounded-2xl p-6 border border-border">
            <View className="gap-2">
              <Text className="text-sm text-muted font-medium">Total Prompts Enhanced</Text>
              <Text className="text-3xl font-bold text-foreground">{totalCount}</Text>
            </View>
          </View>

          {/* CTA Buttons */}
          <View className="gap-3">
            <Pressable
              onPress={handleNewPrompt}
              style={({ pressed }) => ({
                backgroundColor: colors.primary,
                opacity: pressed ? 0.9 : 1,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              })}
              className="rounded-xl py-4 px-6 items-center"
            >
              <Text className="text-white font-semibold text-base">New Prompt</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/templates");
              }}
              style={({ pressed }) => ({
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
                opacity: pressed ? 0.7 : 1,
              })}
              className="rounded-xl py-4 px-6 items-center"
            >
              <Text style={{ color: colors.foreground }} className="font-semibold text-base">
                Browse Templates
              </Text>
            </Pressable>

            <Pressable
              onPress={handleViewHistory}
              style={({ pressed }) => ({
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
                opacity: pressed ? 0.7 : 1,
              })}
              className="rounded-xl py-4 px-6 items-center"
            >
              <Text style={{ color: colors.foreground }} className="font-semibold text-base">
                View History
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/settings");
              }}
              style={({ pressed }) => ({
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
                opacity: pressed ? 0.7 : 1,
              })}
              className="rounded-xl py-4 px-6 items-center"
            >
              <Text style={{ color: colors.foreground }} className="font-semibold text-base">
                Settings
              </Text>
            </Pressable>
          </View>

          {/* Recent Prompts */}
          {recentPrompts.length > 0 && (
            <View className="gap-3">
              <Text className="text-lg font-semibold text-foreground">Recent Prompts</Text>
              <FlatList
                data={recentPrompts}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => handleRecentPrompt(item)}
                    style={({ pressed }) => ({
                      backgroundColor: colors.surface,
                      opacity: pressed ? 0.7 : 1,
                    })}
                    className="rounded-xl p-4 mb-3 border border-border"
                  >
                    <View className="gap-2">
                      <View className="flex-row items-center justify-between">
                        <Text
                          className="flex-1 text-sm text-foreground font-medium"
                          numberOfLines={1}
                        >
                          {item.originalPrompt.substring(0, 40)}...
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
                        {new Date(item.timestamp).toLocaleDateString()}
                      </Text>
                    </View>
                  </Pressable>
                )}
              />
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
