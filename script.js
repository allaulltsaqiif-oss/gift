/**
 * Controller ASCII Flower Gift — 2 Buket (Tulip & Lily of the Valley)
 * Mendukung: nama kustom ("Dara Asri Saimona Palach"), URL ?to=Nama,
 * slider kembang/cahaya, tombol Redeploy, panah kiri/kanan ganti bunga,
 * drag untuk goyang/putar, dan mode sembunyi UI.
 */
(function () {
  "use strict";

  const CFG = window.GIFT_CONFIG;
  const tulipCanvas = document.getElementById("tulipCanvas");
  const lilyCanvas = document.getElementById("lilyCanvas");
  const dedicationLabel = document.getElementById("dedicationLabel");
  const dedicationName = document.getElementById("dedicationName");
  const dedicationSub = document.getElementById("dedicationSub");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const dragHint = document.getElementById("dragHint");
  const controls = document.getElementById("controls");
  const nameInput = document.getElementById("nameInput");
  const sliderLabel = document.getElementById("sliderLabel");
  const bloomSlider = document.getElementById("bloomSlider");
  const bloomVal = document.getElementById("bloomVal");
  const autoBloomBtn = document.getElementById("autoBloomBtn");
  const redeployBtn = document.getElementById("redeployBtn");
  const copyLinkBtn = document.getElementById("copyLinkBtn");
  const copyLabel = document.getElementById("copyLabel");
  const toggleUiBtn = document.getElementById("toggleUiBtn");
  const restoreUiBtn = document.getElementById("restoreUiBtn");

  // Baca nama & pilihan bunga dari URL (?to=...&flower=lily|tulip)
  const params = new URLSearchParams(window.location.search);
  const rawDefault = CFG.defaultName;
  const defaultName =
    typeof rawDefault === "string" && rawDefault.trim() && rawDefault.trim() !== "undefined"
      ? rawDefault.trim()
      : "Dara Asri Palach Saimona ";
  const rawUrlName = (params.get("to") || "").trim();
  const urlName = rawUrlName === "undefined" || rawUrlName === "null" ? "" : rawUrlName;
  const initialName = urlName || defaultName;

  dedicationLabel.textContent = CFG.dedicationLabel || "for";
  dedicationName.textContent = initialName;
  nameInput.value = initialName;
  if (rawUrlName === "undefined" || rawUrlName === "null") {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("to");
    window.history.replaceState({}, "", cleanUrl.toString());
  }

  // Buat kedua renderer bunga ASCII
  const tulipRenderer = window.TulipEngine.createBouquetRenderer(tulipCanvas, {
    signature: initialName,
    mode: "ascii",
    introDuration: CFG.bouquets[0].introDuration,
  });

  const lilyRenderer = window.LilyEngine.createLilyRenderer(lilyCanvas, {
    signature: initialName,
    introDuration: CFG.bouquets[1].introDuration,
  });

  const items = [
    { ...CFG.bouquets[0], canvas: tulipCanvas, renderer: tulipRenderer },
    { ...CFG.bouquets[1], canvas: lilyCanvas, renderer: lilyRenderer },
  ];

  let activeIdx = params.get("flower") === "lily" ? 1 : 0;

  function syncUrl() {
    const url = new URL(window.location.href);
    const trimmed = nameInput.value.trim();
    if (trimmed && trimmed !== defaultName) url.searchParams.set("to", trimmed);
    else url.searchParams.delete("to");
    if (activeIdx === 1) url.searchParams.set("flower", "lily");
    else url.searchParams.delete("flower");
    window.history.replaceState({}, "", url.toString());
  }

  function applyName(raw) {
    const name = raw.trim() || defaultName;
    dedicationName.textContent = name;
    document.title = `${name} · ${items[activeIdx].title}`;
    tulipRenderer.setSignature(name);
    lilyRenderer.setSignature(name);
    syncUrl();
  }

  function updateHeaderSub() {
    const item = items[activeIdx];
    dedicationSub.textContent = `${item.title} · ${activeIdx + 1} / ${items.length}`;
    sliderLabel.textContent = item.sliderLabel;
    document.title = `${dedicationName.textContent} · ${item.title}`;
  }

  function switchTo(nextIdx, shouldReplay = true) {
    const total = items.length;
    activeIdx = ((nextIdx % total) + total) % total;

    items.forEach((item, i) => {
      const isAct = i === activeIdx;
      item.canvas.classList.toggle("is-active", isAct);
      item.renderer.setVisible(isAct);
      if (isAct) {
        item.renderer.start();
        item.renderer.resize();
        if (shouldReplay) {
          item.renderer.resetYaw();
          item.renderer.replay();
        }
      }
    });

    updateHeaderSub();
    syncUrl();
  }

  // Mulai bunga aktif pertama
  items[activeIdx].renderer.start();
  items.forEach((item, i) => item.renderer.setVisible(i === activeIdx));
  items.forEach((item, i) => item.canvas.classList.toggle("is-active", i === activeIdx));
  updateHeaderSub();

  // Input nama live
  nameInput.addEventListener("input", () => applyName(nameInput.value));

  // Tombol panah kiri / kanan ganti bunga
  prevBtn.addEventListener("click", () => switchTo(activeIdx - 1, true));
  nextBtn.addEventListener("click", () => switchTo(activeIdx + 1, true));

  // Pengaturan Kembang / Cahaya (slider 0-100% + Auto)
  bloomSlider.addEventListener("input", () => {
    const v = Number(bloomSlider.value);
    bloomVal.textContent = `${v}%`;
    tulipRenderer.setBloom(v / 100);
    lilyRenderer.setBloom(v / 100);
  });

  autoBloomBtn.addEventListener("click", () => {
    bloomVal.textContent = "Auto";
    tulipRenderer.setBloom(null);
    lilyRenderer.setBloom(null);
  });

  // Tombol Redeploy (ulangi animasi tumbuh dari awal)
  function redeployActive() {
    const current = items[activeIdx].renderer;
    current.resetYaw();
    current.replay();
  }
  redeployBtn.addEventListener("click", redeployActive);

  // Salin tautan berbagi
  let copyTimer = null;
  copyLinkBtn.addEventListener("click", async () => {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      copyLabel.textContent = "Copied!";
    } catch {
      window.prompt("Salin tautan ini:", shareUrl);
      return;
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copyLabel.textContent = "Link"; }, 1800);
  });

  // Sembunyikan / tampilkan kontrol UI
  let uiHidden = false;
  function setUiHidden(hide) {
    uiHidden = hide;
    controls.classList.toggle("is-hidden", hide);
    prevBtn.classList.toggle("is-hidden", hide);
    nextBtn.classList.toggle("is-hidden", hide);
    restoreUiBtn.hidden = !hide;
    if (hide) dragHint.classList.add("is-hidden");
  }

  toggleUiBtn.addEventListener("click", () => setUiHidden(true));
  restoreUiBtn.addEventListener("click", () => setUiHidden(false));

  // Keyboard shortcuts: ← → ganti bunga, R redeploy, H sembunyi UI
  document.addEventListener("keydown", (e) => {
    if (document.activeElement === nameInput) return;
    if (e.key === "ArrowLeft") switchTo(activeIdx - 1, true);
    else if (e.key === "ArrowRight") switchTo(activeIdx + 1, true);
    else if (e.key === "r" || e.key === "R") redeployActive();
    else if (e.key === "h" || e.key === "H") setUiHidden(!uiHidden);
  });

  // Drag untuk memutar / menggoyangkan buket aktif
  let dragging = false;
  let lastX = 0;

  function bindCanvasInteraction(canvas) {
    canvas.addEventListener("dblclick", () => setUiHidden(!uiHidden));
    canvas.addEventListener("pointerdown", (e) => {
      dragging = true;
      lastX = e.clientX;
      dragHint.classList.add("is-hidden");
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      items[activeIdx].renderer.addYaw(dx * 0.34);
    });
    const endDrag = () => { dragging = false; };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
  }
  bindCanvasInteraction(tulipCanvas);
  bindCanvasInteraction(lilyCanvas);

  // Resize responsif
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      items[activeIdx].renderer.resize();
    }, 160);
  });
})();
