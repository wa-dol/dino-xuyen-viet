/* Original, dependency-free music and feedback for Dino Xuyên Việt. */
(() => {
  'use strict';
  if (window.DinoAudio) return;

  const Context = window.AudioContext || window.webkitAudioContext;
  const PREF = 'dino-audio-muted';
  const BPM = 108;
  const STEP = 60 / BPM / 4;
  const MUSIC_GAIN = 0.48;
  const MASTER_GAIN = 0.68;
  const MAX_VOICES = 40;
  let muted = false;
  try { muted = localStorage.getItem(PREF) === '1'; } catch (_) {}

  let phase = 'ready';
  let started = false;
  let context = null;
  let master, music, effects, compressor, noiseBuffer, softWave, bellWave;
  let scheduler = null;
  let deathTimer = null;
  let generation = 0;
  let pageHidden = false;
  let stepIndex = 0;
  let nextStepTime = 0;
  let pendingCue = null;
  let duckUntil = 0;
  let failed = false;
  let noiseSeed = 0x4d595df4;
  const voices = new Set();
  const lastCue = Object.create(null);
  const counts = Object.create(null);
  const cooldown = {jump: 0.08, fly: 0.16, flap: 0.18, coin: 0.07,
    powerup: 0.1, evolve: 0.7, boss: 0.8, cave: 0.8, meteor: 0.7};

  const visible = () => !document.hidden && !pageHidden;
  const canPlay = () => started && phase === 'playing' && !muted && visible();
  const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
  const nowMs = () => performance.now();

  function randomNoise() {
    noiseSeed ^= noiseSeed << 13;
    noiseSeed ^= noiseSeed >>> 17;
    noiseSeed ^= noiseSeed << 5;
    return (noiseSeed >>> 0) / 4294967296 * 2 - 1;
  }

  function hold(param, time) {
    if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(time);
    else {
      const value = param.value;
      param.cancelScheduledValues(time);
      param.setValueAtTime(value, time);
    }
  }

  function setLevel(param, value, duration = 0.02) {
    if (!context) return;
    const time = context.currentTime;
    hold(param, time);
    param.linearRampToValueAtTime(value, time + duration);
  }

  function clearDeathTimer() {
    if (deathTimer !== null) window.clearTimeout(deathTimer);
    deathTimer = null;
  }

  function stopScheduler() {
    if (scheduler !== null) window.clearInterval(scheduler);
    scheduler = null;
  }

  function removeVoice(voice, stop = false) {
    if (!voices.delete(voice)) return;
    if (stop) {
      try { voice.source.stop(); } catch (_) {}
    }
    voice.source.onended = null;
    for (const node of voice.nodes) {
      try { node.disconnect(); } catch (_) {}
    }
  }

  function stopVoices() {
    for (const voice of [...voices]) removeVoice(voice, true);
  }

  function rememberVoice(source, nodes, bus, endTime) {
    if (voices.size >= MAX_VOICES) {
      const old = [...voices].find(voice => voice.bus === 'music') || voices.values().next().value;
      if (old) removeVoice(old, true);
    }
    const voice = {source, nodes, bus, endTime};
    voices.add(voice);
    source.onended = () => removeVoice(voice);
  }

  function createContext() {
    if (context && context.state !== 'closed') return context;
    if (!Context || failed || !canPlay()) return null;
    try {
      context = new Context({latencyHint: 'interactive'});
      master = context.createGain();
      music = context.createGain();
      effects = context.createGain();
      compressor = context.createDynamicsCompressor();
      master.gain.value = 0;
      music.gain.value = 0;
      effects.gain.value = 1;
      compressor.threshold.value = -12;
      compressor.knee.value = 12;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.18;
      music.connect(master);
      effects.connect(master);
      master.connect(compressor);
      compressor.connect(context.destination);
      softWave = context.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, 0.16, 0.035, 0.01]));
      bellWave = context.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, 0.23, 0.07, 0.025]));
      noiseBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.5), context.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = randomNoise();
      context.addEventListener('statechange', () => {
        if (context.state === 'running') {
          if (canPlay()) beginMusic();
        } else {
          stopScheduler();
          stopVoices();
        }
      });
      return context;
    } catch (_) {
      failed = true;
      if (context) {
        try { context.close().catch(() => {}); } catch (_) {}
      }
      context = null;
      return null;
    }
  }

  function tone(midi, time, duration, volume, bus = 'effects', shape = 'soft', endMidi = null, sustain = 0) {
    if (!context || voices.size >= MAX_VOICES && bus === 'music') return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    if (shape === 'soft' || shape === 'bell') oscillator.setPeriodicWave(shape === 'bell' ? bellWave : softWave);
    else oscillator.type = shape;
    oscillator.frequency.setValueAtTime(hz(midi), time);
    if (endMidi !== null) oscillator.frequency.exponentialRampToValueAtTime(hz(endMidi), time + duration * 0.85);
    const attack = shape === 'sine' ? Math.min(0.025, duration * 0.15) : 0.006;
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.linearRampToValueAtTime(volume, time + attack);
    if (sustain > 0) envelope.gain.setValueAtTime(volume, time + Math.min(attack + sustain, duration - 0.02));
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(envelope);
    envelope.connect(bus === 'music' ? music : effects);
    rememberVoice(oscillator, [oscillator, envelope], bus, time + duration + 0.015);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.015);
  }

  function breath(time, duration, volume, frequency, endFrequency = frequency, bus = 'effects') {
    if (!context || voices.size >= MAX_VOICES && bus === 'music') return;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = noiseBuffer;
    filter.type = 'bandpass';
    filter.Q.value = 0.65;
    filter.frequency.setValueAtTime(frequency, time);
    filter.frequency.exponentialRampToValueAtTime(endFrequency, time + duration);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.linearRampToValueAtTime(volume, time + Math.min(0.025, duration * 0.2));
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(bus === 'music' ? music : effects);
    rememberVoice(source, [source, filter, envelope], bus, time + duration + 0.015);
    source.start(time);
    source.stop(time + duration + 0.015);
  }

  function wingbeat(time, strength = 1) {
    // Broad, soft air pulses: a downstroke followed by a lighter return stroke.
    breath(time, 0.16, 0.16 * strength, 1200, 450);
    breath(time + 0.07, 0.12, 0.065 * strength, 1900, 900);
  }

  // Sixteen bars of original melody, with breathing space between phrases.
  // Every row is [sixteenth-note position, MIDI pitch, length in steps].
  const melody = [
    [[0, 76, 2.4], [4, 79, 1.7], [7, 81, 2.1], [12, 79, 2.5]],
    [[1, 76, 2.2], [6, 74, 2.3], [12, 72, 2.5]],
    [[0, 76, 2], [3, 79, 1.7], [8, 81, 3], [13, 79, 1.8]],
    [[2, 74, 2.5], [8, 71, 2.6]],
    [[0, 72, 1.8], [3, 76, 1.8], [8, 79, 2.7], [12, 76, 2]],
    [[1, 77, 2.4], [6, 81, 2.4], [12, 79, 2.1]],
    [[0, 74, 2], [4, 79, 2], [10, 76, 2], [13, 74, 1.8]],
    [[0, 72, 4]],
    [[0, 79, 2.5], [5, 76, 2.2], [10, 74, 2.2], [13, 76, 1.7]],
    [[2, 77, 2.4], [7, 81, 2.5], [12, 79, 2.3]],
    [[0, 81, 2.5], [5, 79, 2.3], [10, 76, 3]],
    [[2, 74, 2.5], [8, 71, 3]],
    [[0, 76, 1.8], [4, 79, 2], [8, 84, 2.6], [13, 81, 1.8]],
    [[1, 79, 2.5], [7, 77, 2.7], [12, 76, 2]],
    [[0, 74, 2], [4, 71, 2], [8, 74, 2], [12, 79, 2]],
    [[0, 76, 2.7], [5, 72, 5]]
  ];
  const harmony = [[48, 4], [41, 4], [45, 3], [43, 4], [48, 4], [41, 4], [43, 4], [48, 4]];

  function musicStep(index, time) {
    const bar = Math.floor(index / 16) % 16;
    const step = index % 16;
    const [root, third] = harmony[bar % 8];
    const note = melody[bar].find(row => row[0] === step);
    if (note) tone(note[1], time, note[2] * STEP, 0.067, 'music', bar < 8 ? 'soft' : 'sine');
    if (step === 0 || step === 8) tone(root + (step === 8 && bar % 2 ? 7 : 0), time, STEP * 4.3, 0.065, 'music', 'soft');
    if (step === 4 || step === 12) {
      tone(root + 12, time, 0.24, 0.024, 'music');
      tone(root + 12 + third, time + 0.016, 0.22, 0.020, 'music');
    }
    if (step % 4 === 2 && bar % 4 !== 3) breath(time, 0.045, 0.020, 3900, 3200, 'music');
    if (step === 0 && bar % 2 === 0) tone(43, time, 0.10, 0.035, 'music', 'sine', 31);
  }

  function schedule() {
    if (!canPlay() || !context || context.state !== 'running') {
      stopScheduler();
      return;
    }
    const now = context.currentTime;
    // An interrupted/throttled tab starts a fresh bar; it never catches up old notes.
    if (nextStepTime < now - 0.12) {
      stepIndex = (Math.floor(stepIndex / 16) + 1) * 16;
      nextStepTime = now + 0.025;
    }
    while (nextStepTime < now + 0.10) {
      musicStep(stepIndex++, nextStepTime);
      nextStepTime += STEP;
    }
  }

  function beginMusic() {
    if (!canPlay() || !context || context.state !== 'running') return;
    setLevel(master.gain, MASTER_GAIN);
    if (scheduler === null) {
      nextStepTime = context.currentTime + 0.035;
      music.gain.cancelScheduledValues(context.currentTime);
      music.gain.setValueAtTime(0, context.currentTime);
      music.gain.linearRampToValueAtTime(MUSIC_GAIN, context.currentTime + 0.35);
      scheduler = window.setInterval(schedule, 25);
      schedule();
    }
    if (pendingCue) {
      const pending = pendingCue;
      pendingCue = null;
      if (nowMs() - pending.time < 350) cue(pending.name, pending.data);
    }
  }

  function unlock() {
    if (!canPlay()) return Promise.resolve(false);
    const audio = createContext();
    if (!audio) return Promise.resolve(false);
    const ticket = generation;
    if (audio.state === 'running') {
      beginMusic();
      return Promise.resolve(true);
    }
    try {
      // Call resume synchronously in the trusted input handler. A later touch
      // pointerup is intentionally allowed to retry an earlier pointerdown.
      return Promise.resolve(audio.resume()).then(() => {
        if (ticket !== generation || !canPlay() || audio !== context || audio.state !== 'running') return false;
        beginMusic();
        return true;
      }).catch(() => false);
    } catch (_) { return Promise.resolve(false); }
  }

  function silence(suspend = false) {
    generation++;
    pendingCue = null;
    clearDeathTimer();
    stopScheduler();
    stopVoices();
    if (!context) return;
    duckUntil = 0;
    music.gain.cancelScheduledValues(context.currentTime);
    music.gain.setValueAtTime(0, context.currentTime);
    setLevel(master.gain, 0, 0.012);
    if (suspend && context.state !== 'closed') {
      try {
        Promise.resolve(context.suspend()).then(() => {
          // A mute/visibility suspension may finish after a new play gesture.
          if (canPlay()) void unlock();
        }).catch(() => {});
      } catch (_) {}
    }
  }

  function start() {
    if (phase !== 'playing') {
      silence();
      phase = 'playing';
      started = true;
      stepIndex = 0;
      for (const key of Object.keys(lastCue)) delete lastCue[key];
    }
    return unlock();
  }

  function reset() {
    phase = 'ready';
    started = false;
    silence();
  }

  function duck(duration = 0.3) {
    const time = context.currentTime;
    duckUntil = Math.max(duckUntil, time + duration);
    hold(music.gain, time);
    music.gain.linearRampToValueAtTime(MUSIC_GAIN * 0.43, time + 0.025);
    music.gain.setValueAtTime(MUSIC_GAIN * 0.43, duckUntil);
    music.gain.linearRampToValueAtTime(MUSIC_GAIN, duckUntil + 0.18);
  }

  function cue(name, data = {}) {
    if (!(name in cooldown) || !canPlay() || !context) return false;
    if (context.state !== 'running') {
      pendingCue = {name, data, time: nowMs()};
      return false;
    }
    const time = context.currentTime;
    if (time - (lastCue[name] ?? -Infinity) < cooldown[name]) return false;
    lastCue[name] = time;
    counts[name] = (counts[name] || 0) + 1;
    const at = time + 0.012;
    const combo = Math.min(4, Math.max(0, (Number(data.combo) || 1) - 1));
    if (name === 'jump') tone(61, at, 0.13, 0.12, 'effects', 'sine', 78);
    else if (name === 'flap') {
      wingbeat(at);
    } else if (name === 'fly') {
      duck(0.40);
      wingbeat(at);
      wingbeat(at + 0.17, 0.82);
    } else if (name === 'coin') {
      duck(0.20);
      tone(84 + combo, at, 0.15, 0.18, 'effects', 'bell');
      tone(91 + combo, at + 0.075, 0.22, 0.15, 'effects', 'bell');
    } else if (name === 'powerup') {
      duck(0.40);
      [76, 79, 84, 88].forEach((pitch, i) => tone(pitch + combo, at + i * 0.065, 0.24, 0.15 - i * 0.012, 'effects', 'bell'));
      breath(at, 0.20, 0.035, 1000, 2200);
    } else if (name === 'evolve') {
      // A low, warm fanfare resolving into a held chord, separate from coin bells.
      duck(0.85);
      tone(67, at, 0.14, 0.10, 'effects', 'triangle', null, 0.035);
      tone(71, at + 0.14, 0.16, 0.11, 'effects', 'triangle', null, 0.045);
      [60, 64, 67].forEach(pitch => tone(pitch, at + 0.31, 0.52, 0.055, 'effects', 'triangle', null, 0.16));
      tone(72, at + 0.31, 0.52, 0.075, 'effects', 'triangle', null, 0.16);
    } else if (name === 'boss') {
      duck(0.36);
      tone(52, at, 0.17, 0.17, 'effects', 'soft', 43);
      tone(55, at + 0.17, 0.20, 0.16, 'effects', 'soft', 45);
    } else if (name === 'cave') {
      duck(0.45);
      [81, 76, 72].forEach((pitch, i) => tone(pitch, at + i * 0.11, 0.23, 0.12, 'effects', 'sine'));
      breath(at, 0.32, 0.024, 1200, 600);
    } else if (name === 'meteor') {
      duck(0.28);
      tone(90, at, 0.12, 0.105, 'effects', 'sine', 82);
      tone(85, at + 0.13, 0.14, 0.10, 'effects', 'sine', 76);
    }
    return true;
  }

  function die() {
    if (phase !== 'playing' || !started) return;
    phase = 'dead';
    silence();
    if (!context || context.state !== 'running' || muted || !visible()) return;
    counts.death = (counts.death || 0) + 1;
    const ticket = generation;
    const at = context.currentTime + 0.014;
    setLevel(master.gain, MASTER_GAIN, 0.008);
    tone(48, at, 0.09, 0.09, 'effects', 'sine', 36);
    [72, 68, 65].forEach((pitch, i) => tone(pitch, at + 0.06 + i * 0.20, i === 2 ? 0.42 : 0.23, 0.14 - i * 0.015, 'effects', 'soft'));
    deathTimer = window.setTimeout(() => {
      deathTimer = null;
      if (generation === ticket && phase === 'dead') silence(true);
    }, 1050);
  }

  function setMuted(value) {
    muted = Boolean(value);
    try { localStorage.setItem(PREF, muted ? '1' : '0'); } catch (_) {}
    if (muted) silence(true);
    else if (canPlay()) void unlock();
    return muted;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) silence(true);
    else if (canPlay()) void unlock();
  });
  window.addEventListener('pagehide', () => {
    pageHidden = true;
    silence(true);
  });
  window.addEventListener('pageshow', () => {
    pageHidden = false;
    if (canPlay()) void unlock();
  });

  window.DinoAudio = Object.freeze({
    start, unlock, reset, die, cue, setMuted,
    isMuted: () => muted,
    getState: () => ({phase, muted, started, available: Boolean(Context) && !failed,
      hasContext: Boolean(context), contextState: context?.state || 'not-created',
      schedulerActive: scheduler !== null, activeVoices: voices.size,
      cueCounts: {...counts}, melodyStep: stepIndex})
  });
})();
