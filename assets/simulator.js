(function () {
  'use strict';
  const T = window.TokenSpeed;
  const samples = window.TokenSpeedSamples;
  const defaultSpeeds = [15, 30, 60, 90, 120, 240];
  const $ = id => document.getElementById(id);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const colors = ['#a5b9ff', '#c8b5f3', '#72dccc', '#f4cb94', '#f6aecd', '#adf8c1'];
  let speeds = [...defaultSpeeds];
  let running = false, elapsed = 0, started = 0, frame = 0, state = 'ready';
  let laneNodes = [], textChars = [];
  let chips = [];
  const currentText = () => {
    if ($('text-mode').value === 'custom') return $('custom-text').value;
    const sample = samples[$('text-mode').value].text;
    return Array(Number($('sample-length').value)).fill(sample).join('\n\n');
  };
  const currentFormat = () => $('text-mode').value === 'custom' ? $('custom-format').value : samples[$('text-mode').value].format;
  const totalTokens = () => Math.ceil(textChars.length / 4);

  function stopClock() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    running = false;
  }
  function setStatus(next) {
    if (state === next) return;
    state = next;
    $('sim-workbench').dataset.state = next;
    $('sim-status').textContent = {ready:'Ready', playing:'Streaming', paused:'Paused', done:'Complete'}[next];
    $('play-label').textContent = {ready:'Start streaming', playing:'Pause', paused:'Resume', done:'Replay'}[next];
  }
  function makeLanes() {
    $('lanes').replaceChildren();
    const selected = $('lane-view').value;
    $('lane-view').replaceChildren();
    const all = el('option', '', 'All streams'); all.value = 'all'; $('lane-view').append(all);
    speeds.forEach((speed, index) => {
      const option = el('option', '', speed + ' tok/s · #' + (index + 1));
      option.value = String(index); $('lane-view').append(option);
    });
    $('lane-view').value = Array.from($('lane-view').options).some(option => option.value === selected) ? selected : 'all';
    laneNodes = speeds.map((speed, index) => {
      const lane = el('article', 'lane');
      lane.style.setProperty('--lane', colors[index]);
      const head = el('div', 'lane-head');
      const title = el('strong', '', speed);
      title.append(el('span', 'lane-unit', ' tok/s'));
      const meta = el('span', 'lane-meta');
      head.append(title, meta);
      const output = el('div', 'lane-output format-' + currentFormat());
      output.tabIndex = 0;
      output.setAttribute('role', 'region');
      output.setAttribute('aria-label', 'Response at ' + speed + ' tokens per second');
      const track = el('div', 'track');
      track.setAttribute('role', 'progressbar');
      track.setAttribute('aria-label', speed + ' tokens per second progress');
      track.setAttribute('aria-valuemin', '0');
      track.setAttribute('aria-valuemax', '100');
      const fill = el('div', 'fill');
      track.append(fill);
      lane.append(head, output, track);
      $('lanes').append(lane);
      return {meta, output, track, fill, shown:-1};
    });
    updateView();
  }
  function updateView() {
    const selected = $('lane-view').value;
    $('lanes').classList.toggle('focused', selected !== 'all');
    Array.from($('lanes').children).forEach((lane, index) => {
      lane.hidden = selected !== 'all' && selected !== String(index);
      if (!lane.hidden && state !== 'ready' && $('follow-output').checked) {
        const output = lane.querySelector('.lane-output');
        output.scrollTop = output.scrollHeight;
      }
    });
  }
  function draw() {
    const total = totalTokens();
    laneNodes.forEach((lane, index) => {
      const count = state === 'ready' ? 0 : Math.min(total, Math.floor(elapsed * speeds[index] / 1000));
      const percent = total ? count / total * 100 : 0;
      lane.meta.textContent = state === 'ready'
        ? T.timeLabel(T.duration(total, speeds[index])) + ' est.'
        : count + ' / ' + total + ' tokens';
      if (lane.shown !== count) {
        if (state === 'ready') {
          lane.output.textContent = textChars.slice(0, 280).join('') + (textChars.length > 280 ? '…' : '');
        } else {
          if (lane.shown < 0) lane.output.replaceChildren(document.createTextNode(''));
          if (!lane.output.firstChild) lane.output.append(document.createTextNode(''));
          const previous = Math.max(0, lane.shown);
          lane.output.firstChild.appendData(textChars.slice(previous * 4, count * 4).join(''));
        }
        if (state !== 'ready' && $('follow-output').checked) lane.output.scrollTop = lane.output.scrollHeight;
        lane.shown = count;
      }
      lane.fill.style.width = percent + '%';
      lane.track.setAttribute('aria-valuenow', String(Math.floor(percent)));
    });
  }
  function reset() {
    stopClock();
    elapsed = 0;
    textChars = T.characters(currentText());
    setStatus('ready');
    makeLanes();
    draw();
    const total = totalTokens();
    $('lanes').hidden = total === 0;
    $('stream-summary').textContent = total ? 'Text preview · About ' + total.toLocaleString() + ' tokens per stream.' : 'Enter some custom text to start.';
    $('play').disabled = total === 0;
  }
  function tick(now) {
    if (!running) return;
    elapsed = now - started;
    draw();
    if (elapsed * Math.min(...speeds) / 1000 >= totalTokens()) {
      stopClock();
      setStatus('done');
      $('stream-summary').textContent = 'All streams finished in ' + T.timeLabel(elapsed / 1000) + '.';
    } else frame = requestAnimationFrame(tick);
  }
  function play() {
    if (!totalTokens()) return;
    if (running) {
      elapsed = performance.now() - started;
      stopClock();
      setStatus('paused');
      draw();
      return;
    }
    if (state === 'done' || state === 'ready') {
      elapsed = 0;
      laneNodes.forEach(lane => { lane.shown = -1; });
    }
    setStatus('playing');
    running = true;
    started = performance.now() - elapsed;
    $('stream-summary').textContent = 'About ' + totalTokens().toLocaleString() + ' tokens per stream.';
    draw();
    frame = requestAnimationFrame(tick);
  }
  function renderControls() {
    $('speed-controls').replaceChildren();
    speeds.forEach((speed, index) => {
      const row = el('div', 'speed-control');
      const range = el('input');
      range.type = 'range'; range.min = '1'; range.max = '500'; range.value = speed;
      range.setAttribute('aria-label', 'Speed ' + (index + 1) + ' slider');
      range.style.accentColor = colors[index];
      const number = el('input');
      number.type = 'number'; number.min = '1'; number.max = '500'; number.value = speed;
      number.setAttribute('aria-label', 'Speed ' + (index + 1) + ' in tokens per second');
      const remove = el('button', 'remove', '×');
      remove.type = 'button'; remove.disabled = speeds.length === 1;
      remove.setAttribute('aria-label', 'Remove speed ' + (index + 1));
      range.addEventListener('input', () => {
        speeds[index] = Number(range.value); number.value = range.value; reset();
      });
      number.addEventListener('change', () => {
        const value = T.clamp(Math.round(Number(number.value) || speed), 1, 500);
        speeds[index] = value; number.value = value; range.value = value; reset();
      });
      remove.addEventListener('click', () => { speeds.splice(index, 1); renderControls(); reset(); });
      row.append(range, number, remove);
      $('speed-controls').append(row);
    });
    $('lane-count').textContent = speeds.length + ' / 6';
    $('add-lane').disabled = speeds.length >= 6;
  }
  $('add-lane').addEventListener('click', () => {
    if (speeds.length < 6) { speeds.push(150); renderControls(); reset(); }
  });
  $('all-speeds').addEventListener('click', () => {
    speeds = [...defaultSpeeds]; renderControls(); reset();
  });
  $('play').addEventListener('click', play);
  $('reset').addEventListener('click', reset);
  function updateTextMode() {
    $('custom-wrap').hidden = $('text-mode').value !== 'custom';
    $('sample-length-wrap').hidden = $('text-mode').value === 'custom';
    reset();
  }
  $('text-mode').addEventListener('change', updateTextMode);
  $('sample-length').addEventListener('change', reset);
  $('custom-text').addEventListener('input', reset);
  $('custom-format').addEventListener('change', reset);
  $('lane-view').addEventListener('change', updateView);
  $('follow-output').addEventListener('change', updateView);
  function updateTextSize() {
    $('lanes').style.setProperty('--stream-font', $('text-size').value + 'px');
  }
  $('text-size').addEventListener('change', updateTextSize);
  $('stream-settings').open = window.matchMedia('(min-width: 960px)').matches;
  updateTextSize();
  renderControls(); updateTextMode();

  const bounded = (id, fallback) => {
    const input = $(id);
    const value = Number(input.value);
    return T.clamp(value || fallback, Number(input.min) || 0, Number(input.max) || Infinity);
  };
  function chipById(id) { return chips.find(chip => chip.id === id); }
  function updateCalc() {
    const efficiency = bounded('calc-efficiency', 65);
    $('efficiency-value').textContent = efficiency + '%';
    const result = T.estimate({
      bandwidth:bounded('calc-bandwidth', 614), parameters:bounded('calc-params', 30),
      bits:Number($('calc-bits').value), efficiency:efficiency / 100,
      memory:bounded('calc-memory', 128),
      tokensPerVerification:$('spec-enabled').checked ? bounded('spec-tokens', 2) : 1,
      draftOverhead:$('spec-enabled').checked ? bounded('spec-overhead', 0) / 100 : 0
    });
    $('calc-speed').textContent = result.fits ? result.speed.toFixed(1) : '—';
    $('calc-fit').textContent = result.weightGB.toFixed(1) + ' GB estimated weights. ' +
      (result.fits ? 'Fits within the 80% memory budget.' : 'Exceeds the 80% memory budget. Choose a smaller model or more memory.');
    $('calc-fit').classList.toggle('warn', !result.fits);
  }
  function selectChip(id, copyExplorer) {
    const chip = chipById(id);
    if (!chip) return;
    $('calc-chip').value = id;
    $('calc-bandwidth').value = chip.hypothetical ? $('scenario-bandwidth').value : chip.bandwidth;
    if (copyExplorer) {
      $('calc-params').value = $('explorer-model').value;
      $('calc-bits').value = $('explorer-bits').value;
    }
    updateCalc();
  }
  function renderChart() {
    if (!chips.length) return;
    const tier = $('chip-tier').value;
    const list = chips.filter(chip => tier === 'base' ? !/ (Pro|Max|Ultra)$/.test(chip.id) : chip.id.endsWith(' ' + tier));
    const scenario = Number($('scenario-bandwidth').value);
    $('scenario-value').textContent = scenario + ' GB/s';
    $('scenario-wrap').hidden = tier !== 'base';
    const params = bounded('explorer-model', 30);
    const bits = Number($('explorer-bits').value);
    const values = list.map(chip => {
      const bandwidth = chip.hypothetical ? scenario : chip.bandwidth;
      return {chip, speed:T.estimate({bandwidth, parameters:params, bits, efficiency:.65, memory:Infinity}).speed};
    });
    const max = Math.max(1, ...values.map(value => value.speed));
    $('chip-chart').replaceChildren();
    values.forEach(({chip, speed}) => {
      const row = el('button', 'chart-row' + (chip.hypothetical ? ' scenario-row' : ''));
      row.type = 'button';
      const bar = el('span', 'bar');
      bar.setAttribute('aria-hidden', 'true');
      const fill = el('i'); fill.style.width = (speed / max * 100) + '%'; bar.append(fill);
      const arrow = el('span', 'chart-arrow', '↗');
      arrow.setAttribute('aria-hidden', 'true');
      row.append(el('span', '', chip.id), bar, el('small', '', speed.toFixed(1) + ' tok/s'), arrow);
      row.setAttribute('aria-label', chip.id + ', estimated ' + speed.toFixed(1) + ' tokens per second. Open calculator.');
      row.addEventListener('click', () => {
        selectChip(chip.id, true);
        $('calculator').scrollIntoView();
        $('calc-chip').focus({preventScroll:true});
      });
      $('chip-chart').append(row);
    });
    if (!values.length) $('chip-chart').append(el('p', 'fine', 'No published entries for this tier.'));
    if ($('calc-chip').value === 'M7 scenario') selectChip('M7 scenario', false);
  }
  ['chip-tier','explorer-model','explorer-bits','scenario-bandwidth'].forEach(id => $(id).addEventListener('input', renderChart));
  ['calc-bandwidth','calc-params','calc-bits','calc-memory','calc-efficiency','spec-tokens','spec-overhead'].forEach(id => $(id).addEventListener('input', updateCalc));
  $('spec-enabled').addEventListener('change', () => {
    $('spec-fields').hidden = !$('spec-enabled').checked; updateCalc();
  });
  $('calc-bandwidth').addEventListener('input', () => { $('calc-chip').value = 'Custom'; });
  $('calc-chip').addEventListener('change', () => selectChip($('calc-chip').value, false));
  updateCalc();
  fetch('data/apple-silicon.json').then(response => {
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  }).then(data => {
    chips = data;
    chips.forEach(chip => {
      const option = el('option', '', chip.id); option.value = chip.id; $('calc-chip').append(option);
    });
    const custom = el('option', '', 'Custom bandwidth');
    custom.value = 'Custom'; $('calc-chip').append(custom);
    $('calc-chip').value = 'M5 Max';
    const seen = new Set();
    chips.filter(chip => chip.source && !seen.has(chip.source)).forEach(chip => {
      seen.add(chip.source);
      const li = el('li');
      const link = el('a', '', chip.id + ' specifications');
      link.href = chip.source; li.append(link); $('source-list').append(li);
    });
    renderChart();
  }).catch(() => {
    $('chip-chart').replaceChildren(el('p', 'fine', 'Hardware data could not be loaded. Reload the page to try again.'));
  });

  function renderDuration() {
    const tokens = Math.round(bounded('task-tokens', 10000));
    const comparisonSpeeds = [15, 30, 60, 90, 150, 300];
    const longest = T.duration(tokens, comparisonSpeeds[0]);
    $('duration-list').replaceChildren();
    comparisonSpeeds.forEach(speed => {
      const seconds = T.duration(tokens, speed);
      const item = el('div', 'duration-item');
      const track = el('div', 'duration-track');
      track.setAttribute('aria-hidden', 'true');
      track.style.setProperty('--duration', (seconds / longest * 100) + '%');
      item.append(el('span', '', speed + ' tok/s'), el('strong', '', T.timeLabel(seconds)), track);
      $('duration-list').append(item);
    });
  }
  $('task-tokens').addEventListener('input', renderDuration);
  renderDuration();
})();
