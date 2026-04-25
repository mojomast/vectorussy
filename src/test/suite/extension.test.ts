import * as assert from 'assert';
import * as vscode from 'vscode';
import {
  calculateChannelRates,
  calculateNoShowLeakage,
  calculateR0,
  detectSuperSpreaders,
  generateTextReport,
  longestChainLength,
  traceTransmissionChains
} from '../../analytics';
import { sampleDataset } from '../../model';
import { parseDatasetJson } from '../../storage';
import { renderDashboard } from '../../webview';

suite('Vector analytics', () => {
  test('calculates mobilization R0 from recruiter-to-recruit edges', () => {
    const result = calculateR0(sampleDataset());
    assert.strictEqual(result.edgeCount, 6);
    assert.strictEqual(result.recruiterCount, 7);
    assert.strictEqual(result.r0, 0.857);
    assert.strictEqual(result.interpretation, 'declining');
  });

  test('honors R0 time windows', () => {
    const result = calculateR0(sampleDataset(), '2026-04-02', '2026-04-04');
    assert.strictEqual(result.edgeCount, 4);
    assert.strictEqual(result.recruiterCount, 4);
    assert.strictEqual(result.r0, 1);
  });

  test('calculates channel attack and conversion rates sorted by show-up rate', () => {
    const rates = calculateChannelRates(sampleDataset());
    assert.strictEqual(rates[0].channel, 'personal ask');
    assert.strictEqual(rates[0].signupRate, 0.45);
    assert.strictEqual(rates[0].showupRate, 0.35);
    assert.strictEqual(rates[1].channel, 'group chat');
  });

  test('detects super-spreaders and downstream reach', () => {
    const spreaders = detectSuperSpreaders(sampleDataset());
    const ana = spreaders.find(spreader => spreader.participantId === 'ana');
    assert.ok(ana);
    assert.strictEqual(ana.directRecruits, 3);
    assert.strictEqual(ana.downstreamReach, 6);
    assert.strictEqual(ana.isSuperSpreader, true);
  });

  test('traces transmission chains and longest chain length', () => {
    const chains = traceTransmissionChains(sampleDataset());
    assert.strictEqual(chains.length, 1);
    assert.strictEqual(chains[0].name, 'Ana');
    assert.strictEqual(longestChainLength(chains), 3);
  });

  test('calculates no-show leakage with recommendations', () => {
    const leakage = calculateNoShowLeakage(sampleDataset());
    assert.strictEqual(leakage[0].initiativeId, 'canvass');
    assert.strictEqual(leakage[0].noShows, 32);
    assert.strictEqual(leakage[0].leakageRate, 0.64);
    assert.strictEqual(leakage[0].severity, 'high');
    assert.match(leakage[0].recommendation, /confirmation calls/);
  });

  test('generates text report and webview HTML with key instruments', () => {
    const dataset = sampleDataset();
    const report = generateTextReport(dataset);
    const html = renderDashboard(dataset);
    assert.match(report, /R0:/);
    assert.match(report, /Super-spreaders/);
    assert.match(html, /Attack \/ Conversion Rates by Channel/);
    assert.match(html, /Transmission Chains/);
    assert.match(html, /No-show Leakage/);
  });

  test('parses valid JSON datasets and rejects malformed data', () => {
    const dataset = sampleDataset();
    assert.strictEqual(parseDatasetJson(JSON.stringify(dataset)).participants.length, dataset.participants.length);
    assert.throws(() => parseDatasetJson('{"participants":[]}'), /Dataset must include/);
  });
});

suite('Extension activation', () => {
  test('extension should be present', () => {
    assert.ok(vscode.extensions.getExtension('mojomast.vector'));
  });

  test('activates and registers Vector commands', async () => {
    const ext = vscode.extensions.getExtension('mojomast.vector');
    assert.ok(ext);
    await ext.activate();
    assert.ok(ext.isActive);
    const commands = await vscode.commands.getCommands(true);
    assert.ok(commands.includes('vector.openDashboard'));
    assert.ok(commands.includes('vector.importData'));
    assert.ok(commands.includes('vector.addSampleData'));
    assert.ok(commands.includes('vector.generateReport'));
  });
});
