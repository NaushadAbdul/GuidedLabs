import { AcademyPageFrame } from '@/components/shared/layout/AcademyPageFrame';
import { AssessmentRunner } from '@/app/assessment/AssessmentRunner';
import { selectDiagnosticQuestions } from '@/lib/assessment/engine';
import { loadStudentDashboardData } from '@/lib/dashboard/loader';

export const dynamic = 'force-dynamic';

export default async function AssessmentPage() {
  const data = await loadStudentDashboardData();
  const questions = selectDiagnosticQuestions(Date.now());

  return (
    <AcademyPageFrame>
      <AssessmentRunner
        questions={questions}
        initialExperience={data?.profile?.experience_level ?? 'beginner'}
        initialCareerGoal={data?.profile?.career_goal ?? 'software-development'}
      />
    </AcademyPageFrame>
  );
}
