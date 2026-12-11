"use client";

import React from "react";
import { PoemStoryPickerCard } from "./poem-question-picker-card";

interface StoryQuestionPickerCardProps {
  question: any;
  index?: number;
  isSelected: boolean;
  onToggle: (id: string) => void;
}

export const StoryQuestionPickerCard: React.FC<StoryQuestionPickerCardProps> = (props) => (
  <PoemStoryPickerCard {...props} defaultLabelEn="Story Question" defaultLabelBn="গল্প প্রশ্ন" />
);
