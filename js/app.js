(() => {
  "use strict";

  const STORAGE_KEY = "hsr-cw-protagonist-auras-v1";
  const TOTAL_FALLBACK = 82;

  const els = {
    grid: document.getElementById("grid"),
    empty: document.getElementById("empty"),
    search: document.getElementById("search"),
    doneCount: document.getElementById("done-count"),
    totalCount: document.getElementById("total-count"),
    bar: document.getElementById("progress-bar"),
    fill: document.getElementById("progress-fill"),
    caption: document.getElementById("progress-caption"),
    exportBtn: document.getElementById("btn-export"),
    importBtn: document.getElementById("btn-import"),
    importFile: document.getElementById("import-file"),
    resetBtn: document.getElementById("btn-reset"),
    showEffects: document.getElementById("show-effects"),
    toast: document.getElementById("toast"),
  };

  let auras = [];
  let done = new Set();
  let filter = "all";
  let query = "";
  let toastTimer = 0;

  function showToast(msg) {
    els.toast.hidden = false;
    els.toast.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { els.toast.hidden = true; }, 2400);
  }

  function loadProgress() {
    done = new Set();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      const list = data.completed || data.done || data.names || [];
      if (Array.isArray(list)) list.forEach((n) => { if (n) done.add(String(n)); });
    } catch (err) {
      console.warn("进度读取失败", err);
    }
  }

  function saveProgress() {
    const payload = {
      version: 1,
      game: "崩坏：星穹铁道",
      collection: "货币战争-主角光环",
      completed: auras.map((a) => a.name).filter((n) => done.has(n)),
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      showToast("无法保存到本地存储");
      console.warn(err);
    }
  }

  function updateProgress() {
    const total = auras.length || TOTAL_FALLBACK;
    const n = auras.filter((a) => done.has(a.name)).length;
    els.doneCount.textContent = String(n);
    els.totalCount.textContent = String(total);
    const pct = total ? (n / total) * 100 : 0;
    els.fill.style.width = pct + "%";
    els.bar.setAttribute("aria-valuenow", String(n));
    els.bar.setAttribute("aria-valuemax", String(total));
    if (n === 0) els.caption.textContent = "尚未点亮";
    else if (n === total) els.caption.textContent = "图鉴已全部点亮";
    else els.caption.textContent = `还差 ${total - n} 个`;
  }

  function matches(aura) {
    if (filter === "done" && !done.has(aura.name)) return false;
    if (filter === "todo" && done.has(aura.name)) return false;
    if (query) {
      const q = query.toLowerCase();
      if (!aura.name.toLowerCase().includes(q)) return false;
    }
    return true;
  }

  // 「全部」：已完成在前、未完成在后；组内保持 auras.json 图鉴顺序。
  // 「已完成 / 未完成」不过这一层，直接沿用数组顺序。
  function visibleAuras() {
    const matched = auras.filter(matches);
    if (filter !== "all") return matched;
    const lit = [];
    const unlit = [];
    for (const a of matched) {
      if (done.has(a.name)) lit.push(a);
      else unlit.push(a);
    }
    return lit.concat(unlit);
  }

  const iconUris = Object.create(null);
  const ICON_PLACEHOLDER = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

  function iconSrc(path) {
    return iconUris[path] || ICON_PLACEHOLDER;
  }

  function applyLoadedIcons() {
    els.grid.querySelectorAll("img.icon[data-icon]").forEach((img) => {
      const uri = iconUris[img.dataset.icon];
      if (uri && img.getAttribute("src") !== uri) img.src = uri;
    });
  }

  async function loadIconPacks(packs) {
    if (!Array.isArray(packs) || !packs.length) return;
    await Promise.all(packs.map(async (url) => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(res.statusText);
        const map = await res.json();
        Object.assign(iconUris, map);
        applyLoadedIcons();
      } catch (err) {
        console.error("图标包加载失败", url, err);
      }
    }));
  }

  function render() {
    const visible = visibleAuras();
    els.empty.textContent = "没有符合条件的光环。";
    els.empty.hidden = visible.length !== 0;
    const html = visible.map((a) => {
      const lit = done.has(a.name);
      const badge = "";
      const effect = a.effect
        ? `<p class="effect">${escapeHtml(a.effect)}</p>`
        : "";
      return `<button type="button" class="card${lit ? " lit" : ""}" data-name="${escapeAttr(a.name)}" aria-pressed="${lit}" aria-label="${escapeAttr(a.name)}，${lit ? "已点亮，点击取消" : "未点亮，点击点亮"}">
        <span class="icon-wrap"><img class="icon" src="${escapeAttr(iconSrc(a.icon))}" data-icon="${escapeAttr(a.icon)}" alt="" width="192" height="192" loading="lazy"></span>
        <p class="name">${escapeHtml(a.name)}${badge}</p>
        ${effect}
      </button>`;
    }).join("");
    els.grid.innerHTML = html;
    updateProgress();
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function escapeAttr(s) { return escapeHtml(s); }

  function toggle(name) {
    if (done.has(name)) done.delete(name);
    else done.add(name);
    saveProgress();
    // 「全部」里点亮/取消后必须立刻重新分组，不能只改样式留在原位。
    if (filter === "all") {
      render();
      return;
    }
    const card = els.grid.querySelector(`[data-name="${cssAttr(name)}"]`);
    if (card) {
      const lit = done.has(name);
      card.classList.toggle("lit", lit);
      card.setAttribute("aria-pressed", String(lit));
      card.setAttribute("aria-label", `${name}，${lit ? "已点亮，点击取消" : "未点亮，点击点亮"}`);
      if ((filter === "done" && !lit) || (filter === "todo" && lit)) card.remove();
      if (!els.grid.children.length) els.empty.hidden = false;
    }
    updateProgress();
  }

  function cssAttr(name) {
    return name.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  }

  function exportProgress() {
    const payload = {
      version: 1,
      game: "崩坏：星穹铁道",
      collection: "货币战争-主角光环",
      completed: auras.map((a) => a.name).filter((n) => done.has(n)),
      updatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hsr-currency-war-auras-progress.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("已导出进度文件");
  }

  function importFromObject(data) {
    let list = [];
    if (Array.isArray(data)) list = data;
    else if (data && typeof data === "object") {
      list = data.completed || data.done || data.names || [];
    }
    if (!Array.isArray(list)) throw new Error("格式无法识别");
    const known = new Set(auras.map((a) => a.name));
    const next = new Set();
    let unknown = 0;
    list.forEach((n) => {
      const name = String(n);
      if (known.has(name)) next.add(name);
      else unknown += 1;
    });
    done = next;
    saveProgress();
    render();
    const msg = unknown
      ? `已导入 ${next.size} 个，忽略无法识别的 ${unknown} 条`
      : `已导入 ${next.size} 个已点亮光环`;
    showToast(msg);
  }

  function onImportFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importFromObject(JSON.parse(String(reader.result)));
      } catch (err) {
        showToast("导入失败：文件不是有效的进度 JSON");
        console.warn(err);
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function resetProgress() {
    if (!done.size) {
      showToast("当前没有可清除的进度");
      return;
    }
    if (!confirm("确定要清除本机保存的全部点亮进度吗？此操作不会影响已导出的备份文件。")) return;
    done = new Set();
    saveProgress();
    render();
    showToast("进度已清除");
  }

  async function init() {
    loadProgress();
    els.grid.innerHTML = "";
    els.empty.hidden = false;
    els.empty.textContent = "正在加载图鉴…";
    let data;
    try {
      const res = await fetch("data/auras.json");
      if (!res.ok) throw new Error(res.statusText);
      data = await res.json();
    } catch (err) {
      els.grid.innerHTML = "";
      els.empty.hidden = false;
      els.empty.textContent = "图鉴数据加载失败，请稍后刷新页面再试。";
      console.error(err);
      return;
    }
    auras = Array.isArray(data.auras) ? data.auras : [];
    if (new Set(auras.map((a) => a.name)).size !== auras.length) {
      console.warn("名单中存在重名");
    }
    render();
    loadIconPacks(data.iconPacks);

    els.grid.addEventListener("click", (ev) => {
      const card = ev.target.closest(".card");
      if (card && card.dataset.name) toggle(card.dataset.name);
    });
    els.search.addEventListener("input", () => {
      query = els.search.value.trim();
      render();
    });
    document.querySelectorAll(".filter").forEach((btn) => {
      btn.addEventListener("click", () => {
        filter = btn.dataset.filter;
        document.querySelectorAll(".filter").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        render();
      });
    });
    els.showEffects.addEventListener("change", () => {
      document.body.classList.toggle("show-effects", els.showEffects.checked);
    });
    els.exportBtn.addEventListener("click", exportProgress);
    els.importBtn.addEventListener("click", () => els.importFile.click());
    els.importFile.addEventListener("change", () => {
      const file = els.importFile.files && els.importFile.files[0];
      if (file) onImportFile(file);
      els.importFile.value = "";
    });
    els.resetBtn.addEventListener("click", resetProgress);
  }

  init();
})();
