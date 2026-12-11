"use client";

import React from "react";
import { PoemStoryQuestionBlock, type PoemStoryBlockProps } from "./poem-question-block";

export const StoryQuestionBlock = (props: Omit<PoemStoryBlockProps, "variant">) => (
  <PoemStoryQuestionBlock {...props} variant="STORY_QUESTION" />
);
