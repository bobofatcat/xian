/* 100% offline WebAudio multi-mood guzheng/flute/drum/celesta BGM & UI sound synthesizer. */
window.XianApp = window.XianApp || {};

(function (app) {
  "use strict";

  var ctx = null;
  var bgmTimer = null;
  var bgmEnabled = true;
  var sfxEnabled = true;
  var masterVolume = 0.75;
  var currentMood = "daily"; // 'daily' | 'intimate' | 'battle' | 'immortal'
  var bgmStep = 0;

  // Mood musical profiles (Chinese pentatonic scales & tempo)
  var MOOD_CONFIGS = {
    daily: {
      scale: [293.66, 329.63, 369.99, 440.00, 493.88, 587.33, 659.25, 739.99, 880.00],
      melody: [0, 3, 4, 5, 4, 3, 2, 0, 5, 6, 7, 5, 4, 3, 1, 2, 3, 5, 4, 2, 0, -1, 3, 4],
      intervalMs: 1150,
      wave: "triangle",
      dur: 2.4,
      vol: 0.032,
      bassDiv: 4
    },
    intimate: {
      // Warm soft lower-octave romantic pentatonic
      scale: [220.00, 246.94, 293.66, 329.63, 392.00, 440.00, 493.88, 587.33],
      melody: [0, 2, 3, 5, 4, 3, 2, -1, 3, 5, 6, 5, 4, 2, 1, 0, 2, 4, 5, 3, 2, -1, 1, 0],
      intervalMs: 1450,
      wave: "sine",
      dur: 3.1,
      vol: 0.030,
      bassDiv: 3
    },
    battle: {
      // Brisk dramatic Minor pentatonic with percussive low drum pulse
      scale: [293.66, 349.23, 392.00, 440.00, 523.25, 587.33, 698.46, 783.99],
      melody: [0, 3, 2, 3, 5, 4, 3, 2, 0, 5, 6, 5, 4, 3, 1, 0],
      intervalMs: 520,
      wave: "sawtooth",
      dur: 0.65,
      vol: 0.022,
      bassDiv: 2,
      drum: true
    },
    immortal: {
      // Ethereal high-octave celestial chime resonance
      scale: [587.33, 659.25, 739.99, 880.00, 987.77, 1174.66, 1318.51],
      melody: [0, 2, 3, 5, 4, 3, -1, 2, 4, 6, 5, 3, 1, 2, -1, 0],
      intervalMs: 1350,
      wave: "sine",
      dur: 3.4,
      vol: 0.024,
      bassDiv: 4
    }
  };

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

  function playPluck(freq, duration, volume, waveType) {
    var c = ensureCtx();
    if (!c || masterVolume <= 0.001) return;
    var scaledVol = Math.max(0.0002, volume * masterVolume);
    var now = c.currentTime;
    var osc = c.createOscillator();
    var osc2 = c.createOscillator();
    var gain = c.createGain();
    var filter = c.createBiquadFilter();

    osc.type = waveType || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq * (waveType === "sawtooth" ? 2.6 : 4), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 1.1), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledVol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    var gain2 = c.createGain();
    gain2.gain.setValueAtTime(scaledVol * 0.22, now);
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

  function playDrum(volume) {
    var c = ensureCtx();
    if (!c || masterVolume <= 0.001) return;
    var now = c.currentTime;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    gain.gain.setValueAtTime(Math.max(0.0002, volume * masterVolume), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  function scheduleLoop() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    if (!bgmEnabled) return;
    var cfg = MOOD_CONFIGS[currentMood] || MOOD_CONFIGS.daily;
    bgmTimer = setInterval(function () {
      if (!bgmEnabled) return;
      if (!ctx || ctx.state !== "running") return;
      var c = MOOD_CONFIGS[currentMood] || MOOD_CONFIGS.daily;
      var noteIdx = c.melody[bgmStep % c.melody.length];
      bgmStep++;
      if (noteIdx >= 0) {
        var freq = c.scale[noteIdx % c.scale.length];
        playPluck(freq, c.dur, c.vol, c.wave);
        if (bgmStep % c.bassDiv === 1) {
          playPluck(c.scale[0] * 0.5, c.dur * 1.25, c.vol * 0.68, "sine");
        }
      }
      if (c.drum && bgmStep % 2 === 0) {
        playDrum(0.04);
      }
    }, cfg.intervalMs);
  }

  app.Audio = {
    setMusic: function (on) {
      bgmEnabled = !!on;
      if (bgmEnabled) this.startBgm();
      else this.stopBgm();
    },
    setSfx: function (on) {
      sfxEnabled = !!on;
    },
    setVolume: function (v) {
      var n = parseFloat(v);
      if (isNaN(n)) n = 0.75;
      masterVolume = Math.max(0, Math.min(1, n));
    },
    getVolume: function () {
      return masterVolume;
    },
    setMood: function (mood) {
      if (!MOOD_CONFIGS[mood]) mood = "daily";
      if (currentMood === mood) return;
      currentMood = mood;
      bgmStep = 0;
      if (bgmEnabled && bgmTimer) scheduleLoop();
    },
    getMood: function () {
      return currentMood;
    },
    startBgm: function () {
      if (!bgmEnabled || bgmTimer) return;
      scheduleLoop();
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
      playPluck(659.25, 0.14, 0.045, "triangle");
    },
    chime: function () {
      if (!sfxEnabled) return;
      playPluck(587.33, 0.45, 0.05, "triangle");
      setTimeout(function () { playPluck(880.00, 0.6, 0.045, "triangle"); }, 95);
    },
    alert: function () {
      if (!sfxEnabled) return;
      playPluck(440.00, 0.35, 0.05, "triangle");
      setTimeout(function () { playPluck(587.33, 0.5, 0.05, "triangle"); }, 110);
    },
    heart: function () {
      if (!sfxEnabled) return;
      playPluck(587.33, 0.4, 0.045, "sine");
      setTimeout(function () { playPluck(739.99, 0.55, 0.05, "sine"); }, 120);
      setTimeout(function () { playPluck(880.00, 0.85, 0.045, "sine"); }, 260);
    }
  };
})(window.XianApp);
