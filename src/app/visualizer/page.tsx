import { AcademyPageFrame } from '@/components/shared/layout/AcademyPageFrame';
import { CodeVisualizerClient } from '@/app/visualizer/CodeVisualizerClient';
import type { VisualizerLanguage } from '@/lib/visualizer/types';

export const dynamic = 'force-dynamic';

export default async function VisualizerPage({
  searchParams,
}: {
  searchParams: Promise<{
    lang?: string;
    sample?: string;
    tab?: string;
    returnTo?: string;
  }>;
}) {
  const params = await searchParams;
  const initialLang: VisualizerLanguage = params.lang === 'c' ? 'c' : 'python';
  const initialTab = params.tab === 'dsa' ? 'dsa' : 'code';

  return (
    <AcademyPageFrame>
      <CodeVisualizerClient
        initialLang={initialLang}
        initialSampleId={params.sample}
        initialTab={initialTab}
        returnTo={params.returnTo}
      />
    </AcademyPageFrame>
  );
}
