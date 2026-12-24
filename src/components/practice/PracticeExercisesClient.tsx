'use client';

import React from 'react';
import { EXERCISE_SHEETS } from '@/data/practice-exercises-bank';
import { PracticeSheetView, type PracticeEntryMap } from './PracticeSheetView';

export function PracticeExercisesClient({
  initialEntries,
  isAuthenticated,
}: {
  initialEntries: PracticeEntryMap;
  isAuthenticated: boolean;
}) {
  return (
    <PracticeSheetView
      sheets={EXERCISE_SHEETS}
      title="Practice Exercises"
      subtitle="60 core programming exercises from python_400_exercises_.pdf with identical logic across Python, C, and Java."
      problemHrefPrefix="/practice/exercises"
      signInNextPath="/practice/exercises"
      initialEntries={initialEntries}
      isAuthenticated={isAuthenticated}
    />
  );
}
