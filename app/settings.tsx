import { ScrollView, Text, View, TouchableOpacity, Switch, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useState } from "react";
import * as Haptics from "expo-haptics";

export default function SettingsScreen() {
  const router = useRouter();
  const colors = useColors();

  const [briefMode, setBriefMode] = useState(true);
  const [agentRotation, setAgentRotation] = useState(true);
  const [costAwareRouting, setCostAwareRouting] = useState(true);
  const [maxResponseTokens, setMaxResponseTokens] = useState("500");

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleToggle = (setter: (value: boolean) => void, currentValue: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setter(!currentValue);
  };

  const tokenOptions = ["300", "500", "1000", "2000"];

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
            <Text className="text-3xl font-bold text-foreground">Settings</Text>
            <Text className="text-base text-muted">Optimize for free-tier AI usage</Text>
          </View>

          {/* Navigation Links */}
          <View className="gap-2">
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/agent-status");
              }}
              style={({ pressed }) => ({
                backgroundColor: colors.primary,
                opacity: pressed ? 0.9 : 1,
              })}
              className="rounded-xl py-3 px-6 items-center"
            >
              <Text className="text-white font-semibold text-base">View LLM Gateway</Text>
            </Pressable>
          </View>

          {/* Free-Tier Optimization Section */}
          <View className="gap-4">
            <Text className="text-lg font-bold text-foreground">Free-Tier Optimization</Text>

            {/* Brief Mode */}
            <View className="bg-surface rounded-lg p-4 border border-border">
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-1">
                  <Text className="text-base font-semibold text-foreground">Brief Mode</Text>
                  <Text className="text-xs text-muted mt-1">
                    Keep AI responses short and concise to save tokens
                  </Text>
                </View>
                <Switch
                  value={briefMode}
                  onValueChange={() => handleToggle(setBriefMode, briefMode)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="white"
                />
              </View>
            </View>

            {/* Agent Rotation */}
            <View className="bg-surface rounded-lg p-4 border border-border">
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-1">
                  <Text className="text-base font-semibold text-foreground">Agent Rotation</Text>
                  <Text className="text-xs text-muted mt-1">
                    Rotate between multiple AI providers to maximize free quota
                  </Text>
                </View>
                <Switch
                  value={agentRotation}
                  onValueChange={() => handleToggle(setAgentRotation, agentRotation)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="white"
                />
              </View>
            </View>

            {/* Cost-Aware Routing */}
            <View className="bg-surface rounded-lg p-4 border border-border">
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-1">
                  <Text className="text-base font-semibold text-foreground">
                    Cost-Aware Routing
                  </Text>
                  <Text className="text-xs text-muted mt-1">
                    Always use the cheapest available AI provider
                  </Text>
                </View>
                <Switch
                  value={costAwareRouting}
                  onValueChange={() => handleToggle(setCostAwareRouting, costAwareRouting)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="white"
                />
              </View>
            </View>

            {/* Max Response Tokens */}
            <View className="gap-2">
              <Text className="text-base font-semibold text-foreground">Max Response Tokens</Text>
              <Text className="text-xs text-muted">
                Limit response length to reduce token usage
              </Text>
              <View className="flex-row gap-2 mt-2">
                {tokenOptions.map((option) => (
                  <Pressable
                    key={option}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setMaxResponseTokens(option);
                    }}
                    style={{
                      backgroundColor:
                        maxResponseTokens === option ? colors.primary : colors.surface,
                      borderColor: colors.border,
                      borderWidth: 1,
                    }}
                    className="flex-1 rounded-lg py-3 items-center"
                  >
                    <Text
                      style={{
                        color: maxResponseTokens === option ? "white" : colors.foreground,
                      }}
                      className="font-semibold text-sm"
                    >
                      {option}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          {/* Info Section */}
          <View className="gap-4 mt-4">
            <Text className="text-lg font-bold text-foreground">About</Text>

            <View className="bg-surface rounded-lg p-4 border border-border gap-3">
              <View>
                <Text className="text-sm font-semibold text-foreground">App Version</Text>
                <Text className="text-xs text-muted mt-1">1.0.0</Text>
              </View>

              <View>
                <Text className="text-sm font-semibold text-foreground">Free-Tier Status</Text>
                <Text className="text-xs text-muted mt-1">
                  All optimizations enabled to maximize free API usage
                </Text>
              </View>

              <View>
                <Text className="text-sm font-semibold text-foreground">Agent Pool</Text>
                <Text className="text-xs text-muted mt-1">
                  3 providers in rotation: OpenAI, Anthropic, Cohere
                </Text>
              </View>
            </View>
          </View>

          {/* Spacer */}
          <View className="flex-1" />

          {/* Reset Button */}
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setBriefMode(true);
              setAgentRotation(true);
              setCostAwareRouting(true);
              setMaxResponseTokens("500");
            }}
            style={({ pressed }) => ({
              backgroundColor: colors.error,
              opacity: pressed ? 0.9 : 1,
            })}
            className="rounded-xl py-4 px-6 items-center"
          >
            <Text className="text-white font-semibold text-base">Reset to Defaults</Text>
          </Pressable>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
