import { ScrollView, Text, View, TouchableOpacity, FlatList, TextInput, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useState } from "react";
import * as Haptics from "expo-haptics";

interface Template {
  id: string;
  name: string;
  category: string;
  description: string;
  placeholder: string;
  tags: string[];
}

// Mock templates data (would come from backend in production)
const TEMPLATES: Template[] = [
  {
    id: "blog-post",
    name: "Blog Post",
    category: "writing",
    description: "Generate a well-structured blog post outline",
    placeholder: "e.g., 'AI in healthcare'",
    tags: ["writing", "blog"],
  },
  {
    id: "api-docs",
    name: "API Documentation",
    category: "technical",
    description: "Create clear API endpoint documentation",
    placeholder: "e.g., 'GET /users/:id'",
    tags: ["code", "documentation"],
  },
  {
    id: "unit-test",
    name: "Unit Test",
    category: "code",
    description: "Generate unit tests for a function",
    placeholder: "e.g., 'calculateDiscount()'",
    tags: ["code", "testing"],
  },
  {
    id: "social-media",
    name: "Social Media Post",
    category: "writing",
    description: "Create engaging social media content",
    placeholder: "e.g., 'New product launch'",
    tags: ["writing", "social"],
  },
  {
    id: "research-summary",
    name: "Research Summary",
    category: "research",
    description: "Summarize research findings",
    placeholder: "e.g., 'Machine learning trends'",
    tags: ["research"],
  },
  {
    id: "product-description",
    name: "Product Description",
    category: "writing",
    description: "Write a compelling product description",
    placeholder: "e.g., 'Wireless headphones'",
    tags: ["writing", "marketing"],
  },
];

export default function TemplatesScreen() {
  const router = useRouter();
  const colors = useColors();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [filteredTemplates, setFilteredTemplates] = useState<Template[]>(TEMPLATES);

  const categories = ["writing", "code", "research", "technical"];

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    applyFilters(query, selectedCategory);
  };

  const handleCategoryChange = (category: string | null) => {
    setSelectedCategory(category);
    applyFilters(searchQuery, category);
  };

  const applyFilters = (search: string, category: string | null) => {
    let filtered = TEMPLATES;

    if (search.trim()) {
      filtered = filtered.filter(
        (t) =>
          t.name.toLowerCase().includes(search.toLowerCase()) ||
          t.description.toLowerCase().includes(search.toLowerCase()) ||
          t.tags.some((tag) => tag.toLowerCase().includes(search.toLowerCase()))
      );
    }

    if (category) {
      filtered = filtered.filter((t) => t.category === category);
    }

    setFilteredTemplates(filtered);
  };

  const handleSelectTemplate = (template: Template) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: "/prompt-input",
      params: {
        templateId: template.id,
        templateName: template.name,
        templatePlaceholder: template.placeholder,
      },
    });
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const getCategoryColor = (category: string): string => {
    switch (category) {
      case "writing":
        return colors.primary;
      case "code":
        return colors.success;
      case "research":
        return colors.warning;
      case "technical":
        return "#9B59B6";
      default:
        return colors.muted;
    }
  };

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
            <Text className="text-3xl font-bold text-foreground">Templates</Text>
            <Text className="text-base text-muted">
              Quick-start prompts optimized for free-tier usage
            </Text>
          </View>

          {/* Search */}
          <TextInput
            value={searchQuery}
            onChangeText={handleSearch}
            placeholder="Search templates..."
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

          {/* Category Filter */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="gap-2">
            <Pressable
              onPress={() => handleCategoryChange(null)}
              style={{
                backgroundColor: selectedCategory === null ? colors.primary : colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
              }}
              className="rounded-full px-4 py-2"
            >
              <Text
                style={{
                  color: selectedCategory === null ? "white" : colors.foreground,
                }}
                className="font-semibold text-sm"
              >
                All
              </Text>
            </Pressable>
            {categories.map((category) => (
              <Pressable
                key={category}
                onPress={() => handleCategoryChange(category)}
                style={{
                  backgroundColor:
                    selectedCategory === category ? colors.primary : colors.surface,
                  borderColor: colors.border,
                  borderWidth: 1,
                }}
                className="rounded-full px-4 py-2"
              >
                <Text
                  style={{
                    color: selectedCategory === category ? "white" : colors.foreground,
                  }}
                  className="font-semibold text-sm capitalize"
                >
                  {category}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Templates List */}
          {filteredTemplates.length > 0 ? (
            <FlatList
              data={filteredTemplates}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => handleSelectTemplate(item)}
                  style={({ pressed }) => ({
                    backgroundColor: colors.surface,
                    opacity: pressed ? 0.7 : 1,
                  })}
                  className="rounded-lg p-4 mb-3 border border-border"
                >
                  <View className="gap-2">
                    <View className="flex-row items-center justify-between">
                      <Text className="flex-1 text-lg font-semibold text-foreground">
                        {item.name}
                      </Text>
                      <View
                        style={{ backgroundColor: getCategoryColor(item.category) }}
                        className="rounded-full px-3 py-1"
                      >
                        <Text className="text-white text-xs font-semibold capitalize">
                          {item.category}
                        </Text>
                      </View>
                    </View>
                    <Text className="text-sm text-foreground leading-relaxed">
                      {item.description}
                    </Text>
                    <Text className="text-xs text-muted italic">{item.placeholder}</Text>
                    <View className="flex-row flex-wrap gap-2 mt-2">
                      {item.tags.map((tag) => (
                        <View
                          key={tag}
                          style={{ backgroundColor: colors.muted }}
                          className="rounded-full px-2 py-1"
                        >
                          <Text className="text-white text-xs">{tag}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </Pressable>
              )}
            />
          ) : (
            <View className="flex-1 items-center justify-center gap-2">
              <Text className="text-lg text-muted font-semibold">No templates found</Text>
              <Text className="text-sm text-muted">Try adjusting your search or filters</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
