import { getAdminDb } from '@/lib/firebase/admin';
import type { AdminAuditLog } from '@/types/database';
import type { VerifiedAdminContext } from './auth';

export async function recordAdminAuditLog(params: {
  actor: Pick<VerifiedAdminContext, 'uid' | 'email' | 'displayName'>;
  action: string;
  resourceType: string;
  resourceId: string;
  summary: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const db = getAdminDb();
  if (!db) return;

  try {
    const now = new Date().toISOString();
    await db.collection('admin_audit_logs').add({
      actor_uid: params.actor.uid,
      actor_email: params.actor.email,
      actor_name: params.actor.displayName,
      action: params.action,
      resource_type: params.resourceType,
      resource_id: params.resourceId,
      summary: params.summary,
      metadata: params.metadata ?? {},
      created_at: now,
    });
  } catch (err) {
    console.error('Failed to record admin audit log:', err);
  }
}

export async function listAdminAuditLogs(limit = 100): Promise<AdminAuditLog[]> {
  const db = getAdminDb();
  if (!db) return [];

  const snap = await db
    .collection('admin_audit_logs')
    .orderBy('created_at', 'desc')
    .limit(limit)
    .get();

  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<AdminAuditLog, 'id'>),
  }));
}
