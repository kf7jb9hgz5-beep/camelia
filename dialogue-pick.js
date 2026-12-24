// ==========================================================================
// 대사 글자 고르기
//
// 대사 블록은 "편집 불가" 칸이라 아이폰에서 글자 일부가 선택되지 않았다. 그래서 글자 칸(.dlg-marker-content)만 편집 가능으로 두어
// 본문처럼 톡톡 · 꾹 눌러 드래그로 선택하게 하고, 여기서 실제로 고쳐지는 것을 막는다. (글은 대사 탭에서 고친다)
// 브라우저 선택 없이도 고를 수 있다:
//   톡 → 대사 전체   ·   전체가 골라진 상태에서 낱말 톡 → 그 낱말, 다른 낱말 톡 → 거기까지   ·   옆으로 쓸기 → 쓴 만큼
// 고른 구간은 script.js의 requireEditorRange가 getPickedDialogueRange로 읽어 간다. 브라우저 선택과 겹치면 나중 것이 이긴다.
// ==========================================================================
(function setupDialoguePick() {
    const editor = els.editor;
    let pick = null;      // { s, e, word }  블록 안 대사 글자를 이어 붙였을 때 s~e번째. word: 낱말 하나만 고른 상태
    let drag = null;      // { id, chars, from, moved }
    let lastTouchAt = 0;  // 손가락으로 누른 클릭인지 구별
    let nativeAt = -Infinity; // 브라우저 선택으로 대사 글자를 고른 때
    let hints = 0;

    // ---- 대사 글자 칸은 선택만 되고 고쳐지지 않게 ----
    const insideOne = (range) => range && markerOf(range.startContainer) && markerOf(range.startContainer) === markerOf(range.endContainer);
    ["beforeinput", "paste", "cut", "drop", "keydown"].forEach((type) => editor.addEventListener(type, (e) => {
        if (type === "keydown" && e.key !== "Enter") return;
        if (type === "drop" ? !markerOf(e.target) : !insideOne(currentEditorRange())) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (type !== "keydown") showToast("대사 글은 [대사] 탭의 목록에서 고칠 수 있어요.");
    }, true));

    const contentOf = (id) => id && editor.querySelector(`.dlg-editor-marker[data-line-id="${id}"] .dlg-marker-content`);

    // 블록 안의 대사 글자들을 순서대로 [{ node, at, field }]
    function charsOf(content) {
        const chars = [];
        content.querySelectorAll("[data-dlg]").forEach((field) => {
            const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) for (let at = 0; at < walker.currentNode.length; at++) chars.push({ node: walker.currentNode, at, field });
        });
        return chars;
    }

    function rangeOf(chars, s, e) {
        const range = document.createRange();
        range.setStart(chars[s].node, chars[s].at);
        range.setEnd(chars[e - 1].node, chars[e - 1].at + 1);
        return range;
    }

    // 손가락에 가장 가까운 글자. 같은 줄을 먼저 보고, 그 줄에서 가로로 가까운 글자를 고른다.
    function charAt(chars, x, y) {
        let best = -1, bestScore = Infinity, away = 0;
        chars.forEach((c, i) => {
            if (!c.rect) c.rect = rangeOf(chars, i, i + 1).getBoundingClientRect();
            const r = c.rect;
            if (!r.width) return;
            const dy = Math.max(r.top - y, y - r.bottom, 0), dx = Math.max(r.left - x, x - r.right, 0);
            if (dy * 1000 + dx < bestScore) { bestScore = dy * 1000 + dx; best = i; away = Math.max(dx, dy); }
        });
        return { index: best, away };
    }

    function wordAt(chars, i) {
        const same = (j) => chars[j] && chars[j].field === chars[i].field && /\S/.test(chars[j].node.nodeValue[chars[j].at]);
        let s = i, e = i + 1;
        while (same(s - 1)) s--;
        while (same(e)) e++;
        return { s, e };
    }

    // ---- 고른 구간 칠해 보여 주기 (본문 HTML은 건드리지 않고 위에 겹쳐 그린다) ----
    const layer = document.createElement("div");
    layer.className = "dlg-pick-layer";
    editor.parentElement.appendChild(layer);
    if (getComputedStyle(editor.parentElement).position === "static") editor.parentElement.style.position = "relative";

    function paint() {
        layer.textContent = "";
        const range = pick && pickedRange();
        if (!range) return;
        const home = editor.parentElement.getBoundingClientRect(), box = editor.getBoundingClientRect();
        layer.style.cssText = `left:${box.left - home.left}px;top:${box.top - home.top}px;width:${box.width}px;height:${box.height}px;`;
        const walker = document.createTreeWalker(range.commonAncestorContainer, NodeFilter.SHOW_TEXT);
        let node = range.commonAncestorContainer.nodeType === 3 ? range.commonAncestorContainer : walker.nextNode();
        for (; node; node = walker.nextNode()) {
            if (!range.intersectsNode(node) || !node.parentElement.closest("[data-dlg]")) continue;
            const part = document.createRange();
            part.setStart(node, node === range.startContainer ? range.startOffset : 0);
            part.setEnd(node, node === range.endContainer ? range.endOffset : node.length);
            Array.from(part.getClientRects()).forEach((r) => {
                if (!r.width) return;
                const mark = document.createElement("i");
                mark.style.cssText = `left:${r.left - box.left}px;top:${r.top - box.top}px;width:${r.width}px;height:${r.height}px;`;
                layer.appendChild(mark);
            });
        }
    }
    let painting = 0;
    const repaint = () => { if (!painting) painting = requestAnimationFrame(() => { painting = 0; paint(); }); };
    editor.addEventListener("scroll", repaint, { passive: true });
    window.addEventListener("resize", repaint);
    new MutationObserver(() => { if (pick) repaint(); }).observe(editor, { childList: true, subtree: true });

    function setPick(next) {
        pick = next;
        const range = next && currentEditorRange();
        if (range && !range.collapsed) window.getSelection().removeAllRanges();
        if (next) lastEditorSelection = null;
        paint();
    }

    function pickedRange() {
        const content = contentOf(tappedDialogueId);
        if (!content) return null;
        const chars = charsOf(content);
        if (pick && pick.s < chars.length) return rangeOf(chars, pick.s, Math.min(pick.e, chars.length));
        const all = document.createRange();
        all.selectNodeContents(content);
        return all;
    }
    window.getPickedDialogueRange = pickedRange;
    window.clearDialoguePick = () => { if (pick) setPick(null); };

    // ---- 손가락 ----
    editor.addEventListener("pointerdown", (e) => {
        lastTouchAt = e.pointerType === "mouse" ? 0 : performance.now();
        const content = lastTouchAt && e.isPrimary && tappedDialogueId && e.target.closest?.(".dlg-marker-content");
        drag = content && content === contentOf(tappedDialogueId) ? { id: e.pointerId, chars: charsOf(content), x: e.clientX, y: e.clientY, at: performance.now(), moved: false } : null;
    });
    // 세로로 밀면 본문이 스크롤되고(touch-action: pan-y), 가로로 밀기 시작하면 글자를 고른다
    editor.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id || !drag.chars.length) return;
        if (!drag.moved) {
            if (Math.abs(e.clientX - drag.x) < 6 && Math.abs(e.clientY - drag.y) < 6) return;
            if (performance.now() - drag.at > 350) { drag = null; return; } // 꾹 누른 뒤 끄는 것은 브라우저 선택이다
            drag.moved = true;
            drag.from = charAt(drag.chars, drag.x, drag.y).index;
        }
        const to = charAt(drag.chars, e.clientX, e.clientY).index;
        if (drag.from < 0 || to < 0) return;
        setPick({ s: Math.min(drag.from, to), e: Math.max(drag.from, to) + 1 });
    });
    window.addEventListener("pointerup", (e) => { if (drag && e.pointerId === drag.id) setTimeout(() => { drag = null; }, 0); });
    window.addEventListener("pointercancel", () => { drag = null; });

    editor.addEventListener("click", (e) => {
        const touch = lastTouchAt && performance.now() - lastTouchAt < 1500;
        const content = e.target.closest?.(".dlg-marker-content");
        if (!touch) {
            const range = currentEditorRange();
            setTappedDialogue(content && (!range || range.collapsed) ? content.closest(".dlg-editor-marker").dataset.lineId : null);
            return;
        }
        if (drag && drag.moved) return;
        if (performance.now() - nativeAt < 600) return; // 톡톡 · 꾹 눌러 방금 선택했다
        const id = content ? content.closest(".dlg-editor-marker").dataset.lineId : null;
        if (!id || id !== tappedDialogueId) {
            const range = currentEditorRange();
            if (id && range && !range.collapsed) window.getSelection().removeAllRanges();
            if (id) lastEditorSelection = null;
            setTappedDialogue(id);
            if (id && hints++ < 2) showToast("대사 전체를 골랐어요. 일부만 고르려면 본문처럼 톡톡 누르거나 꾹 눌러 드래그하세요.");
            return;
        }
        const chars = charsOf(content);
        const hit = charAt(chars, e.clientX, e.clientY);
        if (hit.index < 0 || hit.away > 14) { setPick(null); return; } // 이름 · 여백을 누르면 다시 전체
        const word = wordAt(chars, hit.index);
        if (pick && pick.word) setPick({ s: Math.min(pick.s, word.s), e: Math.max(pick.e, word.e) });
        else setPick({ s: word.s, e: word.e, word: true });
    });

    // 브라우저 선택으로 새로 고르면 눌러서 골라 둔 것은 푼다
    document.addEventListener("selectionchange", () => {
        const range = currentEditorRange();
        if (!range || range.collapsed || performance.now() - (window.dialogueSelectedByCodeAt || -1000) < 80) return;
        if (insideOne(range)) nativeAt = performance.now();
        if (tappedDialogueId && !(drag && drag.moved)) setTappedDialogue(null);
    });
})();
