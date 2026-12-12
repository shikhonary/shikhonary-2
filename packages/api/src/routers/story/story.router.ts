import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createStorySchema,
  deleteStorySchema,
  getStorySchema,
  listStoriesSchema,
  updateStorySchema,
  bulkDeleteStoriesSchema,
  importStoriesSchema,
  storiesStatsSchema,
} from "./story.schema"
import {
  createStory,
  deleteStory,
  getStoryById,
  listStories,
  updateStory,
  bulkDeleteStories,
  importStories,
  getStoriesStats,
  bulkToggleStoryActive,
} from "./story.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const storyRouter = createTRPCRouter({
  list: qRbac.read
    .input(listStoriesSchema)
    .query(({ ctx, input }) => listStories(ctx.db, input)),

  stats: qRbac.read
    .input(storiesStatsSchema.optional())
    .query(({ ctx, input }) => getStoriesStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getStorySchema)
    .query(({ ctx, input }) => getStoryById(ctx.db, input)),

  create: qRbac.create
    .input(createStorySchema)
    .mutation(({ ctx, input }) => createStory(ctx.db, input)),

  update: qRbac.update
    .input(updateStorySchema)
    .mutation(({ ctx, input }) => updateStory(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteStorySchema)
    .mutation(({ ctx, input }) => deleteStory(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteStoriesSchema)
    .mutation(({ ctx, input }) => bulkDeleteStories(ctx.db, input)),

  import: qRbac.manage
    .input(importStoriesSchema)
    .mutation(({ ctx, input }) => importStories(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleStoryActive(ctx.db, input)),
})
