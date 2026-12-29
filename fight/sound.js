// 暮影对决 • streaming BGM and a bounded pool of short effects
(function (root) {
  'use strict';
  var tracks = ['saffron', 'sundial', 'silver', 'cinders'];
  // minimum interval (ms), voice priority, playback gain
  var cues = {
    select: [64, 1, .58], start: [180, 4, .82], round: [240, 4, .77],
    swing: [68, 1, .57], slash: [85, 2, .63], hit: [53, 3, .81],
    heavy: [80, 4, .89], guard: [72, 3, .78], parry: [110, 5, .88],
    'break': [180, 5, .87], dash: [90, 1, .59], 'super': [350, 5, .86],
    ko: [750, 7, .95], win: [880, 6, .86], lose: [880, 6, .84]
  };
  var unlocked = false, muted = false, suspended = false, stage = 0;
  var songs = [], pool = {}, last = {}, active = [], current = null, tail = null;
  var mixTimer = null, duckUntil = 0, fxScale = 1, lastMix = 0;
  // All 19 MP3 files peak below .75 at 4x. Reserve headroom for
  // simultaneous impacts and the music crossover, including a KO on hit.
  var maxGain = 1.22;

  function available() { return unlocked && !muted && !suspended; }
  function audio(id, loop) {
    try {
      var a = new Audio('audio/' + id + '.mp3');
      a.loop = loop;
      a.preload = 'auto';
      // A native player can signal playback after an asynchronous load even
      // when pause was requested. Enforce intent again at that boundary.
      a.onplaying = function () {
        if (available()) {
          if (loop && (current && current.a === a || tail && tail.a === a)) return;
          for (var i = 0; i < active.length; i++)
            if (active[i].a === a) return;
        }
        stop(a, !loop || !current || current.a !== a);
      };
      return a;
    } catch (_) { return null; }
  }
  function gain(a, v) { try { a.volume = v; } catch (_) {} }
  function stop(a, rewind) {
    try { a.pause(); } catch (_) {}
    if (rewind) {
      try {
        if (typeof a.seek === 'function') a.seek(0);
        else a.currentTime = 0;
      } catch (_) {}
    }
  }
  function play(a, fail) {
    try {
      var p = a.play();
      if (p && p.catch) p.catch(fail);
    } catch (_) { fail(); }
  }

  function finishTail() {
    if (tail) stop(tail.a, true);
    tail = null;
  }
  function clearMix() {
    if (mixTimer !== null) {
      try { clearTimeout(mixTimer); } catch (_) {}
      mixTimer = null;
    }
  }
  function mix() {
    clearMix();
    if (!available()) return;
    var t = Date.now();
    var f = current ? Math.min(1, Math.max(0, (t - current.since) / 380)) : 1;
    var bed = .63 * (t < duckUntil ? .42 : .42 + .58 * Math.min(1, (t - duckUntil) / 360));
    var timed = typeof setTimeout === 'function';
    if (!timed) { f = 1; bed = .63; }
    if (!current) bed = 0;
    var wish = 0;
    for (var i = 0; i < active.length; i++) wish += active[i].gain;
    // Pull the effects back immediately on a dense overlap and recover gradually.
    var target = wish ? Math.min(1, (maxGain - bed) / wish) : 1;
    var dt = Math.max(0,t-lastMix);
    fxScale = !active.length || !timed ? target :
      Math.min(target, fxScale + dt / 280);
    lastMix = t;
    for (var j = 0; j < active.length; j++)
      gain(active[j].a, active[j].gain * fxScale);
    var fade = .18 + .82 * Math.sqrt(f);
    if (tail) {
      gain(tail.a, bed * (1 - fade));
      if (f >= 1) finishTail();
    }
    if (current) gain(current.a, bed * fade);
    if ((f < 1 || t < duckUntil + 360 || fxScale < target) && timed) {
      mixTimer = setTimeout(mix, 32);
    }
  }
  function sync() {
    if (!available()) {
      clearMix();
      finishTail();
      if (current) { current.running = false; stop(current.a, false); }
      reset();
      return;
    }
    if (current && current.id === stage && current.running) return;
    if (!current || current.id !== stage) {
      finishTail();
      tail = current;
      var a = songs[stage] || (songs[stage] = audio(tracks[stage], true));
      current = a && { a: a, id: stage, seq: 0 };
      if (!current) { finishTail(); return; }
    }
    var voice = current, token = ++voice.seq;
    voice.running = true;
    voice.since = Date.now();
    mix();
    var failed = function () {
      if (voice === current && token === voice.seq) voice.running = false;
    };
    voice.a.onerror = failed;
    play(voice.a, failed);
  }
  function unlock() {
    var first = !unlocked;
    unlocked = true;
    sync();
    if (first && !muted) {
      for (var id in cues) {
        if (Object.prototype.hasOwnProperty.call(cues, id)) pool[id] = audio(id, false);
      }
    }
  }
  function release(v) {
    var i = active.indexOf(v);
    if (i < 0) return;
    active.splice(i, 1);
    try { v.a.onended = v.a.onerror = null; } catch (_) {}
    stop(v.a, true);
    if (available()) mix();
  }
  function reset() {
    while (active.length) release(active[0]);
    last = {};
    duckUntil = 0;
    fxScale = 1;
    if (available()) mix();
  }
  function fx(id) {
    if (!available() || !Object.prototype.hasOwnProperty.call(cues, id)) return;
    var t = Date.now(), c = cues[id];
    if (last[id] && t - last[id] < c[0]) return;
    var a = pool[id] || (pool[id] = audio(id, false));
    if (!a) return;
    var victim = null;
    for (var i = 0; i < active.length; i++) {
      var v = active[i];
      if (a === v.a) { victim = v; break; }
      if (!victim || v.p < victim.p) victim = v;
    }
    if (victim && victim.a === a) release(victim);
    else if (active.length >= 5) {
      if (victim.p > c[1]) return;
      release(victim);
    }
    last[id] = t;
    var next = { a: a, p: c[1], gain: c[2] };
    active.push(next);
    var ended = function () { release(next); };
    try { a.onended = a.onerror = ended; } catch (_) {}
    if (c[1] >= 3) {
      duckUntil = Math.max(duckUntil, t + (c[1] > 5 ? 850 : 320));
    }
    mix();
    play(a, ended);
  }
  root.DuskSound = {
    unlock: unlock,
    mute: function (value) { muted = !!value; sync(); },
    music: function (n) { if (n === (n | 0) && n >= 0 && n < 4) { stage = n; sync(); } },
    pause: function (value) { suspended = !!value; sync(); },
    fx: fx,
    reset: reset
  };
})(typeof window !== 'undefined' ? window : globalThis);
