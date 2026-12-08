(() => {
  'use strict';

  const GRID_SIZE = 8;
  const BEST_STORAGE_KEY = 'sweet_block_blast_best_v1';
  const MUTE_STORAGE_KEY = 'sweet_block_blast_muted_v1';
  const SHARE_FALLBACK_URL = 'https://t.me/TapZoneArcadeBot';
  const MILESTONES = [500, 1500, 3000];
  const FEVER_TURNS_MAX = 5;
  const WINNERS_RTDB_URL = 'https://tapzone-arcade-default-rtdb.asia-southeast1.firebasedatabase.app/winners.json';
  const _reportedWinKeys = new Set();
  function getPlayerDisplayName() {
    try {
      const q = new URLSearchParams(window.location.search).get('uname');
      if (q && q.trim()) {
        const clean = q.trim().slice(0, 24);
        try { localStorage.setItem('tz_verified_name', clean); } catch (_) {}
        return clean;
      }
    } catch (_) {}
    try {
      const tgFirst = window.Telegram?.WebApp?.initDataUnsafe?.user?.first_name;
      if (tgFirst && String(tgFirst).trim()) return String(tgFirst).trim().slice(0, 24);
    } catch (_) {}
    try {
      const lsName = localStorage.getItem('tz_verified_name');
      if (lsName && lsName.trim() && lsName.trim() !== 'Explorer') return lsName.trim().slice(0, 24);
    } catch (_) {}
    return 'Player';
  }
  function getPlayerUid() {
    try {
      const tgId = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
      if (tgId) return String(tgId);
      const q = new URLSearchParams(window.location.search).get('uid');
      if (q && q.trim() && q.trim() !== 'guest_browser') {
        try { localStorage.setItem('tz_uid', q.trim()); } catch (_) {}
        return q.trim();
      }
      const ls = localStorage.getItem('tz_verified_uid') || localStorage.getItem('tz_uid');
      if (ls && ls.trim() && ls.trim() !== 'guest_browser') return ls.trim();
      const generated = 'web_' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem('tz_uid', generated);
      return generated;
    } catch (_) {}
    return 'web_' + Math.random().toString(36).slice(2, 10);
  }
  function reportLiveWinner(gameTitle, rewardText, eventKey) {
    try {
      if (!rewardText) return;
      if (eventKey) {
        if (_reportedWinKeys.has(eventKey)) return;
        _reportedWinKeys.add(eventKey);
      }
      fetch(WINNERS_RTDB_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: getPlayerDisplayName(),
          game: gameTitle,
          reward: String(rewardText).trim(),
          uid: getPlayerUid(),
          ts: Date.now(),
        }),
        keepalive: true,
      }).catch(() => {});
    } catch (_) {}
  }

  const THEMES = ['donut', 'icecream', 'chocolate', 'cake'];

  const THEME_COLORS = {
    donut: { primary: '#fb7185', glow: 'rgba(251, 113, 133, 0.6)', crumb: '#fda4af', chunk: '#9a3412' },
    icecream: { primary: '#34d399', glow: 'rgba(52, 211, 153, 0.6)', crumb: '#a7f3d0', chunk: '#f472b6' },
    chocolate: { primary: '#f59e0b', glow: 'rgba(245, 158, 11, 0.58)', crumb: '#fde047', chunk: '#4e2413' },
    cake: { primary: '#f43f5e', glow: 'rgba(244, 63, 94, 0.6)', crumb: '#ffffff', chunk: '#e11d48' }
  };

  // Classic Block Blast polyomino shapes: 1x1, 1x2, 1x3, 1x4, 2x2, 3x3, L, T, Z
  const SHAPE_POOL = [
    { id: 'dot', weight: 6, cells: [[0, 0]] },

    { id: 'h2', weight: 10, cells: [[0, 0], [0, 1]] },
    { id: 'v2', weight: 10, cells: [[0, 0], [1, 0]] },

    { id: 'h3', weight: 11, cells: [[0, 0], [0, 1], [0, 2]] },
    { id: 'v3', weight: 11, cells: [[0, 0], [1, 0], [2, 0]] },

    { id: 'h4', weight: 7, cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
    { id: 'v4', weight: 7, cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },

    { id: 'sq2', weight: 12, cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
    { id: 'sq3', weight: 5, cells: [
      [0, 0], [0, 1], [0, 2],
      [1, 0], [1, 1], [1, 2],
      [2, 0], [2, 1], [2, 2]
    ] },

    // Mini 3-cell L corners
    { id: 'l2_tl', weight: 6, cells: [[0, 0], [0, 1], [1, 0]] },
    { id: 'l2_tr', weight: 6, cells: [[0, 0], [0, 1], [1, 1]] },
    { id: 'l2_bl', weight: 6, cells: [[0, 0], [1, 0], [1, 1]] },
    { id: 'l2_br', weight: 6, cells: [[0, 1], [1, 0], [1, 1]] },

    // 4-cell L / J shapes
    { id: 'L4_a', weight: 5, cells: [[0, 0], [1, 0], [2, 0], [2, 1]] },
    { id: 'L4_b', weight: 5, cells: [[0, 1], [1, 1], [2, 1], [2, 0]] },
    { id: 'L4_c', weight: 5, cells: [[0, 0], [0, 1], [0, 2], [1, 0]] },
    { id: 'L4_d', weight: 5, cells: [[0, 0], [0, 1], [0, 2], [1, 2]] },

    // 5-cell Big L corners
    { id: 'bigL_a', weight: 4, cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]] },
    { id: 'bigL_b', weight: 4, cells: [[0, 2], [1, 2], [2, 0], [2, 1], [2, 2]] },
    { id: 'bigL_c', weight: 4, cells: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]] },
    { id: 'bigL_d', weight: 4, cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]] },

    // T shapes
    { id: 'T_up', weight: 5, cells: [[0, 1], [1, 0], [1, 1], [1, 2]] },
    { id: 'T_down', weight: 5, cells: [[0, 0], [0, 1], [0, 2], [1, 1]] },
    { id: 'T_left', weight: 4, cells: [[0, 1], [1, 0], [1, 1], [2, 1]] },
    { id: 'T_right', weight: 4, cells: [[0, 0], [1, 0], [1, 1], [2, 0]] },

    // Z & S shapes
    { id: 'Z_h', weight: 5, cells: [[0, 0], [0, 1], [1, 1], [1, 2]] },
    { id: 'S_h', weight: 5, cells: [[0, 1], [0, 2], [1, 0], [1, 1]] },
    { id: 'Z_v', weight: 4, cells: [[0, 1], [1, 0], [1, 1], [2, 0]] },
    { id: 'S_v', weight: 4, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] }
  ].map((tpl) => {
    let maxR = 0;
    let maxC = 0;
    for (const [r, c] of tpl.cells) {
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
    }
    return { ...tpl, rows: maxR + 1, cols: maxC + 1 };
  });

  // DOM References matching index.html exactly
  const dom = {
    app: document.getElementById('app'),
    bestScore: document.getElementById('bestScore'),
    currentScore: document.getElementById('currentScore'),
    feverScoreChip: document.getElementById('feverScoreChip'),
    milestoneFill: document.getElementById('milestoneFill'),
    stars: [
      document.getElementById('star1'),
      document.getElementById('star2'),
      document.getElementById('star3')
    ],
    btnSmashAd: document.getElementById('btnSmashAd'),
    btnMute: document.getElementById('btnMute'),
    btnPauseGame: document.getElementById('btnPauseGame'),
    pauseModal: document.getElementById('pauseModal'),
    btnPauseResume: document.getElementById('btnPauseResume'),
    btnPauseRestart: document.getElementById('btnPauseRestart'),
    btnPauseSound: document.getElementById('btnPauseSound'),
    pauseSoundLabel: document.getElementById('pauseSoundLabel'),
    btnPauseLobby: document.getElementById('btnPauseLobby'),
    iconSoundOn: document.getElementById('iconSoundOn'),
    iconSoundOff: document.getElementById('iconSoundOff'),
    smashBanner: document.getElementById('smashBanner'),
    btnCancelSmash: document.getElementById('btnCancelSmash'),
    boardFrame: document.getElementById('boardFrame'),
    feverBadge: document.getElementById('feverBadge'),
    feverTurnsLeft: document.getElementById('feverTurnsLeft'),
    boardCanvas: document.getElementById('boardCanvas'),
    trayCanvas: document.getElementById('trayCanvas'),
    dragCanvas: document.getElementById('dragCanvas'),
    comboOverlay: document.getElementById('comboOverlay'),
    comboCallout: document.getElementById('comboCallout'),
    comboBadge: document.getElementById('comboBadge'),
    comboSub: document.getElementById('comboSub'),
    comboPoints: document.getElementById('comboPoints'),
    startModal: document.getElementById('startModal'),
    startBestScore: document.getElementById('startBestScore'),
    heroDessertCanvas: document.getElementById('heroDessertCanvas'),
    btnPlay: document.getElementById('btnPlay'),
    btnPlayStages: document.getElementById('btnPlayStages'),
    startStageNum: document.getElementById('startStageNum'),
    stageHudBar: document.getElementById('stageHudBar'),
    stageNumLabel: document.getElementById('stageNumLabel'),
    stageTargetLabel: document.getElementById('stageTargetLabel'),
    stageTimerLabel: document.getElementById('stageTimerLabel'),
    stageClearModal: document.getElementById('stageClearModal'),
    stageClearTitle: document.getElementById('stageClearTitle'),
    stageClearScore: document.getElementById('stageClearScore'),
    stageClearTarget: document.getElementById('stageClearTarget'),
    btnNextStage: document.getElementById('btnNextStage'),
    btnStageClearHome: document.getElementById('btnStageClearHome'),
    btnChallenge: document.getElementById('btnChallenge'),
    gameOverModal: document.getElementById('gameOverModal'),
    finalScore: document.getElementById('finalScore'),
    finalBestScore: document.getElementById('finalBestScore'),
    newBestBadge: document.getElementById('newBestBadge'),
    btnReviveAd: document.getElementById('btnReviveAd'),
    btnPlayAgain: document.getElementById('btnPlayAgain'),
    adModal: document.getElementById('adModal'),
    adCountdown: document.getElementById('adCountdown'),
    adRewardDesc: document.getElementById('adRewardDesc'),
    adProgressFill: document.getElementById('adProgressFill'),
    btnAdClaim: document.getElementById('btnAdClaim'),
    toast: document.getElementById('toast')
  };

  const boardCtx = dom.boardCanvas.getContext('2d');
  const trayCtx = dom.trayCanvas.getContext('2d');
  const dragCtx = dom.dragCanvas.getContext('2d');
  const heroCtx = dom.heroDessertCanvas.getContext('2d');

  // Telegram WebApp SDK helpers
  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;

  function initTelegram() {
    if (!tg) return;
    try {
      tg.ready && tg.ready();
      tg.expand && tg.expand();
      tg.disableVerticalSwipes && tg.disableVerticalSwipes();
      tg.setHeaderColor && tg.setHeaderColor('#1d4ed8');
      tg.setBackgroundColor && tg.setBackgroundColor('#1e3a8a');
    } catch (_) {}
  }

  function haptic(type, style) {
    try {
      if (!tg || !tg.HapticFeedback) return;
      if (type === 'impact' && tg.HapticFeedback.impactOccurred) {
        tg.HapticFeedback.impactOccurred(style || 'light');
      } else if (type === 'notify' && tg.HapticFeedback.notificationOccurred) {
        tg.HapticFeedback.notificationOccurred(style || 'success');
      } else if (type === 'select' && tg.HapticFeedback.selectionChanged) {
        tg.HapticFeedback.selectionChanged();
      }
    } catch (_) {}
  }

  // =========================================================
  // UPGRADED WEB AUDIO API SYNTHESIZER
  // =========================================================
  class SweetAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.bgmPlaying = false;
      this.noiseBuffer = null;
      try {
        this.muted = localStorage.getItem(MUTE_STORAGE_KEY) === '1';
      } catch (_) {}
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        const len = Math.floor(this.ctx.sampleRate * 0.3);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      return this.ctx;
    }

    unlock() {
      const ctx = this.ensureContext();
      if (ctx && !this.bgmPlaying && !this.muted && state.started && !state.gameOver) {
        this.startMusic();
      }
    }

    setMuted(muted) {
      this.muted = !!muted;
      try {
        localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? '1' : '0');
      } catch (_) {}
      if (this.muted) {
        this.stopMusic();
      } else if (state.started && !state.gameOver) {
        this.ensureContext();
        this.startMusic();
      }
    }

    playTone(freqStart, freqEnd, duration, type, gainPeak, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playNoiseBurst(duration, filterType, freqStart, freqEnd, gainPeak, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted || !this.noiseBuffer) return;
      const now = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freqStart, now);
      if (freqEnd && freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainPeak, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.01);
    }

    playMarimbaNote(freq, duration, gainPeak, delay = 0) {
      // Warm marimba body + bright bell harmonic overtone
      this.playTone(freq, freq * 0.995, duration, 'triangle', gainPeak, delay);
      this.playTone(freq * 2, freq * 2, duration * 0.55, 'sine', gainPeak * 0.38, delay);
    }

    playClick() {
      this.playTone(560, 780, 0.055, 'triangle', 0.075);
    }

    playPickup() {
      this.playTone(410, 640, 0.065, 'sine', 0.085);
    }

    playPlace() {
      // Tactile biscuit crunch + soft candy jelly pop
      this.playNoiseBurst(0.045, 'bandpass', 2200, 1100, 0.09);
      this.playTone(270, 145, 0.08, 'triangle', 0.14);
      this.playMarimbaNote(660, 0.09, 0.06, 0.012);
    }

    playInvalid() {
      this.playTone(210, 145, 0.075, 'sawtooth', 0.045);
      this.playTone(155, 115, 0.09, 'triangle', 0.055, 0.05);
    }

    playClear(comboLevel = 1, lines = 1) {
      // Musical ascending pentatonic marimba + bell chord rising with combo
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
      const baseIdx = Math.min(scale.length - 4, Math.max(0, comboLevel - 1));
      const notes = [scale[baseIdx], scale[baseIdx + 1], scale[baseIdx + 2], scale[baseIdx + 3]];

      notes.forEach((f, idx) => {
        this.playMarimbaNote(f, 0.21, 0.095, idx * 0.045);
      });

      // Deep sub-bass boom on multi-line blasts or high combos
      if (lines >= 2 || comboLevel >= 2) {
        this.playTone(135, 36, 0.28, 'sine', 0.19);
        this.playNoiseBurst(0.14, 'lowpass', 720, 140, 0.11);
      }

      if (comboLevel >= 3) {
        this.playMarimbaNote(scale[Math.min(scale.length - 1, baseIdx + 4)] * 1.25, 0.28, 0.08, 0.19);
      }
    }

    playMilestone(starIndex) {
      const root = 523.25 * Math.pow(1.12246, starIndex - 1);
      this.playMarimbaNote(root, 0.16, 0.09, 0);
      this.playMarimbaNote(root * 1.25, 0.18, 0.09, 0.06);
      this.playMarimbaNote(root * 1.5, 0.28, 0.11, 0.12);
    }

    playFeverStart() {
      const arp = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      arp.forEach((f, idx) => {
        this.playMarimbaNote(f, 0.22, 0.085, idx * 0.04);
      });
      this.playTone(140, 42, 0.28, 'sine', 0.17);
    }

    playBomb() {
      this.playTone(175, 34, 0.36, 'sawtooth', 0.17);
      this.playTone(115, 30, 0.4, 'sine', 0.23);
      this.playNoiseBurst(0.28, 'lowpass', 1250, 140, 0.2);
      this.playMarimbaNote(659.25, 0.15, 0.085, 0.11);
      this.playMarimbaNote(987.77, 0.24, 0.09, 0.19);
    }

    playGameOver() {
      const notes = [440, 392, 349.23, 293.66];
      notes.forEach((f, i) => {
        this.playMarimbaNote(f, 0.22, 0.08, i * 0.1);
      });
    }

    startMusic() {
      if (this.muted || this.bgmPlaying) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      this.bgmPlaying = true;
      const melody = [
        523.25, 659.25, 783.99, 659.25,
        880.0, 783.99, 659.25, 587.33,
        523.25, 659.25, 783.99, 1046.5,
        880.0, 783.99, 659.25, 0
      ];
      const bass = [
        130.81, 0, 196.0, 0,
        174.61, 0, 196.0, 0,
        130.81, 0, 196.0, 0,
        146.83, 0, 196.0, 164.81
      ];

      this.bgmTimer = window.setInterval(() => {
        if (this.muted || document.hidden || !state.started || state.gameOver) return;
        const step = this.bgmStep % melody.length;
        this.bgmStep++;
        const feverLift = state.feverTurns > 0 ? 1.12246 : 1;
        const note = melody[step];
        const bNote = bass[step];

        if (note > 0) {
          this.playMarimbaNote(note * feverLift, 0.16, 0.022);
        }
        if (bNote > 0) {
          this.playTone(bNote * feverLift, bNote * feverLift, 0.21, 'triangle', 0.024);
        }
        // Soft rhythmic sugar shaker on off-beats
        if (step % 2 === 1) {
          this.playNoiseBurst(0.022, 'highpass', 5500, 7000, state.feverTurns > 0 ? 0.015 : 0.009);
        }
      }, 240);
    }

    stopMusic() {
      this.bgmPlaying = false;
      if (this.bgmTimer !== null) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
  }

  const sound = new SweetAudio();

  // Game State
  const STAGE_STORAGE_KEY = 'sweetBlockBlast_stage_v1';
  function loadSavedStage() {
    try {
      return Math.max(1, parseInt(localStorage.getItem(STAGE_STORAGE_KEY) || '1', 10) || 1);
    } catch {
      return 1;
    }
  }
  function saveStage(stageNum) {
    try {
      localStorage.setItem(STAGE_STORAGE_KEY, String(stageNum));
    } catch {}
  }

  const state = {
    started: false,
    mode: 'classic', // 'classic' | 'stages'
    stage: loadSavedStage(),
    stageTarget: 400,
    stageTimeLimit: 65,
    stageTimeLeft: 65,
    stageCleared: false,
    stageTimerRunning: false,
    hasMadeFirstMove: false,
    isGamePaused: false,
    gameOver: false,
    board: createEmptyBoard(),
    tray: [null, null, null],
    score: 0,
    displayScore: 0,
    bestScore: loadBestScore(),
    starsEarned: 0,
    comboStreak: 0,
    comboResetCounter: 0,
    feverTurns: 0,
    drag: null,
    particles: [],
    floatingScores: [],
    shockwaves: [],
    lineFlashes: [],
    popCells: [], // { r, c, start, duration }
    shakeTime: 0,
    shakeMag: 0,
    heroTime: 0,
    comboTimeoutId: null,
    toastTimeoutId: null,
    pulseTimeoutId: null,
    adIntervalId: null,
    adOnReward: null,
    adBusy: false,
    metrics: {
      dpr: 1,
      appRect: null,
      boardRect: null,
      trayRect: null,
      boardPad: 8,
      boardCell: 40,
      gridOriginX: 8,
      gridOriginY: 8
    }
  };

  function createEmptyBoard() {
    return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
  }

  function cellTheme(cell) {
    if (!cell) return null;
    return typeof cell === 'string' ? cell : cell.theme;
  }

  function isCellBomb(cell) {
    return Boolean(cell && typeof cell === 'object' && cell.bomb);
  }

  function loadBestScore() {
    try {
      const val = parseInt(localStorage.getItem(BEST_STORAGE_KEY) || '0', 10);
      return Number.isFinite(val) && val > 0 ? val : 0;
    } catch (_) {
      return 0;
    }
  }

  function saveBestScore(val) {
    try {
      localStorage.setItem(BEST_STORAGE_KEY, String(val));
    } catch (_) {}
  }

  // Canvas & Geometry Utilities
  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawStarShape(ctx, cx, cy, outerR, innerR, points = 5) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (Math.PI * i) / points - Math.PI * 0.5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function syncCanvasSizes() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    state.metrics.dpr = dpr;

    const resizeOne = (canvas) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const w = Math.round(rect.width * dpr);
        const h = Math.round(rect.height * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
      }
      return rect;
    };

    state.metrics.appRect = dom.app.getBoundingClientRect();
    state.metrics.boardRect = resizeOne(dom.boardCanvas);
    state.metrics.trayRect = resizeOne(dom.trayCanvas);
    resizeOne(dom.dragCanvas);
    resizeOne(dom.heroDessertCanvas);

    const bw = state.metrics.boardRect.width || 320;
    const pad = Math.max(6, Math.round(bw * 0.025));
    state.metrics.boardPad = pad;
    state.metrics.boardCell = (bw - pad * 2) / GRID_SIZE;
    state.metrics.gridOriginX = pad;
    state.metrics.gridOriginY = pad;
  }

  // =========================================================
  // UPGRADED 3D DESSERT BLOCK RENDERER + CHERRY BOMB BLOCKS
  // =========================================================
  function drawDessertTile(ctx, x, y, size, theme, opts = {}) {
    if (size <= 2) return;
    const alpha = opts.alpha !== undefined ? opts.alpha : 1;
    const sx = opts.scaleX !== undefined ? opts.scaleX : (opts.scale !== undefined ? opts.scale : 1);
    const sy = opts.scaleY !== undefined ? opts.scaleY : (opts.scale !== undefined ? opts.scale : 1);
    const inset = Math.max(1, size * 0.042);

    ctx.save();
    ctx.globalAlpha = alpha;
    if (sx !== 1 || sy !== 1) {
      const cx = x + size * 0.5;
      const cy = y + size * 0.5;
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      ctx.translate(-cx, -cy);
    }

    const bx = x + inset;
    const by = y + inset;
    const bs = size - inset * 2;
    const r = Math.max(4, bs * 0.22);

    // Subtle tile drop shadow onto sunken well
    if (!opts.noShadow) {
      ctx.fillStyle = 'rgba(3, 7, 22, 0.52)';
      roundRectPath(ctx, bx, by + bs * 0.09, bs, bs, r);
      ctx.fill();
    }

    // Deep 3D extruded bottom bevel skirt
    const extrudeDepth = Math.max(2, bs * 0.11);
    const faceH = bs - extrudeDepth * 0.45;
    const skirtColor = theme === 'donut'
      ? '#7c2d12'
      : theme === 'icecream'
        ? '#78350f'
        : theme === 'chocolate'
          ? '#1e0b04'
          : '#92400e';

    ctx.fillStyle = skirtColor;
    roundRectPath(ctx, bx, by + extrudeDepth * 0.45, bs, faceH, r);
    ctx.fill();

    if (theme === 'donut') {
      drawDonutBlock(ctx, bx, by, bs, faceH, r);
    } else if (theme === 'icecream') {
      drawIceCreamBlock(ctx, bx, by, bs, faceH, r);
    } else if (theme === 'chocolate') {
      drawChocolateBlock(ctx, bx, by, bs, faceH, r);
    } else {
      drawCakeBlock(ctx, bx, by, bs, faceH, r);
    }

    // Crisp top-left glossy rim highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = Math.max(1, bs * 0.032);
    roundRectPath(ctx, bx + 0.5, by + 0.5, bs - 1, faceH - 1, r);
    ctx.stroke();

    // Cherry Bomb special block emblem + pulsing lit spark
    if (opts.bomb) {
      drawCherryBombEmblem(ctx, bx, by, bs, faceH, opts.now || performance.now());
    }

    // Pre-clear / impending line shimmer highlight
    if (opts.highlight) {
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.95)';
      ctx.lineWidth = Math.max(1.8, bs * 0.07);
      roundRectPath(ctx, bx + 1, by + 1, bs - 2, faceH - 2, r * 0.9);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawDonutBlock(ctx, x, y, w, h, r) {
    const crustGrad = ctx.createLinearGradient(x, y, x, y + h);
    crustGrad.addColorStop(0, '#fde68a');
    crustGrad.addColorStop(0.55, '#f59e0b');
    crustGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = crustGrad;
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fill();

    const pad = w * 0.07;
    const ix = x + pad;
    const iy = y + pad * 0.7;
    const is = w - pad * 2;
    const ih = h * 0.85;
    const ir = Math.max(3, r * 0.82);

    const glazeGrad = ctx.createLinearGradient(ix, iy, ix + is * 0.25, iy + ih);
    glazeGrad.addColorStop(0, '#fecdd3');
    glazeGrad.addColorStop(0.3, '#fb7185');
    glazeGrad.addColorStop(0.82, '#f43f5e');
    glazeGrad.addColorStop(1, '#be123c');

    ctx.save();
    roundRectPath(ctx, ix, iy, is, ih, ir);
    ctx.clip();
    ctx.fillStyle = glazeGrad;
    ctx.fillRect(ix, iy, is, ih);

    // Glossy specular icing band
    ctx.fillStyle = 'rgba(255, 255, 255, 0.44)';
    ctx.beginPath();
    ctx.ellipse(ix + is * 0.34, iy + ih * 0.18, is * 0.3, ih * 0.12, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const cx = x + w * 0.5;
    const cy = y + h * 0.48;
    const holeR = w * 0.16;

    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(cx, cy, holeR + w * 0.045, 0, Math.PI * 2);
    ctx.fill();

    const holeGrad = ctx.createRadialGradient(cx, cy - holeR * 0.25, holeR * 0.1, cx, cy, holeR);
    holeGrad.addColorStop(0, '#0f1c3f');
    holeGrad.addColorStop(0.76, '#172554');
    holeGrad.addColorStop(1, '#78350f');
    ctx.fillStyle = holeGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, holeR, 0, Math.PI * 2);
    ctx.fill();

    // Specular ring shine
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = Math.max(1.3, w * 0.046);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, holeR + w * 0.125, -2.55, -1.4);
    ctx.stroke();

    const sprinkles = [
      { dx: -0.24, dy: -0.21, a: 0.5, c: '#fef08a' },
      { dx: 0.24, dy: -0.18, a: -0.6, c: '#38bdf8' },
      { dx: -0.25, dy: 0.16, a: -0.4, c: '#ffffff' },
      { dx: 0.23, dy: 0.18, a: 0.65, c: '#a7f3d0' },
      { dx: 0.02, dy: 0.27, a: 0.15, c: '#fde047' }
    ];
    ctx.lineWidth = Math.max(1.4, w * 0.056);
    for (const sp of sprinkles) {
      const sx = cx + sp.dx * w;
      const sy = cy + sp.dy * h;
      const len = w * 0.055;
      ctx.strokeStyle = sp.c;
      ctx.beginPath();
      ctx.moveTo(sx - Math.cos(sp.a) * len, sy - Math.sin(sp.a) * len);
      ctx.lineTo(sx + Math.cos(sp.a) * len, sy + Math.sin(sp.a) * len);
      ctx.stroke();
    }
  }

  function drawIceCreamBlock(ctx, x, y, w, h, r) {
    const coneGrad = ctx.createLinearGradient(x, y, x, y + h);
    coneGrad.addColorStop(0, '#fde68a');
    coneGrad.addColorStop(0.6, '#d97706');
    coneGrad.addColorStop(1, '#92400e');
    ctx.fillStyle = coneGrad;
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fill();

    // Crisp waffle embossing along lower cone lip
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.44)';
    ctx.lineWidth = Math.max(1, w * 0.026);
    const step = w * 0.19;
    for (let d = -w; d < w * 2; d += step) {
      ctx.beginPath();
      ctx.moveTo(x + d, y + h * 0.66);
      ctx.lineTo(x + d + w * 0.35, y + h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + d + w * 0.35, y + h * 0.66);
      ctx.lineTo(x + d, y + h);
      ctx.stroke();
    }
    ctx.restore();

    const pad = w * 0.065;
    const mx = x + pad;
    const my = y + pad * 0.7;
    const ms = w - pad * 2;
    const mh = h * 0.82;
    const mr = Math.max(3, r * 0.84);

    ctx.save();
    roundRectPath(ctx, mx, my, ms, mh, mr);
    ctx.clip();

    const mintGrad = ctx.createLinearGradient(mx, my, mx + ms, my + mh);
    mintGrad.addColorStop(0, '#d1fae5');
    mintGrad.addColorStop(0.45, '#34d399');
    mintGrad.addColorStop(1, '#059669');
    ctx.fillStyle = mintGrad;
    ctx.fillRect(mx, my, ms, mh);

    // Berry swirl ribbon
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.moveTo(mx - ms * 0.1, my + mh * 0.56);
    ctx.bezierCurveTo(mx + ms * 0.25, my + mh * 0.2, mx + ms * 0.62, my + mh * 0.82, mx + ms * 1.1, my + mh * 0.32);
    ctx.lineTo(mx + ms * 1.1, my + mh * 0.56);
    ctx.bezierCurveTo(mx + ms * 0.62, my + mh * 1.02, mx + ms * 0.25, my + mh * 0.44, mx - ms * 0.1, my + mh * 0.76);
    ctx.closePath();
    ctx.fill();

    // Glossy highlight arc
    ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
    ctx.beginPath();
    ctx.ellipse(mx + ms * 0.32, my + mh * 0.18, ms * 0.28, mh * 0.1, -0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Glossy ruby cherry
    const chX = x + w * 0.68;
    const chY = y + h * 0.29;
    const chR = w * 0.14;
    const cherryGrad = ctx.createRadialGradient(chX - chR * 0.3, chY - chR * 0.3, chR * 0.1, chX, chY, chR);
    cherryGrad.addColorStop(0, '#fecdd3');
    cherryGrad.addColorStop(0.35, '#ef4444');
    cherryGrad.addColorStop(1, '#991b1b');
    ctx.fillStyle = cherryGrad;
    ctx.beginPath();
    ctx.arc(chX, chY, chR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.arc(chX - chR * 0.32, chY - chR * 0.32, chR * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawChocolateBlock(ctx, x, y, w, h, r) {
    const baseGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    baseGrad.addColorStop(0, '#9a582d');
    baseGrad.addColorStop(0.35, '#5c2d16');
    baseGrad.addColorStop(1, '#2b1006');
    ctx.fillStyle = baseGrad;
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fill();

    const pad = w * 0.14;
    const tx = x + pad;
    const ty = y + pad * 0.85;
    const ts = w - pad * 2;
    const th = h - pad * 1.85;
    const tr = Math.max(2.5, r * 0.6);

    const topGrad = ctx.createLinearGradient(tx, ty, tx + ts, ty + th);
    topGrad.addColorStop(0, '#854628');
    topGrad.addColorStop(0.55, '#5b2b15');
    topGrad.addColorStop(1, '#3b190b');
    ctx.fillStyle = topGrad;
    roundRectPath(ctx, tx, ty, ts, th, tr);
    ctx.fill();

    // Faceted 3D bevel highlights
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.38)';
    ctx.lineWidth = Math.max(1, w * 0.032);
    ctx.beginPath();
    ctx.moveTo(tx + tr, ty);
    ctx.lineTo(tx + ts - tr, ty);
    ctx.moveTo(tx, ty + th - tr);
    ctx.lineTo(tx, ty + tr);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(18, 6, 2, 0.78)';
    ctx.beginPath();
    ctx.moveTo(tx + ts, ty + tr);
    ctx.lineTo(tx + ts, ty + th - tr);
    ctx.moveTo(tx + tr, ty + th);
    ctx.lineTo(tx + ts - tr, ty + th);
    ctx.stroke();

    // Caramel drizzle
    ctx.save();
    roundRectPath(ctx, x + w * 0.05, y + h * 0.05, w * 0.9, h * 0.9, r * 0.9);
    ctx.clip();

    ctx.lineCap = 'round';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = Math.max(2.5, w * 0.13);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.05, y + h * 0.62);
    ctx.bezierCurveTo(x + w * 0.25, y + h * 0.24, x + w * 0.55, y + h * 0.82, x + w * 1.05, y + h * 0.31);
    ctx.stroke();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = Math.max(1.1, w * 0.05);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.05, y + h * 0.59);
    ctx.bezierCurveTo(x + w * 0.25, y + h * 0.21, x + w * 0.55, y + h * 0.79, x + w * 1.05, y + h * 0.28);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.27, y + h * 0.21, w * 0.13, h * 0.055, -0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCakeBlock(ctx, x, y, w, h, r) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();

    const spongeGrad = ctx.createLinearGradient(x, y, x, y + h);
    spongeGrad.addColorStop(0, '#fef08a');
    spongeGrad.addColorStop(0.7, '#f59e0b');
    spongeGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = spongeGrad;
    ctx.fillRect(x, y, w, h);

    // Berry jam center layer
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(x, y + h * 0.58, w, h * 0.13);
    ctx.fillStyle = 'rgba(255, 228, 230, 0.55)';
    ctx.fillRect(x, y + h * 0.58, w, h * 0.03);

    // Fluffy whipped-cream frosting top
    const creamGrad = ctx.createLinearGradient(x, y, x, y + h * 0.54);
    creamGrad.addColorStop(0, '#ffffff');
    creamGrad.addColorStop(1, '#ffe4e6');
    ctx.fillStyle = creamGrad;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h * 0.39);
    ctx.quadraticCurveTo(x + w * 0.83, y + h * 0.52, x + w * 0.66, y + h * 0.39);
    ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.54, x + w * 0.34, y + h * 0.39);
    ctx.quadraticCurveTo(x + w * 0.17, y + h * 0.52, x, y + h * 0.39);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Ruby strawberry garnish & mint leaf
    const sx = x + w * 0.52;
    const sy = y + h * 0.25;
    const sr = w * 0.155;

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(sx - sr * 0.72, sy - sr * 0.55, sr * 0.58, sr * 0.28, -0.55, 0, Math.PI * 2);
    ctx.fill();

    const berryGrad = ctx.createRadialGradient(sx - sr * 0.25, sy - sr * 0.25, sr * 0.1, sx, sy, sr);
    berryGrad.addColorStop(0, '#fecdd3');
    berryGrad.addColorStop(0.4, '#e11d48');
    berryGrad.addColorStop(1, '#881337');
    ctx.fillStyle = berryGrad;
    ctx.beginPath();
    ctx.moveTo(sx, sy + sr * 0.96);
    ctx.bezierCurveTo(sx - sr * 1.1, sy + sr * 0.25, sx - sr * 0.95, sy - sr * 0.9, sx, sy - sr * 0.65);
    ctx.bezierCurveTo(sx + sr * 0.95, sy - sr * 0.9, sx + sr * 1.1, sy + sr * 0.25, sx, sy + sr * 0.96);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(sx - sr * 0.26, sy - sr * 0.24, sr * 0.23, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCherryBombEmblem(ctx, x, y, w, h, now) {
    const cx = x + w * 0.5;
    const cy = y + h * 0.56;
    const br = w * 0.26;
    const pulse = 0.7 + 0.3 * Math.sin(now * 0.012);

    ctx.save();
    // Pulsing golden warning/power aura ring
    ctx.strokeStyle = `rgba(253, 224, 71, ${(0.55 * pulse).toFixed(2)})`;
    ctx.lineWidth = Math.max(1.5, w * 0.06);
    ctx.beginPath();
    ctx.arc(cx, cy, br + w * 0.06, 0, Math.PI * 2);
    ctx.stroke();

    // Glossy cherry-bomb sphere
    const bombGrad = ctx.createRadialGradient(cx - br * 0.35, cy - br * 0.35, br * 0.1, cx, cy, br);
    bombGrad.addColorStop(0, '#fb7185');
    bombGrad.addColorStop(0.35, '#881337');
    bombGrad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = bombGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, br, 0, Math.PI * 2);
    ctx.fill();

    // Fuse stem
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = Math.max(1.4, w * 0.055);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + br * 0.2, cy - br * 0.78);
    ctx.quadraticCurveTo(cx + br * 0.65, cy - br * 1.45, cx + br * 1.05, cy - br * 1.25);
    ctx.stroke();

    // Live flickering fuse spark
    const sparkX = cx + br * 1.06;
    const sparkY = cy - br * 1.25;
    const sparkR = w * (0.09 + 0.03 * Math.sin(now * 0.03));
    ctx.fillStyle = '#fef08a';
    drawStarShape(ctx, sparkX, sparkY, sparkR, sparkR * 0.42, 4);
    ctx.fill();

    // Bomb specular sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(cx - br * 0.34, cy - br * 0.34, br * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // =========================================================
  // HERO SHOWCASE CANVAS (#heroDessertCanvas)
  // =========================================================
  const HERO_SPARKLES = Array.from({ length: 18 }, (_, i) => ({
    x: ((i * 53 + 19) % 100) / 100,
    y: ((i * 37 + 11) % 100) / 100,
    r: 1.5 + (i % 3) * 1.1,
    phase: i * 0.85,
    speed: 1.6 + (i % 4) * 0.45
  }));

  function renderHeroCanvas(timeSec) {
    const w = dom.heroDessertCanvas.getBoundingClientRect().width || 320;
    const h = dom.heroDessertCanvas.getBoundingClientRect().height || 164;
    const dpr = state.metrics.dpr;
    heroCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    heroCtx.clearRect(0, 0, w, h);

    const bgGlow = heroCtx.createRadialGradient(w * 0.5, h * 0.56, 8, w * 0.5, h * 0.56, w * 0.52);
    bgGlow.addColorStop(0, 'rgba(59, 130, 246, 0.26)');
    bgGlow.addColorStop(1, 'rgba(15, 28, 63, 0)');
    heroCtx.fillStyle = bgGlow;
    heroCtx.fillRect(0, 0, w, h);

    for (const sp of HERO_SPARKLES) {
      const alpha = 0.22 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * sp.speed + sp.phase));
      heroCtx.fillStyle = `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
      heroCtx.beginPath();
      heroCtx.arc(sp.x * w, sp.y * h, sp.r, 0, Math.PI * 2);
      heroCtx.fill();
    }

    const tileSize = Math.min(w * 0.195, h * 0.44);
    const items = [
      { theme: 'donut', xFrac: 0.17, yBase: 0.47, tilt: -0.1, phase: 0.0 },
      { theme: 'icecream', xFrac: 0.39, yBase: 0.41, tilt: 0.06, phase: 1.3 },
      { theme: 'chocolate', xFrac: 0.61, yBase: 0.49, tilt: -0.05, phase: 2.5 },
      { theme: 'cake', xFrac: 0.83, yBase: 0.42, tilt: 0.09, phase: 3.7 }
    ];

    for (const item of items) {
      const bob = Math.sin(timeSec * 2.4 + item.phase) * (h * 0.05);
      const cx = w * item.xFrac;
      const cy = h * item.yBase + bob;
      const shadowScale = 1 - bob / (h * 0.32);

      heroCtx.fillStyle = 'rgba(4, 9, 28, 0.48)';
      heroCtx.beginPath();
      heroCtx.ellipse(cx, h * 0.82, tileSize * 0.46 * shadowScale, tileSize * 0.12 * shadowScale, 0, 0, Math.PI * 2);
      heroCtx.fill();

      heroCtx.save();
      heroCtx.translate(cx, cy);
      heroCtx.rotate(item.tilt + Math.sin(timeSec * 1.8 + item.phase) * 0.05);
      drawDessertTile(heroCtx, -tileSize * 0.5, -tileSize * 0.5, tileSize, item.theme, { noShadow: true });
      heroCtx.restore();
    }
  }

  // =========================================================
  // POLYOMINO GENERATOR & 8x8 LOGIC
  // =========================================================
  function pickWeightedTemplate(excludeBigSquare = false) {
    const pool = excludeBigSquare
      ? SHAPE_POOL.filter((s) => s.id !== 'sq3')
      : SHAPE_POOL;
    let total = 0;
    for (const item of pool) total += item.weight;
    let r = Math.random() * total;
    for (const item of pool) {
      r -= item.weight;
      if (r <= 0) return item;
    }
    return pool[0];
  }

  function countBoardBombs() {
    let n = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (isCellBomb(state.board[r][c])) n++;
      }
    }
    return n;
  }

  function canPlace(piece, startRow, startCol) {
    if (!piece) return false;
    if (startRow < 0 || startCol < 0) return false;
    if (startRow + piece.rows > GRID_SIZE || startCol + piece.cols > GRID_SIZE) return false;
    for (const [dr, dc] of piece.cells) {
      if (state.board[startRow + dr][startCol + dc] !== null) {
        return false;
      }
    }
    return true;
  }

  function pieceFitsAnywhere(piece) {
    if (!piece) return false;
    for (let r = 0; r <= GRID_SIZE - piece.rows; r++) {
      for (let c = 0; c <= GRID_SIZE - piece.cols; c++) {
        if (canPlace(piece, r, c)) return true;
      }
    }
    return false;
  }

  function hasAnyValidMove() {
    for (const piece of state.tray) {
      if (piece && pieceFitsAnywhere(piece)) return true;
    }
    return false;
  }

  function dealTrayPieces() {
    const usedThemes = new Set();
    let hasBigSq = false;
    let bombAssigned = countBoardBombs() >= 2;
    const nextTray = [];

    for (let i = 0; i < 3; i++) {
      const tpl = pickWeightedTemplate(hasBigSq);
      if (tpl.id === 'sq3') hasBigSq = true;

      let themeChoices = THEMES.filter((t) => !usedThemes.has(t));
      if (themeChoices.length === 0) themeChoices = THEMES;
      const theme = themeChoices[Math.floor(Math.random() * themeChoices.length)];
      usedThemes.add(theme);

      let bombIndex = -1;
      if (!bombAssigned && tpl.cells.length >= 2 && Math.random() < 0.16) {
        bombIndex = Math.floor(Math.random() * tpl.cells.length);
        bombAssigned = true;
      }

      nextTray.push({
        id: tpl.id,
        cells: tpl.cells,
        rows: tpl.rows,
        cols: tpl.cols,
        theme,
        bombIndex
      });
    }

    const emptyCells = countEmptyCells();
    if (emptyCells >= 12 && !nextTray.some((p) => pieceFitsAnywhere(p))) {
      const smallCandidates = SHAPE_POOL.filter((s) => s.cells.length <= 3);
      for (let attempt = 0; attempt < 16; attempt++) {
        const candidate = smallCandidates[Math.floor(Math.random() * smallCandidates.length)];
        const testPiece = {
          id: candidate.id,
          cells: candidate.cells,
          rows: candidate.rows,
          cols: candidate.cols,
          theme: nextTray[2].theme,
          bombIndex: -1
        };
        if (pieceFitsAnywhere(testPiece)) {
          nextTray[2] = testPiece;
          break;
        }
      }
    }

    state.tray = nextTray;
  }

  function countEmptyCells() {
    let n = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (state.board[r][c] === null) n++;
      }
    }
    return n;
  }

  function countFilledCells() {
    return GRID_SIZE * GRID_SIZE - countEmptyCells();
  }

  function getPredictedClears(piece, startRow, startCol) {
    const rows = [];
    const cols = [];
    if (!canPlace(piece, startRow, startCol)) return { rows, cols };

    const tempSet = new Set();
    for (const [dr, dc] of piece.cells) {
      tempSet.add(`${startRow + dr},${startCol + dc}`);
    }

    for (let r = 0; r < GRID_SIZE; r++) {
      let full = true;
      for (let c = 0; c < GRID_SIZE; c++) {
        if (state.board[r][c] === null && !tempSet.has(`${r},${c}`)) {
          full = false;
          break;
        }
      }
      if (full) rows.push(r);
    }

    for (let c = 0; c < GRID_SIZE; c++) {
      let full = true;
      for (let r = 0; r < GRID_SIZE; r++) {
        if (state.board[r][c] === null && !tempSet.has(`${r},${c}`)) {
          full = false;
          break;
        }
      }
      if (full) cols.push(c);
    }

    return { rows, cols };
  }

  function placePieceAt(slotIndex, startRow, startCol) {
    const piece = state.tray[slotIndex];
    if (!canPlace(piece, startRow, startCol)) return false;

    const now = performance.now();
    const bRect = state.metrics.boardRect;
    const aRect = state.metrics.appRect;
    const ox = (bRect.left - aRect.left) + state.metrics.gridOriginX;
    const oy = (bRect.top - aRect.top) + state.metrics.gridOriginY;
    const cs = state.metrics.boardCell;

    const wasFever = state.feverTurns > 0;
    const feverMult = wasFever ? 2 : 1;

    for (let idx = 0; idx < piece.cells.length; idx++) {
      const [dr, dc] = piece.cells[idx];
      const r = startRow + dr;
      const c = startCol + dc;
      state.board[r][c] = {
        theme: piece.theme,
        bomb: idx === piece.bombIndex
      };
      state.popCells.push({ r, c, start: now, duration: 340 });
    }

    state.tray[slotIndex] = null;

    const pieceCenterX = ox + (startCol + piece.cols * 0.5) * cs;
    const pieceCenterY = oy + (startRow + piece.rows * 0.5) * cs;

    // Soft white placement shockwave ring
    state.shockwaves.push({
      x: pieceCenterX,
      y: pieceCenterY,
      maxR: cs * Math.max(piece.rows, piece.cols) * 0.95 + 14,
      start: now,
      duration: 290,
      color: 'rgba(255, 255, 255, 0.72)'
    });

    // Placement points (doubled in Sugar Fever!)
    const placePts = piece.cells.length * 10 * feverMult;
    let totalGained = placePts;

    // Detect completed rows & columns simultaneously
    const clearedRows = [];
    const clearedCols = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      let full = true;
      for (let c = 0; c < GRID_SIZE; c++) {
        if (state.board[r][c] === null) {
          full = false;
          break;
        }
      }
      if (full) clearedRows.push(r);
    }

    for (let c = 0; c < GRID_SIZE; c++) {
      let full = true;
      for (let r = 0; r < GRID_SIZE; r++) {
        if (state.board[r][c] === null) {
          full = false;
          break;
        }
      }
      if (full) clearedCols.push(c);
    }

    const lines = clearedRows.length + clearedCols.length;
    sound.playPlace();

    if (lines > 0) {
      state.comboStreak += 1;
      state.comboResetCounter = 0;
      const comboMult = Math.max(lines, state.comboStreak);
      const rawLinePts = Math.round(lines * 100 * (1 + (comboMult - 1) * 0.5));
      totalGained += rawLinePts * feverMult;

      // Collect all cells cleared by rows/cols + queue any Cherry Bombs for 3x3 chain blast
      const clearedCoords = new Map();
      const bombQueue = [];
      const visitedBombs = new Set();

      const enqueueCell = (r, c) => {
        const cell = state.board[r][c];
        if (!cell) return;
        const key = `${r},${c}`;
        if (!clearedCoords.has(key)) {
          clearedCoords.set(key, { r, c, theme: cellTheme(cell), bomb: isCellBomb(cell) });
        }
        if (isCellBomb(cell) && !visitedBombs.has(key)) {
          visitedBombs.add(key);
          bombQueue.push([r, c]);
        }
      };

      for (const r of clearedRows) {
        for (let c = 0; c < GRID_SIZE; c++) enqueueCell(r, c);
      }
      for (const c of clearedCols) {
        for (let r = 0; r < GRID_SIZE; r++) enqueueCell(r, c);
      }

      // Cherry Bomb 3x3 chain detonation
      let extraBombedCount = 0;
      while (bombQueue.length > 0) {
        const [br, bc] = bombQueue.shift();
        const bx = ox + (bc + 0.5) * cs;
        const by = oy + (br + 0.5) * cs;
        state.shockwaves.push({
          x: bx,
          y: by,
          maxR: cs * 2.2,
          start: now,
          duration: 380,
          color: 'rgba(253, 224, 71, 0.9)'
        });
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = br + dr;
            const nc = bc + dc;
            if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
            const nKey = `${nr},${nc}`;
            if (!clearedCoords.has(nKey) && state.board[nr][nc] !== null) {
              extraBombedCount++;
              enqueueCell(nr, nc);
            }
          }
        }
      }

      if (visitedBombs.size > 0) {
        totalGained += (extraBombedCount * 25 + visitedBombs.size * 50) * feverMult;
        sound.playBomb();
      }

      // Clear cells & burst 25+ colorful sprinkles, chunks, and stars
      const particlesPerCell = Math.max(4, Math.ceil(28 / Math.max(1, clearedCoords.size)));
      for (const item of clearedCoords.values()) {
        state.board[item.r][item.c] = null;
        spawnClearBurst(
          ox + (item.c + 0.5) * cs,
          oy + (item.r + 0.5) * cs,
          item.theme || piece.theme,
          item.bomb ? particlesPerCell + 8 : particlesPerCell
        );
      }

      for (const r of clearedRows) {
        state.lineFlashes.push({ type: 'row', index: r, start: now, duration: 360 });
      }
      for (const c of clearedCols) {
        state.lineFlashes.push({ type: 'col', index: c, start: now, duration: 360 });
      }

      const allClear = countFilledCells() === 0;
      if (allClear) {
        totalGained += 500 * feverMult;
      }

      // Consume 1 Fever turn if already active, then check Combo x3 activation/refresh
      if (wasFever) {
        state.feverTurns = Math.max(0, state.feverTurns - 1);
      }
      let triggeredFeverNow = false;
      if (comboMult >= 3) {
        triggeredFeverNow = state.feverTurns === 0;
        state.feverTurns = FEVER_TURNS_MAX;
        sound.playFeverStart();
      }

      // Flying score popup arcing straight into #currentScore
      spawnFlyingScore(
        pieceCenterX,
        pieceCenterY,
        `+${totalGained}`,
        wasFever || comboMult >= 2 ? '#fde047' : '#ffffff'
      );

      showCalloutAndCombo(comboMult, totalGained, lines, allClear, visitedBombs.size > 0, triggeredFeverNow);

      state.shakeTime = now;
      state.shakeMag = Math.min(9, 3 + lines * 1.4 + (comboMult >= 2 ? comboMult * 1.1 : 0));
      sound.playClear(comboMult, lines);
      haptic('notify', 'success');
    } else {
      state.comboResetCounter += 1;
      if (state.comboResetCounter >= 3) {
        state.comboStreak = 0;
      }
      if (wasFever) {
        state.feverTurns = Math.max(0, state.feverTurns - 1);
      }
      spawnFlyingScore(
        pieceCenterX,
        pieceCenterY,
        `+${placePts}`,
        wasFever ? '#fde047' : '#e2e8f0'
      );
      haptic('impact', 'medium');
    }

    syncFeverUI();
    addScore(totalGained);

    if (state.tray.every((p) => p === null)) {
      dealTrayPieces();
    }

    if (state.mode === 'stages' && !state.stageCleared && state.score >= state.stageTarget) {
      triggerStageClear();
      return true;
    }

    if (!hasAnyValidMove()) {
      triggerGameOver();
    }

    return true;
  }

  function syncFeverUI() {
    const active = state.feverTurns > 0;
    dom.boardFrame.classList.toggle('is-fever', active);
    dom.feverBadge.classList.toggle('hidden', !active);
    dom.feverScoreChip.classList.toggle('hidden', !active);
    dom.currentScore.classList.toggle('is-fever', active);
    dom.feverTurnsLeft.textContent = String(state.feverTurns);
  }

  function computeMilestonePct(score) {
    const [m1, m2, m3] = MILESTONES;
    if (score <= 0) return 0;
    if (score < m1) return (score / m1) * 33.33;
    if (score < m2) return 33.33 + ((score - m1) / (m2 - m1)) * 33.33;
    if (score < m3) return 66.66 + ((score - m2) / (m3 - m2)) * 33.34;
    return 100;
  }

  function updateMilestonesUI(celebrateNew = false) {
    const pct = computeMilestonePct(state.score);
    dom.milestoneFill.style.width = `${pct.toFixed(2)}%`;

    for (let i = 0; i < MILESTONES.length; i++) {
      const starEl = dom.stars[i];
      if (!starEl) continue;
      const reached = state.score >= MILESTONES[i];
      if (reached && state.starsEarned < i + 1) {
        state.starsEarned = i + 1;
        starEl.classList.add('is-earned');
        if (celebrateNew) {
          sound.playMilestone(i + 1);
          haptic('notify', 'success');
          const sr = starEl.getBoundingClientRect();
          const aRect = state.metrics.appRect || dom.app.getBoundingClientRect();
          spawnClearBurst(
            sr.left + sr.width * 0.5 - aRect.left,
            sr.top + sr.height * 0.5 - aRect.top,
            'chocolate',
            18
          );
          showToast(`${'★'.repeat(i + 1)} MILESTONE REACHED!`);
        }
      } else if (!reached) {
        starEl.classList.remove('is-earned');
      }
    }
  }

  function addScore(points) {
    state.score += points;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      saveBestScore(state.bestScore);
      updateScoreDisplays();
    }
    updateMilestonesUI(true);
  }

  function updateScoreDisplays() {
    dom.currentScore.textContent = String(Math.round(state.displayScore));
    dom.bestScore.textContent = String(state.bestScore);
    dom.startBestScore.textContent = String(state.bestScore);
  }

  // =========================================================
  // CALLOUTS, COMBO POPUP, PARTICLES & SCORE FLIGHT
  // =========================================================
  function showCalloutAndCombo(comboMult, points, lines, allClear, hadBomb, triggeredFever) {
    clearTimeout(state.comboTimeoutId);
    dom.comboOverlay.classList.remove('is-visible');
    void dom.comboOverlay.offsetWidth;

    let callout = 'TASTY!';
    if (allClear || comboMult >= 4 || lines >= 4) callout = 'UNBELIEVABLE!';
    else if (comboMult === 3 || lines === 3) callout = 'SUGAR RUSH!';
    else if (comboMult === 2 || lines === 2) callout = 'SWEET!';
    else if (hadBomb) callout = 'CHERRY BOOM!';

    dom.comboCallout.textContent = callout;

    if (allClear) {
      dom.comboBadge.textContent = comboMult >= 2 ? `ALL CLEAR x${comboMult}!` : 'ALL CLEAR!';
      dom.comboBadge.classList.remove('hidden');
      dom.comboSub.textContent = triggeredFever ? 'SUGAR FEVER 2X!' : 'ROYAL BOARD SWEEP!';
    } else if (comboMult >= 2) {
      dom.comboBadge.textContent = `COMBO x${comboMult}`;
      dom.comboBadge.classList.remove('hidden');
      if (triggeredFever) dom.comboSub.textContent = 'SUGAR FEVER 2X ACTIVATED!';
      else if (lines >= 3) dom.comboSub.textContent = 'MULTI-LINE BLAST!';
      else if (lines === 2) dom.comboSub.textContent = 'DOUBLE SWEET!';
      else dom.comboSub.textContent = 'COMBO STREAK!';
    } else {
      dom.comboBadge.classList.add('hidden');
      dom.comboSub.textContent = hadBomb ? '3×3 CHERRY DETONATION!' : 'LINE BLAST!';
    }

    dom.comboPoints.textContent = `+${points}`;
    dom.comboOverlay.setAttribute('aria-hidden', 'false');
    dom.comboOverlay.classList.add('is-visible');

    state.comboTimeoutId = window.setTimeout(() => {
      dom.comboOverlay.classList.remove('is-visible');
      dom.comboOverlay.setAttribute('aria-hidden', 'true');
    }, 1150);
  }

  function spawnClearBurst(x, y, theme, count = 6) {
    const palette = THEME_COLORS[theme] || THEME_COLORS.donut;
    const colors = [palette.primary, palette.crumb, palette.chunk, '#fde047', '#38bdf8', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.8;
      const speed = 85 + Math.random() * 210;
      const kindIdx = i % 3;
      const shape = kindIdx === 0 ? 'sprinkle' : kindIdx === 1 ? 'chunk' : 'star';
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65,
        size: shape === 'star' ? 5.5 + Math.random() * 4.5 : 4 + Math.random() * 4.5,
        color: shape === 'chunk' ? palette.chunk : colors[i % colors.length],
        life: 0,
        maxLife: 0.48 + Math.random() * 0.36,
        shape,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 12
      });
    }
  }

  function spawnFlyingScore(startX, startY, text, color) {
    const sRect = dom.currentScore.getBoundingClientRect();
    const aRect = state.metrics.appRect || dom.app.getBoundingClientRect();
    const targetX = sRect.width > 0 ? sRect.left + sRect.width * 0.5 - aRect.left : aRect.width * 0.5;
    const targetY = sRect.height > 0 ? sRect.top + sRect.height * 0.5 - aRect.top : 20;

    state.floatingScores.push({
      startX,
      startY,
      targetX,
      targetY,
      ctrlX: (startX + targetX) * 0.5 + (startX < targetX ? -28 : 28),
      ctrlY: Math.min(startY, targetY) - 34,
      text,
      color: color || '#ffffff',
      life: 0,
      maxLife: 0.72
    });
  }

  function pulseScoreCounter() {
    clearTimeout(state.pulseTimeoutId);
    dom.currentScore.classList.add('is-pulse');
    state.pulseTimeoutId = window.setTimeout(() => {
      dom.currentScore.classList.remove('is-pulse');
    }, 160);
  }

  function showToast(msg) {
    clearTimeout(state.toastTimeoutId);
    dom.toast.textContent = msg;
    dom.toast.classList.remove('hidden');
    state.toastTimeoutId = window.setTimeout(() => {
      dom.toast.classList.add('hidden');
    }, 2300);
  }

  // =========================================================
  // DENSEST 3x3 BOMB BLAST & MONETAG REWARDED AD FLOW
  // =========================================================
  function findDensest3x3Center() {
    let bestCenter = null;
    let bestScore = -1;

    for (let cr = 1; cr <= GRID_SIZE - 2; cr++) {
      for (let cc = 1; cc <= GRID_SIZE - 2; cc++) {
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (state.board[cr + dr][cc + dc] !== null) count++;
          }
        }
        if (count === 0) continue;

        const backup = [];
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            backup.push([cr + dr, cc + dc, state.board[cr + dr][cc + dc]]);
            state.board[cr + dr][cc + dc] = null;
          }
        }
        const unlocksMove = hasAnyValidMove();
        for (const [r, c, val] of backup) {
          state.board[r][c] = val;
        }

        const distPenalty = (Math.abs(cr - 3.5) + Math.abs(cc - 3.5)) * 0.05;
        const score = (unlocksMove ? 100 : 0) + count - distPenalty;
        if (score > bestScore) {
          bestScore = score;
          bestCenter = { cr, cc, count, unlocksMove };
        }
      }
    }

    return bestCenter;
  }

  function blastDensest3x3(isRevive) {
    const target = findDensest3x3Center();
    if (!target) {
      if (isRevive) {
        dealTrayPieces();
        state.gameOver = false;
      }
      return 0;
    }

    const bRect = state.metrics.boardRect;
    const aRect = state.metrics.appRect;
    const ox = (bRect.left - aRect.left) + state.metrics.gridOriginX;
    const oy = (bRect.top - aRect.top) + state.metrics.gridOriginY;
    const cs = state.metrics.boardCell;
    const now = performance.now();

    let cleared = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const r = target.cr + dr;
        const c = target.cc + dc;
        const cell = state.board[r][c];
        if (cell !== null) {
          cleared++;
          state.board[r][c] = null;
          spawnClearBurst(
            ox + (c + 0.5) * cs,
            oy + (r + 0.5) * cs,
            cellTheme(cell),
            8
          );
        }
      }
    }

    const bx = ox + (target.cc + 0.5) * cs;
    const by = oy + (target.cr + 0.5) * cs;
    state.shockwaves.push({
      x: bx,
      y: by,
      maxR: cs * 2.4,
      start: now,
      duration: 380,
      color: 'rgba(253, 224, 71, 0.92)'
    });
    spawnClearBurst(bx, by, 'chocolate', 16);

    const feverMult = state.feverTurns > 0 ? 2 : 1;
    const bombBonus = cleared > 0 ? cleared * 15 * feverMult : 0;
    if (bombBonus > 0) {
      spawnFlyingScore(bx, by, `+${bombBonus}`, '#fde047');
      addScore(bombBonus);
    }

    state.shakeTime = now;
    state.shakeMag = 8.5;
    sound.playBomb();
    haptic('notify', 'success');

    if (isRevive) {
      state.gameOver = false;
      dom.gameOverModal.classList.add('hidden');
      if (!hasAnyValidMove()) {
        dealTrayPieces();
      }
      if (!sound.muted && state.started) {
        sound.startMusic();
      }
    }

    return cleared;
  }

  const ADSGRAM_BLOCK_ID = '64076';

  function getAdsgramBlockId() {
    if (window.__tzAdsgram && typeof window.__tzAdsgram.getBlockId === "function") {
      return window.__tzAdsgram.getBlockId(ADSGRAM_BLOCK_ID);
    }
    try {
      const qBlock = new URLSearchParams(window.location.search).get("blockId");
      if (qBlock && /^\d+$/.test(qBlock.trim())) return String(qBlock.trim());
    } catch (_) {}
    return String(ADSGRAM_BLOCK_ID);
  }

  async function showRewardedAd(onReward, onError) {
    if (window.__tzAdsgram) window.__tzAdsgram.hydrateHash();
    if (window.__tzAdsgram && !window.__tzAdsgram.isInsideTelegram()) {
      showToast("Open inside Telegram to watch rewarded ads.");
      if (typeof onError === "function") onError(new Error("outside_telegram"));
      return false;
    }
    const sdk = window.__tzAdsgram
      ? await window.__tzAdsgram.waitForSdk(3000)
      : (window.Adsgram && typeof window.Adsgram.init === "function" ? window.Adsgram : null);
    if (!sdk) {
      showToast("Ad SDK still loading. Try again.");
      if (typeof onError === "function") onError(new Error("adsgram_unavailable"));
      return false;
    }
    const blockId = getAdsgramBlockId();
    try {
      const controller = sdk.init({ blockId: blockId });
      if (!controller || typeof controller.show !== "function") {
        throw new Error("adsgram_controller_invalid");
      }
      const result = await controller.show();
      if (result && result.done === false) {
        if (typeof onError === "function") onError(new Error("ad_skipped"));
        return false;
      }
      if (typeof onReward === "function") onReward(result);
      return true;
    } catch (err) {
      console.error("[AdsGram Error]", blockId, err);
      const msg = (err && (err.description || err.message)) || "Ad not filled right now, try again.";
      showToast(msg);
      if (typeof onError === "function") onError(err);
      return false;
    }
  }

  function triggerRewardedAd(description, onReward) {
    if (state.adBusy) return;
    state.adBusy = true;

    showRewardedAd(
      () => {
        state.adBusy = false;
        dom.adModal?.classList.add('hidden');
        onReward();
      },
      () => {
        state.adBusy = false;
      }
    );
  }

  // =========================================================
  // GAME FLOW & TELEGRAM CHALLENGE
  // =========================================================
  function getStageConfig(stageNum) {
    const s = Math.max(1, stageNum);
    return {
      stage: s,
      target: 400 + (s - 1) * 280,
      timeLimit: Math.min(180, 65 + (s - 1) * 10),
      obstacles: Math.min(14, 3 + s * 2)
    };
  }

  function seedStageObstacles(count) {
    const coords = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        coords.push([r, c]);
      }
    }
    for (let i = coords.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [coords[i], coords[j]] = [coords[j], coords[i]];
    }
    const themes = DESSERT_THEMES.map((t) => t.id || t);
    for (let k = 0; k < count && k < coords.length; k++) {
      const [r, c] = coords[k];
      const theme = themes[k % themes.length];
      state.board[r][c] = { theme, bomb: false };
    }
  }

  function syncStageHud() {
    const isStages = state.mode === 'stages';
    dom.stageHudBar?.classList.toggle('hidden', !isStages);
    if (dom.startStageNum) dom.startStageNum.textContent = `STAGE ${state.stage}`;
    if (!isStages) return;

    if (dom.stageNumLabel) dom.stageNumLabel.textContent = `STAGE ${state.stage}`;
    if (dom.stageTargetLabel) dom.stageTargetLabel.textContent = `🎯 ${state.score} / ${state.stageTarget}`;
    if (dom.stageTimerLabel) {
      const sec = Math.max(0, Math.ceil(state.stageTimeLeft));
      const m = Math.floor(sec / 60);
      const rem = sec % 60;
      dom.stageTimerLabel.textContent = `⏱️ ${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
      dom.stageTimerLabel.classList.toggle('is-urgent', sec <= 10 && !state.stageCleared && !state.gameOver);
    }
  }

  function triggerStageClear() {
    if (state.stageCleared || state.mode !== 'stages') return;
    state.stageCleared = true;
    reportLiveWinner('Sweet Block Blast', `Stage ${state.stage} Clear`, `sbb_stage_${state.stage}_${state.score}`);
    state.stageTimerRunning = false;
    state.drag = null;
    const nextStage = state.stage + 1;
    saveStage(nextStage);

    window.setTimeout(() => {
      if (!state.stageCleared) return;
      sound.playWin ? sound.playWin() : sound.playClear(3, 3);
      haptic('notify', 'success');
      if (dom.stageClearTitle) dom.stageClearTitle.textContent = `STAGE ${state.stage} CLEARED!`;
      if (dom.stageClearScore) dom.stageClearScore.textContent = String(state.score);
      if (dom.stageClearTarget) dom.stageClearTarget.textContent = String(state.stageTarget);
      dom.stageClearModal?.classList.remove('hidden');
      syncStageHud();
    }, 360);
  }

  function startNewGame(mode = 'classic', stageNum = state.stage) {
    clearTimeout(state.comboTimeoutId);
    dom.comboOverlay.classList.remove('is-visible');
    dom.comboOverlay.setAttribute('aria-hidden', 'true');
    dom.smashBanner.classList.add('hidden');

    state.mode = mode;
    state.started = true;
    state.hasMadeFirstMove = false;
    state.isGamePaused = false;
    state.gameOver = false;
    dom.boardCanvas?.classList.remove('is-board-blurred');
    dom.trayCanvas?.classList.remove('is-board-blurred');
    dom.pauseModal?.classList.add('hidden');
    dom.btnPauseGame?.classList.remove('hidden');
    state.stageCleared = false;
    state.board = createEmptyBoard();
    state.score = 0;
    state.displayScore = 0;
    state.starsEarned = 0;
    state.comboStreak = 0;
    state.comboResetCounter = 0;
    state.feverTurns = 0;
    state.drag = null;
    state.particles = [];
    state.floatingScores = [];
    state.shockwaves = [];
    state.lineFlashes = [];
    state.popCells = [];

    if (mode === 'stages') {
      const cfg = getStageConfig(stageNum);
      state.stage = cfg.stage;
      state.stageTarget = cfg.target;
      state.stageTimeLimit = cfg.timeLimit;
      state.stageTimeLeft = cfg.timeLimit;
      state.stageTimerRunning = true;
      seedStageObstacles(cfg.obstacles);
    } else {
      state.stageTimerRunning = false;
    }

    dealTrayPieces();
    syncFeverUI();
    syncStageHud();
    updateMilestonesUI(false);
    updateScoreDisplays();

    dom.startModal.classList.add('hidden');
    dom.gameOverModal.classList.add('hidden');
    dom.stageClearModal?.classList.add('hidden');

    sound.unlock();
    if (!sound.muted) {
      sound.startMusic();
    }
  }

  function triggerGameOver(reason = 'moves') {
    if (state.gameOver) return;
    state.gameOver = true;
    state.stageTimerRunning = false;
    state.drag = null;
    const isNewBest = state.score > 0 && state.score >= state.bestScore;

    window.setTimeout(() => {
      if (!state.gameOver) return;
      sound.stopMusic();
      sound.playGameOver();
      haptic('notify', 'warning');

      const titleEl = document.getElementById('gameOverTitle');
      if (titleEl) {
        titleEl.textContent = reason === 'time' ? "TIME'S UP!" : 'NO MOVES LEFT';
      }
      dom.finalScore.textContent = String(state.score);
      dom.finalBestScore.textContent = String(state.bestScore);
      dom.newBestBadge.classList.toggle('hidden', !isNewBest);
      dom.gameOverModal.classList.remove('hidden');
    }, 380);
  }

  function challengeFriendsOnTelegram() {
    sound.playClick();
    haptic('impact', 'light');
    const scoreText = state.bestScore > 0
      ? `Can you beat my Best Score of ${state.bestScore} in Sweet Block Blast? 🍩🍰`
      : `Come play Sweet Block Blast! Clear rows & columns with sweet 3D dessert blocks! 🍩🍰`;

    const shareTarget = (location.protocol === 'http:' || location.protocol === 'https:')
      ? location.href
      : SHARE_FALLBACK_URL;

    const tgShareUrl =
      'https://t.me/share/url?url=' +
      encodeURIComponent(shareTarget) +
      '&text=' +
      encodeURIComponent(scoreText);

    const isInTelegram = Boolean(tg && (tg.initData || (tg.platform && tg.platform !== 'unknown')));
    try {
      if (isInTelegram && typeof tg.openTelegramLink === 'function') {
        tg.openTelegramLink(tgShareUrl);
        return;
      }
    } catch (_) {}

    if (navigator.share) {
      navigator.share({
        title: 'Sweet Block Blast',
        text: scoreText,
        url: shareTarget
      }).catch(() => {
        window.open(tgShareUrl, '_blank', 'noopener,noreferrer');
      });
      return;
    }

    const opened = window.open(tgShareUrl, '_blank', 'noopener,noreferrer');
    if (!opened && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(`${scoreText} ${shareTarget}`)
        .then(() => showToast('Challenge invite copied!'))
        .catch(() => showToast('Share ready on Telegram!'));
    }
  }

  // =========================================================
  // RENDERING: BOARD, PRE-CLEAR SHIMMER, TRAY & OVERLAY FX
  // =========================================================
  function renderBoard(now) {
    const bw = state.metrics.boardRect.width;
    const bh = state.metrics.boardRect.height;
    if (!bw || !bh) return;

    const dpr = state.metrics.dpr;
    boardCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    boardCtx.clearRect(0, 0, bw, bh);

    let sx = 0;
    let sy = 0;
    if (state.shakeTime > 0) {
      const elapsed = Math.max(0, (now - state.shakeTime) / 290);
      if (elapsed < 1) {
        const decay = 1 - elapsed;
        sx = (Math.random() - 0.5) * 2 * state.shakeMag * decay;
        sy = (Math.random() - 0.5) * 2 * state.shakeMag * decay;
      } else {
        state.shakeTime = 0;
      }
    }

    boardCtx.save();
    boardCtx.translate(sx, sy);

    const pad = state.metrics.boardPad;
    const cs = state.metrics.boardCell;
    const cellGap = Math.max(1.5, cs * 0.055);
    const boardSpan = cs * GRID_SIZE;

    let snap = null;
    let clearPreview = { rows: [], cols: [] };
    let clearRowSet = null;
    let clearColSet = null;

    if (state.drag && state.drag.snapValid) {
      snap = { row: state.drag.snapRow, col: state.drag.snapCol, piece: state.drag.piece };
      clearPreview = getPredictedClears(snap.piece, snap.row, snap.col);
      if (clearPreview.rows.length || clearPreview.cols.length) {
        clearRowSet = new Set(clearPreview.rows);
        clearColSet = new Set(clearPreview.cols);
      }
    }

    // 1. Draw 8x8 sunken midnight-navy cell wells
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cx = pad + c * cs + cellGap * 0.5;
        const cy = pad + r * cs + cellGap * 0.5;
        const cellW = cs - cellGap;
        const radius = Math.max(4, cellW * 0.2);
        const altQuad = ((Math.floor(r / 4) + Math.floor(c / 4)) % 2) === 0;

        boardCtx.fillStyle = altQuad ? '#142452' : '#111f48';
        roundRectPath(boardCtx, cx, cy, cellW, cellW, radius);
        boardCtx.fill();

        boardCtx.strokeStyle = 'rgba(5, 11, 30, 0.72)';
        boardCtx.lineWidth = 1;
        boardCtx.stroke();
      }
    }

    // 2. Real-time pulsing golden-cyan energy shimmer for predicted completed rows & columns
    if (clearRowSet || clearColSet) {
      const shimmerPulse = 0.55 + 0.45 * Math.sin(now * 0.014);
      const sweep = (now * 0.0016) % 1;

      if (clearRowSet) {
        for (const r of clearRowSet) {
          const ry = pad + r * cs + 1;
          const grad = boardCtx.createLinearGradient(pad, ry, pad + boardSpan, ry);
          grad.addColorStop(0, `rgba(34, 211, 238, ${(0.22 + 0.14 * shimmerPulse).toFixed(2)})`);
          grad.addColorStop(Math.max(0.05, Math.min(0.95, sweep)), `rgba(254, 240, 138, ${(0.48 + 0.22 * shimmerPulse).toFixed(2)})`);
          grad.addColorStop(1, `rgba(34, 211, 238, ${(0.22 + 0.14 * shimmerPulse).toFixed(2)})`);
          boardCtx.fillStyle = grad;
          roundRectPath(boardCtx, pad, ry, boardSpan, cs - 2, 8);
          boardCtx.fill();

          boardCtx.strokeStyle = `rgba(253, 224, 71, ${(0.55 + 0.35 * shimmerPulse).toFixed(2)})`;
          boardCtx.lineWidth = 2;
          boardCtx.stroke();
        }
      }

      if (clearColSet) {
        for (const c of clearColSet) {
          const cx = pad + c * cs + 1;
          const grad = boardCtx.createLinearGradient(cx, pad, cx, pad + boardSpan);
          grad.addColorStop(0, `rgba(34, 211, 238, ${(0.22 + 0.14 * shimmerPulse).toFixed(2)})`);
          grad.addColorStop(Math.max(0.05, Math.min(0.95, sweep)), `rgba(254, 240, 138, ${(0.48 + 0.22 * shimmerPulse).toFixed(2)})`);
          grad.addColorStop(1, `rgba(34, 211, 238, ${(0.22 + 0.14 * shimmerPulse).toFixed(2)})`);
          boardCtx.fillStyle = grad;
          roundRectPath(boardCtx, cx, pad, cs - 2, boardSpan, 8);
          boardCtx.fill();

          boardCtx.strokeStyle = `rgba(253, 224, 71, ${(0.55 + 0.35 * shimmerPulse).toFixed(2)})`;
          boardCtx.lineWidth = 2;
          boardCtx.stroke();
        }
      }
    }

    // Active jelly squash-and-stretch spring animations
    const activeSquash = new Map();
    if (state.popCells.length) {
      const nextPops = [];
      for (const pop of state.popCells) {
        const t = Math.max(0, (now - pop.start) / pop.duration);
        if (t < 1) {
          nextPops.push(pop);
          // Damped squash-and-stretch spring: widens & flattens on impact, rebounds tall, settles
          const amp = Math.exp(-t * 5.8) * Math.sin(t * Math.PI * 3.2) * 0.22;
          activeSquash.set(`${pop.r},${pop.c}`, {
            scaleX: 1 + amp,
            scaleY: 1 - amp * 0.85
          });
        }
      }
      state.popCells = nextPops;
    }

    // 3. Draw placed dessert blocks
    const shimmerScale = 1 + 0.035 * Math.sin(now * 0.016);
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.board[r][c];
        if (!cell) continue;
        const willClear = (clearRowSet && clearRowSet.has(r)) || (clearColSet && clearColSet.has(c));
        const squash = activeSquash.get(`${r},${c}`);
        const scaleX = squash ? squash.scaleX : (willClear ? shimmerScale : 1);
        const scaleY = squash ? squash.scaleY : (willClear ? shimmerScale : 1);

        drawDessertTile(boardCtx, pad + c * cs, pad + r * cs, cs, cellTheme(cell), {
          scaleX,
          scaleY,
          highlight: willClear,
          bomb: isCellBomb(cell),
          now
        });
      }
    }

    // 4. Draw glowing ghost snap preview on valid cells
    if (snap) {
      const pulse = 0.45 + 0.16 * Math.sin(now * 0.012);
      const glow = THEME_COLORS[snap.piece.theme]?.glow || 'rgba(255,255,255,0.45)';
      boardCtx.save();
      boardCtx.shadowColor = (clearRowSet || clearColSet) ? '#fde047' : glow;
      boardCtx.shadowBlur = (clearRowSet || clearColSet) ? 16 : 12;
      for (let idx = 0; idx < snap.piece.cells.length; idx++) {
        const [dr, dc] = snap.piece.cells[idx];
        const gx = pad + (snap.col + dc) * cs;
        const gy = pad + (snap.row + dr) * cs;
        drawDessertTile(boardCtx, gx, gy, cs, snap.piece.theme, {
          alpha: pulse,
          noShadow: true,
          highlight: true,
          bomb: idx === snap.piece.bombIndex,
          now
        });
      }
      boardCtx.restore();
    }

    // 5. Line clear beam flashes
    if (state.lineFlashes.length) {
      const nextFlashes = [];
      for (const flash of state.lineFlashes) {
        const t = Math.max(0, (now - flash.start) / flash.duration);
        if (t < 1) {
          nextFlashes.push(flash);
          const alpha = (1 - t) * 0.9;
          boardCtx.save();
          boardCtx.globalAlpha = alpha;
          const beamGrad = flash.type === 'row'
            ? boardCtx.createLinearGradient(pad, 0, pad + boardSpan, 0)
            : boardCtx.createLinearGradient(0, pad, 0, pad + boardSpan);
          beamGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
          beamGrad.addColorStop(0.5, '#fef08a');
          beamGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
          boardCtx.fillStyle = beamGrad;
          if (flash.type === 'row') {
            boardCtx.fillRect(pad, pad + flash.index * cs + cs * 0.08, boardSpan, cs * 0.84);
          } else {
            boardCtx.fillRect(pad + flash.index * cs + cs * 0.08, pad, cs * 0.84, boardSpan);
          }
          boardCtx.restore();
        }
      }
      state.lineFlashes = nextFlashes;
    }

    boardCtx.restore();
  }

  function renderTray(now) {
    const tw = state.metrics.trayRect.width;
    const th = state.metrics.trayRect.height;
    if (!tw || !th) return;

    const dpr = state.metrics.dpr;
    trayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    trayCtx.clearRect(0, 0, tw, th);

    const slotW = tw / 3;
    trayCtx.strokeStyle = 'rgba(147, 197, 253, 0.12)';
    trayCtx.lineWidth = 1;
    for (let i = 1; i <= 2; i++) {
      trayCtx.beginPath();
      trayCtx.moveTo(slotW * i, th * 0.18);
      trayCtx.lineTo(slotW * i, th * 0.82);
      trayCtx.stroke();
    }

    for (let i = 0; i < 3; i++) {
      const piece = state.tray[i];
      if (!piece) continue;
      if (state.drag && state.drag.slotIndex === i) continue;

      const fits = pieceFitsAnywhere(piece);
      const maxW = slotW * 0.78;
      const maxH = th * 0.78;
      const cellSize = Math.min(maxW / Math.max(3, piece.cols), maxH / Math.max(3, piece.rows), state.metrics.boardCell * 0.68);
      const pw = piece.cols * cellSize;
      const ph = piece.rows * cellSize;
      const ox = slotW * i + (slotW - pw) * 0.5;
      const oy = (th - ph) * 0.5;

      for (let idx = 0; idx < piece.cells.length; idx++) {
        const [dr, dc] = piece.cells[idx];
        drawDessertTile(trayCtx, ox + dc * cellSize, oy + dr * cellSize, cellSize, piece.theme, {
          alpha: fits ? 1 : 0.42,
          bomb: idx === piece.bombIndex,
          now
        });
      }
    }
  }

  function renderDragOverlay(dt, now) {
    const aw = state.metrics.appRect.width;
    const ah = state.metrics.appRect.height;
    if (!aw || !ah) return;

    const dpr = state.metrics.dpr;
    dragCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dragCtx.clearRect(0, 0, aw, ah);

    // 1. Shockwave rings on placement & bomb blasts
    if (state.shockwaves.length) {
      const nextWaves = [];
      for (const sw of state.shockwaves) {
        const t = Math.max(0, (now - sw.start) / sw.duration);
        if (t < 1) {
          nextWaves.push(sw);
          const ease = 1 - Math.pow(1 - t, 3);
          const rad = Math.max(0.5, 8 + sw.maxR * ease);
          dragCtx.save();
          dragCtx.globalAlpha = (1 - t) * 0.78;
          dragCtx.strokeStyle = sw.color || '#ffffff';
          dragCtx.lineWidth = Math.max(1.2, 5 * (1 - t));
          dragCtx.beginPath();
          dragCtx.arc(sw.x, sw.y, rad, 0, Math.PI * 2);
          dragCtx.stroke();
          dragCtx.restore();
        }
      }
      state.shockwaves = nextWaves;
    }

    // 2. Floating dragged piece
    if (state.drag) {
      const { piece, dragX, dragY } = state.drag;
      const cs = state.metrics.boardCell;
      const pw = piece.cols * cs;
      const ph = piece.rows * cs;
      const ox = dragX - pw * 0.5;
      const oy = dragY - ph * 0.5;

      dragCtx.save();
      dragCtx.shadowColor = 'rgba(4, 9, 28, 0.58)';
      dragCtx.shadowBlur = 16;
      dragCtx.shadowOffsetY = 9;
      for (let idx = 0; idx < piece.cells.length; idx++) {
        const [dr, dc] = piece.cells[idx];
        drawDessertTile(dragCtx, ox + dc * cs, oy + dr * cs, cs, piece.theme, {
          scale: 1.05,
          noShadow: true,
          bomb: idx === piece.bombIndex,
          now
        });
      }
      dragCtx.restore();
    }

    // 3. Frosting sprinkles, chocolate chunks, and star particles
    if (state.particles.length) {
      const alive = [];
      for (const p of state.particles) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        alive.push(p);
        p.vy += 440 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        const alpha = 1 - p.life / p.maxLife;
        dragCtx.save();
        dragCtx.globalAlpha = alpha;
        dragCtx.translate(p.x, p.y);
        dragCtx.rotate(p.rot);
        dragCtx.fillStyle = p.color;

        if (p.shape === 'sprinkle') {
          roundRectPath(dragCtx, -p.size * 0.75, -p.size * 0.28, p.size * 1.5, p.size * 0.56, p.size * 0.28);
          dragCtx.fill();
        } else if (p.shape === 'chunk') {
          dragCtx.beginPath();
          dragCtx.moveTo(-p.size * 0.55, -p.size * 0.35);
          dragCtx.lineTo(p.size * 0.45, -p.size * 0.5);
          dragCtx.lineTo(p.size * 0.6, p.size * 0.35);
          dragCtx.lineTo(-p.size * 0.3, p.size * 0.55);
          dragCtx.closePath();
          dragCtx.fill();
        } else {
          drawStarShape(dragCtx, 0, 0, p.size * 0.72, p.size * 0.32, 5);
          dragCtx.fill();
        }
        dragCtx.restore();
      }
      state.particles = alive;
    }

    // 4. Flying score popups curving up into the top score counter
    if (state.floatingScores.length) {
      const aliveScores = [];
      dragCtx.save();
      dragCtx.textAlign = 'center';
      dragCtx.textBaseline = 'middle';

      for (const fs of state.floatingScores) {
        fs.life += dt;
        if (fs.life >= fs.maxLife) {
          pulseScoreCounter();
          continue;
        }
        aliveScores.push(fs);

        const p = fs.life / fs.maxLife;
        let drawX = fs.startX;
        let drawY = fs.startY;
        let scale = 1;
        let alpha = 1;

        if (p < 0.3) {
          // Initial punch pop
          const popT = p / 0.3;
          scale = 0.75 + 0.45 * Math.sin(popT * Math.PI * 0.65);
          drawY = fs.startY - popT * 14;
        } else {
          // Quadratic Bezier curve up into the HUD score counter
          const flyT = (p - 0.3) / 0.7;
          const ease = flyT * flyT * (3 - 2 * flyT);
          const inv = 1 - ease;
          drawX = inv * inv * fs.startX + 2 * inv * ease * fs.ctrlX + ease * ease * fs.targetX;
          drawY = inv * inv * (fs.startY - 14) + 2 * inv * ease * fs.ctrlY + ease * ease * fs.targetY;
          scale = 1.12 - 0.45 * ease;
          alpha = flyT > 0.75 ? 1 - (flyT - 0.75) / 0.25 : 1;
        }

        dragCtx.save();
        dragCtx.globalAlpha = Math.max(0, alpha);
        dragCtx.translate(drawX, drawY);
        dragCtx.scale(scale, scale);
        dragCtx.font = '900 20px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
        dragCtx.lineWidth = 4;
        dragCtx.strokeStyle = 'rgba(15, 28, 63, 0.92)';
        dragCtx.strokeText(fs.text, 0, 0);
        dragCtx.fillStyle = fs.color;
        dragCtx.fillText(fs.text, 0, 0);
        dragCtx.restore();
      }
      dragCtx.restore();
      state.floatingScores = aliveScores;
    }
  }

  // =========================================================
  // TOUCH & MOUSE DRAG-AND-DROP POINTER HANDLERS
  // =========================================================
  function updateDragPosition(clientX, clientY, isTouch) {
    if (!state.drag) return;
    const aRect = state.metrics.appRect;
    const bRect = state.metrics.boardRect;
    const cs = state.metrics.boardCell;

    const pointerX = clientX - aRect.left;
    const pointerY = clientY - aRect.top;

    const offsetY = isTouch ? Math.max(62, cs * 1.55) : 4;
    const dragX = pointerX;
    const dragY = pointerY - offsetY;

    state.drag.dragX = dragX;
    state.drag.dragY = dragY;

    const piece = state.drag.piece;
    const pieceLeft = dragX - (piece.cols * cs) * 0.5;
    const pieceTop = dragY - (piece.rows * cs) * 0.5;
    const boardOriginX = (bRect.left - aRect.left) + state.metrics.gridOriginX;
    const boardOriginY = (bRect.top - aRect.top) + state.metrics.gridOriginY;

    const snapCol = Math.round((pieceLeft - boardOriginX) / cs);
    const snapRow = Math.round((pieceTop - boardOriginY) / cs);

    const dxPx = Math.abs(pieceLeft - (boardOriginX + snapCol * cs));
    const dyPx = Math.abs(pieceTop - (boardOriginY + snapRow * cs));

    if (dxPx <= cs * 0.72 && dyPx <= cs * 0.72 && canPlace(piece, snapRow, snapCol)) {
      state.drag.snapValid = true;
      state.drag.snapRow = snapRow;
      state.drag.snapCol = snapCol;
    } else {
      state.drag.snapValid = false;
    }
  }

  function onTrayPointerDown(e) {
    if (!state.started || state.isGamePaused || state.gameOver || state.adBusy) return;
    if (!dom.startModal.classList.contains('hidden') || !dom.gameOverModal.classList.contains('hidden')) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;

    syncCanvasSizes();
    sound.unlock();

    const tRect = state.metrics.trayRect;
    const relX = e.clientX - tRect.left;
    const slotIndex = Math.max(0, Math.min(2, Math.floor((relX / tRect.width) * 3)));
    const piece = state.tray[slotIndex];
    if (!piece) return;
    if (!state.hasMadeFirstMove) state.hasMadeFirstMove = true;

    e.preventDefault();
    const isTouch = e.pointerType !== 'mouse';

    state.drag = {
      pointerId: e.pointerId,
      isTouch,
      slotIndex,
      piece,
      dragX: 0,
      dragY: 0,
      snapValid: false,
      snapRow: 0,
      snapCol: 0
    };

    updateDragPosition(e.clientX, e.clientY, isTouch);
    sound.playPickup();
    haptic('impact', 'light');
  }

  function onWindowPointerMove(e) {
    if (!state.drag || e.pointerId !== state.drag.pointerId) return;
    e.preventDefault();
    updateDragPosition(e.clientX, e.clientY, state.drag.isTouch);
  }

  function onWindowPointerUp(e) {
    if (!state.drag || e.pointerId !== state.drag.pointerId) return;
    const drag = state.drag;
    updateDragPosition(e.clientX, e.clientY, drag.isTouch);
    state.drag = null;

    if (drag.snapValid) {
      placePieceAt(drag.slotIndex, drag.snapRow, drag.snapCol);
    } else {
      const bRect = state.metrics.boardRect;
      const inBoardX = e.clientX >= bRect.left && e.clientX <= bRect.right;
      const inBoardY = e.clientY >= bRect.top && e.clientY <= bRect.bottom + 30;
      if (inBoardX && inBoardY) {
        sound.playInvalid();
        haptic('notify', 'warning');
      }
    }
  }

  function onWindowPointerCancel(e) {
    if (state.drag && e.pointerId === state.drag.pointerId) {
      state.drag = null;
    }
  }

  // =========================================================
  // MUTE & BUTTON WIRING (ZERO DEAD CLICKS)
  // =========================================================
  function syncMuteUI() {
    dom.btnMute.setAttribute('aria-pressed', sound.muted ? 'true' : 'false');
    dom.iconSoundOn.classList.toggle('hidden', sound.muted);
    dom.iconSoundOff.classList.toggle('hidden', !sound.muted);
  }

  function bindEvents() {
    dom.btnPlay.addEventListener('click', () => {
      sound.playClick();
      haptic('impact', 'light');
      startNewGame('classic');
    });

    dom.btnPlayStages?.addEventListener('click', () => {
      sound.playClick();
      haptic('impact', 'light');
      startNewGame('stages', state.stage);
    });

    function showLevelTransitionAd(onComplete) {
      if (state.adBusy) return;
      state.stageTimerRunning = false;
      state.adBusy = true;

      let finished = false;
      let fallbackTimer = null;
      const finishOnce = () => {
        if (finished) return;
        finished = true;
        if (fallbackTimer) clearTimeout(fallbackTimer);
        state.adBusy = false;
        onComplete();
      };

      if (window.__tzAdsgram) window.__tzAdsgram.hydrateHash();
      if ((window.__tzAdsgram && !window.__tzAdsgram.isInsideTelegram()) || !window.Adsgram || typeof window.Adsgram.init !== "function") {
        finishOnce();
        return;
      }

      fallbackTimer = window.setTimeout(finishOnce, 5000);
      try {
        const adController = window.Adsgram.init({ blockId: getAdsgramBlockId() });
        if (adController && typeof adController.show === 'function') {
          adController.show()
            .then(finishOnce)
            .catch(finishOnce);
          return;
        }
      } catch (_) {}
      finishOnce();
    }

    dom.btnNextStage?.addEventListener('click', () => {
      sound.playClick();
      haptic('impact', 'light');
      showLevelTransitionAd(() => startNewGame('stages', state.stage + 1));
    });

    dom.btnStageClearHome?.addEventListener('click', () => {
      sound.playClick();
      state.stageTimerRunning = false;
      dom.stageClearModal?.classList.add('hidden');
      syncStageHud();
      dom.startModal.classList.remove('hidden');
    });

    dom.btnChallenge.addEventListener('click', challengeFriendsOnTelegram);

    function syncPauseSoundLabel() {
      if (dom.pauseSoundLabel) {
        dom.pauseSoundLabel.textContent = sound.muted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
      }
    }

    function pauseSweetGame() {
      if (!state.started || state.isGamePaused || state.gameOver || state.stageCleared || state.adBusy) return;
      if (!dom.startModal.classList.contains('hidden')) return;
      state.isGamePaused = true;
      state.drag = null;
      dom.boardCanvas?.classList.add('is-board-blurred');
      dom.trayCanvas?.classList.add('is-board-blurred');
      syncPauseSoundLabel();
      dom.pauseModal?.classList.remove('hidden');
    }

    function resumeSweetGame() {
      if (!state.isGamePaused) return;
      state.isGamePaused = false;
      dom.boardCanvas?.classList.remove('is-board-blurred');
      dom.trayCanvas?.classList.remove('is-board-blurred');
      dom.pauseModal?.classList.add('hidden');
    }

    dom.btnPauseGame?.addEventListener('click', () => {
      sound.playClick();
      pauseSweetGame();
    });

    dom.btnPauseResume?.addEventListener('click', () => {
      sound.playClick();
      resumeSweetGame();
    });

    dom.btnPauseRestart?.addEventListener('click', () => {
      sound.playClick();
      resumeSweetGame();
      startNewGame(state.mode, state.stage);
    });

    dom.btnPauseSound?.addEventListener('click', () => {
      sound.setMuted(!sound.muted);
      syncMuteUI();
      syncPauseSoundLabel();
      if (!sound.muted) sound.playClick();
    });

    dom.btnPauseLobby?.addEventListener('click', () => {
      sound.playClick();
      const lobbyUrl = 'https://tapzone-arcade-lobby.vercel.app';
      if (window.Telegram?.WebApp?.openLink) {
        try {
          window.Telegram.WebApp.openLink(lobbyUrl);
          return;
        } catch (_) {}
      }
      window.location.href = lobbyUrl;
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.started) {
        if (state.isGamePaused) resumeSweetGame();
        else pauseSweetGame();
      }
    });

    dom.btnMute.addEventListener('click', () => {
      sound.setMuted(!sound.muted);
      syncMuteUI();
      if (!sound.muted) sound.playClick();
      haptic('select');
    });

    dom.btnSmashAd.addEventListener('click', () => {
      if (!state.started || state.gameOver || state.adBusy) return;
      sound.playClick();
      haptic('impact', 'light');

      if (countFilledCells() === 0) {
        showToast('Place some dessert blocks first!');
        return;
      }

      triggerRewardedAd('Smashing the densest 3×3 cluster…', () => {
        const cleared = blastDensest3x3(false);
        if (cleared > 0) {
          showToast(`Smashed ${cleared} sweet blocks!`);
        }
      });
    });

    dom.btnCancelSmash.addEventListener('click', () => {
      dom.smashBanner.classList.add('hidden');
      dom.btnSmashAd.classList.remove('is-armed');
    });

    dom.btnReviveAd.addEventListener('click', () => {
      if (state.adBusy) return;
      sound.playClick();
      haptic('impact', 'medium');
      triggerRewardedAd('Bomb Clear 3×3 & Continue…', () => {
        blastDensest3x3(true);
      });
    });

    dom.btnPlayAgain.addEventListener('click', () => {
      sound.playClick();
      haptic('impact', 'light');
      showLevelTransitionAd(() => startNewGame(state.mode, state.stage));
    });

    dom.btnAdClaim.addEventListener('click', () => {
      if (dom.btnAdClaim.disabled) return;
      dom.adModal.classList.add('hidden');
      const cb = state.adOnReward;
      state.adOnReward = null;
      if (typeof cb === 'function') cb();
    });

    dom.trayCanvas.addEventListener('pointerdown', onTrayPointerDown, { passive: false });
    window.addEventListener('pointermove', onWindowPointerMove, { passive: false });
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);

    window.addEventListener('resize', syncCanvasSizes);
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(syncCanvasSizes);
      ro.observe(dom.app);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        state.drag = null;
        pauseSweetGame();
      }
    });
  }

  // =========================================================
  // MAIN ANIMATION LOOP
  // =========================================================
  let lastFrameTime = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    if (state.displayScore < state.score) {
      const diff = state.score - state.displayScore;
      state.displayScore = diff < 1 ? state.score : state.displayScore + Math.max(1, diff * Math.min(1, dt * 14));
      dom.currentScore.textContent = String(Math.round(state.displayScore));
      if (state.mode === 'stages') syncStageHud();
    }

    if (
      state.mode === 'stages' &&
      state.started &&
      state.hasMadeFirstMove &&
      state.stageTimerRunning &&
      !state.isGamePaused &&
      !state.gameOver &&
      !state.stageCleared &&
      !state.adBusy &&
      dom.startModal.classList.contains('hidden') &&
      dom.gameOverModal.classList.contains('hidden') &&
      (!dom.stageClearModal || dom.stageClearModal.classList.contains('hidden')) &&
      dom.adModal.classList.contains('hidden')
    ) {
      const prevSec = Math.ceil(state.stageTimeLeft);
      state.stageTimeLeft = Math.max(0, state.stageTimeLeft - dt);
      if (Math.ceil(state.stageTimeLeft) !== prevSec) {
        syncStageHud();
      }
      if (state.stageTimeLeft <= 0) {
        triggerGameOver('time');
      }
    }

    if (!dom.startModal.classList.contains('hidden')) {
      state.heroTime += dt;
      renderHeroCanvas(state.heroTime);
    }

    renderBoard(now);
    renderTray(now);
    renderDragOverlay(dt, now);

    requestAnimationFrame(tick);
  }

  // =========================================================
  // BOOTSTRAP
  // =========================================================
  function init() {
    initTelegram();
    syncCanvasSizes();
    syncMuteUI();
    dealTrayPieces();
    syncFeverUI();
    syncStageHud();
    updateMilestonesUI(false);
    updateScoreDisplays();
    bindEvents();
    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
