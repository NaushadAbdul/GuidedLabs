import { AcademyPageFrame } from '@/components/layout/AcademyPageFrame';
import { AiLabClient } from '@/components/ai-lab/AiLabClient';
import { isAiConfigured } from '@/lib/firebase/config';

export const dynamic = 'force-dynamic';

export default function AiLabPage() {
  return (
    <AcademyPageFrame>
      <AiLabClient aiConfigured={isAiConfigured()} />
    </AcademyPageFrame>
  );
}
