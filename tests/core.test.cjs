const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../assets/core.js');
const chips = require('../data/apple-silicon.json');

test('token approximation counts Unicode code points', () => {
  assert.equal(T.tokenCount(''), 0);
  assert.equal(T.tokenCount('abcd🙂'), 2);
  assert.equal(T.characters('🙂').length, 1);
});
test('duration and time formatting', () => {
  assert.equal(T.duration(10000, 30), 10000 / 30);
  assert.equal(T.duration(1, 0), Infinity);
  assert.equal(T.timeLabel(1.25), '1.3s');
  assert.equal(T.timeLabel(3661), '1h 1m 1s');
});
test('bandwidth estimate and memory budget', () => {
  const result = T.estimate({bandwidth:614, parameters:30, bits:4, efficiency:.65, memory:128});
  assert.equal(result.weightGB, 16.875);
  assert.equal(result.fits, true);
  assert.ok(Math.abs(result.speed - 614 * .65 / 16.875) < 1e-9);
  assert.equal(T.estimate({bandwidth:100, parameters:100, bits:8, efficiency:.65, memory:16}).fits, false);
});
test('chip dataset has unique IDs, valid sources and a labeled M7 scenario', () => {
  assert.equal(new Set(chips.map(c => c.id)).size, chips.length);
  for (let generation = 1; generation <= 7; generation++) assert.ok(chips.some(c => c.generation === generation));
  for (const chip of chips) {
    assert.ok(chip.bandwidth > 0);
    if (!chip.hypothetical) assert.match(chip.source, /^https:\/\//);
  }
  assert.equal(chips.find(c => c.generation === 7).hypothetical, true);
});

test('speculative decoding accounts for draft overhead', () => {
  const base = {bandwidth:100, parameters:10, bits:4, efficiency:.65, memory:32};
  const plain = T.estimate(base).speed;
  const speculative = T.estimate({...base, tokensPerVerification:2, draftOverhead:.25}).speed;
  assert.equal(speculative, plain * 2 / 1.25);
});

test('sample library includes prose, math, code, mixed and valid JSON', () => {
  const samples = require('../assets/samples.js');
  for (const key of ['prose', 'math', 'code', 'mixed', 'json']) {
    assert.ok(samples[key].text.length > 800);
  }
  assert.equal(JSON.parse(samples.json.text).settings.quantization_bits, 4);
});
