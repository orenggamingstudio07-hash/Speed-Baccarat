const dealerClipModules = import.meta.glob('../../assets/audio/dealer/*.mp3', {
  eager: true,
  import: 'default',
});

const clipUrls = {};
Object.entries(dealerClipModules).forEach(([path, url]) => {
  const name = path.split('/').pop().replace('.mp3', '');
  clipUrls[name] = url;
});

let audioCtx = null;
let lastBetSpokenAt = 0;
let activeVoiceAudio = null;
let sequenceToken = 0;

const cycleCursor = {
  open: 0,
  closed: 0,
  bet: 0,
};

const voiceCache = {};

function getVoiceAudio(key) {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  const src = clipUrls[key];
  if (!src) return null;
  if (!voiceCache[key]) {
    const audio = new Audio(src);
    audio.preload = 'auto';
    audio.volume = 0.94;
    voiceCache[key] = audio;
  }
  return voiceCache[key];
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => { });
  }
  return audioCtx;
}

export function unlockDealerAudio() {
  getAudioContext();
  ['open-1', 'closed-1', 'bet-1', 'win-player'].forEach((k) => {
    const a = getVoiceAudio(k);
    if (a && a.readyState === 0) {
      a.load();
    }
  });
}

function stopActiveVoice() {
  sequenceToken += 1;
  if (activeVoiceAudio) {
    activeVoiceAudio.onended = null;
    activeVoiceAudio.onerror = null;
    if (!activeVoiceAudio.paused) {
      activeVoiceAudio.pause();
      activeVoiceAudio.currentTime = 0;
    }
    activeVoiceAudio = null;
  }
}

function playSequence(keys = [], enabled = true, { interrupt = true } = {}) {
  if (!enabled || !keys || keys.length === 0) return;
  if (!interrupt && activeVoiceAudio && !activeVoiceAudio.paused && !activeVoiceAudio.ended) {
    return;
  }

  stopActiveVoice();
  const token = sequenceToken;

  // Pre-warm all clips in this sequence immediately
  keys.forEach((k) => getVoiceAudio(k));

  const playAt = (idx) => {
    if (token !== sequenceToken || idx >= keys.length) {
      if (token === sequenceToken) activeVoiceAudio = null;
      return;
    }
    const audio = getVoiceAudio(keys[idx]);
    if (!audio) {
      playAt(idx + 1);
      return;
    }
    try {
      audio.currentTime = 0;
      activeVoiceAudio = audio;
      audio.onended = () => {
        audio.onended = null;
        playAt(idx + 1);
      };
      audio.onerror = () => {
        audio.onerror = null;
        playAt(idx + 1);
      };
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          activeVoiceAudio = null;
        });
      }
    } catch {
      activeVoiceAudio = null;
    }
  };

  playAt(0);
}

export function playChipClink(enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(3850, now);
    osc1.frequency.exponentialRampToValueAtTime(2750, now + 0.032);
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.11, now + 0.004);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.06);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(5100, now + 0.012);
    osc2.frequency.exponentialRampToValueAtTime(3900, now + 0.042);
    gain2.gain.setValueAtTime(0.001, now + 0.012);
    gain2.gain.linearRampToValueAtTime(0.07, now + 0.016);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.012);
    osc2.stop(now + 0.06);
  } catch {
    // Ignore audio context errors
  }
}

export function playCardSlideSound(enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const duration = 0.085;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2100, now);
    filter.frequency.exponentialRampToValueAtTime(1250, now + duration);
    filter.Q.setValueAtTime(1.1, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  } catch {
    // Ignore audio context errors
  }
}

export function playCountdownTick(enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.045);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  } catch {
    // Ignore audio context errors
  }
}

export function playWinChime(enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.065;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.065, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  } catch {
    // Ignore audio context errors
  }
}

export function announceBetPlaced(enabled = true) {
  playChipClink(enabled);
  if (!enabled) return;
  const now = Date.now();
  if (now - lastBetSpokenAt < 1800) return;
  lastBetSpokenAt = now;
  const keys = ['bet-1', 'bet-2'];
  const idx = cycleCursor.bet % keys.length;
  cycleCursor.bet = (idx + 1) % keys.length;
  playSequence([keys[idx]], enabled, { interrupt: false });
}

export function announceBettingOpen(enabled = true) {
  const keys = ['open-1', 'open-2'];
  const idx = cycleCursor.open % keys.length;
  cycleCursor.open = (idx + 1) % keys.length;
  playSequence([keys[idx]], enabled, { interrupt: true });
}

export function announceNoMoreBets(enabled = true) {
  const keys = ['closed-1', 'closed-2'];
  const idx = cycleCursor.closed % keys.length;
  cycleCursor.closed = (idx + 1) % keys.length;
  playSequence([keys[idx]], enabled, { interrupt: true });
}

export function announceRoundResult(roundOrResult, enabled = true) {
  if (!roundOrResult || !enabled) return;
  const info =
    typeof roundOrResult === 'string'
      ? { result: roundOrResult }
      : roundOrResult;

  const { result, playerScore, bankerScore, playerNatural, bankerNatural } = info;
  if (!result) return;

  const sequence = [];

  if (result === 'PLAYER') {
    if (playerNatural && (playerScore === 8 || playerScore === 9)) {
      sequence.push(`win-player-nat${playerScore}`);
    } else {
      sequence.push('win-player');
    }
  } else if (result === 'BANKER') {
    if (bankerNatural && (bankerScore === 8 || bankerScore === 9)) {
      sequence.push(`win-banker-nat${bankerScore}`);
    } else {
      sequence.push('win-banker');
    }
  } else {
    sequence.push('win-tie');
  }

  if (typeof playerScore === 'number' && playerScore >= 0 && playerScore <= 9) {
    sequence.push(`p-${playerScore}`);
  }
  if (typeof bankerScore === 'number' && bankerScore >= 0 && bankerScore <= 9) {
    sequence.push(`b-${bankerScore}`);
  }

  playSequence(sequence, enabled, { interrupt: true });
}
