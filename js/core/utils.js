// Core Utilities: Dates, Escaping, Toasts, Modals & Offline Web Audio Sound Studio

export function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(dateStr, delta) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function daysBetween(fromStr, toStr) {
  const a = new Date(fromStr + 'T00:00:00');
  const b = new Date(toStr + 'T00:00:00');
  return Math.ceil((b - a) / 86400000);
}

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#38bdf8';
}

export function showToast(msg, warn = false) {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = `toast${warn ? ' warn' : ''}`;
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3100);
}

export function openModal(html) {
  const bd = document.getElementById('modalBackdrop');
  const box = document.getElementById('modalContent');
  if (!bd || !box) return;
  box.innerHTML = html;
  bd.classList.add('open');
}

export function closeModal() {
  document.getElementById('modalBackdrop')?.classList.remove('open');
}

// Offline Web Audio Sound Engine
let audioCtx = null;
let activeNodes = [];
let activeSound = null;
let masterGain = null;
let currentVolume = 0.35;

export function getActiveSound() {
  return activeSound;
}

export function getSoundVolume() {
  return currentVolume;
}

export function setSoundVolume(vol) {
  currentVolume = Math.max(0, Math.min(1, Number(vol) || 0));
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(currentVolume, audioCtx.currentTime, 0.05);
  }
}

export function stopSound() {
  activeNodes.forEach(n => {
    try { if (n.stop) n.stop(); n.disconnect(); } catch {}
  });
  activeNodes = [];
  activeSound = null;
}

export function toggleSound(type) {
  if (activeSound === type) {
    stopSound();
    return null;
  }
  stopSound();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  masterGain = audioCtx.createGain();
  masterGain.gain.value = currentVolume;
  masterGain.connect(audioCtx.destination);

  if (type === 'brown' || type === 'rain') {
    const bufferSize = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'brown') {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.2;
      } else {
        data[i] = white * 0.45;
      }
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = type === 'brown' ? 'lowpass' : 'bandpass';
    filter.frequency.value = type === 'brown' ? 320 : 1100;
    src.connect(filter);
    filter.connect(masterGain);
    src.start();
    activeNodes = [src, filter];
  } else if (type === 'gamma40') {
    // Subtle 200Hz + 240Hz binaural beat (40Hz Gamma)
    const o1 = audioCtx.createOscillator();
    const o2 = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o1.frequency.value = 200;
    o2.frequency.value = 240;
    g.gain.value = 0.25;
    o1.connect(g);
    o2.connect(g);
    g.connect(masterGain);
    o1.start();
    o2.start();
    activeNodes = [o1, o2, g];
  } else if (type === 'drone432') {
    const o1 = audioCtx.createOscillator();
    const o2 = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o1.type = 'sine';
    o2.type = 'triangle';
    o1.frequency.value = 216;
    o2.frequency.value = 432;
    g.gain.value = 0.18;
    o1.connect(g);
    o2.connect(g);
    g.connect(masterGain);
    o1.start();
    o2.start();
    activeNodes = [o1, o2, g];
  }

  activeSound = type;
  return activeSound;
}
