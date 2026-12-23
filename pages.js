// ==========================================================================
// 긴 글을 여러 장으로 나눠 저장
// - 캔버스 비율이 "자동 조절"일 때, 정한 높이에 맞춰 문단 단위로 나눠 한 장씩 그린다.
// - 문단은 중간에서 자르지 않는다. 한 장보다 긴 문단만 줄과 줄 사이에서 나눈다.
// - 배경 · 여백 · 테두리 장식은 장마다 새로 그리고, 제목은 첫 장 · 제작자 표시는 마지막 장에 넣는다.
// - 다 만들면 미리보기 창을 띄운다. 사파리는 파일 여러 개를 저절로 내려받는 것을 막기 때문에,
//   사용자가 버튼을 직접 눌러 저장(공유 창)하게 한다.
// ==========================================================================
const PAGE_SPLIT_KEY = "cameliaPageSplit";
const PAGE_SPLIT_IDS = ["pageSplitToggle", "pageSplitRatio", "pageSplitHeight"];

function isPageSplitAvailable() {
    if (els.ratioSelect.value !== "free") return false;
    if (typeof isPageLayoutActive === "function" && isPageLayoutActive()) return false;
    return !els.columnToggle?.checked;
}

function getPageSplitHeight() {
    const ratio = document.getElementById("pageSplitRatio").value;
    if (ratio === "custom") return Math.max(200, parseFloat(document.getElementById("pageSplitHeight").value) || 650);
    const [w, h] = ratio.split(":").map(Number);
    return Math.round((els.captureArea.offsetWidth * h) / w);
}

// ---- 문단 나누기 ----
function isBlankPageBlock(el) {
    return !el.classList.length && !el.textContent.replace(/[\s\u200b]/g, "") && !el.querySelector("img, hr, svg, canvas, [class]");
}

// 줄 단위로 나눠도 모양이 깨지지 않는 것만 (사진 · 템플릿 · 대사 블록은 통째로 둔다)
function isSplittablePageBlock(el) {
    return !el.matches(".hr-divider, .template-block, .editor-image-block, .dlg-editor-marker") && !el.querySelector("img, .template-block, .editor-image-block");
}

// el의 앞부분을 room(px) 안에 들어가는 줄까지 떼어 내 el 바로 앞에 넣고 돌려준다. 한 줄도 안 들어가면 null.
function splitPageBlock(el, room) {
    const nodes = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const total = nodes.reduce((sum, n) => sum + n.length, 0);
    if (total < 2) return null;
    const locate = (index) => {
        let rest = index;
        for (const n of nodes) {
            if (rest <= n.length) return [n, rest];
            rest -= n.length;
        }
        return [nodes[nodes.length - 1], nodes[nodes.length - 1].length];
    };
    const top = el.getBoundingClientRect().top;
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 0;
    const range = document.createRange();
    const fits = (index) => {
        range.setStart(...locate(index - 1));
        range.setEnd(...locate(index));
        const rects = range.getClientRects();
        if (!rects.length) return true; // 접힌 공백
        const r = rects[rects.length - 1];
        return r.bottom + Math.max(0, (lineHeight - r.height) / 2) - top <= room + 0.5;
    };
    let lo = 0, hi = total;
    while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (fits(mid)) lo = mid; else hi = mid - 1;
    }
    if (lo < 1 || lo >= total) return null;

    range.setStart(el, 0);
    range.setEnd(...locate(lo));
    const head = el.cloneNode(false);
    head.appendChild(range.extractContents());
    head.style.marginBottom = "0px";
    head.style.paddingBottom = "0px";
    if (getComputedStyle(el).textAlign === "justify") head.style.textAlignLast = "justify"; // 이어지는 줄이라 양쪽 맞춤 유지
    el.parentNode.insertBefore(head, el);
    // 뒷부분은 새 문단이 아니라 이어지는 글이므로 들여쓰기 · 줄 첫 공백을 뺀다
    el.style.setProperty("text-indent", "0", "important");
    el.style.marginTop = "0px";
    const firstText = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (firstText.nextNode()) {
        const n = firstText.currentNode;
        n.nodeValue = n.nodeValue.replace(/^[ \u00a0]+/, "");
        if (n.nodeValue) break;
    }
    return head;
}

// 본문 칸에 지금 들어 있는 것만으로 캔버스 자연 높이를 잰다
function measurePageHeight() {
    els.captureArea.style.height = "auto";
    if (typeof applySideImage === "function") applySideImage(); // 옆 사진은 본문 높이를 따라간다
    return els.captureArea.offsetHeight;
}

// 장마다 달라지는 부분(제목 · 제작자)을 맞춘다
function setPageParts(first, last, infoInFlow) {
    const heading = document.getElementById("canvasHeading");
    const info = document.getElementById("canvasInfo");
    const wrapper = document.getElementById("canvasTextWrapper");
    if (heading && heading.childNodes.length) heading.style.display = first ? "block" : "none";
    if (infoInFlow) info.style.display = last ? "flex" : "none";
    wrapper.style.setProperty("margin-bottom", last && infoInFlow ? "1.5em" : "0", "important");
}

function paginateCanvas(pageHeight) {
    const wrapper = document.getElementById("canvasTextWrapper");
    const info = document.getElementById("canvasInfo");
    const infoInFlow = !!info && info.childNodes.length > 0 && info.style.position !== "absolute";
    const blocks = Array.from(wrapper.children);
    if (!blocks.length) return null;

    // 1) 문단 위치 재기 (화면에 보이는 그대로)
    const base = els.captureArea.getBoundingClientRect().top;
    const rects = blocks.map((el) => el.getBoundingClientRect());
    const queue = blocks.map((el, i) => ({ el, y: rects[i].top - base, h: rects[i].height, gap: i ? rects[i].top - rects[i - 1].bottom : 0 }));

    // 2) 본문을 뺀 나머지(여백 · 제목 · 제작자)가 차지하는 높이
    const probe = document.createElement("div");
    probe.style.height = "100px";
    wrapper.replaceChildren(probe);
    const overhead = (first, last) => { setPageParts(first, last, infoInFlow); return measurePageHeight() - 100; };
    const ovFirst = overhead(true, false), ovRest = overhead(false, false), ovLast = overhead(false, true);
    const contentTop = (first) => { setPageParts(first, false, infoInFlow); measurePageHeight(); return probe.getBoundingClientRect().top - base; };
    const topFirst = contentTop(true), topRest = contentTop(false);
    setPageParts(true, true, infoInFlow);
    wrapper.replaceChildren(...blocks);
    measurePageHeight();

    const lineHeight = parseFloat(getComputedStyle(wrapper).lineHeight) || 24;
    const height = Math.ceil(Math.max(pageHeight, Math.max(ovFirst, ovLast) + lineHeight * 4)); // 너무 낮으면 네 줄은 들어가게

    // 3) 앞에서부터 채우기
    const pages = [];
    let cur = [], used = 0;
    const flush = () => {
        while (cur.length && isBlankPageBlock(cur[cur.length - 1].el)) cur.pop();
        if (cur.length) pages.push(cur);
        cur = []; used = 0;
    };
    for (let i = 0; i < queue.length;) {
        const it = queue[i];
        if (!cur.length && isBlankPageBlock(it.el)) { i++; continue; }
        const room = height - (pages.length ? ovRest : ovFirst) - used - (cur.length ? it.gap : 0);
        if (it.h <= room + 0.5) {
            used += (cur.length ? it.gap : 0) + it.h;
            cur.push(it);
            i++;
            continue;
        }
        // 다음 장을 통째로 써도 안 들어가는 긴 문단만 줄 사이에서 나눈다
        if (it.h > height - ovRest && isSplittablePageBlock(it.el) && (!cur.length || room >= lineHeight * 3)) {
            const head = splitPageBlock(it.el, room);
            if (head) {
                const h = head.getBoundingClientRect().height;
                cur.push({ el: head, y: it.y, h, gap: it.gap });
                flush();
                queue[i] = { el: it.el, y: it.y + h, h: it.el.getBoundingClientRect().height, gap: 0 };
                continue;
            }
        }
        if (cur.length) { flush(); continue; }
        cur.push(it); // 나눌 수 없는 큰 것(긴 사진 등)은 그 장만 길어진다
        flush();
        i++;
    }
    flush();
    if (!pages.length) return null;

    // 4) 제작자 표시가 마지막 장에 안 들어가면, 마지막 문단과 함께 새 장으로 넘긴다
    if (infoInFlow) {
        const last = pages[pages.length - 1];
        const sum = last.reduce((s, it, k) => s + it.h + (k ? it.gap : 0), 0);
        const ov = pages.length === 1 ? ovFirst + ovLast - ovRest : ovLast;
        if (sum + ov > height + 0.5 && last.length > 1) {
            const moved = last.pop();
            while (last.length > 1 && isBlankPageBlock(last[last.length - 1].el)) last.pop();
            pages.push([moved]);
        }
    }
    return { pages, height, infoInFlow, topFirst, topRest };
}

// ---- 한 장씩 그리기 ----
async function renderPageToBlob() {
    const area = els.captureArea;
    prepareCanvasForCapture(area);
    try {
        await bakeBackgroundBlurForCapture();
        const canvas = await withSharpHtml2CanvasPatterns(getExportScale(area), () => html2canvas(area, captureOptions(area)));
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
        canvas.width = canvas.height = 0; // 아이폰은 캔버스 메모리가 적어서 바로 비운다
        if (!blob) throw new Error("이미지 변환 실패");
        return blob;
    } finally {
        restoreCanvasAfterCapture(area);
        restoreBackgroundBlurAfterCapture();
    }
}

// 두 장 이상으로 나눠 저장했으면 true. 꺼져 있거나 한 장이면 false (→ 평소 저장이 이어서 처리)
async function exportInPages() {
    if (!document.getElementById("pageSplitToggle")?.checked || !isPageSplitAvailable()) return false;
    const area = els.captureArea;
    const wrapper = document.getElementById("canvasTextWrapper");
    const pageHeight = getPageSplitHeight();
    const busyText = document.querySelector("#exportBusy .export-busy-text");
    const stickers = Array.from(document.querySelectorAll("#stickerLayer .sticker-item"));
    const stickerCss = stickers.map((el) => el.style.cssText);
    const stickerPos = stickers.map((el) => ({ top: el.offsetTop, h: el.offsetHeight }));

    area.style.transform = "none";
    if (area.offsetHeight <= pageHeight) { applyPreviewScale(); return false; }

    window.__pagedExporting = true;
    const blobs = [];
    let failed = false, single = false;
    try {
        document.getElementById("canvasTextContainer").style.justifyContent = "flex-start"; // 짧은 마지막 장도 위에서부터
        const plan = paginateCanvas(pageHeight);
        if (!plan || plan.pages.length < 2) single = true;
        const count = single ? 0 : plan.pages.length;
        const startY = single ? [] : plan.pages.map((p) => p[0].y);
        for (let p = 0; p < count; p++) {
            if (busyText) busyText.textContent = `이미지 만드는 중… ${p + 1} / ${count}장`;
            const items = plan.pages[p];
            wrapper.replaceChildren(...items.map((it) => it.el));
            items[0].el.style.marginTop = "0px";
            items[items.length - 1].el.style.marginBottom = "0px";
            setPageParts(p === 0, p === count - 1, plan.infoInFlow);
            area.style.height = `${Math.max(plan.height, measurePageHeight())}px`;
            area.style.overflow = "visible";
            if (typeof applySideImage === "function") applySideImage();

            // 스티커는 붙어 있던 문단을 따라간다
            stickers.forEach((el, k) => {
                const mid = stickerPos[k].top + stickerPos[k].h / 2;
                let home = 0;
                while (home < count - 1 && mid >= startY[home + 1]) home++;
                el.style.display = home === p ? "" : "none";
                if (home !== p) return;
                const y = p === 0 ? stickerPos[k].top : stickerPos[k].top - startY[p] + plan.topRest;
                el.style.top = `${Math.min(y, area.offsetHeight - stickerPos[k].h / 2)}px`;
                el.style.bottom = "auto";
            });

            if (typeof renderHalftoneLayer === "function") renderHalftoneLayer();
            if (typeof renderWatermarkLayer === "function") renderWatermarkLayer();
            if (typeof renderFrameDecoration === "function") renderFrameDecoration();
            if (typeof flushHtmlBackground === "function") await flushHtmlBackground();
            area.style.transform = "none";
            await new Promise((resolve) => requestAnimationFrame(() => resolve()));
            blobs.push(await renderPageToBlob());
        }
    } catch (err) {
        console.warn("여러 장 저장 실패:", err);
        failed = true;
    } finally {
        stickers.forEach((el, k) => { el.style.cssText = stickerCss[k]; });
        document.getElementById("canvasTextWrapper").style.removeProperty("margin-bottom");
        window.__pagedExporting = false;
        updateCanvas(); // 본문 · 제목 · 배경을 원래 한 장짜리로 되돌린다
    }
    if (single) { await syncBeforeExport(); return false; }
    endExportBusy();
    if (failed) showToast("이미지 변환에 실패했어요. 다시 눌러 주세요.");
    else openPageResult(blobs);
    return true;
}

// ---- 결과 창 ----
function openPageResult(blobs) {
    const stamp = Date.now();
    const files = blobs.map((b, i) => new File([b], `excerpt_${stamp}_${String(i + 1).padStart(2, "0")}.png`, { type: "image/png" }));
    const urls = files.map((f) => URL.createObjectURL(f));
    // 휴대폰은 공유 창의 "이미지 저장"으로 사진 앱에 한 번에 들어간다. PC는 파일로 내려받는다.
    const canShare = (list) => {
        try { return window.matchMedia("(pointer: coarse)").matches && !!navigator.canShare && navigator.canShare({ files: list }); } catch (e) { return false; }
    };
    const download = (i) => {
        const link = document.createElement("a");
        link.href = urls[i];
        link.download = files[i].name;
        document.body.appendChild(link);
        link.click();
        link.remove();
    };
    const downloadList = async (indexes) => {
        for (const i of indexes) {
            download(i);
            await new Promise((resolve) => setTimeout(resolve, 400)); // 한꺼번에 누르면 브라우저가 뒤엣것을 버린다
        }
    };
    const save = async (indexes) => {
        const list = indexes.map((i) => files[i]);
        if (!canShare(list)) return downloadList(indexes);
        try {
            await navigator.share({ files: list });
        } catch (err) {
            if (err && err.name === "AbortError") return; // 공유 창을 그냥 닫음
            await downloadList(indexes);
        }
    };

    const overlay = document.createElement("div");
    overlay.className = "restore-modal page-result";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "나눠 만든 이미지");
    overlay.innerHTML =
        '<div class="restore-card page-result-card">' +
        `<div class="restore-title">${files.length}장으로 나눴어요</div>` +
        `<div class="restore-desc">${canShare(files) ? "모두 저장을 누르고 <b>이미지 저장</b>을 고르면 사진 앱에 들어가요." : "한 장만 저장하려면 그 장을 누르세요."}</div>` +
        '<div class="page-result-grid"></div>' +
        '<div class="restore-btns">' +
        '<button type="button" class="restore-btn restore-new">닫기</button>' +
        '<button type="button" class="restore-btn restore-go">모두 저장</button>' +
        "</div></div>";
    const grid = overlay.querySelector(".page-result-grid");
    urls.forEach((url, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "page-result-item";
        btn.setAttribute("aria-label", `${i + 1}번째 장만 저장`);
        const img = document.createElement("img");
        img.src = url;
        img.alt = "";
        const num = document.createElement("span");
        num.textContent = String(i + 1);
        btn.append(img, num);
        btn.addEventListener("click", () => save([i]));
        grid.appendChild(btn);
    });
    const close = () => {
        overlay.remove();
        document.removeEventListener("keydown", onKey);
        setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), 5000);
    };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    overlay.querySelector(".restore-new").addEventListener("click", close);
    overlay.querySelector(".restore-go").addEventListener("click", () => save(files.map((_, i) => i)));
    document.body.appendChild(overlay);
}

// ---- 설정 칸 ----
(function setupPageSplit() {
    const [toggle, ratio, height] = PAGE_SPLIT_IDS.map((id) => document.getElementById(id));
    if (!toggle || !ratio || !height) return;
    try {
        const saved = JSON.parse(localStorage.getItem(PAGE_SPLIT_KEY) || "null");
        if (saved) {
            toggle.checked = !!saved.on;
            if (Array.from(ratio.options).some((o) => o.value === saved.ratio)) ratio.value = saved.ratio;
            if (saved.height) height.value = saved.height;
        }
    } catch (e) {}
    const hint = document.getElementById("pageSplitHint");
    const sync = () => {
        const available = isPageSplitAvailable();
        document.getElementById("pageSplitRatioArea").style.display = toggle.checked ? "" : "none";
        document.getElementById("pageSplitHeightArea").style.display = toggle.checked && ratio.value === "custom" ? "" : "none";
        hint.style.display = toggle.checked ? "" : "none";
        hint.textContent = available
            ? "저장을 누르면 문단이 잘리지 않게 나눠서 보여 줘요. 한 장에 다 들어가면 평소처럼 저장되고, 복사는 항상 한 장이에요."
            : "지금은 한 장으로 저장돼요. 나눠 저장은 캔버스 비율이 '자동 조절'이고 2단 · 배치를 쓰지 않을 때 돼요.";
    };
    const store = () => {
        try { localStorage.setItem(PAGE_SPLIT_KEY, JSON.stringify({ on: toggle.checked, ratio: ratio.value, height: height.value })); } catch (e) {}
        sync();
    };
    [toggle, ratio, height].forEach((el) => ["input", "change"].forEach((evt) => el.addEventListener(evt, store)));
    // 비율 · 2단 · 배치를 바꾸면 안내 문구도 맞춘다 (탭을 열 때도 한 번)
    document.addEventListener("change", sync);
    document.addEventListener("click", sync);
    sync();
})();
