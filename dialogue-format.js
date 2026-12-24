// ==========================================================================
// 대사 글자 서식: 본문창 위 버튼(굵게 · 형광펜 · 폰트 …)을 대사 블록 속 글자에도 쓴다.
//
// 대사 블록은 대사 목록(line)에서 매번 새로 그려지므로, 서식도 HTML이 아니라 line에 적어 둔다.
//   line.marks = { text: [{ s, e, st }], translation: [...], narration: [...] }   s~e번째 글자에 st 스타일
//   line.align = "left" | "center" | "right",  line.box = "dialogue-line" | "box-quote"
// 형광펜 · 보조색은 색 값 대신 이름(@A, @B, @C, @sub)을 적어서, 설정에서 색을 바꾸면 같이 바뀐다.
//
// script.js보다 먼저 불러온다. (안에서 쓰는 els · updateCanvas 등은 버튼을 누를 때 읽는다)
// ==========================================================================
const DIALOGUE_FIELDS = ["text", "translation", "narration"];

// ---- 저장된 구간 ↔ 글자마다의 스타일 ----
function getCharStyles(line, field) {
    const styles = new Array((line[field] || "").length).fill(null);
    ((line.marks && line.marks[field]) || []).forEach(({ s, e, st }) => {
        for (let i = Math.max(0, s); i < Math.min(e, styles.length); i++) styles[i] = st;
    });
    return styles;
}

function setCharStyles(line, field, styles) {
    const runs = [];
    let key = null;
    styles.forEach((st, i) => {
        if (!st || !Object.keys(st).length) { key = null; return; }
        const k = JSON.stringify(st);
        if (k === key) runs[runs.length - 1].e = i + 1;
        else runs.push({ s: i, e: i + 1, st });
        key = k;
    });
    const marks = Object.assign({}, line.marks);
    if (runs.length) marks[field] = runs;
    else delete marks[field];
    if (Object.keys(marks).length) line.marks = marks;
    else delete line.marks;
}

// 글을 고쳤을 때 안 바뀐 앞뒤 글자의 서식은 그대로 두고, 새로 친 글자는 바로 앞 글자의 서식을 따른다
function carryCharStyles(before, styles, after) {
    let head = 0;
    while (head < before.length && head < after.length && before[head] === after[head]) head++;
    let tail = 0;
    while (tail < before.length - head && tail < after.length - head && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
    const added = new Array(after.length - head - tail).fill(head > 0 ? styles[head - 1] : null);
    return [...styles.slice(0, head), ...added, ...styles.slice(before.length - tail)];
}

function setDialogueField(line, field, value) {
    const styles = carryCharStyles(line[field] || "", getCharStyles(line, field), value);
    line[field] = value;
    setCharStyles(line, field, styles);
}

// 각주 칸은 대사와 번역을 한 글로 고친다 → 이어 붙여 고친 다음 다시 나눠 담는다
function setNoteText(line, value) {
    const joined = getCharStyles(line, "text");
    if (line.text && line.translation) joined.push(null);
    const styles = carryCharStyles(getNoteText(line), [...joined, ...getCharStyles(line, "translation")], value);
    const { text, translation } = splitNoteText(value);
    line.text = text;
    line.translation = translation;
    setCharStyles(line, "text", styles.slice(0, text.length));
    setCharStyles(line, "translation", translation ? styles.slice(text.length + 1, text.length + 1 + translation.length) : []);
}

// ---- 그리기 ----
function resolveDialogueColor(value) {
    const named = { "@A": els.hlColorA, "@B": els.hlColorB, "@C": els.hlColorC, "@sub": els.subTextColor }[value];
    return named ? named.value : value;
}

function dialogueStyleToCss(st) {
    let css = "";
    if (st.bold) css += "font-weight:700;";
    if (st.italic) css += "font-style:italic;";
    if (st.strike) css += "text-decoration:line-through;";
    if (st.font) css += `font-family:${st.font.replace(/"/g, "'")};`;
    if (st.weight) css += `font-weight:${st.weight};`;
    if (st.size) {
        css += `font-size:${st.size}px;`;
        // 줄 간격보다 큰 글자는 윗줄과 겹치지 않게 그 줄만 넓힌다
        if (st.size * 1.15 > (parseFloat(els.lineHeight?.value) || 18)) css += "line-height:1.3;";
    }
    if (st.color) css += `color:${resolveDialogueColor(st.color)};`;
    if (st.bg) css += `background-color:${resolveDialogueColor(st.bg)};display:inline;box-decoration-break:clone;-webkit-box-decoration-break:clone;`;
    return css;
}

// line[field]의 from~to 글자를 서식까지 입혀서 HTML로. data-dlg / data-from은 선택한 글자의 위치를 찾는 데 쓴다.
function renderDialogueField(line, field, from = 0, to = (line[field] || "").length) {
    const text = line[field] || "";
    const styles = getCharStyles(line, field);
    let html = "";
    for (let i = from; i < to;) {
        let j = i + 1;
        while (j < to && styles[j] === styles[i]) j++;
        const part = escapeHtml(text.slice(i, j));
        html += styles[i] ? `<span style="${dialogueStyleToCss(styles[i])}">${part}</span>` : part;
        i = j;
    }
    return `<span data-dlg="${field}" data-from="${from}">${html}</span>`;
}

// 정렬 · 강조선 · 박스인용은 대사 블록 전체를 감싼다
function wrapDialogueBlock(line, html) {
    if (line.box) html = `<div class="${line.box}">${html}</div>`;
    if (line.align) html = `<div style="text-align:${line.align};">${html}</div>`;
    return html;
}

// ---- 선택한 대사 글자 찾기 ----
const markerOf = (node) => (node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement))?.closest(".dlg-editor-marker") || null;
const lineOfMarker = (marker) => dialogueLines.find((l) => l.id === marker.dataset.lineId);

// [{ line, field, s, e }]
function pickDialogueText(range) {
    const picks = [];
    if (range.collapsed) return picks;
    els.editor.querySelectorAll(".dlg-editor-marker [data-dlg]").forEach((el) => {
        if (!range.intersectsNode(el)) return;
        const line = lineOfMarker(markerOf(el));
        if (!line) return;
        const part = document.createRange();
        part.selectNodeContents(el);
        const total = part.toString().length;
        let s = 0, e = total;
        if (range.compareBoundaryPoints(Range.START_TO_START, part) > 0) {
            const before = part.cloneRange();
            before.setEnd(range.startContainer, range.startOffset);
            s = before.toString().length;
        }
        if (range.compareBoundaryPoints(Range.END_TO_END, part) < 0) {
            const before = part.cloneRange();
            before.setEnd(range.endContainer, range.endOffset);
            e = before.toString().length;
        }
        const from = Number(el.dataset.from);
        if (e > s) picks.push({ line, field: el.dataset.dlg, s: from + s, e: from + e });
    });
    return picks;
}

const pickDialogueLines = (range) => Array.from(els.editor.querySelectorAll(".dlg-editor-marker")).filter((m) => range.intersectsNode(m)).map(lineOfMarker).filter(Boolean);

// 선택에 대사 블록 말고 보통 본문도 들어 있는가 (그러면 원래 버튼 동작도 이어서 한다)
function rangeTouchesBody(range) {
    if (markerOf(range.startContainer) && markerOf(range.startContainer) === markerOf(range.endContainer)) return false;
    const walker = document.createTreeWalker(els.editor, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const n = walker.currentNode;
        if (!range.intersectsNode(n) || n.parentElement.closest('[contenteditable="false"]')) continue;
        const from = n === range.startContainer ? range.startOffset : 0;
        const to = n === range.endContainer ? range.endOffset : n.length;
        if (n.nodeValue.slice(from, to).trim()) return true;
    }
    return false;
}

// 블록을 다시 그리면 선택이 풀리므로 같은 글자를 다시 선택해 준다 (이어서 다른 서식을 고를 수 있게)
function selectDialogueText(first, last) {
    const locate = ({ line, field }, at, isEnd) => {
        const spans = Array.from(els.editor.querySelectorAll(`.dlg-editor-marker[data-line-id="${line.id}"] [data-dlg="${field}"]`));
        const el = spans.filter((x) => Number(x.dataset.from) <= (isEnd ? at - 1 : at)).pop();
        if (!el) return null;
        let left = at - Number(el.dataset.from);
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const n = walker.currentNode;
            if (left < n.length || (isEnd && left === n.length)) return [n, left];
            left -= n.length;
        }
        return null;
    };
    const a = locate(first, first.s, false);
    const b = locate(last, last.e, true);
    window.dialogueSelectedByCodeAt = performance.now();
    if (a && b) window.getSelection().setBaseAndExtent(a[0], a[1], b[0], b[1]);
}

function commitDialogueFormat(picks) {
    saveDialogueLinesToStorage();
    updateCanvas();
    if (picks.length) selectDialogueText(picks[0], picks[picks.length - 1]);
    pushHistory(true);
}

// ---- 버튼에서 부르는 함수들 ----
// 모두 "원래 본문 동작도 이어서 해야 하는가"를 돌려준다.

// 대사 블록 안을 눌렀거나 이름 · 번호만 선택해서 바꿀 글자가 없으면 안내한다
function noDialogueText(range) {
    const marker = markerOf(range.startContainer);
    if (!marker || marker !== markerOf(range.endContainer)) return false;
    showToast("대사를 톡 누르거나, 바꿀 글자만 선택해 주세요.");
    return true;
}

// change(지금 스타일, 선택한 모든 스타일) → 새 스타일
function formatDialogueText(range, change) {
    const picks = pickDialogueText(range);
    if (!picks.length) return !noDialogueText(range);
    const body = rangeTouchesBody(range);
    const all = picks.flatMap(({ line, field, s, e }) => getCharStyles(line, field).slice(s, e));
    picks.forEach(({ line, field, s, e }) => {
        const styles = getCharStyles(line, field);
        for (let i = s; i < e; i++) {
            const st = change(Object.assign({}, styles[i]), all) || {};
            Object.keys(st).forEach((k) => { if (!st[k]) delete st[k]; });
            styles[i] = Object.keys(st).length ? st : null;
        }
        setCharStyles(line, field, styles);
    });
    if (body) saveDialogueLinesToStorage(); // 다시 그리기 · 되돌리기 기록은 이어지는 본문 쪽 동작이 한다
    else commitDialogueFormat(picks);
    return body;
}

// 반전: 지금 글자색을 배경으로 깔고, 글자는 그 위에서 잘 보이는 흰색/검은색으로
const invertDialogueText = (range) => formatDialogueText(range, (st) => {
    const color = resolveDialogueColor(st.color) || els.globalTextColor?.value || "#000000";
    return Object.assign(st, { bg: color, color: getContrastColor(color.startsWith("#") ? hexToRgb(color) : color) });
});

// 굵게 · 기울임 · 취소선: 선택한 글자가 전부 켜져 있을 때만 끈다
const toggleDialogueStyle = (range, key) => formatDialogueText(range, (st, all) => Object.assign(st, { [key]: !all.every((x) => x && x[key]) }));

// 선택이 대사 안에만 있을 때 양 끝에 따옴표를 넣는다
function quoteDialogueText(range) {
    const picks = pickDialogueText(range);
    if (!picks.length) return !noDialogueText(range);
    if (rangeTouchesBody(range)) return true;
    const first = picks[0], last = picks[picks.length - 1];
    const insert = ({ line, field }, at) => setDialogueField(line, field, `${line[field].slice(0, at)}"${line[field].slice(at)}`);
    insert(last, last.e);
    insert(first, first.s);
    last.e += first.line === last.line && first.field === last.field ? 2 : 1;
    renderDialogueLineList();
    commitDialogueFormat(picks);
    return false;
}

// 정렬 · 강조선 · 박스인용은 글자를 드래그하지 않고 대사를 누르기만 해도 된다
function formatDialogueBlocks(range, change) {
    const lines = pickDialogueLines(range);
    if (!lines.length) return true;
    const body = rangeTouchesBody(range);
    const picks = pickDialogueText(range);
    change(lines);
    if (body) saveDialogueLinesToStorage();
    else commitDialogueFormat(picks);
    return body;
}
const alignDialogues = (range, align) => formatDialogueBlocks(range, (lines) => lines.forEach((l) => { l.align = align; }));
const toggleDialogueBox = (range, cls) => formatDialogueBlocks(range, (lines) => {
    const off = lines.every((l) => l.box === cls);
    lines.forEach((l) => { if (off) delete l.box; else l.box = cls; });
});

function clearDialogueFormat(range) {
    if (!range.collapsed) pickDialogueLines(range).forEach((l) => { delete l.box; delete l.align; });
    return formatDialogueText(range, () => ({}));
}

// 사진 · 가로선 · HTML은 대사 블록 안에 들어갈 수 없으므로 그 대사 바로 아래로 자리를 옮긴다
function moveRangeOutOfDialogue(range) {
    const marker = markerOf(range.endContainer);
    if (!marker) return range;
    range.setStartAfter(marker);
    range.collapse(true);
    return range;
}

// ---- 실행 취소 ----
// 되돌리기 기록마다 그때의 대사 글 · 서식을 같이 담아 둔다.
const DIALOGUE_HISTORY_KEYS = [...DIALOGUE_FIELDS, "marks", "align", "box"];
const snapshotDialogueFormat = () => dialogueLines.map((l) => {
    const copy = { id: l.id };
    DIALOGUE_HISTORY_KEYS.forEach((k) => { if (l[k] !== undefined) copy[k] = l[k]; });
    return JSON.parse(JSON.stringify(copy));
});
function restoreDialogueFormat(snapshot) {
    JSON.parse(JSON.stringify(snapshot || [])).forEach((saved) => {
        const line = dialogueLines.find((l) => l.id === saved.id);
        if (line) DIALOGUE_HISTORY_KEYS.forEach((k) => { if (saved[k] === undefined) delete line[k]; else line[k] = saved[k]; });
    });
}
// 대사 칸에서 직접 고친 글은 실행 취소로 날아가지 않게, 지난 기록에도 똑같이 고쳐 둔다
function editDialogueText(line, edit) {
    edit(line);
    editorHistory.forEach((entry) => {
        const saved = entry.format?.find((l) => l.id === line.id);
        if (saved) edit(saved);
    });
}
