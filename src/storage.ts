import * as vscode from 'vscode';
import { emptyDataset, MobilizationDataset } from './model';

const DATASET_KEY = 'vector.dataset';

export class VectorStorage {
  public constructor(private readonly state: vscode.Memento) {}

  public getDataset(): MobilizationDataset {
    return this.state.get<MobilizationDataset>(DATASET_KEY, emptyDataset());
  }

  public async saveDataset(dataset: MobilizationDataset): Promise<void> {
    await this.state.update(DATASET_KEY, { ...dataset, updatedAt: new Date().toISOString() });
  }

  public async clear(): Promise<void> {
    await this.state.update(DATASET_KEY, undefined);
  }
}

export function parseDatasetJson(text: string): MobilizationDataset {
  const parsed = JSON.parse(text) as Partial<MobilizationDataset>;
  if (!Array.isArray(parsed.participants) || !Array.isArray(parsed.recruitments) || !Array.isArray(parsed.channels) || !Array.isArray(parsed.initiatives)) {
    throw new Error('Dataset must include participants, recruitments, channels, and initiatives arrays.');
  }
  return {
    participants: parsed.participants,
    recruitments: parsed.recruitments,
    channels: parsed.channels,
    initiatives: parsed.initiatives,
    updatedAt: parsed.updatedAt ?? new Date().toISOString()
  };
}
