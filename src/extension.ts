import * as vscode from 'vscode';
import { generateTextReport } from './analytics';
import { sampleDataset } from './model';
import { parseDatasetJson, VectorStorage } from './storage';
import { openDashboard } from './webview';

async function importDataset(storage: VectorStorage): Promise<void> {
  const uris = await vscode.window.showOpenDialog({
    canSelectMany: false,
    filters: { 'Vector JSON data': ['json'], 'All files': ['*'] },
    openLabel: 'Import Vector dataset'
  });
  if (!uris?.[0]) {
    return;
  }
  const bytes = await vscode.workspace.fs.readFile(uris[0]);
  const dataset = parseDatasetJson(Buffer.from(bytes).toString('utf8'));
  await storage.saveDataset(dataset);
  vscode.window.showInformationMessage(`Vector imported ${dataset.participants.length} participants.`);
}

async function showReport(storage: VectorStorage): Promise<void> {
  const report = generateTextReport(storage.getDataset());
  const doc = await vscode.workspace.openTextDocument({ language: 'markdown', content: report });
  await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
}

export function activate(context: vscode.ExtensionContext) {
  const storage = new VectorStorage(context.globalState);
  const commands: Array<[string, (...args: unknown[]) => unknown]> = [
    ['vector.openDashboard', () => openDashboard(context, storage.getDataset())],
    ['vector.importData', () => importDataset(storage)],
    ['vector.addSampleData', async () => {
      await storage.saveDataset(sampleDataset());
      vscode.window.showInformationMessage('Vector sample mobilization data added.');
    }],
    ['vector.generateReport', () => showReport(storage)],
    ['vector.clearData', async () => {
      await storage.clear();
      vscode.window.showInformationMessage('Vector data cleared.');
    }]
  ];

  for (const [name, handler] of commands) {
    context.subscriptions.push(vscode.commands.registerCommand(name, handler));
  }
}

export function deactivate() {}
