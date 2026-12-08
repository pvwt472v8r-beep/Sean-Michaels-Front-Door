const hero = document.querySelector(".hero");
const video = hero.querySelector(".hero-video");
const toggle = hero.querySelector(".video-toggle");
const status = hero.querySelector(".video-status");
const source = video.dataset.src.trim();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const connection = navigator.connection;

if (source && "IntersectionObserver" in window) {
  let inView = false;
  let userPaused = false;
  let userRequested = false;
  let failed = false;
  let pending = false;
  let interrupted = false;

  video.muted = true;
  video.defaultMuted = true;
  toggle.hidden = false;

  function setStatus(message) {
    status.textContent = message;
    status.classList.toggle("sr-only", !message);
  }

  function motionAllowed() {
    return userRequested || (!reducedMotion.matches && !connection?.saveData);
  }

  function shouldPlay() {
    return inView && !document.hidden && !userPaused && !failed && motionAllowed();
  }

  function showPlaybackFailure() {
    failed = true;
    video.pause();
    hero.classList.remove("has-video");
    toggle.textContent = "Retry background video";
    setStatus("The background video could not play. The still image is shown instead.");
  }

  async function syncPlayback() {
    if (!shouldPlay()) {
      if (pending) interrupted = true;
      video.pause();
      if (!motionAllowed()) {
        hero.classList.remove("has-video");
        setStatus("Background motion is off for your motion or data-saving preference. Play to load the video.");
      }
      return;
    }
    if (pending) return;
    if (!video.hasAttribute("src")) video.src = source;
    pending = true;
    interrupted = false;
    try {
      await video.play();
      if (!shouldPlay()) video.pause();
    } catch (error) {
      if (error.name !== "AbortError" || !interrupted) showPlaybackFailure();
    } finally {
      pending = false;
      if (interrupted && shouldPlay()) syncPlayback();
    }
  }

  video.addEventListener("playing", () => {
    if (!shouldPlay()) {
      video.pause();
      return;
    }
    hero.classList.add("has-video");
    toggle.textContent = "Pause background video";
    setStatus("");
  });

  video.addEventListener("pause", () => {
    if (!failed) toggle.textContent = "Play background video";
  });

  video.addEventListener("error", showPlaybackFailure);

  toggle.addEventListener("click", () => {
    if (!video.paused || pending) {
      userPaused = true;
      userRequested = false;
      syncPlayback();
      return;
    }
    userPaused = false;
    userRequested = true;
    if (failed) {
      failed = false;
      video.load();
    }
    setStatus("");
    syncPlayback();
  });

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  }, { threshold: 0.1 });
  observer.observe(hero);

  document.addEventListener("visibilitychange", syncPlayback);
  function preferenceChanged() {
    userRequested = false;
    syncPlayback();
  }
  reducedMotion.addEventListener("change", preferenceChanged);
  connection?.addEventListener("change", preferenceChanged);
  syncPlayback();
}
