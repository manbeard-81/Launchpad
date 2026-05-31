import { ScrollView, Text, View, TouchableOpacity, TextInput, ActivityIndicator, Pressable } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useState, useEffect } from "react";
import * as Haptics from "expo-haptics";
import { trpc } from "@/lib/trpc";

export default function PromptInputScreen() {
  const router = useRouter();
  const colors = useColors();
  const params = useLocalSearchParams();
  const [prompt, setPrompt] = useState("");
  const [templateName, setTemplateName] = useState<string | null>(null);

  useEffect(() => {
    if (params.templateName) {
      setTemplateName(params.templateName as string);
    }
  }, [params.templateName]);

  const enhanceMutation = trpc.launchpad.enhancePrompt.useMutation({
    onSuccess: (data) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.push({
        pathname: "/enhanced-prompt",
        params: {
          originalPrompt: data.originalPrompt,
          enhancedPrompt: data.enhancedPrompt,
          taskType: data.taskType,
          confidence: data.confidence.toString(),
          reasoning: data.reasoning,
        },
      });
    },
    onError: (error) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      console.error("Enhancement error:", error);
    },
  });

  const handleEnhance = async () => {
    if (!prompt.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await enhanceMutation.mutateAsync({ prompt });
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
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
            <Text className="text-3xl font-bold text-foreground">Enter Your Prompt</Text>
            <Text className="text-base text-muted">
              Paste or type a prompt you'd like to enhance. The weaker the prompt, the better the improvement!
            </Text>
            {templateName && (
              <View className="bg-surface rounded-lg px-3 py-2 border border-border mt-2">
                <Text className="text-xs text-muted">Using Template:</Text>
                <Text className="text-sm font-semibold text-foreground">{templateName}</Text>
              </View>
            )}
          </View>

          {/* Input Field */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">Your Prompt</Text>
            <TextInput
              value={prompt}
              onChangeText={setPrompt}
              placeholder="Describe what you want the AI to do..."
              placeholderTextColor={colors.muted}
              multiline
              numberOfLines={8}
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
              editable={!enhanceMutation.isPending}
            />
            <Text className="text-xs text-muted">
              {prompt.length} / 5000 characters
            </Text>
          </View>

          {/* Examples */}
          <View className="gap-3">
            <Text className="text-sm font-semibold text-foreground">Example Weak Prompts</Text>
            <View className="gap-2">
              {[
                "Generate an image of a cat",
                "Write code to sort an array",
                "Research climate change",
              ].map((example, index) => (
            <Pressable
              key={index}
              onPress={() => setPrompt(example)}
              style={({ pressed }) => ({
                backgroundColor: colors.surface,
                opacity: pressed ? 0.7 : 1,
              })}
              className="rounded-lg p-3 border border-border"
            >
                  <Text className="text-sm text-foreground">{example}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Spacer */}
          <View className="flex-1" />

          {/* Enhance Button */}
          <Pressable
            onPress={handleEnhance}
            disabled={!prompt.trim() || enhanceMutation.isPending}
            style={({ pressed }) => ({
              backgroundColor:
                !prompt.trim() || enhanceMutation.isPending ? colors.muted : colors.primary,
              opacity: pressed && (prompt.trim() && !enhanceMutation.isPending) ? 0.9 : 1,
              transform: [
                {
                  scale:
                    pressed && (prompt.trim() && !enhanceMutation.isPending) ? 0.97 : 1,
                },
              ],
            })}
            className="rounded-xl py-4 px-6 items-center flex-row justify-center gap-2"
          >
            {enhanceMutation.isPending ? (
              <>
                <ActivityIndicator color="white" size="small" />
                <Text className="text-white font-semibold text-base">Enhancing...</Text>
              </>
            ) : (
              <Text className="text-white font-semibold text-base">Enhance Prompt</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
