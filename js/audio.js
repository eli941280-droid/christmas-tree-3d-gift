/**
 * 零版权纯前端圣诞八音盒旋律生成器（WebAudio API）。
 */

let ctx = null;
let timer = null;
let playing = false;
let stepIdx = 0;

// G 大调《We Wish You a Merry Christmas》八音盒音符序列 [频率Hz, 拍数]
const MELODY = [
    [392.00, 1], [523.25, 1], [523.25, 0.5], [587.33, 0.5], [523.25, 0.5], [493.88, 0.5],
    [440.00, 1], [440.00, 1], [440.00, 1], [587.33, 1], [587.33, 0.5], [659.25, 0.5],
    [587.33, 0.5], [523.25, 0.5], [493.88, 1], [392.00, 1], [392.00, 1], [659.25, 1],
    [659.25, 0.5], [698.46, 0.5], [659.25, 0.5], [587.33, 0.5], [523.25, 1], [440.00, 1],
    [392.00, 0.5], [392.00, 0.5], [440.00, 1], [587.33, 1], [493.88, 1], [523.25, 2],
];
const BEAT_MS = 380;

function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    return ctx;
}

function playBellNote(freq, durationSec) {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.45, durationSec * 1.4));

    osc1.connect(gain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    const stopAt = now + Math.max(0.5, durationSec * 1.5);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
}

function scheduleNext() {
    if (!playing) return;
    const [freq, beats] = MELODY[stepIdx];
    stepIdx = (stepIdx + 1) % MELODY.length;
    playBellNote(freq, (beats * BEAT_MS) / 1000);
    timer = setTimeout(scheduleNext, beats * BEAT_MS);
}

export function isMusicPlaying() {
    return playing;
}

export async function startMusic() {
    const audioCtx = ensureContext();
    if (!audioCtx) return false;
    if (audioCtx.state === 'suspended') {
        try { await audioCtx.resume(); } catch { return false; }
    }
    if (playing) return true;
    playing = true;
    scheduleNext();
    return true;
}

export function stopMusic() {
    playing = false;
    if (timer) {
        clearTimeout(timer);
        timer = null;
    }
}

export async function toggleMusic() {
    if (playing) {
        stopMusic();
        return false;
    }
    return startMusic();
}

export async function startMusicIfEnabled(enabled) {
    if (!enabled) return false;
    return startMusic();
}
