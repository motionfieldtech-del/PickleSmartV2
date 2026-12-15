import { COOKIE_NAME } from "../shared/const.js";
import { DEFAULT_BANNER_SETTINGS } from "../shared/banner";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import * as db from "./db";
import { z } from "zod";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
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

  banner: router({
    get: publicProcedure.query(async () => {
      const settings = await db.getBannerSettings();
      return settings
        ? {
            id: settings.id,
            imageUrl: settings.imageUrl,
            title: settings.title,
            recommendationPath: settings.recommendationPath,
            isVisible: settings.isVisible === 1,
          }
        : DEFAULT_BANNER_SETTINGS;
    }),
    update: adminProcedure
      .input(
        z.object({
          imageUrl: z.string().url(),
          title: z.string().trim().min(1).max(160),
          recommendationPath: z.string().trim().min(1).max(255).startsWith("/"),
          isVisible: z.boolean(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const settings = await db.upsertBannerSettings({
          id: 1,
          imageUrl: input.imageUrl,
          title: input.title,
          recommendationPath: input.recommendationPath,
          isVisible: input.isVisible ? 1 : 0,
          updatedBy: ctx.user.id,
        });

        if (!settings) {
          throw new Error("Banner settings could not be saved");
        }

        return {
          id: settings.id,
          imageUrl: settings.imageUrl,
          title: settings.title,
          recommendationPath: settings.recommendationPath,
          isVisible: settings.isVisible === 1,
        };
      }),
  }),

  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),
});

export type AppRouter = typeof appRouter;
