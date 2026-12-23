// ==========================================================================
// 붙여넣은 글에서 대사 알아보기
//   이름 | “대사”
//   (번역)
// 처럼 적힌 줄을 찾아 대사 블록으로 바꾼다. 대사 블록은 대사 탭의 표시 방식(로그 · 블록 · 각주)을 그대로 따른다.
// - 본문에 붙여넣으면 자동으로, 이미 적어 둔 글은 대사 탭의 "본문에서 대사 찾기"로 바꾼다.
// - 처음 나온 이름은 캐릭터로 새로 등록한다. (사진 · 색은 캐릭터 "편집"에서)
// - 바꾸기 직전 상태를 실행 취소에 남겨서, 원하지 않으면 ↺ 한 번으로 원래 글로 돌아간다.
// ==========================================================================
const DIALOGUE_QUOTES = { "“": "”", "\"": "\"", "「": "」", "『": "』", "«": "»", "‘": "’", "〝": "〞" };
const DIALOGUE_MAX_JOIN = 20; // 닫는 따옴표 · 괄호를 찾아 이어 붙일 최대 줄 수

function findCharacterByName(name) {
    const key = (v) => String(v || "").trim().toLowerCase();
    const same = characters.filter((c) => key(c.name) === key(name));
    return same.find((c) => pairOf(c) === currentPairName()) || same[0]; // 이름이 같으면 지금 보는 페어의 캐릭터 먼저
}

// "이름 | 대사" 줄이면 { name, body }
function matchDialogueHeader(line) {
    const m = /^\s*([^|｜:：]{1,30}?)\s*([|｜:：])\s*(.*\S)\s*$/.exec(line);
    if (!m) return null;
    const name = m[1].replace(/^[*_~\s]+|[*_~\s]+$/g, "");
    const body = m[3].replace(/^[*_]+(?=\s*["“「『«‘〝])/, "").trim();
    if (!name || /["“”「」『』]/.test(name)) return null;
    const known = !!findCharacterByName(name);
    // 콜론은 평범한 문장에도 자주 나와서("그가 말했다: …") 등록해 둔 캐릭터일 때만 대사로 본다
    if (/[:：]/.test(m[2])) return known ? { name, body } : null;
    return known || /["“「『«‘〝]/.test(body) ? { name, body } : null;
}

// lines[at]부터 이어서 text가 close로 닫힐 때까지 모은다. 못 닫으면 null.
function joinUntilClosed(first, lines, next, isClosed) {
    if (isClosed(first)) return { text: first, next };
    let text = first;
    for (let i = next; i < lines.length && i < next + DIALOGUE_MAX_JOIN; i++) {
        if (lines[i] === null || matchDialogueHeader(lines[i])) return null;
        text += `\n${lines[i].trim()}`;
        if (isClosed(text)) return { text: text.replace(/\n{2,}/g, "\n\n"), next: i + 1 };
    }
    return null;
}

const isParenthesized = (text) => /^[(（][\s\S]*[)）]$/.test(text.trim());
const hasHangul = (text) => /[가-힣]/.test(text);

// lines: 한 줄씩 나눈 글 (null = 글이 아닌 블록). → [{ start, end, name, text, translation }]  (end는 포함 안 함)
function parseDialogueLines(lines) {
    const found = [];
    for (let i = 0; i < lines.length;) {
        const head = lines[i] === null ? null : matchDialogueHeader(lines[i]);
        if (!head) { i++; continue; }
        const start = i;
        let body = head.body;
        let next = i + 1;
        let translation = "";
        const open = body[0], close = DIALOGUE_QUOTES[open];

        // 따옴표가 다음 줄에서 닫히는 긴 대사
        if (close) {
            const joined = joinUntilClosed(body, lines, next, (t) => t.indexOf(close, 1) > 0);
            if (joined) { body = joined.text; next = joined.next; }
            // 같은 줄 뒤에 붙은 번역:  “대사” (번역)
            const end = body.lastIndexOf(close);
            const tail = end > 0 ? body.slice(end + 1).trim() : "";
            if (tail && isParenthesized(tail)) { translation = tail; body = body.slice(0, end + 1); }
        }
        // 다음 줄의 (번역). 빈 줄이 끼어 있으면, 외국어 대사 뒤의 한국어 괄호일 때만 번역으로 본다.
        if (!translation) {
            let k = next;
            while (k < lines.length && lines[k] !== null && !lines[k].trim()) k++;
            const line = k < lines.length ? lines[k] : null;
            if (line !== null && /^\s*[(（]/.test(line)) {
                const joined = joinUntilClosed(line.trim(), lines, k + 1, (t) => /[)）]$/.test(t));
                if (joined && (k === next || (!hasHangul(body) && hasHangul(joined.text)))) { translation = joined.text; next = joined.next; }
            }
        }
        // 감싼 따옴표는 뺀다 (대사 탭의 "대사 감싸는 기호"가 대신 붙인다)
        const inner = close && body.endsWith(close) && body.length > 1 ? body.slice(1, -1) : null;
        if (inner !== null && !inner.includes(open) && !inner.includes(close)) body = inner.trim();
        found.push({ start, end: next, name: head.name, text: body, translation });
        i = next;
    }
    return found;
}

// 편집창을 "한 줄 = 문단 하나"로 고르게 편다 (브라우저마다 붙여넣은 줄바꿈을 <div> · <br> · \n 으로 다르게 넣는다)
function flattenEditorParagraphs() {
    const editor = els.editor;
    const special = ".dlg-editor-marker, .editor-image-block, .hr-divider, .template-block, .html-embed-block, .dialogue-line, .box-quote";
    const isPlain = (el) => /^(DIV|P)$/.test(el.tagName) && !el.matches(special) && !el.querySelector(special);
    wrapLooseEditorLines();
    // 문단 안에 든 문단은 밖으로 꺼낸다
    const unnest = (el) => {
        if (!isPlain(el) || !el.querySelector("div, p")) return;
        const holder = document.createElement("div");
        holder.append(...el.childNodes);
        wrapLooseEditorLines(holder);
        const kids = Array.from(holder.children);
        kids.forEach((k) => { if (el.style.textAlign && !k.style.textAlign) k.style.textAlign = el.style.textAlign; });
        el.replaceWith(...kids);
        kids.forEach(unnest);
    };
    Array.from(editor.children).forEach(unnest);
    // 문단 안의 줄바꿈에서 나눈다
    Array.from(editor.children).forEach((el) => {
        if (!isPlain(el)) return;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const texts = [];
        while (walker.nextNode()) if (walker.currentNode.nodeValue.includes("\n")) texts.push(walker.currentNode);
        texts.forEach((n) => {
            n.replaceWith(...n.nodeValue.split("\n").flatMap((part, i) => [i ? document.createElement("br") : null, part ? document.createTextNode(part) : null]).filter(Boolean));
        });
        Array.from(el.querySelectorAll("br")).forEach((br) => {
            const range = document.createRange();
            range.setStart(el, 0);
            range.setEndBefore(br);
            const after = document.createRange();
            after.setStartAfter(br);
            after.setEnd(el, el.childNodes.length);
            if (!after.toString() && !after.cloneContents().querySelector("br, [data-caret]")) return; // 맨 끝 줄바꿈은 줄을 만들지 않는다
            const head = el.cloneNode(false);
            head.appendChild(range.extractContents());
            br.remove();
            if (!head.textContent) head.appendChild(document.createElement("br"));
            el.before(head);
        });
    });
    return Array.from(editor.children).map((el) => ({ el, text: isPlain(el) ? el.textContent.replace(/\u200b/g, "") : null }));
}

// 본문에서 대사를 찾아 대사 블록으로 바꾼다. 바꾼 개수를 돌려준다.
function convertEditorDialogues() {
    const editor = els.editor;
    pushHistory(true); // ↺ 한 번이면 바꾸기 전 글로

    // 커서 자리를 표시해 두었다가 되돌린다
    const selection = window.getSelection();
    const caretRange = currentEditorRange();
    const caret = document.createElement("span");
    caret.dataset.caret = "1";
    if (caretRange) { const r = caretRange.cloneRange(); r.collapse(false); r.insertNode(caret); }

    const units = flattenEditorParagraphs();
    const found = parseDialogueLines(units.map((u) => u.text));
    const newNames = [];
    let lastMarker = null;
    found.forEach((d) => {
        let c = findCharacterByName(d.name);
        if (!c) {
            c = { id: uid(), name: d.name, avatarData: null, color: "#171717", pair: currentPairName(), noteNum: String(nextFreeNoteNum(currentPairName())) };
            characters.push(c);
            newNames.push(d.name);
        }
        const line = { id: uid(), charId: c.id, text: d.text, translation: d.translation, narration: "", stage: "" };
        dialogueLines.push(line);
        lastMarker = createDialogueMarker(line);
        units[d.start].el.before(lastMarker);
        for (let i = d.start; i < d.end; i++) units[i].el.remove();
    });

    if (found.length) {
        // 대사 목록도 본문에 놓인 순서대로
        const order = Array.from(editor.querySelectorAll(".dlg-editor-marker"), (el) => el.dataset.lineId);
        dialogueLines.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
        // 맨 끝이 대사면 이어서 쓸 빈 줄을 둔다
        if (editor.lastElementChild.matches(".dlg-editor-marker")) {
            const trailing = document.createElement("div");
            trailing.appendChild(document.createElement("br"));
            editor.appendChild(trailing);
        }
    }

    if (caretRange) {
        const range = document.createRange();
        if (caret.isConnected) {
            const home = caret.parentNode;
            range.setStartBefore(caret);
            caret.remove();
            if (home !== editor && !home.textContent && !home.querySelector("br")) home.appendChild(document.createElement("br"));
        } else {
            range.setStart(lastMarker.nextElementSibling && lastMarker.nextElementSibling.contentEditable !== "false" ? lastMarker.nextElementSibling : editor.lastElementChild, 0);
        }
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
    }

    if (found.length) {
        saveDialogueLinesToStorage();
        if (newNames.length) { saveCharactersToStorage(); renderCharacterList(); }
        renderDialogueLineList();
    }
    updateCanvas();
    pushHistory(true);
    if (found.length) showToast(`대사 ${found.length}개를 넣었어요${newNames.length ? ` · 새 캐릭터 ${newNames.join(", ")}` : ""}`);
    return found.length;
}

// 본문에 붙여넣은 글에 대사가 있으면 바로 바꾼다 (script.js의 붙여넣기 처리에서 부른다)
const AUTO_DIALOGUE_KEY = "cameliaAutoDialogue"; // "off"면 붙여넣은 글을 그대로 둔다
const autoDialogueToggle = document.getElementById("dlgAutoImport");
if (autoDialogueToggle) {
    try { autoDialogueToggle.checked = localStorage.getItem(AUTO_DIALOGUE_KEY) !== "off"; } catch (e) {}
    autoDialogueToggle.addEventListener("change", () => {
        try { localStorage.setItem(AUTO_DIALOGUE_KEY, autoDialogueToggle.checked ? "on" : "off"); } catch (e) {}
    });
}
const isAutoDialogueOn = () => !autoDialogueToggle || autoDialogueToggle.checked;

function pasteWithDialogues(text) {
    const lines = text.split("\n");
    const found = isAutoDialogueOn() ? parseDialogueLines(lines) : [];
    const range = currentEditorRange();
    if (found.length && range) {
        // 문단 중간에 붙여넣어도 앞뒤 글자가 이름 · 번역에 섞이지 않게 줄을 나눈다
        const side = (atStart) => {
            const editor = els.editor;
            const r = document.createRange();
            r.selectNodeContents(editor);
            if (atStart) r.setEnd(range.startContainer, range.startOffset);
            else r.setStart(range.endContainer, range.endOffset);
            // 같은 줄에 있는 글자만: 줄바꿈 · 문단 경계를 \n으로 바꿔서 가장 가까운 줄만 본다
            const box = document.createElement("div");
            box.appendChild(r.cloneContents());
            box.querySelectorAll("br").forEach((el) => el.replaceWith("\n"));
            box.querySelectorAll("div, p").forEach((el) => {
                // 잘린 쪽(커서가 있는 문단)은 커서 방향으로 줄을 나누지 않는다
                el.before("\n");
                if (!atStart || el.nextSibling || el.parentElement !== box) el.after("\n");
            });
            const parts = box.textContent.split("\n");
            if (atStart) return parts[parts.length - 1];
            const inBlock = range.endContainer !== editor && (range.endContainer.nodeType === Node.TEXT_NODE ? range.endContainer.parentElement : range.endContainer).closest("div, p") !== editor;
            return inBlock ? parts[1] || "" : parts[0];
        };
        if (found[0].start === 0 && side(true).trim()) text = `\n${text}`;
        if (found[found.length - 1].end >= lines.length && side(false).trim()) text += "\n";
    }
    document.execCommand("insertText", false, text);
    if (found.length) convertEditorDialogues();
}

onClick("btnFindDialogues", () => {
    if (!convertEditorDialogues()) showToast("이름 | “대사” 모양으로 적힌 줄을 찾지 못했어요.");
});

// ==========================================================================
// 아이폰 공유 메뉴(단축어)에서 글 받기:  사이트 주소#text=글(URL 인코딩)
// # 뒤의 글은 서버로 보내지지 않고 이 브라우저 안에서만 쓰인다.
// ==========================================================================
const SHARED_TEXT_PREFIX = "#text=";

// 주소에 실려 온 글을 꺼내고, 새로고침해도 또 들어가지 않게 주소에서 지운다
function takeSharedText() {
    if (!location.hash.startsWith(SHARED_TEXT_PREFIX)) return "";
    const raw = location.hash.slice(SHARED_TEXT_PREFIX.length);
    history.replaceState(null, "", location.pathname + location.search);
    let text = raw;
    try { text = decodeURIComponent(raw); } catch (e) { /* 인코딩 없이 넘어온 글은 그대로 쓴다 */ }
    return text.replace(/\r\n?|[\u2028\u2029]/g, "\n").replace(/^\s*\n|\s+$/g, "");
}

function askSharedTextPlace() {
    return new Promise((resolve) => {
        const overlay = document.createElement("div");
        overlay.className = "restore-modal";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.innerHTML =
            '<div class="restore-card">' +
            '<div class="restore-heart" aria-hidden="true">♥</div>' +
            '<div class="restore-title">공유한 글 넣기</div>' +
            '<div class="restore-desc">이미 써 둔 글이 있어요.<br>배경과 디자인은 그대로 둘게요.</div>' +
            '<div class="restore-btns">' +
            '<button type="button" class="restore-btn restore-new" data-place="append">뒤에 붙이기</button>' +
            '<button type="button" class="restore-btn restore-go" data-place="replace">글만 바꾸기 ♡</button>' +
            "</div></div>";
        document.body.appendChild(overlay);
        overlay.querySelectorAll("[data-place]").forEach((btn) => btn.addEventListener("click", () => { overlay.remove(); resolve(btn.dataset.place); }));
    });
}

async function placeSharedText(text) {
    if (!text) return;
    const editor = els.editor;
    const hasBody = editor.textContent.replace(/\u200b/g, "").trim() || editor.querySelector("img, .dlg-editor-marker, .html-embed-block, .hr-divider");
    const place = hasBody ? await askSharedTextPlace() : "replace";
    pushHistory(true); // ↺ 로 넣기 전 글로 돌아갈 수 있게
    window.getSelection().removeAllRanges();

    const addLine = (line) => {
        const div = document.createElement("div");
        if (line) div.textContent = line;
        else div.appendChild(document.createElement("br"));
        editor.appendChild(div);
    };
    if (place === "replace") {
        editor.innerHTML = "";
        dropItemsMissingFromEditor();
    } else {
        wrapLooseEditorLines();
        while (editor.lastElementChild && isBlankParagraph(editor.lastElementChild)) editor.lastElementChild.remove();
        addLine(""); // 앞 글과 한 줄 띄운다
    }
    text.split("\n").forEach(addLine);
    if (isAutoDialogueOn() && convertEditorDialogues()) return;
    updateCanvas();
    pushHistory(true);
    showToast("공유한 글을 넣었어요");
}

// 이미 열려 있는 탭으로 글이 넘어온 경우
window.addEventListener("hashchange", () => {
    const text = takeSharedText();
    if (text) placeSharedText(text);
});
