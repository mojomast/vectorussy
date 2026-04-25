import {
  ChannelRate,
  ChainNode,
  LeakageRecommendation,
  MobilizationDataset,
  R0Result,
  SuperSpreader
} from './model';

function inWindow(dateText: string, start?: string, end?: string): boolean {
  const date = new Date(dateText).getTime();
  if (Number.isNaN(date)) {
    return false;
  }
  if (start && date < new Date(start).getTime()) {
    return false;
  }
  if (end && date > new Date(end).getTime()) {
    return false;
  }
  return true;
}

function safeRate(numerator: number, denominator: number): number {
  return denominator <= 0 ? 0 : numerator / denominator;
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function calculateR0(dataset: MobilizationDataset, windowStart?: string, windowEnd?: string): R0Result {
  const edges = dataset.recruitments.filter(edge => inWindow(edge.recruitedAt, windowStart, windowEnd));
  const recruiters = new Set(edges.map(edge => edge.recruiterId));
  const eligibleRecruiters = dataset.participants.filter(participant => {
    const participantDate = participant.committedAt ?? participant.joinedAt;
    return participantDate ? inWindow(participantDate, windowStart, windowEnd) : recruiters.has(participant.id);
  });
  const denominator = Math.max(eligibleRecruiters.length, recruiters.size);
  const r0 = denominator === 0 ? 0 : edges.length / denominator;
  return {
    r0: round(r0),
    recruiterCount: denominator,
    edgeCount: edges.length,
    windowStart,
    windowEnd,
    interpretation: r0 > 1.05 ? 'growing' : r0 < 0.95 ? 'declining' : 'stable'
  };
}

export function calculateChannelRates(dataset: MobilizationDataset): ChannelRate[] {
  return dataset.channels.map(channel => ({
    channel: channel.channel,
    exposures: channel.exposures,
    signups: channel.signups,
    showups: channel.showups,
    signupRate: round(safeRate(channel.signups, channel.exposures)),
    showupRate: round(safeRate(channel.showups, channel.exposures)),
    leakageRate: round(1 - safeRate(channel.showups, Math.max(channel.signups, 0)))
  })).sort((a, b) => b.showupRate - a.showupRate);
}

function median(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function downstreamCount(id: string, adjacency: Map<string, string[]>, visited = new Set<string>()): number {
  const children = adjacency.get(id) ?? [];
  let count = 0;
  for (const child of children) {
    if (!visited.has(child)) {
      visited.add(child);
      count += 1 + downstreamCount(child, adjacency, visited);
    }
  }
  return count;
}

export function detectSuperSpreaders(dataset: MobilizationDataset): SuperSpreader[] {
  const adjacency = buildAdjacency(dataset);
  const directCounts = dataset.participants.map(participant => (adjacency.get(participant.id) ?? []).length);
  const med = median(directCounts);
  const threshold = Math.max(2, med * 2);
  return dataset.participants.map(participant => {
    const directRecruits = (adjacency.get(participant.id) ?? []).length;
    return {
      participantId: participant.id,
      name: participant.name,
      directRecruits,
      downstreamReach: downstreamCount(participant.id, adjacency),
      isSuperSpreader: directRecruits >= threshold && directRecruits > 0
    };
  }).sort((a, b) => b.downstreamReach - a.downstreamReach || b.directRecruits - a.directRecruits);
}

export function buildAdjacency(dataset: MobilizationDataset): Map<string, string[]> {
  const adjacency = new Map<string, string[]>();
  for (const participant of dataset.participants) {
    adjacency.set(participant.id, []);
  }
  for (const edge of dataset.recruitments) {
    adjacency.set(edge.recruiterId, [...(adjacency.get(edge.recruiterId) ?? []), edge.recruitId]);
  }
  return adjacency;
}

export function traceTransmissionChains(dataset: MobilizationDataset): ChainNode[] {
  const participantById = new Map(dataset.participants.map(participant => [participant.id, participant]));
  const recruited = new Set(dataset.recruitments.map(edge => edge.recruitId));
  const roots = dataset.participants.filter(participant => !recruited.has(participant.id));
  const adjacency = buildAdjacency(dataset);

  const buildNode = (id: string, path = new Set<string>()): ChainNode => {
    const participant = participantById.get(id);
    const nextPath = new Set(path).add(id);
    return {
      participantId: id,
      name: participant?.name ?? id,
      children: (adjacency.get(id) ?? [])
        .filter(child => !nextPath.has(child))
        .map(child => buildNode(child, nextPath))
    };
  };

  return roots.map(root => buildNode(root.id));
}

export function longestChainLength(chains: ChainNode[]): number {
  const depth = (node: ChainNode): number => 1 + Math.max(0, ...node.children.map(depth));
  return Math.max(0, ...chains.map(depth));
}

export function calculateNoShowLeakage(dataset: MobilizationDataset): LeakageRecommendation[] {
  return dataset.initiatives.map(initiative => {
    const noShows = Math.max(0, initiative.committed - initiative.showups);
    const leakageRate = round(safeRate(noShows, initiative.committed));
    const severity: LeakageRecommendation['severity'] = leakageRate >= 0.4 ? 'high' : leakageRate >= 0.2 ? 'medium' : 'low';
    const recommendation = severity === 'high'
      ? 'High leakage: add personal confirmation calls, reduce ask size, and recruit backup volunteers.'
      : severity === 'medium'
        ? 'Moderate leakage: send reminders, clarify logistics, and ask super-spreaders to reconfirm recruits.'
        : 'Low leakage: maintain current follow-up cadence and document what worked.';
    return {
      initiativeId: initiative.id,
      initiativeName: initiative.name,
      committed: initiative.committed,
      showups: initiative.showups,
      noShows,
      leakageRate,
      severity,
      recommendation
    };
  }).sort((a, b) => b.leakageRate - a.leakageRate);
}

export function generateTextReport(dataset: MobilizationDataset): string {
  const r0 = calculateR0(dataset);
  const channels = calculateChannelRates(dataset);
  const spreaders = detectSuperSpreaders(dataset).filter(spreader => spreader.isSuperSpreader);
  const chains = traceTransmissionChains(dataset);
  const leakage = calculateNoShowLeakage(dataset);
  return [
    '# Vector Mobilization Report',
    '',
    `R0: ${r0.r0} (${r0.interpretation}) from ${r0.edgeCount} recruitments across ${r0.recruiterCount} eligible participants.`,
    `Longest transmission chain: ${longestChainLength(chains)} participant(s).`,
    '',
    '## Top Channels',
    ...channels.map(channel => `- ${channel.channel}: ${(channel.signupRate * 100).toFixed(1)}% signup, ${(channel.showupRate * 100).toFixed(1)}% show-up, ${(channel.leakageRate * 100).toFixed(1)}% signup leakage`),
    '',
    '## Super-spreaders',
    ...(spreaders.length === 0 ? ['- None detected yet.'] : spreaders.map(spreader => `- ${spreader.name}: ${spreader.directRecruits} direct recruits, ${spreader.downstreamReach} downstream`)),
    '',
    '## No-show Leakage',
    ...leakage.map(item => `- ${item.initiativeName}: ${(item.leakageRate * 100).toFixed(1)}% (${item.severity}). ${item.recommendation}`)
  ].join('\n');
}
