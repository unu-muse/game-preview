// One music stream, two engine layers, a skid loop and up to three short cues.
function makeSound(newAudio) {
  var tracks = ['garage', 'coast', 'maple', 'port', 'summit']
  var cues = {
    tap: [.30, 55, 1], back: [.32, 80, 1], buy: [.55, 120, 2],
    tick: [.54, 200, 3], go: [.66, 300, 3], hit: [.59, 260, 1],
    boost: [.47, 260, 2], lap: [.56, 800, 3], win: [.65, 1200, 4],
    lose: [.60, 1200, 4], deny: [.32, 210, 1]
  }
  var opened = false, muted = false, paused = false, course = -1
  var music, motor, turbo, skid, voices = [], recent = {}
  var speed = 0, slip = 0, lastDrive = 0, accent = 0, start = 0, timer = null
  function canPlay() {
    return opened && !muted && !(typeof document !== 'undefined' && document.hidden)
  }
  function set(a, key, value) {
    try { a[key] = value } catch (_) {}
  }
  function make(key, loop) {
    try {
      var a = newAudio('audio/' + key + '.mp3')
      if (!a) return null
      set(a, 'loop', loop)
      var slot = { a: a, key: key, on: false, failed: false, level: -1, rate: 1 }
      function end() { slot.on = false }
      function error() { slot.failed = true; end() }
      if (a.onEnded) a.onEnded(end)
      else set(a, 'onended', end)
      if (a.onError) a.onError(error)
      else set(a, 'onerror', error)
      return slot
    } catch (_) { return null }
  }
  function hush(slot, release) {
    if (!slot) return
    slot.on = false
    var a = slot.a
    try { a.pause() } catch (_) {}
    if (release) {
      try {
        if (a.destroy) a.destroy()
        else if (a.removeAttribute) { a.removeAttribute('src'); a.load() }
      } catch (_) {}
    }
  }
  function volume(slot, v) {
    if (!slot || Math.abs(v - slot.level) < .002) return
    slot.level = v
    set(slot.a, 'volume', v)
  }
  function play(slot, level) {
    if (!slot || slot.failed || slot.on) return
    volume(slot, level)
    slot.on = true
    try {
      var result = slot.a.play()
      if (result && result.catch) result.catch(function () { slot.on = false })
    } catch (_) { slot.on = false }
  }
  function endDrive(release) {
    hush(motor, release)
    hush(turbo, release)
    hush(skid, release)
    if (release) motor = turbo = skid = undefined
    speed = slip = lastDrive = 0
  }
  function quiet() {
    if (timer !== null) clearInterval(timer)
    timer = null
    hush(music)
    endDrive(false)
    voices.forEach(function (v) { hush(v, true) })
    voices = []
    recent = {}
    accent = 0
  }
  function update() {
    var now = Date.now()
    if (!canPlay() || paused) return
    var level = course < 0 ? .48 : .57
    if (now < accent) level *= .56
    else if (now < accent + 240) level *= .56 + .44 * (now - accent) / 240
    volume(music, level * Math.min(1, Math.max(.12, (now - start) / 340)))
    if (lastDrive && now - lastDrive > 450) endDrive(false)
  }
  function begin() {
    if (!canPlay() || paused) return
    if (music === undefined) music = make(tracks[course + 1], true)
    if (music && !music.on) {
      start = Date.now()
      play(music, .07)
    }
    if (timer === null && typeof setInterval === 'function') timer = setInterval(update, 45)
  }
  function scene(index) {
    if (course !== index) {
      hush(music, true)
      music = undefined
      endDrive(true)
      course = index
      accent = 0
    }
    paused = false
    begin()
  }
  function fx(key) {
    var cue = cues[key], now = Date.now()
    if (!canPlay() || !cue || now - recent[key] < cue[1]) return
    var pick = -1, priority = 99
    for (var i = 0; i < voices.length; i++) {
      var v = voices[i]
      if (!v.on || v.key === key || v.priority < priority) {
        pick = i
        priority = !v.on || v.key === key ? 0 : v.priority
        if (!priority) break
      }
    }
    if (voices.length >= 3 && priority > cue[2]) return
    if (pick >= 0 && (!priority || voices.length >= 3)) {
      hush(voices[pick], true)
      voices.splice(pick, 1)
    }
    var one = make(key, false)
    if (!one) return
    recent[key] = now
    one.priority = cue[2]
    voices.push(one)
    play(one, cue[0])
    if (cue[2] >= 3) {
      accent = now + (cue[2] === 4 ? 1300 : 400)
      update()
    }
  }
  function layer(slot, key, v, pitch) {
    if (v < .004) {
      if (slot && slot.on) hush(slot)
      return slot
    }
    if (slot === undefined) {
      slot = make(key, true)
      if (!slot) return null
      set(slot.a, 'preservesPitch', false)
      set(slot.a, 'webkitPreservesPitch', false)
      // Skip continuous effects on clients that force all streams to full volume.
      volume(slot, v)
      if (slot.a.volume === 1) { hush(slot, true); return null }
    }
    if (!slot || slot.failed) return slot
    if (Math.abs(slot.rate - pitch) > .015) {
      slot.rate = pitch
      set(slot.a, 'playbackRate', pitch)
    }
    volume(slot, v)
    play(slot, v)
    return slot
  }
  function drive(ratio, drift) {
    if (course < 0 || !canPlay() || paused) return
    var now = Date.now()
    var dt = Math.max(0, Math.min(.12, (now - lastDrive) / 1000))
    if (dt < .023) return
    lastDrive = now
    speed += (Math.max(0, Math.min(1.2, +ratio || 0)) - speed) * Math.min(1, 11 * dt)
    slip += ((drift && speed > .18 ? 1 : 0) - slip) * Math.min(1, (drift ? 13 : 7) * dt)
    var high = Math.max(0, Math.min(1, (speed - .31) * 4.5))
    var g = now < accent ? .55 : 1
    motor = layer(motor, 'idle', (.115 + speed * .14) * (1 - high) * g, .73 + 1.95 * speed)
    turbo = layer(turbo, 'rev', (.15 + speed * .063) * high * g, .56 + .83 * speed + .062 * slip)
    skid = layer(skid, 'tyres', .23 * slip * g, .8 + .28 * speed)
  }
  return {
    unlock: function () { opened = true; begin() },
    mute: function (flag) { muted = !!flag; if (muted) quiet(); else begin() },
    stop: function () { paused = true; quiet() },
    scene: scene, fx: fx, drive: drive
  }
}
