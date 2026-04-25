import * as vscode from 'vscode';
import {
  calculateChannelRates,
  calculateNoShowLeakage,
  calculateR0,
  detectSuperSpreaders,
  generateTextReport,
  longestChainLength,
  traceTransmissionChains
} from './analytics';
import { MobilizationDataset } from './model';

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[char] ?? char));
}

function percent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function renderChains(chains: ReturnType<typeof traceTransmissionChains>): string {
  const renderNode = (node: typeof chains[number]): string => `<li><strong>${escapeHtml(node.name)}</strong>${node.children.length ? `<ul>${node.children.map(renderNode).join('')}</ul>` : ' <span class="muted">dead end</span>'}</li>`;
  return chains.length ? `<ul>${chains.map(renderNode).join('')}</ul>` : '<p>No transmission chains recorded.</p>';
}

export function renderDashboard(dataset: MobilizationDataset): string {
  const r0 = calculateR0(dataset);
  const channels = calculateChannelRates(dataset);
  const spreaders = detectSuperSpreaders(dataset);
  const chains = traceTransmissionChains(dataset);
  const leakage = calculateNoShowLeakage(dataset);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Vector Dashboard</title>
<style>
  body { font-family: var(--vscode-font-family); color: var(--vscode-foreground); padding: 1rem; line-height: 1.45; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; }
  .card { border: 1px solid var(--vscode-panel-border); border-radius: 8px; padding: 1rem; background: var(--vscode-editor-background); }
  .metric { font-size: 2rem; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border-bottom: 1px solid var(--vscode-panel-border); padding: .4rem; text-align: left; }
  .muted { opacity: .72; }
  .high { color: var(--vscode-errorForeground); }
  .medium { color: var(--vscode-editorWarning-foreground); }
</style>
</head>
<body>
<h1>Vector: Mobilization Epidemiology</h1>
<p class="muted">Last updated: ${escapeHtml(dataset.updatedAt ?? 'unknown')}</p>
<div class="grid">
<section class="card"><h2>R0 Tracker</h2><div class="metric">${r0.r0}</div><p>${escapeHtml(r0.interpretation)} — ${r0.edgeCount} recruitments / ${r0.recruiterCount} eligible participants.</p></section>
<section class="card"><h2>Mobilization Status</h2><p>${dataset.participants.length} participants, ${dataset.recruitments.length} recruiter→recruit edges.</p><p>Longest chain: ${longestChainLength(chains)} participant(s).</p></section>
<section class="card"><h2>Super-spreaders</h2><ul>${spreaders.slice(0, 5).map(s => `<li>${escapeHtml(s.name)}: ${s.directRecruits} direct, ${s.downstreamReach} downstream${s.isSuperSpreader ? ' ⭐' : ''}</li>`).join('')}</ul></section>
</div>
<section class="card"><h2>Attack / Conversion Rates by Channel</h2><table><thead><tr><th>Channel</th><th>Exposures</th><th>Signups</th><th>Showups</th><th>Signup rate</th><th>Show-up rate</th><th>Leakage</th></tr></thead><tbody>${channels.map(c => `<tr><td>${escapeHtml(c.channel)}</td><td>${c.exposures}</td><td>${c.signups}</td><td>${c.showups}</td><td>${percent(c.signupRate)}</td><td>${percent(c.showupRate)}</td><td>${percent(c.leakageRate)}</td></tr>`).join('')}</tbody></table></section>
<section class="card"><h2>Transmission Chains</h2>${renderChains(chains)}</section>
<section class="card"><h2>No-show Leakage + Recommendations</h2>${leakage.map(item => `<h3 class="${item.severity}">${escapeHtml(item.initiativeName)}: ${percent(item.leakageRate)} leakage</h3><p>${escapeHtml(item.recommendation)}</p>`).join('')}</section>
<details><summary>Text report</summary><pre>${escapeHtml(generateTextReport(dataset))}</pre></details>
</body>
</html>`;
}

export function openDashboard(context: vscode.ExtensionContext, dataset: MobilizationDataset): vscode.WebviewPanel {
  const panel = vscode.window.createWebviewPanel('vectorDashboard', 'Vector Mobilization Dashboard', vscode.ViewColumn.One, { enableScripts: false });
  panel.webview.html = renderDashboard(dataset);
  context.subscriptions.push(panel);
  return panel;
}
