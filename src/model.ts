export type EngagementStage = 'aware' | 'interested' | 'committed' | 'showed_up' | 'recruited';

export interface Participant {
  id: string;
  name: string;
  stage: EngagementStage;
  joinedAt?: string;
  committedAt?: string;
  showedAt?: string;
}

export interface RecruitmentEdge {
  recruiterId: string;
  recruitId: string;
  recruitedAt: string;
}

export interface ChannelExposure {
  channel: string;
  exposures: number;
  signups: number;
  showups: number;
}

export interface Initiative {
  id: string;
  name: string;
  committed: number;
  showups: number;
  urgency?: 'low' | 'medium' | 'high';
}

export interface MobilizationDataset {
  participants: Participant[];
  recruitments: RecruitmentEdge[];
  channels: ChannelExposure[];
  initiatives: Initiative[];
  updatedAt?: string;
}

export interface R0Result {
  r0: number;
  recruiterCount: number;
  edgeCount: number;
  windowStart?: string;
  windowEnd?: string;
  interpretation: 'growing' | 'stable' | 'declining';
}

export interface ChannelRate {
  channel: string;
  exposures: number;
  signups: number;
  showups: number;
  signupRate: number;
  showupRate: number;
  leakageRate: number;
}

export interface SuperSpreader {
  participantId: string;
  name: string;
  directRecruits: number;
  downstreamReach: number;
  isSuperSpreader: boolean;
}

export interface ChainNode {
  participantId: string;
  name: string;
  children: ChainNode[];
}

export interface LeakageRecommendation {
  initiativeId: string;
  initiativeName: string;
  committed: number;
  showups: number;
  noShows: number;
  leakageRate: number;
  severity: 'low' | 'medium' | 'high';
  recommendation: string;
}

export function emptyDataset(): MobilizationDataset {
  return { participants: [], recruitments: [], channels: [], initiatives: [], updatedAt: new Date().toISOString() };
}

export function sampleDataset(): MobilizationDataset {
  return {
    updatedAt: new Date().toISOString(),
    participants: [
      { id: 'ana', name: 'Ana', stage: 'recruited', committedAt: '2026-04-01', showedAt: '2026-04-05' },
      { id: 'bo', name: 'Bo', stage: 'recruited', committedAt: '2026-04-02', showedAt: '2026-04-05' },
      { id: 'cy', name: 'Cy', stage: 'committed', committedAt: '2026-04-03' },
      { id: 'dee', name: 'Dee', stage: 'showed_up', committedAt: '2026-04-04', showedAt: '2026-04-05' },
      { id: 'eli', name: 'Eli', stage: 'interested', committedAt: '2026-04-04' },
      { id: 'fay', name: 'Fay', stage: 'showed_up', committedAt: '2026-04-06', showedAt: '2026-04-08' },
      { id: 'gus', name: 'Gus', stage: 'committed', committedAt: '2026-04-06' }
    ],
    recruitments: [
      { recruiterId: 'ana', recruitId: 'bo', recruitedAt: '2026-04-02' },
      { recruiterId: 'ana', recruitId: 'cy', recruitedAt: '2026-04-03' },
      { recruiterId: 'ana', recruitId: 'dee', recruitedAt: '2026-04-04' },
      { recruiterId: 'bo', recruitId: 'eli', recruitedAt: '2026-04-04' },
      { recruiterId: 'bo', recruitId: 'fay', recruitedAt: '2026-04-06' },
      { recruiterId: 'dee', recruitId: 'gus', recruitedAt: '2026-04-06' }
    ],
    channels: [
      { channel: 'personal ask', exposures: 40, signups: 18, showups: 14 },
      { channel: 'flyer', exposures: 250, signups: 20, showups: 5 },
      { channel: 'group chat', exposures: 120, signups: 35, showups: 21 }
    ],
    initiatives: [
      { id: 'cleanup', name: 'Park cleanup', committed: 42, showups: 31, urgency: 'medium' },
      { id: 'canvass', name: 'Weekend canvass', committed: 50, showups: 18, urgency: 'high' }
    ]
  };
}
