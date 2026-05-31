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

  const getGatewayStatusQuery = trpc.launchpad.getGatewayStatus.useQuery();
  const setProviderEnabledMutation = trpc.launchpad.setProviderEnabled.useMutation();

  useEffect(() => {
    if (getGatewayStatusQuery.data) {
      // Transform gateway status to agent status format
      const providers = getGatewayStatusQuery.data.providers || [];
      const agentList = providers.map((provider: string, index: number) => ({
        id: provider,
        name: provider.charAt(0).toUpperCase() + provider.slice(1),
        provider,
        isEnabled: true,
        isHealthy: true,
        requestCount: 0,
        failureCount: 0,
        priority: index + 1,
      }));
      setAgents(agentList);
      setLoading(false);
    }
  }, [getGatewayStatusQuery.data]);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleToggleAgent = async (provider: string, currentState: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await setProviderEnabledMutation.mutateAsync({
        provider,
        enabled: !currentState,
      });
      // Refresh gateway status
      getGatewayStatusQuery.refetch();
    } catch (error) {
      console.error("Error toggling provider:", error);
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
            <Text className="text-3xl font-bold text-foreground">LLM Gateway</Text>
            <Text className="text-base text-muted">
              Configured AI providers (no API keys needed)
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
                        onValueChange={() => handleToggleAgent(agent.provider, agent.isEnabled)}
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
                <Text className="text-sm font-bold text-foreground">Gateway Architecture</Text>
                <Text className="text-xs text-muted leading-relaxed">
                  All API keys are managed server-side. The app does not require any configuration—requests automatically route through the gateway with intelligent fallback.
                </Text>
                <Text className="text-xs text-muted leading-relaxed">
                  If Gemini hits a rate limit, the request automatically falls back to Groq or Mistral without any user intervention.
                </Text>
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
