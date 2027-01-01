/**
 * Root application router.
 *
 * Merges all sub-routers into a single `appRouter` that is consumed by:
 *  - The Next.js HTTP fetch handler (`app/api/trpc/[trpc]/route.ts`)
 *  - The RSC server-side caller (`trpc/server.ts` in each app)
 *
 * Add new sub-routers here as the API grows.
 */
import { createTRPCRouter, createCallerFactory } from "./trpc"
import { healthRouter } from "./routers/health"
import { userRouter } from "./routers/user/user.router"
import { roleRouter } from "./routers/role/role.router"
import { moduleRouter } from "./routers/module/module.router"
import { tenantRouter } from "./routers/tenant/tenant.router"
import { subscriptionRouter } from "./routers/subscription/subscription.router"
import { subscriptionPlanRouter } from "./routers/subscription-plan/subscription-plan.router"
import { creditRouter } from "./routers/credit/credit.router"
import { fiscalYearRouter } from "./routers/fiscal-year/fiscal-year.router"
import { questionPaperRouter } from "./routers/question-paper/question-paper.router"
import { questionBankRouter } from "./routers/question-bank/question-bank.router"
import { dashboardRouter } from "./routers/dashboard/dashboard.router"
import { invitationRouter } from "./routers/invitation/invitation.router"
import { tenantDashboardRouter } from "./routers/tenant-dashboard/tenant-dashboard.router"
import { locationRouter } from "./routers/location/location.router"
import { academicClassRouter } from "./routers/academic-class/academic-class.router"
import { academicSubjectRouter } from "./routers/academic-subject/academic-subject.router"
import { academicChapterRouter } from "./routers/academic-chapter/academic-chapter.router"
import { academicYearRouter } from "./routers/academic-year/academic-year.router"
import { questionTypeRouter } from "./routers/question-type/question-type.router"
import { mcqRouter } from "./routers/mcq/mcq.router"
import { cqRouter } from "./routers/cq/cq.router"
import { pbqRouter } from "./routers/pbq/pbq.router"
import { csRouter } from "./routers/cs/cs.router"
import { shortAnswerRouter } from "./routers/short-answer/short-answer.router"
import { subjectStructureRouter } from "./routers/subject-structure/subject-structure.router"
import { paragraphRouter } from "./routers/paragraph/paragraph.router"
import { letterRouter } from "./routers/letter/letter.router"
import { emailRouter } from "./routers/email/email.router"
import { dialogueRouter } from "./routers/dialogue/dialogue.router"
import { applicationRouter } from "./routers/application/application.router"
import { summaryRouter } from "./routers/summary/summary.router"
import { essenceRouter } from "./routers/essence/essence.router"
import { thoughtExpansionRouter } from "./routers/thought-expansion/thought-expansion.router"
import { newsReportRouter } from "./routers/news-report/news-report.router"
import { essayRouter } from "./routers/essay/essay.router"
import { partsOfSpeechRouter } from "./routers/parts-of-speech/parts-of-speech.router"
import { rightFormOfVerbRouter } from "./routers/right-form-of-verb/right-form-of-verb.router"
import { suffixPrefixRouter } from "./routers/suffix-prefix/suffix-prefix.router"
import { appropriatePrepositionRouter } from "./routers/appropriate-preposition/appropriate-preposition.router"
import { connectorRouter } from "./routers/connector/connector.router"
import { punctuationRouter } from "./routers/punctuation/punctuation.router"
import { changingSentenceRouter } from "./routers/changing-sentence/changing-sentence.router"
import { tagQuestionRouter } from "./routers/tag-question/tag-question.router"
import { fillInTheBlanksWithCluesRouter } from "./routers/fill-in-the-blanks-with-clues/fill-in-the-blanks-with-clues.router"
import { fillInTheBlanksWithoutCluesRouter } from "./routers/fill-in-the-blanks-without-clues/fill-in-the-blanks-without-clues.router"
import { substitutionTableRouter } from "./routers/substitution-table/substitution-table.router"
import { notificationRouter } from "./routers/notification/notification.router"
import { shortCompositionRouter } from "./routers/short-composition/short-composition.router"
import { poemQuestionRouter } from "./routers/poem-question/poem-question.router"
import { storyQuestionRouter } from "./routers/story-question/story-question.router"
import { storyRouter } from "./routers/story/story.router"
import { poemRouter } from "./routers/poem/poem.router"
import { descriptiveQuestionRouter } from "./routers/descriptive-question/descriptive-question.router"
import { shortQuestionRouter } from "./routers/short-question/short-question.router"
import { makeSentencesRouter } from "./routers/make-sentences/make-sentences.router"
import { juktobornoRouter } from "./routers/juktoborno/juktoborno.router"
import { oppositeWordRouter } from "./routers/opposite-word/opposite-word.router"
import { wordMeaningRouter } from "./routers/word-meaning/word-meaning.router"
import { rearrangeRouter } from "./routers/rearrange/rearrange.router"
import { mathQuestionRouter } from "./routers/math-question/math-question.router"
import { grammarQuestionRouter } from "./routers/grammar-question/grammar-question.router"
import { ekKothayProkashRouter } from "./routers/ek-kothay-prokash/ek-kothay-prokash.router"
import { makeQuestionRouter } from "./routers/make-question/make-question.router"
import { podNirnoyRouter } from "./routers/pod-nirnoy/pod-nirnoy.router"
import { verbTenseRouter } from "./routers/verb-tense/verb-tense.router"
import { sadhuToCholitoRouter } from "./routers/sadhu-to-cholito/sadhu-to-cholito.router"
import { poemEssenceRouter } from "./routers/poem-essence/poem-essence.router"
import { proseEssenceRouter } from "./routers/prose-essence/prose-essence.router"
import { genderChangeRouter } from "./routers/gender-change/gender-change.router"
import { synonymRouter } from "./routers/synonym/synonym.router"
import { formFillupRouter } from "./routers/form-fillup/form-fillup.router"
import { shuddhoAshuddhoRouter } from "./routers/shuddho-ashuddho/shuddho-ashuddho.router"
import { danBamMilkoronRouter } from "./routers/dan-bam-milkoron/dan-bam-milkoron.router"
import { unseenComprehensionRouter } from "./routers/unseen-comprehension/unseen-comprehension.router"
import { seenComprehensionRouter } from "./routers/seen-comprehension/seen-comprehension.router"
import { numberInWordsRouter } from "./routers/number-in-words/number-in-words.router"
import { contentTrackerRouter } from "./routers/content-tracker/content-tracker.router"
import { questionReportRouter } from "./routers/question-report/question-report.router"
import { referralRouter } from "./routers/referral/referral.router"
import { tenantApplicationRouter } from "./routers/tenant-application/tenant-application.router"
import { teamRouter } from "./routers/team/team.router"
import { onlineExamRouter } from "./routers/online-exam/online-exam.router"
import { examRunnerRouter } from "./routers/exam-runner/exam-runner.router"
import { omrRouter } from "./routers/omr/omr.router"
import { attendanceRouter } from "./routers/attendance/attendance.router"
import { supportRouter } from "./routers/support/support.router"

export const appRouter = createTRPCRouter({
  attendance: attendanceRouter,
  omr: omrRouter,
  onlineExam: onlineExamRouter,
  examRunner: examRunnerRouter,
  team: teamRouter,
  referral: referralRouter,
  tenantApplication: tenantApplicationRouter,
  questionReport: questionReportRouter,
  contentTracker: contentTrackerRouter,
  health: healthRouter,
  user: userRouter,
  role: roleRouter,
  module: moduleRouter,
  tenant: tenantRouter,
  subscription: subscriptionRouter,
  subscriptionPlan: subscriptionPlanRouter,
  credit: creditRouter,
  fiscalYear: fiscalYearRouter,
  questionPaper: questionPaperRouter,
  questionBank: questionBankRouter,
  dashboard: dashboardRouter,
  invitation: invitationRouter,
  tenantDashboard: tenantDashboardRouter,
  location: locationRouter,
  academicClass: academicClassRouter,
  academicSubject: academicSubjectRouter,
  academicChapter: academicChapterRouter,
  academicYear: academicYearRouter,
  questionType: questionTypeRouter,
  mcq: mcqRouter,
  cq: cqRouter,
  pbq: pbqRouter,
  cs: csRouter,
  shortAnswer: shortAnswerRouter,
  descriptiveQuestion: descriptiveQuestionRouter,
  shortQuestion: shortQuestionRouter,
  makeSentences: makeSentencesRouter,
  juktoborno: juktobornoRouter,
  oppositeWord: oppositeWordRouter,
  wordMeaning: wordMeaningRouter,
  mathQuestion: mathQuestionRouter,
  grammarQuestion: grammarQuestionRouter,
  ekKothayProkash: ekKothayProkashRouter,
  makeQuestion: makeQuestionRouter,
  questionMaking: makeQuestionRouter,
  podNirnoy: podNirnoyRouter,
  verbTense: verbTenseRouter,
  sadhuToCholito: sadhuToCholitoRouter,
  genderChange: genderChangeRouter,
  synonym: synonymRouter,
  subjectStructure: subjectStructureRouter,
  paragraph: paragraphRouter,
  letter: letterRouter,
  email: emailRouter,
  dialogue: dialogueRouter,
  application: applicationRouter,
  summary: summaryRouter,
  essence: essenceRouter,
  thoughtExpansion: thoughtExpansionRouter,
  newsReport: newsReportRouter,
  essay: essayRouter,
  partsOfSpeech: partsOfSpeechRouter,
  rightFormOfVerb: rightFormOfVerbRouter,
  suffixPrefix: suffixPrefixRouter,
  appropriatePreposition: appropriatePrepositionRouter,
  connector: connectorRouter,
  punctuation: punctuationRouter,
  changingSentence: changingSentenceRouter,
  tagQuestion: tagQuestionRouter,
  fillInTheBlanksWithClues: fillInTheBlanksWithCluesRouter,
  fillInTheBlanksWithoutClues: fillInTheBlanksWithoutCluesRouter,
  substitutionTable: substitutionTableRouter,
  shortComposition: shortCompositionRouter,
  poemQuestion: poemQuestionRouter,
  storyQuestion: storyQuestionRouter,
  story: storyRouter,
  poem: poemRouter,
  poemEssence: poemEssenceRouter,
  proseEssence: proseEssenceRouter,
  formFillup: formFillupRouter,
  formFilling: formFillupRouter,
  shuddhoAshuddho: shuddhoAshuddhoRouter,
  danBamMilkoron: danBamMilkoronRouter,
  unseenComprehension: unseenComprehensionRouter,
  seenComprehension: seenComprehensionRouter,
  numberInWords: numberInWordsRouter,
  numbersInWord: numberInWordsRouter,
  rearrange: rearrangeRouter,
  notification: notificationRouter,
  support: supportRouter,
})

/**
 * Tenant-only application router.
 *
 * Exposes ONLY the procedures required by `apps/tenant`. Admin CRUD routers
 * for the global question bank (mcq, cq, pbq, etc.) are intentionally omitted
 * so they cannot even be addressed through the tenant app's `/api/trpc` route.
 */
export const tenantAppRouter = createTRPCRouter({
  health: healthRouter,
  attendance: attendanceRouter,
  omr: omrRouter,
  onlineExam: onlineExamRouter,
  examRunner: examRunnerRouter,
  team: teamRouter,
  referral: referralRouter,
  tenantApplication: tenantApplicationRouter,
  questionReport: questionReportRouter,
  questionPaper: questionPaperRouter,
  questionBank: questionBankRouter,
  invitation: invitationRouter,
  tenantDashboard: tenantDashboardRouter,
  location: locationRouter,
  academicClass: academicClassRouter,
  academicSubject: academicSubjectRouter,
  academicChapter: academicChapterRouter,
  questionType: questionTypeRouter,
  subscription: subscriptionRouter,
  credit: creditRouter,
  notification: notificationRouter,
  support: supportRouter,
  tenant: tenantRouter,
  user: userRouter,
})

export type TenantAppRouter = typeof tenantAppRouter

export const createTenantCaller = createCallerFactory(tenantAppRouter)

/** Type used by the client to infer procedure types end-to-end. */
export type AppRouter = typeof appRouter

/** Factory used in `trpc/server.ts` to build the RSC caller. */
export const createCaller = createCallerFactory(appRouter)
