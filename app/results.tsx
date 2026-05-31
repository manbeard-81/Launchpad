import { ScrollView, Text, View, TouchableOpacity, Image, ActivityIndicator, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useEffect, useState } from "react";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";
// Clipboard functionality will be added via expo-clipboard once installed

interface PromptHistory {
  id: string;
  originalPrompt: string;
  enhancedPrompt: string;
  taskType: string;
  resultType: string;
  content: string;
  imageUrl?: string;
  timestamp: number;
}

export default function ResultsScreen() {
  const router = useRouter();
  const colors = useColors();
  const params = useLocalSearchParams();

  const taskType = params.taskType as string;
  const prompt = params.prompt as string;
  const resultType = params.resultType as string;
  const content = params.content as string;
  const imageUrl = params.imageUrl as string;
  const executionTime = parseInt(params.executionTime as string) || 0;
  const originalPrompt = params.originalPrompt as string;
  const enhancedPrompt = params.enhancedPrompt as string;

  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    // Save to history automatically
    saveToHistory();
  }, []);

  const saveToHistory = async () => {
    try {
      const id = `${Date.now()}`;
      const historyItem: PromptHistory = {
        id,
        originalPrompt: originalPrompt || prompt,
        enhancedPrompt: enhancedPrompt || prompt,
        taskType,
        resultType,
        content,
        imageUrl,
        timestamp: Date.now(),
      };

      const stored = await AsyncStorage.getItem("launchpad_history");
      const history: PromptHistory[] = stored ? JSON.parse(stored) : [];
      history.unshift(historyItem);
      await AsyncStorage.setItem("launchpad_history", JSON.stringify(history.slice(0, 50)));
      setIsSaved(true);
    } catch (error) {
      console.error("Error saving to history:", error);
    }
  };

  const handleCopyContent = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Clipboard functionality can be added with expo-clipboard
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(tabs)");
  };

  const getTaskTypeLabel = (type: string): string => {
    switch (type) {
      case "image_generation":
        return "Image Generation";
      case "code_generation":
        return "Code Generation";
      case "research":
        return "Research";
      case "writing":
        return "Writing";
      default:
        return "General AI";
    }
  };

  return (
    <ScreenContainer className="p-6">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <View className="flex-1 gap-6">
          {/* Header */}
          <View className="gap-2">
            <TouchableOpacity onPress={handleBack} className="mb-2">
              <Text style={{ color: colors.primary }} className="font-semibold text-base">
                ← Home
              </Text>
            </TouchableOpacity>
            <Text className="text-3xl font-bold text-foreground">Results</Text>
            <Text className="text-base text-muted">{getTaskTypeLabel(taskType)}</Text>
          </View>

          {/* Metadata */}
          <View className="gap-2 bg-surface rounded-lg p-4 border border-border">
            <View className="flex-row justify-between">
              <Text className="text-xs text-muted uppercase font-semibold">Execution Time</Text>
              <Text className="text-sm text-foreground font-semibold">
                {(executionTime / 1000).toFixed(2)}s
              </Text>
            </View>
            {isSaved && (
              <View className="flex-row justify-between">
                <Text className="text-xs text-muted uppercase font-semibold">Status</Text>
                <Text style={{ color: colors.success }} className="text-sm font-semibold">
                  ✓ Saved
                </Text>
              </View>
            )}
          </View>

          {/* Results Content */}
          {resultType === "image" && imageUrl ? (
            <View className="gap-3">
              <Text className="text-sm font-semibold text-foreground">Generated Image</Text>
              <View className="rounded-lg overflow-hidden border border-border bg-surface">
                <Image
                  source={{ uri: imageUrl }}
                  style={{ width: "100%", height: 300 }}
                  resizeMode="cover"
                />
              </View>
            </View>
          ) : (
            <View className="gap-3">
              <Text className="text-sm font-semibold text-foreground">
                {resultType === "code" ? "Generated Code" : "Result"}
              </Text>
              <View
                style={{ backgroundColor: colors.surface }}
                className="rounded-lg p-4 border border-border"
              >
                <Text
                  style={{ color: colors.foreground }}
                  className="text-sm leading-relaxed font-mono"
                  selectable
                >
                  {content}
                </Text>
              </View>
              {resultType === "code" && (
                <Pressable
                  onPress={handleCopyContent}
                  style={({ pressed }) => ({
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderWidth: 1,
                    opacity: pressed ? 0.7 : 1,
                  })}
                  className="rounded-lg py-3 px-4 items-center"
                >
                  <Text style={{ color: colors.foreground }} className="font-semibold text-sm">
                    Copy Code
                  </Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Spacer */}
          <View className="flex-1" />

          {/* Action Buttons */}
          <View className="gap-3">
            <Pressable
              onPress={handleBack}
              style={({ pressed }) => ({
                backgroundColor: colors.primary,
                opacity: pressed ? 0.9 : 1,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              })}
              className="rounded-xl py-4 px-6 items-center"
            >
              <Text className="text-white font-semibold text-base">Back to Home</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
