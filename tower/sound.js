// Music is streamed one chapter at a time. One-shot voices are reused by cue.
var Sound = (function () {
  'use strict';
  const tracks = ['audio/tide0.mp3', 'audio/tide1.mp3', 'audio/tide2.mp3', 'audio/tide3.mp3'];
  // [file, gain, minimum gap in ms, voice reservation ms, priority]
  const cues = {
    select: ['audio/select.mp3', .44, 65, 245, 2],
    build: ['audio/build.mp3', .62, 90, 540, 3],
    upgrade: ['audio/upgrade.mp3', .49, 110, 930, 3],
    sell: ['audio/sell.mp3', .42, 90, 500, 3],
    wave: ['audio/wave.mp3', .51, 250, 1130, 3],
    arrow: ['audio/arrow.mp3', .26, 112, 285, 0],
    bomb: ['audio/bomb.mp3', .45, 218, 685, 1],
    ice: ['audio/ice.mp3', .23, 218, 550, 1],
    storm: ['audio/storm.mp3', .63, 450, 1205, 3],
    hit: ['audio/hit.mp3', .22, 105, 195, 0],
    coin: ['audio/coin.mp3', .19, 216, 338, 1],
    leak: ['audio/leak.mp3', .62, 274, 780, 3],
    win: ['audio/win.mp3', .64, 1000, 3710, 4],
    lose: ['audio/lose.mp3', .64, 1000, 3210, 4],
    deny: ['audio/deny.mp3', .49, 150, 325, 2],
    pause: ['audio/pause.mp3', .42, 110, 385, 2]
  };
  let started = false, paused = false, muted = false, chapter = 0, song = null;
  let blocked = false, warned = false, duckUntil = 0;
  const last = {}, pool = [];
  function report(error) {
    if (!warned) {
      console.warn('Audio playback', error);
      warned = true;
    }
  }
  function run(a) {
    const failed = function (e) {
      if (a === song && !muted && !paused) blocked = true;
      if (!e || e.name !== 'AbortError') report(e);
    };
    try {
      const p = a.play();
      if (p && typeof p.catch === 'function') p.catch(failed);
    } catch (e) { failed(e); }
  }
  function halt() {
    for (const v of pool) {
      v.audio.pause();
      v.until = 0;
    }
  }
  function sync() {
    if (!started || muted || paused || typeof Audio === 'undefined') {
      if (song) song.pause();
      halt();
      return;
    }
    if (!song) {
      song = new Audio();
      song.loop = true;
      song.src = tracks[chapter];
    }
    blocked = false;
    song.volume = Date.now() < duckUntil ? .09 : .34;
    run(song);
  }
  function start() {
    if (!started || blocked) {
      started = true;
      sync();
    }
  }
  function music(index) {
    if (!tracks[index]) return;
    if (index === chapter && !duckUntil) return;
    const changed = index !== chapter;
    chapter = index;
    duckUntil = 0;
    if (song && changed) {
      song.pause();
      song = null;
    }
    if (started) sync();
  }
  function play(key) {
    if (!started || muted || (paused && key !== 'pause' && key !== 'select') || typeof Audio === 'undefined') return;
    const spec = cues[key], now = Date.now();
    if (!spec || now - (last[key] || 0) < spec[2]) return;
    const priority = spec[4];
    if (priority === 4) {
      halt();
      duckUntil = now + spec[3];
      if (song) song.volume = .09;
      setTimeout(function () {
        if (song && Date.now() >= duckUntil) song.volume = .34;
      }, spec[3] + 25);
    }
    let v = pool.find(p => p.until <= now && p.key === key);
    if (!v) v = pool.find(p => p.until <= now);
    if (!v && pool.length < 7) {
      v = {audio: new Audio()};
      pool.push(v);
    }
    if (!v) {
      v = pool.reduce((a, b) => a.priority < b.priority ? a : b);
      if (v.priority >= priority) return;
    }
    last[key] = now;
    v.key = key;
    v.until = now + spec[3];
    v.priority = priority;
    const a = v.audio;
    a.pause();
    a.src = spec[0];
    a.volume = spec[1];
    run(a);
  }
  function mute(state) {
    if (muted !== !!state) { muted = !!state; sync(); }
  }
  function pause(state) {
    if (paused !== !!state) { paused = !!state; sync(); }
  }
  return {start, play, music, mute, pause};
})();
