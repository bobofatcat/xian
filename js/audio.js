/* 100% offline WebAudio guzheng/chime ambient BGM & UI sound synthesizer. */
window.XianApp = window.XianApp || {};

(function (app) {
  "use strict";

  var ctx = null;
  var bgmTimer = null;
  var bgmEnabled = true;
  var sfxEnabled = true;
  var bgmStep = 0;

  // Chinese pentatonic scale frequencies (D major pentatonic across 2 octaves)
  var SCALE = [293.66, 329.63, 369.99, 440.00, 493.88, 587.33, 659.25, 739.99, 880.00];
  var MELODY = [0, 3, 4, 5, 4, 3, 2, 0, 5, 6, 7, 5, 4, 3, 1, 2, 3, 5, 4, 2, 0, -1, 3, 4];

  function ensureCtx() {
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  // Synthesize a gentle plucked guzheng-like tone
  function playPluck(freq, duration, volume) {
    var c = ensureCtx();
    if (!c) return;
    var now = c.currentTime;
    var osc = c.createOscillator();
    var osc2 = c.createOscillator();
    var gain = c.createGain();
    var filter = c.createBiquadFilter();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq * 4, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.1, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    var gain2 = c.createGain();
    gain2.gain.setValueAtTime(volume * 0.25, now);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.6);

    osc.connect(filter);
    osc2.connect(gain2);
    gain2.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  app.Audio = {
    setMusic: function (on) {
      bgmEnabled = !!on;
      if (bgmEnabled) {
        this.startBgm();
      } else {
        this.stopBgm();
      }
    },
    setSfx: function (on) {
      sfxEnabled = !!on;
    },
    startBgm: function () {
      if (!bgmEnabled || bgmTimer) return;
      bgmTimer = setInterval(function () {
        if (!bgmEnabled) return;
        if (!ctx || ctx.state !== "running") return;
        var noteIdx = MELODY[bgmStep % MELODY.length];
        bgmStep++;
        if (noteIdx >= 0) {
          var freq = SCALE[noteIdx];
          playPluck(freq, 2.4, 0.032);
          if (bgmStep % 4 === 1) {
            playPluck(SCALE[0] * 0.5, 3.2, 0.022);
          }
        }
      }, 1150);
    },
    stopBgm: function () {
      if (bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = null;
      }
    },
    unlock: function () {
      ensureCtx();
      if (bgmEnabled) this.startBgm();
    },
    click: function () {
      if (!sfxEnabled) return;
      playPluck(659.25, 0.14, 0.045);
    },
    chime: function () {
      if (!sfxEnabled) return;
      playPluck(587.33, 0.45, 0.05);
      setTimeout(function () { playPluck(880.00, 0.6, 0.045); }, 95);
    },
    alert: function () {
      if (!sfxEnabled) return;
      playPluck(440.00, 0.35, 0.05);
      setTimeout(function () { playPluck(587.33, 0.5, 0.05); }, 110);
    },
    heart: function () {
      if (!sfxEnabled) return;
      playPluck(587.33, 0.4, 0.045);
      setTimeout(function () { playPluck(739.99, 0.55, 0.05); }, 120);
      setTimeout(function () { playPluck(880.00, 0.85, 0.045); }, 260);
    }
  };
})(window.XianApp);
