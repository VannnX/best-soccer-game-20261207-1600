// TARKAM's sounds, all synthesized with WebAudio — no audio files.
// A kick thump, a pass tick, the referee's whistle and a crowd swell
// on a goal. Silent until the player first interacts, as browsers ask.
export function createSound() {
  let ctx = null;
  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g); g.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + dur);
  }
  function noise(dur, gain) {
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    src.connect(g); g.connect(ac.destination);
    src.start();
  }
  return {
    unlock() { ensure(); },
    kick() { tone(150, 0.09, 'triangle', 0.25, 60); noise(0.05, 0.12); },
    pass() { tone(320, 0.06, 'sine', 0.14, 240); },
    save() { tone(220, 0.12, 'triangle', 0.2, 140); noise(0.08, 0.1); },
    whistle(long) {
      tone(2350, long ? 0.7 : 0.25, 'square', 0.07);
      tone(2450, long ? 0.7 : 0.25, 'square', 0.05);
    },
    goal() {
      // The crowd swells, then a little celebratory riff.
      noise(1.1, 0.22);
      tone(523, 0.16, 'square', 0.08);
      setTimeout(() => tone(659, 0.16, 'square', 0.08), 140);
      setTimeout(() => tone(784, 0.3, 'square', 0.09), 280);
    },
  };
}
