import { NextResponse } from 'next/server';
import { listAdminAuditLogs } from '@/lib/admin/audit';
import { requireAdminApi } from '@/lib/admin/auth';

export async function GET(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get('search') || '').trim().toLowerCase();
  const actionFilter = (searchParams.get('action') || 'all').trim();

  let logs = await listAdminAuditLogs(200);
  if (search) {
    logs = logs.filter(
      (l) =>
        l.summary.toLowerCase().includes(search) ||
        l.actor_name.toLowerCase().includes(search) ||
        l.actor_email.toLowerCase().includes(search) ||
        l.resource_id.toLowerCase().includes(search)
    );
  }
  if (actionFilter !== 'all') {
    logs = logs.filter((l) => l.action.startsWith(actionFilter));
  }

  return NextResponse.json({ logs });
}
