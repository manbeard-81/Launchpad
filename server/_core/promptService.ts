import { invokeLLM } from "./llm";

/**
 * Task types that Launchpad can route to
 */
export type TaskType = 
  | "image_generation"
  | "code_generation"
  | "research"
  | "writing"
  | "general";

/**
 * Result of prompt enhancement and classification
 */
export interface PromptEnhancementResult {
  originalPrompt: string;
  enhancedPrompt: string;
  taskType: TaskType;
  confidence: number; // 0-100
  reasoning: string;
}

/**
 * Enhance a weak prompt and classify its task type
 * 
 * This function uses the LLM to:
 * 1. Analyze the user's original prompt
 * 2. Generate an improved version with better specificity and detail
 * 3. Classify the task type
 * 4. Provide reasoning for the classification
 */
export async function enhanceAndClassifyPrompt(
  userPrompt: string
): Promise<PromptEnhancementResult> {
  if (!userPrompt || userPrompt.trim().length === 0) {
    throw new Error("Prompt cannot be empty");
  }

  const systemPrompt = `You are an expert AI prompt engineer. Your task is to:
1. Analyze the user's prompt and identify what they're trying to accomplish
2. Enhance the prompt to be more specific, detailed, and effective
3. Classify the task into one of these categories: image_generation, code_generation, research, writing, or general
4. Provide a confidence score (0-100) for the classification
5. Explain your reasoning for the classification

Return your response as JSON with this exact structure:
{
  "enhancedPrompt": "The improved version of the prompt",
  "taskType": "one of: image_generation, code_generation, research, writing, general",
  "confidence": 85,
  "reasoning": "Brief explanation of why this task type was chosen"
}

Guidelines for enhancement:
- Add specific details and context
- Include style, format, or technical requirements if applicable
- Make the prompt more actionable and clear
- Preserve the user's original intent while improving clarity
- For image generation: add visual style, composition, and quality descriptors
- For code: specify language, framework, and requirements
- For research: define scope, sources, and format
- For writing: specify tone, length, and audience
- For general: ensure clarity and actionability`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "prompt_enhancement",
          strict: true,
          schema: {
            type: "object",
            properties: {
              enhancedPrompt: {
                type: "string",
                description: "The improved version of the prompt",
              },
              taskType: {
                type: "string",
                enum: ["image_generation", "code_generation", "research", "writing", "general"],
                description: "The classified task type",
              },
              confidence: {
                type: "integer",
                minimum: 0,
                maximum: 100,
                description: "Confidence score for the classification",
              },
              reasoning: {
                type: "string",
                description: "Explanation for the classification",
              },
            },
            required: ["enhancedPrompt", "taskType", "confidence", "reasoning"],
            additionalProperties: false,
          },
        },
      },
    });

    const content = response.choices[0].message.content;
    if (!content || typeof content !== "string") {
      throw new Error("No response from LLM or invalid response format");
    }

    const parsed = JSON.parse(content);

    return {
      originalPrompt: userPrompt,
      enhancedPrompt: parsed.enhancedPrompt,
      taskType: parsed.taskType as TaskType,
      confidence: parsed.confidence,
      reasoning: parsed.reasoning,
    };
  } catch (error) {
    console.error("[PromptService] Error enhancing prompt:", error);
    throw error;
  }
}

/**
 * Get a human-readable name for a task type
 */
export function getTaskTypeLabel(taskType: TaskType): string {
  const labels: Record<TaskType, string> = {
    image_generation: "Image Generation",
    code_generation: "Code Generation",
    research: "Research",
    writing: "Writing",
    general: "General AI",
  };
  return labels[taskType];
}
