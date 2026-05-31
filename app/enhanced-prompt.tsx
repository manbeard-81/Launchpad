import { ScrollView, Text, View, TouchableOpacity, TextInput, ActivityIndicator, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useState } from "react";
import * as Haptics from "expo-haptics";
import { trpc } from "@/lib/trpc";

export default function EnhancedPromptScreen() {
  const router = useRouter();
  const colors = useColors();
  const params = useLocalSearchParams();

  const originalPrompt = params.originalPrompt as string;
  const initialEnhancedPrompt = params.enhancedPrompt as string;
  const taskType = params.taskType as string;
  const confidence = parseInt(params.confidence as string) || 0;
  const reasoning = params.reasoning as string;

  const [enhancedPrompt, setEnhancedPrompt] = useState(initialEnhancedPrompt);
  const [showOriginal, setShowOriginal] = useState(false);

  const executeMutation = trpc.launchpad.executePrompt.useMutation({
    onSuccess: (data) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.push({
        pathname: "/results",
        params: {
          taskType: data.taskType,
          prompt: data.prompt,
          resultType: data.resultType,
          content: data.content,
          imageUrl: data.imageUrl || "",
          executionTime: data.metadata?.executionTime?.toString() || "0",
          originalPrompt,
          enhancedPrompt,
        },
      });
    },
    onError: (error) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      console.error("Execution error:", error);
    },
  });

  const handleExecute = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await executeMutation.mutateAsync({
      enhancedPrompt,
      taskType: taskType as any,
    });
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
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

  const getTaskTypeColor = (type: string): string => {
    switch (type) {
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

  return (
    <ScreenContainer className="p-6">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <View className="flex-1 gap-6">
          {/* Header */}
          <View className="gap-2">
            <TouchableOpacity onPress={handleBack} className="mb-2">
              <Text style={{ color: colors.primary }} className="font-semibold text-base">
                ← Back
              </Text>
            </TouchableOpacity>
            <Text className="text-3xl font-bold text-foreground">Review & Execute</Text>
          </View>

          {/* Task Type Badge */}
          <View
            style={{ backgroundColor: getTaskTypeColor(taskType) }}
            className="rounded-full px-4 py-2 self-start"
          >
            <Text className="text-white font-semibold text-sm">
              {getTaskTypeLabel(taskType)} • {confidence}% confidence
            </Text>
          </View>

          {/* Reasoning */}
          <View className="gap-2 bg-surface rounded-lg p-4 border border-border">
            <Text className="text-xs font-semibold text-muted uppercase">Why this task type?</Text>
            <Text className="text-sm text-foreground leading-relaxed">{reasoning}</Text>
          </View>

          {/* Original Prompt (Collapsible) */}
          <View className="gap-2">
            <TouchableOpacity
              onPress={() => setShowOriginal(!showOriginal)}
              activeOpacity={0.7}
              className="flex-row items-center justify-between"
            >
              <Text className="text-sm font-semibold text-foreground">Original Prompt</Text>
              <Text style={{ color: colors.muted }} className="text-lg">
                {showOriginal ? "−" : "+"}
              </Text>
            </TouchableOpacity>
            {showOriginal && (
              <View className="bg-surface rounded-lg p-4 border border-border">
                <Text className="text-sm text-foreground leading-relaxed">{originalPrompt}</Text>
              </View>
            )}
          </View>

          {/* Enhanced Prompt (Editable) */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">Enhanced Prompt</Text>
            <TextInput
              value={enhancedPrompt}
              onChangeText={setEnhancedPrompt}
              placeholder="Enhanced prompt will appear here..."
              placeholderTextColor={colors.muted}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              style={{
                backgroundColor: colors.surface,
                color: colors.foreground,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: 12,
                padding: 16,
                fontSize: 16,
                lineHeight: 24,
              }}
              editable={!executeMutation.isPending}
            />
            <Text className="text-xs text-muted">You can edit this before executing</Text>
          </View>

          {/* Spacer */}
          <View className="flex-1" />

          {/* Execute Button */}
          <Pressable
            onPress={handleExecute}
            disabled={executeMutation.isPending}
            style={({ pressed }) => ({
              backgroundColor: executeMutation.isPending ? colors.muted : colors.primary,
              opacity: pressed && !executeMutation.isPending ? 0.9 : 1,
              transform: [
                {
                  scale: pressed && !executeMutation.isPending ? 0.97 : 1,
                },
              ],
            })}
            className="rounded-xl py-4 px-6 items-center flex-row justify-center gap-2"
          >
            {executeMutation.isPending ? (
              <>
                <ActivityIndicator color="white" size="small" />
                <Text className="text-white font-semibold text-base">Executing...</Text>
              </>
            ) : (
              <Text className="text-white font-semibold text-base">Execute</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
