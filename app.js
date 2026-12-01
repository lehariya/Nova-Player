(() => {
  const $ = (id) => document.getElementById(id);
  const video = $("video");
  const stage = $("videoStage");
  const shell = $("playerShell");
  const filesInput = $("videoFiles");
  const playlistEl = $("playlist");
  const state = { items: [], active: -1, speedIndex: 1, speeds: [0.5, 1, 1.25, 1.5, 2],
    hideTimer: null, saveTimer: null, autoplayTimer: null, toastTimer: null, previewVideo: null,
    autoplayCancelled: false, completionThreshold: 90, lastSaved: 0 };
  const storageKey = "nova-player-progress-v1";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(storageKey) || "{}"); } catch { saved = {}; }

  const format = (seconds) => {
    if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
    const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = Math.floor(seconds % 60);
    return h ? `${h}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}` : `${m}:${String(s).padStart(2,"0")}`;
  };
  const current = () => state.items[state.active];
  const showToast = (message) => {
    $("toast").textContent = message; $("toast").classList.add("show");
    clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => $("toast").classList.remove("show"), 1800);
  };
  const feedback = (symbol) => {
    const el = $("centerFeedback"); el.textContent = symbol; el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");
  };
  const persist = () => { try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch { showToast("Browser storage is full; progress may not be saved."); } };
  const progressFor = (item) => saved[item.key] || { time: 0, completed: false };

  function renderPlaylist() {
    playlistEl.innerHTML = "";
    $("videoCount").textContent = `${state.items.length} ${state.items.length === 1 ? "video" : "videos"}`;
    if (!state.items.length) { playlistEl.innerHTML = '<div class="playlist-empty">Your playlist is empty.<br>Add one or more videos to get started.</div>'; return; }
    state.items.forEach((item, index) => {
      const p = progressFor(item), percent = item.duration ? Math.min(100, Math.round((p.time / item.duration) * 100)) : 0;
      const row = document.createElement("div"); row.className = `playlist-item ${index === state.active ? "active" : ""}`;
      row.innerHTML = `<div class="thumb">▶</div><div class="playlist-info"><strong></strong><span></span><div class="item-progress"><div style="width:${percent}%"></div></div></div>`;
      row.querySelector("strong").textContent = item.name;
      row.querySelector("span").textContent = p.completed ? "Completed" : (item.duration ? `${format(p.time)} watched · ${format(item.duration)}` : "Video");
      row.addEventListener("click", () => loadVideo(index, true)); playlistEl.appendChild(row);
    });
  }

  function updateProgressUI() {
    const item = current(); if (!item) return;
    const p = progressFor(item), duration = video.duration || item.duration || 0;
    const percent = duration ? Math.min(100, Math.round((video.currentTime / duration) * 100)) : 0;
    $("progressPercent").textContent = `${percent}%`;
    $("watchProgressBar").style.width = `${percent}%`;
    $("completionStatus").textContent = p.completed ? "Completed" : (percent ? "In progress" : "Not started");
    $("currentTime").textContent = format(video.currentTime);
    $("duration").textContent = format(duration);
    $("remaining").textContent = `−${format(Math.max(0, duration - video.currentTime))}`;
    $("seekBar").value = duration ? (video.currentTime / duration) * 1000 : 0;
    $("seekBar").style.background = `linear-gradient(to right,var(--accent) ${percent}%,#566176 ${percent}%)`;
    renderPlaylist();
  }

  function saveProgress(force = false) {
    const item = current(); if (!item || !Number.isFinite(video.currentTime)) return;
    if (!force && Math.abs(video.currentTime - state.lastSaved) < 5) return;
    const duration = video.duration || item.duration || 0;
    const percent = duration ? video.currentTime / duration * 100 : 0;
    const old = progressFor(item);
    saved[item.key] = { time: video.currentTime, completed: old.completed || percent >= state.completionThreshold };
    state.lastSaved = video.currentTime; persist(); updateProgressUI();
  }

  function loadVideo(index, autoplay = false) {
    if (index < 0 || index >= state.items.length) return;
    if (state.active >= 0) saveProgress(true);
    clearTimeout(state.autoplayTimer); $("autoplayCard").style.display = "none";
    state.active = index; state.lastSaved = 0;
    const item = current();
    video.pause(); video.src = item.url; video.load();
    $("emptyState").style.display = "none"; $("loadingOverlay").classList.add("visible");
    $("videoTitle").textContent = item.name; $("videoMeta").textContent = "Local video · HTML5 playback";
    $("quality").textContent = "—"; $("playBtn").textContent = "▶";
    renderPlaylist(); updateProgressUI();
    video.addEventListener("loadedmetadata", function onMeta() {
      video.removeEventListener("loadedmetadata", onMeta);
      item.duration = video.duration;
      const p = progressFor(item);
      if (p.time > 3 && p.time < video.duration - 2) {
        video.currentTime = p.time; showToast(`Resumed at ${format(p.time)}`);
      }
      $("duration").textContent = format(video.duration);
      $("quality").textContent = `${video.videoWidth}×${video.videoHeight}`;
      $("loadingOverlay").classList.remove("visible"); updateProgressUI(); renderPlaylist();
      if (autoplay) play();
    }, { once: true });
    video.addEventListener("error", () => { $("loadingOverlay").classList.remove("visible"); showToast("This video format could not be played by your browser."); }, { once: true });
  }

  async function play() {
    if (!current()) { showToast("Add a video to start playback."); return; }
    try { await video.play(); } catch { showToast("Playback could not start. Try pressing play again."); }
  }
  function togglePlay() { if (!current()) return; if (video.paused) play(); else video.pause(); }
  function seek(seconds) { if (!Number.isFinite(video.duration)) return; video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + seconds)); }
  function setVolume(value) { video.volume = Math.max(0, Math.min(1, value)); if (video.volume > 0) video.muted = false; $("volumeBar").value = video.volume; updateMuteButton(); }
  function updateMuteButton() { $("muteBtn").textContent = video.muted || video.volume === 0 ? "🔇" : "🔊"; }
  function toggleMute() { video.muted = !video.muted; updateMuteButton(); }
  function cycleSpeed(direction = 1) {
    state.speedIndex = (state.speedIndex + direction + state.speeds.length) % state.speeds.length;
    video.playbackRate = state.speeds[state.speedIndex]; $("speedBtn").textContent = `${video.playbackRate}×`; showToast(`Playback speed: ${video.playbackRate}×`);
  }
  function toggleTheater() { document.body.classList.toggle("theater-mode"); showToast(document.body.classList.contains("theater-mode") ? "Theater mode on" : "Theater mode off"); }
  async function toggleFullscreen() {
    try { if (!document.fullscreenElement) await shell.requestFullscreen(); else await document.exitFullscreen(); }
    catch { showToast("Fullscreen is not available in this browser."); }
  }
  async function togglePiP() {
    try {
      if (!document.pictureInPictureEnabled || !video.requestPictureInPicture) { showToast("Picture-in-Picture is not supported."); return; }
      if (document.pictureInPictureElement) await document.exitPictureInPicture(); else await video.requestPictureInPicture();
    } catch { showToast("Picture-in-Picture could not be started."); }
  }
  function toggleCaptions() {
    const tracks = video.textTracks;
    if (!tracks || !tracks.length) { showToast("No subtitle track is available for this video."); return; }
    let enabled = false;
    for (let i = 0; i < tracks.length; i++) { tracks[i].mode = tracks[i].mode === "showing" ? "disabled" : "showing"; enabled = tracks[i].mode === "showing"; }
    $("captionBtn").classList.toggle("active", enabled); showToast(enabled ? "Subtitles enabled" : "Subtitles disabled");
  }
  function nextVideo() {
    if (state.active < state.items.length - 1) loadVideo(state.active + 1, true);
    else { showToast("You have reached the end of your playlist."); $("autoplayCard").style.display = "none"; }
  }
  function scheduleAutoplay() {
    if (state.active < 0 || state.active >= state.items.length - 1) return;
    state.autoplayCancelled = false; let remaining = 8;
    $("autoplayCard").style.display = "block";
    $("autoplayMessage").textContent = `Next video starts in ${remaining} seconds.`;
    clearInterval(state.autoplayTimer);
    state.autoplayTimer = setInterval(() => {
      remaining--; $("autoplayMessage").textContent = `Next video starts in ${remaining} seconds.`;
      if (remaining <= 0) { clearInterval(state.autoplayTimer); if (!state.autoplayCancelled) nextVideo(); }
    }, 1000);
  }
  function showControls() {
    stage.classList.remove("controls-hidden"); clearTimeout(state.hideTimer);
    if (!video.paused) state.hideTimer = setTimeout(() => stage.classList.add("controls-hidden"), 2800);
  }

  filesInput.addEventListener("change", (event) => {
    const selected = Array.from(event.target.files || []);
    if (!selected.length) return;
    selected.forEach(file => {
      if (!file.type.startsWith("video/")) return;
      state.items.push({ name: file.name, url: URL.createObjectURL(file), key: `${file.name}_${file.size}_${file.lastModified}`, duration: 0 });
    });
    renderPlaylist();
    if (state.active === -1 && state.items.length) loadVideo(0, false);
    filesInput.value = "";
  });
  $("playBtn").addEventListener("click", togglePlay);
  $("backBtn").addEventListener("click", () => { seek(-10); feedback("↶ 10"); });
  $("forwardBtn").addEventListener("click", () => { seek(10); feedback("↷ 10"); });
  $("muteBtn").addEventListener("click", toggleMute);
  $("volumeBar").addEventListener("input", e => setVolume(Number(e.target.value)));
  $("seekBar").addEventListener("input", e => { if (video.duration) video.currentTime = video.duration * Number(e.target.value) / 1000; });
  $("speedBtn").addEventListener("click", () => cycleSpeed(1));
  $("theaterBtn").addEventListener("click", toggleTheater);
  $("fullscreenBtn").addEventListener("click", toggleFullscreen);
  $("pipBtn").addEventListener("click", togglePiP);
  $("captionBtn").addEventListener("click", toggleCaptions);
  $("cancelAutoplay").addEventListener("click", () => { state.autoplayCancelled = true; clearInterval(state.autoplayTimer); $("autoplayCard").style.display = "none"; showToast("Autoplay cancelled."); });
  stage.addEventListener("mousemove", showControls);
  stage.addEventListener("mouseleave", () => { if (!video.paused) stage.classList.add("controls-hidden"); });
  video.addEventListener("play", () => { $("playBtn").textContent = "Ⅱ"; showControls(); });
  video.addEventListener("pause", () => { $("playBtn").textContent = "▶"; stage.classList.remove("controls-hidden"); clearTimeout(state.hideTimer); saveProgress(true); });
  video.addEventListener("timeupdate", () => { updateProgressUI(); saveProgress(false); });
  video.addEventListener("durationchange", updateProgressUI);
  video.addEventListener("progress", () => {
    if (!video.duration || !video.buffered.length) return;
    const end = video.buffered.end(video.buffered.length - 1);
    $("bufferBar").style.width = `${Math.min(100, end / video.duration * 100)}%`;
  });
  video.addEventListener("waiting", () => $("loadingOverlay").classList.add("visible"));
  video.addEventListener("playing", () => $("loadingOverlay").classList.remove("visible"));
  video.addEventListener("ended", () => {
    saveProgress(true);
    if (current()) { saved[current().key] = { time: video.duration, completed: true }; persist(); updateProgressUI(); }
    scheduleAutoplay();
  });
  video.addEventListener("volumechange", updateMuteButton);

  // A separate muted video decodes preview frames without interrupting the main playback.
  const timeline = $("timelineWrap"), preview = $("preview"), canvas = $("previewCanvas"), ctx = canvas.getContext("2d");
  timeline.addEventListener("mousemove", (e) => {
    if (!video.duration || !current()) return;
    const rect = timeline.getBoundingClientRect(), ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const time = ratio * video.duration;
    preview.style.display = "block"; preview.style.left = `${ratio * 100}%`; $("previewTime").textContent = format(time);
    if (!state.previewVideo || state.previewVideo.dataset.key !== current().key) {
      if (state.previewVideo) state.previewVideo.remove();
      state.previewVideo = document.createElement("video"); state.previewVideo.muted = true; state.previewVideo.preload = "auto";
      state.previewVideo.src = current().url; state.previewVideo.dataset.key = current().key;
      state.previewVideo.addEventListener("loadeddata", () => drawPreview(time));
    } else drawPreview(time);
    function drawPreview(target) {
      if (!state.previewVideo || state.previewVideo.readyState < 2) return;
      try { state.previewVideo.currentTime = Math.min(target, Math.max(0, video.duration - .1)); } catch {}
      const draw = () => { try { ctx.drawImage(state.previewVideo, 0, 0, canvas.width, canvas.height); } catch {} };
      state.previewVideo.addEventListener("seeked", draw, { once: true });
    }
  });
  timeline.addEventListener("mouseleave", () => preview.style.display = "none");

  document.addEventListener("keydown", (e) => {
    const tag = e.target.tagName;
    if (["INPUT","TEXTAREA","SELECT"].includes(tag) || e.target.isContentEditable) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    if (key === " " || key === "spacebar") { e.preventDefault(); togglePlay(); }
    else if (key === "arrowleft") { e.preventDefault(); seek(e.shiftKey ? -10 : -5); }
    else if (key === "arrowright") { e.preventDefault(); seek(e.shiftKey ? 10 : 5); }
    else if (key === "arrowup") { e.preventDefault(); setVolume(video.volume + .05); }
    else if (key === "arrowdown") { e.preventDefault(); setVolume(video.volume - .05); }
    else if (key === "m") toggleMute();
    else if (key === "]" || key === "=") cycleSpeed(1);
    else if (key === "[") cycleSpeed(-1);
    else if (key === "p") togglePiP();
    else if (key === "t") toggleTheater();
    else if (key === "c") toggleCaptions();
    else if (key === "f") toggleFullscreen();
    else if (key === "n") nextVideo();
    else if (/^[0-9]$/.test(key) && video.duration) video.currentTime = video.duration * Number(key) / 10;
    showControls();
  });

  window.addEventListener("beforeunload", () => { saveProgress(true); state.items.forEach(item => { if (item.url.startsWith("blob:")) URL.revokeObjectURL(item.url); }); });
  setInterval(() => { if (!video.paused) saveProgress(true); }, 10000);
  renderPlaylist();
  $("autoplayCard").style.display = "none";
})();