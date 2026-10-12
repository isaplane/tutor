import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { platform, arch } from 'node:os';
import { NodeIO } from '../../tests/support/node-io';
import { generateScale } from '../../tests/support/scale';
import { EvidenceLedger } from '../../src/storage/ledger';
import { hash, newId } from '../../src/core/canonical';

export async function runBenchmarks(vault: string) {
  const result = { observedAt: new Date().toISOString(), platform: platform(), arch: arch(), node: process.version,
    limitsStatus: 'provisional; Windows Obsidian measurements required', fixtures: [] as Record<string, unknown>[] };
  const runId = newId();
  for (const count of [10000, 100000]) {
    const root = `FoundationBenchmarks/${runId}/Events${count}`, io = new NodeIO(vault, root);
    const generated = await generateScale(io, root, count);
    const writerId = newId(), owner = hash('benchmark-only-installation');
    const before = process.memoryUsage();
    let start = performance.now();
    const ledger = new EvidenceLedger(io, root, writerId, owner); await ledger.initialize();
    const coldStartupMs = performance.now() - start;
    io.reads.length = 0; start = performance.now();
    const targeted = await ledger.project(generated.competencyIds[0]!, generated.catalog);
    const targetedMs = performance.now() - start;
    const targetedSegmentReads = io.reads.filter(p => p.includes('/Events/')).length;
    assert.equal(targetedSegmentReads, 1); assert.equal(targeted.observations.length, 100);
    io.reads.length = 0; start = performance.now();
    await ledger.observations(generated.competencyIds[0]!, generated.catalog);
    const warmTargetedMs = performance.now() - start;
    assert.equal(io.reads.length, 0);
    start = performance.now(); const full = await ledger.fullReplay(generated.catalog);
    const fullReplayMs = performance.now() - start;
    assert.equal(full.observations.length, count);
    assert.deepEqual(full.observations.filter(o => o.competencyId === generated.competencyIds[0]), targeted.observations);
    start = performance.now();
    const warm = new EvidenceLedger(io, root, writerId, owner); await warm.initialize();
    const warmStartupMs = performance.now() - start;
    assert.deepEqual((await warm.project(generated.competencyIds[0]!, generated.catalog)).observations, targeted.observations);
    const after = process.memoryUsage();
    result.fixtures.push({ events: count, targets: generated.competencyIds.length, root, coldStartupMs, warmStartupMs,
      targetedMs, warmTargetedMs, fullReplayMs, targetedSegmentReads, fullIncrementalAgreement: true,
      heapBeforeBytes: before.heapUsed, heapAfterBytes: after.heapUsed, rssAfterBytes: after.rss,
      peakRssBytes: process.resourceUsage().maxRSS * 1024 });
  }
  return result;
}
