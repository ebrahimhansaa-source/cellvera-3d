import { getRepository } from '../db';
import { withSla } from './service';
import type { TaskWithMessage } from '../types';

export interface DigestData {
  generatedAt: string;
  openPolicyChanges: TaskWithMessage[];
  openClaims: TaskWithMessage[];
  overdue: ReturnType<typeof withSla>[];
  counts: { policyChanges: number; claims: number; overdue: number; needsClassification: number };
}

/** Gather the numbers behind the 8am digest and the dashboard counters (§6). */
export async function buildDigest(): Promise<DigestData> {
  const repo = getRepository();
  const open = await repo.listTasks({ openOnly: true });

  const openPolicyChanges = open.filter((t) => t.category === 'policy_change');
  const openClaims = open.filter((t) => t.category === 'new_claim');
  const overdue = open.map(withSla).filter((t) => t.overdue);
  const needsClassification = open.filter((t) => t.needs_human_classification).length;

  return {
    generatedAt: new Date().toISOString(),
    openPolicyChanges,
    openClaims,
    overdue,
    counts: {
      policyChanges: openPolicyChanges.length,
      claims: openClaims.length,
      overdue: overdue.length,
      needsClassification,
    },
  };
}

export function renderDigestEmail(d: DigestData): string {
  const lines: string[] = [];
  lines.push('Good morning — here is the brokerage triage digest.');
  lines.push('');
  lines.push(`Open policy changes: ${d.counts.policyChanges}`);
  lines.push(`Open claims:         ${d.counts.claims}`);
  lines.push(`Overdue (past SLA):  ${d.counts.overdue}`);
  lines.push(`Needs classification: ${d.counts.needsClassification}`);
  lines.push('');

  const section = (title: string, tasks: TaskWithMessage[]) => {
    lines.push(`── ${title} ──`);
    if (tasks.length === 0) {
      lines.push('  (none)');
    } else {
      for (const t of tasks) {
        const who = t.client_name ?? t.message.raw_from;
        lines.push(`  • [${t.urgency}] ${who}: ${t.requested_action}` + (t.assigned_to ? ` (→ ${t.assigned_to})` : ' (unassigned)'));
      }
    }
    lines.push('');
  };

  section('Open policy changes', d.openPolicyChanges);
  section('Open claims', d.openClaims);
  section('Overdue', d.overdue);

  lines.push('Open the dashboard to action these.');
  return lines.join('\n');
}
