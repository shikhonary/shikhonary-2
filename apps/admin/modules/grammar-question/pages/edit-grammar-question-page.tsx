"use client"

import { Suspense } from "react"

import { EditGrammarQuestionView } from "../components/edit-grammar-question-view"

interface EditGrammarQuestionPageProps {
  grammarQuestionId: string
}

export function EditGrammarQuestionPage({ grammarQuestionId }: EditGrammarQuestionPageProps) {
  return (
    <Suspense>
      <EditGrammarQuestionView grammarQuestionId={grammarQuestionId} />
    </Suspense>
  )}
