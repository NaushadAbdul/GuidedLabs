'use client';

import React from 'react';
import { PRACTICE_SHEETS } from '@/data/practice-bank';
import { PracticeSheetView, type PracticeEntryMap } from './PracticeSheetView';

export type { PracticeEntryMap };

export function PracticeClient({
  initialEntries,
  isAuthenticated,
}: {
  initialEntries: PracticeEntryMap;
  isAuthenticated: boolean;
}) {
  return (
    <PracticeSheetView
      sheets={PRACTICE_SHEETS}
      title="DSA Practice"
      subtitle="20 structured LeetCode-style problems per topic — from basic syntax to advanced logic & error handling."
      problemHrefPrefix="/practice"
      signInNextPath="/practice/dsa"
      initialEntries={initialEntries}
      isAuthenticated={isAuthenticated}
    />
  );
}
