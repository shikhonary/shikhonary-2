/**
 * Public barrel for @workspace/api.
 */
export {
  createTRPCContext,
  requireTenantRoles,
  tenantOwnerProcedure,
  tenantAdminProcedure,
  tenantTeacherProcedure,
  adminPanelProcedure,
  rbacProcedure,
  rbacAnyProcedure,
} from "./trpc"
export { getUserRbacContext, invalidateRbacCache } from "./utils/rbac"
export type { RbacRoleSummary, UserRbacContext } from "./utils/rbac"
export type { UserNotificationsResult } from "./routers/notification/notification.service"
export { TenantRole } from "@workspace/db/main"
export type {
  TRPCContext,
  AuthedTRPCContext,
  SuperAdminTRPCContext,
  AdminRbacTRPCContext,
  TenantMemberTRPCContext,
} from "./trpc"
export {
  appRouter,
  createCaller,
  tenantAppRouter,
  createTenantCaller,
} from "./root"
export type { AppRouter, TenantAppRouter } from "./root"

export type {
  ListUsersInput,
  GetUserInput,
  UpdateUserInput,
  UpdateUserRolesInput,
  DeleteUserInput,
  CreateUserInput,
  UsersForSelectionInput,
} from "./routers/user/user.schema"

export type {
  RoleForSelectionInput,
  ListRolesInput,
  GetRoleInput,
  CreateRoleInput,
  UpdateRoleInput,
  DeleteRoleInput,
  UpdateRolePermissionsInput,
} from "./routers/role/role.schema"

export type {
  ListModulesInput,
  GetModuleInput,
  CreateModuleInput,
  UpdateModuleInput,
  ToggleModuleActiveInput,
  DeleteModuleInput,
} from "./routers/module/module.schema"

export type {
  ListTenantsInput,
  TenantStatsInput,
  GetTenantInput,
  GetTenantBySlugInput,
  CreateTenantInput,
  UpdateTenantInput,
  DeleteTenantInput,
  ToggleTenantStatusInput,
  BulkTenantActionInput,
} from "./routers/tenant/tenant.schema"

export type {
  ListSubscriptionsInput,
  GetSubscriptionInput,
  GetSubscriptionByTenantInput,
  CreateSubscriptionInput,
  UpdateSubscriptionInput,
  ChangeSubscriptionPlanInput,
  CancelSubscriptionInput,
  DeleteSubscriptionInput,
  RequestPlanChangeInput,
} from "./routers/subscription/subscription.schema"

export { requestPlanChangeSchema } from "./routers/subscription/subscription.schema"

export type {
  ListSubscriptionPlansInput,
  GetSubscriptionPlanInput,
  CreateSubscriptionPlanInput,
  UpdateSubscriptionPlanInput,
  DeleteSubscriptionPlanInput,
} from "./routers/subscription-plan/subscription-plan.schema"

export type {
  ListFiscalYearsInput,
  GetFiscalYearInput,
  CreateFiscalYearInput,
  UpdateFiscalYearInput,
  DeleteFiscalYearInput,
} from "./routers/fiscal-year/fiscal-year.schema"

export type {
  ListQuestionPapersInput,
  GetQuestionPaperInput,
  CreateQuestionPaperInput,
  CreateQuestionPaperFullInput,
  UpdateQuestionPaperInput,
  DeleteQuestionPaperInput,
  DuplicateQuestionPaperInput,
  GenerateAnswerPaperInput,
  AddQuestionPaperQuestionInput,
  RemoveQuestionPaperQuestionInput,
  ReorderQuestionPaperQuestionsInput,
  UpsertQuestionPaperSectionInput,
  DeleteQuestionPaperSectionInput,
  UpsertQuestionPaperSubjectInput,
  DeleteQuestionPaperSubjectInput,
  UpsertQuestionPaperDistributionInput,
  DeleteQuestionPaperDistributionInput,
  GetDistributionStatusesInput,
  GetAvailableQuestionsInput,
  BulkAssignQuestionsInput,
  BulkRemoveQuestionsInput,
  UpdateQuestionPaperSettingsInput,
  PatchQuestionPaperSettingsInput,
  GeneratePaperSetsInput,
  AutoFillDistributionInput,
  ReplaceQuestionInput,
  SaveAsTemplateInput,
  CreateFromTemplateInput,
  ListTemplatesInput,
  QuickCreateQuestionInput,
} from "./routers/question-paper/question-paper.schema"

export {
  patchQuestionPaperSettingsSchema,
  autoFillDistributionSchema,
  replaceQuestionSchema,
  saveAsTemplateSchema,
  createFromTemplateSchema,
  listTemplatesSchema,
  quickCreateQuestionSchema,
} from "./routers/question-paper/question-paper.schema"

// ── Academic Setup Exports ───────────────────────────────────
export type {
  ListAcademicSubjectsInput,
  GetAcademicSubjectInput,
  CreateAcademicSubjectInput,
  UpdateAcademicSubjectInput,
  DeleteAcademicSubjectInput,
} from "./routers/academic-subject/academic-subject.schema"

export type {
  ListAcademicChaptersInput,
  GetAcademicChapterInput,
  CreateAcademicChapterInput,
  UpdateAcademicChapterInput,
  DeleteAcademicChapterInput,
} from "./routers/academic-chapter/academic-chapter.schema"

export type {
  ListAcademicYearsInput,
  YearStatsInput,
  GetAcademicYearInput,
  CreateAcademicYearInput,
  UpdateAcademicYearInput,
  DeleteAcademicYearInput,
} from "./routers/academic-year/academic-year.schema"

export type {
  ListAcademicClassesInput,
  GetAcademicClassInput,
  CreateAcademicClassInput,
  UpdateAcademicClassInput,
  DeleteAcademicClassInput,
} from "./routers/academic-class/academic-class.schema"

export type {
  ListQuestionTypesInput,
  GetQuestionTypeInput,
  CreateQuestionTypeInput,
  UpdateQuestionTypeInput,
  DeleteQuestionTypeInput,
} from "./routers/question-type/question-type.schema"

export type {
  ListMcqsInput,
  McqStatsInput,
  CreateMcqInput,
  UpdateMcqInput,
  DeleteMcqInput,
  BulkDeleteMcqsInput,
  ToggleMcqActiveInput,
  BulkToggleMcqsActiveInput,
  ImportMcqsInput,
  ResolveMcqReportInput,
  AssignMcqReportInput,
} from "./routers/mcq/mcq.schema"

export type {
  ListCqsInput,
  CqStatsInput,
  CreateCqInput,
  UpdateCqInput,
  DeleteCqInput,
  BulkDeleteCqsInput,
  ToggleCqActiveInput,
  BulkToggleCqsActiveInput,
  ImportCqsInput,
  ResolveCqReportInput,
  AssignCqReportInput,
} from "./routers/cq/cq.schema"

export type {
  ListCsInput,
  CsStatsInput,
  CreateCsInput,
  UpdateCsInput,
  DeleteCsInput,
  BulkDeleteCsInput,
  ToggleCsActiveInput,
  BulkToggleCsActiveInput,
  ImportCsInput,
  ResolveCsReportInput,
  AssignCsReportInput,
} from "./routers/cs/cs.schema"

export type {
  ListShortAnswersInput,
  ShortAnswerStatsInput,
  CreateShortAnswerInput,
  UpdateShortAnswerInput,
  DeleteShortAnswerInput,
  BulkDeleteShortAnswersInput,
  ToggleShortAnswerActiveInput,
  BulkToggleShortAnswersActiveInput,
  ImportShortAnswersInput,
} from "./routers/short-answer/short-answer.schema"
export type {
  ListParagraphsInput,
  ParagraphStatsInput,
  ParagraphBoardYearsInput,
  CreateParagraphInput,
  UpdateParagraphInput,
  DeleteParagraphInput,
  BulkDeleteParagraphsInput,
  ToggleParagraphActiveInput,
  ResolveParagraphReportInput,
  AssignParagraphReportInput,
  ImportParagraphsInput,
} from "./routers/paragraph/paragraph.schema"

export type {
  ListLettersInput,
  LetterStatsInput,
  CreateLetterInput,
  UpdateLetterInput,
  DeleteLetterInput,
  BulkDeleteLettersInput,
  ImportLettersInput,
} from "./routers/letter/letter.schema"

export type {
  ListEmailsInput,
  EmailStatsInput,
  EmailBoardYearsInput,
  GetEmailInput,
  CreateEmailInput,
  UpdateEmailInput,
  DeleteEmailInput,
  BulkDeleteEmailsInput,
  ToggleEmailActiveInput,
  ImportEmailsInput,
} from "./routers/email/email.schema"

export type {
  ListApplicationsInput,
  ApplicationStatsInput,
  CreateApplicationInput,
  UpdateApplicationInput,
  DeleteApplicationInput,
  BulkDeleteApplicationsInput,
  ImportApplicationsInput,
} from "./routers/application/application.schema"

export type {
  ListSummariesInput,
  SummaryStatsInput,
  SummaryBoardYearsInput,
  ToggleSummaryActiveInput,
  ResolveSummaryReportInput,
  AssignSummaryReportInput,
  CreateSummaryInput,
  UpdateSummaryInput,
  DeleteSummaryInput,
  BulkDeleteSummariesInput,
  ImportSummariesInput,
} from "./routers/summary/summary.schema"

export type {
  ListEssencesInput,
  EssenceStatsInput,
  EssenceBoardYearsInput,
  ToggleEssenceActiveInput,
  ResolveEssenceReportInput,
  AssignEssenceReportInput,
  CreateEssenceInput,
  UpdateEssenceInput,
  DeleteEssenceInput,
  BulkDeleteEssencesInput,
  ImportEssencesInput,
} from "./routers/essence/essence.schema"

export type {
  ListThoughtExpansionsInput,
  ThoughtExpansionStatsInput,
  GetThoughtExpansionInput,
  CreateThoughtExpansionInput,
  UpdateThoughtExpansionInput,
  DeleteThoughtExpansionInput,
  BulkDeleteThoughtExpansionsInput,
  ImportThoughtExpansionsInput,
} from "./routers/thought-expansion/thought-expansion.schema"

export type {
  ListNewsReportsInput,
  NewsReportStatsInput,
  GetNewsReportInput,
  CreateNewsReportInput,
  UpdateNewsReportInput,
  DeleteNewsReportInput,
  BulkDeleteNewsReportsInput,
  ImportNewsReportsInput,
} from "./routers/news-report/news-report.schema"

export type {
  ListEssaysInput,
  EssayStatsInput,
  GetEssayInput,
  CreateEssayInput,
  UpdateEssayInput,
  DeleteEssayInput,
  BulkDeleteEssaysInput,
  ImportEssaysInput,
} from "./routers/essay/essay.schema"

export type {
  ListPbqsInput,
  PbqStatsInput,
  GetPbqInput,
  CreatePbqInput,
  UpdatePbqInput,
  DeletePbqInput,
  BulkDeletePbqsInput,
  TogglePbqActiveInput,
  ImportPbqsInput,
} from "./routers/pbq/pbq.schema"

export type {
  ListPartsOfSpeechInput,
  PartsOfSpeechStatsInput,
  GetPartsOfSpeechInput,
  CreatePartsOfSpeechInput,
  UpdatePartsOfSpeechInput,
  DeletePartsOfSpeechInput,
  BulkDeletePartsOfSpeechInput,
  ImportPartsOfSpeechInput,
} from "./routers/parts-of-speech/parts-of-speech.schema"

export type {
  ListRightFormOfVerbsInput,
  RightFormOfVerbsStatsInput,
  GetRightFormOfVerbInput,
  CreateRightFormOfVerbInput,
  UpdateRightFormOfVerbInput,
  DeleteRightFormOfVerbInput,
  BulkDeleteRightFormOfVerbsInput,
  ImportRightFormOfVerbsInput,
} from "./routers/right-form-of-verb/right-form-of-verb.schema"

export type {
  ListSuffixPrefixesInput,
  SuffixPrefixesStatsInput,
  GetSuffixPrefixInput,
  CreateSuffixPrefixInput,
  UpdateSuffixPrefixInput,
  DeleteSuffixPrefixInput,
  BulkDeleteSuffixPrefixesInput,
  ImportSuffixPrefixesInput,
} from "./routers/suffix-prefix/suffix-prefix.schema"

export type {
  ListAppropriatePrepositionsInput,
  AppropriatePrepositionsStatsInput,
  GetAppropriatePrepositionInput,
  CreateAppropriatePrepositionInput,
  UpdateAppropriatePrepositionInput,
  DeleteAppropriatePrepositionInput,
  BulkDeleteAppropriatePrepositionsInput,
  ImportAppropriatePrepositionsInput,
} from "./routers/appropriate-preposition/appropriate-preposition.schema"

export type {
  ListConnectorsInput,
  ConnectorsStatsInput,
  GetConnectorInput,
  CreateConnectorInput,
  UpdateConnectorInput,
  DeleteConnectorInput,
  BulkDeleteConnectorsInput,
  ImportConnectorsInput,
} from "./routers/connector/connector.schema"

export type {
  ListChangingSentencesInput,
  ChangingSentencesStatsInput,
  GetChangingSentenceInput,
  CreateChangingSentenceInput,
  UpdateChangingSentenceInput,
  DeleteChangingSentenceInput,
  BulkDeleteChangingSentencesInput,
  ImportChangingSentencesInput,
} from "./routers/changing-sentence/changing-sentence.schema"

export type {
  ListTagQuestionsInput,
  TagQuestionsStatsInput,
  GetTagQuestionInput,
  CreateTagQuestionInput,
  UpdateTagQuestionInput,
  DeleteTagQuestionInput,
  BulkDeleteTagQuestionsInput,
  ImportTagQuestionsInput,
} from "./routers/tag-question/tag-question.schema"

export type {
  ListFillInTheBlanksWithCluesInput,
  FillInTheBlanksWithCluesStatsInput,
  GetFillInTheBlanksWithCluesInput,
  CreateFillInTheBlanksWithCluesInput,
  UpdateFillInTheBlanksWithCluesInput,
  DeleteFillInTheBlanksWithCluesInput,
  BulkDeleteFillInTheBlanksWithCluesInput,
  ImportFillInTheBlanksWithCluesInput,
} from "./routers/fill-in-the-blanks-with-clues/fill-in-the-blanks-with-clues.schema"

export type {
  ListFillInTheBlanksWithoutCluesInput,
  FillInTheBlanksWithoutCluesStatsInput,
  GetFillInTheBlanksWithoutCluesInput,
  CreateFillInTheBlanksWithoutCluesInput,
  UpdateFillInTheBlanksWithoutCluesInput,
  DeleteFillInTheBlanksWithoutCluesInput,
  BulkDeleteFillInTheBlanksWithoutCluesInput,
  ImportFillInTheBlanksWithoutCluesInput,
} from "./routers/fill-in-the-blanks-without-clues/fill-in-the-blanks-without-clues.schema"

export type {
  ListSubstitutionTablesInput,
  SubstitutionTableStatsInput,
  GetSubstitutionTableInput,
  CreateSubstitutionTableInput,
  UpdateSubstitutionTableInput,
  DeleteSubstitutionTableInput,
  BulkDeleteSubstitutionTablesInput,
  ImportSubstitutionTablesInput,
} from "./routers/substitution-table/substitution-table.schema"

export type {
  ListPunctuationInput,
  PunctuationStatsInput,
  GetPunctuationInput,
  CreatePunctuationInput,
  UpdatePunctuationInput,
  DeletePunctuationInput,
  BulkDeletePunctuationInput,
  ImportPunctuationInput,
} from "./routers/punctuation/punctuation.schema"

export type {
  ListShortCompositionInput,
  ShortCompositionStatsInput,
  GetShortCompositionInput,
  CreateShortCompositionInput,
  UpdateShortCompositionInput,
  DeleteShortCompositionInput,
  BulkDeleteShortCompositionInput,
  ImportShortCompositionInput,
} from "./routers/short-composition/short-composition.schema"

export * from "./routers/poem-question/poem-question.schema"
export * from "./routers/story-question/story-question.schema"
export * from "./routers/story/story.schema"
export * from "./routers/dialogue/dialogue.schema"

export type {
  ListPoemsInput,
  PoemStatsInput,
  GetPoemInput,
  CreatePoemInput,
  UpdatePoemInput,
  DeletePoemInput,
  BulkDeletePoemsInput,
  ImportPoemsInput,
} from "./routers/poem/poem.schema"

export type {
  ListDescriptiveQuestionsInput,
  DescriptiveQuestionStatsInput,
  DescriptiveQuestionBoardYearsInput,
  GetDescriptiveQuestionInput,
  CreateDescriptiveQuestionInput,
  UpdateDescriptiveQuestionInput,
  DeleteDescriptiveQuestionInput,
  BulkDeleteDescriptiveQuestionsInput,
  ImportDescriptiveQuestionsInput,
} from "./routers/descriptive-question/descriptive-question.schema"

export type {
  ListShortQuestionsInput,
  ShortQuestionStatsInput,
  GetShortQuestionInput,
  CreateShortQuestionInput,
  UpdateShortQuestionInput,
  DeleteShortQuestionInput,
  BulkDeleteShortQuestionsInput,
  ImportShortQuestionsInput,
} from "./routers/short-question/short-question.schema"

export type {
  ListMakeSentencesInput,
  MakeSentencesStatsInput,
  GetMakeSentencesInput,
  CreateMakeSentencesInput,
  UpdateMakeSentencesInput,
  DeleteMakeSentencesInput,
  BulkDeleteMakeSentencesInput,
  ToggleMakeSentencesActiveInput,
  ImportMakeSentencesInput,
} from "./routers/make-sentences/make-sentences.schema"

export {
  listMakeQuestionSchema,
  makeQuestionStatsSchema,
  getMakeQuestionSchema,
  createMakeQuestionSchema,
  updateMakeQuestionSchema,
  deleteMakeQuestionSchema,
  bulkDeleteMakeQuestionSchema,
  toggleMakeQuestionActiveSchema,
  importMakeQuestionSchema,
} from "./routers/make-question/make-question.schema"

export type {
  ListJuktobornoInput,
  JuktobornoStatsInput,
  GetJuktobornoInput,
  CreateJuktobornoInput,
  UpdateJuktobornoInput,
  DeleteJuktobornoInput,
  BulkDeleteJuktobornoInput,
  ToggleJuktobornoActiveInput,
  ImportJuktobornoInput,
} from "./routers/juktoborno/juktoborno.schema"

export {
  listJuktobornoSchema,
  juktobornoStatsSchema,
  getJuktobornoSchema,
  createJuktobornoSchema,
  updateJuktobornoSchema,
  deleteJuktobornoSchema,
  bulkDeleteJuktobornoSchema,
  toggleJuktobornoActiveSchema,
  importJuktobornoSchema,
} from "./routers/juktoborno/juktoborno.schema"

export type {
  ListOppositeWordInput,
  OppositeWordStatsInput,
  GetOppositeWordInput,
  CreateOppositeWordInput,
  UpdateOppositeWordInput,
  DeleteOppositeWordInput,
  BulkDeleteOppositeWordInput,
  ToggleOppositeWordActiveInput,
  ImportOppositeWordInput,
} from "./routers/opposite-word/opposite-word.schema"

export {
  listOppositeWordSchema,
  oppositeWordStatsSchema,
  getOppositeWordSchema,
  createOppositeWordSchema,
  updateOppositeWordSchema,
  deleteOppositeWordSchema,
  bulkDeleteOppositeWordSchema,
  toggleOppositeWordActiveSchema,
  importOppositeWordSchema,
} from "./routers/opposite-word/opposite-word.schema"

export type {
  ListWordMeaningInput,
  WordMeaningStatsInput,
  WordMeaningBoardYearsInput,
  GetWordMeaningInput,
  CreateWordMeaningInput,
  UpdateWordMeaningInput,
  DeleteWordMeaningInput,
  BulkDeleteWordMeaningInput,
  ToggleWordMeaningActiveInput,
  ImportWordMeaningInput,
} from "./routers/word-meaning/word-meaning.schema"

export {
  listWordMeaningSchema,
  wordMeaningStatsSchema,
  wordMeaningBoardYearsSchema,
  getWordMeaningSchema,
  createWordMeaningSchema,
  updateWordMeaningSchema,
  deleteWordMeaningSchema,
  bulkDeleteWordMeaningSchema,
  toggleWordMeaningActiveSchema,
  importWordMeaningSchema,
} from "./routers/word-meaning/word-meaning.schema"

export type {
  ListRearrangeInput,
  RearrangeStatsInput,
  GetRearrangeInput,
  CreateRearrangeInput,
  UpdateRearrangeInput,
  DeleteRearrangeInput,
  BulkDeleteRearrangeInput,
  ImportRearrangeInput,
} from "./routers/rearrange/rearrange.schema"

export {
  listRearrangeSchema,
  rearrangeStatsSchema,
  getRearrangeSchema,
  createRearrangeSchema,
  updateRearrangeSchema,
  deleteRearrangeSchema,
  bulkDeleteRearrangeSchema,
  importRearrangeSchema,
} from "./routers/rearrange/rearrange.schema"

export type {
  ListNumberInWordsInput,
  NumberInWordsStatsInput,
  GetNumberInWordsInput,
  CreateNumberInWordsInput,
  UpdateNumberInWordsInput,
  ToggleNumberInWordsActiveInput,
  DeleteNumberInWordsInput,
  BulkDeleteNumberInWordsInput,
  ImportNumberInWordsInput,
} from "./routers/number-in-words/number-in-words.schema"

export type {
  ListMathQuestionInput,
  MathQuestionStatsInput,
  GetMathQuestionInput,
  CreateMathQuestionInput,
  UpdateMathQuestionInput,
  DeleteMathQuestionInput,
  BulkDeleteMathQuestionInput,
  ToggleMathQuestionActiveInput,
  ImportMathQuestionInput,
} from "./routers/math-question/math-question.schema"

export type {
  ListGrammarQuestionInput,
  GrammarQuestionStatsInput,
  GetGrammarQuestionInput,
  CreateGrammarQuestionInput,
  UpdateGrammarQuestionInput,
  DeleteGrammarQuestionInput,
  BulkDeleteGrammarQuestionInput,
  ToggleGrammarQuestionActiveInput,
  ImportGrammarQuestionInput,
} from "./routers/grammar-question/grammar-question.schema"

export {
  listMakeSentencesSchema,
  makeSentencesStatsSchema,
  getMakeSentencesSchema,
  createMakeSentencesSchema,
  updateMakeSentencesSchema,
  deleteMakeSentencesSchema,
  bulkDeleteMakeSentencesSchema,
  toggleMakeSentencesActiveSchema,
  importMakeSentencesSchema,
} from "./routers/make-sentences/make-sentences.schema"

export type {
  ListEkKothayProkashInput,
  EkKothayProkashStatsInput,
  GetEkKothayProkashInput,
  CreateEkKothayProkashInput,
  UpdateEkKothayProkashInput,
  DeleteEkKothayProkashInput,
  BulkDeleteEkKothayProkashInput,
  ImportEkKothayProkashInput,
} from "./routers/ek-kothay-prokash/ek-kothay-prokash.schema"

export type {
  ListPodNirnoyInput,
  PodNirnoyStatsInput,
  GetPodNirnoyInput,
  CreatePodNirnoyInput,
  UpdatePodNirnoyInput,
  DeletePodNirnoyInput,
  BulkDeletePodNirnoyInput,
  ImportPodNirnoyInput,
} from "./routers/pod-nirnoy/pod-nirnoy.schema"

export type {
  ListVerbTenseInput,
  VerbTenseStatsInput,
  GetVerbTenseInput,
  CreateVerbTenseInput,
  UpdateVerbTenseInput,
  DeleteVerbTenseInput,
  BulkDeleteVerbTenseInput,
  ImportVerbTenseInput,
} from "./routers/verb-tense/verb-tense.schema"

export type {
  ListSadhuToCholitoInput,
  SadhuToCholitoStatsInput,
  GetSadhuToCholitoInput,
  CreateSadhuToCholitoInput,
  UpdateSadhuToCholitoInput,
  DeleteSadhuToCholitoInput,
  BulkDeleteSadhuToCholitoInput,
  ImportSadhuToCholitoInput,
} from "./routers/sadhu-to-cholito/sadhu-to-cholito.schema"

export type {
  ListGenderChangeInput,
  GenderChangeStatsInput,
  GetGenderChangeInput,
  CreateGenderChangeInput,
  UpdateGenderChangeInput,
  DeleteGenderChangeInput,
  BulkDeleteGenderChangeInput,
  ImportGenderChangeInput,
} from "./routers/gender-change/gender-change.schema"

export type {
  ListSynonymInput,
  SynonymStatsInput,
  GetSynonymInput,
  CreateSynonymInput,
  UpdateSynonymInput,
  DeleteSynonymInput,
  BulkDeleteSynonymInput,
  ImportSynonymInput,
} from "./routers/synonym/synonym.schema"

export type {
  ListPoemEssenceInput,
  PoemEssenceStatsInput,
  GetPoemEssenceInput,
  CreatePoemEssenceInput,
  UpdatePoemEssenceInput,
  DeletePoemEssenceInput,
  BulkDeletePoemEssenceInput,
  ImportPoemEssenceInput,
} from "./routers/poem-essence/poem-essence.schema"

export type {
  ListProseEssenceInput,
  ProseEssenceStatsInput,
  GetProseEssenceInput,
  CreateProseEssenceInput,
  UpdateProseEssenceInput,
  DeleteProseEssenceInput,
  BulkDeleteProseEssenceInput,
} from "./routers/prose-essence/prose-essence.schema"

export type {
  ListMakeQuestionInput,
  MakeQuestionStatsInput,
  GetMakeQuestionInput,
  CreateMakeQuestionInput,
  UpdateMakeQuestionInput,
  DeleteMakeQuestionInput,
  BulkDeleteMakeQuestionInput,
  ToggleMakeQuestionActiveInput,
  ImportMakeQuestionInput,
} from "./routers/make-question/make-question.schema"

export type {
  ListFormFillupInput,
  FormFillupStatsInput,
  GetFormFillupInput,
  CreateFormFillupInput,
  UpdateFormFillupInput,
  DeleteFormFillupInput,
  BulkDeleteFormFillupInput,
  ImportFormFillupInput,
  ListFormFillingInput,
  FormFillingStatsInput,
  GetFormFillingInput,
  CreateFormFillingInput,
  UpdateFormFillingInput,
  DeleteFormFillingInput,
  BulkDeleteFormFillingInput,
  ImportFormFillingInput,
} from "./routers/form-fillup/form-fillup.schema"

export type {
  ListShuddhoAshuddhoInput,
  ShuddhoAshuddhoStatsInput,
  GetShuddhoAshuddhoInput,
  CreateShuddhoAshuddhoInput,
  UpdateShuddhoAshuddhoInput,
  DeleteShuddhoAshuddhoInput,
  BulkDeleteShuddhoAshuddhoInput,
  ImportShuddhoAshuddhoInput,
} from "./routers/shuddho-ashuddho/shuddho-ashuddho.schema"

export {
  listShuddhoAshuddhoSchema,
  shuddhoAshuddhoStatsSchema,
  getShuddhoAshuddhoSchema,
  createShuddhoAshuddhoSchema,
  updateShuddhoAshuddhoSchema,
  deleteShuddhoAshuddhoSchema,
  bulkDeleteShuddhoAshuddhoSchema,
  importShuddhoAshuddhoSchema,
} from "./routers/shuddho-ashuddho/shuddho-ashuddho.schema"

export type {
  ListDanBamMilkoronInput,
  DanBamMilkoronStatsInput,
  GetDanBamMilkoronInput,
  CreateDanBamMilkoronInput,
  UpdateDanBamMilkoronInput,
  DeleteDanBamMilkoronInput,
  BulkDeleteDanBamMilkoronInput,
  ImportDanBamMilkoronInput,
} from "./routers/dan-bam-milkoron/dan-bam-milkoron.schema"

export {
  listDanBamMilkoronSchema,
  danBamMilkoronStatsSchema,
  getDanBamMilkoronSchema,
  createDanBamMilkoronSchema,
  updateDanBamMilkoronSchema,
  deleteDanBamMilkoronSchema,
  bulkDeleteDanBamMilkoronSchema,
  importDanBamMilkoronSchema,
} from "./routers/dan-bam-milkoron/dan-bam-milkoron.schema"

export {
  listMathQuestionSchema,
  mathQuestionStatsSchema,
  getMathQuestionSchema,
  createMathQuestionSchema,
  updateMathQuestionSchema,
  deleteMathQuestionSchema,
  bulkDeleteMathQuestionSchema,
  toggleMathQuestionActiveSchema,
  importMathQuestionSchema,
} from "./routers/math-question/math-question.schema"

export {
  listGrammarQuestionSchema,
  grammarQuestionStatsSchema,
  getGrammarQuestionSchema,
  createGrammarQuestionSchema,
  updateGrammarQuestionSchema,
  deleteGrammarQuestionSchema,
  bulkDeleteGrammarQuestionSchema,
  toggleGrammarQuestionActiveSchema,
  importGrammarQuestionSchema,
} from "./routers/grammar-question/grammar-question.schema"

export {
  listFillInTheBlanksWithoutCluesSchema,
  fillInTheBlanksWithoutCluesStatsSchema,
  getFillInTheBlanksWithoutCluesSchema,
  createFillInTheBlanksWithoutCluesSchema,
  updateFillInTheBlanksWithoutCluesSchema,
  deleteFillInTheBlanksWithoutCluesSchema,
  bulkDeleteFillInTheBlanksWithoutCluesSchema,
  importFillInTheBlanksWithoutCluesSchema,
} from "./routers/fill-in-the-blanks-without-clues/fill-in-the-blanks-without-clues.schema"

export {
  listQuestionBankSchema,
  getQuestionDetailsSchema,
  getQuestionBankStatsSchema,
  getFilterOptionsSchema,
} from "./routers/question-bank/question-bank.schema"

export type {
  ListQuestionBankInput,
  GetQuestionDetailsInput,
  GetQuestionBankStatsInput,
  GetFilterOptionsInput,
  GetClassDetailsInput,
} from "./routers/question-bank/question-bank.schema"
export { getClassDetailsSchema } from "./routers/question-bank/question-bank.schema"

export * from "./routers/credit/credit.schema"
export {
  listQuestions,
  getQuestionStats,
  getQuestionDetails,
  getFilterOptions,
  getClassesWithStats,
  getClassDetails,
  getSubjectDetails,
} from "./routers/question-bank/question-bank.service"
export type { NormalizedQuestionItem } from "./routers/question-bank/question-bank.service"

export * from "./routers/unseen-comprehension/unseen-comprehension.schema"
export * from "./routers/seen-comprehension/seen-comprehension.schema"
export * from "./routers/rearrange/rearrange.schema"
export * from "./routers/content-tracker/content-tracker.schema"

// ── Notification System Exports ─────────────────────────────
export * from "./routers/notification/notification.schema"
export { NotificationDispatcher } from "./services/notification-dispatcher"
export type { DispatchNotificationInput } from "./services/notification-dispatcher"
export { notificationEmitter } from "./services/notification-events"
export type { NotificationLiveEvent } from "./services/notification-events"
export { getFirebaseAdmin, sendMulticastPush } from "./services/firebase-admin"

// ── Team & Member Management Exports ───────────────────────
export * from "./routers/team/team.schema"

















