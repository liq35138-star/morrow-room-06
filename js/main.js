/* ==========================================================================
   MORROW
   The page is very patient. It has done this before.
   ========================================================================== */

(() => {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (edge0, edge1, x) => {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const formatClock = (seconds) => {
    const s = Math.max(0, Math.floor(seconds));
    const h = String(Math.floor(s / 3600)).padStart(2, "0");
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    const sec = String(s % 60).padStart(2, "0");
    return `${h}:${m}:${sec}`;
  };

  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE_POINTER = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const params = new URLSearchParams(window.location.search);
  const NO_END = params.has("noend");

  const state = {
    y: window.scrollY || 0,
    p: 0,
    stage: -1,
    scene: null,
    vh: window.innerHeight,
    docH: 0,
    max: 1,
    scenes: [],
    breach: null,
    finale: null,
    method: null,
    bp: -1,
    fp: -1,
    startedAt: Date.now(),
    activeNav: "",
    chatShown: false,
    chatOpen: false,
    cookieAccepted: false,
    cookieDismissed: false,
    cookieReshown: false,
    cookieTimer: null,
    ending: false,
    endShown: false,
    autoEndTimer: null,
    autoEndArmed: false,
    soundOn: false,
    soundStage: -1,
    userHasScrolled: false,
    lastBeatOn: 0,
    lastSoundAt: 0,
  };

  /* ------------------------------------------------------------------
     DOM
  ------------------------------------------------------------------ */
  const body = document.body;
  const html = document.documentElement;
  const head = $("#head");
  const progressFill = $("#progressFill");
  const navLinks = $$(".nav a[data-nav]");
  const cueText = $("#cueText");
  const appClock = $("#appClock");
  const hud = $("#hud");
  const hudTime = $("#hudTime");
  const hudVisitor = $("#hudVisitor");
  const methodEl = $("#method");
  const methodFill = $(".method__fill");
  const breachEl = $("#room");
  const breachIntro = $(".breach__intro");
  const consoleEl = $("#console");
  const consoleLines = $$("#console .console__body p[data-bp]");
  const archiveEl = $("#archive");
  const archiveFrame = $("#archiveFrame");
  const archiveImg = archiveFrame ? $("img", archiveFrame) : null;
  const breachEnd = $(".breach__end");
  const breachFade = $("#breachFade");
  const finaleEl = $("#finale");
  const finaleSticky = $("#finaleSticky");
  const finaleFace = $("#finaleFace");
  const finaleKicker = $("#finaleKicker");
  const finaleCta = $("#finaleCta");
  const letIn = $("#letIn");
  const beats = $$(".beat");
  const finaleFade = $("#finaleFade");
  const finalRed = $("#finaleRed");
  const flashEl = $("#flash");
  const soundToggle = $("#soundToggle");
  const soundLabel = $("#soundLabel");
  const ctaButton = $("#ctaButton");
  const careEl = $("#care");
  const careToggle = $("#careToggle");
  const carePanel = $("#carePanel");
  const careClose = $("#careClose");
  const careForm = $("#careForm");
  const careInput = $("#careInput");
  const careThread = $("#careThread");
  const careBadge = $("#careBadge");
  const careName = $("#careName");
  const careStatus = $("#careStatus");
  const careToggleName = $("#careToggleName");
  const careToggleSub = $("#careToggleSub");
  const cookieEl = $("#cookie");
  const cookieText = $("#cookieText");
  const cookieEssential = $("#cookieEssential");
  const cookieAccept = $("#cookieAccept");
  const toastEl = $("#toast");
  const letterForm = $("#letterForm");
  const letterEmail = $("#letterEmail");
  const letterNote = $("#letterNote");
  const thresholdEl = $("#threshold");
  const thresholdLine = $("#thresholdLine");
  const thresholdLine2 = $("#thresholdLine2");
  const thresholdFlash = $("#thresholdFlash");
  const thresholdMeta = $("#thresholdMeta");
  const thresholdFace = $("#thresholdFace");
  const thresholdRestart = $("#thresholdRestart");
  const cursorEl = $("#cursor");
  const cursorDot = $(".cursor__dot", cursorEl);
  const cursorRing = $(".cursor__ring", cursorEl);
  const canvas = $("#veil");
  const ctx = canvas ? canvas.getContext("2d", { alpha: true }) : null;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const favicon = document.querySelector('link[rel="icon"]');

  const sceneEls = $$(".scene[data-stage]");
  const stageVariants = $$("[data-v0]");
  const lateEls = $$("[data-late-alt]");

  /* ------------------------------------------------------------------
     Audio — a room tone, generated locally
  ------------------------------------------------------------------ */
  class Soundscape {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.filter = null;
      this.droneGain = null;
      this.noiseGain = null;
      this.shimmer = null;
      this.enabled = false;
      this.stage = 0;
      this.heartTimer = 0;
      this.lastHeart = 0;
      this.failed = false;
    }

    async start() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error("No AudioContext");
      const ac = new AC();
      this.ctx = ac;
      this.master = ac.createGain();
      this.master.gain.value = 0;
      this.master.connect(ac.destination);

      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 320;
      filter.Q.value = 0.6;
      filter.connect(this.master);
      this.filter = filter;

      const droneGain = ac.createGain();
      droneGain.gain.value = 0.18;
      droneGain.connect(filter);
      this.droneGain = droneGain;

      const oscA = ac.createOscillator();
      oscA.type = "sine";
      oscA.frequency.value = 43.65;
      const oscAGain = ac.createGain();
      oscAGain.gain.value = 0.5;
      oscA.connect(oscAGain).connect(droneGain);
      oscA.start();

      const oscB = ac.createOscillator();
      oscB.type = "triangle";
      oscB.frequency.value = 87.31;
      const oscBGain = ac.createGain();
      oscBGain.gain.value = 0.15;
      oscB.connect(oscBGain).connect(droneGain);
      oscB.start();

      const lfo = ac.createOscillator();
      lfo.frequency.value = 0.055;
      const lfoGain = ac.createGain();
      lfoGain.gain.value = 0.65;
      lfo.connect(lfoGain).connect(oscB.frequency);
      lfo.start();

      const shimmer = ac.createOscillator();
      shimmer.type = "sine";
      shimmer.frequency.value = 392;
      const shimmerGain = ac.createGain();
      shimmerGain.gain.value = 0.004;
      shimmer.connect(shimmerGain).connect(this.master);
      shimmer.start();
      this.shimmer = shimmerGain;

      const seconds = 3;
      const buffer = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.015 * white) / 1.015;
        data[i] = last * 3.2;
      }
      const noise = ac.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const noiseFilter = ac.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.value = 420;
      noiseFilter.Q.value = 0.5;
      const noiseGain = ac.createGain();
      noiseGain.gain.value = 0.045;
      noise.connect(noiseFilter).connect(noiseGain).connect(this.master);
      noise.start();
      this.noiseGain = noiseGain;

      await ac.resume();
      this.enabled = true;
      this.master.gain.cancelScheduledValues(ac.currentTime);
      this.master.gain.setValueAtTime(0.0001, ac.currentTime);
      this.master.gain.exponentialRampToValueAtTime(0.15, ac.currentTime + 2.4);
    }

    async enable() {
      if (this.failed) return false;
      try {
        await this.start();
        if (this.ctx.state === "suspended") await this.ctx.resume();
        this.enabled = true;
        this.ctx.resume();
        this.master.gain.cancelScheduledValues(this.ctx.currentTime);
        this.master.gain.setTargetAtTime(0.15, this.ctx.currentTime, 0.8);
        return true;
      } catch (err) {
        this.failed = true;
        return false;
      }
    }

    disable() {
      if (!this.ctx) return;
      this.enabled = false;
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.28);
    }

    update(stage, p) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const targetFreq = 200 + stage * 105 + p * 660;
      this.filter.frequency.setTargetAtTime(Math.min(2600, targetFreq), now, 1.6);
      this.noiseGain.gain.setTargetAtTime(0.024 + stage * 0.009, now, 2);
      if (this.shimmer) this.shimmer.gain.setTargetAtTime(0.002 + stage * 0.0013, now, 2.5);
      const vol = stage >= 6 ? 0.2 : stage >= 4 ? 0.18 : 0.15;
      this.master.gain.setTargetAtTime(vol, now, 1.2);
      this.stage = stage;
    }

    thump(time, level) {
      if (!this.ctx || !this.enabled) return;
      const ac = this.ctx;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(58, time);
      osc.frequency.exponentialRampToValueAtTime(28, time + 0.17);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(level, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.36);
      osc.connect(gain).connect(this.master);
      osc.start(time);
      osc.stop(time + 0.42);
    }

    heartbeat(stage) {
      if (!this.ctx || !this.enabled) return;
      if (stage < 4) return;
      const now = this.ctx.currentTime;
      const rate = stage >= 6 ? 0.72 : stage >= 5 ? 0.88 : 1.12;
      if (now - this.lastHeart < rate) return;
      this.lastHeart = now;
      const level = stage >= 6 ? 0.26 : 0.2;
      this.thump(now, level);
      setTimeout(() => this.thump(this.ctx ? this.ctx.currentTime : now, level * 0.55), 220);
    }

    boom() {
      if (!this.ctx || !this.enabled) return;
      const ac = this.ctx;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(38, now);
      osc.frequency.exponentialRampToValueAtTime(19, now + 1.6);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.46, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
      osc.connect(gain).connect(this.master);
      osc.start(now);
      osc.stop(now + 2.3);
    }
  }
  const sound = new Soundscape();

  /* ------------------------------------------------------------------
     Geometry
  ------------------------------------------------------------------ */
  function measure() {
    state.vh = window.innerHeight;
    state.docH = document.documentElement.scrollHeight;
    state.max = Math.max(1, state.docH - state.vh);
    state.scenes = sceneEls.map((el) => ({
      el,
      top: el.offsetTop,
      height: el.offsetHeight,
      stage: Number(el.dataset.stage || 0),
    }));
    const pick = (el) => {
      if (!el) return null;
      return { top: el.offsetTop, height: el.offsetHeight };
    };
    state.breach = pick(breachEl);
    state.finale = pick(finaleEl);
    state.method = pick(methodEl);
    state.bp = -1;
    state.fp = -1;
  }

  let measureTimer = 0;
  function scheduleMeasure() {
    window.clearTimeout(measureTimer);
    measureTimer = window.setTimeout(() => {
      measure();
      tick(true);
    }, 180);
  }

  /* ------------------------------------------------------------------
     Stage variants — the quiet rewrites
  ------------------------------------------------------------------ */
  const stageTitles = [
    "Morrow — a softer way to wake up",
    "Morrow — a softer way",
    "Morrow — still awake",
    "Morrow — are you still there?",
    "Morrow — Room 06",
    "Morrow — 03:04",
    "Morrow — Item 001",
    "still here",
  ];

  const themeColors = ["#f2ede3", "#eee9de", "#e3ded1", "#d0ccbe", "#12140f", "#080807", "#020202", "#000000"];

  function applyStageVariants(stage) {
    stageVariants.forEach((el) => {
      if (el.children.length > 0) return;
      let chosen = null;
      for (let s = stage; s >= 0; s -= 1) {
        const value = el.getAttribute(`data-v${s}`);
        if (value !== null) {
          chosen = value;
          break;
        }
      }
      if (chosen === null) return;
      const clean = chosen.trim();
      if (el.textContent.trim() === clean) return;
      const rect = el.getBoundingClientRect();
      const visible = rect.bottom > 0 && rect.top < window.innerHeight;
      el.textContent = clean;
      if (visible && !REDUCED) {
        el.classList.remove("swap-flicker");
        void el.offsetWidth;
        el.classList.add("swap-flicker");
        window.setTimeout(() => el.classList.remove("swap-flicker"), 700);
      }
    });
    scheduleMeasure();
  }

  function setStage(stage) {
    if (stage <= state.stage) return;
    state.stage = stage;
    body.dataset.stage = String(stage);
    document.documentElement.style.setProperty("--stage", stage);
    body.classList.toggle("is-uneasy", stage >= 1);
    body.classList.toggle("is-wrong", stage >= 2);
    body.classList.toggle("is-breaching", stage >= 3);
    body.classList.toggle("is-dark", stage >= 4);
    body.classList.toggle("is-void", stage >= 5);
    body.classList.toggle("is-end", stage >= 6);
    body.classList.toggle("is-final", stage >= 7);

    document.title = stageTitles[Math.min(stage, stageTitles.length - 1)];
    if (metaTheme) metaTheme.setAttribute("content", themeColors[Math.min(stage, themeColors.length - 1)]);
    if (favicon) favicon.setAttribute("href", stage >= 5 ? "favicon-dark.svg" : "favicon.svg");
    if (hudVisitor) {
      hudVisitor.textContent = stage >= 7 ? "YOU" : stage >= 6 ? "VISITOR 41002" : "VISITOR 41001";
    }
    if (ctaButton) {
      ctaButton.setAttribute("href", stage >= 5 ? "#room" : "#pricing");
    }
    updateAppClock();
    applyStageVariants(stage);
    stageChat(stage);
    stageCookie(stage);
    sound.update(stage, state.p);
    preloadLate(stage);

    if (stage === 3) {
      window.setTimeout(() => {
        if (!state.chatShown) showCare();
        setCareState();
      }, 900);
    }
    if (stage >= 4) hideCare();
    if (stage >= 5) {
      hideCare();
      closeCookie();
    }
    if (stage >= 3) cookieDismissedCheck();

    body.classList.add("stage-cut");
    window.setTimeout(() => body.classList.remove("stage-cut"), 650);
  }

  function updateAppClock() {
    if (!appClock) return;
    const stage = Math.max(state.stage, 0);
    const clocks = ["23:04", "23:04", "03:04", "03:04", "03:04", "03:04", "—:—", "—:—"];
    appClock.textContent = clocks[Math.min(stage, clocks.length - 1)];
  }

  function windowResize() {
    scheduleMeasure();
    resizeCanvas();
  }

  /* ------------------------------------------------------------------
     Copy mutations that happen while you are watching
  ------------------------------------------------------------------ */
  const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/\\-+*";
  function scrambleText(el, target, duration = 760) {
    if (!el || el.children.length > 0) {
      if (el) el.textContent = target;
      return;
    }
    const start = performance.now();
    const punctuation = new Set([".", ",", "!", "?", ":", ";", "’", "‘", "“", "”", "—", "-", "(", ")"]);
    el.classList.add("is-scrambling");
    const frame = (now) => {
      const t = clamp((now - start) / duration, 0, 1);
      if (t >= 1) {
        el.textContent = target;
        el.classList.remove("is-scrambling");
        return;
      }
      let out = "";
      for (let i = 0; i < target.length; i += 1) {
        const ch = target[i];
        if (ch === " " || ch === "\n") {
          out += ch;
        } else if (punctuation.has(ch) && t > 0.55) {
          out += ch;
        } else if (Math.random() < t * 0.92) {
          out += ch;
        } else {
          out += glyphs[Math.floor(Math.random() * glyphs.length)];
        }
      }
      el.textContent = out;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  function initLateMutations() {
    if (!lateEls.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          if (el.dataset.lateDone) return;
          el.dataset.lateDone = "1";
          observer.unobserve(el);
          const delay = Number(el.dataset.lateDelay || 2200);
          window.setTimeout(() => {
            const target = el.dataset.lateAlt;
            if (!target) return;
            if (REDUCED) {
              el.textContent = target;
            } else {
              scrambleText(el, target, 920);
              if (sound.enabled) sound.thump(sound.ctx.currentTime, 0.025);
            }
            scheduleMeasure();
          }, delay);
        });
      },
      { threshold: 0.55, rootMargin: "0px 0px -4% 0px" }
    );
    lateEls.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------
     Reveals
  ------------------------------------------------------------------ */
  function initReveals() {
    const items = $$(".reveal");
    if (REDUCED) {
      items.forEach((el) => el.classList.add("in"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -7% 0px" }
    );
    // The first screen should never depend on an observer callback.
    const revealOnScreen = () => {
      items.forEach((el) => {
        if (el.classList.contains("in")) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.02 && rect.bottom > -20) el.classList.add("in");
      });
    };
    requestAnimationFrame(revealOnScreen);
    window.setTimeout(revealOnScreen, 500);
    window.setTimeout(revealOnScreen, 1600);
    items.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------
     Scroll frame
  ------------------------------------------------------------------ */
  let lastVeilDraw = 0;
  let lastHeaderState = null;
  let lastCue = "";
  let lastHudSecond = -1;
  let lastActiveScene = null;

  function currentSceneAt(y) {
    const mid = y + state.vh * 0.47;
    let current = state.scenes[0];
    for (let i = 0; i < state.scenes.length; i += 1) {
      if (mid >= state.scenes[i].top) current = state.scenes[i];
    }
    return current;
  }

  function updateActiveNav(sceneEl) {
    let id = "";
    if (sceneEl) {
      if (sceneEl.id === "product") id = "product";
      else if (sceneEl.id === "philosophy") id = "philosophy";
      else if (sceneEl.id === "stories") id = "stories";
      else if (sceneEl.id === "team") id = "team";
      else if (sceneEl.id === "pricing" || sceneEl.id === "faq") id = "pricing";
    }
    if (id === state.activeNav) return;
    state.activeNav = id;
    navLinks.forEach((a) => a.classList.toggle("is-active", a.dataset.nav === id));
  }

  function updateHeader(y, p) {
    const scrolled = y > 24;
    if (lastHeaderState !== scrolled) {
      head.classList.toggle("is-scrolled", scrolled);
      lastHeaderState = scrolled;
    }
    if (progressFill) progressFill.style.width = `${(p * 100).toFixed(3)}%`;
    updateActiveNav(state.scene);
  }

  function updateCue() {
    if (!cueText) return;
    let copy = "Scroll to exhale";
    if (state.stage >= 3) copy = "There is nothing below this";
    else if (state.stage >= 2) copy = "Don’t stop";
    else if (state.stage >= 1) copy = "It’s quieter below";
    else if (state.p > 0.02) copy = "Keep scrolling";
    if (copy !== lastCue) {
      lastCue = copy;
      cueText.textContent = copy;
    }
  }

  function updateMethod(y) {
    if (!state.method || !methodEl) return;
    const { top, height } = state.method;
    const start = top - state.vh * 0.8;
    const end = top + height * 0.82;
    const fill = clamp((y - start) / Math.max(1, end - start), 0, 1);
    methodEl.style.setProperty("--method-fill", fill.toFixed(4));
  }

  function updateBreach(y) {
    if (!state.breach || !breachEl) return;
    const { top, height } = state.breach;
    const bp = clamp((y - top) / Math.max(1, height - state.vh), 0, 1);
    if (Math.abs(bp - state.bp) < 0.0004) return;
    state.bp = bp;
    document.documentElement.style.setProperty("--bp", bp.toFixed(4));

    if (!breachIntro) return;
    const introOpacity = 1 - smoothstep(0.03, 0.16, bp);
    breachIntro.style.opacity = introOpacity.toFixed(3);
    breachIntro.style.transform = `translateY(${(-bp * 38).toFixed(1)}px)`;

    const consoleOpacity = smoothstep(0.025, 0.08, bp) * (1 - smoothstep(0.34, 0.48, bp));
    if (consoleEl) {
      consoleEl.style.opacity = consoleOpacity.toFixed(3);
      const rise = (1 - smoothstep(0.025, 0.11, bp)) * 26;
      consoleEl.style.transform = `translateY(${rise.toFixed(1)}px) scale(${(0.985 + smoothstep(0.03, 0.1, bp) * 0.015).toFixed(4)})`;
    }
    consoleLines.forEach((line) => {
      line.classList.toggle("is-on", bp >= Number(line.dataset.bp || 0));
    });

    const archiveOpacity = smoothstep(0.36, 0.49, bp) * (1 - smoothstep(0.94, 1, bp));
    if (archiveEl) {
      archiveEl.style.opacity = archiveOpacity.toFixed(3);
      archiveEl.style.transform = `translateY(${((1 - smoothstep(0.36, 0.52, bp)) * 26).toFixed(1)}px)`;
    }
    if (bp > 0.68) {
      archiveEl.classList.add("is-expanded");
    } else if (bp < 0.6) {
      archiveEl.classList.remove("is-expanded");
    }
    if (archiveImg) {
      const zoom = 1.02 + smoothstep(0.64, 0.99, bp) * 1.85;
      archiveImg.style.transform = `scale(${zoom.toFixed(4)})`;
    }
    if (breachEnd) {
      breachEnd.style.opacity = (
        smoothstep(0.78, 0.885, bp) * (1 - smoothstep(0.925, 0.985, bp))
      ).toFixed(3);
    }
    if (breachFade) breachFade.style.opacity = smoothstep(0.93, 1, bp).toFixed(3);
  }

  function setBeatState() {
    beats.forEach((el) => {
      const inT = Number(el.dataset.in || 0);
      const outT = Number(el.dataset.out || 1);
      const on = state.fp >= inT && state.fp < outT;
      const off = state.fp >= outT;
      el.classList.toggle("is-on", on);
      el.classList.toggle("is-off", off);
    });
  }

  function updateFinale(y) {
    if (!state.finale || !finaleEl) return;
    const { top, height } = state.finale;
    const fp = clamp((y - top) / Math.max(1, height - state.vh), 0, 1);
    if (Math.abs(fp - state.fp) < 0.0004) {
      maybeAutoEnd();
      return;
    }
    const previous = state.fp;
    state.fp = fp;
    document.documentElement.style.setProperty("--fp", fp.toFixed(4));

    const faceOpacity = smoothstep(0.03, 0.62, fp) * 0.98;
    const faceScale = 1 + smoothstep(0.28, 0.9, fp) * 0.07 + smoothstep(0.9, 1, fp) * 0.08;
    const faceY = -2 + smoothstep(0, 0.6, fp) * 1.2;
    const voidOpacity = smoothstep(0.7, 0.84, fp);
    const redOpacity = smoothstep(0.4, 0.88, fp) * 0.8;
    const fade = smoothstep(0.985, 1, fp) * 0.68;

    if (finaleSticky) {
      finaleSticky.style.setProperty("--face", faceOpacity.toFixed(3));
      finaleSticky.style.setProperty("--face-scale", faceScale.toFixed(4));
      finaleSticky.style.setProperty("--face-y", `${faceY.toFixed(2)}vh`);
      finaleSticky.style.setProperty("--void", voidOpacity.toFixed(3));
      finaleSticky.style.setProperty("--red-op", redOpacity.toFixed(3));
      finaleSticky.style.setProperty("--fade", fade.toFixed(3));
    }
    if (finalRed) finalRed.style.setProperty("--red-op", redOpacity.toFixed(3));
    if (finaleFade) finaleFade.style.setProperty("--fade", fade.toFixed(3));

    if (finaleKicker) {
      finaleKicker.textContent = fp >= 0.8 ? "SHE IS AWAKE" : fp >= 0.44 ? "SUBJECT 001" : "ROOM 06";
    }
    setBeatState();
    const ctaOn = fp >= 0.885;
    if (finaleCta) {
      finaleCta.classList.toggle("is-on", ctaOn);
      finaleCta.setAttribute("aria-hidden", ctaOn ? "false" : "true");
    }
    if (letIn) letIn.tabIndex = ctaOn ? 0 : -1;

    if (!REDUCED && previous >= 0) {
      if (fp >= 0.6 && previous < 0.6) {
        finaleSticky.classList.remove("is-shaking");
        void finaleSticky.offsetWidth;
        finaleSticky.classList.add("is-shaking");
        window.setTimeout(() => finaleSticky.classList.remove("is-shaking"), 500);
      }
    }
    maybeAutoEnd();
  }

  function maybeAutoEnd() {
    if (state.ending || state.endShown || NO_END) return;
    if (state.fp >= 0.985) {
      if (!state.autoEndArmed) {
        state.autoEndArmed = true;
        state.autoEndTimer = window.setTimeout(() => {
          if (!document.hidden && state.fp >= 0.985 && !state.endShown) triggerEnding();
        }, 7600);
      }
    } else if (state.autoEndArmed) {
      state.autoEndArmed = false;
      window.clearTimeout(state.autoEndTimer);
    }
  }

  function tick(force = false) {
    if (!force && document.hidden) return;
    const y = window.scrollY;
    state.y = y;
    state.p = state.max > 0 ? clamp(y / state.max, 0, 1) : 0;
    html.style.setProperty("--p", state.p.toFixed(4));
    html.style.setProperty("--scroll", `${y.toFixed(0)}px`);

    const scene = currentSceneAt(y);
    if (scene && scene.el !== lastActiveScene) {
      lastActiveScene = scene.el;
      state.scene = scene.el;
      if (scene.stage > state.stage) setStage(scene.stage);
    } else if (scene && scene.stage > state.stage) {
      setStage(scene.stage);
    }

    updateHeader(y, state.p);
    updateCue();
    updateMethod(y);
    updateBreach(y);
    updateFinale(y);
    updateCursorFrame();
    updateHud();

    const now = performance.now();
    if (now - lastVeilDraw > 32) {
      lastVeilDraw = now;
      drawVeil(now);
    }
    if (now - state.lastSoundAt > 220) {
      state.lastSoundAt = now;
      sound.update(Math.max(0, state.stage), state.p);
    }
    sound.heartbeat(Math.max(0, state.stage));
  }

  let rafId = 0;
  function loop(now) {
    tick();
    rafId = requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------------
     HUD
  ------------------------------------------------------------------ */
  function updateHud() {
    if (!hudTime) return;
    const stage = Math.max(0, state.stage);
    let text;
    if (stage >= 6) text = "—:—";
    else if (stage >= 3) text = "03:04:00";
    else text = formatClock((Date.now() - state.startedAt) / 1000);
    if (text !== hudTime.textContent) hudTime.textContent = text;
  }

  /* ------------------------------------------------------------------
     Cursor
  ------------------------------------------------------------------ */
  let pointerX = 0;
  let pointerY = 0;
  let ringX = 0;
  let ringY = 0;
  let dotX = 0;
  let dotY = 0;
  let pointerSeen = false;

  function initCursor() {
    if (!FINE_POINTER || !cursorEl) {
      if (cursorEl) cursorEl.style.display = "none";
      return;
    }
    cursorEl.classList.add("is-hidden");
    window.addEventListener(
      "pointermove",
      (e) => {
        pointerX = e.clientX;
        pointerY = e.clientY;
        if (!pointerSeen) {
          pointerSeen = true;
          dotX = pointerX;
          dotY = pointerY;
          ringX = pointerX;
          ringY = pointerY;
          cursorEl.classList.remove("is-hidden");
        }
        const hover = e.target.closest && e.target.closest("a, button, summary, input, .magnetic");
        cursorEl.classList.toggle("is-hover", Boolean(hover));
      },
      { passive: true }
    );
    document.addEventListener("pointerleave", () => cursorEl.classList.add("is-hidden"));
    document.addEventListener("pointerenter", () => {
      if (pointerSeen) cursorEl.classList.remove("is-hidden");
    });
    window.addEventListener("pointerdown", () => cursorEl.classList.add("is-down"));
    window.addEventListener("pointerup", () => cursorEl.classList.remove("is-down"));
  }

  function updateCursorFrame() {
    if (!FINE_POINTER || !cursorEl || !pointerSeen) return;
    dotX = lerp(dotX, pointerX, 0.55);
    dotY = lerp(dotY, pointerY, 0.55);
    ringX = lerp(ringX, pointerX, 0.13);
    ringY = lerp(ringY, pointerY, 0.13);
    cursorDot.style.transform = `translate(${dotX}px, ${dotY}px) translate(-50%, -50%)`;
    cursorRing.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;
    const late = state.stage >= 4;
    cursorEl.classList.toggle("is-late", late);
  }

  /* ------------------------------------------------------------------
     Canvas veil
  ------------------------------------------------------------------ */
  let canvasW = 0;
  let canvasH = 0;
  let dust = [];
  let ash = [];
  let glowSprite = null;
  let darkSprite = null;
  let redSprite = null;

  function makeSprite(color) {
    const size = 64;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, color);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    canvasW = window.innerWidth;
    canvasH = window.innerHeight;
    canvas.width = Math.floor(canvasW * dpr);
    canvas.height = Math.floor(canvasH * dpr);
    canvas.style.width = `${canvasW}px`;
    canvas.style.height = `${canvasH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dust = [];
    ash = [];
    const dustCount = REDUCED ? 0 : Math.min(70, Math.floor((canvasW * canvasH) / 26000));
    for (let i = 0; i < dustCount; i += 1) {
      dust.push({
        x: Math.random() * canvasW,
        y: Math.random() * canvasH,
        r: 0.6 + Math.random() * 2.4,
        vx: (Math.random() - 0.5) * 0.12,
        vy: -0.06 - Math.random() * 0.18,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.025 + Math.random() * 0.05,
      });
    }
    for (let i = 0; i < 34; i += 1) {
      ash.push({
        x: Math.random() * canvasW,
        y: Math.random() * canvasH,
        r: 0.5 + Math.random() * 1.6,
        vy: 0.18 + Math.random() * 0.45,
        drift: (Math.random() - 0.5) * 0.2,
        phase: Math.random() * Math.PI * 2,
      });
    }
    if (!glowSprite) {
      glowSprite = makeSprite("rgba(228, 218, 200, 1)");
      darkSprite = makeSprite("rgba(27, 21, 15, 1)");
      redSprite = makeSprite("rgba(140, 32, 24, 1)");
    }
  }

  function drawVeil(now) {
    if (!ctx || REDUCED) return;
    const w = canvasW;
    const h = canvasH;
    ctx.clearRect(0, 0, w, h);
    const p = state.p;
    const stage = Math.max(0, state.stage);
    const t = now * 0.001;
    const dark = stage >= 4;

    // creeping tendrils
    if (p > 0.24 && stage < 7) {
      ctx.save();
      ctx.globalCompositeOperation = dark ? "screen" : "multiply";
      for (let i = 0; i < 4; i += 1) {
        const fromLeft = i % 2 === 0;
        const startX = fromLeft ? -40 : w + 40;
        const startY = h * (0.15 + i * 0.22) + Math.sin(t * 0.07 + i) * 20;
        const endX = w * (0.2 + i * 0.18);
        const endY = h * (0.82 - i * 0.06) + Math.cos(t * 0.05 + i * 2) * 28;
        const cp1x = fromLeft ? w * 0.24 : w * 0.7;
        const cp1y = h * (0.08 + i * 0.21);
        const cp2x = fromLeft ? w * 0.1 : w * 0.88;
        const cp2y = h * (0.88 - i * 0.1);
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
        ctx.lineWidth = 24 + i * 18;
        ctx.lineCap = "round";
        ctx.strokeStyle = dark
          ? `rgba(112, 36, 27, ${(p - 0.24) * 0.018 + i * 0.003})`
          : `rgba(34, 25, 17, ${(p - 0.24) * 0.02 + i * 0.002})`;
        ctx.stroke();
      }
      ctx.restore();
    }

    // dust / motes
    if (dust.length) {
      ctx.save();
      ctx.globalCompositeOperation = dark ? "screen" : "source-over";
      const sprite = dark ? glowSprite : darkSprite;
      for (let i = 0; i < dust.length; i += 1) {
        const d = dust[i];
        d.x += d.vx;
        d.y += d.vy;
        if (d.y < -10) {
          d.y = h + 10;
          d.x = Math.random() * w;
        }
        if (d.x < -10) d.x = w + 10;
        if (d.x > w + 10) d.x = -10;
        const twinkle = 0.55 + 0.45 * Math.sin(t * 0.55 + d.phase);
        ctx.globalAlpha = d.alpha * twinkle * (0.6 + p * 1.6) * (stage >= 7 ? 0.3 : 1);
        const size = d.r * 8;
        ctx.drawImage(sprite, d.x - size / 2, d.y - size / 2, size, size);
      }
      ctx.restore();
    }

    // ash
    if (ash.length && p > 0.18) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < ash.length; i += 1) {
        const a = ash[i];
        a.y += a.vy * (1 + p * 1.4);
        a.x += Math.sin(t * 0.4 + a.phase) * 0.15 + a.drift;
        if (a.y > h + 10) {
          a.y = -10;
          a.x = Math.random() * w;
        }
        if (a.x < -10) a.x = w + 10;
        if (a.x > w + 10) a.x = -10;
        ctx.globalAlpha = smoothstep(0.18, 0.5, p) * (0.05 + (Math.sin(t + a.phase) + 1) * 0.025);
        const size = a.r * 7;
        ctx.drawImage(glowSprite, a.x - size / 2, a.y - size / 2, size, size);
      }
      ctx.restore();
    }

    // a low red breath, very late
    if (stage >= 4) {
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.92, 10, w * 0.5, h * 0.92, Math.max(w, h) * 0.6);
      glow.addColorStop(0, `rgba(120, 26, 20, ${0.02 + smoothstep(0.4, 0.9, p) * 0.035})`);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }
  }

  /* ------------------------------------------------------------------
     Care / Noor
  ------------------------------------------------------------------ */
  const careReplies = {
    calm: [
      "That’s okay. You don’t have to explain. I’m here for the quiet parts.",
      "Would you like me to dim the room for you? It only takes a moment.",
      "Most people feel better after the second night. You’re nearly there.",
    ],
    wrong: [
      "I can hear you. The message arrived a little before you sent it.",
      "You’re further down the page than most visitors. That’s alright.",
      "Don’t worry about the lights. They’re supposed to do that.",
    ],
    late: [
      "You don’t have to type. I can hear the room.",
      "Noor is finishing something. I can help.",
      "Keep scrolling. It’s easier than stopping.",
    ],
    end: [
      "Noor isn’t here.",
      "You are very close now.",
      "It is nice to be spoken to.",
    ],
  };
  let careReplyIndex = 0;

  function showCare() {
    if (!careEl || state.chatShown || state.stage >= 5) return;
    state.chatShown = true;
    careEl.classList.add("is-live");
    careEl.classList.remove("is-hidden");
  }

  function hideCare() {
    if (!careEl) return;
    careEl.classList.add("is-hidden");
    closeCare();
  }

  function openCare() {
    if (!careEl || !carePanel) return;
    state.chatOpen = true;
    carePanel.classList.add("is-open");
    carePanel.setAttribute("aria-hidden", "false");
    careToggle.setAttribute("aria-expanded", "true");
    careBadge?.classList.remove("is-on");
    window.setTimeout(() => careInput?.focus({ preventScroll: true }), 300);
  }

  function closeCare() {
    if (!carePanel) return;
    state.chatOpen = false;
    carePanel.classList.remove("is-open");
    carePanel.setAttribute("aria-hidden", "true");
    careToggle?.setAttribute("aria-expanded", "false");
  }

  function addCareMessage(text, kind = "in") {
    if (!careThread) return;
    const p = document.createElement("p");
    p.className = `care__msg care__msg--${kind}`;
    p.textContent = text;
    careThread.appendChild(p);
    careThread.scrollTop = careThread.scrollHeight;
  }

  function showTyping() {
    if (!careThread) return null;
    const p = document.createElement("p");
    p.className = "care__msg care__msg--in typing-wrap";
    p.innerHTML = '<span class="typing" aria-hidden="true"><i></i><i></i><i></i></span>';
    careThread.appendChild(p);
    careThread.scrollTop = careThread.scrollHeight;
    return p;
  }

  function setCareState() {
    const stage = Math.max(0, state.stage);
    if (!careName || !careStatus) return;
    if (stage >= 4) {
      careName.textContent = "—";
      careStatus.textContent = "last seen at 03:04";
      if (careToggleName) careToggleName.textContent = "—";
      if (careToggleSub) careToggleSub.textContent = "03:04";
    } else if (stage >= 3) {
      careStatus.textContent = "replied a moment ago";
    } else {
      careStatus.textContent = "Here to help · replies in seconds";
    }
  }

  function stageChat(stage) {
    if (stage >= 5) {
      hideCare();
      return;
    }
    if (stage >= 1 && !state.chatShown) {
      window.setTimeout(() => {
        if (state.stage >= 1 && !state.ending) showCare();
      }, 1600);
    }
    if (stage >= 2) {
      setCareState();
      if (stage >= 2 && !state.chatShown) showCare();
      const key = `auto-${stage}`;
      if (!careEl.dataset[key]) {
        careEl.dataset[key] = "1";
        if (stage === 2) {
          addCareMessage("Are you still there?");
          careBadge?.classList.add("is-on");
          if (careToggleSub) careToggleSub.textContent = "1 new message";
        } else if (stage === 4) {
          addCareMessage("It is quiet in here now.");
          careBadge?.classList.add("is-on");
          if (careToggleSub) careToggleSub.textContent = "1 new message";
          setCareState();
        }
      }
    }
  }

  function replyToCare() {
    const stage = Math.max(0, state.stage);
    let group = careReplies.calm;
    if (stage >= 6) group = careReplies.end;
    else if (stage >= 4) group = careReplies.late;
    else if (stage >= 2) group = careReplies.wrong;
    const reply = group[careReplyIndex % group.length];
    careReplyIndex += 1;
    const typing = showTyping();
    window.setTimeout(() => {
      if (typing) typing.remove();
      addCareMessage(reply, stage >= 4 ? "odd" : "in");
    }, 1300 + Math.random() * 900);
  }

  function initCare() {
    if (!careToggle) return;
    careToggle.addEventListener("click", () => {
      if (state.chatOpen) closeCare();
      else openCare();
    });
    careClose?.addEventListener("click", closeCare);
    careForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = (careInput?.value || "").trim();
      if (!text) return;
      addCareMessage(text, "out");
      if (careInput) careInput.value = "";
      careBadge?.classList.remove("is-on");
      replyToCare();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && state.chatOpen) closeCare();
    });
    window.setTimeout(() => {
      if (state.stage < 5 && !state.ending) showCare();
    }, 8500);
    initCare.ready = true;
  }

  /* ------------------------------------------------------------------
     Cookies
  ------------------------------------------------------------------ */
  const cookieCopy = {
    calm: "We use a few quiet cookies. Nothing loud. Nothing sold.",
    wrong: "You accepted the cookies. We remembered something else.",
    late: "There are no cookies left. You can stop reading this.",
  };

  function openCookie() {
    if (!cookieEl) return;
    cookieEl.classList.add("is-open");
    cookieEl.setAttribute("aria-hidden", "false");
  }
  function closeCookie() {
    if (!cookieEl) return;
    cookieEl.classList.remove("is-open");
    cookieEl.setAttribute("aria-hidden", "true");
  }
  function stageCookie(stage) {
    if (!cookieEl) return;
    if (stage >= 2 && !state.cookieReshown) {
      state.cookieReshown = true;
      state.cookieDismissed = false;
      state.cookieAccepted = false;
      cookieText.textContent = stage >= 4 ? cookieCopy.late : cookieCopy.wrong;
      cookieEssential.textContent = "Okay";
      cookieAccept.textContent = "Okay";
      openCookie();
    } else if (stage >= 4 && cookieEl.classList.contains("is-open")) {
      cookieText.textContent = cookieCopy.late;
      cookieEssential.textContent = "Okay";
      cookieAccept.textContent = "Okay";
    }
  }
  function cookieDismissedCheck() {
    if (!cookieEl) return;
    if (state.stage >= 4 && !state.cookieDismissed) {
      cookieText.textContent = cookieCopy.late;
      cookieEssential.textContent = "Okay";
      cookieAccept.textContent = "Okay";
    }
  }
  function dismissCookie(accepted) {
    state.cookieDismissed = true;
    if (accepted) state.cookieAccepted = true;
    closeCookie();
  }
  function initCookie() {
    if (!cookieEl) return;
    cookieEssential?.addEventListener("click", () => dismissCookie(false));
    cookieAccept?.addEventListener("click", () => dismissCookie(true));
    state.cookieTimer = window.setTimeout(() => {
      if (!state.cookieDismissed && !state.ending && state.stage < 5) openCookie();
    }, 2600);
  }

  /* ------------------------------------------------------------------
     Toast / whispers / letter
  ------------------------------------------------------------------ */
  let toastTimer = 0;
  function showToast(text, duration = 3200) {
    if (!toastEl) return;
    window.clearTimeout(toastTimer);
    toastEl.textContent = text;
    toastEl.classList.add("is-on");
    toastTimer = window.setTimeout(() => toastEl.classList.remove("is-on"), duration);
  }

  function initWhispers() {
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-whisper]");
      if (!trigger) return;
      showToast(trigger.dataset.whisper, 4300);
    });
    letterForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const stage = Math.max(0, state.stage);
      let copy = "You’re on the list. Quietly.";
      if (stage >= 6) copy = "We already know the address.";
      else if (stage >= 3) copy = "You were always on the list.";
      if (letterNote) letterNote.textContent = copy;
      if (letterEmail) letterEmail.blur();
      showToast(copy, 3200);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        state.hiddenAt = Date.now();
      } else if (state.hiddenAt && Date.now() - state.hiddenAt > 4500 && state.stage >= 3) {
        showToast("You came back.", 3000);
      }
    });
  }

  /* ------------------------------------------------------------------
     Sound toggle
  ------------------------------------------------------------------ */
  function initSound() {
    if (!soundToggle) return;
    soundToggle.addEventListener("click", async () => {
      if (state.soundOn) {
        sound.disable();
        state.soundOn = false;
        soundToggle.setAttribute("aria-pressed", "false");
        if (soundLabel) soundLabel.textContent = "Sound off";
        return;
      }
      soundToggle.disabled = true;
      const ok = await sound.enable();
      soundToggle.disabled = false;
      if (!ok) {
        if (soundLabel) soundLabel.textContent = "No audio";
        showToast("The room has no sound in this browser.");
        return;
      }
      state.soundOn = true;
      soundToggle.setAttribute("aria-pressed", "true");
      if (soundLabel) soundLabel.textContent = "Sound on";
      sound.update(Math.max(0, state.stage), state.p);
    });
  }

  /* ------------------------------------------------------------------
     Preload the things that should not arrive late
  ------------------------------------------------------------------ */
  function preloadLate(stage) {
    if (stage >= 2 && !preloadLate.archive) {
      preloadLate.archive = true;
      ["assets/archive.jpg", "assets/entity_face.jpg", "assets/entity_face_void.jpg"].forEach((src) => {
        const img = new Image();
        img.src = src;
      });
    }
    if (stage >= 5 && !preloadLate.threshold) {
      preloadLate.threshold = true;
      const img = new Image();
      img.src = "assets/entity_face.jpg";
    }
  }

  /* ------------------------------------------------------------------
     The end
  ------------------------------------------------------------------ */
  let endTimers = [];
  let typingTimer = 0;

  function queueEndTimer(fn, ms) {
    const id = window.setTimeout(fn, ms);
    endTimers.push(id);
    return id;
  }

  function clearEndTimers() {
    endTimers.forEach((id) => window.clearTimeout(id));
    endTimers = [];
    window.clearInterval(typingTimer);
    typingTimer = 0;
  }

  function typeInto(el, text, speed = 55) {
    return new Promise((resolve) => {
      if (!el) return resolve();
      el.textContent = "";
      let i = 0;
      const id = window.setInterval(() => {
        if (i >= text.length) {
          window.clearInterval(id);
          resolve();
          return;
        }
        el.textContent += text[i];
        i += 1;
      }, speed);
      typingTimer = id;
    });
  }

  function triggerEnding() {
    if (state.ending || !thresholdEl) return;
    window.clearTimeout(state.autoEndTimer);
    state.autoEndArmed = false;
    state.ending = true;
    state.endShown = true;
    state.chatOpen = false;
    clearEndTimers();
    hideCare();
    if (cookieEl) closeCookie();
    if (thresholdLine) thresholdLine.textContent = "";
    if (thresholdLine2) thresholdLine2.textContent = "";
    if (thresholdMeta) thresholdMeta.textContent = "This page remembers you.";
    if (thresholdFlash) thresholdFlash.textContent = "STILL HERE.";
    thresholdEl.classList.remove("phase-1", "phase-2", "phase-3");
    thresholdEl.classList.add("is-open", "phase-1");
    thresholdEl.setAttribute("aria-hidden", "false");
    document.title = "still here";
    if (favicon) favicon.setAttribute("href", "favicon-dark.svg");
    body.classList.add("is-ending");
    if (finaleSticky) finaleSticky.style.setProperty("--fade", "1");
    if (thresholdRestart) {
      thresholdRestart.setAttribute("tabindex", "-1");
    }
    thresholdEl.focus?.({ preventScroll: true });

    typeInto(thresholdLine, "thank you", 55);
    queueEndTimer(() => typeInto(thresholdLine2, "for leaving it open.", 42), 900);

    const flashDelay = REDUCED ? 2600 : 3000;
    queueEndTimer(() => {
      if (!state.ending) return;
      thresholdEl.classList.remove("phase-1");
      thresholdEl.classList.add("phase-2");
      sound.boom();
      if (flashEl && !REDUCED) {
        flashEl.classList.remove("is-flashing");
        void flashEl.offsetWidth;
        flashEl.classList.add("is-flashing");
      }
      if (thresholdFace) {
        const img = thresholdFace.querySelector("img");
        if (img) {
          img.src = "assets/entity_face_void.jpg";
          img.style.objectPosition = "50% 27%";
        }
        thresholdFace.classList.remove("is-lunge");
        void thresholdFace.offsetWidth;
        thresholdFace.classList.add("is-lunge");
      }
      if (document.body) {
        document.body.classList.remove("ending-shake");
        void document.body.offsetWidth;
        document.body.classList.add("ending-shake");
      }
    }, flashDelay);

    queueEndTimer(() => {
      if (!state.ending) return;
      thresholdEl.classList.remove("phase-2");
      thresholdEl.classList.add("phase-3");
      if (thresholdLine) thresholdLine.textContent = "";
      if (thresholdLine2) thresholdLine2.textContent = "";
      if (thresholdMeta) thresholdMeta.textContent = "You can close the tab now.";
      if (thresholdRestart) {
        thresholdRestart.setAttribute("tabindex", "0");
        thresholdRestart.focus({ preventScroll: true });
      }
      if (finaleSticky) finaleSticky.style.setProperty("--fade", "1");
    }, flashDelay + (REDUCED ? 800 : 2100));

    state.endTimers = endTimers;
  }

  function closeThreshold() {
    if (!state.ending || !thresholdEl) return;
    clearEndTimers();
    state.ending = false;
    thresholdEl.classList.remove("is-open", "phase-1", "phase-2", "phase-3");
    thresholdEl.setAttribute("aria-hidden", "true");
    body.classList.remove("is-ending");
    state.autoEndArmed = false;
    window.clearTimeout(state.autoEndTimer);
    state.fp = -1;
    tick(true);
    showToast("The room will wait.", 2600);
  }

  function initEnding() {
    letIn?.addEventListener("click", () => {
      // The click is the permission the browser needs. If sound is available,
      // let the room speak for the last thirty seconds.
      if (!state.soundOn && !sound.failed) {
        sound.enable().then((ok) => {
          if (!ok) return;
          state.soundOn = true;
          soundToggle?.setAttribute("aria-pressed", "true");
          if (soundLabel) soundLabel.textContent = "Sound on";
          sound.update(Math.max(0, state.stage), state.p);
        }).catch(() => {});
      }
      triggerEnding();
    });
    thresholdRestart?.addEventListener("click", () => window.location.reload());
    thresholdEl?.addEventListener("click", (e) => {
      if (e.target === thresholdEl) {
        /* clicking the void does nothing; it is a void. */
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && state.ending) closeThreshold();
    });
  }

  /* ------------------------------------------------------------------
     Debug / performance hooks
  ------------------------------------------------------------------ */
  function applyQuery() {
    if (params.has("reveal")) $$(".reveal").forEach((el) => el.classList.add("in"));
    if (params.has("scroll")) {
      const frac = clamp(Number(params.get("scroll")) || 0, 0, 1);
      window.setTimeout(() => {
        measure();
        window.scrollTo({ top: state.max * frac, behavior: "instant" });
        tick(true);
      }, 420);
    }
    if (params.has("stage")) {
      const stage = clamp(Number(params.get("stage")) || 0, 0, 7);
      window.setTimeout(() => {
        for (let s = 0; s <= stage; s += 1) setStage(s);
      }, 200);
    }
    if (params.has("end")) {
      window.setTimeout(() => triggerEnding(), 1200);
    }
    if (params.has("debug")) body.classList.add("is-debug");
  }

  /* ------------------------------------------------------------------
     Init
  ------------------------------------------------------------------ */
  function init() {
    body.dataset.stage = "0";
    measure();
    resizeCanvas();
    initReveals();
    initLateMutations();
    initCursor();
    initSound();
    initCare();
    initCookie();
    initWhispers();
    initEnding();
    applyQuery();

    window.addEventListener("resize", windowResize, { passive: true });
    window.addEventListener("load", scheduleMeasure, { once: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure).catch(() => {});
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(() => scheduleMeasure());
      ro.observe(document.body);
    }
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) tick(true);
    });

    // First frame, title, and initial scene.
    tick(true);
    rafId = requestAnimationFrame(loop);

    // A little normal-site business: show the cookie and the care widget.
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
