// sound.js — tiny WebAudio chimes, no audio files. The context is only
// created after the player's first click or key press, as browsers ask.
'use strict';

window.GH = window.GH || {};

GH.sound = (function () {
  let context = null;
  let muted = false;

  function ensureContext() {
    if (!context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      context = new AudioCtor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  // One soft sine note with a quick decay, `when` seconds from now.
  function note(frequency, when, length, volume, type) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }

  return {
    unlock: function () { ensureContext(); },
    isMuted: function () { return muted; },
    toggleMuted: function () {
      muted = !muted;
      return muted;
    },
    // A rising two-note chime; longer streaks ring a little higher.
    playFind: function (streak) {
      const base = 660 * Math.pow(1.059, Math.min(streak, 6));
      note(base, 0, 0.22, 0.16, 'sine');
      note(base * 1.5, 0.07, 0.3, 0.14, 'sine');
    },
    playWrong: function () {
      note(196, 0, 0.2, 0.12, 'triangle');
      note(147, 0.05, 0.26, 0.12, 'triangle');
    },
    playHint: function () {
      note(1180, 0, 0.18, 0.07, 'sine');
      note(1560, 0.09, 0.24, 0.06, 'sine');
    },
    playTick: function () {
      note(980, 0, 0.06, 0.05, 'square');
    },
    playClick: function () {
      note(520, 0, 0.08, 0.06, 'triangle');
    },
    playLevelClear: function () {
      [523, 659, 784, 1046].forEach(function (f, i) {
        note(f, i * 0.11, 0.34, 0.13, 'sine');
      });
    },
    playWin: function () {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach(function (f, i) {
        note(f, i * 0.14, 0.42, 0.13, 'sine');
      });
    },
    playTimeout: function () {
      [392, 330, 262].forEach(function (f, i) {
        note(f, i * 0.18, 0.36, 0.11, 'triangle');
      });
    },
  };
})();
