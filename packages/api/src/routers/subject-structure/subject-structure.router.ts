import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { createTRPCRouter, rbacProcedure } from "../../trpc"
import { saveSubjectStructureSchema } from "./subject-structure.schema"
import { saveSubjectStructure } from "./subject-structure.service"

export const subjectStructureRouter = createTRPCRouter({
  save: rbacProcedure(MODULE_KEYS.ACADEMIC_SUBJECT, ACTIONS.MANAGE)
    .input(saveSubjectStructureSchema)
    .mutation(({ ctx, input }) => saveSubjectStructure(ctx.db, input)),
})