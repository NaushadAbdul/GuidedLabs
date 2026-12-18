import Link from 'next/link';
import { CheckCircle2, Clock, FolderGit2, Sparkles } from 'lucide-react';
import { AcademyPageFrame } from '@/components/layout/AcademyPageFrame';
import { PROJECTS_CATALOG } from '@/data/projects';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export default async function ProjectsPage() {
  const statusMap = new Map<string, string>();
  const user = await getAuthenticatedUser();
  const db = getAdminDb();

  if (user && db) {
    const snap = await db
      .collection('student_projects')
      .doc(user.uid)
      .collection('projects')
      .get();
    for (const d of snap.docs) {
      statusMap.set(d.id, d.data().status as string);
    }
  }

  return (
    <AcademyPageFrame>
      <div className="space-y-6">
        <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
            <FolderGit2 className="h-4 w-4" /> Project Studio
          </div>
          <h1 className="mt-1 font-sans text-2xl font-bold text-text-primary sm:text-[32px] sm:leading-tight">
            Build Real-World Engineering & AI Projects
          </h1>
          <p className="mt-2 max-w-3xl font-sans text-base font-normal text-text-secondary sm:text-[17px]">
            Move beyond syntax drills. Complete milestones, test your solution in the live
            workspace, and record technical reflections to build your Amrita Sai portfolio.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PROJECTS_CATALOG.map((proj) => {
            const status = statusMap.get(proj.slug) ?? 'not_started';
            return (
              <Link
                key={proj.slug}
                href={`/projects/${proj.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-border-subtle bg-bg-secondary p-5 transition hover:border-border-strong"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-300">
                      {proj.category}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        status === 'completed'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : status === 'in_progress'
                            ? 'bg-indigo-500/15 text-indigo-300'
                            : 'bg-bg-subtle text-text-muted'
                      }`}
                    >
                      {status.replace('_', ' ')}
                    </span>
                  </div>

                  <h2 className="mt-3 font-sans text-[20px] font-semibold leading-snug text-text-primary group-hover:text-cyan-400">
                    {proj.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-text-secondary">{proj.summary}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {proj.skills_required.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-md border border-border-subtle bg-bg-primary px-2 py-0.5 text-[11px] text-text-muted"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-text-muted">
                  <span className="inline-flex items-center gap-1 capitalize">
                    <Clock className="h-3.5 w-3.5" /> {proj.estimated_hours}h • {proj.difficulty}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-indigo-400">
                    {status === 'completed' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    +{proj.xp_reward} XP
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </AcademyPageFrame>
  );
}
