(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TokenSpeed = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const sample = [
    'Local language models turn a stream of small predictions into useful work. A coding assistant can inspect a project, trace a failing test, propose a focused change, and explain the result. Each step takes time. When generation is fast, the assistant can spend more of the session checking assumptions and testing its work.',
    'Imagine asking an assistant to investigate a slow dashboard. It first reads the project structure and identifies the components responsible for loading data. It then compares the request path with the tests, measures the expensive operations, and checks whether a simpler query would preserve the same behavior. After making a small change, it runs the relevant checks and reports the result.',
    'The experience depends on more than the speed of a single response. Prompt processing, tool execution, network latency, and the quality of the model all contribute to the total time. A fast stream can make a long explanation easier to scan, while a slow stream may be perfectly comfortable for a short answer. Compare the same response at different speeds to see how the experience changes.'
  ].join('\n\n');
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const characters = text => Array.from(text);
  const tokenCount = text => Math.ceil(characters(text).length / 4);
  const duration = (tokens, speed) => speed > 0 ? tokens / speed : Infinity;
  function estimate({bandwidth, parameters, bits, efficiency, memory, tokensPerVerification = 1, draftOverhead = 0}) {
    const weightGB = parameters * (bits + 0.5) / 8;
    const fits = weightGB <= memory * 0.8;
    return {weightGB, fits, speed: bandwidth * efficiency / weightGB * tokensPerVerification / (1 + draftOverhead)};
  }
  function timeLabel(seconds) {
    if (!Number.isFinite(seconds)) return '—';
    if (seconds < 60) return seconds.toFixed(seconds < 10 ? 1 : 0) + 's';
    const whole = Math.round(seconds);
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor((whole % 3600) / 60);
    return (hours ? hours + 'h ' : '') + minutes + 'm ' + (whole % 60) + 's';
  }
  return {sample, clamp, characters, tokenCount, duration, estimate, timeLabel};
});
