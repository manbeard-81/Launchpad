/**
 * Prompt templates for common use cases
 * These templates help users get started quickly and are optimized for free-tier usage
 */

export interface PromptTemplate {
  id: string;
  name: string;
  category: "writing" | "code" | "research" | "creative" | "technical";
  description: string;
  template: string;
  placeholder: string;
  icon?: string;
  tags: string[];
}

export const PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: "blog-post",
    name: "Blog Post",
    category: "writing",
    description: "Generate a well-structured blog post outline",
    template:
      "Write a concise blog post (300-400 words) about {topic}. Include: introduction, 2-3 key points, and conclusion. Use simple language.",
    placeholder: "e.g., 'AI in healthcare', 'Remote work tips'",
    tags: ["writing", "blog", "content"],
  },
  {
    id: "api-docs",
    name: "API Documentation",
    category: "technical",
    description: "Create clear API endpoint documentation",
    template:
      "Document this API endpoint in 150 words: {endpoint}. Include: purpose, parameters, response format, and one example. Be concise.",
    placeholder: "e.g., 'GET /users/:id', 'POST /api/auth/login'",
    tags: ["code", "documentation", "api"],
  },
  {
    id: "unit-test",
    name: "Unit Test",
    category: "code",
    description: "Generate unit tests for a function",
    template:
      "Write 3-4 concise unit tests for this function: {function}. Use Jest syntax. Keep tests focused and brief.",
    placeholder: "e.g., 'calculateDiscount(price, percentage)'",
    tags: ["code", "testing", "javascript"],
  },
  {
    id: "social-media",
    name: "Social Media Post",
    category: "writing",
    description: "Create engaging social media content",
    template:
      "Write a short, engaging social media post (1-2 sentences) about {topic}. Include a call-to-action. Keep it under 280 characters.",
    placeholder: "e.g., 'New product launch', 'Company milestone'",
    tags: ["writing", "social", "marketing"],
  },
  {
    id: "research-summary",
    name: "Research Summary",
    category: "research",
    description: "Summarize research findings",
    template:
      "Summarize the key findings about {topic} in 200 words. List 3-4 main points. Focus on practical implications.",
    placeholder: "e.g., 'Machine learning trends', 'Market analysis'",
    tags: ["research", "summary", "analysis"],
  },
  {
    id: "product-description",
    name: "Product Description",
    category: "writing",
    description: "Write a compelling product description",
    template:
      "Write a product description for {product} in 150 words. Highlight benefits, not features. Use simple, persuasive language.",
    placeholder: "e.g., 'Wireless headphones', 'Project management tool'",
    tags: ["writing", "marketing", "sales"],
  },
  {
    id: "code-review",
    name: "Code Review Feedback",
    category: "code",
    description: "Generate constructive code review comments",
    template:
      "Provide 2-3 brief, constructive code review comments for this code: {code}. Focus on clarity and best practices.",
    placeholder: "Paste code snippet here",
    tags: ["code", "review", "feedback"],
  },
  {
    id: "image-prompt",
    name: "Image Generation Prompt",
    category: "creative",
    description: "Create a detailed image generation prompt",
    template:
      "Create a detailed image generation prompt for: {description}. Include style, composition, lighting, and mood. Keep it under 100 words.",
    placeholder: "e.g., 'A futuristic city', 'A cozy coffee shop'",
    tags: ["image", "creative", "visual"],
  },
];

/**
 * Get a template by ID
 */
export function getTemplateById(id: string): PromptTemplate | undefined {
  return PROMPT_TEMPLATES.find((t) => t.id === id);
}

/**
 * Get templates by category
 */
export function getTemplatesByCategory(
  category: PromptTemplate["category"]
): PromptTemplate[] {
  return PROMPT_TEMPLATES.filter((t) => t.category === category);
}

/**
 * Search templates by keyword
 */
export function searchTemplates(query: string): PromptTemplate[] {
  const lowerQuery = query.toLowerCase();
  return PROMPT_TEMPLATES.filter(
    (t) =>
      t.name.toLowerCase().includes(lowerQuery) ||
      t.description.toLowerCase().includes(lowerQuery) ||
      t.tags.some((tag) => tag.toLowerCase().includes(lowerQuery))
  );
}

/**
 * Fill a template with user input
 */
export function fillTemplate(templateId: string, userInput: string): string {
  const template = getTemplateById(templateId);
  if (!template) {
    throw new Error(`Template not found: ${templateId}`);
  }
  return template.template.replace("{topic}", userInput).replace("{endpoint}", userInput).replace("{function}", userInput).replace("{product}", userInput).replace("{description}", userInput).replace("{code}", userInput);
}
