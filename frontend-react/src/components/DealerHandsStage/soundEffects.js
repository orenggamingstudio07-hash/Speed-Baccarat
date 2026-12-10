import pyb1 from '../../assets/audio/place-your-bets-1.mp3';
import pyb2 from '../../assets/audio/place-your-bets-2.mp3';
import pyb3 from '../../assets/audio/place-your-bets-3.mp3';
import bp1 from '../../assets/audio/bet-placed-1.mp3';
import bp2 from '../../assets/audio/bet-placed-2.mp3';
import bp3 from '../../assets/audio/bet-placed-3.mp3';
import nmb1 from '../../assets/audio/no-more-bets-1.mp3';
import nmb2 from '../../assets/audio/no-more-bets-2.mp3';
import nmb3 from '../../assets/audio/no-more-bets-3.mp3';
import pw1 from '../../assets/audio/player-wins-1.mp3';
import pw2 from '../../assets/audio/player-wins-2.mp3';
import pw3 from '../../assets/audio/player-wins-3.mp3';
import bw1 from '../../assets/audio/banker-wins-1.mp3';
import bw2 from '../../assets/audio/banker-wins-2.mp3';
import bw3 from '../../assets/audio/banker-wins-3.mp3';
import tg1 from '../../assets/audio/tie-game-1.mp3';
import tg2 from '../../assets/audio/tie-game-2.mp3';

let audioCtx = null;
let lastBetSpokenAt = 0;
let activeVoiceAudio = null;

const voiceGroups = {
  placeYourBets: [pyb1, pyb2, pyb3],
  betPlaced: [bp1, bp2, bp3],
  noMoreBets: [nmb1, nmb2, nmb3],
  playerWins: [pw1, pw2, pw3],
  bankerWins: [bw1, bw2, bw3],
  tieGame: [tg1, tg2],
};

const cycleCursor = {
  placeYourBets: 0,
  betPlaced: 0,
  noMoreBets: 0,
  playerWins: 0,
  bankerWins: 0,
  tieGame: 0,
};

const voiceCache = {};

function getVoiceAudio(src) {
  if (typeof window === 'undefined' || typeof Audio === 'undefined' || !src) return null;
  if (!voiceCache[src]) {
    const audio = new Audio(src);
    audio.preload = 'auto';
    audio.volume = 0.92;
    voiceCache[src] = audio;
  }
  return voiceCache[src];
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockDealerAudio() {
  getAudioContext();
  Object.values(voiceGroups).forEach((group) => {
    const first = getVoiceAudio(group[0]);
    if (first && first.readyState === 0) {
      first.load();
    }
  });
}

function playNextInCycle(groupKey, enabled = true, { interrupt = true } = {}) {
  if (!enabled) return;
  const list = voiceGroups[groupKey];
  if (!list || list.length === 0) return;

  if (!interrupt && activeVoiceAudio && !activeVoiceAudio.paused && !activeVoiceAudio.ended) {
    return;
  }

  const idx = cycleCursor[groupKey] % list.length;
  cycleCursor[groupKey] = (idx + 1) % list.length;

  // Warm up the next clip in the cycle for instant playback next round
  const nextSrc = list[(idx + 1) % list.length];
  getVoiceAudio(nextSrc);

  const audio = getVoiceAudio(list[idx]);
  if (!audio) return;
  try {
    if (activeVoiceAudio && activeVoiceAudio !== audio && !activeVoiceAudio.paused) {
      activeVoiceAudio.pause();
      activeVoiceAudio.currentTime = 0;
    }
    audio.currentTime = 0;
    activeVoiceAudio = audio;
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  } catch {
    // Ignore autoplay blocks before first user gesture
  }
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
  playNextInCycle('betPlaced', enabled, { interrupt: false });
}

export function announceBettingOpen(enabled = true) {
  playNextInCycle('placeYourBets', enabled);
}

export function announceNoMoreBets(enabled = true) {
  playNextInCycle('noMoreBets', enabled);
}

export function announceRoundResult(result, enabled = true) {
  if (!result) return;
  const key =
    result === 'PLAYER'
      ? 'playerWins'
      : result === 'BANKER'
      ? 'bankerWins'
      : 'tieGame';
  playNextInCycle(key, enabled);
}
