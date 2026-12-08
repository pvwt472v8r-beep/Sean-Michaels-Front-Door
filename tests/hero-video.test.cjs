const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const { runInNewContext } = require("node:vm");

const script = readFileSync(join(__dirname, "../hero-video.js"), "utf8");
const settle = () => new Promise((resolve) => setImmediate(resolve));

class Element {
  constructor() {
    this.listeners = new Map();
    const classes = new Set();
    this.classList = {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
      toggle(name, force) { if (force) classes.add(name); else classes.delete(name); },
    };
  }
  addEventListener(name, callback) {
    const callbacks = this.listeners.get(name) || [];
    callbacks.push(callback);
    this.listeners.set(name, callbacks);
  }
  emit(name) { for (const callback of this.listeners.get(name) || []) callback(); }
}

function setup({ reduced = false, saveData = false, observerAvailable = true } = {}) {
  const video = new Element();
  video.dataset = { src: "video/Home1-web.mp4" };
  video.paused = true;
  video.hasAttribute = (name) => name === "src" && Boolean(video.src);
  video.play = () => {
    if (video.playError) return Promise.reject(video.playError);
    video.paused = false;
    video.emit("playing");
    return Promise.resolve();
  };
  video.pause = () => {
    if (!video.paused) { video.paused = true; video.emit("pause"); }
  };
  video.load = () => {};
  const toggle = new Element();
  toggle.hidden = true;
  const status = new Element();
  const hero = new Element();
  hero.querySelector = (selector) => ({
    ".hero-video": video, ".video-toggle": toggle, ".video-status": status,
  })[selector];
  const document = new Element();
  document.hidden = false;
  document.querySelector = () => hero;
  const preference = new Element();
  preference.matches = reduced;
  const connection = new Element();
  connection.saveData = saveData;
  let intersection;
  class Observer {
    constructor(callback) { intersection = callback; }
    observe() {}
  }
  runInNewContext(script, {
    document, navigator: { connection }, IntersectionObserver: Observer,
    window: { matchMedia: () => preference, ...(observerAvailable ? { IntersectionObserver: Observer } : {}) },
  });
  return { video, toggle, status, hero, document, preference, connection,
    intersect: (visible) => intersection([{ isIntersecting: visible }]) };
}

test("homepage retains a still fallback and references the bundled optimized video", () => {
  const html = readFileSync(join(__dirname, "../index.html"), "utf8");
  assert.match(html, /<img class="hero-image"[^>]+alt=""/);
  assert.match(html, /<video class="hero-video" data-src="video\/Home1-web\.mp4" muted loop playsinline/);
  assert.equal(existsSync(join(__dirname, "../video/Home1-web.mp4")), true);
});

test("video starts in view and manual pause survives scrolling", async () => {
  const state = setup();
  assert.equal(state.video.src, undefined);
  state.intersect(true);
  await settle();
  assert.equal(state.video.src, "video/Home1-web.mp4");
  assert.equal(state.video.muted, true);
  assert.equal(state.hero.classList.contains("has-video"), true);
  state.toggle.emit("click");
  state.intersect(false);
  state.intersect(true);
  await settle();
  assert.equal(state.video.paused, true);
  state.toggle.emit("click");
  await settle();
  assert.equal(state.video.paused, false);
  state.document.hidden = true;
  state.document.emit("visibilitychange");
  assert.equal(state.video.paused, true);
});

for (const preference of ["reduced", "saveData"]) {
  test(`${preference} delays loading until the visitor chooses play`, async () => {
    const state = setup({ [preference]: true });
    state.intersect(true);
    await settle();
    assert.equal(state.video.src, undefined);
    state.toggle.emit("click");
    await settle();
    assert.equal(state.video.paused, false);
    state.preference.emit("change");
    assert.equal(state.video.paused, true);
    assert.equal(state.hero.classList.contains("has-video"), false);
  });
}

test("playback failure restores the photo and exposes a retry", async () => {
  const state = setup();
  state.video.playError = Object.assign(new Error("Blocked"), { name: "NotAllowedError" });
  state.intersect(true);
  await settle();
  assert.equal(state.hero.classList.contains("has-video"), false);
  assert.match(state.status.textContent, /still image/);
  assert.equal(state.toggle.textContent, "Retry background video");
  state.video.playError = null;
  state.toggle.emit("click");
  await settle();
  assert.equal(state.hero.classList.contains("has-video"), true);
});

test("without IntersectionObserver the photo remains and no control is shown", () => {
  const state = setup({ observerAvailable: false });
  assert.equal(state.video.src, undefined);
  assert.equal(state.toggle.hidden, true);
});
