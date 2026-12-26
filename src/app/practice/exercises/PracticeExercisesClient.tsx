'use client';

import React from 'react';
import { EXERCISE_SHEETS } from '@/data/practice-exercises-bank';
import { PracticeSheetView, type PracticeEntryMap } from '@/app/practice/PracticeSheetView';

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
      problemHrefPrefix="/practice/exercises"
      signInNextPath="/practice/exercises"
      initialEntries={initialEntries}
      isAuthenticated={isAuthenticated}
    />
  );
}
