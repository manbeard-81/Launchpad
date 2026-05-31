import { ScrollView, Text, View, TouchableOpacity, Switch, Pressable, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useState, useEffect } from "react";
import * as Haptics from "expo-haptics";
import { trpc } from "@/lib/trpc";

interface AgentStatus {
  id: string;
  name: string;
  provider: string;
  isEnabled: boolean;
  isHealthy: boolean;
  requestCount: number;
  failureCount: number;
  lastError?: string;
  priority: number;
}

export default function AgentStatusScreen() {
  const router = useRouter();
  const colors = useColors();
  const [agents, setAgents] = useState<AgentStatus[]>([]);
  const [loading, setLoading] = useState(true);

  const getAgentStatusQuery = trpc.launchpad.getAgentStatus.useQuery();
  const setAgentEnabledMutation = trpc.launchpad.setAgentEnabled.useMutation();

  useEffect(() => {
    if (getAgentStatusQuery.data) {
      setAgents(getAgentStatusQuery.data as AgentStatus[]);
      setLoading(false);
    }
  }, [getAgentStatusQuery.data]);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleToggleAgent = async (agentId: string, currentState: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await setAgentEnabledMutation.mutateAsync({
        agentId,
        enabled: !currentState,
      });
      // Refresh agent status
      getAgentStatusQuery.refetch();
    } catch (error) {
      console.error("Error toggling agent:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const getHealthColor = (isHealthy: boolean): string => {
    return isHealthy ? colors.success : colors.error;
  };

  const getProviderColor = (provider: string): string => {
    const colors_map: Record<string, string> = {
      gemini: "#4285F4",
      groq: "#00D084",
      mistral: "#FF7000",
      claude: "#000000",
      perplexity: "#0084FF",
      manus: colors.primary,
    };
    return colors_map[provider.toLowerCase()] || colors.muted;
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
            <Text className="text-3xl font-bold text-foreground">LLM Agents</Text>
            <Text className="text-base text-muted">
              Monitor and manage your AI provider integrations
            </Text>
          </View>

          {/* Loading State */}
          {loading ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator size="large" color={colors.primary} />
              <Text className="text-muted mt-4">Loading agent status...</Text>
            </View>
          ) : (
            <>
              {/* Agent List */}
              <View className="gap-3">
                {agents.map((agent) => (
                  <View
                    key={agent.id}
                    style={{
                      backgroundColor: colors.surface,
                      borderColor: agent.isHealthy ? colors.success : colors.error,
                      borderWidth: 1.5,
                    }}
                    className="rounded-lg p-4"
                  >
                    <View className="flex-row items-center justify-between mb-3">
                      <View className="flex-1">
                        <View className="flex-row items-center gap-2 mb-1">
                          <View
                            style={{
                              width: 12,
                              height: 12,
                              borderRadius: 6,
                              backgroundColor: getProviderColor(agent.provider),
                            }}
                          />
                          <Text className="text-lg font-bold text-foreground flex-1">
                            {agent.name}
                          </Text>
                        </View>
                        <Text className="text-xs text-muted capitalize">
                          {agent.provider}
                        </Text>
                      </View>
                      <Switch
                        value={agent.isEnabled}
                        onValueChange={() => handleToggleAgent(agent.id, agent.isEnabled)}
                        trackColor={{ false: colors.border, true: colors.primary }}
                        thumbColor="white"
                      />
                    </View>

                    {/* Status Indicators */}
                    <View className="gap-2">
                      <View className="flex-row items-center justify-between text-xs">
                        <View className="flex-row items-center gap-2">
                          <View
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: 4,
                              backgroundColor: getHealthColor(agent.isHealthy),
                            }}
                          />
                          <Text style={{ color: colors.muted }} className="text-xs">
                            {agent.isHealthy ? "Healthy" : "Unhealthy"}
                          </Text>
                        </View>
                        <Text style={{ color: colors.muted }} className="text-xs">
                          Requests: {agent.requestCount}
                        </Text>
                      </View>

                      {agent.failureCount > 0 && (
                        <View className="flex-row items-center gap-2">
                          <Text style={{ color: colors.error }} className="text-xs font-semibold">
                            Failures: {agent.failureCount}
                          </Text>
                          {agent.lastError && (
                            <Text style={{ color: colors.error }} className="text-xs flex-1">
                              {agent.lastError.substring(0, 30)}...
                            </Text>
                          )}
                        </View>
                      )}
                    </View>
                  </View>
                ))}
              </View>

              {/* Info Section */}
              <View className="bg-surface rounded-lg p-4 border border-border gap-3 mt-4">
                <Text className="text-sm font-bold text-foreground">How It Works</Text>
                <Text className="text-xs text-muted leading-relaxed">
                  Launchpad automatically routes requests to the next available agent if one fails. Agents are prioritized by health status and cost efficiency.
                </Text>
                <Text className="text-xs text-muted leading-relaxed">
                  If Gemini hits a rate limit, the request automatically falls back to Groq or Mistral without any user intervention.
                </Text>
              </View>

              {/* Configuration Reminder */}
              <Pressable
                onPress={() => router.push("/settings")}
                style={({ pressed }) => ({
                  backgroundColor: colors.primary,
                  opacity: pressed ? 0.9 : 1,
                })}
                className="rounded-xl py-4 px-6 items-center mt-4"
              >
                <Text className="text-white font-semibold text-base">Configure API Keys</Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
