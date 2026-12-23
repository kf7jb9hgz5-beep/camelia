// ==========================================================================
// HTML 배경 보관함: 만들어 둔 배경 HTML을 이름 붙여 저장해 두고 눌러서 바꿔 쓴다.
// - 저장할 때 그때의 여백 · 캔버스 비율 · 지정 너비도 같이 기억했다가, 고르면 함께 맞춘다.
// - .html 파일을 여러 개 한꺼번에 불러올 수도 있다. (여백은 처음엔 비어 있고 "지금 상태로 덮어쓰기"로 기억시킨다)
// - 브라우저(IndexedDB)에 저장하고, 전체 백업 · 불러오기에도 들어간다.
// ==========================================================================
const BG_LIBRARY_PADDINGS = ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight"];
let bgLibraryItems = []; // [{ id, name, html, layout: { ratio, width, paddingTop, ... } | null, thumb, created }]

function bgLibraryDb(mode, run) {
    return new Promise((resolve, reject) => {
        if (!window.indexedDB) return reject(new Error("IndexedDB 미지원"));
        const open = indexedDB.open("camelia-html-bg", 1);
        open.onupgradeneeded = () => open.result.createObjectStore("items", { keyPath: "id" });
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
            const db = open.result;
            const tx = db.transaction("items", mode);
            const req = run(tx.objectStore("items"));
            tx.oncomplete = () => { db.close(); resolve(req && req.result); };
            tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
        };
    });
}

const bgHtmlValue = () => (document.getElementById("bgHtml")?.value || "").trim();
const isHtmlBgOn = () => els.bgType.value === "html" && !!bgHtmlValue();
const usedBgLibraryItem = () => (isHtmlBgOn() ? bgLibraryItems.find((x) => x.html.trim() === bgHtmlValue()) : null);

// 저장하고 화면 목록에도 반영한다. 공간이 모자라면 알리고 false.
async function putBgLibraryItem(item) {
    try {
        await bgLibraryDb("readwrite", (s) => s.put(item));
    } catch (e) {
        console.warn("HTML 배경 보관 실패:", e);
        showToast("배경을 저장하지 못했어요. 저장 공간이 부족할 수 있어요.");
        return false;
    }
    const at = bgLibraryItems.findIndex((x) => x.id === item.id);
    if (at >= 0) bgLibraryItems[at] = item;
    else bgLibraryItems.push(item);
    renderBgLibrary();
    return true;
}

function currentBgLayout() {
    const layout = { ratio: els.ratioSelect.value, width: els.canvasWidth.value };
    BG_LIBRARY_PADDINGS.forEach((id) => { layout[id] = els[id].value; });
    return layout;
}

async function makeBgThumb(html, layout) {
    try {
        const w = parseFloat(layout?.width) || 520, h = Math.round(w * 1.25);
        const { url, saveable } = await buildHtmlBgDataUrl(html, w, h);
        if (!saveable) return null;
        const img = new Image();
        await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = url; });
        const c = document.createElement("canvas");
        c.width = 240; c.height = 300;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        return c.toDataURL("image/jpeg", 0.85);
    } catch (e) {
        return null; // 미리보기가 없으면 이름만 보인다
    }
}

function applyBgLibraryItem(item) {
    if (bgHtmlValue() && !bgLibraryItems.some((x) => x.html.trim() === bgHtmlValue())
        && !window.confirm("지금 넣어 둔 배경 HTML은 보관함에 저장하지 않은 거예요.\n그래도 바꿀까요?")) return;
    document.getElementById("bgHtml").value = item.html;
    els.bgType.value = "html";
    if (item.layout) {
        els.ratioSelect.value = item.layout.ratio || "free";
        els.canvasWidth.value = item.layout.width || els.canvasWidth.value;
        BG_LIBRARY_PADDINGS.forEach((id) => {
            if (item.layout[id] === undefined) return;
            els[id].value = item.layout[id];
            const slider = document.getElementById(`${id}Slider`);
            if (slider) slider.value = item.layout[id];
        });
    }
    // 고른 값에 따라 보이는 칸이 달라져서 change로 화면까지 맞춘다 (캔버스도 이때 다시 그려진다)
    els.ratioSelect.dispatchEvent(new Event("change", { bubbles: true }));
    els.bgType.dispatchEvent(new Event("change", { bubbles: true }));
    renderBgLibrary();
    bgLibraryLastId = item.id;
    syncBgLibraryActive();
}

let bgLibraryLastId = null; // 마지막으로 고른 배경 (HTML을 고친 뒤 덮어쓸 대상)
const bgOverwriteTarget = () => usedBgLibraryItem() || (isHtmlBgOn() ? bgLibraryItems.find((x) => x.id === bgLibraryLastId) : null) || null;

// 지금 쓰는 배경 표시 · 덮어쓰기 버튼 (캔버스를 다시 그릴 때마다 맞춘다)
function syncBgLibraryActive() {
    const used = usedBgLibraryItem();
    if (used) bgLibraryLastId = used.id;
    document.querySelectorAll("#bgLibraryList .bg-lib-item").forEach((el) => el.classList.toggle("active", !!used && el.dataset.id === used.id));
    const btn = document.getElementById("btnBgLibraryUpdate");
    const target = bgOverwriteTarget();
    if (!btn) return;
    btn.style.display = target ? "" : "none";
    if (target) btn.textContent = `「${target.name}」에 지금 배경 · 여백 덮어쓰기`;
}

function renderBgLibrary() {
    const box = document.getElementById("bgLibraryList");
    if (!box) return;
    box.innerHTML = "";
    if (!bgLibraryItems.length) {
        const empty = document.createElement("div");
        empty.className = "sticker-library-empty";
        empty.textContent = "아직 보관한 배경이 없어요.";
        box.appendChild(empty);
    }
    bgLibraryItems.forEach((item) => {
        const cell = document.createElement("div");
        cell.className = "bg-lib-item";
        cell.dataset.id = item.id;

        const use = document.createElement("button");
        use.type = "button";
        use.className = "bg-lib-use";
        use.title = "이 배경 쓰기";
        if (item.thumb) use.style.backgroundImage = `url(${item.thumb})`;
        use.addEventListener("click", () => applyBgLibraryItem(item));

        const name = document.createElement("button");
        name.type = "button";
        name.className = "bg-lib-name";
        name.title = "이름 바꾸기";
        name.textContent = item.name;
        name.addEventListener("click", () => {
            const next = (window.prompt("배경 이름", item.name) || "").trim();
            if (next && next !== item.name) putBgLibraryItem({ ...item, name: next });
        });

        const del = document.createElement("button");
        del.type = "button";
        del.className = "sticker-lib-del";
        del.title = "보관함에서 지우기";
        del.textContent = "✕";
        del.addEventListener("click", async () => {
            if (!window.confirm(`「${item.name}」 배경을 보관함에서 지울까요?`)) return;
            try { await bgLibraryDb("readwrite", (s) => s.delete(item.id)); } catch (e) { showToast("배경을 지우지 못했어요."); return; }
            bgLibraryItems = bgLibraryItems.filter((x) => x.id !== item.id);
            renderBgLibrary();
        });

        cell.append(use, name, del);
        box.appendChild(cell);
    });
    syncBgLibraryActive();
}

async function saveCurrentBgToLibrary() {
    const html = bgHtmlValue();
    if (!html) { showToast("먼저 배경 타입을 HTML로 바꾸고 배경 코드를 넣어 주세요"); return; }
    const nameInput = document.getElementById("bgLibraryName");
    const layout = currentBgLayout();
    const name = nameInput.value.trim() || `배경 ${bgLibraryItems.length + 1}`;
    showToast("배경을 저장하는 중이에요…");
    const item = { id: uid(), name, html, layout, thumb: await makeBgThumb(html, layout), created: Date.now() };
    if (!(await putBgLibraryItem(item))) return;
    nameInput.value = "";
    bgLibraryLastId = item.id;
    showToast(`「${name}」 배경을 보관했어요`);
}

async function overwriteBgLibraryItem() {
    const target = bgOverwriteTarget();
    if (!target) return;
    const html = bgHtmlValue(), layout = currentBgLayout();
    showToast("배경을 저장하는 중이에요…");
    const thumb = html === target.html.trim() && target.thumb ? target.thumb : await makeBgThumb(html, layout);
    if (await putBgLibraryItem({ ...target, html, layout, thumb })) showToast(`「${target.name}」에 덮어썼어요`);
}

async function importBgFiles(files) {
    let added = 0, same = 0;
    for (const file of files) {
        showToast(`배경을 불러오는 중이에요… (${added + same + 1}/${files.length})`);
        const html = (await file.text()).trim();
        if (!html) continue;
        if (bgLibraryItems.some((x) => x.html.trim() === html)) { same++; continue; }
        const item = { id: uid(), name: file.name.replace(/\.html?$/i, ""), html, layout: null, thumb: await makeBgThumb(html), created: Date.now() };
        if (!(await putBgLibraryItem(item))) return;
        added++;
    }
    if (!added) showToast(same ? "이미 보관함에 있는 배경이에요" : "파일에 넣을 HTML이 없어요");
    else showToast(`배경 ${added}개를 불러왔어요${same ? ` · 이미 있는 배경 ${same}개는 건너뛰었어요` : ""}`);
}

// 전체 불러오기(presets.js): 없는 것만 추가하고 몇 개 넣었는지 돌려준다
async function restoreBgLibrary(list) {
    let added = 0;
    for (const x of Array.isArray(list) ? list : []) {
        if (!x || typeof x.id !== "string" || typeof x.name !== "string" || typeof x.html !== "string" || bgLibraryItems.some((y) => y.id === x.id)) continue;
        const thumb = typeof x.thumb === "string" && x.thumb.startsWith("data:image/") ? x.thumb : null;
        const layout = x.layout && typeof x.layout === "object" ? x.layout : null;
        if (!(await putBgLibraryItem({ id: x.id, name: x.name, html: x.html, layout, thumb, created: x.created || Date.now() }))) break;
        added++;
    }
    return added;
}

const bgLibraryReady = bgLibraryDb("readonly", (s) => s.getAll())
    .then((list) => { bgLibraryItems = (list || []).sort((a, b) => a.created - b.created); })
    .catch((e) => console.warn("HTML 배경 보관함 읽기 실패:", e))
    .then(renderBgLibrary);

onClick("btnBgLibrarySave", saveCurrentBgToLibrary);
onClick("btnBgLibraryUpdate", overwriteBgLibraryItem);
document.getElementById("bgLibraryFiles")?.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length) importBgFiles(files);
});
