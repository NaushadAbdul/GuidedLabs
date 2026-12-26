import Link from 'next/link';
import { Award, CheckCircle2, Download, ExternalLink, Flame, Lock, Trophy, Users, Zap } from 'lucide-react';
import { BadgeImage } from '@/app/achievements/BadgeImage';
import { AcademyPageFrame } from '@/components/shared/layout/AcademyPageFrame';
import { ACHIEVEMENTS_CATALOG } from '@/data/achievements';
import { loadStudentDashboardData } from '@/lib/dashboard/loader';
import { getAdminDb } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

interface LeaderboardRow {
  rank_position: number;
  display_alias: string;
  branch: string;
  year_of_study: number;
  total_xp: number;
  current_streak: number;
}

export default async function AchievementsPage() {
  const data = await loadStudentDashboardData();
  const db = getAdminDb();

  let xpHistory: {
    id: string;
    amount: number;
    source_type: string;
    source_ref: string;
    created_at: string;
  }[] = [];
  let leaderboard: LeaderboardRow[] = [];
  const earnedSet = new Set<string>();

  if (db && data?.profile) {
    const [txSnap, lbSnap, badgesSnap] = await Promise.all([
      db
        .collection('xp_transactions')
        .where('user_id', '==', data.profile.id)
        .orderBy('created_at', 'desc')
        .limit(12)
        .get(),
      db.collection('leaderboard_public').orderBy('total_xp', 'desc').limit(15).get(),
      db.collection('student_achievements').doc(data.profile.id).collection('badges').get(),
    ]);

    xpHistory = txSnap.docs.map((d) => ({
      id: d.id,
      amount: d.data().amount,
      source_type: d.data().source_type,
      source_ref: d.data().source_ref,
      created_at: d.data().created_at,
    }));

    leaderboard = lbSnap.docs.map((d, idx) => ({
      rank_position: idx + 1,
      display_alias: d.data().display_alias,
      branch: d.data().branch,
      year_of_study: d.data().year_of_study,
      total_xp: d.data().total_xp,
      current_streak: d.data().current_streak,
    }));

    for (const b of badgesSnap.docs) earnedSet.add(b.id);
  }

  return (
    <AcademyPageFrame>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
                <Trophy className="h-4 w-4" /> Achievements & Certificates
              </span>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#2D6BA3] dark:text-text-primary sm:text-[32px] sm:leading-tight">
                Milestones, Badges &amp; Verified Credentials
              </h1>
              <p className="mt-1.5 font-sans text-base font-normal text-text-secondary sm:text-[17px]">
                All XP, streaks, and certificates are server-verified against completed tests and
                course criteria.
              </p>
            </div>
            {data && (
              <div className="flex items-center gap-3 rounded-lg border border-border-subtle bg-bg-primary px-4 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-[#2D6BA3] dark:text-[#4ADE80]">
                  <Zap className="h-4 w-4" /> {data.totalXp} XP
                </span>
                <span className="text-text-muted">|</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#9A6700] dark:text-amber-300">
                  <Flame className="h-4 w-4" /> {data.currentStreak}d Streak
                </span>
              </div>
            )}
          </div>
        </div>

        <section className="rounded-xl border border-border-subtle bg-bg-secondary p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-text-primary">
            <Award className="h-5 w-5 text-[#2D6BA3] dark:text-emerald-400" /> Earned Course Certificates
          </h2>
          {!data?.certificates.length ? (
            <p className="mt-2 text-sm text-text-muted">
              Complete 100% of lessons and automated exercises in any published course to unlock a
              downloadable PDF certificate.
            </p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {data.certificates.map((cert) => (
                <div
                  key={cert.certificate_code}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#2D6BA3]/30 bg-bg-primary p-4"
                >
                  <div>
                    <span className="font-mono text-xs font-medium text-[#2D6BA3] dark:text-emerald-400">
                      ID: {cert.certificate_code}
                    </span>
                    <h3 className="mt-1 font-display text-base font-bold text-text-primary">{cert.course_title}</h3>
                    <p className="mt-0.5 text-xs text-text-muted">
                      Issued {new Date(cert.issued_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`/api/certificates/${cert.certificate_code}/pdf`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D6BA3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#215382]"
                    >
                      <Download className="h-3.5 w-3.5" /> Download PDF
                    </a>
                    <Link
                      href={`/certificates/verify/${cert.certificate_code}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Verify Link
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border-subtle bg-bg-secondary p-6">
          <h2 className="font-display text-lg font-semibold text-text-primary">Academy Badges</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ACHIEVEMENTS_CATALOG.map((badge) => {
              const unlocked = earnedSet.has(badge.slug);
              return (
                <div
                  key={badge.slug}
                  className={`rounded-xl border p-4 transition ${
                    unlocked
                      ? 'border-[#C5CA84]/45 bg-[#FEF7E6] dark:border-amber-500/40 dark:bg-amber-500/10'
                      : 'border-border-subtle bg-bg-primary opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-bg-elevated px-2 py-0.5 text-[10px] font-semibold uppercase text-text-muted">
                      {badge.category}
                    </span>
                    {unlocked ? (
                      <CheckCircle2 className="h-4 w-4 text-[#2D6BA3] dark:text-emerald-400" />
                    ) : (
                      <Lock className="h-4 w-4 text-text-muted" />
                    )}
                  </div>
                  <div className="mt-3 flex justify-center">
                    <BadgeImage slug={badge.slug} title={badge.title} unlocked={unlocked} size="md" />
                  </div>
                  <h3 className="mt-3 text-center font-display text-sm font-bold text-text-primary">{badge.title}</h3>
                  <p className="mt-1 text-center text-xs text-text-secondary">{badge.description}</p>
                  <p className="mt-3 text-center font-mono text-[11px] font-semibold text-[#2D6BA3] dark:text-[#4ADE80]">
                    +{badge.xp_bonus} Bonus XP
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-border-subtle bg-bg-secondary p-6">
            <h2 className="font-display text-lg font-semibold text-text-primary">Recent XP History</h2>
            {xpHistory.length === 0 ? (
              <p className="mt-3 text-sm text-text-muted">No XP transactions recorded yet.</p>
            ) : (
              <div className="mt-4 space-y-2">
                {xpHistory.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium capitalize text-text-primary">
                        {tx.source_type.replace('_', ' ')} — {tx.source_ref}
                      </p>
                      <p className="text-[11px] text-text-muted">
                        {new Date(tx.created_at).toLocaleString()}
                      </p>
                    </div>
                    <span className="font-mono font-semibold text-[#2D6BA3] dark:text-emerald-400">+{tx.amount} XP</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border-subtle bg-bg-secondary p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-text-primary">
                <Users className="h-4 w-4 text-[#2D6BA3] dark:text-[#4ADE80]" /> Opt-In Cohort Leaderboard
              </h2>
              <Link href="/profile" className="text-xs font-medium text-[#2D6BA3] hover:underline dark:text-[#4ADE80]">
                Privacy Settings
              </Link>
            </div>
            <p className="mt-1 text-xs text-text-muted">
              Only students who opt in from My Profile appear here using first name + initial (roll
              numbers & emails are never shared).
            </p>
            {leaderboard.length === 0 ? (
              <p className="mt-4 text-sm text-text-muted">
                No students have opted into the leaderboard yet.
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {leaderboard.map((row) => (
                  <div
                    key={`${row.rank_position}-${row.display_alias}`}
                    className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-[#2D6BA3] dark:text-[#4ADE80]">
                        #{row.rank_position}
                      </span>
                      <div>
                        <p className="font-semibold text-text-primary">{row.display_alias}</p>
                        <p className="text-[11px] text-text-muted">
                          {row.branch} • Year {row.year_of_study}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono font-semibold text-[#9A6700] dark:text-amber-300">
                      {row.total_xp} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AcademyPageFrame>
  );
}
