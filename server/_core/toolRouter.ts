import { TaskType } from "./promptService";
import { invokeLLM } from "./llm";
import { generateImage } from "./imageGeneration";

/**
 * Result from executing a prompt with an AI tool
 */
export interface ToolExecutionResult {
  taskType: TaskType;
  prompt: string;
  resultType: "text" | "image" | "code" | "research";
  content: string; // For text/code/research
  imageUrl?: string; // For image generation
  metadata?: {
    executionTime?: number;
    tokensUsed?: number;
    model?: string;
  };
}

/**
 * Execute an enhanced prompt with the appropriate AI tool based on task type
 */
export async function executePromptWithTool(
  enhancedPrompt: string,
  taskType: TaskType
): Promise<ToolExecutionResult> {
  const startTime = Date.now();

  try {
    switch (taskType) {
      case "image_generation":
        return await executeImageGeneration(enhancedPrompt, startTime);

      case "code_generation":
        return await executeCodeGeneration(enhancedPrompt, startTime);

      case "research":
        return await executeResearch(enhancedPrompt, startTime);

      case "writing":
        return await executeWriting(enhancedPrompt, startTime);

      case "general":
      default:
        return await executeGeneral(enhancedPrompt, startTime);
    }
  } catch (error) {
    console.error(`[ToolRouter] Error executing ${taskType}:`, error);
    throw error;
  }
}

/**
 * Image generation: Use the image generation API
 */
async function executeImageGeneration(
  prompt: string,
  startTime: number
): Promise<ToolExecutionResult> {
  const imageResult = await generateImage({
    prompt,
  });

  return {
    taskType: "image_generation",
    prompt,
    resultType: "image",
    content: "", // Images don't have text content
    imageUrl: imageResult.url,
    metadata: {
      executionTime: Date.now() - startTime,
    },
  };
}

/**
 * Code generation: Use LLM with code-specific system prompt
 */
async function executeCodeGeneration(
  prompt: string,
  startTime: number
): Promise<ToolExecutionResult> {
  const systemPrompt = `You are an expert code generation AI. Generate clean, well-commented, production-ready code that solves the user's request. 
Include:
- Clear variable and function names
- Comments explaining complex logic
- Error handling where appropriate
- Best practices for the language

Format code in markdown code blocks with the language specified.`;

  const response = await invokeLLM({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: prompt },
    ],
  });

  const content = response.choices[0].message.content;
  if (!content || typeof content !== "string") {
    throw new Error("No code generated from LLM");
  }

  return {
    taskType: "code_generation",
    prompt,
    resultType: "code",
    content,
    metadata: {
      executionTime: Date.now() - startTime,
      tokensUsed: response.usage?.total_tokens,
      model: "launchpad-llm",
    },
  };
}

/**
 * Research: Use LLM with research-specific system prompt
 */
async function executeResearch(
  prompt: string,
  startTime: number
): Promise<ToolExecutionResult> {
  const systemPrompt = `You are a research assistant. Provide comprehensive, well-structured research on the given topic.
Include:
- Key findings and insights
- Relevant data points and statistics
- Different perspectives or viewpoints
- Credible sources and references where applicable
- Clear conclusions

Format your response with clear sections and bullet points for readability.`;

  const response = await invokeLLM({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: prompt },
    ],
  });

  const content = response.choices[0].message.content;
  if (!content || typeof content !== "string") {
    throw new Error("No research generated from LLM");
  }

  return {
    taskType: "research",
    prompt,
    resultType: "research",
    content,
    metadata: {
      executionTime: Date.now() - startTime,
      tokensUsed: response.usage?.total_tokens,
      model: "launchpad-llm",
    },
  };
}

/**
 * Writing: Use LLM with writing-specific system prompt
 */
async function executeWriting(
  prompt: string,
  startTime: number
): Promise<ToolExecutionResult> {
  const systemPrompt = `You are a professional writing assistant. Create high-quality, engaging written content that meets the user's requirements.
Focus on:
- Clear, compelling language
- Appropriate tone and style
- Proper structure and flow
- Engaging opening and conclusion
- Professional formatting

Deliver polished, ready-to-use content.`;

  const response = await invokeLLM({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: prompt },
    ],
  });

  const content = response.choices[0].message.content;
  if (!content || typeof content !== "string") {
    throw new Error("No content generated from LLM");
  }

  return {
    taskType: "writing",
    prompt,
    resultType: "text",
    content,
    metadata: {
      executionTime: Date.now() - startTime,
      tokensUsed: response.usage?.total_tokens,
      model: "launchpad-llm",
    },
  };
}

/**
 * General: Use LLM with a neutral system prompt
 */
async function executeGeneral(
  prompt: string,
  startTime: number
): Promise<ToolExecutionResult> {
  const systemPrompt = `You are a helpful AI assistant. Provide clear, accurate, and helpful responses to the user's request.`;

  const response = await invokeLLM({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: prompt },
    ],
  });

  const content = response.choices[0].message.content;
  if (!content || typeof content !== "string") {
    throw new Error("No response generated from LLM");
  }

  return {
    taskType: "general",
    prompt,
    resultType: "text",
    content,
    metadata: {
      executionTime: Date.now() - startTime,
      tokensUsed: response.usage?.total_tokens,
      model: "launchpad-llm",
    },
  };
}
