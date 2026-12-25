(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TokenSpeed = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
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
  return {clamp, characters, tokenCount, duration, estimate, timeLabel};
});
