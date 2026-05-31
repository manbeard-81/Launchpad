import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { enhanceAndClassifyPrompt } from "./_core/promptService";
import { executePromptWithTool } from "./_core/toolRouter";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  launchpad: router({
    // Enhance and classify a prompt
    enhancePrompt: publicProcedure
      .input(
        z.object({
          prompt: z.string().min(1, "Prompt cannot be empty").max(5000),
        })
      )
      .mutation(async ({ input }) => {
        return await enhanceAndClassifyPrompt(input.prompt);
      }),

    // Execute an enhanced prompt with the appropriate AI tool
    executePrompt: publicProcedure
      .input(
        z.object({
          enhancedPrompt: z.string().min(1),
          taskType: z.enum([
            "image_generation",
            "code_generation",
            "research",
            "writing",
            "general",
          ]),
        })
      )
      .mutation(async ({ input }) => {
        return await executePromptWithTool(input.enhancedPrompt, input.taskType);
      }),
  }),
});

export type AppRouter = typeof appRouter;
