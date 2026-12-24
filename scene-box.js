// ==========================================================================
// 본문 상자: 알림 · 폴더폰 문자 · 테이프 메모 · 메모장 · 편지 · 봉투 · 통신문 · 이메일
//
// - 본문창 위 "상자" 버튼 → 종류를 고르면 커서 자리에 들어가고, 바로 내용을 적는다.
// - 넣은 상자를 본문에서 누르면 다시 고칠 수 있다.
// - 내용은 상자 자신의 data-scene에 적어 두고 모양은 거기서 그린다.
//   → 되돌리기 · 새로고침 · 저장이 본문 HTML을 그대로 쓰므로 따로 관리할 것이 없다.
// - 대사탭의 "상자" 방식도 같은 모양을 쓴다 (맨 아래 "대사를 상자로").
// - .html-embed-block을 같이 달아서, 본문을 정리하는 코드가 속을 건드리지 않는다.
// ==========================================================================
(function () {
    const PRETENDARD = "'Pretendard', sans-serif";
    const MYUNGJO = "'ChosunIlboMyungjo', serif";
    const BODY = "본문";

    // [저장 이름, 칸 이름, 처음 값]
    const TYPES = {
        alert: {
            name: "알림", font: PRETENDARD, size: 13, width: 100, paper: "#eef0f2", ink: "#1c1c1e", line: "#2b2d30", lineLabel: "아이콘색",
            fields: [["who", "이름", "이름"], ["when", "시간", "지금"], ["text", BODY, "메시지 내용"]],
        },
        flip: {
            name: "폴더폰", font: "'Mona12', 'WenQuanYiZenHei', sans-serif", size: 12, width: 100, paper: "#ffffff", ink: "#1c1c1e", line: "#1c1c1e", lineLabel: "테두리색",
            fields: [["title", "제목 줄", "받은 문자 1/1"], ["when", "시간", "03:02"], ["who", "보낸 사람", "이름"], ["text", BODY, "문자 내용"], ["foot", "아래 버튼", "답장 / 확인 / 닫기"]],
        },
        tape: {
            name: "테이프 메모", font: PRETENDARD, size: 14, width: 70, paper: "#f3f1ea", ink: "#1c1c1e", line: "#d5d8da", lineLabel: "테이프색",
            fields: [["text", BODY, "메모 내용"], ["from", "이름", "이름"]],
        },
        notes: {
            name: "메모장", font: PRETENDARD, size: 14, width: 100, paper: "#ffffff", ink: "#1c1c1e", line: "#d29a1c", lineLabel: "포인트색",
            fields: [["nav", "위 왼쪽", "메모"], ["done", "위 오른쪽", "완료"], ["when", "날짜", "3월 2일 오전 3:02"], ["title", "제목", "메모 제목"], ["text", BODY, "메모 내용"]],
        },
        letter: {
            name: "편지지", font: MYUNGJO, size: 14, width: 100, paper: "#ffffff", ink: "#1c1c1e", line: "#d5d0c4", lineLabel: "줄 · 테두리색",
            fields: [["to", "받는 사람", "너에게"], ["text", BODY, "편지 내용"], ["from", "보내는 사람", "내가"]],
        },
        envelope: {
            name: "봉투", font: MYUNGJO, size: 14, width: 100, paper: "#f6f4ee", ink: "#1c1c1e", line: "#d0cabb", lineLabel: "줄 · 테두리색",
            fields: [["text", BODY, "봉투에 적을 말"], ["from", "보내는 사람", "이름"], ["to", "받는 사람", "이름"], ["stamp", "우표 글자", "03.02"]],
        },
        report: {
            name: "통신문", font: "'JetBrains Mono', 'Pretendard', sans-serif", size: 12, width: 100, paper: "#ffffff", ink: "#1c1c1e", line: "#1c1c1e", lineLabel: "선 색",
            fields: [["from", "FROM", "발신"], ["to", "TO", "수신"], ["when", "TIME", "1900"], ["text", BODY, "통신 내용"], ["foot", "아래 왼쪽", "NO. 01"], ["page", "아래 오른쪽", "PAGE 1 / 1"]],
        },
        mail: {
            name: "이메일", font: PRETENDARD, size: 14, width: 100, paper: "#ffffff", ink: "#1c1c1e", line: "#d9dcdf", lineLabel: "테두리색",
            fields: [["title", "제목", "메일 제목"], ["from", "보낸 사람", "이름"], ["to", "받는 사람", "이름"], ["when", "날짜", "3월 2일 오전 3:02"], ["text", BODY, "메일 내용"]],
        },
    };
    const STYLE_KEYS = ["font", "size", "width", "paper", "ink", "line"];
    const LAST_KEY = "cameliaSceneBoxLast"; // 종류마다 마지막으로 쓴 이름 · 색 · 글꼴 (본문은 기억하지 않는다)

    // ---- 데이터 ----
    function defaultData(type) {
        const def = TYPES[type];
        const data = { type };
        def.fields.forEach(([key, , value]) => { data[key] = value; });
        STYLE_KEYS.forEach((key) => { data[key] = def[key]; });
        return data;
    }
    function readLast() {
        try { return JSON.parse(localStorage.getItem(LAST_KEY)) || {}; } catch (e) { return {}; }
    }
    function newData(type) {
        const data = defaultData(type);
        const last = readLast()[type] || {};
        Object.keys(data).forEach((key) => { if (key !== "text" && last[key] !== undefined) data[key] = last[key]; });
        return data;
    }
    function rememberLast(data) {
        const all = readLast();
        all[data.type] = Object.assign({}, data);
        delete all[data.type].text;
        try { localStorage.setItem(LAST_KEY, JSON.stringify(all)); } catch (e) { /* 저장 공간이 없으면 기억만 못 할 뿐이다 */ }
    }
    function readBox(box) {
        try {
            const data = JSON.parse(box.dataset.scene);
            return TYPES[data.type] ? Object.assign(defaultData(data.type), data) : null;
        } catch (e) { return null; }
    }
    const writeBox = (box, data) => { box.dataset.scene = JSON.stringify(data); };

    // ---- 그리기 ----
    // ⚠️ 본문에 white-space:pre-wrap이 걸려 있으므로 태그 사이에 공백 · 줄바꿈을 넣지 않는다.
    // ⚠️ svg에는 style을 주지 않는다 (저장할 때 그림으로 바뀌면서 크기가 어긋난다). 크기는 style.css의 .scene-box svg가 정한다.
    const num = (value, fallback, min, max) => Math.min(max, Math.max(min, parseFloat(value) || fallback));

    // ~~글자~~ → 취소선, ||글자|| → 검은 막대. 여러 줄에 걸쳐도 저장본에서 네모 하나로 뭉치지 않게 글자마다 칠한다.
    function richText(value, ink) {
        return String(value || "").split(/\|\|([\s\S]+?)\|\|/).map((part, i) => {
            if (i % 2 === 0) return escapeHtml(part).replace(/~~([\s\S]+?)~~/g, "<s>$1</s>");
            return Array.from(part).map((ch) => ch === "\n" ? "\n"
                : `<i style="display:inline-block;font-style:normal;height:1.2em;line-height:1.2em;vertical-align:-0.09em;margin-right:-0.6px;padding-right:0.6px;background-color:${ink};color:${ink};">${ch === " " ? "&nbsp;" : escapeHtml(ch)}</i>`).join("");
        }).join("");
    }

    // 배경색 위에 글자색을 옅게 섞은 색 (투명도를 쓰면 저장본에서 겹친 부분이 달라진다)
    function mix(ink, paper, amount) {
        const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
        const a = rgb(ink), b = rgb(paper);
        return `rgb(${a.map((v, i) => Math.round(v * amount + b[i] * (1 - amount))).join(",")})`;
    }

    // 줄 높이 lh인 첫 줄에서 글자가 실제로 시작하는 높이(px). 줄 위쪽 여백은 폰트 · 행간마다 달라서 재서 쓴다.
    const inkCanvas = document.createElement("canvas").getContext("2d");
    const baselines = new Map();
    function inkTop(sample, font, size, weight, lh) {
        inkCanvas.font = `${weight} 400px ${font}`; // 작은 크기로 재면 글자 높이가 정수로 올림되어 1px까지 틀린다
        const m = inkCanvas.measureText(sample || "가");
        const ink = m.actualBoundingBoxAscent * size / 400;
        if (!(ink > 0)) return 0;
        // 글자 밑선 위치는 브라우저마다 반올림이 달라서 화면 밖에 한 줄 놓고 잰다 (폰트가 늦게 뜨면 폭이 달라져 다시 잰다)
        const key = [font, size, weight, lh, m.fontBoundingBoxAscent, inkCanvas.measureText("가A1").width].join("|");
        if (!baselines.has(key)) {
            const probe = document.createElement("div");
            probe.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;font-family:${font};font-size:${size}px;font-weight:${weight};line-height:${lh}px;`;
            probe.innerHTML = '가A<i style="display:inline-block;width:1px;height:0;"></i>';
            document.body.appendChild(probe);
            baselines.set(key, probe.lastChild.getBoundingClientRect().bottom - probe.getBoundingClientRect().top);
            probe.remove();
        }
        return Math.max(0, Math.round((baselines.get(key) - ink) * 4) / 4);
    }

    // extra: 대사를 상자로 그릴 때만 { html: 서식까지 입힌 대사, nameKey, nameColor, icon, align, lineHeight, spacing }
    function buildInner(d, extra = {}) {
        const size = num(d.size, TYPES[d.type].size, 8, 40);
        const lh = extra.lineHeight || Math.round(size * 1.65);
        const small = Math.max(8, Math.round(size * 0.8));
        const { paper, ink, line } = d;
        const soft = mix(ink, paper, 0.55);
        const has = (key) => String(d[key] || "").trim() !== "";
        const esc = (key) => extra.nameColor && key === extra.nameKey ? `<span style="color:${extra.nameColor};">${escapeHtml(d[key] || "")}</span>` : escapeHtml(d[key] || "");
        const text = `white-space:pre-wrap;word-break:inherit;overflow-wrap:anywhere;${extra.align ? `text-align:${extra.align};` : ""}`;
        const base = `font-family:${d.font.replace(/"/g, "'")};font-size:${size}px;line-height:${lh}px;color:${ink};letter-spacing:${extra.spacing || 0};text-indent:0;text-align:left;font-weight:400;`;
        const body = extra.html !== undefined ? extra.html : richText(d.text, ink);

        if (d.type === "alert") {
            const icon = extra.icon || `<div style="position:relative;flex:none;width:36px;height:36px;border-radius:10px;background-color:${line};"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><path d="M12.500 10h11a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H16l-4 4v-4.100a4 4 0 0 1-3.500-3.900v-5a4 4 0 0 1 4-4z" fill="${paper}"/></svg></div>`;
            const head = has("who") || has("when") ? `<div style="display:flex;justify-content:space-between;"><div style="font-weight:700;">${esc("who")}</div><div style="font-size:${small}px;color:${soft};white-space:nowrap;margin-left:10px;">${esc("when")}</div></div>` : "";
            // 사진 · 아이콘은 글이 길어져도 맨 위(이름 옆)에 두고, 사진 윗변을 첫 줄 글자의 윗변에 맞춘다.
            const first = has("who") ? String(d.who) : (extra.html !== undefined ? extra.html.replace(/<[^>]*>/g, "") : String(d.text || "")).trim().slice(0, 12);
            const drop = inkTop(first, d.font.replace(/"/g, "'"), size, has("who") ? 700 : 400, lh);
            return `<div style="${base}display:flex;align-items:flex-start;background-color:${paper};border-radius:18px;padding:12px 15px;"><div class="scene-icon" style="position:relative;flex:none;margin-top:${drop}px;">${icon}</div><div style="flex:1;min-width:0;margin-left:12px;">${head}<div style="${text}">${body}</div></div></div>`;
        }
        if (d.type === "flip") {
            const bar = `height:${lh + 4}px;line-height:${lh + 4}px;padding:0 12px;display:flex;justify-content:space-between;white-space:nowrap;`;
            const head = has("title") || has("when") ? `<div style="${bar}background-color:${line};color:${paper};"><div>${esc("title")}</div><div>${esc("when")}</div></div>` : "";
            const who = has("who") ? `<div>보낸 사람 : ${esc("who")}</div>` : "";
            const buttons = String(d.foot || "").split("/").map((x) => x.trim()).filter(Boolean);
            const foot = buttons.length ? `<div style="${bar}border-top:1px solid ${mix(line, paper, 0.25)};color:${soft};">${buttons.map((x) => `<div>${escapeHtml(x)}</div>`).join("")}</div>` : "";
            return `<div style="${base}background-color:${paper};border:1px solid ${line};padding:3px;"><div style="border:1px solid ${mix(line, paper, 0.25)};">${head}<div style="padding:9px 12px 10px;">${who}<div style="${text}">${body}</div></div>${foot}</div></div>`;
        }
        if (d.type === "tape") {
            const sign = has("from") ? `<div style="text-align:right;font-size:${small}px;color:${soft};margin-top:4px;">— ${esc("from")}</div>` : "";
            return `<div style="${base}position:relative;background-color:${paper};margin-top:11px;padding:26px 24px 18px;"><div style="position:absolute;left:50%;top:-11px;width:90px;height:22px;margin-left:-45px;background-color:${line};opacity:0.85;"></div><div style="${text}">${body}</div>${sign}</div>`;
        }
        if (d.type === "notes") {
            const edge = mix(ink, paper, 0.14);
            const bar = lh + 14;
            const arrow = Math.round(size * 0.9);
            const nav = has("nav") ? `<div style="display:flex;align-items:center;"><div style="position:relative;flex:none;width:${Math.round(arrow * 0.6)}px;height:${arrow}px;margin-right:6px;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 20"><path d="M10 2L2 10L10 18" fill="none" stroke="${line}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div>${esc("nav")}</div></div>` : "<div></div>";
            const top = has("nav") || has("done") ? `<div style="display:flex;justify-content:space-between;height:${bar}px;line-height:${bar}px;padding:0 16px;border-bottom:1px solid ${edge};color:${line};white-space:nowrap;">${nav}<div style="font-weight:700;">${esc("done")}</div></div>` : "";
            const when = has("when") ? `<div style="text-align:center;font-size:${small}px;color:${soft};margin-bottom:8px;">${esc("when")}</div>` : "";
            const title = has("title") ? `<div style="font-weight:700;font-size:${Math.round(size * 1.3)}px;line-height:${Math.round(size * 1.9)}px;margin-bottom:4px;">${esc("title")}</div>` : "";
            return `<div style="${base}background-color:${paper};border:1px solid ${edge};border-radius:16px;">${top}<div style="padding:12px 20px 20px;">${when}${title}<div style="${text}">${body}</div></div></div>`;
        }
        if (d.type === "letter") {
            const row = lh + 5;
            // 줄은 글이 몇 줄이 될지 모르므로 넉넉히 깔고 넘치는 만큼 잘라낸다
            const rows = Math.min(400, String(d.text || "").split("\n").reduce((sum, p) => sum + 1 + Math.ceil((p.length * size) / 120), 0));
            const rules = Array.from({ length: rows }, (_, i) => `<div style="position:absolute;left:0;right:0;top:${(i + 1) * row - 1}px;height:1px;background-color:${mix(line, paper, 0.7)};"></div>`).join("");
            const to = has("to") ? `<div style="margin-bottom:5px;">${esc("to")}</div>` : "";
            const from = has("from") ? `<div style="text-align:right;margin-top:8px;">${esc("from")}</div>` : "";
            return `<div style="${base}background-color:${paper};border:1px solid ${line};padding:4px;"><div style="border:1px solid ${line};padding:20px 28px;">${to}<div style="position:relative;overflow:hidden;line-height:${row}px;">${rules}<div style="position:relative;${text}">${body}</div></div>${from}</div></div>`;
        }
        if (d.type === "envelope") {
            const flap = `<div style="position:absolute;left:0;right:0;top:0;height:42px;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 42" preserveAspectRatio="none"><path d="M0 0L50 41L100 0" fill="none" stroke="${line}" stroke-width="1" vector-effect="non-scaling-stroke"/></svg></div>`;
            const stamp = has("stamp") || extra.stamp ? `<div style="position:absolute;right:24px;top:54px;width:42px;height:50px;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 42 50"><path d="M1 1H41V49H1Z" fill="none" stroke="${line}" stroke-width="2" stroke-dasharray="2 2"/><path d="M5 5H37V45H5Z" fill="${ink}"/></svg><div style="position:absolute;left:5px;right:5px;top:5px;height:40px;line-height:40px;overflow:hidden;text-align:center;font-family:${PRETENDARD};font-size:9px;color:${paper};white-space:nowrap;">${esc("stamp")}</div></div>` : "";
            const people = [["from", "보내는 사람"], ["to", "받는 사람"]].filter(([key]) => has(key));
            const labelWidth = Math.round(small * 6.2);
            const address = people.length ? `<div style="border-top:1px solid ${line};margin-top:14px;padding-top:9px;font-size:${small + 1}px;line-height:${Math.round((small + 1) * 1.55)}px;color:${soft};">${people.map(([key, label]) => `<div style="display:flex;"><div style="flex:none;width:${labelWidth}px;">${label}</div><div>${esc(key)}</div></div>`).join("")}</div>` : "";
            return `<div style="${base}position:relative;background-color:${paper};border:1px solid ${line};padding:54px 28px 20px;">${flap}${stamp}<div style="min-height:${stamp ? 50 : 0}px;margin-right:${stamp ? 58 : 0}px;${text}">${body}</div>${address}</div>`;
        }
        if (d.type === "report") {
            const cells = [["from", "FROM"], ["to", "TO"], ["when", "TIME"]].filter(([key]) => has(key));
            const label = Math.max(8, Math.round(size * 0.75));
            const head = cells.length ? `<div style="display:flex;border-bottom:1px solid ${line};">${cells.map(([key, name], i) => `<div style="flex:${key === "when" ? "0 0 23%" : "1 1 0"};min-width:0;box-sizing:border-box;padding:5px 10px;${i ? `border-left:1px solid ${line};` : ""}"><div style="font-size:${label}px;line-height:${label + 4}px;color:${soft};">${name}</div><div style="overflow-wrap:anywhere;">${esc(key)}</div></div>`).join("")}</div>` : "";
            const foot = has("foot") || has("page") ? `<div style="display:flex;justify-content:space-between;border-top:1px solid ${line};padding:0 10px;height:${label + 12}px;line-height:${label + 12}px;font-size:${label}px;color:${soft};white-space:nowrap;"><div>${esc("foot")}</div><div>${esc("page")}</div></div>` : "";
            return `<div style="${base}background-color:${paper};border:1px solid ${line};">${head}<div style="padding:12px 10px;${text}">${body}</div>${foot}</div>`;
        }
        // mail
        const rows = [["from", "보낸 사람"], ["to", "받는 사람"], ["when", "날짜"]].filter(([key]) => has(key));
        const meta = Math.max(8, Math.round(size * 0.86));
        const title = has("title") ? `<div style="font-weight:700;font-size:${size + 1}px;">${esc("title")}</div>` : "";
        const info = rows.map(([key, label]) => `<div style="display:flex;font-size:${meta}px;line-height:${Math.round(meta * 1.7)}px;"><div style="flex:none;width:${Math.round(meta * 5.4)}px;color:${soft};">${label}</div><div>${esc(key)}</div></div>`).join("");
        const top = title || info ? `<div style="border-bottom:1px solid ${line};padding-bottom:9px;margin-bottom:11px;">${title}${info}</div>` : "";
        return `<div style="${base}background-color:${paper};border:1px solid ${line};border-radius:10px;padding:13px 18px 15px;">${top}<div style="${text}">${body}</div></div>`;
    }

    function drawBox(box) {
        const data = readBox(box);
        if (!data) return;
        const width = num(data.width, 100, 30, 100);
        // 위아래 간격은 padding으로 준다 (margin-bottom은 문단 간격 설정이 덮어쓴다)
        box.setAttribute("style", `box-sizing:border-box;width:${width}%;margin-left:auto;margin-right:auto;padding:12px 0;text-indent:0;`);
        box.innerHTML = buildInner(data);
        box.__drawn = box.innerHTML; // 브라우저가 다듬은 뒤의 글로 적어 둬야 다음에 비교할 수 있다
        box.__scene = box.dataset.scene;
    }

    // updateCanvas가 부른다. 되돌리기 · 새로고침으로 새로 생긴 상자나 "지우기"로 모양이 풀린 상자만 다시 그린다.
    window.refreshSceneBoxes = function () {
        els.editor.querySelectorAll(".scene-box").forEach((box) => {
            box.contentEditable = "false";
            if (box.__drawn !== box.innerHTML || box.__scene !== box.dataset.scene) drawBox(box);
        });
        if (!panel.hidden && currentId) {
            const box = currentBox();
            if (!box) closePanel();
            else if (box.dataset.scene !== shownScene) renderForm();
        }
    };

    // ---- 본문에 넣기 ----
    const BLOCKS = '[contenteditable="false"], img';
    let insertAt = null; // [시작 노드, 위치, 끝 노드, 위치]
    let currentId = null;
    let shownScene = "";
    const currentBox = () => currentId && els.editor.querySelector(`.scene-box[data-scene-id="${currentId}"]`);
    const isEmpty = (el) => !el.textContent.replace(/[\s\u200b]/g, "") && !el.querySelector(BLOCKS);
    function topLevel(node) {
        while (node && node.parentNode !== els.editor) node = node.parentNode;
        return node;
    }

    // 문단은 줄바꿈으로 바꿔서 글만 꺼낸다
    function plainText(fragment) {
        const holder = document.createElement("div");
        holder.appendChild(fragment);
        wrapLooseEditorLines(holder);
        return Array.from(holder.children, (el) => {
            el.querySelectorAll("br").forEach((br) => { if (br.nextSibling) br.replaceWith("\n"); else br.remove(); });
            return el.textContent.replace(/\u200b/g, "");
        }).join("\n").trim();
    }

    function insertBox(type) {
        const editor = els.editor;
        const data = newData(type);
        const box = document.createElement("div");
        box.className = "html-embed-block scene-box";
        box.contentEditable = "false";
        box.dataset.sceneId = uid();
        pushHistory(true);

        let at = insertAt && editor.contains(insertAt[0]) && editor.contains(insertAt[2]) ? insertAt.slice() : null;
        insertAt = null;
        // 편집창 바로 안을 가리키는 위치는 줄을 감싸면 어긋나므로 이웃한 줄로 바꿔 둔다
        let before = null;
        if (at && (at[0] === editor || at[2] === editor)) {
            before = editor.childNodes[at[3]] || null;
            const whole = at[0] !== at[2] || at[1] !== at[3];
            if (whole) {
                const r = document.createRange();
                r.setStart(at[0], at[1]);
                r.setEnd(at[2], at[3]);
                const texts = [];
                const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
                while (walker.nextNode()) if (r.intersectsNode(walker.currentNode)) texts.push(walker.currentNode);
                at = texts.length ? [at[0] === editor ? texts[0] : at[0], at[0] === editor ? 0 : at[1], at[2] === editor ? texts[texts.length - 1] : at[2], at[2] === editor ? texts[texts.length - 1].length : at[3]] : null;
            } else at = null;
        }
        wrapLooseEditorLines();

        if (!at) {
            const next = before && topLevel(before);
            if (next && isEmpty(next)) next.replaceWith(box);
            else if (next) next.before(box);
            else {
                const last = editor.lastElementChild;
                if (last && isEmpty(last)) last.replaceWith(box);
                else editor.appendChild(box);
            }
        } else {
            const range = document.createRange();
            range.setStart(at[0], at[1]);
            range.setEnd(at[2], at[3]);
            const first = topLevel(range.startContainer);
            const last = topLevel(range.endContainer);
            const picked = range.cloneContents();
            if (!range.collapsed && !picked.querySelector(BLOCKS) && !first.matches(BLOCKS) && !last.matches(BLOCKS) && picked.textContent.trim()) {
                // 선택한 글이 있으면 그 글이 상자 안으로 들어간다
                data.text = plainText(picked);
                range.deleteContents();
                range.setStart(at[0], at[1]);
                range.collapse(true);
            } else range.collapse(false);
            const line = topLevel(range.startContainer);
            if (line.matches(BLOCKS)) line.after(box);
            else {
                const tail = line.cloneNode(false);
                const rest = document.createRange();
                rest.setStart(range.startContainer, range.startOffset);
                rest.setEnd(line, line.childNodes.length);
                tail.appendChild(rest.extractContents());
                line.after(box);
                if (!isEmpty(tail)) box.after(tail);
                if (isEmpty(line)) line.remove();
                if (last !== line && last.parentNode && isEmpty(last)) last.remove();
            }
        }
        writeBox(box, data);
        drawBox(box);
        // 상자 아래에 이어서 쓸 줄이 없으면 하나 만든다
        if (!box.nextElementSibling || box.nextElementSibling.matches(BLOCKS)) {
            const blank = document.createElement("div");
            blank.appendChild(document.createElement("br"));
            box.after(blank);
        }
        currentId = box.dataset.sceneId;
        updateCanvas();
        pushHistory(true);
        renderForm();
    }

    // ---- 고치는 창 ----
    const button = document.getElementById("btnSceneBox");
    const panel = document.getElementById("sceneBoxPanel");
    const typeList = document.getElementById("sceneBoxTypes");
    const form = document.getElementById("sceneBoxForm");
    const hint = document.getElementById("sceneBoxHint");
    const outline = document.createElement("style");
    document.head.appendChild(outline);

    function commit(change, immediate) {
        const box = currentBox();
        const data = box && readBox(box);
        if (!data) return;
        change(data);
        writeBox(box, data);
        drawBox(box);
        shownScene = box.dataset.scene;
        rememberLast(data);
        updateCanvas();
        pushHistory(immediate);
    }

    function typeChip(key, onClick) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "scene-type";
        chip.dataset.type = key;
        const thumb = document.createElement("span");
        thumb.className = "scene-type-thumb";
        const inner = document.createElement("span");
        inner.className = "scene-box";
        inner.innerHTML = buildInner(defaultData(key));
        thumb.appendChild(inner);
        const name = document.createElement("span");
        name.className = "scene-type-name";
        name.textContent = TYPES[key].name;
        chip.append(thumb, name);
        chip.addEventListener("click", onClick);
        return chip;
    }

    function renderTypes(type) {
        if (!typeList.childElementCount) Object.keys(TYPES).forEach((key) => {
            typeList.appendChild(typeChip(key, () => {
                const box = currentBox();
                if (!box) { insertBox(key); return; }
                // 이미 넣은 상자는 적어 둔 글을 그대로 두고 모양만 바꾼다
                commit((data) => {
                    if (data.type === key) return;
                    const old = defaultData(data.type);
                    const next = newData(key);
                    TYPES[key].fields.forEach(([k]) => { if (data[k] !== undefined && data[k] !== old[k]) next[k] = data[k]; });
                    Object.keys(data).forEach((k) => delete data[k]);
                    Object.assign(data, next);
                }, true);
                renderForm();
            }));
        });
        typeList.querySelectorAll(".scene-type").forEach((chip) => chip.classList.toggle("active", chip.dataset.type === type));
        const active = typeList.querySelector(".active");
        if (active) typeList.scrollLeft = active.offsetLeft - typeList.offsetLeft - (typeList.clientWidth - active.offsetWidth) / 2;
    }

    function field(label, input, wide) {
        const row = document.createElement("label");
        row.className = "scene-field" + (wide ? " wide" : "");
        const name = document.createElement("span");
        name.textContent = label;
        row.append(name, input);
        return row;
    }
    function smallButton(text, onClick, extra) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "scene-btn" + (extra ? ` ${extra}` : "");
        b.textContent = text;
        b.addEventListener("click", onClick);
        return b;
    }

    function renderForm() {
        const box = currentBox();
        const data = box && readBox(box);
        renderTypes(data ? data.type : null);
        form.textContent = "";
        form.hidden = !data;
        hint.hidden = !!data;
        outline.textContent = data ? `#textEditor .scene-box[data-scene-id="${currentId}"]{outline:1.5px dashed var(--accent-color);outline-offset:3px;}` : "";
        shownScene = data ? box.dataset.scene : "";
        if (!data) return;
        const def = TYPES[data.type];

        def.fields.forEach(([key, label, first]) => {
            const multi = key === "text";
            const input = document.createElement(multi ? "textarea" : "input");
            if (multi) input.rows = 3; else input.type = "text";
            input.value = data[key] || "";
            input.dataset.key = key;
            input.placeholder = "비우면 안 보여요";
            // 처음 들어 있던 예시 글은 누르면 통째로 선택돼서 바로 덮어쓸 수 있다
            input.addEventListener("focus", () => { if (input.value === first) setTimeout(() => input.select(), 0); });
            input.addEventListener("input", () => commit((d) => { d[key] = input.value; }));
            form.appendChild(field(label, input, multi));
            if (!multi) return;
            // 고른 글자를 기호로 감싼다. 이미 감싼 것을 기호까지 골라 누르면 푼다.
            const wrapButton = (text, mark) => {
                const b = smallButton(text, () => {
                    const { selectionStart: s, selectionEnd: e, value } = input;
                    if (s === e) { showToast("내용 칸에서 글자를 먼저 선택해 주세요."); return; }
                    const part = value.slice(s, e);
                    const wrapped = part.length > 4 && part.startsWith(mark) && part.endsWith(mark);
                    const next = wrapped ? part.slice(2, -2) : mark + part.split(mark).join("") + mark;
                    input.value = value.slice(0, s) + next + value.slice(e);
                    input.setSelectionRange(s, s + next.length);
                    commit((d) => { d[key] = input.value; }, true);
                });
                b.addEventListener("pointerdown", (e) => e.preventDefault()); // 누르는 동안 글자 선택이 풀리지 않게
                return b;
            };
            const row = document.createElement("div");
            row.className = "scene-row wide";
            row.append(wrapButton("고른 글자 검게 가리기", "||"), wrapButton("고른 글자 취소선", "~~"));
            form.appendChild(row);
        });

        const font = document.createElement("select");
        font.add(new Option("기본", def.font));
        document.querySelectorAll("#selFontFamily option:not([disabled])").forEach((o) => { if (o.value !== def.font) font.add(new Option(o.textContent, o.value)); });
        font.value = data.font;
        font.addEventListener("change", () => commit((d) => { d.font = font.value; }, true));
        form.appendChild(field("글꼴", font, true));

        [["size", "글자 크기", 8, 40], ["width", "너비 (%)", 30, 100]].forEach(([key, label, min, max]) => {
            const input = document.createElement("input");
            Object.assign(input, { type: "number", inputMode: "numeric", min, max, value: data[key] });
            input.dataset.key = key;
            input.addEventListener("input", () => { if (parseFloat(input.value) >= min) commit((d) => { d[key] = num(input.value, def[key], min, max); }); });
            input.addEventListener("change", () => { input.value = readBox(currentBox())[key]; });
            form.appendChild(field(label, input));
        });

        const colors = document.createElement("div");
        colors.className = "scene-colors wide";
        [["paper", "바탕색"], ["ink", "글자색"], ["line", def.lineLabel]].forEach(([key, label]) => {
            const input = document.createElement("input");
            input.type = "color";
            input.value = data[key];
            input.dataset.key = key;
            input.addEventListener("input", () => commit((d) => { d[key] = input.value; }));
            colors.appendChild(field(label, input));
        });
        form.appendChild(colors);

        const move = (down) => {
            const target = currentBox();
            const other = down ? target.nextElementSibling : target.previousElementSibling;
            if (!other) return;
            if (down) other.after(target); else other.before(target);
            updateCanvas();
            pushHistory(true);
        };
        const actions = document.createElement("div");
        actions.className = "scene-row wide";
        actions.append(
            smallButton("▲ 위로", () => move(false)),
            smallButton("▼ 아래로", () => move(true)),
            smallButton("처음 색 · 글꼴로", () => {
                commit((d) => STYLE_KEYS.forEach((key) => { d[key] = def[key]; }), true);
                renderForm();
            }),
            smallButton("상자 지우기", () => {
                currentBox().remove();
                closePanel();
                updateCanvas();
                pushHistory(true);
            }, "danger"),
        );
        form.appendChild(actions);
    }

    function openPanel(box) {
        currentId = box ? box.dataset.sceneId : null;
        panel.hidden = false;
        button.classList.add("active");
        renderForm();
        panel.scrollIntoView({ block: "nearest" });
    }
    function closePanel() {
        currentId = null;
        insertAt = null;
        panel.hidden = true;
        button.classList.remove("active");
        outline.textContent = "";
    }

    button.addEventListener("click", () => {
        if (!panel.hidden) { closePanel(); return; }
        const saved = toolbarSavedRange && els.editor.contains(toolbarSavedRange.commonAncestorContainer) ? toolbarSavedRange : null;
        const now = currentEditorRange();
        const range = now && !now.collapsed ? now : saved || now;
        toolbarSavedRange = null;
        const tapped = tappedDialogueId && (!range || range.collapsed) && els.editor.querySelector(`.dlg-editor-marker[data-line-id="${tappedDialogueId}"]`);
        openPanel(null);
        insertAt = tapped ? [tapped, 0, tapped, 0] : range ? [range.startContainer, range.startOffset, range.endContainer, range.endOffset] : null;
    });
    document.getElementById("btnSceneBoxClose").addEventListener("click", closePanel);
    els.editor.addEventListener("click", (e) => {
        const box = e.target.closest?.(".scene-box");
        if (box) openPanel(box);
        else if (!panel.hidden && currentId) closePanel();
        else if (!panel.hidden) {
            const range = currentEditorRange(); // 모양을 고르기 전이면 넣을 자리만 바꾼다
            if (range) insertAt = [range.startContainer, range.startOffset, range.endContainer, range.endOffset];
        }
    });

    // ==== 대사를 상자로 (대사탭 → 표시 방식 → 상자) ====
    // 대사 하나가 상자 하나가 된다. 여기서는 모양과 색만 고르고, 글씨는 폰트탭의 본문 설정을 그대로 따른다.
    // 글자 꾸미기는 다른 표시 방식과 똑같이 본문 위 버튼으로 한다 (dialogue-format.js).
    const NAME_KEY = { alert: "who", flip: "who", tape: "from", notes: "title", letter: "from", envelope: "from", report: "from", mail: "from" };
    const store = document.getElementById("dlgScene");
    const dlgTypes = document.getElementById("dlgSceneTypes");
    const dialogueType = () => TYPES[store.value] ? store.value : "alert";

    // 직접 고른 색만 모양별로 적어 둔다: { alert: { paper: "#…" }, … }. 안 고른 색은 본문 글자색에 맞춰 정한다.
    const colorStore = document.getElementById("dlgSceneColors");
    const dlgForm = document.getElementById("dlgSceneForm");
    function pickedColors() {
        try { return JSON.parse(colorStore.value) || {}; } catch (e) { return {}; }
    }
    function dialogueColors() {
        const type = dialogueType();
        const picked = pickedColors()[type] || {};
        const bodyInk = els.globalTextColor.value;
        const colors = { paper: TYPES[type].paper, line: TYPES[type].line };
        // 본문 글자가 밝은 색이면(어두운 배경) 흰 상자에서는 안 보이므로 상자를 어둡게 한다
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(bodyInk.slice(i, i + 2), 16));
        if (r * 0.299 + g * 0.587 + b * 0.114 > 150) {
            colors.paper = "#1f1f21";
            if (["tape", "letter", "envelope", "mail"].includes(type)) colors.line = "#55565a";
            if (type === "alert") colors.line = "#48494d";
        }
        colors.ink = picked.ink || bodyInk;
        if (type === "flip" || type === "report") colors.line = colors.ink;
        return Object.assign(colors, picked);
    }

    // 둘이서만 말하고 있으면 "받는 사람"은 상대방이다
    function partnerName(line) {
        const ids = [...new Set(dialogueLines.map((l) => l.charId))].filter((id) => id !== line.charId);
        const other = ids.length === 1 && characters.find((c) => c.id === ids[0]);
        return other ? other.name : "";
    }

    window.buildDialogueScene = function (line, c, { showName, nameColor, plain, html }) {
        const type = dialogueType();
        const d = defaultData(type);
        const nameKey = NAME_KEY[type];
        d[nameKey] = showName ? c.name : "";
        d.text = plain;
        if ("to" in d) d.to = partnerName(line);
        if ("when" in d) d.when = line.when || "";
        if (type === "mail") d.title = "";
        if (type === "envelope") d.stamp = "";
        if (type === "report") {
            const at = dialogueLines.indexOf(line) + 1;
            d.foot = `NO. ${String(at).padStart(2, "0")}`;
            d.page = `PAGE ${at} / ${dialogueLines.length}`;
        }

        d.font = els.fontSelect.value;
        d.size = parseFloat(els.fontSize.value) || 14;
        Object.assign(d, dialogueColors());

        const icon = type === "alert" && c.avatarData
            ? `<i style="display:block;flex:none;width:36px;height:36px;border-radius:10px;background-size:cover;background-position:center;background-image:url(${getAvatarThumb(c.avatarData)});"></i>` : "";
        const inner = buildInner(d, {
            html, nameKey, nameColor, icon, align: line.align || els.alignH.value, stamp: type === "envelope",
            lineHeight: parseFloat(els.lineHeight.value) || 18,
            spacing: `${parseFloat(els.letterSpacing.value) || 0}px`,
        });
        return `<div class="dlg-scene" style="box-sizing:border-box;width:${d.width}%;margin:0 auto;padding:5px 0;text-indent:0;white-space:normal;">${inner}</div>`;
    };
    window.dialogueSceneHasTime = () => TYPES[dialogueType()].fields.some(([key]) => key === "when");

    function syncSceneColors() {
        const colors = dialogueColors();
        const labels = { paper: "바탕색", ink: "글자색", line: TYPES[dialogueType()].lineLabel };
        dlgForm.querySelectorAll("input[data-key]").forEach((input) => {
            const { key } = input.dataset;
            if (input.value !== colors[key]) input.value = colors[key];
            // 색 칸은 script.js가 동그라미로 한 번 더 감싸므로 바로 위 부모가 이름표를 가진 칸이 아닐 수 있다
            input.closest(".scene-field").firstElementChild.textContent = labels[key];
        });
    }
    // 본문 글자색을 바꾸면 안 고른 색도 따라 바뀐다
    els.globalTextColor.addEventListener("input", () => { if (dlgForm.childElementCount) syncSceneColors(); });

    window.renderDialogueSceneTypes = function () {
        if (!dlgTypes.childElementCount) Object.keys(TYPES).forEach((key) => {
            dlgTypes.appendChild(typeChip(key, () => { store.value = key; syncDialogueModeUI(); }));
        });
        dlgTypes.querySelectorAll(".scene-type").forEach((chip) => chip.classList.toggle("active", chip.dataset.type === dialogueType()));
        if (!dlgForm.childElementCount) {
            const colors = document.createElement("div");
            colors.className = "scene-colors wide";
            ["paper", "ink", "line"].forEach((key) => {
                const input = document.createElement("input");
                input.type = "color";
                input.dataset.key = key;
                input.addEventListener("input", () => {
                    const all = pickedColors();
                    all[dialogueType()] = Object.assign({}, all[dialogueType()], { [key]: input.value });
                    colorStore.value = JSON.stringify(all);
                    syncSceneColors();
                    updateCanvas();
                });
                colors.appendChild(field("", input));
            });
            dlgForm.appendChild(colors);
            const row = document.createElement("div");
            row.className = "scene-row wide";
            row.appendChild(smallButton("처음 색으로", () => {
                const all = pickedColors();
                delete all[dialogueType()];
                colorStore.value = JSON.stringify(all);
                syncSceneColors();
                updateCanvas();
            }));
            dlgForm.appendChild(row);
        }
        syncSceneColors();
    };

    refreshSceneBoxes();
    if (document.getElementById("dialogueMode").value === "scene") syncDialogueModeUI();
})();
