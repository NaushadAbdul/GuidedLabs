import { OverviewClient } from '@/components/admin/OverviewClient';
import { getAdminPlatformMetrics } from '@/lib/admin/analytics';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const metrics = await getAdminPlatformMetrics();
  if (!metrics) {
    return (
      <div className="template-card p-6 text-sm text-text-muted">
        Unable to load database metrics. Check Firebase Admin configuration.
      </div>
    );
  }

  return <OverviewClient initialData={metrics} />;
}
