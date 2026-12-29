/* ==========================================================================
   Chimedrop — Pentatonic Marble Music Machine
   100% client-side 2D capsule physics, Web Audio synth, URL hash sharing
   ========================================================================== */

(function () {
  "use strict";

  // ------------------------------------------------------------------------
  // Constants & Virtual Coordinate Space
  // ------------------------------------------------------------------------
  const WORLD_W = 1000;
  const WORLD_H = 625;
  const GRAVITY = 680;
  const SUBSTEPS = 8;
  const MAX_MARBLES = 28;
  const MARBLE_R = 9;
  const BAR_HALF_THICK = 4.5;
  const PIN_R = 14;
  const EMITTER_R = 16;
  const MAX_SPEED = 920;
  const MIN_BAR_LEN = 26;
  const MAX_BAR_LEN = 310;
  const NOTE_COUNT = 15;
  const RECORD_MAX_MS = 10000;

  const SUBDIVISIONS = [
    { beats: 2, label: "1/2" },
    { beats: 1, label: "1/4" },
    { beats: 0.5, label: "1/8" },
    { beats: 2 / 3, label: "1/3" },
    { beats: 4, label: "1/1" }
  ];

  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

  const SCALES = {
    major_pent: { label: "Major Pentatonic", rootMidi: 48, intervals: [0, 2, 4, 7, 9] },     // C3
    hirajoshi:  { label: "Hirajoshi Koto",   rootMidi: 48, intervals: [0, 1, 5, 6, 10] },    // C3
    minor_pent: { label: "Minor Pentatonic", rootMidi: 45, intervals: [0, 3, 5, 7, 10] },    // A2
    lydian:     { label: "Lydian Dream",     rootMidi: 53, intervals: [0, 2, 4, 6, 7, 11] }, // F3
    sakura:     { label: "Sakura",           rootMidi: 50, intervals: [0, 1, 5, 7, 8] }      // D3
  };

  // Warm studio pigments across pitch degrees (zero purple/neon clichés)
  const PITCH_COLORS_DARK = [
    "#D95D39", "#C97B3B", "#E09F3E", "#4F9D69", "#4A8FE7"
  ];
  const PITCH_COLORS_LIGHT = [
    "#C44A27", "#A96024", "#B8791E", "#357A4D", "#2B6BC2"
  ];

  // ------------------------------------------------------------------------
  // Tested Mathematical Contraption Presets (1000 x 625 virtual world)
  // ------------------------------------------------------------------------
  const PRESETS = {
    polyrhythm: {
      scale: "major_pent",
      instrument: "marimba",
      bpm: 108,
      wrapFloor: true,
      pieces: [
        { type: "emitter", x: 190, y: 58, vx: 38, vy: 10, subdivIndex: 0 },
        { type: "emitter", x: 785, y: 58, vx: -42, vy: 10, subdivIndex: 3 },
        { type: "bar", x1: 115, y1: 155, x2: 295, y2: 215 },
        { type: "bar", x1: 312, y1: 268, x2: 442, y2: 322 },
        { type: "bounce", x1: 455, y1: 432, x2: 565, y2: 422 },
        { type: "bar", x1: 635, y1: 500, x2: 815, y2: 465 },
        { type: "bar", x1: 685, y1: 208, x2: 865, y2: 148 },
        { type: "bar", x1: 562, y1: 316, x2: 686, y2: 262 },
        { type: "pin", x: 500, y: 175, noteIndex: 13 },
        { type: "pin", x: 405, y: 205, noteIndex: 10 },
        { type: "pin", x: 502, y: 372, noteIndex: 14 }
      ]
    },

    fountain: {
      scale: "lydian",
      instrument: "celesta",
      bpm: 116,
      wrapFloor: true,
      pieces: [
        { type: "emitter", x: 500, y: 66, vx: 65, vy: 0, subdivIndex: 0 },
        { type: "emitter", x: 500, y: 66, vx: -65, vy: 0, subdivIndex: 1 },
        { type: "bounce", x1: 310, y1: 362, x2: 458, y2: 420 },
        { type: "bounce", x1: 542, y1: 420, x2: 690, y2: 362 },
        { type: "bar", x1: 95, y1: 260, x2: 245, y2: 365 },
        { type: "bar", x1: 755, y1: 365, x2: 905, y2: 260 },
        { type: "bounce", x1: 185, y1: 535, x2: 385, y2: 558 },
        { type: "bounce", x1: 615, y1: 558, x2: 815, y2: 535 },
        { type: "pin", x: 255, y: 195, noteIndex: 12 },
        { type: "pin", x: 455, y: 182, noteIndex: 10 },
        { type: "pin", x: 545, y: 182, noteIndex: 11 },
        { type: "pin", x: 745, y: 195, noteIndex: 13 },
        { type: "pin", x: 500, y: 270, noteIndex: 14 }
      ]
    },

    spiral: {
      scale: "hirajoshi",
      instrument: "kalimba",
      bpm: 112,
      wrapFloor: true,
      pieces: [
        { type: "emitter", x: 205, y: 54, vx: 22, vy: 0, subdivIndex: 0 },
        { type: "emitter", x: 645, y: 54, vx: -18, vy: 0, subdivIndex: 3 },
        { type: "bar", x1: 165, y1: 138, x2: 295, y2: 174 },
        { type: "bar", x1: 295, y1: 252, x2: 455, y2: 214 },
        { type: "bar", x1: 210, y1: 326, x2: 410, y2: 374 },
        { type: "bar", x1: 425, y1: 456, x2: 660, y2: 398 },
        { type: "bar", x1: 85, y1: 492, x2: 295, y2: 536 },
        { type: "bar", x1: 590, y1: 172, x2: 710, y2: 138 },
        { type: "bounce", x1: 315, y1: 538, x2: 475, y2: 525 },
        { type: "pin", x: 520, y: 155, noteIndex: 13 }
      ]
    },

    windchime: {
      scale: "sakura",
      instrument: "kalimba",
      bpm: 96,
      wrapFloor: true,
      pieces: [
        { type: "emitter", x: 245, y: 52, vx: 12, vy: 0, subdivIndex: 0 },
        { type: "emitter", x: 500, y: 44, vx: -8, vy: 0, subdivIndex: 3 },
        { type: "emitter", x: 755, y: 52, vx: -14, vy: 0, subdivIndex: 1 },
        { type: "pin", x: 255, y: 165, noteIndex: 14 },
        { type: "pin", x: 495, y: 155, noteIndex: 13 },
        { type: "pin", x: 740, y: 165, noteIndex: 12 },
        { type: "pin", x: 318, y: 265, noteIndex: 11 },
        { type: "pin", x: 425, y: 270, noteIndex: 9 },
        { type: "bar", x1: 125, y1: 375, x2: 260, y2: 398 },
        { type: "bar", x1: 345, y1: 390, x2: 470, y2: 365 },
        { type: "bar", x1: 530, y1: 372, x2: 685, y2: 400 },
        { type: "bar", x1: 730, y1: 405, x2: 880, y2: 372 },
        { type: "bar", x1: 195, y1: 508, x2: 410, y2: 538 },
        { type: "bar", x1: 585, y1: 538, x2: 805, y2: 508 },
        { type: "bounce", x1: 445, y1: 545, x2: 555, y2: 545 }
      ]
    },

    blank: {
      scale: "major_pent",
      instrument: "marimba",
      bpm: 108,
      wrapFloor: true,
      pieces: [
        { type: "emitter", x: 500, y: 74, vx: 0, vy: 0, subdivIndex: 0 }
      ]
    }
  };

  // ------------------------------------------------------------------------
  // State
  // ------------------------------------------------------------------------
  const state = {
    scale: "major_pent",
    instrument: "marimba",
    bpm: 108,
    wrapFloor: true,
    playing: true,
    muted: false,
    theme: "dark",
    tool: "bar",
    pieces: [],
    marbles: [],
    ripples: [],
    undoStack: [],
    nextId: 1,
    beatPhase: 0,
    audioUnlocked: false,
    hoverPieceId: null,
    drag: null,
    pointerWorld: { x: WORLD_W / 2, y: WORLD_H / 2 },
    isRecording: false,
    recordStartMs: 0,
    lastFrameMs: performance.now(),
    toastTimer: null,
    lastPreviewNote: -1
  };

  // Canvas & transform
  const canvas = document.getElementById("stage-canvas");
  const ctx = canvas.getContext("2d");
  const scopeCanvas = document.getElementById("audio-scope");
  const scopeCtx = scopeCanvas ? scopeCanvas.getContext("2d") : null;
  const stageWrapper = document.getElementById("stage-wrapper");

  let view = { width: 1000, height: 625, dpr: 1, scale: 1, offsetX: 0, offsetY: 0 };

  // Audio graph refs
  let audioCtx = null;
  let masterGain = null;
  let compressor = null;
  let reverbNode = null;
  let wetGain = null;
  let dryGain = null;
  let analyser = null;
  let mediaDest = null;
  let mediaRecorder = null;
  let recordedChunks = [];
  let recordTimer = null;
  let scopeData = new Uint8Array(128);
  let lastClinkMs = 0;

  // ------------------------------------------------------------------------
  // Utility Helpers
  // ------------------------------------------------------------------------
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function dist2D(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function getScaleNotes(scaleKey) {
    const sc = SCALES[scaleKey] || SCALES.major_pent;
    const notes = [];
    const perOctave = sc.intervals.length;
    for (let i = 0; i < NOTE_COUNT; i++) {
      const oct = Math.floor(i / perOctave);
      const deg = i % perOctave;
      const midi = sc.rootMidi + oct * 12 + sc.intervals[deg];
      const name = NOTE_NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
      notes.push({
        index: i,
        midi,
        freq: midiToFreq(midi),
        name,
        degree: deg
      });
    }
    return notes;
  }

  function lengthToNoteIndex(len) {
    // Shorter bar -> higher note; longer bar -> deeper note
    const norm = 1 - clamp((len - 34) / (260 - 34), 0, 1);
    return clamp(Math.round(norm * (NOTE_COUNT - 1)), 0, NOTE_COUNT - 1);
  }

  function yToNoteIndex(y) {
    const norm = 1 - clamp((y - 70) / (WORLD_H - 140), 0, 1);
    return clamp(Math.round(norm * (NOTE_COUNT - 1)), 0, NOTE_COUNT - 1);
  }

  function getPitchColor(noteIndex) {
    const palette = state.theme === "light" ? PITCH_COLORS_LIGHT : PITCH_COLORS_DARK;
    return palette[Math.abs(noteIndex) % palette.length];
  }

  function getThemeColors() {
    if (state.theme === "light") {
      return {
        stageBg: "#FAF7F1",
        frameBorder: "#D9D2C4",
        ink: "#1C1A17",
        inkMuted: "#6B645B",
        marbleCore: "#1C1A17",
        marbleSpec: "#FDFBF7",
        emitterFill: "#EDE7D9",
        emitterStroke: "#1C1A17",
        bounceCore: "#1C1A17",
        pinRim: "#FAF7F1",
        watermark: "rgba(28, 26, 23, 0.36)"
      };
    }
    return {
      stageBg: "#11100E",
      frameBorder: "#24211D",
      ink: "#F3EFE6",
      inkMuted: "#9E9689",
      marbleCore: "#F3EFE6",
      marbleSpec: "#FFFFFF",
      emitterFill: "#24211D",
      emitterStroke: "#E09F3E",
      bounceCore: "#F3EFE6",
      pinRim: "#11100E",
      watermark: "rgba(243, 239, 230, 0.38)"
    };
  }

  function showToast(msg, durationMs = 2200) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("visible");
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.classList.remove("visible");
    }, durationMs);
  }

  // ------------------------------------------------------------------------
  // Piece Construction & Undo
  // ------------------------------------------------------------------------
  function makePiece(raw) {
    const p = {
      id: state.nextId++,
      type: raw.type,
      vibAmp: 0,
      vibPhase: 0,
      vibSign: 1,
      lastHitAt: 0,
      glow: 0,
      pulse: 0
    };
    if (raw.type === "bar" || raw.type === "bounce") {
      p.x1 = raw.x1;
      p.y1 = raw.y1;
      p.x2 = raw.x2;
      p.y2 = raw.y2;
      p.length = dist2D(p.x1, p.y1, p.x2, p.y2);
      p.noteIndex = typeof raw.noteIndex === "number" ? clamp(raw.noteIndex, 0, NOTE_COUNT - 1) : lengthToNoteIndex(p.length);
    } else if (raw.type === "pin") {
      p.x = raw.x;
      p.y = raw.y;
      p.r = PIN_R;
      p.noteIndex = typeof raw.noteIndex === "number" ? clamp(raw.noteIndex, 0, NOTE_COUNT - 1) : yToNoteIndex(p.y);
    } else if (raw.type === "emitter") {
      p.x = raw.x;
      p.y = raw.y;
      p.vx = raw.vx || 0;
      p.vy = raw.vy || 0;
      p.subdivIndex = clamp(typeof raw.subdivIndex === "number" ? raw.subdivIndex : 0, 0, SUBDIVISIONS.length - 1);
      p.lastBeatStep = -1;
      p.flash = 0;
    }
    return p;
  }

  function snapshotPieces() {
    return state.pieces.map((p) => {
      if (p.type === "bar" || p.type === "bounce") {
        return { type: p.type, x1: Math.round(p.x1), y1: Math.round(p.y1), x2: Math.round(p.x2), y2: Math.round(p.y2) };
      }
      if (p.type === "pin") {
        return { type: "pin", x: Math.round(p.x), y: Math.round(p.y), noteIndex: p.noteIndex };
      }
      return {
        type: "emitter",
        x: Math.round(p.x),
        y: Math.round(p.y),
        vx: Math.round(p.vx),
        vy: Math.round(p.vy),
        subdivIndex: p.subdivIndex
      };
    });
  }

  function pushUndo() {
    state.undoStack.push(snapshotPieces());
    if (state.undoStack.length > 40) state.undoStack.shift();
  }

  function undo() {
    if (state.undoStack.length === 0) {
      showToast("Nothing to undo");
      return;
    }
    const prev = state.undoStack.pop();
    state.pieces = prev.map(makePiece);
    syncHashSilently();
    showToast("Undid last change");
  }

  // ------------------------------------------------------------------------
  // Web Audio Synthesizer (Procedural Warm Hall Reverb + 4 Voices)
  // ------------------------------------------------------------------------
  function buildImpulseResponse(context, durationSec, decay) {
    const sampleRate = context.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const impulse = context.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        // Gentle low-pass smoothing on noise tail for warm wooden hall tone
        const n = (Math.random() * 2 - 1) * env;
        data[i] = i > 0 ? data[i - 1] * 0.42 + n * 0.58 : n;
      }
    }
    return impulse;
  }

  function ensureAudio() {
    if (!audioCtx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return false;
      audioCtx = new AudioCtor();

      compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.16;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = state.muted ? 0 : 0.78;

      dryGain = audioCtx.createGain();
      dryGain.gain.value = 0.86;

      wetGain = audioCtx.createGain();
      wetGain.gain.value = 0.28;

      reverbNode = audioCtx.createConvolver();
      reverbNode.buffer = buildImpulseResponse(audioCtx, 1.75, 2.8);

      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      scopeData = new Uint8Array(analyser.frequencyBinCount);

      dryGain.connect(compressor);
      reverbNode.connect(wetGain);
      wetGain.connect(compressor);

      compressor.connect(masterGain);
      masterGain.connect(analyser);
      analyser.connect(audioCtx.destination);

      if (typeof audioCtx.createMediaStreamDestination === "function") {
        mediaDest = audioCtx.createMediaStreamDestination();
        masterGain.connect(mediaDest);
      }
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    if (!state.audioUnlocked && audioCtx.state !== "closed") {
      state.audioUnlocked = true;
      const banner = document.getElementById("sound-unlock-banner");
      if (banner) banner.classList.add("hidden");
    }
    return true;
  }

  function playNote(noteIndex, velocity, worldX, kind) {
    if (!audioCtx || audioCtx.state !== "running" || state.muted) return;

    const now = audioCtx.currentTime;
    const notes = getScaleNotes(state.scale);
    const nObj = notes[clamp(noteIndex, 0, notes.length - 1)];
    let freq = nObj.freq;

    // Bounce pads hit one warm octave deeper; bell pins shimmer an octave higher
    if (kind === "bounce") freq *= 0.5;
    else if (kind === "pin") freq *= 2.0;

    // Keep playable frequencies comfortable
    if (freq < 65) freq *= 2;
    if (freq > 3200) freq *= 0.5;

    const vel = clamp(velocity, 0.1, 1.0);
    const panNode = audioCtx.createStereoPanner();
    panNode.pan.value = clamp((worldX / WORLD_W) * 1.3 - 0.65, -0.75, 0.75);
    panNode.connect(dryGain);
    panNode.connect(reverbNode);

    const out = audioCtx.createGain();
    out.connect(panNode);

    const inst = kind === "pin" ? "celesta" : state.instrument;

    if (inst === "marimba") {
      // Fundamental with gentle mallet pitch drop + woody 4x harmonic
      const osc = audioCtx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * 1.028, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.013);

      const h4 = audioCtx.createOscillator();
      h4.type = "triangle";
      h4.frequency.setValueAtTime(freq * 3.98, now);

      const h4Gain = audioCtx.createGain();
      h4Gain.gain.setValueAtTime(0.22 * vel, now);
      h4Gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);

      const amp = kind === "bounce" ? 0.34 : 0.28;
      const decay = kind === "bounce" ? 0.45 : 0.78;
      out.gain.setValueAtTime(0.0001, now);
      out.gain.linearRampToValueAtTime(amp * vel, now + 0.004);
      out.gain.exponentialRampToValueAtTime(0.0008, now + decay);

      osc.connect(out);
      h4.connect(h4Gain);
      h4Gain.connect(out);
      osc.start(now);
      h4.start(now);
      osc.stop(now + decay + 0.04);
      h4.stop(now + 0.09);
    } else if (inst === "kalimba") {
      const osc = audioCtx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);

      const tine = audioCtx.createOscillator();
      tine.type = "sine";
      tine.frequency.setValueAtTime(freq * 2.92, now);

      const tineGain = audioCtx.createGain();
      tineGain.gain.setValueAtTime(0.18 * vel, now);
      tineGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.26);

      const decay = 1.2;
      out.gain.setValueAtTime(0.0001, now);
      out.gain.linearRampToValueAtTime(0.25 * vel, now + 0.003);
      out.gain.exponentialRampToValueAtTime(0.0008, now + decay);

      osc.connect(out);
      tine.connect(tineGain);
      tineGain.connect(out);
      osc.start(now);
      tine.start(now);
      osc.stop(now + decay + 0.05);
      tine.stop(now + 0.3);
    } else if (inst === "celesta") {
      // 2-op FM glass bell shimmer
      const carrier = audioCtx.createOscillator();
      const mod = audioCtx.createOscillator();
      const modGain = audioCtx.createGain();

      carrier.type = "sine";
      carrier.frequency.setValueAtTime(freq, now);
      mod.type = "sine";
      mod.frequency.setValueAtTime(freq * 2.0, now);

      modGain.gain.setValueAtTime(freq * 0.65 * vel, now);
      modGain.gain.exponentialRampToValueAtTime(1.0, now + 0.55);

      const decay = kind === "pin" ? 1.55 : 1.4;
      const amp = kind === "pin" ? 0.14 : 0.22;
      out.gain.setValueAtTime(0.0001, now);
      out.gain.linearRampToValueAtTime(amp * vel, now + 0.005);
      out.gain.exponentialRampToValueAtTime(0.0008, now + decay);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(out);
      carrier.start(now);
      mod.start(now);
      carrier.stop(now + decay + 0.06);
      mod.stop(now + decay + 0.06);
    } else {
      // Analog Pluck: detuned triangle + sawtooth through resonant LP envelope
      const oscA = audioCtx.createOscillator();
      const oscB = audioCtx.createOscillator();
      oscA.type = "triangle";
      oscB.type = "sawtooth";
      oscA.frequency.setValueAtTime(freq, now);
      oscB.frequency.setValueAtTime(freq, now);
      oscA.detune.value = -5;
      oscB.detune.value = 5;

      const mixB = audioCtx.createGain();
      mixB.gain.value = 0.28;

      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.Q.value = 2.6;
      filter.frequency.setValueAtTime(Math.min(4800, 1200 + vel * 2400), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.15), now + 0.42);

      const decay = 0.85;
      out.gain.setValueAtTime(0.0001, now);
      out.gain.linearRampToValueAtTime(0.24 * vel, now + 0.005);
      out.gain.exponentialRampToValueAtTime(0.0008, now + decay);

      oscA.connect(filter);
      oscB.connect(mixB);
      mixB.connect(filter);
      filter.connect(out);

      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + decay + 0.05);
      oscB.stop(now + decay + 0.05);
    }

    // Disconnect pan node after voice completes
    setTimeout(() => {
      try {
        panNode.disconnect();
      } catch (_) {}
    }, 1900);
  }

  function playGlassClink(intensity, worldX) {
    if (!audioCtx || audioCtx.state !== "running" || state.muted) return;
    const nowMs = performance.now();
    if (nowMs - lastClinkMs < 48) return;
    lastClinkMs = nowMs;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    const pan = audioCtx.createStereoPanner();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1900 + Math.random() * 900, now);
    g.gain.setValueAtTime(0.045 * clamp(intensity, 0.2, 1), now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.055);
    pan.pan.value = clamp((worldX / WORLD_W) * 1.2 - 0.6, -0.7, 0.7);
    osc.connect(g);
    g.connect(pan);
    pan.connect(dryGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  function playPreviewTick(noteIndex, worldX) {
    if (noteIndex === state.lastPreviewNote) return;
    state.lastPreviewNote = noteIndex;
    playNote(noteIndex, 0.22, worldX, state.tool === "bounce" ? "bounce" : "bar");
  }

  // ------------------------------------------------------------------------
  // Marble Spawning & Ripple Effects
  // ------------------------------------------------------------------------
  function spawnMarble(x, y, vx, vy, color) {
    if (state.marbles.length >= MAX_MARBLES) {
      state.marbles.shift();
    }
    const colors = getThemeColors();
    state.marbles.push({
      x,
      y,
      vx,
      vy,
      r: MARBLE_R,
      color: color || colors.marbleCore,
      trail: [],
      age: 0,
      hitCount: 0,
      stuckTime: 0
    });
  }

  function spawnRipple(x, y, color, maxR) {
    state.ripples.push({
      x,
      y,
      r: 8,
      maxR: maxR || 56,
      alpha: 0.72,
      color
    });
  }

  function emitFromEmitter(em) {
    // Give emitter slight organic warmth while keeping trajectories crisp & musical
    const angle = Math.atan2(em.vy, em.vx);
    const hasAim = Math.hypot(em.vx, em.vy) > 4;
    const ox = hasAim ? Math.cos(angle) * (EMITTER_R + 4) : 0;
    const oy = hasAim ? Math.sin(angle) * (EMITTER_R + 4) : (EMITTER_R + 4);
    const speed = Math.hypot(em.vx, em.vy);
    const startVx = hasAim ? em.vx : (Math.random() - 0.5) * 4;
    const startVy = hasAim ? em.vy : 10;
    spawnMarble(em.x + ox, em.y + oy, startVx, startVy, speed > 8 ? getPitchColor(em.subdivIndex + 2) : null);
    em.flash = 1.0;
  }

  // ------------------------------------------------------------------------
  // 8x Sub-Stepped 2D Capsule Physics Engine
  // ------------------------------------------------------------------------
  function stepPhysics(frameDt) {
    const clampedDt = Math.min(frameDt, 1 / 30);
    const dt = clampedDt / SUBSTEPS;
    const nowMs = performance.now();

    // Update beat-synced emitters
    const beatsPerSec = state.bpm / 60;
    const prevBeat = state.beatPhase;
    state.beatPhase += beatsPerSec * clampedDt;

    for (const p of state.pieces) {
      if (p.type === "emitter") {
        const div = SUBDIVISIONS[p.subdivIndex].beats;
        const stepNow = Math.floor(state.beatPhase / div);
        const stepPrev = Math.floor(prevBeat / div);
        if (stepNow > stepPrev || p.lastBeatStep === -1) {
          p.lastBeatStep = stepNow;
          emitFromEmitter(p);
        }
        if (p.flash > 0) p.flash = Math.max(0, p.flash - clampedDt * 3.8);
      }
      if (p.vibAmp > 0.02) {
        p.vibPhase += clampedDt * 42;
        p.vibAmp *= Math.exp(-clampedDt * 8.4);
      } else {
        p.vibAmp = 0;
      }
      if (p.glow > 0.01) {
        p.glow = Math.max(0, p.glow - clampedDt * 2.8);
      }
      if (p.pulse > 0.01) {
        p.pulse = Math.max(0, p.pulse - clampedDt * 3.2);
      }
    }

    // Sub-step integration & collisions
    for (let s = 0; s < SUBSTEPS; s++) {
      for (let i = state.marbles.length - 1; i >= 0; i--) {
        const m = state.marbles[i];
        m.vy += GRAVITY * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.age += dt;

        // Soft wall bounces keep action on-stage when wrapping floor
        if (m.x - m.r < 12) {
          m.x = 12 + m.r;
          m.vx = Math.abs(m.vx) * 0.72;
        } else if (m.x + m.r > WORLD_W - 12) {
          m.x = WORLD_W - 12 - m.r;
          m.vx = -Math.abs(m.vx) * 0.72;
        }

        // Collide against pieces
        for (const p of state.pieces) {
          if (p.type === "bar" || p.type === "bounce") {
            resolveMarbleSegment(m, p, nowMs);
          } else if (p.type === "pin") {
            resolveMarblePin(m, p, nowMs);
          }
        }

        // Speed clamp to avoid tunneling or runaway bounces
        const spd = Math.hypot(m.vx, m.vy);
        if (spd > MAX_SPEED) {
          const k = MAX_SPEED / spd;
          m.vx *= k;
          m.vy *= k;
        }

        // Floor wrap / cleanup
        if (m.y - m.r > WORLD_H + 26) {
          if (state.wrapFloor && m.age < 26) {
            m.y = -18;
            m.vx *= 0.42;
            m.vy = 110;
            m.trail.length = 0;
          } else {
            state.marbles.splice(i, 1);
          }
        } else if (m.y < -280 || m.age > 34) {
          state.marbles.splice(i, 1);
        }
      }

      // Pairwise marble-to-marble elastic collisions
      for (let i = 0; i < state.marbles.length; i++) {
        const a = state.marbles[i];
        for (let j = i + 1; j < state.marbles.length; j++) {
          const b = state.marbles[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d2 = dx * dx + dy * dy;
          const minD = a.r + b.r;
          if (d2 > 0 && d2 < minD * minD) {
            const d = Math.sqrt(d2);
            const nx = dx / d;
            const ny = dy / d;
            const overlap = (minD - d) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              const imp = -(1 + 0.85) * vn * 0.5;
              a.vx -= imp * nx;
              a.vy -= imp * ny;
              b.vx += imp * nx;
              b.vy += imp * ny;
              if (Math.abs(vn) > 150) {
                playGlassClink(Math.abs(vn) / 480, (a.x + b.x) * 0.5);
              }
            }
          }
        }
      }
    }

    // Record silky trail points once per visual frame
    for (const m of state.marbles) {
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 16) m.trail.shift();
      // Gentle recycle if trapped nearly stationary
      if (Math.hypot(m.vx, m.vy) < 16) {
        m.stuckTime += clampedDt;
        if (m.stuckTime > 2.2) {
          m.vy = -180;
          m.vx = (Math.random() - 0.5) * 140;
          m.stuckTime = 0;
        }
      } else {
        m.stuckTime = 0;
      }
    }

    // Expand acoustic ripples
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i];
      rp.r += (rp.maxR - rp.r) * Math.min(1, clampedDt * 8.5) + clampedDt * 18;
      rp.alpha -= clampedDt * 1.85;
      if (rp.alpha <= 0.01) state.ripples.splice(i, 1);
    }
  }

  function resolveMarbleSegment(m, p, nowMs) {
    const abx = p.x2 - p.x1;
    const aby = p.y2 - p.y1;
    const abLenSq = abx * abx + aby * aby;
    if (abLenSq < 1) return;

    const apx = m.x - p.x1;
    const apy = m.y - p.y1;
    const t = clamp((apx * abx + apy * aby) / abLenSq, 0, 1);
    const cx = p.x1 + abx * t;
    const cy = p.y1 + aby * t;

    let dx = m.x - cx;
    let dy = m.y - cy;
    const dist = Math.hypot(dx, dy);
    const minDist = m.r + BAR_HALF_THICK;

    if (dist < minDist) {
      let nx, ny;
      if (dist > 0.0001) {
        nx = dx / dist;
        ny = dy / dist;
      } else {
        const len = Math.sqrt(abLenSq);
        nx = -aby / len;
        ny = abx / len;
      }

      // Separate cleanly along normal
      const pen = minDist - dist;
      m.x += nx * (pen + 0.02);
      m.y += ny * (pen + 0.02);

      const vn = m.vx * nx + m.vy * ny;
      if (vn < 0) {
        const isBounce = p.type === "bounce";
        const restitution = isBounce ? 1.34 : 0.72;
        const tx = -ny;
        const ty = nx;
        const vt = m.vx * tx + m.vy * ty;

        let newVn = -vn * restitution;
        if (isBounce && newVn < 420) {
          newVn = Math.min(540, Math.max(newVn, 420));
        }
        const friction = isBounce ? 0.992 : 0.985;
        m.vx = tx * (vt * friction) + nx * newVn;
        m.vy = ty * (vt * friction) + ny * newVn;

        if (Math.abs(vn) > 18 && nowMs - p.lastHitAt > 58) {
          p.lastHitAt = nowMs;
          const vel = clamp(Math.abs(vn) / 460, 0.14, 1.0);
          p.vibAmp = Math.min(11, 3 + vel * 8);
          p.vibPhase = 0;
          // Determine side of segment hit for bend direction
          const segLen = Math.sqrt(abLenSq);
          const sNormX = -aby / segLen;
          const sNormY = abx / segLen;
          p.vibSign = (nx * sNormX + ny * sNormY) >= 0 ? -1 : 1;
          p.glow = 1.0;

          const col = isBounce ? (state.theme === "light" ? "#C44A27" : "#D95D39") : getPitchColor(p.noteIndex);
          m.color = col;
          m.hitCount++;
          spawnRipple(cx, cy, col, isBounce ? 74 : 52 + vel * 20);
          playNote(p.noteIndex, vel, cx, isBounce ? "bounce" : "bar");
        }
      }
    }
  }

  function resolveMarblePin(m, p, nowMs) {
    const dx = m.x - p.x;
    const dy = m.y - p.y;
    const dist = Math.hypot(dx, dy);
    const minDist = m.r + p.r;

    if (dist < minDist && dist > 0.0001) {
      const nx = dx / dist;
      const ny = dy / dist;
      m.x += nx * (minDist - dist + 0.02);
      m.y += ny * (minDist - dist + 0.02);

      const vn = m.vx * nx + m.vy * ny;
      if (vn < 0) {
        const restitution = 0.88;
        m.vx -= (1 + restitution) * vn * nx;
        m.vy -= (1 + restitution) * vn * ny;

        if (Math.abs(vn) > 16 && nowMs - p.lastHitAt > 58) {
          p.lastHitAt = nowMs;
          const vel = clamp(Math.abs(vn) / 420, 0.16, 1.0);
          p.pulse = 1.0;
          p.glow = 1.0;
          const col = getPitchColor(p.noteIndex);
          m.color = col;
          m.hitCount++;
          spawnRipple(p.x, p.y, col, 62 + vel * 18);
          playNote(p.noteIndex, vel, p.x, "pin");
        }
      }
    }
  }

  // ------------------------------------------------------------------------
  // Coordinate Mapping & Resize Handling
  // ------------------------------------------------------------------------
  function resizeCanvas() {
    if (!stageWrapper) return;
    const rect = stageWrapper.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.width = Math.max(200, rect.width);
    view.height = Math.max(200, rect.height);
    view.dpr = dpr;

    canvas.width = Math.round(view.width * dpr);
    canvas.height = Math.round(view.height * dpr);

    // Uniform scale preserving deterministic 1000x625 world physics
    const padX = view.width < 520 ? 6 : 24;
    const padY = view.height < 420 ? 8 : 20;
    const sx = (view.width - padX * 2) / WORLD_W;
    const sy = (view.height - padY * 2) / WORLD_H;
    view.scale = Math.min(sx, sy);
    view.offsetX = (view.width - WORLD_W * view.scale) * 0.5;
    view.offsetY = (view.height - WORLD_H * view.scale) * 0.5;
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - view.offsetX) / view.scale,
      y: (sy - view.offsetY) / view.scale
    };
  }

  // ------------------------------------------------------------------------
  // Hit Testing (Hover / Erase / Emitter Subdivision Cycle)
  // ------------------------------------------------------------------------
  function distToSegment(px, py, x1, y1, x2, y2) {
    const abx = x2 - x1;
    const aby = y2 - y1;
    const lenSq = abx * abx + aby * aby;
    if (lenSq < 1) return dist2D(px, py, x1, y1);
    const t = clamp(((px - x1) * abx + (py - y1) * aby) / lenSq, 0, 1);
    return dist2D(px, py, x1 + abx * t, y1 + aby * t);
  }

  function findPieceAt(wx, wy, extraTol = 10) {
    for (let i = state.pieces.length - 1; i >= 0; i--) {
      const p = state.pieces[i];
      if (p.type === "emitter") {
        if (dist2D(wx, wy, p.x, p.y) <= EMITTER_R + extraTol) return p;
      } else if (p.type === "pin") {
        if (dist2D(wx, wy, p.x, p.y) <= p.r + extraTol) return p;
      } else {
        if (distToSegment(wx, wy, p.x1, p.y1, p.x2, p.y2) <= BAR_HALF_THICK + extraTol) return p;
      }
    }
    return null;
  }

  // ------------------------------------------------------------------------
  // Rendering (High-Craft Studio Visuals)
  // ------------------------------------------------------------------------
  function render() {
    const colors = getThemeColors();
    const dpr = view.dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clear full canvas with recessed studio stage tone
    ctx.fillStyle = colors.stageBg;
    ctx.fillRect(0, 0, view.width, view.height);

    // Transform into virtual 1000x625 stage
    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.scale, view.scale);

    // Subtle matte acoustic stage border (zero grid lines)
    ctx.strokeStyle = colors.frameBorder;
    ctx.lineWidth = 1;
    roundRectPath(ctx, 12, 12, WORLD_W - 24, WORLD_H - 24, 14);
    ctx.stroke();

    // Clip contents inside the rounded acoustic stage frame
    ctx.save();
    roundRectPath(ctx, 12, 12, WORLD_W - 24, WORLD_H - 24, 14);
    ctx.clip();

    // Subtle brass floor guide indicator when loop floor is enabled
    if (state.wrapFloor) {
      ctx.save();
      ctx.strokeStyle = state.theme === "light" ? "rgba(184, 121, 30, 0.28)" : "rgba(224, 159, 62, 0.24)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.moveTo(48, WORLD_H - 12);
      ctx.lineTo(WORLD_W - 48, WORLD_H - 12);
      ctx.stroke();
      ctx.restore();
    }

    // 1. Acoustic ripples
    for (const rp of state.ripples) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = clamp(rp.alpha, 0, 1);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Pieces (bars, bounce pads, pins, emitters)
    const scaleNotes = getScaleNotes(state.scale);
    for (const p of state.pieces) {
      const isHover = p.id === state.hoverPieceId;
      if (p.type === "bar" || p.type === "bounce") {
        drawBar(p, isHover, colors, scaleNotes);
      } else if (p.type === "pin") {
        drawPin(p, isHover, colors, scaleNotes);
      } else if (p.type === "emitter") {
        drawEmitter(p, isHover, colors);
      }
    }

    // 3. Marble luminous motion trails & spheres
    for (const m of state.marbles) {
      drawMarble(m, colors);
    }

    // 4. Interactive drawing ghost & pitch HUD tooltip
    if (state.drag) {
      drawActiveDrag(state.drag, colors, scaleNotes);
    }

    // 5. Tasteful watermark during active clip recording only
    if (state.isRecording) {
      ctx.save();
      ctx.font = '600 16px "Space Grotesk", sans-serif';
      ctx.fillStyle = colors.watermark;
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText("chimedrop", WORLD_W - 28, WORLD_H - 24);
      ctx.restore();
    }

    ctx.restore(); // end stage clip
    ctx.restore();

    renderScope(colors);
  }

  function drawBar(p, isHover, colors, scaleNotes) {
    const isBounce = p.type === "bounce";
    const col = isBounce ? (state.theme === "light" ? "#C44A27" : "#D95D39") : getPitchColor(p.noteIndex);
    const dx = p.x2 - p.x1;
    const dy = p.y2 - p.y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const midX = (p.x1 + p.x2) * 0.5;
    const midY = (p.y1 + p.y2) * 0.5;

    // Damped transverse string-pluck vibration offset
    const offset = p.vibAmp > 0 ? Math.sin(p.vibPhase) * p.vibAmp * p.vibSign : 0;
    const ctrlX = midX + nx * offset * 1.45;
    const ctrlY = midY + ny * offset * 1.45;

    ctx.save();
    ctx.lineCap = "round";

    // Soft impact bloom halo
    if (p.glow > 0.02) {
      ctx.beginPath();
      ctx.moveTo(p.x1, p.y1);
      ctx.quadraticCurveTo(ctrlX, ctrlY, p.x2, p.y2);
      ctx.strokeStyle = col;
      ctx.globalAlpha = p.glow * 0.28;
      ctx.lineWidth = BAR_HALF_THICK * 2 + 12 * p.glow;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Main physical bar stroke
    ctx.beginPath();
    ctx.moveTo(p.x1, p.y1);
    ctx.quadraticCurveTo(ctrlX, ctrlY, p.x2, p.y2);
    ctx.strokeStyle = isHover && state.tool === "erase" ? colors.inkMuted : col;
    ctx.lineWidth = isBounce ? BAR_HALF_THICK * 2 + 2.5 : BAR_HALF_THICK * 2;
    ctx.stroke();

    // Inner tactile ridge / spring band on bounce pads
    if (isBounce) {
      ctx.beginPath();
      ctx.moveTo(p.x1, p.y1);
      ctx.quadraticCurveTo(ctrlX, ctrlY, p.x2, p.y2);
      ctx.strokeStyle = colors.bounceCore;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.beginPath();
      ctx.moveTo(p.x1, p.y1);
      ctx.quadraticCurveTo(ctrlX, ctrlY, p.x2, p.y2);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.26)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Endpoint machined brass/ink pegs
    for (const [ex, ey] of [[p.x1, p.y1], [p.x2, p.y2]]) {
      ctx.beginPath();
      ctx.arc(ex, ey, isBounce ? 5.2 : 4.2, 0, Math.PI * 2);
      ctx.fillStyle = colors.stageBg;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = col;
      ctx.stroke();
    }

    // Subtle note label on hover or freshly hit (crisp halo for legibility over ripples)
    if (isHover || p.glow > 0.25) {
      const note = scaleNotes[p.noteIndex];
      if (note) {
        const label = isBounce ? `${note.name} ▲` : note.name;
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.globalAlpha = isHover ? 1 : Math.min(1, p.glow * 1.15);
        ctx.lineJoin = "round";
        ctx.lineWidth = 4;
        ctx.strokeStyle = colors.stageBg;
        ctx.strokeText(label, midX, midY - 12);
        ctx.fillStyle = state.theme === "light" ? "#2E2A24" : "#F3EFE6";
        ctx.fillText(label, midX, midY - 12);
      }
    }

    ctx.restore();
  }

  function drawPin(p, isHover, colors, scaleNotes) {
    const col = getPitchColor(p.noteIndex);
    const scaleBoost = 1 + p.pulse * 0.24;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(scaleBoost, scaleBoost);

    if (p.glow > 0.02) {
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 7 * p.glow, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.globalAlpha = p.glow * 0.25;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Outer machined ring
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fillStyle = colors.emitterFill;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = isHover && state.tool === "erase" ? colors.inkMuted : col;
    ctx.stroke();

    // Inner resonant chime dot
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();

    if (isHover || p.glow > 0.2) {
      const note = scaleNotes[p.noteIndex];
      if (note) {
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.lineJoin = "round";
        ctx.lineWidth = 4;
        ctx.strokeStyle = colors.stageBg;
        ctx.strokeText(note.name, 0, -p.r - 6);
        ctx.fillStyle = state.theme === "light" ? "#2E2A24" : "#F3EFE6";
        ctx.fillText(note.name, 0, -p.r - 6);
      }
    }
    ctx.restore();
  }

  function drawEmitter(p, isHover, colors) {
    const div = SUBDIVISIONS[p.subdivIndex];
    const progress = (state.beatPhase % div.beats) / div.beats;
    const hasAim = Math.hypot(p.vx, p.vy) > 4;
    const angle = hasAim ? Math.atan2(p.vy, p.vx) : Math.PI * 0.5;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Subtle aim vector tick
    const aimLen = hasAim ? clamp(Math.hypot(p.vx, p.vy) * 0.34, 18, 36) : 22;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * EMITTER_R, Math.sin(angle) * EMITTER_R);
    ctx.lineTo(Math.cos(angle) * (EMITTER_R + aimLen * 0.65), Math.sin(angle) * (EMITTER_R + aimLen * 0.65));
    ctx.strokeStyle = colors.emitterStroke;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.72;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Circular beat countdown arc
    ctx.beginPath();
    ctx.arc(0, 0, EMITTER_R + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.strokeStyle = colors.emitterStroke;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Main housing
    ctx.beginPath();
    ctx.arc(0, 0, EMITTER_R, 0, Math.PI * 2);
    ctx.fillStyle = p.flash > 0.15 ? colors.emitterStroke : colors.emitterFill;
    ctx.fill();
    ctx.lineWidth = isHover ? 2.5 : 1.8;
    ctx.strokeStyle = isHover && state.tool === "erase" ? colors.inkMuted : colors.emitterStroke;
    ctx.stroke();

    // Subdivision label inside emitter
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = p.flash > 0.15 ? colors.stageBg : colors.ink;
    ctx.fillText(div.label, 0, 0.5);

    ctx.restore();
  }

  function drawMarble(m, colors) {
    // Tapered motion ribbon
    if (m.trail.length > 1) {
      for (let i = 1; i < m.trail.length; i++) {
        const a = m.trail[i - 1];
        const b = m.trail[i];
        if (dist2D(a.x, a.y, b.x, b.y) > 90) continue; // skip wrap jump
        const frac = i / m.trail.length;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = m.color;
        ctx.globalAlpha = frac * 0.34;
        ctx.lineWidth = m.r * 1.45 * frac;
        ctx.lineCap = "round";
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Crisp studio marble sphere with subtle specular highlight
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fillStyle = m.color;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(m.x - m.r * 0.28, m.y - m.r * 0.28, m.r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = colors.marbleSpec;
    ctx.globalAlpha = 0.65;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawActiveDrag(drag, colors, scaleNotes) {
    if (drag.mode === "bar" || drag.mode === "bounce") {
      const len = dist2D(drag.x1, drag.y1, drag.x2, drag.y2);
      if (len < 10) return;

      const clampedLen = Math.min(len, MAX_BAR_LEN);
      const ang = Math.atan2(drag.y2 - drag.y1, drag.x2 - drag.x1);
      const ex = drag.x1 + Math.cos(ang) * clampedLen;
      const ey = drag.y1 + Math.sin(ang) * clampedLen;
      const noteIdx = lengthToNoteIndex(clampedLen);
      const note = scaleNotes[noteIdx];
      const isBounce = drag.mode === "bounce";
      const col = isBounce ? (state.theme === "light" ? "#C44A27" : "#D95D39") : getPitchColor(noteIdx);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(drag.x1, drag.y1);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = col;
      ctx.lineWidth = BAR_HALF_THICK * 2;
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.85;
      ctx.stroke();

      for (const [px, py] of [[drag.x1, drag.y1], [ex, ey]]) {
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = colors.stageBg;
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = col;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Crisp HUD tooltip directly above midpoint showing exact note & Hz
      if (note) {
        const mx = (drag.x1 + ex) * 0.5;
        const my = (drag.y1 + ey) * 0.5 - 22;
        const hz = Math.round(isBounce ? note.freq * 0.5 : note.freq);
        const text = `${isBounce ? "Bounce · " : ""}${note.name} · ${hz} Hz`;
        ctx.font = '500 12px "JetBrains Mono", monospace';
        const tw = ctx.measureText(text).width + 16;
        const bx = clamp(mx - tw / 2, 18, WORLD_W - 18 - tw);
        const by = clamp(my - 14, 18, WORLD_H - 44);

        ctx.fillStyle = state.theme === "light" ? "#1C1A17" : "#F3EFE6";
        roundRectPath(ctx, bx, by, tw, 24, 6);
        ctx.fill();

        ctx.fillStyle = state.theme === "light" ? "#FAF7F1" : "#151412";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, bx + tw / 2, by + 12.5);
      }
      ctx.restore();
    } else if (drag.mode === "emitter") {
      const dx = drag.x2 - drag.x1;
      const dy = drag.y2 - drag.y1;
      const dist = Math.hypot(dx, dy);
      ctx.save();
      ctx.beginPath();
      ctx.arc(drag.x1, drag.y1, EMITTER_R, 0, Math.PI * 2);
      ctx.fillStyle = colors.emitterFill;
      ctx.fill();
      ctx.strokeStyle = colors.emitterStroke;
      ctx.lineWidth = 2;
      ctx.stroke();

      if (dist > 8) {
        ctx.beginPath();
        ctx.moveTo(drag.x1, drag.y1);
        ctx.lineTo(drag.x2, drag.y2);
        ctx.strokeStyle = colors.emitterStroke;
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
  }

  function renderScope(colors) {
    if (!scopeCtx || !scopeCanvas) return;
    const w = scopeCanvas.width;
    const h = scopeCanvas.height;
    scopeCtx.clearRect(0, 0, w, h);
    scopeCtx.beginPath();
    scopeCtx.strokeStyle = state.muted ? colors.inkMuted : (state.theme === "light" ? "#B8791E" : "#E09F3E");
    scopeCtx.lineWidth = 2.2;
    scopeCtx.lineJoin = "round";

    if (!analyser || !state.audioUnlocked || state.muted) {
      scopeCtx.moveTo(0, h / 2);
      scopeCtx.lineTo(w, h / 2);
      scopeCtx.stroke();
      return;
    }

    analyser.getByteTimeDomainData(scopeData);
    const slice = w / scopeData.length;
    for (let i = 0; i < scopeData.length; i++) {
      const v = (scopeData[i] - 128) / 128;
      const x = i * slice;
      const y = h / 2 + v * (h * 0.44);
      if (i === 0) scopeCtx.moveTo(x, y);
      else scopeCtx.lineTo(x, y);
    }
    scopeCtx.stroke();
  }

  function roundRectPath(context, x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  // ------------------------------------------------------------------------
  // URL-Hash Serialization Codec (#m=...)
  // ------------------------------------------------------------------------
  function encodeShareState() {
    const payload = {
      v: 1,
      s: state.scale,
      i: state.instrument,
      b: Math.round(state.bpm),
      w: state.wrapFloor ? 1 : 0,
      p: state.pieces.map((p) => {
        if (p.type === "bar") return ["b", Math.round(p.x1), Math.round(p.y1), Math.round(p.x2), Math.round(p.y2)];
        if (p.type === "bounce") return ["p", Math.round(p.x1), Math.round(p.y1), Math.round(p.x2), Math.round(p.y2)];
        if (p.type === "pin") return ["n", Math.round(p.x), Math.round(p.y), p.noteIndex];
        return ["e", Math.round(p.x), Math.round(p.y), Math.round(p.vx), Math.round(p.vy), p.subdivIndex];
      })
    };
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeShareState(encoded) {
    try {
      let b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const json = new TextDecoder().decode(bytes);
      const data = JSON.parse(json);
      if (!data || !Array.isArray(data.p)) return null;

      const pieces = [];
      for (const row of data.p) {
        if (!Array.isArray(row)) continue;
        if (row[0] === "b" && row.length >= 5) {
          pieces.push({ type: "bar", x1: row[1], y1: row[2], x2: row[3], y2: row[4] });
        } else if (row[0] === "p" && row.length >= 5) {
          pieces.push({ type: "bounce", x1: row[1], y1: row[2], x2: row[3], y2: row[4] });
        } else if (row[0] === "n" && row.length >= 4) {
          pieces.push({ type: "pin", x: row[1], y: row[2], noteIndex: row[3] });
        } else if (row[0] === "e" && row.length >= 6) {
          pieces.push({ type: "emitter", x: row[1], y: row[2], vx: row[3], vy: row[4], subdivIndex: row[5] });
        }
      }
      return {
        scale: SCALES[data.s] ? data.s : "major_pent",
        instrument: ["marimba", "kalimba", "celesta", "synth"].includes(data.i) ? data.i : "marimba",
        bpm: clamp(Number(data.b) || 108, 60, 168),
        wrapFloor: data.w !== 0,
        pieces
      };
    } catch (_) {
      return null;
    }
  }

  function syncHashSilently() {
    try {
      const hash = "#m=" + encodeShareState();
      if (window.history && typeof window.history.replaceState === "function") {
        window.history.replaceState(null, "", hash);
      }
    } catch (_) {}
  }

  function loadFromHashIfPresent() {
    const h = window.location.hash || "";
    if (!h.startsWith("#m=")) return false;
    const decoded = decodeShareState(h.slice(3));
    if (!decoded) return false;
    applyConfig(decoded);
    showToast("Loaded shared contraption");
    return true;
  }

  function applyConfig(cfg) {
    state.scale = cfg.scale;
    state.instrument = cfg.instrument;
    state.bpm = cfg.bpm;
    state.wrapFloor = cfg.wrapFloor;
    state.pieces = cfg.pieces.map(makePiece);
    state.marbles = [];
    state.ripples = [];
    state.beatPhase = 0;

    // Immediately fire all emitters once for instant visual payoff on load
    for (const p of state.pieces) {
      if (p.type === "emitter") {
        p.lastBeatStep = 0;
        emitFromEmitter(p);
      }
    }
    syncControlsUI();
  }

  function loadPreset(key) {
    const preset = PRESETS[key] || PRESETS.polyrhythm;
    pushUndo();
    applyConfig(preset);
    const sel = document.getElementById("preset-select");
    if (sel) sel.value = key;
    syncHashSilently();
  }

  // ------------------------------------------------------------------------
  // 1-Click 10s WebM Clip Recorder (Video + Audio)
  // ------------------------------------------------------------------------
  function toggleRecording() {
    ensureAudio();
    if (state.isRecording) {
      stopRecording();
      return;
    }
    if (typeof MediaRecorder === "undefined" || typeof canvas.captureStream !== "function") {
      showToast("Clip recording isn't supported in this browser");
      return;
    }

    try {
      const videoStream = canvas.captureStream(60);
      const tracks = [...videoStream.getVideoTracks()];
      if (mediaDest && mediaDest.stream) {
        tracks.push(...mediaDest.stream.getAudioTracks());
      }
      const combined = new MediaStream(tracks);
      const mimeTypes = [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm"
      ];
      let chosen = "";
      for (const mt of mimeTypes) {
        if (MediaRecorder.isTypeSupported(mt)) {
          chosen = mt;
          break;
        }
      }

      recordedChunks = [];
      mediaRecorder = new MediaRecorder(combined, chosen ? { mimeType: chosen } : undefined);
      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
      };
      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: mediaRecorder.mimeType || "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `chimedrop-${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        showToast("Clip saved as .webm");
      };

      mediaRecorder.start(200);
      state.isRecording = true;
      state.recordStartMs = performance.now();
      updateRecordButton();

      recordTimer = setInterval(() => {
        const elapsed = performance.now() - state.recordStartMs;
        if (elapsed >= RECORD_MAX_MS) {
          stopRecording();
        } else {
          updateRecordButton();
        }
      }, 200);
      showToast("Recording 10s clip with audio…");
    } catch (_) {
      state.isRecording = false;
      updateRecordButton();
      showToast("Could not start recording");
    }
  }

  function stopRecording() {
    if (!state.isRecording) return;
    state.isRecording = false;
    if (recordTimer) {
      clearInterval(recordTimer);
      recordTimer = null;
    }
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    }
    updateRecordButton();
  }

  function updateRecordButton() {
    const btn = document.getElementById("btn-record");
    const label = document.getElementById("record-label");
    if (!btn || !label) return;
    btn.classList.toggle("recording", state.isRecording);
    if (state.isRecording) {
      const rem = Math.max(0, Math.ceil((RECORD_MAX_MS - (performance.now() - state.recordStartMs)) / 1000));
      label.textContent = `Stop (${rem}s)`;
    } else {
      label.textContent = "Record Clip";
    }
  }

  // ------------------------------------------------------------------------
  // Pointer & Keyboard Interactions
  // ------------------------------------------------------------------------
  function onPointerDown(e) {
    ensureAudio();
    if (e.button === 2) {
      // Right-click erases piece directly
      const pt = screenToWorld(e.clientX, e.clientY);
      const hit = findPieceAt(pt.x, pt.y, 12);
      if (hit) {
        pushUndo();
        state.pieces = state.pieces.filter((p) => p.id !== hit.id);
        syncHashSilently();
      }
      return;
    }

    canvas.setPointerCapture(e.pointerId);
    const pt = screenToWorld(e.clientX, e.clientY);
    state.pointerWorld = pt;
    state.lastPreviewNote = -1;

    if (state.tool === "erase") {
      state.drag = { mode: "erase", erasedAny: false };
      const hit = findPieceAt(pt.x, pt.y, 14);
      if (hit) {
        pushUndo();
        state.pieces = state.pieces.filter((p) => p.id !== hit.id);
        state.drag.erasedAny = true;
        syncHashSilently();
      }
      return;
    }

    if (state.tool === "pin") {
      pushUndo();
      const noteIdx = yToNoteIndex(pt.y);
      const pin = makePiece({ type: "pin", x: clamp(pt.x, 30, WORLD_W - 30), y: clamp(pt.y, 35, WORLD_H - 35), noteIndex: noteIdx });
      pin.pulse = 1;
      pin.glow = 1;
      state.pieces.push(pin);
      spawnRipple(pin.x, pin.y, getPitchColor(noteIdx), 56);
      playNote(noteIdx, 0.5, pin.x, "pin");
      syncHashSilently();
      return;
    }

    if (state.tool === "emitter") {
      const existing = findPieceAt(pt.x, pt.y, 10);
      if (existing && existing.type === "emitter") {
        // Click existing emitter to cycle rhythm subdivision
        pushUndo();
        existing.subdivIndex = (existing.subdivIndex + 1) % SUBDIVISIONS.length;
        existing.lastBeatStep = -1;
        existing.flash = 1;
        showToast(`Dropper set to ${SUBDIVISIONS[existing.subdivIndex].label}`);
        syncHashSilently();
        return;
      }
      state.drag = {
        mode: "emitter",
        x1: clamp(pt.x, 36, WORLD_W - 36),
        y1: clamp(pt.y, 36, WORLD_H - 60),
        x2: pt.x,
        y2: pt.y
      };
      return;
    }

    // Smart gesture for Chime Bar / Bounce Pad: click existing emitter to cycle rhythm, drag to draw, tap empty to drop marble
    state.drag = {
      mode: state.tool,
      x1: pt.x,
      y1: pt.y,
      x2: pt.x,
      y2: pt.y,
      pointerId: e.pointerId
    };
  }

  function onPointerMove(e) {
    const pt = screenToWorld(e.clientX, e.clientY);
    state.pointerWorld = pt;

    if (!state.drag) {
      const hit = findPieceAt(pt.x, pt.y, 11);
      state.hoverPieceId = hit ? hit.id : null;
      return;
    }

    if (state.drag.mode === "erase") {
      const hit = findPieceAt(pt.x, pt.y, 14);
      if (hit) {
        if (!state.drag.erasedAny) {
          pushUndo();
          state.drag.erasedAny = true;
        }
        state.pieces = state.pieces.filter((p) => p.id !== hit.id);
        syncHashSilently();
      }
      return;
    }

    state.drag.x2 = pt.x;
    state.drag.y2 = pt.y;

    if (state.drag.mode === "bar" || state.drag.mode === "bounce") {
      const len = Math.min(MAX_BAR_LEN, dist2D(state.drag.x1, state.drag.y1, state.drag.x2, state.drag.y2));
      if (len >= MIN_BAR_LEN) {
        playPreviewTick(lengthToNoteIndex(len), (state.drag.x1 + state.drag.x2) * 0.5);
      }
    }
  }

  function onPointerUp(e) {
    if (!state.drag) return;
    const d = state.drag;
    state.drag = null;

    if (d.mode === "bar" || d.mode === "bounce") {
      const len = dist2D(d.x1, d.y1, d.x2, d.y2);
      if (len < 14) {
        // Quick tap: cycle emitter if clicked on one, otherwise drop a live marble!
        const hit = findPieceAt(d.x1, d.y1, 10);
        if (hit && hit.type === "emitter") {
          pushUndo();
          hit.subdivIndex = (hit.subdivIndex + 1) % SUBDIVISIONS.length;
          hit.lastBeatStep = -1;
          hit.flash = 1;
          showToast(`Dropper set to ${SUBDIVISIONS[hit.subdivIndex].label}`);
          syncHashSilently();
        } else {
          spawnMarble(clamp(d.x1, 20, WORLD_W - 20), clamp(d.y1, 20, WORLD_H - 30), (Math.random() - 0.5) * 28, 0);
        }
      } else if (len >= 18) {
        pushUndo();
        const clampedLen = clamp(len, MIN_BAR_LEN, MAX_BAR_LEN);
        const ang = Math.atan2(d.y2 - d.y1, d.x2 - d.x1);
        const x1 = clamp(d.x1, 16, WORLD_W - 16);
        const y1 = clamp(d.y1, 16, WORLD_H - 22);
        const x2 = clamp(d.x1 + Math.cos(ang) * clampedLen, 16, WORLD_W - 16);
        const y2 = clamp(d.y1 + Math.sin(ang) * clampedLen, 16, WORLD_H - 22);
        const bar = makePiece({ type: d.mode, x1, y1, x2, y2 });
        bar.vibAmp = 5.5;
        bar.vibPhase = 0;
        bar.glow = 0.85;
        state.pieces.push(bar);
        playNote(bar.noteIndex, 0.55, (x1 + x2) * 0.5, d.mode);
        syncHashSilently();
      }
    } else if (d.mode === "emitter") {
      pushUndo();
      const dx = d.x2 - d.x1;
      const dy = d.y2 - d.y1;
      const aimDist = Math.hypot(dx, dy);
      const scale = 3.2;
      const vx = aimDist > 10 ? clamp(dx * scale, -280, 280) : 0;
      const vy = aimDist > 10 ? clamp(dy * scale, -260, 260) : 0;
      const em = makePiece({ type: "emitter", x: d.x1, y: d.y1, vx, vy, subdivIndex: 0 });
      state.pieces.push(em);
      emitFromEmitter(em);
      syncHashSilently();
    }

    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch (_) {}
  }

  function onWheel(e) {
    // Allow tuning an existing Bell Pin pitch by hovering and scrolling
    const hit = findPieceAt(state.pointerWorld.x, state.pointerWorld.y, 12);
    if (hit && hit.type === "pin") {
      e.preventDefault();
      ensureAudio();
      const delta = e.deltaY < 0 ? 1 : -1;
      hit.noteIndex = clamp(hit.noteIndex + delta, 0, NOTE_COUNT - 1);
      hit.pulse = 0.8;
      hit.glow = 0.9;
      playNote(hit.noteIndex, 0.45, hit.x, "pin");
      syncHashSilently();
    }
  }

  function onKeyDown(e) {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      undo();
      return;
    }

    if (e.code === "Space") {
      e.preventDefault();
      togglePlay();
      return;
    }

    switch (e.key.toLowerCase()) {
      case "1": setTool("bar"); break;
      case "2": setTool("bounce"); break;
      case "3": setTool("pin"); break;
      case "4": setTool("emitter"); break;
      case "5": setTool("erase"); break;
      case "d": dropNow(); break;
      case "m": toggleSound(); break;
    }
  }

  // ------------------------------------------------------------------------
  // UI Binding & Controls Sync
  // ------------------------------------------------------------------------
  function setTool(tool) {
    state.tool = tool;
    document.querySelectorAll("[data-tool]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tool") === tool);
    });
    canvas.classList.toggle("cursor-erase", tool === "erase");
    const hint = document.getElementById("stage-hint");
    if (hint) {
      const messages = {
        bar: "Drag to draw chime bars · Shorter = higher pitch · Tap empty space to drop a marble · Right-click to erase",
        bounce: "Drag to draw deep bounce pads that launch marbles upward · Right-click to erase",
        pin: "Click to place resonant bell pins · Scroll over a bell to change pitch · Right-click to erase",
        emitter: "Click & drag to aim a rhythm dropper · Click an existing dropper to cycle 1/2, 1/4, 1/8, 1/3, 1/1",
        erase: "Click or drag across any piece to remove it · Ctrl/Cmd+Z to undo"
      };
      hint.textContent = messages[tool] || "";
    }
  }

  function toggleSound() {
    ensureAudio();
    state.muted = !state.muted;
    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(state.muted ? 0 : 0.78, audioCtx.currentTime, 0.02);
    }
    syncControlsUI();
  }

  function toggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", state.theme);
    syncControlsUI();
  }

  function togglePlay() {
    ensureAudio();
    state.playing = !state.playing;
    syncControlsUI();
  }

  function toggleWrapFloor() {
    state.wrapFloor = !state.wrapFloor;
    syncControlsUI();
    syncHashSilently();
    showToast(state.wrapFloor ? "Loop floor on" : "Loop floor off");
  }

  function dropNow() {
    ensureAudio();
    let count = 0;
    for (const p of state.pieces) {
      if (p.type === "emitter") {
        emitFromEmitter(p);
        count++;
      }
    }
    if (count === 0) {
      spawnMarble(WORLD_W * 0.5, 62, (Math.random() - 0.5) * 40, 20);
    }
  }

  function clearCanvas() {
    pushUndo();
    state.pieces = [makePiece({ type: "emitter", x: 500, y: 74, vx: 0, vy: 0, subdivIndex: 0 })];
    state.marbles = [];
    state.ripples = [];
    const sel = document.getElementById("preset-select");
    if (sel) sel.value = "blank";
    syncHashSilently();
    showToast("Cleared stage (Ctrl/Cmd+Z to undo)");
  }

  async function shareContraption() {
    ensureAudio();
    const encoded = encodeShareState();
    const url = `${window.location.origin}${window.location.pathname}#m=${encoded}`;
    try {
      if (window.history && typeof window.history.replaceState === "function") {
        window.history.replaceState(null, "", `#m=${encoded}`);
      }
    } catch (_) {}

    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch (_) {}

    if (!copied) {
      try {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand("copy");
        ta.remove();
      } catch (_) {}
    }
    showToast(copied ? "Share link copied!" : "Share URL updated in address bar");
  }

  function syncControlsUI() {
    const instSel = document.getElementById("instrument-select");
    const scaleSel = document.getElementById("scale-select");
    const bpmSlider = document.getElementById("bpm-slider");
    const bpmVal = document.getElementById("bpm-value");
    const wrapBtn = document.getElementById("btn-wrap-floor");
    const playBtn = document.getElementById("btn-play");
    const playLabel = document.getElementById("play-label");
    const iconPause = document.getElementById("icon-pause");
    const iconPlay = document.getElementById("icon-play");
    const iconSoundOn = document.getElementById("icon-sound-on");
    const iconSoundOff = document.getElementById("icon-sound-off");
    const iconThemeLight = document.getElementById("icon-theme-light");
    const iconThemeDark = document.getElementById("icon-theme-dark");

    if (instSel) instSel.value = state.instrument;
    if (scaleSel) scaleSel.value = state.scale;
    if (bpmSlider) bpmSlider.value = String(state.bpm);
    if (bpmVal) bpmVal.textContent = String(state.bpm);

    if (wrapBtn) {
      wrapBtn.classList.toggle("active", state.wrapFloor);
      wrapBtn.setAttribute("aria-pressed", String(state.wrapFloor));
    }
    if (playBtn) {
      playBtn.classList.toggle("active", state.playing);
      playBtn.setAttribute("aria-pressed", String(state.playing));
    }
    if (playLabel) playLabel.textContent = state.playing ? "Pause" : "Play";
    if (iconPause) iconPause.toggleAttribute("hidden", !state.playing);
    if (iconPlay) iconPlay.toggleAttribute("hidden", state.playing);
    if (iconSoundOn) iconSoundOn.toggleAttribute("hidden", state.muted);
    if (iconSoundOff) iconSoundOff.toggleAttribute("hidden", !state.muted);
    if (iconThemeLight) iconThemeLight.toggleAttribute("hidden", state.theme === "light");
    if (iconThemeDark) iconThemeDark.toggleAttribute("hidden", state.theme !== "light");
  }

  function bindEvents() {
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("hashchange", loadFromHashIfPresent);

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    document.querySelectorAll("[data-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ensureAudio();
        setTool(btn.getAttribute("data-tool"));
      });
    });

    const unlockBanner = document.getElementById("sound-unlock-banner");
    if (unlockBanner) {
      unlockBanner.addEventListener("click", () => {
        ensureAudio();
        playNote(7, 0.35, WORLD_W * 0.5, "bar");
      });
    }

    const presetSel = document.getElementById("preset-select");
    if (presetSel) {
      presetSel.addEventListener("change", (e) => {
        ensureAudio();
        loadPreset(e.target.value);
      });
    }

    const instSel = document.getElementById("instrument-select");
    if (instSel) {
      instSel.addEventListener("change", (e) => {
        ensureAudio();
        state.instrument = e.target.value;
        playNote(7, 0.4, WORLD_W * 0.5, "bar");
        syncHashSilently();
      });
    }

    const scaleSel = document.getElementById("scale-select");
    if (scaleSel) {
      scaleSel.addEventListener("change", (e) => {
        ensureAudio();
        state.scale = e.target.value;
        playNote(5, 0.38, WORLD_W * 0.5, "bar");
        syncHashSilently();
      });
    }

    const bpmSlider = document.getElementById("bpm-slider");
    if (bpmSlider) {
      bpmSlider.addEventListener("input", (e) => {
        state.bpm = clamp(Number(e.target.value), 60, 168);
        const bpmVal = document.getElementById("bpm-value");
        if (bpmVal) bpmVal.textContent = String(state.bpm);
        syncHashSilently();
      });
    }

    document.getElementById("btn-sound")?.addEventListener("click", toggleSound);
    document.getElementById("btn-theme")?.addEventListener("click", toggleTheme);
    document.getElementById("btn-record")?.addEventListener("click", toggleRecording);
    document.getElementById("btn-share")?.addEventListener("click", shareContraption);
    document.getElementById("btn-wrap-floor")?.addEventListener("click", toggleWrapFloor);
    document.getElementById("btn-drop")?.addEventListener("click", dropNow);
    document.getElementById("btn-play")?.addEventListener("click", togglePlay);
    document.getElementById("btn-undo")?.addEventListener("click", () => { ensureAudio(); undo(); });
    document.getElementById("btn-clear")?.addEventListener("click", () => { ensureAudio(); clearCanvas(); });
  }

  // ------------------------------------------------------------------------
  // Animation Loop & Bootstrap
  // ------------------------------------------------------------------------
  function frame(nowMs) {
    const dt = (nowMs - state.lastFrameMs) / 1000;
    state.lastFrameMs = nowMs;

    if (state.playing) {
      stepPhysics(dt);
    }
    render();
    requestAnimationFrame(frame);
  }

  function init() {
    resizeCanvas();
    bindEvents();
    const loadedShared = loadFromHashIfPresent();
    if (!loadedShared) {
      applyConfig(PRESETS.polyrhythm);
    }
    syncControlsUI();
    state.lastFrameMs = performance.now();
    requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
