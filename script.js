const els = {
    editor: document.getElementById("textEditor"),
    titleInput: document.getElementById("titleInput"),
    creatorInput: document.getElementById("creatorInput"),
    ratioSelect: document.getElementById("ratioSelect"),
    canvasWidth: document.getElementById("canvasWidth"),
    paddingTop: document.getElementById("paddingTop"),
    paddingBottom: document.getElementById("paddingBottom"),
    paddingLeft: document.getElementById("paddingLeft"),
    paddingRight: document.getElementById("paddingRight"),
    dlgNameSuffix: document.getElementById("dlgNameSuffix"),
    dlgQuoteStyle: document.getElementById("dlgQuoteStyle"),
    dlgShowAvatar: document.getElementById("dlgShowAvatar"),
    dlgShowName: document.getElementById("dlgShowName"),
    dlgShowTranslation: document.getElementById("dlgShowTranslation"),
    dlgAvatarShape: document.getElementById("dlgAvatarShape"),
    dlgAvatarSize: document.getElementById("dlgAvatarSize"),
    dlgUseCharColor: document.getElementById("dlgUseCharColor"),
    dlgLineGap: document.getElementById("dlgLineGap"),
    dlgContinuationGap: document.getElementById("dlgContinuationGap"),
    dlgNameGap: document.getElementById("dlgNameGap"),
    bgType: document.getElementById("bgType"),
    bgColor1: document.getElementById("bgColor1"),
    gradColor1: document.getElementById("gradColor1"),
    gradColor2: document.getElementById("gradColor2"),
    gradColor3: document.getElementById("gradColor3"),
    gradientDir: document.getElementById("gradientDir"),
    globalTextColor: document.getElementById("globalTextColor"),
    subTextColor: document.getElementById("subTextColor"),
    hlColorA: document.getElementById("hlColorA"),
    hlColorB: document.getElementById("hlColorB"),
    hlColorC: document.getElementById("hlColorC"),
    quoteLineColor: document.getElementById("quoteLineColor"),
    boxQuoteColor: document.getElementById("boxQuoteColor"),
    boxQuoteWidth: document.getElementById("boxQuoteWidth"),
    dividerColor: document.getElementById("dividerColor"),
    fadeToggle: document.getElementById("fadeToggle"),
    fadeCount: document.getElementById("fadeCount"),
    indentSize: document.getElementById("indentSize"),
    indentToggle: document.getElementById("indentToggle"),
    enableQuoteColor: document.getElementById("enableQuoteColor"),
    quoteColor: document.getElementById("quoteColor"),
    enableParenColor: document.getElementById("enableParenColor"),
    parenColor: document.getElementById("parenColor"),
    fontSelect: document.getElementById("fontSelect"),
    alignH: document.getElementById("alignH"),
    wordBreak: document.getElementById("wordBreak"),
    tabs: document.querySelectorAll(".tab-btn"),
    panels: document.querySelectorAll(".tab-panel"),
    fontSize: document.getElementById("fontSize"),
    letterSpacing: document.getElementById("letterSpacing"),
    lineHeight: document.getElementById("lineHeight"),
    paraSpacing: document.getElementById("paraSpacing"),
    fontScaleX: document.getElementById("fontScaleX"),
    infoFontSize: document.getElementById("infoFontSize"),
    columnToggle: document.getElementById("columnToggle"),
    textVerticalAlign: document.getElementById("textVerticalAlign"),
    textHorizontalAnchor: document.getElementById("textHorizontalAnchor"),
    textBlockWidth: document.getElementById("textBlockWidth"),
    columnSplitIndex: document.getElementById("columnSplitIndex"),
    columnGap: document.getElementById("columnGap"),
    captureArea: document.getElementById("captureArea"),
    headingTitleInput: document.getElementById("headingTitleInput"),
    headingSubtitleInput: document.getElementById("headingSubtitleInput"),
    headingTitleFont: document.getElementById("headingTitleFont"),
    headingTitleAlign: document.getElementById("headingTitleAlign"),
    headingTitleSize: document.getElementById("headingTitleSize"),
    headingTitleBold: document.getElementById("headingTitleBold"),
    headingSubtitleFont: document.getElementById("headingSubtitleFont"),
    headingSubtitleAlign: document.getElementById("headingSubtitleAlign"),
    headingSubtitleSize: document.getElementById("headingSubtitleSize"),
    headingSubtitleBold: document.getElementById("headingSubtitleBold")
};

// 캔버스 미리보기 영역(헤더)의 "내용 영역" 너비를 정확히 구한다.
// header.clientWidth 에는 header 자신의 좌우 padding이 포함돼 있어서,
// 그 값을 그대로 "사용 가능한 너비"로 쓰면 실제보다 넓게 계산되어
// 타이핑/이미지 삽입 등으로 updateCanvas()가 반복 호출될 때마다
// 캔버스가 화면 폭을 살짝 넘었다 안 넘었다 하며 스케일(=캔버스와 글자 비율)이
// 미세하게 흔들리는 원인이 된다. 반드시 padding을 뺀 "content box" 너비를 사용한다.
function getAvailableHeaderWidth(fallback) {
    const headerEl = document.querySelector(".canvas-header");
    if (!headerEl) return fallback;
    const cs = getComputedStyle(headerEl);
    const paddingL = parseFloat(cs.paddingLeft) || 0;
    const paddingR = parseFloat(cs.paddingRight) || 0;
    const inner = headerEl.clientWidth - paddingL - paddingR;
    return inner > 0 ? inner : fallback;
}

// 편집창(#textEditor)의 글꼴/크기/자간/줄간격 "그리고 실제 폭"까지
// 캔버스(미리보기)와 최대한 똑같이 맞춰서, 편집창에서 보이는 줄바꿈이
// 실제 결과물과 일치하게 만든다.
// (이게 안 맞으면 "이 글자 옆에 사진" 하고 넣어도 실제로는 다른 위치에 들어감)
//
// 글꼴 크기/자간/줄간격만 맞추는 걸로는 부족했던 이유: 캔버스는 "너비"가
// 폰(예: 520px)이나 4:5 비율 등으로 정해져 있는데, 편집창은 그냥 화면
// 가로폭에 맞춰 늘어나 있어서 한 줄에 들어가는 글자 수 자체가 달랐다.
// → 편집창의 실제 폭을 캔버스의 "내용 폭"(캔버스 너비 - 좌우 여백*2)과
//   정확히 똑같은 px 값으로 맞춘다. 캔버스가 화면보다 넓게 설정된 경우엔
//   편집창도 그만큼 넓어지고, 대신 좌우로 스크롤해서 볼 수 있게 한다
//   (억지로 화면에 우겨넣어 축소하면 그 순간 다시 줄바꿈이 달라지기 때문).
//
// 단, 아이폰 사파리는 입력창의 실제(글꼴) 크기가 16px보다 작으면 탭할 때
// 화면을 확대해버리는 문제가 있어서, 폰트 크기는 16px 밑으로 절대 내리지 않는다.
// (캔버스 글자 크기를 16px보다 작게 설정한 경우에는 편집창은 16px로 보여서
//  아주 살짝 차이가 날 수 있지만, 실무에서 그렇게 작게 쓰는 경우는 드물다)
function syncEditorTypography() {
    const editor = els.editor;
    if (!editor || !els.fontSelect) return;

    const IOS_ZOOM_SAFE_MIN = 16;
    const desiredSize = parseFloat(els.fontSize.value) || 16;
    const desiredLineHeight = parseFloat(els.lineHeight.value) || Math.round(desiredSize * 1.6);
    const desiredLetterSpacing = parseFloat(els.letterSpacing.value) || 0;
    const realSize = Math.max(IOS_ZOOM_SAFE_MIN, desiredSize);

    editor.style.fontFamily = els.fontSelect.value;
    editor.style.fontWeight = "400";
    editor.style.fontSize = `${realSize}px`;
    // 폰트 크기를 16px로 올려야 했던 만큼 줄간격/자간도 같은 비율로 늘려서
    // (편집창 안에서의) 상대적인 느낌이 캔버스와 비슷하게 유지되도록 함
    const sizeRatio = realSize / desiredSize;
    editor.style.lineHeight = `${desiredLineHeight * sizeRatio}px`;
    editor.style.letterSpacing = `${desiredLetterSpacing * sizeRatio}px`;

    // 줄바꿈 규칙 자체가 다르면 폭이 같아도 줄바꿈 위치가 달라질 수 있음
    if (els.wordBreak) editor.style.wordBreak = els.wordBreak.value;
    editor.style.whiteSpace = "pre-wrap";

    // --- 여기서부터 "폭"을 캔버스 내용 폭과 정확히 동일하게 맞춘다 ---
    const ratioMode = els.ratioSelect ? els.ratioSelect.value : "free";
    const paddingLeft = parseFloat(els.paddingLeft?.value) || 0;
    const paddingRight = parseFloat(els.paddingRight?.value) || 0;
    let canvasContentWidth;
    if (ratioMode === "free") {
        const customW = parseFloat(els.canvasWidth?.value) || 520;
        canvasContentWidth = customW - paddingLeft - paddingRight;
    } else {
        const targetWidth = Math.min(420, getAvailableHeaderWidth(420));
        canvasContentWidth = targetWidth - paddingLeft - paddingRight;
    }
    canvasContentWidth = Math.max(60, Math.round(canvasContentWidth));

    // 편집창 자체에는 캔버스에는 없는 자기만의 좌우 padding(14px씩)이 있다.
    // canvasTextWrapper 쪽 실제 텍스트 폭(=canvasContentWidth)과 편집창 안의
    // "글자가 실제로 채워지는 폭"을 똑같이 맞추려면, 편집창의 padding만큼
    // 바깥 너비를 더 늘려줘야 안쪽 텍스트 영역 폭이 정확히 일치한다.
    const editorCS = getComputedStyle(editor);
    const editorPaddingX = (parseFloat(editorCS.paddingLeft) || 0) + (parseFloat(editorCS.paddingRight) || 0);
    const editorBorderX = (parseFloat(editorCS.borderLeftWidth) || 0) + (parseFloat(editorCS.borderRightWidth) || 0);

    editor.style.width = `${canvasContentWidth + editorPaddingX + editorBorderX}px`;
    editor.style.maxWidth = "none";
    editor.style.flexShrink = "0";

    // --- 옆으로 드래그하지 않고도 화면 안에서 한 번에 보이도록,
    //     캔버스 폭에 맞춰 커진 편집창을 화면 폭에 맞게 "통째로" 축소해서 보여준다.
    //     (글자 하나하나를 억지로 줄이는 게 아니라, 사진처럼 전체를 그대로 축소하는 것이라
    //      실제 줄바꿈 위치/비율은 캔버스와 동일하게 유지됨) ---
    const scrollWrapper = document.getElementById("editorScrollX");
    if (scrollWrapper) {
        editor.style.transform = "none";
        editor.style.transformOrigin = "top left";
        const realW = editor.offsetWidth;
        const realH = editor.offsetHeight;
        const availableW = scrollWrapper.clientWidth || realW;
        const fitScale = realW > 0 ? Math.min(1, availableW / realW) : 1;

        if (fitScale < 1) {
            editor.style.transform = `scale(${fitScale})`;
            scrollWrapper.style.height = `${Math.ceil(realH * fitScale)}px`;
        } else {
            editor.style.transform = "none";
            scrollWrapper.style.height = "";
        }
    }
}

// 탭 아이콘 위 "채워짐" 점 갱신 (제목/사진 탭에 내용이 있는지 표시)
function updateDockDots() {
    const dotTitle = document.getElementById("dockDotTitle");
    if (dotTitle) {
        const filled = (els.headingTitleInput?.value.trim() || els.headingSubtitleInput?.value.trim());
        dotTitle.classList.toggle("show", !!filled);
    }
    const dotImage = document.getElementById("dockDotImage");
    if (dotImage && els.editor) {
        dotImage.classList.toggle("show", !!els.editor.querySelector(".editor-image-block"));
    }
}

function updateCanvas() {
    // 여러 장으로 저장하는 중에는 캔버스에 "지금 찍는 장"만 올라가 있다 → 끝날 때까지 다시 그리지 않는다 (pages.js)
    if (window.__pagedExporting) return;
    updateCanvasCore();
    if (typeof applySideImage === "function") applySideImage();
    // ⚠️ 글자 맞춤(fit)은 옆 사진이 레이아웃을 확정한 "다음에" 해야 한다.
    // (예전엔 코어 안에서 먼저 맞추고 옆 사진을 나중에 붙여서 비율이 어긋났음)
    if (els.ratioSelect && els.ratioSelect.value !== "free") {
        fitTextToCanvas();
        // 글자 크기가 바뀌면 옆 사진 칸 높이도 바뀌므로 한 번 더 맞춰준다.
        if (typeof applySideImage === "function") applySideImage();
    }
    if (typeof renderHalftoneLayer === "function") renderHalftoneLayer();
    if (typeof syncColorSwatches === "function") syncColorSwatches();
    if (typeof refreshHeartNumbers === "function") refreshHeartNumbers();
    scheduleRefitAfterFonts();
}

// 폰트(woff2 등)는 바꾼 "직후"엔 아직 안 불러와져서 대체 글꼴로 높이를 재게 된다.
// 폰트가 실제로 도착하면 같은 계산을 다시 해서 비율/글자 잘림을 바로잡는다.
let __fontRefitToken = 0;
function refitCanvasNow() {
    if (!els.captureArea || window.__pagedExporting) return;
    if (els.ratioSelect && els.ratioSelect.value !== "free") {
        fitTextToCanvas();
        if (typeof applySideImage === "function") applySideImage();
    }
    if (typeof renderHalftoneLayer === "function") renderHalftoneLayer();
    if (typeof applyPreviewScale === "function") applyPreviewScale();
}
function scheduleRefitAfterFonts() {
    if (!document.fonts || typeof document.fonts.load !== "function" || !els.fontSelect) return;
    const token = ++__fontRefitToken;
    const family = els.fontSelect.value;
    const weight = "400";
    const size = parseFloat(els.fontSize?.value) || 16;
    try {
        document.fonts.load(`${weight} ${size}px ${family}`, "가나다ABC abc123").then(() => {
            if (token !== __fontRefitToken) return;
            refitCanvasNow();
        }).catch(() => {});
    } catch (e) {}
}

function updateCanvasCore() {
    if (!els.captureArea) return;

    syncEditorTypography();
    updateDockDots();

    const ratio = els.ratioSelect.value;
    els.captureArea.style.width = "";
    els.captureArea.style.height = "";
    els.captureArea.style.aspectRatio = "";
    els.captureArea.style.maxWidth = "none";

    if (ratio === "free") {
        const customW = parseFloat(els.canvasWidth.value) || 520;
        els.captureArea.style.width = `${customW}px`;
        els.captureArea.style.maxWidth = "none";
        els.captureArea.style.height = "auto";
        els.captureArea.style.maxHeight = "none";
        els.captureArea.style.margin = "0 auto";
        els.captureArea.style.overflow = "hidden";
        delete els.captureArea.dataset.customWidthTarget;
        delete els.captureArea.dataset.fixedRatioW;
        delete els.captureArea.dataset.fixedRatioH;
    } else {
        const [wStr, hStr] = ratio.split(":");
        const w = parseInt(wStr), h = parseInt(hStr);
        const targetWidth = Math.min(420, getAvailableHeaderWidth(420));
        const targetHeight = Math.round((targetWidth * h) / w);
        els.captureArea.style.width = `${targetWidth}px`;
        els.captureArea.style.maxWidth = `${targetWidth}px`;
        els.captureArea.style.height = `${targetHeight}px`;
        els.captureArea.style.maxHeight = "none";
        els.captureArea.style.margin = "0 auto";
        els.captureArea.style.overflow = "hidden";
        els.captureArea.dataset.fixedRatioW = w;
        els.captureArea.dataset.fixedRatioH = h;
        delete els.captureArea.dataset.customWidthTarget;
    }

    els.captureArea.style.padding = `${els.paddingTop.value}px ${els.paddingRight.value}px ${els.paddingBottom.value}px ${els.paddingLeft.value}px`;

    const htmlBgAreaEl = document.getElementById("htmlBgArea");
    if (htmlBgAreaEl) htmlBgAreaEl.style.display = els.bgType.value === "html" ? "" : "none";
    if (els.bgType.value === "solid" || els.bgType.value === "html") {
        document.getElementById("solidColorArea").style.display = "grid";
        document.getElementById("gradientColorArea").style.display = "none";
        els.captureArea.style.background = els.bgColor1.value;
    } else {
        document.getElementById("solidColorArea").style.display = "none";
        document.getElementById("gradientColorArea").style.display = "flex";
        const gradModeActive = document.querySelector('input[name="gradMode"]:checked')?.value;
        const grad3Wrapper = document.getElementById("grad3Wrapper");
        if (gradModeActive === "3") {
            if (grad3Wrapper) grad3Wrapper.style.display = "flex";
            els.captureArea.style.background = `linear-gradient(${els.gradientDir.value}, ${els.gradColor1.value}, ${els.gradColor2.value}, ${els.gradColor3.value})`;
        } else {
            if (grad3Wrapper) grad3Wrapper.style.display = "none";
            els.captureArea.style.background = `linear-gradient(${els.gradientDir.value}, ${els.gradColor1.value}, ${els.gradColor2.value})`;
        }
    }

    syncHtmlBackground();
    renderCanvasHeading();

    const textWrapper = document.getElementById("canvasTextWrapper");
    if (textWrapper) {
        // "대사 추가"로 넣은 블록(.dlg-editor-marker)은 이제 미리보기가 아니라 실제로 캔버스에
        // 그려지는 진짜 대사 블록이다. 본문(rawHTML) 안에 그대로 살아있는 채로 캔버스에 반영되므로,
        // 여기서 매번 최신 설정(이름표시·따옴표·색상·폰트 등)에 맞춰 블록 모양부터 새로고침한 다음
        // 본문 내용을 그대로 캔버스에 옮긴다. (더 이상 대사 목록을 따로 append하지 않음 — 중복 방지)
        rebindImageBlocks();
        ensureAllDialogueMarkersExist();
        refreshAllDialogueMarkers();
        moveHighlightsToSpans();
        if (typeof refreshSceneBoxes === "function") refreshSceneBoxes(); // 문자 · 쪽지 · 편지 상자 (scene-box.js)
        // 대사 블록 위에 있는 위/아래 이동 버튼(.dlg-marker-controls)은 편집 편의용이라 실제
        // 저장/캔버스 결과물에는 나오면 안 되므로, 캔버스용 rawHTML을 만들 때는 항상 제외한다.
        stripStaleTypography(els.editor);
        let rawHTML;
        if (els.editor.querySelector(".dlg-marker-controls")) {
            const editorClone = els.editor.cloneNode(true);
            editorClone.querySelectorAll(".dlg-marker-controls").forEach((el) => el.remove());
            rawHTML = editorClone.innerHTML || "<div><br></div>";
        } else {
            rawHTML = els.editor.innerHTML || "<div><br></div>";
        }

        textWrapper.innerHTML = rawHTML;
        normalizeParagraphs(textWrapper);

        // "가득 채우기" 사진: 본문 폭(패딩 안쪽) 기준이 아니라 캔버스 좌우 끝까지 닿아야 하므로,
        // 현재 좌/우 여백값만큼 음수 마진을 줘서 캔버스에 그릴 때만 진짜로 "꽉 채워"지게 만든다.
        // (편집창 안에서는 그냥 편집창 폭 100%로만 보이고, 이 계산은 여기 캔버스 사본에만 적용됨)
        const fillPadL = parseFloat(els.paddingLeft?.value) || 0;
        const fillPadR = parseFloat(els.paddingRight?.value) || 0;
        textWrapper.querySelectorAll('.editor-image-block[data-align="fill"]').forEach((block) => {
            block.style.width = `calc(100% + ${fillPadL + fillPadR}px)`;
            block.style.marginLeft = `-${fillPadL}px`;
            block.style.marginRight = `-${fillPadR}px`;
        });

        // 자동 치환 규칙 적용: 본문(편집창)은 그대로 두고, 캔버스에 표시될 텍스트만 바꿔치기한다.
        if (replacementRules.some((r) => r.enabled !== false && r.find)) {
            const walker = document.createTreeWalker(textWrapper, NodeFilter.SHOW_TEXT);
            const textNodes = [];
            let node;
            while ((node = walker.nextNode())) textNodes.push(node);
            textNodes.forEach((n) => {
                const replaced = applyReplacementRules(n.nodeValue);
                if (replaced !== n.nodeValue) n.nodeValue = replaced;
            });
        }

        // 각주 목록을 맨 아래에 붙인다.
        if (footnotes.length > 0) {
            refreshFootnoteMarkerColors();
            const footnoteSection = document.createElement("div");
            footnoteSection.innerHTML = buildFootnoteListHTML();
            textWrapper.appendChild(footnoteSection.firstElementChild);
        }

        textWrapper.style.setProperty("--quote-line-color", els.quoteLineColor.value);
        if (els.editor) els.editor.style.setProperty("--quote-line-color", els.quoteLineColor.value);
        textWrapper.style.setProperty("--box-quote-color", els.boxQuoteColor?.value || "#000000");
        if (els.editor) els.editor.style.setProperty("--box-quote-color", els.boxQuoteColor?.value || "#000000");
        const boxQuoteW = parseFloat(els.boxQuoteWidth?.value);
        textWrapper.style.setProperty("--box-quote-width", `${isNaN(boxQuoteW) ? 2 : boxQuoteW}px`);
        if (els.editor) els.editor.style.setProperty("--box-quote-width", `${isNaN(boxQuoteW) ? 2 : boxQuoteW}px`);
        textWrapper.style.setProperty("--divider-color", els.dividerColor?.value || "#94a3b8");
        if (els.editor) els.editor.style.setProperty("--divider-color", els.dividerColor?.value || "#94a3b8");
        const dividerWidthVal = document.getElementById("dividerWidth")?.value || "1";
        const dividerStyleVal = document.getElementById("dividerStyle")?.value || "solid";
        textWrapper.style.setProperty("--divider-width", `${dividerWidthVal}px`);
        textWrapper.style.setProperty("--divider-style", dividerStyleVal);
        if (els.editor) {
            els.editor.style.setProperty("--divider-width", `${dividerWidthVal}px`);
            els.editor.style.setProperty("--divider-style", dividerStyleVal);
        }

        const indentEm = parseFloat(els.indentSize?.value);
        const indentValue = (els.indentToggle && els.indentToggle.checked) ? `${isNaN(indentEm) ? 1 : indentEm}em` : "0";
        textWrapper.style.setProperty("--indent-size", indentValue);
        textWrapper.style.textIndent = indentValue;
        if (els.editor) {
            els.editor.style.setProperty("--indent-size", indentValue);
            els.editor.style.textIndent = indentValue;
        }

        applySmartHighlighting(textWrapper);

        const canvasSpans = textWrapper.getElementsByTagName("span");
        for (let span of canvasSpans) {
            if (span.style.backgroundColor && span.style.backgroundColor !== "transparent") {
                span.style.display = "inline";
                span.style.boxDecorationBreak = "clone";
                span.style.webkitBoxDecorationBreak = "clone";
            }
        }

        textWrapper.style.fontFamily = els.fontSelect.value;
        textWrapper.style.fontWeight = "400";
        textWrapper.style.textAlign = els.alignH.value;
        textWrapper.style.whiteSpace = "pre-wrap";
        textWrapper.style.wordBreak = els.wordBreak.value;
        textWrapper.style.color = els.globalTextColor.value;
        textWrapper.style.fontSize = `${els.fontSize.value}px`;
        textWrapper.style.lineHeight = `${els.lineHeight.value}px`;
        textWrapper.style.letterSpacing = `${els.letterSpacing.value}px`;

        const scaleFactor = (parseInt(els.fontScaleX.value) || 100) / 100;
        textWrapper.style.display = "block";
        textWrapper.style.width = `${100 / scaleFactor}%`;
        textWrapper.style.transform = `scaleX(${scaleFactor})`;

        if (els.alignH.value === "center") {
            textWrapper.style.transformOrigin = "center top";
            textWrapper.style.marginLeft = `calc((100% - 100% / ${scaleFactor}) / 2)`;
        } else if (els.alignH.value === "right") {
            textWrapper.style.transformOrigin = "right top";
            textWrapper.style.marginLeft = `calc(100% - 100% / ${scaleFactor})`;
        } else {
            textWrapper.style.transformOrigin = "left top";
            textWrapper.style.marginLeft = "0";
        }

        const columnsEnabled = !!(els.columnToggle && els.columnToggle.checked);
        if (columnsEnabled) {
            const paragraphNodes = Array.from(textWrapper.children);
            if (paragraphNodes.length > 1) {
                const rawSplit = parseInt(els.columnSplitIndex?.value, 10) || 1;
                const splitIndex = Math.min(Math.max(rawSplit, 1), paragraphNodes.length - 1);

                const col1 = document.createElement("div");
                col1.className = "canvas-column";
                const col2 = document.createElement("div");
                col2.className = "canvas-column";

                paragraphNodes.forEach((p, idx) => {
                    (idx < splitIndex ? col1 : col2).appendChild(p);
                });

                textWrapper.innerHTML = "";
                textWrapper.appendChild(col1);
                textWrapper.appendChild(col2);

                textWrapper.style.display = "flex";
                textWrapper.style.flexDirection = "row";
                textWrapper.style.alignItems = "flex-start";
                textWrapper.style.gap = `${parseFloat(els.columnGap?.value) || 32}px`;
                col1.style.flex = "1 1 0";
                col2.style.flex = "1 1 0";
                col1.style.minWidth = "0";
                col2.style.minWidth = "0";
            }
        }
    }

    // 대사 블록 사이에 저절로 생기는 빈 줄(대사 추가할 때 지문 입력용으로 붙는 줄)은 미리보기에서 빼고,
    // 그 자리를 대사 탭의 간격 설정으로 채운다 (아래 applyDialogueGaps). 편집창의 빈 줄은 그대로 둔다.
    removeBlankLinesBetweenDialogue(textWrapper);

    const columnsActive = !!(els.columnToggle && els.columnToggle.checked && textWrapper.querySelector(".canvas-column"));
    const paragraphGroups = columnsActive
        ? Array.from(textWrapper.querySelectorAll(".canvas-column")).map((col) =>
              Array.from(col.querySelectorAll(":scope > div, :scope > p, :scope > .dialogue-line, :scope > .box-quote, :scope > .hr-divider"))
          )
        : [Array.from(textWrapper.querySelectorAll("#canvasTextWrapper > div, #canvasTextWrapper > p, #canvasTextWrapper > .dialogue-line, #canvasTextWrapper > .box-quote, #canvasTextWrapper > .hr-divider"))];

    const fadeEnabled = !!(els.fadeToggle && els.fadeToggle.checked);
    const fadeCountVal = Math.max(1, Math.min(parseInt(els.fadeCount?.value) || 3, 10));
    const FADE_MIN_OPACITY = 0.25; // 마지막 문장도 완전히 사라지지 않도록 남겨두는 최소 밝기

    paragraphGroups.forEach((group) => {
        const fadeCount = Math.min(fadeCountVal, group.length);
        group.forEach((p, idx) => {
            if (idx === group.length - 1) {
                p.style.marginBottom = "0px";
                p.style.paddingBottom = "0px";
            } else {
                p.style.marginBottom = `${els.paraSpacing.value}px`;
            }

            if (fadeEnabled && group.length > 1 && fadeCount > 0) {
                const fadeStartIdx = group.length - fadeCount;
                if (idx >= fadeStartIdx) {
                    const stepPosition = idx - fadeStartIdx + 1; // 1..fadeCount
                    const progress = stepPosition / fadeCount;
                    p.style.opacity = String(1 - progress * (1 - FADE_MIN_OPACITY));
                } else {
                    p.style.opacity = "1";
                }
            } else {
                p.style.opacity = "1";
            }
        });
    });
    applyDialogueGaps(textWrapper);

    const infoContainer = document.getElementById("canvasInfo");
    const textContainer = document.getElementById("canvasTextContainer");

    if (textContainer) {
        textContainer.style.justifyContent = els.textVerticalAlign?.value || "center";
        textContainer.style.alignItems = els.textHorizontalAnchor?.value || "center";
        const blockWidth = Math.min(Math.max(parseFloat(els.textBlockWidth?.value) || 100, 30), 100);
        // 장평(가로 늘이기/줄이기)은 scaleX로 처리하므로, 늘어나는 만큼 미리 폭을 나눠서 잡아야
        // 화면에 보이는 폭이 정확히 '텍스트 블록 너비'가 된다. (예전엔 여기서 장평 보정이 지워져서
        // 장평을 바꾸면 오른쪽 여백이 줄거나 글이 오른쪽으로 삐져나왔다)
        const blockScale = (parseFloat(els.fontScaleX?.value) || 100) / 100;
        textWrapper.style.width = `${blockWidth / blockScale}%`;
        textWrapper.style.marginLeft = "0";
        const blockAnchor = els.textHorizontalAnchor?.value || "center";
        textWrapper.style.transformOrigin = blockAnchor === "flex-start" ? "left top" : blockAnchor === "flex-end" ? "right top" : "center top";
    }

    if (infoContainer && textContainer) {
        const infoPosV = document.getElementById("infoPositionV")?.value || "drag";
        const xPercentRaw = parseFloat(document.getElementById("infoPositionX")?.value);
        const xPercent = isNaN(xPercentRaw) ? 100 : Math.min(100, Math.max(0, xPercentRaw));

        if (infoPosV === "drag") {
            // 직접 지정: 본문 흐름에서 빼서 캔버스 안에 절대 위치로 띄운다.
            // 위치 기준은 "캔버스 전체"다 — 가로 0 = 왼쪽 끝, 100 = 오른쪽 끝 / 세로 0 = 맨 위, 100 = 맨 아래.
            // (예전엔 캔버스 여백 안쪽에서만 움직여서 오른쪽 끝·맨 아래까지 못 갔다)
            // translate(-x%, -y%)로 글자 묶음 자신의 크기만큼 되돌려서, 끝으로 보내도 캔버스 밖으로 잘리지 않는다.
            if (els.captureArea && infoContainer.parentNode !== els.captureArea) {
                els.captureArea.appendChild(infoContainer);
            }
            const yPercentRaw = parseFloat(document.getElementById("infoPositionY")?.value);
            const yPercent = isNaN(yPercentRaw) ? 90 : Math.min(100, Math.max(0, yPercentRaw));
            infoContainer.style.position = "absolute";
            infoContainer.style.left = `${xPercent}%`;
            infoContainer.style.right = "auto";
            infoContainer.style.top = `${yPercent}%`;
            infoContainer.style.transform = `translate(-${xPercent}%, -${yPercent}%)`;
            infoContainer.style.width = "max-content";
            infoContainer.style.maxWidth = "100%";
            infoContainer.style.marginTop = "0";
            infoContainer.style.marginBottom = "0";
            infoContainer.style.padding = "0";
            infoContainer.style.boxSizing = "border-box";
            infoContainer.style.zIndex = "5";
            infoContainer.style.cursor = "grab";
        } else {
            infoContainer.style.position = "static";
            infoContainer.style.transform = "none";
            // ⚠️ 버그였던 부분: CSS 클래스(.info-area)는 width:100%인데 여기서 inline으로
            // width:"auto"를 줘버려서, 박스가 글자 크기만큼만 좁아지고 남는 공간이 없어졌다.
            // 남는 공간이 없으니 justify-content(flex-start/center/flex-end)가 아무 효과가
            // 없어서 "좌측 아래/가운데 아래/우측 아래" 버튼을 눌러도 위치가 그대로였던 것.
            // 폭을 다시 100%로 줘서 justify-content가 실제로 좌/중/우로 밀어주게 만든다.
            infoContainer.style.width = "100%";
            infoContainer.style.maxWidth = "none";
            infoContainer.style.padding = "0";
            infoContainer.style.zIndex = "";
            infoContainer.style.cursor = "";
            // 우측/좌측/중앙 아래 세 가지 다 "본문 아래"라, 항상 본문 뒤(textWrapper 다음)에 둔다.
            if (infoContainer.parentNode !== textContainer || infoContainer.previousSibling !== textWrapper) textContainer.appendChild(infoContainer);
            const justifyMap = { "bottom-left": "flex-start", "bottom-center": "center", "bottom-right": "flex-end" };
            infoContainer.style.justifyContent = justifyMap[infoPosV] || "flex-end";
            const bodyLineHeightPx = parseFloat(els.lineHeight.value) || 26;
            // 기본값: 본문과 두 줄만큼 띄운다. lineHeight 설정값 자체가 이미 한 줄의 실제 픽셀
            // 높이라서(배율이 아님), 그냥 2배 하면 된다.
            const twoLineGap = bodyLineHeightPx * 2;
            infoContainer.style.marginTop = `${twoLineGap}px`;
            infoContainer.style.marginBottom = "0";
        }

        const baseColor = els.globalTextColor.value;
        const fontName = els.fontSelect.value;
        const infoSize = parseFloat(els.infoFontSize?.value) || Math.max(10, parseFloat(els.fontSize.value) * 0.65);

        const titleVal = els.titleInput.value.trim();
        const creatorVal = els.creatorInput.value.trim();
        let infoHTML = "";

        if (titleVal || creatorVal) {
            infoHTML += `<span class="info-dash" style="color: ${baseColor}; font-size: ${infoSize}px; margin-right: 6px;">ⓐ</span>`;
            if (titleVal && creatorVal) {
                infoHTML +=
                    `<span class="info-text-node" style="color: ${baseColor}; font-family: ${fontName}; font-size: ${infoSize}px;">${titleVal}</span>` +
                    `<span class="info-divider" style="color: ${baseColor}; font-size: ${infoSize}px; margin: 0 6px;">x</span>` +
                    `<span class="info-text-node" style="color: ${baseColor}; font-family: ${fontName}; font-size: ${infoSize}px;">${creatorVal}</span>`;
            } else if (titleVal) {
                infoHTML += `<span class="info-text-node" style="color: ${baseColor}; font-family: ${fontName}; font-size: ${infoSize}px;">${titleVal}</span>`;
            } else {
                infoHTML += `<span class="info-text-node" style="color: ${baseColor}; font-family: ${fontName}; font-size: ${infoSize}px;">${creatorVal}</span>`;
            }
        }

        infoContainer.innerHTML = infoHTML;
        infoContainer.style.display = (titleVal || creatorVal) ? "flex" : "none";
    }

    if (typeof syncLiveHighlights === "function") {
        try { syncLiveHighlights(); } catch (e) {}
    }
    try { applyHighlightOpacity(); } catch (e) {}
    try { syncBgImageRemoveButton(); } catch (e) {}

    applyPreviewScale();
}

function applyPreviewScale() {
    const wrapper = document.getElementById("captureAreaScaleWrapper");
    if (!wrapper || !els.captureArea) return;

    if (els.ratioSelect.value !== "free") {
        wrapper.style.width = "";
        wrapper.style.height = "";
        els.captureArea.style.transform = "none";
        els.captureArea.style.transformOrigin = "";
        return;
    }

    // 실제 크기(스케일 없이)를 정확히 측정하기 위해 우선 변형을 해제
    els.captureArea.style.transform = "none";
    const naturalW = els.captureArea.offsetWidth;
    const naturalH = els.captureArea.scrollHeight;
    const availableW = getAvailableHeaderWidth(naturalW) || naturalW;
    const scale = naturalW > 0 ? Math.min(1, availableW / naturalW) : 1;

    els.captureArea.style.transformOrigin = "0 0";
    els.captureArea.style.transform = scale < 1 ? `scale(${scale})` : "none";
    wrapper.style.width = `${Math.round(naturalW * scale)}px`;
    wrapper.style.height = `${Math.round(naturalH * scale)}px`;
}

// ⚠️ 핵심 버그 수정: 커스텀 폰트(woff2)로 바꾸면 브라우저가 그 폰트를 그제서야 네트워크로
// 불러오는데, 폰트가 도착하기 "전" 대체 글꼴로 잰 높이로 위 wrapper의 width/height(px 고정값)를
// 정해버리고 있었다. 그 직후 진짜 폰트가 도착해 글자 크기가 바뀌면 캔버스 내용은 더 커지는데
// wrapper는 overflow:hidden인 예전(더 작은) 치수에 그대로 묶여 있어서 — "폰트 바꾸면 캔버스가
// 잘린다"는 증상이 이거였다. 저장할 때만 document.fonts.ready를 기다려 다시 그리던 걸,
// 미리보기에도 적용한다. (※ 처음엔 applyPreviewScale 안에서 .then()으로 스스로를 다시
// 거는 방식으로 짰다가, 이미 resolve된 promise라 자기 자신을 무한히 재귀호출해서 탭이 완전히
// 멈춰버리는 버그를 만들었었다 — 그래서 "매번 다시 거는" 방식이 아니라, 폰트 로딩 상태가
// 바뀔 때만 브라우저가 스스로 알려주는 이벤트 하나를 처음 한 번만 구독하는 방식으로 고쳤다.)
if (document.fonts && typeof document.fonts.addEventListener === "function") {
    document.fonts.addEventListener("loadingdone", () => {
        if (typeof refitCanvasNow === "function") refitCanvasNow();
        else if (typeof applyPreviewScale === "function") applyPreviewScale();
    });
}

function renderCanvasHeading() {
    const headingContainer = document.getElementById("canvasHeading");
    if (!headingContainer) return;

    const titleText = (els.headingTitleInput?.value || "").trim();
    const subtitleText = (els.headingSubtitleInput?.value || "").trim();

    headingContainer.innerHTML = "";

    if (!titleText && !subtitleText) {
        headingContainer.style.display = "none";
        return;
    }
    headingContainer.style.display = "block";

    if (titleText) {
        const titleEl = document.createElement("div");
        titleEl.className = "canvas-heading-title";
        titleEl.textContent = titleText;
        titleEl.style.fontFamily = els.headingTitleFont ? els.headingTitleFont.value : els.fontSelect.value;
        titleEl.style.textAlign = els.headingTitleAlign ? els.headingTitleAlign.value : "left";
        titleEl.style.fontSize = `${parseFloat(els.headingTitleSize?.value) || 24}px`;
        titleEl.style.fontWeight = els.headingTitleBold && els.headingTitleBold.checked ? "700" : "400";
        titleEl.style.color = document.getElementById("headingTitleColor")?.value || els.globalTextColor.value;
        headingContainer.appendChild(titleEl);
    }

    if (subtitleText) {
        const subtitleEl = document.createElement("div");
        subtitleEl.className = "canvas-heading-subtitle";
        subtitleEl.textContent = subtitleText;
        subtitleEl.style.fontFamily = els.headingSubtitleFont ? els.headingSubtitleFont.value : els.fontSelect.value;
        subtitleEl.style.textAlign = els.headingSubtitleAlign ? els.headingSubtitleAlign.value : "left";
        subtitleEl.style.fontSize = `${parseFloat(els.headingSubtitleSize?.value) || 15}px`;
        subtitleEl.style.fontWeight = els.headingSubtitleBold && els.headingSubtitleBold.checked ? "700" : "400";
        subtitleEl.style.color = document.getElementById("headingSubtitleColor")?.value || (els.subTextColor ? els.subTextColor.value : els.globalTextColor.value);
        subtitleEl.style.marginTop = titleText ? "6px" : "0";
        headingContainer.appendChild(subtitleEl);
    }
}

// 고정 비율(1:1, 4:5 …)에서 글이 캔버스 밖으로 잘리지 않게 글자 크기를 자동으로 줄인다.
// Chat2Img의 "오토 스케일링 루프"와 같은 방식: 대충 비율로 짐작하지 않고,
// 영역 높이에 들어올 때까지 글자 크기를 줄여가며 "실제 높이를 재서" 확인한다.
// (예전엔 한 번 짐작해서 줄이고 끝이라, 제목/하단 정보/대사 블록처럼 안 줄어드는 부분 때문에
//  1:1처럼 낮은 비율에서 글이 잘렸다)
const __fitOriginals = new WeakMap();

function fitTextToCanvas() {
    const area = els.captureArea;
    if (!area) return;
    const w = parseFloat(area.dataset.fixedRatioW);
    const h = parseFloat(area.dataset.fixedRatioH);
    if (!w || !h) return;

    const textWrapper = document.getElementById("canvasTextWrapper");
    if (!textWrapper) return;

    const baseFs = parseFloat(els.fontSize.value) || 16;
    const baseLh = parseFloat(els.lineHeight.value) || Math.round(baseFs * 1.6);
    const baseLs = parseFloat(els.letterSpacing.value) || 0;

    const areaW = parseFloat(area.style.width) || area.getBoundingClientRect().width || 420;
    const targetH = (areaW * h) / w;

    // 글 안에 인라인 px 크기로 박혀 있는 것들(대사 블록, 사진 등)도 같은 비율로 줄여야 하므로
    // 처음 한 번 원래 값을 기억해 둔다. (캔버스 본문은 매번 새로 만들어져서 원본이 안 꼬임)
    const readPx = (v) => (typeof v === "string" && /^-?\d*\.?\d+px$/.test(v.trim())) ? parseFloat(v) : null;
    const items = [];
    textWrapper.querySelectorAll("*").forEach((el) => {
        let o = __fitOriginals.get(el);
        if (!o) {
            o = {
                fs: readPx(el.style.fontSize),
                lh: readPx(el.style.lineHeight),
                ls: readPx(el.style.letterSpacing),
                mh: readPx(el.style.minHeight),
                w: null,
                h: null,
            };
            if (el.classList.contains("editor-image-block") && el.dataset.align !== "fill") {
                o.w = readPx(el.style.width);
                o.h = readPx(el.style.height);
            }
            __fitOriginals.set(el, o);
        }
        if (o.fs != null || o.lh != null || o.ls != null || o.mh != null || o.w != null || o.h != null) {
            items.push([el, o]);
        }
    });

    const apply = (f) => {
        textWrapper.style.fontSize = `${baseFs * f}px`;
        textWrapper.style.lineHeight = `${baseLh * f}px`;
        textWrapper.style.letterSpacing = `${baseLs * f}px`;
        items.forEach(([el, o]) => {
            if (o.fs != null) el.style.fontSize = `${o.fs * f}px`;
            if (o.lh != null) el.style.lineHeight = `${o.lh * f}px`;
            if (o.ls != null) el.style.letterSpacing = `${o.ls * f}px`;
            if (o.mh != null) el.style.minHeight = `${o.mh * f}px`;
            if (o.w != null) el.style.width = `${o.w * f}px`;
            if (o.h != null) el.style.height = `${o.h * f}px`;
        });
    };

    // 높이를 "자동"으로 풀어서 내용이 원래 얼마나 필요한지 재본다.
    // html2canvas로 저장할 때는 글자 높이가 화면보다 살짝 더 나오는 경우가 있어서 2% 여유를 둔다.
    const limit = targetH - Math.max(3, targetH * 0.02);
    const fits = () => area.scrollHeight <= limit;
    area.style.height = "auto";
    area.style.overflow = "visible";
    apply(1);
    void area.offsetHeight;

    if (!fits()) {
        const minF = Math.min(1, 4 / baseFs); // 글자는 최소 4px까지만 줄임
        apply(minF);
        void area.offsetHeight;
        let f = minF;
        if (fits()) {
            let lo = minF, hi = 1;
            for (let i = 0; i < 14; i++) {
                const mid = (lo + hi) / 2;
                apply(mid);
                void area.offsetHeight;
                if (fits()) lo = mid; else hi = mid;
            }
            f = lo;
        }
        apply(f);
        void area.offsetHeight;
        // 혹시 줄바꿈 때문에 경계에서 아슬아슬하게 넘치면 조금씩 더 줄인다.
        for (let guard = 0; guard < 20 && !fits() && f > minF; guard++) {
            f = Math.max(minF, f * 0.97);
            apply(f);
            void area.offsetHeight;
        }
    }

    area.style.height = `${Math.round(targetH)}px`;
    area.style.overflow = "hidden";
}

function applySmartHighlighting(container) {
    const hasQuotes = els.enableQuoteColor.checked;
    const hasParens = els.enableParenColor.checked;
    if (!hasQuotes && !hasParens) return;

    const textNodes = [];
    const walk = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null, false);
    let n;
    while ((n = walk.nextNode())) textNodes.push(n);

    let fullText = "";
    const nodeOffsets = [];
    textNodes.forEach((node) => {
        nodeOffsets.push({ node, start: fullText.length, end: fullText.length + node.nodeValue.length });
        fullText += node.nodeValue;
    });

    const intervals = [];
    if (hasQuotes) {
        const quoteRegex = /("[^"\n]*"|"[^"\n]*"|「[^」\n]*」|「[^」\n]*」|‹[^›\n]*›|«[^»\n]*»)/g;
        let match;
        while ((match = quoteRegex.exec(fullText)) !== null)
            intervals.push({ start: match.index, end: match.index + match[0].length, color: els.quoteColor.value });
    }
    if (hasParens) {
        const parenRegex = /(\([^)\n]*\)|\[[^\]\n]*\]|\{[^}\n]*\}|〈[^〉\n]*〉|《[^》\n]*\s*》)/g;
        let match;
        while ((match = parenRegex.exec(fullText)) !== null)
            intervals.push({ start: match.index, end: match.index + match[0].length, color: els.parenColor.value });
    }

    intervals.sort((a, b) => b.start - a.start);
    intervals.forEach((item) => {
        for (let i = nodeOffsets.length - 1; i >= 0; i--) {
            const info = nodeOffsets[i];
            const overlapStart = Math.max(item.start, info.start);
            const overlapEnd = Math.min(item.end, info.end);
            if (overlapStart < overlapEnd) {
                const localStart = overlapStart - info.start;
                const localEnd = overlapEnd - info.start;
                const node = info.node;
                const text = node.nodeValue;
                const p3 = text.substring(localEnd);
                const p2 = text.substring(localStart, localEnd);
                const p1 = text.substring(0, localStart);
                const parent = node.parentNode;
                const span = document.createElement("span");
                span.style.color = item.color;
                span.style.fontWeight = "inherit";
                span.style.fontFamily = "inherit";
                span.style.backgroundColor = "transparent";
                span.textContent = p2;
                let nextSibling = node.nextSibling;
                if (p3.length > 0) { const t3 = document.createTextNode(p3); parent.insertBefore(t3, nextSibling); nextSibling = t3; }
                parent.insertBefore(span, nextSibling);
                if (p1.length > 0) node.nodeValue = p1;
                else parent.removeChild(node);
            }
        }
    });
}

let lastHlColors = { A: "#fef08a", B: "#bbf7d0", C: "#bfdbfe" };
let lastSubTextColor = "#64748b";

function hexToRgb(hex) {
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    const fullHex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
    return result ? `rgb(${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)})` : "";
}

// 형광펜 진하기(투명도): 편집창의 형광펜 색은 그대로 두고(색 바꾸기 기능이 색 값으로 형광펜을 찾기 때문),
// 캔버스에 그려진 형광펜 A/B/C만 설정한 진하기만큼 반투명하게 바꾼다. 저장 이미지에도 그대로 반영된다.
function getHighlightOpacity() {
    const v = parseFloat(document.getElementById("hlOpacity")?.value);
    if (isNaN(v)) return 1;
    return Math.min(100, Math.max(10, v)) / 100;
}
function applyHighlightOpacity() {
    const textWrapper = document.getElementById("canvasTextWrapper");
    if (!textWrapper) return;
    const alpha = getHighlightOpacity();
    const toKey = (hex) => { const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || ""); return m ? `${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)}` : null; };
    const keys = new Set([els.hlColorA, els.hlColorB, els.hlColorC].map((el) => el && toKey(el.value)).filter(Boolean));
    for (const span of textWrapper.getElementsByTagName("span")) {
        const bg = span.style.backgroundColor;
        if (!bg) continue;
        const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(bg);
        if (!m) continue;
        const key = `${m[1]},${m[2]},${m[3]}`;
        if (!keys.has(key)) continue;
        span.style.backgroundColor = alpha >= 1 ? `rgb(${m[1]}, ${m[2]}, ${m[3]})` : `rgba(${m[1]}, ${m[2]}, ${m[3]}, ${alpha})`;
    }
}

function syncLiveHighlights(overrideColors = null) {
    const textWrapper = document.getElementById("canvasTextWrapper");
    if (!textWrapper) return;

    let baseA = lastHlColors.A, baseB = lastHlColors.B, baseC = lastHlColors.C, baseSub = lastSubTextColor;

    if (overrideColors) {
        if (overrideColors.hlColorA && els.hlColorA) els.hlColorA.value = overrideColors.hlColorA;
        if (overrideColors.hlColorB && els.hlColorB) els.hlColorB.value = overrideColors.hlColorB;
        if (overrideColors.hlColorC && els.hlColorC) els.hlColorC.value = overrideColors.hlColorC;
        if (overrideColors.subTextColor && els.subTextColor) els.subTextColor.value = overrideColors.subTextColor;
    }

    const oldRgbA = hexToRgb(baseA).replace(/\s+/g, "");
    const oldRgbB = hexToRgb(baseB).replace(/\s+/g, "");
    const oldRgbC = hexToRgb(baseC).replace(/\s+/g, "");
    const oldRgbSub = hexToRgb(baseSub).replace(/\s+/g, "");
    const targetColorA = els.hlColorA ? els.hlColorA.value : baseA;
    const targetColorB = els.hlColorB ? els.hlColorB.value : baseB;
    const targetColorC = els.hlColorC ? els.hlColorC.value : baseC;
    const targetColorSub = els.subTextColor ? els.subTextColor.value : baseSub;

    const updateSpansColor = (container) => {
        if (!container) return;
        const spans = container.getElementsByTagName("span");
        for (let span of spans) {
            // 본문창의 대사 블록은 색 이름(@A …)으로 매번 새로 그려진다. 여기서 건드리면 그때마다 다시 그려져 선택이 풀린다
            if (container === els.editor && markerOf(span)) continue;
            const bg = span.style.backgroundColor;
            if (bg && bg !== "transparent" && bg !== "initial") {
                const normalizedBg = bg.replace(/\s+/g, "");
                if (normalizedBg === oldRgbA) span.style.backgroundColor = targetColorA;
                else if (normalizedBg === oldRgbB) span.style.backgroundColor = targetColorB;
                else if (normalizedBg === oldRgbC) span.style.backgroundColor = targetColorC;
                span.style.display = "inline";
                span.style.boxDecorationBreak = "clone";
                span.style.webkitBoxDecorationBreak = "clone";
            }
            const fg = span.style.color;
            if (fg && fg !== "transparent" && fg !== "initial") {
                if (fg.replace(/\s+/g, "") === oldRgbSub) span.style.color = targetColorSub;
            }
        }
        const fonts = container.getElementsByTagName("font");
        for (let font of fonts) {
            const fontColor = font.color || font.style.color;
            if (fontColor) {
                const currentFontRgb = (fontColor.startsWith("#") ? hexToRgb(fontColor) : fontColor).replace(/\s+/g, "");
                if (currentFontRgb === oldRgbSub) { font.color = targetColorSub; font.style.color = targetColorSub; }
            }
        }
    };

    updateSpansColor(els.editor);
    updateSpansColor(textWrapper);
    if (els.hlColorA) lastHlColors.A = els.hlColorA.value;
    if (els.hlColorB) lastHlColors.B = els.hlColorB.value;
    if (els.hlColorC) lastHlColors.C = els.hlColorC.value;
    if (els.subTextColor) lastSubTextColor = els.subTextColor.value;
}

// 글자 하나(range)가 화면에서 실제로 놓인 줄의 위쪽 좌표.
// ⚠️ 사파리는 줄이 바뀐 직후 첫 글자의 getBoundingClientRect()가 "윗줄 끝 + 그 글자"를 합친 상자를
// 돌려줘서 윗줄에 있는 것처럼 보이는 경우가 있다. 그래서 getClientRects() 중 폭이 있는 마지막 상자
// (= 글자가 실제로 그려진 자리)를 쓴다.
function getRangeLineTop(range) {
    const rects = range.getClientRects();
    for (let i = rects.length - 1; i >= 0; i--) {
        if (rects[i].width > 0.5 && rects[i].height > 0) return rects[i].top;
    }
    const r = range.getBoundingClientRect();
    return r && (r.width || r.height) ? r.top : null;
}

function prepareCanvasForCapture(container) {
    // HTML 배경을 저장용 그림으로 못 바꾼 브라우저에서는, 그 배경 때문에 저장 전체가 실패하지 않도록 잠깐 빼고 저장
    {
        const htmlLayer = document.getElementById("bgHtmlLayer");
        if (htmlLayer && typeof htmlBgState !== "undefined" && !htmlBgState.saveable && htmlLayer.style.backgroundImage) {
            container.__htmlBgHidden = [htmlLayer, htmlLayer.style.display];
            htmlLayer.style.display = "none";
        }
    }
    // 투명 배경으로 저장: 배경색/그라데이션/배경 사진/오버레이/그림자를 저장하는 순간만 잠깐 빼고,
    // 글자·스티커·하프톤 같은 "올려둔 것들"만 PNG에 남긴다. (끝나면 restore에서 되돌림)
    if (document.getElementById("exportTransparent")?.checked) {
        container.__transparentSaved = {
            background: container.style.background,
            boxShadow: container.style.boxShadow,
            layers: ["bgHtmlLayer", "bgImageLayer", "bgOverlayLayer"].map((id) => {
                const el = document.getElementById(id);
                const prev = el ? el.style.display : "";
                if (el) el.style.display = "none";
                return [el, prev];
            }),
        };
        container.style.background = "transparent";
        container.style.boxShadow = "none";
    }

    // 스티커는 (에디터 안 사진과 달리) 복제본이 아니라 캔버스 DOM에 그대로 상주하기 때문에,
    // 크기조절/삭제 손잡이와 선택 테두리를 내보내기 직전에만 잠깐 숨겼다가 끝나고 되돌린다.
    container.querySelectorAll(".sticker-item.selected").forEach((el) => el.classList.add("__was-selected"));
    container.querySelectorAll(".sticker-item").forEach((el) => el.classList.remove("selected"));
    container.querySelectorAll(".no-export").forEach((el) => { el.style.display = "none"; });

    // 형광펜(배경색) 글자를 한 글자씩 쪼개서 html2canvas가 여러 줄에 걸친 배경을 네모 하나로 그리지 않게 한다.
    // ⚠️ 예전에는 span.textContent로 통째로 다시 써서, 안에 있던 기울임(<i>)·굵게(<b>)·글꼴·글자색 태그가
    // 전부 사라졌다 → "형광펜 칠한 기울임 글자가 저장하면 똑바로 서는" 문제. 이제는 글자(텍스트 노드)만
    // 쪼개고 안쪽 태그 구조는 그대로 둔다. (글꼴도 강제로 전체 서체로 바꾸지 않고 물려받게 함)
    // (글자 하나씩이 아니라 "화면에서 같은 줄에 있는 글자 묶음" 단위로 쪼갠다 — 글자마다 쪼개면
    //  반투명 형광펜에서 글자 사이 이음매가 세로줄로 보인다.)
    const hlRange = document.createRange();
    const splitTextByLine = (node) => {
        const parts = [];
        let cur = "";
        let lastTop = null;
        let offset = 0;
        for (const ch of Array.from(node.nodeValue)) {
            if (ch === "\n") {
                if (cur) parts.push(cur);
                parts.push("\n");
                cur = ""; lastTop = null; offset += ch.length;
                continue;
            }
            let top = lastTop;
            if (ch.trim() !== "") {
                try {
                    hlRange.setStart(node, offset);
                    hlRange.setEnd(node, offset + ch.length);
                    const t = getRangeLineTop(hlRange);
                    if (t !== null) top = t;
                } catch (e) {}
            }
            if (cur && lastTop !== null && top !== null && Math.abs(top - lastTop) > 2) { parts.push(cur); cur = ""; }
            cur += ch;
            if (top !== null) lastTop = top;
            offset += ch.length;
        }
        if (cur) parts.push(cur);
        return parts;
    };
    const hlPlans = [];
    container.querySelectorAll("span").forEach((span) => {
        if (span.closest("[data-original-html]") || hlPlans.some(([s]) => s.contains(span))) return;
        const bg = span.style.backgroundColor;
        if (bg && bg !== "transparent" && bg !== "initial") {
            const walker = document.createTreeWalker(span, NodeFilter.SHOW_TEXT);
            const nodes = [];
            while (walker.nextNode()) nodes.push([walker.currentNode, splitTextByLine(walker.currentNode)]);
            hlPlans.push([span, bg, nodes]);
        }
    });
    // 위치를 전부 잰 다음(레이아웃이 바뀌기 전) 한꺼번에 바꾼다
    hlPlans.forEach(([span, bg, nodes]) => {
        span.setAttribute("data-original-html", span.innerHTML);
        nodes.forEach(([node, parts]) => {
            const frag = document.createDocumentFragment();
            parts.forEach((part) => {
                if (part === "\n") { frag.appendChild(document.createTextNode("\n")); return; }
                const s = document.createElement("span");
                s.className = "__hl-char";
                s.style.cssText = `background-color: ${bg}; display: inline; color: inherit;`;
                s.textContent = part;
                frag.appendChild(s);
            });
            node.parentNode.replaceChild(frag, node);
        });
        span.style.backgroundColor = "transparent";
    });
    // 안전장치: 그래도 두 줄에 걸친 조각이 남아 있으면(브라우저 측정 오차 등) 한 글자씩 다시 쪼갠다.
    // html2canvas는 여러 줄에 걸친 글자 조각의 배경을 "두 줄을 다 덮는 네모"로 그려서 옆 글자를 덮어 버린다.
    container.querySelectorAll(".__hl-char").forEach((chunk) => {
        if (chunk.getClientRects().length <= 1) return;
        const bg = chunk.style.backgroundColor;
        const frag = document.createDocumentFragment();
        Array.from(chunk.textContent).forEach((ch) => {
            const s = document.createElement("span");
            s.className = "__hl-char";
            s.style.cssText = `background-color: ${bg}; display: inline; color: inherit;`;
            s.textContent = ch;
            frag.appendChild(s);
        });
        chunk.replaceWith(frag);
    });
}

// ==== 저장 이미지의 취소선 ====
// html2canvas는 취소선을 글자 크기와 상관없이 1px로 긋고, 형광펜처럼 안쪽이 한 번 더 감싸인 글자에는 아예 긋지 않는다.
// 그래서 저장할 때(복제본에서만) 글자 위치를 재서 줄을 직접 놓는다.
function drawStrikesForCapture(root) {
    const wrapper = root && (root.id === "canvasTextWrapper" ? root : root.querySelector("#canvasTextWrapper"));
    if (!wrapper) return;
    const win = root.ownerDocument.defaultView || window;
    const struck = Array.from(wrapper.querySelectorAll("s, strike, del, [style*='line-through']")).filter((el) => win.getComputedStyle(el).textDecorationLine.includes("line-through"));
    if (!struck.length) return;
    const box = wrapper.getBoundingClientRect();
    const scaleX = box.width / wrapper.offsetWidth || 1;
    const scaleY = box.height / wrapper.offsetHeight || 1;
    const lines = [];
    const range = root.ownerDocument.createRange();
    const walker = root.ownerDocument.createTreeWalker(wrapper, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.nodeValue || !struck.some((el) => el.contains(node))) continue;
        const cs = win.getComputedStyle(node.parentElement);
        const height = Math.max(1, Math.round(parseFloat(cs.fontSize) / 14 * 2) / 2);
        let opacity = 1;
        for (let el = node.parentElement; el && el !== wrapper; el = el.parentElement) opacity *= parseFloat(win.getComputedStyle(el).opacity);
        range.selectNodeContents(node);
        // +1: html2canvas가 글자를 화면보다 1px쯤 아래에 그린다
        Array.from(range.getClientRects()).forEach((r) => {
            if (r.width < 0.5) return;
            const line = { left: (r.left - box.left) / scaleX, right: (r.right - box.left) / scaleX, y: ((r.top + r.bottom) / 2 - box.top) / scaleY + 1, height, color: cs.color, opacity };
            const prev = lines[lines.length - 1];
            // 이어지는 조각은 하나로 합친다 (따로 그으면 이음매가 보인다)
            if (prev && prev.color === line.color && prev.height === height && prev.opacity === opacity && Math.abs(prev.y - line.y) < 1 && Math.abs(prev.right - line.left) < 1.5) prev.right = line.right;
            else lines.push(line);
        });
    }
    struck.forEach((el) => { el.style.textDecoration = "none"; });
    if (win.getComputedStyle(wrapper).position === "static") wrapper.style.position = "relative";
    lines.forEach((l) => {
        const div = root.ownerDocument.createElement("div");
        div.style.cssText = `position:absolute;margin:0;padding:0;left:${l.left}px;top:${l.y - l.height / 2}px;width:${l.right - l.left}px;height:${l.height}px;min-height:0;background-color:${l.color};opacity:${l.opacity};`;
        wrapper.appendChild(div);
    });
}

// ==== 저장 이미지에서 기울임(이탤릭)이 사라지는 문제 대응 ====
// 화면에서는 브라우저가 "기울임 전용 글꼴 파일이 없는 서체"도 알아서 비스듬히 눕혀 보여 주지만,
// html2canvas는 글자를 <canvas>에 다시 그리는데, 아이폰/맥 사파리 등 일부 브라우저의 캔버스는
// 이 '가짜 기울임'을 해 주지 않는다 → 저장본에서만 글자가 똑바로 서 버린다.
// 그래서 저장할 때 (복제본에서만) 이 브라우저 캔버스가 해당 서체를 실제로 기울여 그리는지 검사하고,
// 못 그리는 경우에만 글자 조각에 skewX 변형을 걸어 직접 기울인다. 화면 쪽 DOM은 건드리지 않는다.
const __canvasItalicCache = new Map();
function canvasCanDrawItalic(fontFamily, fontWeight) {
    if (window.__forceItalicFallback) return false; // 테스트용
    const key = fontWeight + "|" + fontFamily;
    if (__canvasItalicCache.has(key)) return __canvasItalicCache.get(key);
    let result = true;
    try {
        const size = 40;
        const c = document.createElement("canvas");
        c.width = size * 4; c.height = size * 2;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        const draw = (style) => {
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.font = `${style} ${fontWeight} ${size}px ${fontFamily}`;
            ctx.fillStyle = "#000";
            ctx.textBaseline = "middle";
            ctx.fillText("가Hl|", 4, size);
            return ctx.getImageData(0, 0, c.width, c.height).data;
        };
        const normal = draw("normal");
        const italic = draw("italic");
        result = false;
        for (let i = 3; i < normal.length; i += 4) {
            if (normal[i] !== italic[i]) { result = true; break; }
        }
    } catch (e) {
        result = true; // 검사 자체가 안 되면 브라우저에 맡긴다
    }
    __canvasItalicCache.set(key, result);
    return result;
}

const ITALIC_FALLBACK_SKEW = "-12deg";
function applyItalicFallbackForCapture(root) {
    if (!root) return;
    const win = root.ownerDocument.defaultView || window;
    const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const targets = [];
    while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.nodeValue || !node.nodeValue.trim()) continue;
        const parent = node.parentElement;
        if (!parent || parent.closest("svg, textarea, input, .no-export")) continue;
        const cs = win.getComputedStyle(parent);
        if (cs.fontStyle !== "italic" && !cs.fontStyle.startsWith("oblique")) continue;
        if (canvasCanDrawItalic(cs.fontFamily, cs.fontWeight)) continue;
        targets.push(node);
    }
    // 줄바꿈 위치가 화면과 달라지지 않도록: 공백 기준 단어로 묶되, 실제로 줄이 바뀐 지점에서는 단어도 끊는다.
    // (각 글자의 실제 위치를 재서 "이미 이 브라우저가 줄을 바꾼 곳"을 그대로 따른다)
    const splitByRenderedLines = (node) => {
        const doc = node.ownerDocument;
        const text = node.nodeValue;
        const range = doc.createRange();
        const parts = [];
        let cur = "";
        let curIsSpace = null;
        let lastTop = null;
        let offset = 0;
        for (const ch of Array.from(text)) {
            const isSpace = /\s/.test(ch);
            let top = lastTop;
            if (!isSpace) {
                try {
                    range.setStart(node, offset);
                    range.setEnd(node, offset + ch.length);
                    const t = getRangeLineTop(range);
                    if (t !== null) top = t;
                } catch (e) {}
            }
            const newLine = !isSpace && lastTop !== null && top !== null && Math.abs(top - lastTop) > 2;
            if (cur && (isSpace !== curIsSpace || newLine)) { parts.push(cur); cur = ""; }
            cur += ch;
            curIsSpace = isSpace;
            if (!isSpace && top !== null) lastTop = top;
            offset += ch.length;
        }
        if (cur) parts.push(cur);
        return parts;
    };
    // 먼저 모든 위치를 잰 다음(레이아웃이 바뀌기 전) 한꺼번에 바꾼다
    const plans = targets.map((node) => [node, splitByRenderedLines(node)]);
    plans.forEach(([node, parts]) => {
        const doc = node.ownerDocument;
        const frag = doc.createDocumentFragment();
        parts.forEach((part) => {
            if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(part)); return; }
            const s = doc.createElement("span");
            s.style.cssText = `display:inline-block; font-style:normal; transform:skewX(${ITALIC_FALLBACK_SKEW}); transform-origin:50% 75%; white-space:pre;`;
            s.textContent = part;
            frag.appendChild(s);
        });
        node.parentNode.replaceChild(frag, node);
    });
}

// html2canvas 공통 옵션: 복제본(onclone)에 기울임 대체 처리를 적용한다.
// 저장 속도: html2canvas는 저장할 캔버스만이 아니라 문서 전체(편집창 · 설정 패널 등 1,500개 넘는 요소)를
// 통째로 복제한 뒤 그린다. 캔버스와 상관없는 화면 UI는 복제에서 빼서 그리는 시간을 절반 이하로 줄인다.
// (스타일시트 · 캔버스의 부모 요소 · SVG 무늬/필터 정의는 그대로 둔다 → 결과 이미지는 똑같다)
function makeCaptureIgnore(target) {
    return (node) => {
        if (!(node instanceof Element)) return false;
        if (node === target || target.contains(node) || node.contains(target)) return false;
        if (/^(STYLE|LINK|HEAD|TITLE|META|BASE)$/.test(node.tagName)) return false;
        if (node.tagName.toLowerCase() === "svg" && node.querySelector("filter, pattern, linearGradient, radialGradient, clipPath, mask")) return false;
        return true;
    };
}

// 저장 · 복사 중 표시 + 중복 실행 막기
// (반응이 없어 보여서 버튼을 또 누르면 같은 무거운 작업이 두 번 돌아 더 느려졌다)
window.__exportBusy = false;
function beginExportBusy(message) {
    if (window.__exportBusy) return false;
    window.__exportBusy = true;
    let el = document.getElementById("exportBusy");
    if (!el) {
        el = document.createElement("div");
        el.id = "exportBusy";
        el.className = "export-busy";
        el.setAttribute("role", "status");
        el.setAttribute("aria-live", "polite");
        el.innerHTML = '<span class="export-busy-heart" aria-hidden="true">♥</span><span class="export-busy-text"></span>';
        document.body.appendChild(el);
    }
    el.querySelector(".export-busy-text").textContent = message || "이미지 만드는 중…";
    el.classList.add("show");
    ["btnSave", "btnCopy"].forEach((id) => document.getElementById(id)?.setAttribute("aria-busy", "true"));
    return true;
}
function endExportBusy() {
    window.__exportBusy = false;
    document.getElementById("exportBusy")?.classList.remove("show");
    ["btnSave", "btnCopy"].forEach((id) => document.getElementById(id)?.removeAttribute("aria-busy"));
}

function captureOptions(el, extra) {
    return Object.assign({
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
        logging: false,
        ignoreElements: makeCaptureIgnore(el),
        scale: getExportScale(el),
        onclone: (clonedDoc) => {
            // html2canvas는 글자를 화면보다 1px 낮게 그린다. 이름과 윗변을 맞춘 알림 상자 사진도 같이 내린다 (scene-box.js)
            clonedDoc.querySelectorAll(".scene-icon").forEach((el) => { el.style.top = "1px"; });
            try {
                const target = el.id ? clonedDoc.getElementById(el.id) : clonedDoc.body;
                drawStrikesForCapture(target);
                applyItalicFallbackForCapture(target);
            } catch (e) {
                console.warn("기울임 보정 실패:", e);
            }
        },
    }, extra || {});
}

function restoreCanvasAfterCapture(container) {
    if (container.__htmlBgHidden) {
        const [htmlLayer, prev] = container.__htmlBgHidden;
        htmlLayer.style.display = prev;
        container.__htmlBgHidden = null;
    }
    if (container.__transparentSaved) {
        const saved = container.__transparentSaved;
        container.style.background = saved.background;
        container.style.boxShadow = saved.boxShadow;
        saved.layers.forEach(([el, prev]) => { if (el) el.style.display = prev; });
        container.__transparentSaved = null;
    }

    container.querySelectorAll("span[data-original-html]").forEach((span) => {
        const originalHTML = span.getAttribute("data-original-html");
        const restoredBg = span.querySelector(".__hl-char")?.style.backgroundColor || "transparent";
        span.innerHTML = originalHTML;
        span.style.backgroundColor = restoredBg;
        span.removeAttribute("data-original-html");
    });

    container.querySelectorAll(".no-export").forEach((el) => { el.style.display = ""; });
    container.querySelectorAll(".sticker-item.__was-selected").forEach((el) => {
        el.classList.add("selected");
        el.classList.remove("__was-selected");
    });
}

// ==== 배경 블러를 저장본에도 실제로 반영하기 ====
// ⚠️ 이전에는 ctx.filter = "blur()"(캔버스 자체 흐림 필터)를 썼는데, 이게 아이폰 사파리 등 일부
// 브라우저에서 안정적으로 적용되지 않아 저장한 이미지에 블러가 아예 안 먹는 경우가 있었다.
// 그래서 브라우저 필터에 의존하지 않고, 픽셀을 직접 계산해서 흐리게 만드는 박스 블러를 구현했다 —
// 이 방식은 캔버스 API의 기본 기능(getImageData/putImageData)만 쓰기 때문에 어떤 브라우저에서도
// 똑같이 동작한다.
function boxBlurPass(pixels, w, h, radius, horizontal) {
    if (radius < 1) return;
    const out = new Uint8ClampedArray(pixels.length);
    const windowSize = radius * 2 + 1;
    const lineCount = horizontal ? h : w;
    const lineLength = horizontal ? w : h;
    for (let line = 0; line < lineCount; line++) {
        const getIdx = (pos) => {
            const clamped = Math.min(lineLength - 1, Math.max(0, pos));
            return horizontal ? (line * w + clamped) * 4 : (clamped * w + line) * 4;
        };
        let rSum = 0, gSum = 0, bSum = 0, aSum = 0;
        for (let i = -radius; i <= radius; i++) {
            const idx = getIdx(i);
            rSum += pixels[idx]; gSum += pixels[idx + 1]; bSum += pixels[idx + 2]; aSum += pixels[idx + 3];
        }
        for (let pos = 0; pos < lineLength; pos++) {
            const idx = getIdx(pos);
            out[idx] = rSum / windowSize;
            out[idx + 1] = gSum / windowSize;
            out[idx + 2] = bSum / windowSize;
            out[idx + 3] = aSum / windowSize;
            const removeIdx = getIdx(pos - radius);
            const addIdx = getIdx(pos + radius + 1);
            rSum += pixels[addIdx] - pixels[removeIdx];
            gSum += pixels[addIdx + 1] - pixels[removeIdx + 1];
            bSum += pixels[addIdx + 2] - pixels[removeIdx + 2];
            aSum += pixels[addIdx + 3] - pixels[removeIdx + 3];
        }
    }
    pixels.set(out);
}

function boxBlurCanvasContext(ctx, width, height, radius) {
    if (radius < 1) return;
    const imageData = ctx.getImageData(0, 0, width, height);
    const px = imageData.data;
    // 3번 반복하면 박스 블러가 가우시안 블러와 거의 비슷하게 부드러워진다.
    for (let pass = 0; pass < 3; pass++) {
        boxBlurPass(px, width, height, radius, true);
        boxBlurPass(px, width, height, radius, false);
    }
    ctx.putImageData(imageData, 0, 0);
}

// 저장할 때 캔버스가 CSS의 filter:blur()를 지원하지 않아서(무시하고 그냥 그림), 미리보기 화면에서는
// 블러가 보여도 저장한 이미지에는 블러가 안 걸린 원본 사진이 그대로 나왔었다.
// 그래서 저장 직전에 배경 사진을 캔버스에 실제로 흐리게(픽셀 자체를) "구워서" 이미지로 바꿔치기하고,
// CSS filter는 꺼둔다 — 이러면 저장 라이브러리가 "그냥 흐린 사진"을 찍는 것뿐이라 문제없이 반영된다.
function bakeBackgroundBlurForCapture() {
    return new Promise((resolve) => {
        const bgLayer = document.getElementById("bgImageLayer");
        const blurEl = document.getElementById("bgImageBlur");
        if (!bgLayer || !blurEl) { resolve(); return; }
        const blurPx = parseFloat(blurEl.value) || 0;
        // ⚠️ 배경이 인라인 style이 아니라 프리셋 등 다른 방식(class 등)으로 적용됐을 수도 있어서,
        // 인라인 style만 보지 않고 getComputedStyle로 "최종적으로 실제 적용된" backgroundImage 값을
        // 읽는다 — 이러면 어떤 방식으로 배경이 걸렸든 항상 정확히 잡아낸다.
        const bgImageCss = bgLayer.style.backgroundImage || getComputedStyle(bgLayer).backgroundImage;
        const match = bgImageCss && bgImageCss.match(/url\((?:"|')?([^"')]+)(?:"|')?\)/);
        if (!blurPx) { console.warn("[블러 굽기] 블러 값이 0이라 건너뜀"); resolve(); return; }
        if (!match) { console.warn("[블러 굽기] 배경 이미지를 못 찾음. backgroundImage =", bgImageCss); resolve(); return; }

        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
            try {
                const rect = bgLayer.getBoundingClientRect();
                const containerW = Math.max(1, Math.round(rect.width));
                const containerH = Math.max(1, Math.round(rect.height));
                const sizePercent = parseFloat(document.getElementById("bgImageSize")?.value) || 100;
                const posX = parseFloat(document.getElementById("bgImageX")?.value);
                const posY = parseFloat(document.getElementById("bgImageY")?.value);
                const posXVal = isNaN(posX) ? 50 : posX;
                const posYVal = isNaN(posY) ? 50 : posY;

                // background-size: N% (한 값만 지정 → 가로 기준, 세로는 원본 비율 유지)와
                // background-position: X% Y%의 실제 CSS 계산 공식 그대로 좌표를 구한다.
                const displayedW = containerW * (sizePercent / 100);
                const displayedH = displayedW * (img.naturalHeight / img.naturalWidth);
                const offsetX = (containerW - displayedW) * (posXVal / 100);
                const offsetY = (containerH - displayedH) * (posYVal / 100);

                const pad = Math.ceil(blurPx * 3); // 블러 때 가장자리가 비쳐 보이지 않도록 여유 공간을 둔다

                // ⚠️ 저장은 scale:2로 두 배 해상도로 찍는데, 여기서 구운 배경 이미지가 화면 표시
                // 크기(1배) 그대로면 저장할 때 두 배로 늘어나면서 화질이 뚝 떨어졌었다.
                // 그래서 실제 그리는 캔버스 자체를 EXPORT_SCALE배 더 크게 만들고(블러 반경도 같이 배율
                // 적용), CSS로 보여주는 크기(backgroundSize)만 원래 크기로 맞춰서 고해상도를 유지한다.
                // 단, 픽셀 단위 블러는 계산량이 크므로 캔버스 자체 해상도는 EXPORT_SCALE 그대로 쓰되
                // 블러 반경은 너무 커지지 않게 적당히 맞춘다.
                const EXPORT_SCALE = getExportScale(els.captureArea);
                const off = document.createElement("canvas");
                off.width = (containerW + pad * 2) * EXPORT_SCALE;
                off.height = (containerH + pad * 2) * EXPORT_SCALE;
                const ctx = off.getContext("2d");
                ctx.drawImage(
                    img,
                    (offsetX + pad) * EXPORT_SCALE,
                    (offsetY + pad) * EXPORT_SCALE,
                    displayedW * EXPORT_SCALE,
                    displayedH * EXPORT_SCALE
                );
                boxBlurCanvasContext(ctx, off.width, off.height, Math.round(blurPx * EXPORT_SCALE));

                bgLayer.setAttribute("data-orig-bg-image", bgImageCss);
                bgLayer.setAttribute("data-orig-bg-filter", bgLayer.style.filter || "");
                bgLayer.setAttribute("data-orig-bg-size", bgLayer.style.backgroundSize || "");
                bgLayer.setAttribute("data-orig-bg-position", bgLayer.style.backgroundPosition || "");
                bgLayer.setAttribute("data-orig-bg-repeat", bgLayer.style.backgroundRepeat || "");

                bgLayer.style.backgroundImage = `url(${off.toDataURL("image/png")})`;
                bgLayer.style.backgroundSize = `${containerW + pad * 2}px ${containerH + pad * 2}px`;
                bgLayer.style.backgroundPosition = `-${pad}px -${pad}px`;
                bgLayer.style.backgroundRepeat = "no-repeat";
                bgLayer.style.filter = "none";
            } catch (e) {
                console.warn("배경 블러 굽기 실패:", e);
            }
            resolve();
        };
        img.onerror = () => resolve();
        img.src = match[1];
    });
}

function restoreBackgroundBlurAfterCapture() {
    const bgLayer = document.getElementById("bgImageLayer");
    if (!bgLayer || !bgLayer.hasAttribute("data-orig-bg-image")) return;
    bgLayer.style.backgroundImage = bgLayer.getAttribute("data-orig-bg-image");
    bgLayer.style.filter = bgLayer.getAttribute("data-orig-bg-filter");
    bgLayer.style.backgroundSize = bgLayer.getAttribute("data-orig-bg-size");
    bgLayer.style.backgroundPosition = bgLayer.getAttribute("data-orig-bg-position");
    bgLayer.style.backgroundRepeat = bgLayer.getAttribute("data-orig-bg-repeat");
    ["data-orig-bg-image", "data-orig-bg-filter", "data-orig-bg-size", "data-orig-bg-position", "data-orig-bg-repeat"].forEach((attr) => bgLayer.removeAttribute(attr));
}

// ---- 본문창 위 버튼들이 쓰는 선택 영역 ----
// 아이폰은 버튼이나 고르기 칸을 누르는 순간 본문 선택이 풀릴 수 있다 (대사 블록 속 글자는 특히 잘 풀린다).
// 그래서 마지막으로 드래그한 선택을 기억해 두고, 버튼을 누른 순간 막 풀렸으면 그걸 되살린다.
const SELECTION_GRACE_MS = 700;
let toolbarSavedRange = null;
let lastEditorSelection = null; // { range, lostAt }

function currentEditorRange() {
    const selection = window.getSelection();
    if (!els.editor || !selection || !selection.rangeCount) return null;
    const range = selection.getRangeAt(0);
    return els.editor.contains(range.commonAncestorContainer) ? range : null;
}
document.addEventListener("selectionchange", () => {
    const range = currentEditorRange();
    if (range && !range.collapsed) lastEditorSelection = { range: range.cloneRange(), lostAt: 0 };
    else if (lastEditorSelection && !lastEditorSelection.lostAt) lastEditorSelection.lostAt = performance.now();
});
document.querySelector(".editor-toolbar")?.addEventListener("pointerdown", () => {
    const range = currentEditorRange();
    const last = lastEditorSelection;
    if (range && !range.collapsed) toolbarSavedRange = range.cloneRange();
    else if (last && !last.range.collapsed && (!last.lostAt || performance.now() - last.lostAt < SELECTION_GRACE_MS)) toolbarSavedRange = last.range.cloneRange();
    else toolbarSavedRange = range ? range.cloneRange() : null;
}, true);

// ---- 대사 글자 칸 ----
// 글자 칸(.dlg-marker-content)은 편집 가능으로 두어 본문과 똑같이 선택된다 (편집 불가면 아이폰에서 일부만 선택되지 않는다).
// 글은 대사 목록(line)에서 그려지므로, 여기서 직접 고쳐지는 것만 막는다.
["beforeinput", "paste", "cut", "drop", "keydown"].forEach((type) => els.editor.addEventListener(type, (e) => {
    if (type === "keydown" && e.key !== "Enter") return;
    const range = currentEditorRange();
    const inside = type === "drop" ? markerOf(e.target) : range && markerOf(range.startContainer) && markerOf(range.startContainer) === markerOf(range.endContainer);
    if (!inside) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (type !== "keydown") showToast("대사 글은 [대사] 탭의 목록에서 고칠 수 있어요.");
}, true));

// 본문에 선택(또는 커서)이 없으면 안내하고 null을 돌려준다
function requireEditorRange(message) {
    let range = currentEditorRange();
    const use = (next) => {
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(next);
        range = currentEditorRange();
    };
    if ((!range || range.collapsed) && toolbarSavedRange && els.editor.contains(toolbarSavedRange.commonAncestorContainer)) use(toolbarSavedRange);
    toolbarSavedRange = null;
    if (!range) showToast(message || "먼저 본문에서 글자를 드래그해 선택해 주세요.");
    return range;
}

[["btnBold", "bold", "bold"], ["btnItalic", "italic", "italic"], ["btnStrike", "strikeThrough", "strike"]].forEach(([id, cmd, key]) => {
    document.getElementById(id).addEventListener("click", () => {
        const range = requireEditorRange();
        if (!range || !toggleDialogueStyle(range, key)) return; // 대사 블록 안의 글자는 dialogue-format.js가 맡는다
        document.execCommand(cmd, false, null);
        updateCanvas();
    });
});

document.getElementById("btnQuoteWrap").addEventListener("click", () => {
    const range = requireEditorRange();
    if (!range || !quoteDialogueText(range)) return;
    const selection = window.getSelection();
    if (range.collapsed) {
        document.execCommand("insertText", false, '""');
        if (selection.modify) selection.modify("move", "backward", "character"); // 따옴표 사이에서 바로 이어 쓰게
        updateCanvas();
        return;
    }
    // 선택한 글을 다시 쓰지 않고 양 끝에만 따옴표를 넣는다 (예전엔 여러 문단이 한 줄로 합쳐지고 굵게 등이 풀렸다)
    const texts = [];
    const walker = document.createTreeWalker(els.editor, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const n = walker.currentNode;
        if (!range.intersectsNode(n) || n.parentElement.closest('[contenteditable="false"]')) continue;
        const from = n === range.startContainer ? range.startOffset : 0;
        const to = n === range.endContainer ? range.endOffset : n.length;
        if (to > from) texts.push([n, from, to]);
    }
    if (!texts.length) return;
    const [firstNode, from] = texts[0];
    const [lastNode, , to] = texts[texts.length - 1];
    selection.collapse(lastNode, to);
    document.execCommand("insertText", false, '"');
    selection.collapse(firstNode, from);
    document.execCommand("insertText", false, '"');
    updateCanvas();
});

document.getElementById("btnSubText").addEventListener("click", () => {
    const range = requireEditorRange();
    if (!range || !formatDialogueText(range, (st) => Object.assign(st, { color: "@sub" }))) return;
    document.execCommand("foreColor", false, els.subTextColor?.value || "#64748b");
    if (typeof syncLiveHighlights === "function") syncLiveHighlights();
    updateCanvas();
});

// rgb(...)/rgba(...) 문자열을 받아 밝기를 계산해 대비되는 흑/백을 반환
function getContrastColor(colorStr) {
    const nums = (colorStr || "").match(/[\d.]+/g);
    if (!nums || nums.length < 3) return "#ffffff";
    const [r, g, b] = nums.map(Number);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.55 ? "#000000" : "#ffffff";
}

// 반전 색상 = "선택한 글자색". 글자에 따로 색을 입힌 경우(보조색 등)엔 그 색을, 아무 색도
// 안 입힌 기본 글자는 설정에서 고른 본문 글자색(globalTextColor)을 쓴다.
// (편집창 안의 기본 글자는 화면용 어두운 색이라 computedStyle을 그대로 쓰면 고른 색과 달라진다)
function getInvertSourceColor(el) {
    for (let n = el; n && n !== els.editor; n = n.parentElement) {
        if ((n.style && n.style.color) || (n.tagName === "FONT" && n.getAttribute("color"))) {
            return window.getComputedStyle(n).color;
        }
    }
    const picked = els.globalTextColor && hexToRgb(els.globalTextColor.value);
    return picked || window.getComputedStyle(el).color;
}

// 선택 영역의 각 글자가 가진 "현재 글자색"을 그대로 배경색으로 바꾸고,
// 글자색은 그 배경과 대비되는 색(흰/검)으로 반전시킨다.
function applyInvertToSelection() {
    const selection = window.getSelection();
    if (!selection.rangeCount || selection.isCollapsed) return false;
    if (!els.editor.contains(selection.anchorNode)) return false;

    document.execCommand("fontSize", false, "7");

    const markers = els.editor.querySelectorAll('font[size="7"]');
    markers.forEach((marker) => {
        const walker = document.createTreeWalker(marker, NodeFilter.SHOW_TEXT, null, false);
        const textNodes = [];
        let node;
        while ((node = walker.nextNode())) textNodes.push(node);

        textNodes.forEach((textNode) => {
            if (!textNode.nodeValue || !textNode.parentElement) return;
            const computedColor = getInvertSourceColor(textNode.parentElement);
            const span = document.createElement("span");
            span.style.backgroundColor = computedColor;
            span.style.color = getContrastColor(computedColor);
            span.style.display = "inline";
            span.style.boxDecorationBreak = "clone";
            span.style.webkitBoxDecorationBreak = "clone";
            textNode.parentNode.insertBefore(span, textNode);
            span.appendChild(textNode);
        });

        const parent = marker.parentNode;
        while (marker.firstChild) parent.insertBefore(marker.firstChild, marker);
        parent.removeChild(marker);
    });

    return true;
}

document.getElementById("btnInvertHighlight").addEventListener("click", () => {
    const range = requireEditorRange();
    if (!range || (!range.collapsed && !invertDialogueText(range))) return;
    if (applyInvertToSelection()) updateCanvas();
    else showToast("먼저 본문에서 글자를 드래그해 선택해 주세요.");
});

// 굵게 · 기울임을 먼저 한 글자에 형광펜을 칠하면 브라우저가 <span>을 새로 만들지 않고 <b> · <i> 태그에 배경색을 붙인다.
// 저장할 때 줄별로 나누기 · 색 바꾸기 · 투명도는 모두 span만 찾으므로, 배경색을 안쪽 span으로 옮겨 둔다.
// (안 그러면 여러 줄에 걸친 형광펜이 저장본에서 네모 하나로 나오고, 같은 줄에 있던 다른 글자를 덮어서 글자가 사라진다.
//  예전에 칠해 둔 글도 여기서 고쳐진다)
function moveHighlightsToSpans() {
    const tags = ["b", "strong", "i", "em", "s", "strike", "del", "u", "font", "a", "code", "mark", "small", "sub", "sup"].map((t) => `${t}[style*="background"]`).join();
    const found = Array.from(els.editor.querySelectorAll(tags)).filter((el) => el.style.backgroundColor && !el.closest('[contenteditable="false"]'));
    if (!found.length) return;
    // 글자 노드는 그대로 옮기므로 선택했던 자리를 다시 잡아 줄 수 있다
    const sel = window.getSelection();
    const saved = sel.rangeCount && els.editor.contains(sel.anchorNode) ? [sel.anchorNode, sel.anchorOffset, sel.focusNode, sel.focusOffset] : null;
    found.forEach((el) => {
        const bg = el.style.backgroundColor;
        el.style.removeProperty("background-color");
        if (!el.getAttribute("style")) el.removeAttribute("style");
        if (bg === "transparent" || !el.textContent) return;
        const span = document.createElement("span");
        span.style.cssText = `background-color:${bg};display:inline;box-decoration-break:clone;-webkit-box-decoration-break:clone;`;
        span.append(...el.childNodes);
        el.appendChild(span);
    });
    if (saved) {
        try { sel.setBaseAndExtent(...saved); } catch (e) { /* 옮긴 뒤 자리가 달라졌으면 선택만 풀린다 */ }
    }
}

document.getElementById("selHighlight").addEventListener("change", function () {
    const val = this.value;
    if (!val) return;

    let color = "#fef08a";
    if (val === "A") color = els.hlColorA.value;
    if (val === "B") color = els.hlColorB.value;
    if (val === "C") color = els.hlColorC.value;
    this.value = "";
    const range = requireEditorRange();
    if (!range || !formatDialogueText(range, (st) => Object.assign(st, { bg: `@${val}` }))) return;
    document.execCommand("backColor", false, color);
    for (let span of els.editor.getElementsByTagName("span")) {
        if (!markerOf(span) && span.style.backgroundColor && span.style.backgroundColor !== "transparent") {
            span.style.display = "inline";
            span.style.boxDecorationBreak = "clone";
            span.style.webkitBoxDecorationBreak = "clone";
        }
    }
    updateCanvas();
});

const selAlignEl = document.getElementById("selAlign");
if (selAlignEl) {
    selAlignEl.addEventListener("change", function () {
        const val = this.value;
        if (!val) return;
        const cmd = val === "left" ? "justifyLeft" : val === "center" ? "justifyCenter" : "justifyRight";
        this.value = "";
        const range = requireEditorRange("먼저 본문에서 정렬할 문단을 눌러 주세요.");
        if (!range || !alignDialogues(range, val)) return;
        document.execCommand(cmd, false, null);
        updateCanvas();
    });
}

// 선택 영역에만 인라인 스타일(서체/크기 등)을 적용하는 헬퍼.
// execCommand("fontSize", false, "7")로 선택 영역을 <font size="7"> 로 감싼 뒤,
// 그 마커를 원하는 CSS가 적용된 <span>으로 치환한다. (여러 블록/노드에 걸친
// 선택에도 안정적으로 동작하도록 브라우저 내장 로직을 활용)
// 직접 고른 서체 · 크기는 data-user-font / data-user-size에도 적어 둔다.
// (stripStaleTypography가 브라우저가 멋대로 박은 값과 구별해서, 직접 고른 것만 남기도록)
const USER_TYPOGRAPHY = { fontFamily: "userFont", fontSize: "userSize" };
function applyStylesToSelection(styles) {
    const range = requireEditorRange();
    if (!range) return null; // 안내는 이미 했다
    const inDialogue = {};
    if (styles.fontFamily) Object.assign(inDialogue, { font: styles.fontFamily, weight: styles.fontWeight });
    if (styles.fontSize) inDialogue.size = parseFloat(styles.fontSize);
    if (!formatDialogueText(range, (st) => Object.assign(st, inDialogue))) return null;
    if (range.collapsed) return false;
    const applied = [];

    document.execCommand("fontSize", false, "7");

    const markers = els.editor.querySelectorAll('font[size="7"]');
    markers.forEach((marker) => {
        const span = document.createElement("span");
        while (marker.firstChild) span.appendChild(marker.firstChild);
        Object.keys(styles).forEach((prop) => {
            span.style[prop] = styles[prop];
            const key = USER_TYPOGRAPHY[prop];
            if (!key) return;
            span.dataset[key] = styles[prop];
            // 안쪽에 예전에 고른 값이 남아 있으면 그게 이겨 버리므로 지운다
            span.querySelectorAll("span").forEach((el) => { el.style[prop] = ""; delete el.dataset[key]; });
        });
        marker.parentNode.replaceChild(span, marker);
        applied.push(span);
        // 바깥 칸이 똑같은 글자만 감싸고 있으면 옛 값은 필요 없다 (큰 → 작은 크기로 바꿔도 줄 높이가 안 줄던 것)
        for (let up = span.parentElement; up && up !== els.editor && up.tagName === "SPAN" && up.textContent === span.textContent; up = up.parentElement) {
            Object.keys(styles).forEach((prop) => {
                up.style[prop] = "";
                if (prop === "fontSize") up.style.lineHeight = "";
                if (USER_TYPOGRAPHY[prop]) delete up.dataset[USER_TYPOGRAPHY[prop]];
            });
        }
    });
    // 선택을 그대로 살려 둬서, 크기를 바꿔 보다가 이어서 폰트까지 고를 수 있게 한다
    if (applied.length) {
        const last = applied[applied.length - 1];
        window.getSelection().setBaseAndExtent(applied[0], 0, last, last.childNodes.length);
    }
    return true;
}

function applyStyleToSelection(cssProp, cssValue) {
    return applyStylesToSelection({ [cssProp]: cssValue });
}

const selFontFamilyEl = document.getElementById("selFontFamily");
if (selFontFamilyEl) {
    selFontFamilyEl.addEventListener("change", function () {
        const val = this.value;
        this.value = "";
        if (!val) return;
        // 나눔명조에코는 포인트용으로 쓸 때 항상 가장 굵은(800) 스타일로 고정
        const styles = { fontFamily: val };
        if (val === "NanumMyeongjoEco") styles.fontWeight = "800";
        const applied = applyStylesToSelection(styles);
        if (applied) updateCanvas();
        else if (applied === false) showToast("먼저 본문에서 글자를 드래그해 선택해 주세요.");
    });
}

const selFontSizeEl = document.getElementById("selFontSize");
if (selFontSizeEl) {
    selFontSizeEl.addEventListener("change", function () {
        const val = this.value;
        this.value = "";
        if (!val) return;
        const applied = applyStyleToSelection("fontSize", `${val}px`);
        if (applied) updateCanvas();
        else if (applied === false) showToast("먼저 본문에서 글자를 드래그해 선택해 주세요.");
    });
}

function onClick(id, handler) {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", handler);
}

// 첫 줄은 <div> 없이 글자만 들어 있을 수 있다 → 줄 단위로 <div>를 씌워 문단으로 만든다
function wrapLooseEditorLines(root = els.editor) {
    let line = null;
    Array.from(root.childNodes).forEach((n) => {
        if (n.nodeType === Node.ELEMENT_NODE && /^(DIV|P|H[1-6])$/.test(n.tagName)) { line = null; return; }
        if (n.nodeName === "BR") {
            if (line) n.remove();
            else { const d = document.createElement("div"); n.replaceWith(d); d.appendChild(n); }
            line = null;
            return;
        }
        if (!line) { line = document.createElement("div"); n.before(line); }
        line.appendChild(n);
    });
}

// 강조선 · 박스인용: 선택(커서)이 걸친 문단 전체에 켜고, 이미 켜져 있으면 끈다.
function toggleParagraphClass(cls) {
    const range = requireEditorRange("먼저 본문에서 문단을 눌러 주세요.");
    if (!range || !toggleDialogueBox(range, cls)) return;
    const selection = window.getSelection();
    const keep = [range.startContainer, range.startOffset, range.endContainer, range.endOffset];
    wrapLooseEditorLines();
    const fixed = keep[0] !== els.editor && keep[2] !== els.editor;
    if (fixed) selection.setBaseAndExtent(...keep);
    const picked = Array.from(els.editor.children).filter((el) => (fixed ? selection.getRangeAt(0) : range).intersectsNode(el));
    // 대사 블록 · 사진 · 가로선처럼 글이 아닌 것은 건너뛴다
    const targets = picked.filter((el) => el.contentEditable !== "false" && !el.matches(".hr-divider, .editor-image-block, .template-block"));
    if (!targets.length) return;

    if (targets.every((el) => el.classList.contains(cls))) {
        targets.forEach((el) => { el.classList.remove(cls); if (!el.className) el.removeAttribute("class"); });
    } else if (targets.length === 1) {
        targets[0].classList.add(cls);
    } else {
        // 나란히 붙은 문단끼리 한 상자로 묶는다
        let box = null;
        picked.forEach((el) => {
            if (!targets.includes(el)) { box = null; return; }
            if (!box) { box = document.createElement("div"); box.className = cls; el.before(box); }
            el.classList.remove(cls);
            if (!el.className) el.removeAttribute("class");
            box.appendChild(el);
        });
    }
    if (fixed) selection.setBaseAndExtent(...keep);
    updateCanvas();
    pushHistory(true);
}
onClick("btnQuoteLine", () => toggleParagraphClass("dialogue-line"));
onClick("btnBoxQuote", () => toggleParagraphClass("box-quote"));

onClick("btnInsertFootnote", () => {
    const selection = window.getSelection();
    if (!selection.rangeCount || !els.editor || !els.editor.contains(selection.getRangeAt(0).commonAncestorContainer)) {
        showToast("본문 안에서 각주를 넣을 위치를 먼저 눌러주세요.");
        return;
    }
    const range = selection.getRangeAt(0);
    if (markerOf(range.endContainer)) {
        showToast("대사 안에는 각주를 넣을 수 없어요. 본문 글에 넣어 주세요.");
        return;
    }

    const note = { id: uid(), text: "" };
    footnotes.push(note);

    const marker = document.createElement("sup");
    marker.className = "footnote-marker";
    marker.dataset.footnoteId = note.id;
    marker.contentEditable = "false";
    const footnoteColor = document.getElementById("footnoteColor")?.value || "#2563eb";
    marker.style.cssText = `font-size:0.7em;color:${footnoteColor};font-weight:700;margin:0 1px;user-select:none;`;
    marker.textContent = "•"; // 실제 번호는 renumberFootnoteMarkers()가 바로 매겨준다
    range.collapse(false); // 글자를 선택한 채 눌러도 글자를 지우지 않고 그 뒤에 붙인다
    // 전체 선택이면 끝이 문단 "바깥"이라 번호가 다음 줄로 밀린다 → 마지막 문단 안쪽 끝으로 옮긴다
    const before = range.startContainer === els.editor ? els.editor.childNodes[range.startOffset - 1] : null;
    if (before && before.nodeType === Node.ELEMENT_NODE && before.contentEditable !== "false" && before.nodeName !== "BR") {
        range.selectNodeContents(before);
        range.collapse(false);
    }
    range.insertNode(marker);

    // 마커 뒤로 커서를 옮겨서 계속 이어 타이핑할 수 있게 한다.
    const newRange = document.createRange();
    newRange.setStartAfter(marker);
    newRange.collapse(true);
    selection.removeAllRanges();
    selection.addRange(newRange);

    renumberFootnoteMarkers();
    renderFootnoteList();
    updateCanvas();
    if (typeof pushHistory === "function") pushHistory(true);
});

onClick("btnInsertDivider", () => {
    let range = requireEditorRange("먼저 본문에서 가로선을 넣을 위치를 눌러 주세요.");
    if (!range) return;
    let selection = window.getSelection();
    let divider = document.createElement("div");
    divider.classList.add("hr-divider");
    divider.contentEditable = "false";
    range.collapse(false); // 선택한 글자는 지우지 않고 그 뒤에 넣는다
    moveRangeOutOfDialogue(range);
    range.insertNode(divider);

    let newLine = document.createElement("div");
    newLine.appendChild(document.createElement("br"));
    divider.after(newLine);

    const newRange = document.createRange();
    newRange.setStart(newLine, 0);
    newRange.collapse(true);
    selection.removeAllRanges();
    selection.addRange(newRange);

    updateCanvas();
    pushHistory(true);
});

// 직접 작성한 HTML 코드를 본문에 블록으로 삽입한다. 다른 특수 블록들(대사·구분선 등)과 똑같이
// contenteditable=false로 넣어서 실수로 안이 깨지는 걸 막고, normalizeParagraphs에서
// .html-embed-block도 그대로 보존하도록 등록해뒀다(캔버스에도 입력한 그대로 나옴).
onClick("btnInsertHtmlBlock", () => {
    const html = window.prompt("본문에 넣을 HTML 코드를 붙여넣어 주세요:");
    if (!html || !html.trim()) return;
    if (!els.editor) return;

    const selection = window.getSelection();
    let range;
    if (selection && selection.rangeCount && els.editor.contains(selection.anchorNode)) {
        range = selection.getRangeAt(0);
    } else {
        range = document.createRange();
        range.selectNodeContents(els.editor);
        range.collapse(false);
    }

    const block = document.createElement("div");
    block.className = "html-embed-block";
    block.contentEditable = "false";
    block.innerHTML = html;

    range.collapse(false); // 선택한 글자는 지우지 않고 그 뒤에 넣는다
    moveRangeOutOfDialogue(range);
    range.insertNode(block);

    const newLine = document.createElement("div");
    newLine.appendChild(document.createElement("br"));
    block.after(newLine);

    const newRange = document.createRange();
    newRange.setStart(newLine, 0);
    newRange.collapse(true);
    if (selection) {
        selection.removeAllRanges();
        selection.addRange(newRange);
    }

    updateCanvas();
    if (typeof pushHistory === "function") pushHistory(true);
});

function insertInlineBlock(html) {
    if (!els.editor) return;
    els.editor.focus();

    const wrapper = document.createElement("div");
    wrapper.innerHTML = html.trim();
    const node = wrapper.firstElementChild;
    if (!node) return;

    const selection = window.getSelection();
    if (selection && selection.rangeCount && els.editor.contains(selection.anchorNode)) {
        const range = selection.getRangeAt(0);
        if (markerOf(range.endContainer)) moveRangeOutOfDialogue(range);
        else range.deleteContents();
        range.insertNode(node);
    } else {
        els.editor.appendChild(node);
    }

    const trailer = document.createElement("div");
    trailer.appendChild(document.createElement("br"));
    node.after(trailer);

    const field = node.querySelector(".tpl-field");
    if (field && selection) {
        const newRange = document.createRange();
        newRange.selectNodeContents(field);
        newRange.collapse(true);
        selection.removeAllRanges();
        selection.addRange(newRange);
    }

    closeSheetPanel();
    updateCanvas();
    pushHistory(true);
}

// ==== 대사 탭: 캐릭터 관리 ====
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function uid() {
    return "c" + Math.random().toString(36).slice(2, 9);
}

let characters = [];
let editingCharacterId = null;
let pendingCharAvatarData = null;

let __charSaveWarned = false;
function saveCharactersToStorage() {
    try {
        localStorage.setItem("quoteStudioCharacters", JSON.stringify(characters));
        __charSaveWarned = false;
        return true;
    } catch (e) {
        console.warn("캐릭터 저장 실패:", e);
        if (!__charSaveWarned) {
            __charSaveWarned = true;
            alert("캐릭터를 저장하지 못했어요. 기기 저장 공간이 부족해요. 쓰지 않는 캐릭터를 지우거나 프로필 사진을 바꿔 주세요.");
        }
        return false;
    }
}

// ==== 프로필 사진 저장용 축소 ====
// 폰 사진 원본(수 MB)을 그대로 넣으면 캐릭터 저장소(브라우저 기본 저장소, 약 5MB)가 바로 차서
// 저장이 조용히 실패했어요. 저장 전에 긴 변 640px로 줄여 수십 KB로 만들어요.
// 투명한 부분이 있으면 PNG, 아니면 JPEG로 저장해요.
const AVATAR_MAX_SIDE = 640;
const AVATAR_SHRINK_OVER = 300 * 1024; // 이보다 큰 기존 사진은 불러올 때 줄여서 다시 저장
function shrinkAvatarDataUrl(dataUrl) {
    return new Promise((resolve) => {
        if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image")) return resolve(dataUrl);
        const img = new Image();
        img.onload = () => {
            try {
                const w0 = img.naturalWidth, h0 = img.naturalHeight;
                if (!w0 || !h0) return resolve(dataUrl);
                // 반씩 나눠 줄여서 잔무늬 없이 축소
                let src = img, w = w0, h = h0;
                const k = Math.min(1, AVATAR_MAX_SIDE / Math.max(w0, h0));
                const tw = Math.max(1, Math.round(w0 * k)), th = Math.max(1, Math.round(h0 * k));
                while (w / 2 >= tw && h / 2 >= th) {
                    const c = document.createElement("canvas");
                    c.width = Math.round(w / 2); c.height = Math.round(h / 2);
                    const cx = c.getContext("2d");
                    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = "high";
                    cx.drawImage(src, 0, 0, c.width, c.height);
                    src = c; w = c.width; h = c.height;
                }
                const out = document.createElement("canvas");
                out.width = tw; out.height = th;
                const ox = out.getContext("2d");
                ox.imageSmoothingEnabled = true; ox.imageSmoothingQuality = "high";
                ox.drawImage(src, 0, 0, tw, th);
                let transparent = false;
                try {
                    const d = ox.getImageData(0, 0, tw, th).data;
                    for (let i = 3; i < d.length; i += 16) { if (d[i] < 250) { transparent = true; break; } }
                } catch (e) {}
                const res = transparent ? out.toDataURL("image/png") : out.toDataURL("image/jpeg", 0.9);
                resolve(res && res.length < dataUrl.length ? res : dataUrl);
            } catch (e) {
                resolve(dataUrl);
            }
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
    });
}

// 예전에 원본 크기로 저장된 프로필 사진을 줄여서 공간을 되찾아요.
async function shrinkStoredAvatars() {
    let changed = false;
    for (const c of characters) {
        if (c && typeof c.avatarData === "string" && c.avatarData.length > AVATAR_SHRINK_OVER) {
            const small = await shrinkAvatarDataUrl(c.avatarData);
            if (small !== c.avatarData) { c.avatarData = small; changed = true; }
        }
    }
    if (changed) {
        saveCharactersToStorage();
        renderCharacterList();
        if (typeof renderDialogueLineList === "function") renderDialogueLineList();
        updateCanvas();
    }
}

function loadCharactersFromStorage() {
    try {
        const raw = localStorage.getItem("quoteStudioCharacters");
        characters = raw ? JSON.parse(raw) : [];
    } catch (e) {
        characters = [];
    }
}

// ---- 페어: 캐릭터를 커플별로 묶는다 (c.pair = 페어 이름). 고른 페어의 캐릭터만 목록에 보인다 ----
const PAIR_FILTER_KEY = "cameliaPairFilter";
const NO_PAIR = "\u0000none"; // 페어를 안 정한 캐릭터만 보기
let pairFilter = "";          // "" = 전체
try { pairFilter = localStorage.getItem(PAIR_FILTER_KEY) || ""; } catch (e) {}

const pairOf = (c) => (c.pair || "").trim();
const getPairNames = () => [...new Set(characters.map(pairOf).filter(Boolean))];
const currentPairName = () => (pairFilter && pairFilter !== NO_PAIR ? pairFilter : "");

function setPairFilter(value) {
    pairFilter = value;
    try { localStorage.setItem(PAIR_FILTER_KEY, value); } catch (e) {}
    renderCharacterList();
}

function makePairChip(label, active, onPick) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `pair-chip${active ? " active" : ""}`;
    chip.textContent = label;
    chip.addEventListener("click", onPick);
    return chip;
}

function renderPairFilter() {
    const box = document.getElementById("characterPairs");
    if (!box) return;
    const names = getPairNames();
    const hasLoose = characters.some((c) => !pairOf(c));
    // 고른 페어가 없어졌으면(이름 바꿈 · 삭제) 전체로
    if (pairFilter && !(pairFilter === NO_PAIR ? hasLoose && names.length : names.includes(pairFilter))) pairFilter = "";
    box.innerHTML = "";
    box.style.display = names.length ? "" : "none";
    if (!names.length) return;
    box.appendChild(makePairChip("전체", !pairFilter, () => setPairFilter("")));
    names.forEach((n) => box.appendChild(makePairChip(n, pairFilter === n, () => setPairFilter(n))));
    if (hasLoose) box.appendChild(makePairChip("페어 없음", pairFilter === NO_PAIR, () => setPairFilter(NO_PAIR)));
    if (currentPairName()) {
        const rename = makePairChip("✎ 이름 바꾸기", false, () => {
            const from = currentPairName();
            const to = (window.prompt("페어 이름", from) || "").trim();
            if (!to || to === from) return;
            characters.forEach((c) => { if (pairOf(c) === from) c.pair = to; });
            saveCharactersToStorage();
            setPairFilter(to);
        });
        rename.classList.add("pair-chip-edit");
        box.appendChild(rename);
    }
}

function renderCharacterList() {
    const container = document.getElementById("characterList");
    if (!container) return;
    container.innerHTML = "";
    renderPairFilter();

    if (characters.length === 0) {
        const empty = document.createElement("div");
        empty.style.cssText = "text-align:center;font-size:12px;color:var(--text-muted);padding:12px 0;";
        empty.textContent = "등록된 캐릭터가 없어요.";
        container.appendChild(empty);
        return;
    }

    // 전체를 볼 때는 페어끼리 모아서 페어 이름을 머리말로 단다
    const names = getPairNames();
    const shown = pairFilter
        ? characters.filter((c) => (pairFilter === NO_PAIR ? !pairOf(c) : pairOf(c) === pairFilter))
        : [...names, ""].flatMap((n) => characters.filter((c) => pairOf(c) === n));
    let heading = null;
    shown.forEach((c) => {
        if (!pairFilter && names.length && pairOf(c) !== heading) {
            heading = pairOf(c);
            const head = document.createElement("div");
            head.className = "pair-heading";
            head.textContent = heading || "페어 없음";
            container.appendChild(head);
        }
        const row = document.createElement("div");
        row.className = "char-chip-row";

        const avatar = document.createElement("div");
        avatar.className = "char-chip-avatar";
        if (c.avatarData) avatar.style.backgroundImage = `url(${c.avatarData})`;
        if (c.color) avatar.style.boxShadow = `0 0 0 2px ${c.color}`;

        const name = document.createElement("div");
        name.className = "char-chip-name";
        name.textContent = c.name || "이름 없음";
        // 각주 번호를 이름 옆에 작게 보여준다
        const numTag = document.createElement("sup");
        numTag.textContent = ` ${getCharacterNoteNum(c)}`;
        numTag.style.cssText = "font-size:0.7em;opacity:0.55;margin-left:2px;";
        name.appendChild(numTag);

        const insertBtn = document.createElement("button");
        insertBtn.type = "button";
        insertBtn.className = "char-chip-insert";
        insertBtn.textContent = "대사 추가";
        insertBtn.addEventListener("click", () => addDialogueLine(c.id));

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "char-chip-edit";
        editBtn.textContent = "편집";
        editBtn.addEventListener("click", () => openCharacterEditor(c.id));

        row.appendChild(avatar);
        row.appendChild(name);
        row.appendChild(insertBtn);
        row.appendChild(editBtn);
        container.appendChild(row);
    });
}

// 캐릭터 편집칸의 페어: 직접 쓰거나 아래에서 이미 있는 페어를 누른다
function setEditorPair(value) {
    const input = document.getElementById("charEditorPair");
    const box = document.getElementById("charEditorPairs");
    if (!input || !box) return;
    input.value = value;
    const names = getPairNames();
    box.innerHTML = "";
    box.style.display = names.length ? "" : "none";
    names.forEach((n) => box.appendChild(makePairChip(n, n === value, () => {
        setEditorPair(input.value.trim() === n ? "" : n);
        refreshAutoNoteNum();
    })));
}
// 새 캐릭터의 번호를 직접 고치지 않았으면, 고른 페어에 맞는 다음 번호로 바꿔 준다
function refreshAutoNoteNum() {
    const num = document.getElementById("charEditorNoteNum");
    if (editingCharacterId || !num || num.value !== num.dataset.auto) return;
    num.value = num.dataset.auto = String(nextFreeNoteNum(document.getElementById("charEditorPair").value.trim()));
}
document.getElementById("charEditorPair")?.addEventListener("input", function () {
    document.querySelectorAll("#charEditorPairs .pair-chip").forEach((b) => b.classList.toggle("active", b.textContent === this.value.trim()));
    refreshAutoNoteNum();
});

function openCharacterEditor(id) {
    editingCharacterId = id || null;
    pendingCharAvatarData = null;

    const editor = document.getElementById("characterEditor");
    const nameInput = document.getElementById("charEditorName");
    const avatarBox = document.getElementById("charEditorAvatar");
    const deleteBtn = document.getElementById("btnDeleteCharacter");
    const colorInput = document.getElementById("charEditorColor");
    if (!editor || !nameInput || !avatarBox || !deleteBtn) return;

    if (id) {
        const c = characters.find((x) => x.id === id);
        if (!c) return;
        nameInput.value = c.name || "";
        avatarBox.style.backgroundImage = c.avatarData ? `url(${c.avatarData})` : "none";
        avatarBox.dataset.hasImage = c.avatarData ? "true" : "false";
        if (colorInput) colorInput.value = c.color || "#171717";
        const noteInput = document.getElementById("charEditorNoteNum");
        if (noteInput) noteInput.value = getCharacterNoteNum(c);
        setEditorPair(pairOf(c));
        deleteBtn.style.display = "block";
    } else {
        nameInput.value = "";
        avatarBox.style.backgroundImage = "none";
        avatarBox.dataset.hasImage = "false";
        if (colorInput) colorInput.value = "#171717";
        const noteInput = document.getElementById("charEditorNoteNum");
        const pair = currentPairName();
        if (noteInput) noteInput.value = noteInput.dataset.auto = String(nextFreeNoteNum(pair));
        setEditorPair(pair);
        deleteBtn.style.display = "none";
    }

    editor.style.display = "flex";
    editor.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

// 각주 모드에서 대사 끝에 붙는 캐릭터 고유 번호. 직접 정한 값이 없으면 목록 순서를 쓴다.
function getCharacterNoteNum(c) {
    if (!c) return "";
    const own = c.noteNum != null ? String(c.noteNum).trim() : "";
    if (own) return own;
    return String(characters.findIndex((x) => x.id === c.id) + 1);
}
// 새 캐릭터에 줄 번호: 아직 아무도 안 쓰는 가장 작은 숫자
// 같은 페어 안에서 아직 안 쓴 번호 (페어마다 1, 2부터 시작)
function nextFreeNoteNum(pair = "") {
    const used = new Set(characters.filter((c) => pairOf(c) === pair).map((c) => getCharacterNoteNum(c)));
    let n = 1;
    while (used.has(String(n))) n++;
    return n;
}

// 세그먼트 컨트롤(예: 왼쪽/오른쪽 버튼)의 활성 버튼과 숨은 input 값을 코드로 맞춰준다.
function setSegmentedValue(hiddenInputId, value) {
    const hiddenInput = document.getElementById(hiddenInputId);
    if (hiddenInput) hiddenInput.value = value;
    const group = document.querySelector(`.segmented-control[data-target="${hiddenInputId}"]`);
    if (!group) return;
    group.querySelectorAll("button").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-value") === value);
    });
}

function closeCharacterEditor() {
    const editor = document.getElementById("characterEditor");
    if (editor) editor.style.display = "none";
    editingCharacterId = null;
    pendingCharAvatarData = null;
}

function updateExistingDialogueNames(charId) {
    const c = characters.find((x) => x.id === charId);
    if (!c) return;
    renderDialogueLineList();
    dialogueLines.filter((l) => l.charId === charId).forEach((l) => updateDialogueMarkerInEditor(l));
    updateCanvas();
}

function getQuoteChars(style) {
    if (style === "corner") return { open: "「", close: "」" };
    if (style === "none") return { open: "", close: "" };
    return { open: '"', close: '"' };
}

// 대사 탭: 로그/블록 모드에 따라 관련 설정 행을 보이기/숨기기 (프리셋 적용 시에도 재사용)
function syncDialogueModeUI() {
    let mode = document.getElementById("dialogueMode")?.value || "note";
    if (!["log", "block", "note", "scene"].includes(mode)) mode = "log"; // 예전 프리셋에 남은 말풍선 방식
    setSegmentedValue("dialogueMode", mode);
    const isLog = mode === "log";
    const isBlock = mode === "block";
    const isNote = mode === "note";
    const isScene = mode === "scene";
    const on = (id) => !!document.getElementById(id)?.checked;
    const isSplit = isBlock && on("dlgParagraphLayout");
    const hasName = !isNote && on("dlgShowName");
    const hasNum = isNote && on("dlgNoteShowNum");
    const hasAvatar = (isLog && on("dlgShowAvatar")) || (isNote && on("dlgNoteShowAvatar"));

    // 지금 표시 방식에서 실제로 쓰이는 칸만 보여준다 (buildDialogueBlockHTML이 읽는 값과 맞춰 둘 것)
    const visible = {
        dlgScene: isScene,
        dlgParagraphLayout: isBlock,
        dlgShowName: !isNote,
        dlgNameFontSize: hasName && isBlock, // 로그의 이름은 LOG_NAME_SIZE로 고정
        dlgNameSuffix: hasName && (isLog || isSplit),
        dlgNoteShowNum: isNote,
        dlgNoteNumSize: hasNum,
        dlgUseCharColor: hasName || hasNum,
        dlgShowAvatar: isLog,
        dlgAvatarSize: isLog && hasAvatar,
        dlgNoteShowAvatar: isNote,
        dlgNoteAvatarSize: isNote && hasAvatar,
        dlgAvatarShape: hasAvatar,
        dlgNotePos: hasNum || (isNote && hasAvatar),
        dlgQuoteStyle: !isBlock || isSplit,
        dlgShowTranslation: !isNote,
        dlgTranslationPos: isSplit && on("dlgShowTranslation"),
        dlgContinuationGap: isLog,
        dlgNameGap: isBlock && !isSplit && hasName,
        dlgNameColumnWidth: isSplit,
        dlgParagraphIndent: isSplit
    };
    Object.keys(visible).forEach((id) => {
        const row = document.getElementById(`${id}Area`);
        if (row) row.style.display = visible[id] ? "" : "none";
    });
    const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    setText("dlgNameTitle", isNote ? "번호 · 프로필" : isBlock || isScene ? "이름" : "이름 · 프로필");
    setText("dlgTextTitle", isNote ? "대사" : "대사 · 번역");
    setText("dlgUseCharColorLabel", isNote ? "번호에 캐릭터 색 넣기" : "이름에 캐릭터 색 넣기");
    if (isScene && typeof renderDialogueSceneTypes === "function") renderDialogueSceneTypes();
    renderDialogueLineList();
    if (typeof updateCanvas === "function") updateCanvas();
}

// ==== 대사 목록 (셀 형식, JS 배열 + localStorage에 보관 — 탭 이동/새로고침해도 안 지워짐) ====
let dialogueLines = [];

function saveDialogueLinesToStorage() {
    try {
        localStorage.setItem("quoteStudioDialogueLines", JSON.stringify(dialogueLines));
    } catch (e) {
        console.warn("대사 목록 저장 실패:", e);
    }
}

function loadDialogueLinesFromStorage() {
    try {
        const raw = localStorage.getItem("quoteStudioDialogueLines");
        dialogueLines = raw ? JSON.parse(raw) : [];
    } catch (e) {
        dialogueLines = [];
    }
}

// ==== 자동 치환 규칙 (JS 배열 + localStorage — 한 번 등록하면 지우기 전까지 계속 유지) ====
const DEFAULT_REPLACEMENT_RULES = [
    { id: "rp1", find: "......", replace: "·", desc: "말줄임표를 가운데 점으로 — 점 3개당 한 개", enabled: true },
    { id: "rp2", find: "…", replace: "·", desc: "말줄임표(…) 하나를 가운데 점 하나로", enabled: true },
];
let replacementRules = [];

function saveReplacementRulesToStorage() {
    try {
        localStorage.setItem("quoteStudioReplacementRules", JSON.stringify(replacementRules));
    } catch (e) {
        console.warn("치환 규칙 저장 실패:", e);
    }
}

function loadReplacementRulesFromStorage() {
    try {
        const raw = localStorage.getItem("quoteStudioReplacementRules");
        replacementRules = raw ? JSON.parse(raw) : DEFAULT_REPLACEMENT_RULES.map((r) => ({ ...r }));
    } catch (e) {
        replacementRules = DEFAULT_REPLACEMENT_RULES.map((r) => ({ ...r }));
    }
}

function addReplacementRule() {
    replacementRules.push({ id: uid(), find: "", replace: "", desc: "", enabled: true });
    saveReplacementRulesToStorage();
    renderReplacementRuleList();
}

function deleteReplacementRule(id) {
    replacementRules = replacementRules.filter((r) => r.id !== id);
    saveReplacementRulesToStorage();
    renderReplacementRuleList();
    updateCanvas();
}

function renderReplacementRuleList() {
    const container = document.getElementById("replacementRuleList");
    if (!container) return;
    container.innerHTML = "";
    replacementRules.forEach((rule) => {
        const cell = document.createElement("div");
        cell.className = "replacement-rule-cell";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = rule.enabled !== false;
        checkbox.addEventListener("change", () => {
            rule.enabled = checkbox.checked;
            saveReplacementRulesToStorage();
            updateCanvas();
        });

        const findInput = document.createElement("input");
        findInput.type = "text";
        findInput.value = rule.find || "";
        findInput.placeholder = "찾을 글자";
        findInput.addEventListener("input", () => {
            rule.find = findInput.value;
            saveReplacementRulesToStorage();
            updateCanvas();
        });

        const arrow = document.createElement("span");
        arrow.className = "replacement-rule-arrow";
        arrow.textContent = "→";

        const replaceInput = document.createElement("input");
        replaceInput.type = "text";
        replaceInput.value = rule.replace || "";
        replaceInput.placeholder = "바꿀 글자";
        replaceInput.addEventListener("input", () => {
            rule.replace = replaceInput.value;
            saveReplacementRulesToStorage();
            updateCanvas();
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "replacement-rule-delete";
        delBtn.textContent = "×";
        delBtn.addEventListener("click", () => deleteReplacementRule(rule.id));

        cell.appendChild(checkbox);
        cell.appendChild(findInput);
        cell.appendChild(arrow);
        cell.appendChild(replaceInput);
        cell.appendChild(delBtn);
        container.appendChild(cell);
    });
}

// 활성화된 규칙들을 순서대로 텍스트에 적용한다. (본문은 그대로 두고, 캔버스에 그릴 때만 바꿔치기해서
// 보여주는 방식이라 원본 타이핑 내용은 안 건드림 — 실행취소·재수정에 안전함)
function applyReplacementRules(text) {
    let result = text;
    replacementRules.forEach((rule) => {
        if (rule.enabled === false) return;
        if (!rule.find) return;
        result = result.split(rule.find).join(rule.replace ?? "");
    });
    return result;
}

// ==== 각주 (JS 배열 + localStorage — 새로고침해도 안 지워짐) ====
let footnotes = [];

function saveFootnotesToStorage() {
    try {
        localStorage.setItem("quoteStudioFootnotes", JSON.stringify(footnotes));
    } catch (e) {
        console.warn("각주 저장 실패:", e);
    }
}

function loadFootnotesFromStorage() {
    try {
        const raw = localStorage.getItem("quoteStudioFootnotes");
        footnotes = raw ? JSON.parse(raw) : [];
    } catch (e) {
        footnotes = [];
    }
}

// 번호를 "배열 순서"가 아니라 "본문 안에 실제로 놓인 순서"대로 다시 매긴다.
// (각주를 순서와 다르게 넣거나 하나를 지워도 항상 1,2,3...으로 맞게 유지되도록)
function renumberFootnoteMarkers() {
    if (!els.editor) return;
    const markers = Array.from(els.editor.querySelectorAll(".footnote-marker"));
    markers.forEach((m, i) => { m.textContent = String(i + 1); });
    const orderedIds = markers.map((m) => m.dataset.footnoteId);
    footnotes.sort((a, b) => orderedIds.indexOf(a.id) - orderedIds.indexOf(b.id));
    saveFootnotesToStorage();
}

function deleteFootnote(id) {
    pushHistory(true);
    footnotes = footnotes.filter((n) => n.id !== id);
    const marker = els.editor ? els.editor.querySelector(`.footnote-marker[data-footnote-id="${id}"]`) : null;
    if (marker) marker.remove();
    renumberFootnoteMarkers();
    renderFootnoteList();
    updateCanvas();
    pushHistory(true);
}

function renderFootnoteList() {
    const container = document.getElementById("footnoteList");
    if (!container) return;
    container.innerHTML = "";
    footnotes.forEach((note, i) => {
        const cell = document.createElement("div");
        cell.className = "replacement-rule-cell";

        const numLabel = document.createElement("span");
        numLabel.textContent = String(i + 1);
        numLabel.style.cssText = "font-weight:700;flex:0 0 auto;min-width:18px;";

        const input = document.createElement("input");
        input.type = "text";
        input.value = note.text || "";
        input.placeholder = "각주 내용을 입력하세요";
        input.addEventListener("input", () => {
            note.text = input.value;
            saveFootnotesToStorage();
            updateCanvas();
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "replacement-rule-delete";
        delBtn.textContent = "×";
        delBtn.addEventListener("click", () => deleteFootnote(note.id));

        cell.appendChild(numLabel);
        cell.appendChild(input);
        cell.appendChild(delBtn);
        container.appendChild(cell);
    });
}

// 각주 목록을 캔버스 맨 아래에 작은 글씨로 붙여서 보여준다.
function buildFootnoteListHTML() {
    if (footnotes.length === 0) return "";
    const color = document.getElementById("footnoteColor")?.value || "#2563eb";
    const showDivider = document.getElementById("footnoteDividerShow")?.checked !== false;
    const dividerColor = document.getElementById("footnoteDividerColor")?.value || "#787878";
    const dividerWidthRaw = parseFloat(document.getElementById("footnoteDividerWidth")?.value);
    const dividerWidth = isNaN(dividerWidthRaw) ? 1 : Math.max(0.5, dividerWidthRaw);
    const borderStyle = showDivider ? `border-top:${dividerWidth}px solid ${dividerColor};` : "";
    const rows = footnotes.map((note, i) => `<div style="margin-top:2px;"><span style="color:${color};font-weight:700;">${i + 1})</span> ${escapeHtml(note.text || "")}</div>`).join("");
    const align = document.getElementById("footnoteAlign")?.value || "left";
    return `<div style="margin-top:20px;padding-top:10px;${borderStyle}font-size:12px;line-height:1.6;opacity:0.75;text-align:${align};">${rows}</div>`;
}

// 각주 번호(본문 안의 위첨자 마커) 색은 설정을 바꿀 때마다 즉시 반영되도록, updateCanvas가 실행될
// 때마다 편집창 속 마커들의 색을 항상 최신 설정으로 다시 칠한다(대사 블록 새로고침과 같은 방식).
function refreshFootnoteMarkerColors() {
    if (!els.editor) return;
    const color = document.getElementById("footnoteColor")?.value || "#2563eb";
    els.editor.querySelectorAll(".footnote-marker").forEach((marker) => {
        marker.style.color = color;
    });
}

// ==== 대사 블록 사이 간격 (대사 탭 > 간격) ====
// 로그: 다른 인물로 넘어갈 때 "대사(턴) 간 간격", 같은 인물이 이어 말할 때 "같은 인물 연속 대사 간격"
// 블록: 모든 대사 줄 사이에 "대사 줄 사이 간격"
// (예전엔 이 설정값을 읽는 곳이 없어서 숫자를 바꿔도 아무 변화가 없었다)
function isBlankParagraph(el) {
    if (!el || el.classList.contains("dlg-editor-marker")) return false;
    if (el.querySelector("img, hr, .editor-image-block, .html-embed-block, .hr-divider, .template-block, .box-quote")) return false;
    return el.textContent.replace(/[\u200b\s]/g, "") === "";
}
function removeBlankLinesBetweenDialogue(root) {
    if (!root) return;
    root.querySelectorAll(".dlg-editor-marker").forEach((marker) => {
        const blanks = [];
        let prev = marker.previousElementSibling;
        while (prev && isBlankParagraph(prev)) { blanks.push(prev); prev = prev.previousElementSibling; }
        if (prev && prev.classList.contains("dlg-editor-marker")) blanks.forEach((b) => b.remove());
    });
}
function applyDialogueGaps(root) {
    if (!root) return;
    const mode = document.getElementById("dialogueMode")?.value || "note";
    const num = (id, d) => { const v = parseFloat(document.getElementById(id)?.value); return isNaN(v) ? d : v; };
    const lineGap = num("dlgLineGap", 10);
    const contGap = num("dlgContinuationGap", 4);
    root.querySelectorAll(".dlg-editor-marker").forEach((marker) => {
        const prev = marker.previousElementSibling;
        if (!prev || !prev.classList.contains("dlg-editor-marker")) return;
        let gap = lineGap;
        if (mode === "log") {
            const a = dialogueLines.find((l) => l.id === prev.dataset.lineId);
            const b = dialogueLines.find((l) => l.id === marker.dataset.lineId);
            if (a && b && a.charId === b.charId) gap = contGap;
        }
        prev.style.marginBottom = `${gap}px`;
    });
}

function addDialogueLine(charId) {
    const line = { id: uid(), charId, text: "", translation: "", narration: "", stage: "" };
    dialogueLines.push(line);
    saveDialogueLinesToStorage();
    renderDialogueLineList();
    insertDialogueMarkerIntoEditor(line);
    updateCanvas();
    // 새로 추가된 칸이 어디 있는지 바로 보이도록 스크롤한다. 커서는 insertDialogueMarkerIntoEditor에서
    // 이미 편집창의 새 빈 줄로 옮겨놨으니(지문 바로 입력 가능), 여기서 다시 사이드바로 뺏지 않는다.
    const container = document.getElementById("dialogueLineList");
    if (container) {
        const lastCell = container.querySelector(".dialogue-line-cell:last-child");
        if (lastCell) lastCell.scrollIntoView({ block: "center", behavior: "smooth" });
    }
}

// 대사 하나(line)를 현재 설정(로그/블록/단락분리, 이름표시, 따옴표, 색상, 프사, 번역, 폰트 등)에 맞춰
// 실제로 화면·저장본에 그려질 모양 그대로 HTML로 만든다. 편집창 안의 블록(.dlg-editor-marker)과
// 캔버스 양쪽에 이 함수 하나로 항상 똑같은 모양을 그린다 (따로 관리하던 두 렌더링 경로를 통합).
// ⚠️ #canvasTextWrapper/#textEditor에 white-space:pre-wrap이 걸려 있으므로 태그 사이 줄바꿈 없이 한 줄로 만든다.
// ==== 프로필 사진 썸네일 ====
// 폰 사진(수천 px)을 16~40px 동그라미에 그대로 넣으면, 저장할 때(html2canvas) 한 번에 크게 줄이면서
// 픽셀이 듬성듬성 뽑혀 지글지글하고 흐리게 나왔다. → 가운데 정사각형으로 잘라 단계적으로(반씩) 줄인
// 고화질 썸네일(256px)을 미리 만들어 두고 캔버스에는 그걸 쓴다.
const __avatarThumbCache = new Map();
function getAvatarThumb(src) {
    if (!src) return "";
    const hit = __avatarThumbCache.get(src);
    if (hit) return hit === "pending" ? src : hit;
    __avatarThumbCache.set(src, "pending");
    const img = new Image();
    img.onload = () => {
        try {
            const side = Math.min(img.naturalWidth, img.naturalHeight);
            const target = 128;
            if (side <= target * 1.2) { __avatarThumbCache.set(src, src); return; }
            let cur = document.createElement("canvas");
            let sz = side;
            cur.width = cur.height = sz;
            // 세로로 긴 사진은 얼굴이 보통 위쪽에 있으니 정가운데보다 위쪽(남는 높이의 20% 지점)을 자른다
            cur.getContext("2d").drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) * 0.2, side, side, 0, 0, sz, sz);
            while (sz / 2 >= target) {
                const next = document.createElement("canvas");
                const nsz = Math.max(target, Math.round(sz / 2));
                next.width = next.height = nsz;
                const ctx = next.getContext("2d");
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = "high";
                ctx.drawImage(cur, 0, 0, sz, sz, 0, 0, nsz, nsz);
                cur = next; sz = nsz;
            }
            if (sz !== target) {
                const fin = document.createElement("canvas");
                fin.width = fin.height = target;
                const ctx = fin.getContext("2d");
                ctx.imageSmoothingQuality = "high";
                ctx.drawImage(cur, 0, 0, sz, sz, 0, 0, target, target);
                cur = fin;
            }
            __avatarThumbCache.set(src, cur.toDataURL("image/png"));
            if (typeof updateCanvas === "function") updateCanvas();
        } catch (e) {
            __avatarThumbCache.set(src, src);
        }
    };
    img.onerror = () => __avatarThumbCache.set(src, src);
    img.src = src;
    return src;
}

const LOG_NAME_SIZE = 11;

// 각주에서는 대사와 번역을 한 덩어리 글(대사 ↵ (번역))로 쓰고 고친다.
// 속으로는 나눠 저장해서, 블록으로 바꿔도 번역이 번역으로 남는다.
function getNoteText(line) {
    return [line.text, line.translation].filter(Boolean).join("\n");
}
function splitNoteText(value) {
    const m = /^([\s\S]*?\S[\s\S]*?)\n([(（][\s\S]*[)）])\s*$/.exec(value);
    return m ? { text: m[1], translation: m[2] } : { text: value, translation: "" };
}

function buildDialogueBlockHTML(line) {
    const c = characters.find((x) => x.id === line.charId);
    if (!c) return `<div style="font-size:12px;color:#999;">(삭제된 캐릭터)</div>`;

    const mode = document.getElementById("dialogueMode")?.value || "note";
    const paragraphLayoutOn = mode === "block" && document.getElementById("dlgParagraphLayout")?.checked;
    const showAvatar = mode !== "block" && document.getElementById("dlgShowAvatar")?.checked;
    const showName = document.getElementById("dlgShowName")?.checked !== false && line.showName !== false;
    const showTranslation = document.getElementById("dlgShowTranslation")?.checked;
    const useCharColor = document.getElementById("dlgUseCharColor")?.checked;
    const nameSuffix = document.getElementById("dlgNameSuffix")?.value ?? "";
    const quoteChars = getQuoteChars(document.getElementById("dlgQuoteStyle")?.value || "none");
    const nameGapRaw = parseFloat(document.getElementById("dlgNameGap")?.value);
    const nameGap = isNaN(nameGapRaw) ? 14 : nameGapRaw;
    const nameFontSizeRaw = parseFloat(document.getElementById("dlgNameFontSize")?.value);
    const nameFontSize = isNaN(nameFontSizeRaw) ? 16 : nameFontSizeRaw;
    const nameSizeStyle = `font-size:${nameFontSize}px;`;
    const avatarSizeRaw = parseFloat(document.getElementById("dlgAvatarSize")?.value);
    const avatarSize = isNaN(avatarSizeRaw) ? 32 : avatarSizeRaw;
    const avatarRadius = document.getElementById("dlgAvatarShape")?.value === "square" ? "22%" : "50%";
    const DLG_FONT = getDialogueFontStyle();
    const nameColor = (useCharColor && c.color) ? `color:${c.color};` : "";
    const quotedText = `${quoteChars.open}${renderDialogueField(line, "text")}${quoteChars.close}`;
    const narrationText = (line.narration || "").trim() && renderDialogueField(line, "narration", line.narration.length - line.narration.trimStart().length, line.narration.trimEnd().length);
    // 로그 · 블록의 번역은 대사 문장 바로 뒤에 이어진다. 단락 분리만 "번역 위치"로 아랫줄 / 문장 뒤를 고른다.
    const translationBelow = paragraphLayoutOn && document.getElementById("dlgTranslationPos")?.value !== "inline";
    const translationTag = translationBelow ? "div" : "span";
    const translationHtml = (showTranslation && line.translation)
        ? `${translationBelow ? "" : " "}<${translationTag} style="${DLG_FONT}font-size:14px;white-space:pre-wrap;opacity:0.65;">${renderDialogueField(line, "translation")}</${translationTag}>`
        : "";

    if (paragraphLayoutOn) {
        const indentRaw = parseFloat(document.getElementById("dlgParagraphIndent")?.value);
        const indentPx = isNaN(indentRaw) ? 16 : indentRaw;
        const colWidthRaw = parseFloat(document.getElementById("dlgNameColumnWidth")?.value);
        const colWidthPx = isNaN(colWidthRaw) ? 102 : colWidthRaw;
        const nameCell = showName ? `<div style="${DLG_FONT}${nameSizeStyle}font-weight:700;${nameColor}">${escapeHtml(c.name)}${nameSuffix}</div>` : "";
        const narrationHtml = narrationText ? `<div style="${DLG_FONT}margin-left:${indentPx}px;margin-top:2px;white-space:pre-wrap;">${narrationText}</div>` : "";
        // 단락 분리 모드에서는 "이름 칸 너비" 하나가 곧 대사 시작 위치다.
        // (예전엔 이름 칸 너비 + 이름-대사 간격 두 값이 똑같이 대사를 좌우로 밀기만 해서 하나로 합쳤다.
        //  이름-대사 간격은 단락 분리를 끈 블록 모드에서만 쓰인다.)
        return `<div style="display:grid;grid-template-columns:${colWidthPx}px 1fr;gap:0;align-items:start;text-align:inherit;"><div>${nameCell}</div><div><div style="${DLG_FONT}white-space:pre-wrap;">${quotedText}${translationHtml}</div>${narrationHtml}</div></div>`;
    }

    if (mode === "note") {
        // 각주 모드: 대사 끝에 캐릭터 번호(위첨자) + 작은 프로필 동그라미
        const num = escapeHtml(getCharacterNoteNum(c));
        const numSizeRaw = parseFloat(document.getElementById("dlgNoteNumSize")?.value);
        const numSize = isNaN(numSizeRaw) ? 10 : numSizeRaw;
        const noteAvatarOn = document.getElementById("dlgNoteShowAvatar")?.checked !== false;
        const noteAvRaw = parseFloat(document.getElementById("dlgNoteAvatarSize")?.value);
        const noteAv = isNaN(noteAvRaw) ? 14 : noteAvRaw;
        const numColor = (useCharColor && c.color) ? `color:${c.color};` : "opacity:0.6;";
        const notePos = document.getElementById("dlgNotePos")?.value || "after";
        const front = notePos === "before";
        // 번호만 끌 수 있다 (전체 · 대사별). 프로필 사진은 따로 "번호 옆 프로필 사진"으로 켜고 끈다.
        const numOn = document.getElementById("dlgNoteShowNum")?.checked !== false && line.showNote !== false;
        const numHtml = `<span style="font-size:${numSize}px;line-height:0;vertical-align:super;${front ? "margin-left:1px;" : "margin-left:2px;"}${numColor}">${num}</span>`;
        const avHtml = noteAvatarOn
            // ⚠️ span에 배경색을 주면 형광펜 처리(배경색 있는 span → inline)에 걸려 동그라미가 찌그러지므로 <i>를 쓴다
            ? `<i class="dlg-note-av" style="display:inline-block;font-style:normal;width:${noteAv}px;height:${noteAv}px;border-radius:${avatarRadius};vertical-align:middle;${front ? "" : "margin-left:3px;"}margin-top:-2px;background-color:#f3f3f1;background-size:cover;background-position:center;box-sizing:border-box;${c.avatarData ? `background-image:url(${getAvatarThumb(c.avatarData)});` : ""}"></i>`
            : "";
        const narrationHtml = narrationText ? `<div style="${DLG_FONT}margin-top:2px;white-space:pre-wrap;">${narrationText}</div>` : "";
        // 번역은 따로 꾸미지 않고 다음 줄에 대사와 똑같은 글씨로 이어진다.
        // 대사 칸에 직접 "↵ (번역)"을 적어 둔 옛 글은 글 안에서 그 자리를 찾아 나눈다.
        const text = line.text || "";
        const inline = line.translation ? null : splitNoteText(text);
        const textEnd = inline ? inline.text.length : text.length;
        const noteTranslation = line.translation
            ? renderDialogueField(line, "translation")
            : inline.translation ? renderDialogueField(line, "text", textEnd + 1, textEnd + 1 + inline.translation.length) : "";
        const noteTranslationHtml = noteTranslation ? `<div style="${DLG_FONT}white-space:pre-wrap;">${noteTranslation}</div>` : "";
        const span = (html, wrap = "pre-wrap") => `<span style="${DLG_FONT}white-space:${wrap};word-break:inherit;">${html}</span>`;
        const textHtml = span(`${quoteChars.open}${renderDialogueField(line, "text", 0, textEnd)}${quoteChars.close}`);
        // 문장 앞: ○¹ 대사 / 문장 뒤: 대사¹ ○ / 숨김: 대사만
        const numPart = numOn ? numHtml : "";
        const markHtml = !(numPart || avHtml) ? "" : front
            ? `<span style="white-space:nowrap;margin-right:6px;">${avHtml}${numPart}</span>`
            : `<span style="white-space:nowrap;">${numPart}${avHtml}</span>`;
        // 문장 뒤에 붙일 때는 번호만 다음 줄로 떨어지지 않게 마지막 낱말과 한 덩어리로 묶는다
        const lastWord = (/\S*$/.exec(text.slice(0, textEnd)) || [""])[0];
        const tailAt = textEnd - (lastWord.length > 14 ? Array.from(lastWord).slice(-2).join("") : lastWord).length;
        const textWithMark = !markHtml ? textHtml
            : `${span(quoteChars.open + renderDialogueField(line, "text", 0, tailAt))}<span style="white-space:nowrap;">${span(renderDialogueField(line, "text", tailAt, textEnd) + quoteChars.close, "nowrap")}${markHtml}</span>`;
        return `<div style="text-align:inherit;white-space:normal;">${front ? markHtml + textHtml : textWithMark}${noteTranslationHtml}${narrationHtml}</div>`;
    }

    // 상자 모드: 대사 하나하나가 알림 · 문자 · 메모장 … 모양 (scene-box.js)
    if (mode === "scene") {
        if (typeof buildDialogueScene !== "function") return "";
        const translated = showTranslation && line.translation;
        const narrationHtml = narrationText ? `<div style="${DLG_FONT}margin-top:4px;white-space:pre-wrap;">${narrationText}</div>` : "";
        return buildDialogueScene(line, c, {
            showName, nameColor: useCharColor ? c.color : "",
            plain: line.text + (translated ? `\n${line.translation}` : ""),
            html: quotedText + (translated ? `<div style="white-space:pre-wrap;opacity:0.65;">${renderDialogueField(line, "translation")}</div>` : ""),
        }) + narrationHtml;
    }

    if (mode === "log") {
        const avatarGap = 8;
        const leftOffset = showAvatar ? avatarSize + avatarGap : 0;
        const avatarStyle = `position:absolute;top:0;left:0;width:${avatarSize}px;height:${avatarSize}px;border-radius:${avatarRadius};background-color:#f3f3f1;border:1px solid #eaeaea;background-size:cover;background-position:center;box-sizing:border-box;${c.avatarData ? `background-image:url(${getAvatarThumb(c.avatarData)});` : ""}`;
        const avatarHtml = showAvatar ? `<div style="${avatarStyle}"></div>` : "";
        const nameHtml = showName ? `<div style="${DLG_FONT}font-size:${LOG_NAME_SIZE}px;font-weight:700;${nameColor}margin-bottom:3px;">${escapeHtml(c.name)}${nameSuffix}</div>` : "";
        const narrationHtml = narrationText ? `<div style="${DLG_FONT}margin-top:2px;white-space:pre-wrap;">${narrationText}</div>` : "";
        const minHeight = showAvatar ? `min-height:${avatarSize}px;` : "";
        return `<div style="position:relative;${minHeight}text-align:inherit;box-sizing:border-box;white-space:normal;">${avatarHtml}<div style="margin-left:${leftOffset}px;white-space:normal;">${nameHtml}<div style="${DLG_FONT}white-space:pre-wrap;">${quotedText}${translationHtml}</div>${narrationHtml}</div></div>`;
    }

    // 기본 블록 모드(단락분리 미사용): 이름 + 대사 한 줄
    const nameHtml = showName ? `<span style="${DLG_FONT}${nameSizeStyle}display:inline-block;font-weight:700;${nameColor}margin-right:${nameGap}px;">${escapeHtml(c.name)}</span>` : "";
    const narrationHtml = narrationText ? `<div style="${DLG_FONT}margin-top:2px;white-space:pre-wrap;">${narrationText}</div>` : "";
    return `<div style="text-align:inherit;">${nameHtml}<span style="${DLG_FONT}white-space:pre-wrap;word-break:break-word;">${renderDialogueField(line, "text")}</span>${translationHtml}</div>${narrationHtml}`;
}

// 편집창 속 대사 블록 하나의 최종 내부 HTML: 위/아래 이동 버튼 + 드래그 손잡이(캔버스에는 안 찍힘) + 실제 대사 내용.
function buildDialogueMarkerInnerHTML(line) {
    const controls = `<div class="dlg-marker-controls" contenteditable="false" style="display:flex;justify-content:flex-end;align-items:center;gap:4px;margin-bottom:4px;user-select:none;">`
        + `<span class="dlg-marker-drag" data-line-id="${line.id}" title="길게 눌러 드래그" style="touch-action:none;cursor:grab;border:1px solid #ddd;background:#fff;border-radius:4px;font-size:13px;line-height:1;padding:3px 8px;color:#888;letter-spacing:1px;">⠿</span>`
        + `<button type="button" onclick="moveDialogueMarker('${line.id}','up')" style="border:1px solid #ddd;background:#fff;border-radius:4px;font-size:11px;line-height:1;padding:3px 7px;color:#888;">▲</button>`
        + `<button type="button" onclick="moveDialogueMarker('${line.id}','down')" style="border:1px solid #ddd;background:#fff;border-radius:4px;font-size:11px;line-height:1;padding:3px 7px;color:#888;">▼</button>`
        + `</div>`;
    // 글자 칸은 본문과 똑같이 선택되도록 편집 가능으로 둔다. 직접 고쳐지는 것은 위 "대사 글자 칸"에서 막는다.
    return `${controls}<div class="dlg-marker-content" contenteditable="true" spellcheck="false">${wrapDialogueBlock(line, buildDialogueBlockHTML(line))}</div>`;
}

// ==== 대사 블록 드래그로 순서 바꾸기 ====
// HTML5 draggable API는 모바일 사파리에서 터치로는 아예 작동하지 않기 때문에,
// 포인터 이벤트(마우스·터치 공용)로 직접 드래그를 구현한다.
(function setupDialogueMarkerDrag() {
    let draggingMarker = null;
    let pointerId = null;

    function getEditorTopLevelChildren() {
        return els.editor ? Array.from(els.editor.children) : [];
    }

    function onPointerMove(e) {
        if (!draggingMarker || e.pointerId !== pointerId) return;
        e.preventDefault();
        const x = e.clientX;
        const y = e.clientY;
        const children = getEditorTopLevelChildren().filter((el) => el !== draggingMarker);
        let target = null;
        let insertBefore = true;
        for (const child of children) {
            const rect = child.getBoundingClientRect();
            if (y < rect.top || y > rect.bottom) continue;
            target = child;
            insertBefore = y < rect.top + rect.height / 2;
            break;
        }
        if (!target && children.length > 0) {
            // 목록 맨 위/아래 바깥으로 나간 경우, 가장 가까운 쪽 끝으로 취급한다.
            const first = children[0].getBoundingClientRect();
            const last = children[children.length - 1].getBoundingClientRect();
            if (y < first.top) { target = children[0]; insertBefore = true; }
            else if (y > last.bottom) { target = children[children.length - 1]; insertBefore = false; }
        }
        if (target) {
            if (insertBefore) els.editor.insertBefore(draggingMarker, target);
            else els.editor.insertBefore(draggingMarker, target.nextSibling);
        }
    }

    function onPointerUp(e) {
        if (!draggingMarker || e.pointerId !== pointerId) return;
        draggingMarker.style.opacity = "";
        draggingMarker.style.boxShadow = "";
        draggingMarker = null;
        pointerId = null;
        document.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("pointerup", onPointerUp);
        document.removeEventListener("pointercancel", onPointerUp);
        if (typeof pushHistory === "function") pushHistory(true);
        updateCanvas();
    }

    document.addEventListener("pointerdown", (e) => {
        const handle = e.target.closest(".dlg-marker-drag");
        if (!handle) return;
        const marker = handle.closest(".dlg-editor-marker");
        if (!marker) return;
        e.preventDefault();
        draggingMarker = marker;
        pointerId = e.pointerId;
        marker.style.opacity = "0.5";
        marker.style.boxShadow = "0 0 0 2px #bbb";
        document.addEventListener("pointermove", onPointerMove);
        document.addEventListener("pointerup", onPointerUp);
        document.addEventListener("pointercancel", onPointerUp);
    });
})();

// ==== 작품명·제작자(A¹/B²) 표시, 미리보기에서 직접 드래그로 세로 위치 옮기기 ====
// 세로 위치가 "직접 지정"일 때만 작동한다. 미리보기가 화면 크기에 맞춰 축소되어 있을 수 있어서
// (applyPreviewScale), 픽셀이 아니라 캔버스 기준 백분율로 계산해야 어느 화면에서도 정확하다.
// ⚠️ 버그 수정: 작품·제작자 배지를 드래그해서 옮겨도, 마우스를 떼는 순간 그 클릭이
// #captureAreaScaleWrapper 의 "탭하면 크게 보기" 클릭 핸들러로도 그대로 전달돼서
// 매번 전체화면 확대 오버레이가 튀어나왔다 — 그래서 "위치 이동이 안 된다"고 느껴졌던 것.
// 배지에서 시작된 클릭(드래그든 단순 탭이든)은 이 플래그로 표시해뒀다가, 확대 오버레이를 여는
// 클릭 핸들러 쪽에서 한 번 소비하고 무시하도록 한다.
window.__infoBadgeInteracting = false;

(function setupInfoDragPositioning() {
    let dragging = false;
    let pointerId = null;

    function clientToPercent(clientX, clientY) {
        // 캔버스 전체 기준 백분율 (미리보기가 축소돼 있어도 비율이라 그대로 맞는다)
        const rect = els.captureArea.getBoundingClientRect();
        const xPct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
        const yPct = ((clientY - rect.top) / Math.max(1, rect.height)) * 100;
        return {
            x: Math.min(100, Math.max(0, xPct)),
            y: Math.min(100, Math.max(0, yPct))
        };
    }

    function onPointerMove(e) {
        if (!dragging || e.pointerId !== pointerId) return;
        e.preventDefault();
        const { x, y } = clientToPercent(e.clientX, e.clientY);
        const xInput = document.getElementById("infoPositionX");
        const xSlider = document.getElementById("infoPositionXSlider");
        const yInput = document.getElementById("infoPositionY");
        const ySlider = document.getElementById("infoPositionYSlider");
        if (xInput) xInput.value = String(Math.round(x));
        if (xSlider) xSlider.value = String(Math.round(x));
        if (yInput) yInput.value = String(Math.round(y));
        if (ySlider) ySlider.value = String(Math.round(y));
        const infoContainer = document.getElementById("canvasInfo");
        if (infoContainer) {
            infoContainer.style.left = `${x}%`;
            infoContainer.style.top = `${y}%`;
            infoContainer.style.transform = `translate(-${x}%, -${y}%)`;
        }
    }

    function onPointerUp(e) {
        if (!dragging || e.pointerId !== pointerId) return;
        dragging = false;
        pointerId = null;
        document.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("pointerup", onPointerUp);
        document.removeEventListener("pointercancel", onPointerUp);
        const infoContainer = document.getElementById("canvasInfo");
        if (infoContainer) infoContainer.style.cursor = "grab";
        updateCanvas();
        // 확대 오버레이 클릭 핸들러가 이 클릭을 한 번 소비할 시간을 준 다음 플래그를 내린다.
        setTimeout(() => { window.__infoBadgeInteracting = false; }, 0);
    }

    document.addEventListener("pointerdown", (e) => {
        const infoContainer = e.target.closest("#canvasInfo");
        if (!infoContainer) return;
        if ((document.getElementById("infoPositionV")?.value || "drag") !== "drag") return;
        e.preventDefault();
        dragging = true;
        pointerId = e.pointerId;
        window.__infoBadgeInteracting = true;
        infoContainer.style.cursor = "grabbing";
        document.addEventListener("pointermove", onPointerMove);
        document.addEventListener("pointerup", onPointerUp);
        document.addEventListener("pointercancel", onPointerUp);
    });
})();

// "세로 위치" 선택에 따라 슬라이더/안내문구를 보이거나 숨긴다.
(function setupInfoPositionVToggle() {
    const group = document.querySelector('.segmented-control[data-target="infoPositionV"]');
    if (!group) return;
    const syncWith = (val) => {
        const areaY = document.getElementById("infoPositionYArea");
        const areaX = document.getElementById("infoPositionXArea");
        const hint = document.getElementById("infoPositionYHint");
        if (areaY) areaY.style.display = val === "drag" ? "" : "none";
        if (areaX) areaX.style.display = val === "drag" ? "" : "none";
        if (hint) hint.style.display = val === "drag" ? "" : "none";
    };
    // ⚠️ 이 리스너가 세그먼트 버튼 공통 처리(숨은 input 값 갱신)보다 먼저 등록돼서 먼저 실행되기
    // 때문에, 숨은 input 값을 다시 읽지 않고 클릭한 버튼 자신의 data-value를 바로 사용한다.
    group.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => syncWith(b.getAttribute("data-value"))));
    syncWith(document.getElementById("infoPositionV")?.value || "drag");
})();

// "각주 위 구분선 표시" 체크 여부에 따라 구분선 색·굵기 설정을 보이거나 숨긴다.
(function setupFootnoteDividerToggle() {
    const checkbox = document.getElementById("footnoteDividerShow");
    if (!checkbox) return;
    const sync = () => {
        const on = checkbox.checked;
        const colorArea = document.getElementById("footnoteDividerColorArea");
        const widthArea = document.getElementById("footnoteDividerWidthArea");
        if (colorArea) colorArea.style.display = on ? "" : "none";
        if (widthArea) widthArea.style.display = on ? "" : "none";
    };
    checkbox.addEventListener("change", sync);
    sync();
})();

// "대사 추가"를 누르면, 그 대사가 본문(편집창)에도 바로 보이도록 편집창 맨 끝에 실제 대사 블록을 넣는다.
// 이 블록은 contenteditable=false라서 본문 글자로는 타이핑이 안 되고(실수로 안에 글자가 섞이는 걸 방지),
// 사용자는 이 블록 위/아래에 자유롭게 줄글을 이어서 쓸 수 있다. 캔버스는 이제 이 본문 내용을 그대로
// 옮겨서 그리기 때문에, 이 블록이 곧 실제로 저장되는 대사 모양이다(더 이상 미리보기 전용이 아님).
function createDialogueMarker(line) {
    const marker = document.createElement("div");
    marker.className = "dlg-editor-marker";
    marker.dataset.lineId = line.id;
    marker.contentEditable = "false";
    marker.innerHTML = buildDialogueMarkerInnerHTML(line);
    return marker;
}

function insertDialogueMarkerIntoEditor(line) {
    if (!els.editor) return;
    const marker = createDialogueMarker(line);
    els.editor.appendChild(marker);
    // 마커는 contenteditable=false라서 탭으로 바로 뒤에 커서를 놓기 어렵다. 그래서 빈 줄을 하나 더
    // 붙여서 바로 이어서 지문(나레이션)을 입력할 수 있게 하고, 커서도 거기로 옮겨준다.
    const trailing = document.createElement("div");
    trailing.appendChild(document.createElement("br"));
    els.editor.appendChild(trailing);
    const range = document.createRange();
    range.setStart(trailing, 0);
    range.collapse(true);
    const selection = window.getSelection();
    if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
    }
    els.editor.focus();
    // ⚠️ scrollIntoView는 보이지 않게 잘라내는 바깥 칸(.editor-scroll-x, overflow:hidden)까지 같이
    // 밀어 올려서 본문 첫 줄이 클릭 영역 밖으로 사라졌고, 그래서 드래그가 안 됐다.
    // 그래서 편집창 안에서만 스크롤하고, 바깥 칸은 항상 0으로 되돌린다.
    els.editor.scrollTop = Math.max(0, trailing.offsetTop - els.editor.clientHeight / 2);
    const outerScroll = document.getElementById("editorScrollX");
    if (outerScroll) { outerScroll.scrollTop = 0; outerScroll.scrollLeft = 0; }
    // 모바일 사파리는 가끔 이 시점에 focus를 줘도 키보드가 안 뜨는 경우가 있어서,
    // 다음 프레임에 한 번 더 확실히 포커스·커서 위치를 재적용한다.
    requestAnimationFrame(() => {
        els.editor.focus();
        const selection2 = window.getSelection();
        if (selection2) {
            const range2 = document.createRange();
            range2.setStart(trailing, 0);
            range2.collapse(true);
            selection2.removeAllRanges();
            selection2.addRange(range2);
        }
    });
    if (typeof pushHistory === "function") pushHistory(true);
}

// 편집창에서 대사 블록 위/아래로 자리를 옮긴다. 바로 위·아래에 있는 것(나레이션 문단이든 다른 대사
// 블록이든)과 순서를 맞바꾸는 방식이라, 원하는 위치에 자유롭게 끼워넣을 수 있다.
function moveDialogueMarker(lineId, direction) {
    if (!els.editor) return;
    const marker = els.editor.querySelector(`.dlg-editor-marker[data-line-id="${lineId}"]`);
    if (!marker) return;
    const sibling = direction === "up" ? marker.previousElementSibling : marker.nextElementSibling;
    if (!sibling) return; // 이미 맨 위/맨 아래라 더 옮길 데가 없음
    if (direction === "up") {
        els.editor.insertBefore(marker, sibling);
    } else {
        els.editor.insertBefore(sibling, marker);
    }
    if (typeof pushHistory === "function") pushHistory(true);
    updateCanvas();
}
window.moveDialogueMarker = moveDialogueMarker;

function updateDialogueMarkerInEditor(line) {
    if (!els.editor) return;
    const marker = els.editor.querySelector(`.dlg-editor-marker[data-line-id="${line.id}"]`);
    if (marker) {
        const html = buildDialogueMarkerInnerHTML(line);
        marker.innerHTML = html;
        marker.__lastMarkerHTML = html;
        marker.__drawnHTML = marker.innerHTML;
    }
}

// 편집창에 이미 들어있는 모든 대사 블록을, 현재 설정(이름표시/따옴표/색상/폰트 등)에 맞춰 다시 그린다.
// 설정을 바꿀 때마다 일일이 리스너를 걸지 않고, updateCanvas가 실행될 때마다 항상 이걸 먼저 불러서
// 편집창 속 블록 모양이 캔버스와 항상 똑같이 최신 상태로 유지되게 한다.
function refreshAllDialogueMarkers() {
    if (!els.editor) return;
    els.editor.querySelectorAll(".dlg-editor-marker").forEach((marker) => {
        const line = dialogueLines.find((l) => l.id === marker.dataset.lineId);
        if (line) {
            // ⚠️ updateCanvas가 불릴 때마다 블록 속을 통째로 새로 만들면, 본문창에서 글자를 드래그해
            // 선택하는 중에도 선택 영역/터치가 끊겨서 "드래그가 안 된다"고 느껴졌다.
            // 그려질 HTML이 이전과 같으면 건드리지 않는다.
            const html = buildDialogueMarkerInnerHTML(line);
            // (전체 선택 후 굵게처럼 브라우저가 블록 속을 직접 바꿔 놓았을 때도 원래대로 다시 그린다)
            if (marker.__lastMarkerHTML !== html || marker.__drawnHTML !== marker.innerHTML) {
                marker.innerHTML = html;
                marker.__lastMarkerHTML = html;
                marker.__drawnHTML = marker.innerHTML;
            }
        } else marker.remove(); // 삭제된 대사인데 편집창에 블록이 남아있으면 정리
    });
}

// 새로고침 등으로 "대사 목록"엔 있는데 편집창엔 블록이 없는 대사가 생기면, 맨 끝에 자동으로 채워 넣는다.
function ensureAllDialogueMarkersExist() {
    if (!els.editor) return;
    dialogueLines.forEach((line) => {
        if (!els.editor.querySelector(`.dlg-editor-marker[data-line-id="${line.id}"]`)) {
            insertDialogueMarkerIntoEditor(line);
        }
    });
}

function deleteDialogueLine(lineId) {
    pushHistory(true);
    dialogueLines = dialogueLines.filter((l) => l.id !== lineId);
    saveDialogueLinesToStorage();
    renderDialogueLineList();
    const marker = els.editor ? els.editor.querySelector(`.dlg-editor-marker[data-line-id="${lineId}"]`) : null;
    if (marker) marker.remove();
    updateCanvas();
    pushHistory(true);
}

function renderDialogueLineList() {
    const container = document.getElementById("dialogueLineList");
    if (!container) return;
    container.innerHTML = "";

    const noteMode = document.getElementById("dialogueMode")?.value === "note";

    if (dialogueLines.length === 0) {
        const empty = document.createElement("div");
        empty.style.cssText = "text-align:center;font-size:12px;color:var(--text-muted);padding:12px 0;";
        empty.textContent = "위 캐릭터의 \"대사 추가\"를 눌러 시작하세요.";
        container.appendChild(empty);
        return;
    }

    dialogueLines.forEach((line) => {
        const c = characters.find((x) => x.id === line.charId);
        const cell = document.createElement("div");
        cell.className = "dialogue-line-cell";
        if (c && c.color) cell.style.borderLeft = `3px solid ${c.color}`;

        const header = document.createElement("div");
        header.className = "dlc-header";

        const nameGroup = document.createElement("div");
        nameGroup.className = "dlc-name-group";

        const avatarThumb = document.createElement("div");
        avatarThumb.className = "dlc-avatar-thumb";
        if (c && c.avatarData) avatarThumb.style.backgroundImage = `url(${c.avatarData})`;
        nameGroup.appendChild(avatarThumb);

        const nameSpan = document.createElement("span");
        nameSpan.className = "dlc-speaker-name";
        nameSpan.textContent = c ? c.name : "(삭제된 캐릭터)";
        if (c && c.color) nameSpan.style.color = c.color;
        nameGroup.appendChild(nameSpan);

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "dlc-delete";
        delBtn.textContent = "✕";
        delBtn.addEventListener("click", () => deleteDialogueLine(line.id));

        header.appendChild(nameGroup);
        header.appendChild(delBtn);
        cell.appendChild(header);

        const textArea = document.createElement("textarea");
        textArea.className = "dlc-text";
        textArea.placeholder = noteMode ? "대사를 입력하세요\n(번역은 다음 줄에 괄호로)" : "대사를 입력하세요";
        textArea.value = noteMode ? getNoteText(line) : line.text || "";
        textArea.addEventListener("input", () => {
            if (noteMode) editDialogueText(line, (l) => setNoteText(l, textArea.value));
            else editDialogueText(line, (l) => setDialogueField(l, "text", textArea.value));
            saveDialogueLinesToStorage();
            updateDialogueMarkerInEditor(line);
            updateCanvas();
        });
        cell.appendChild(textArea);

        const nameToggleRow = document.createElement("label");
        nameToggleRow.style.cssText = "display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-muted);margin-top:6px;user-select:none;";
        const nameToggleCheckbox = document.createElement("input");
        nameToggleCheckbox.type = "checkbox";
        nameToggleCheckbox.checked = noteMode ? line.showNote !== false : line.showName !== false;
        nameToggleCheckbox.addEventListener("change", () => {
            if (noteMode) line.showNote = nameToggleCheckbox.checked;
            else line.showName = nameToggleCheckbox.checked;
            saveDialogueLinesToStorage();
            updateDialogueMarkerInEditor(line);
            updateCanvas();
        });
        nameToggleRow.appendChild(nameToggleCheckbox);
        nameToggleRow.appendChild(document.createTextNode(noteMode ? "이 대사에 번호 표시" : "이 대사에 이름 표시"));
        // 전체에서 이름(번호)을 껐으면 대사별 스위치는 소용이 없으므로 보이지 않는다
        if (document.getElementById(noteMode ? "dlgNoteShowNum" : "dlgShowName")?.checked) cell.appendChild(nameToggleRow);

        // 상자 모드: 시간 · 날짜 (비우면 안 보인다)
        if (document.getElementById("dialogueMode")?.value === "scene" && typeof dialogueSceneHasTime === "function" && dialogueSceneHasTime()) {
            const timeInput = document.createElement("input");
            timeInput.type = "text";
            timeInput.className = "dlc-scene-time";
            timeInput.placeholder = "시간 (선택)";
            timeInput.value = line.when || "";
            timeInput.addEventListener("input", () => {
                line.when = timeInput.value;
                saveDialogueLinesToStorage();
                updateCanvas();
            });
            cell.appendChild(timeInput);
        }

        if (!noteMode && document.getElementById("dlgShowTranslation")?.checked !== false) {
            const transArea = document.createElement("textarea");
            transArea.className = "dlc-translation";
            transArea.placeholder = "번역 (선택)";
            transArea.value = line.translation || "";
            transArea.addEventListener("input", () => {
                editDialogueText(line, (l) => setDialogueField(l, "translation", transArea.value));
                saveDialogueLinesToStorage();
                updateCanvas();
            });
            cell.appendChild(transArea);
        }

        if (document.getElementById("dialogueMode")?.value === "block" && document.getElementById("dlgParagraphLayout")?.checked) {
            const narrationArea = document.createElement("textarea");
            narrationArea.className = "dlc-translation";
            narrationArea.placeholder = "줄글 (선택)";
            narrationArea.value = line.narration || "";
            narrationArea.addEventListener("input", () => {
                editDialogueText(line, (l) => setDialogueField(l, "narration", narrationArea.value));
                saveDialogueLinesToStorage();
                updateCanvas();
            });
            cell.appendChild(narrationArea);
        }

        container.appendChild(cell);
    });
    fitDialogueTextareas();
}

// 긴 대사가 칸 안에서 잘리지 않게 입력칸 높이를 글 길이에 맞춘다
function fitDialogueTextareas() {
    document.querySelectorAll("#dialogueLineList textarea").forEach((area) => {
        if (!area.clientWidth) return; // 탭이 닫혀 있으면 잴 수 없다 → 열릴 때(ResizeObserver) 다시 맞춘다
        area.style.height = "auto";
        area.style.height = `${area.scrollHeight + area.offsetHeight - area.clientHeight}px`;
    });
}
(function setupDialogueTextareaFit() {
    const list = document.getElementById("dialogueLineList");
    if (!list) return;
    list.addEventListener("input", fitDialogueTextareas);
    if (typeof ResizeObserver !== "function") return;
    let width = 0;
    new ResizeObserver(() => {
        if (list.clientWidth === width) return;
        width = list.clientWidth;
        fitDialogueTextareas();
    }).observe(list);
})();

// 화자 · 줄글 단락 분리 레이아웃: 왼쪽엔 화자 이름, 오른쪽엔 그 화자의 대사(들)를 먼저 이어 붙이고
// 그 아래에 "대사 목록"에서 각 줄마다 직접 입력한 줄글(나레이션)을 이어서 들여쓰기로 붙여서 보여준다.
// (본문 편집기 문단과 순서로 짝짓지 않고, 대사 항목 자체에 딸린 줄글 입력칸을 사용한다.)
// ⚠️ #canvasTextWrapper 전체에 white-space:pre-wrap이 걸려 있어서, 여기서 만드는 HTML 문자열은
// 절대 보기 좋게 줄바꿈/들여쓰기하지 않고 항상 태그 사이 공백 없는 한 줄로 이어 붙인다.
// 대사 영역 글자 스타일: "폰트" 탭에서 사용자가 설정한 폰트 크기·자간·행간을 그대로 따라가게 한다.
// (이전엔 대사만 항상 고정 크기로 보이게 일부러 하드코딩했었는데, 이제는 본문과 똑같이 커스텀 폰트
//  설정이 적용되도록 매번 현재 설정값을 읽어서 만든다. font-family는 #canvasTextWrapper에서 이미
//  상속되니 여기서 따로 지정하지 않는다.)
function getDialogueFontStyle() {
    const fontSize = parseFloat(document.getElementById("fontSize")?.value) || 16;
    const letterSpacing = parseFloat(document.getElementById("letterSpacing")?.value) || 0;
    const lineHeightRaw = parseFloat(document.getElementById("lineHeight")?.value);
    const lineHeight = isNaN(lineHeightRaw) ? Math.round(fontSize * 1.6) : lineHeightRaw;
    return `font-size:${fontSize}px;line-height:${lineHeight}px;letter-spacing:${letterSpacing}px;`;
}

onClick("btnAddCharacter", () => openCharacterEditor(null));
onClick("btnCancelCharacterEdit", closeCharacterEditor);

onClick("btnSaveCharacter", () => {
    const nameInput = document.getElementById("charEditorName");
    if (!nameInput) return;

    const name = nameInput.value.trim() || "이름 없음";
    const existing = editingCharacterId ? characters.find((x) => x.id === editingCharacterId) : null;
    const avatarData = pendingCharAvatarData !== null ? pendingCharAvatarData : (existing ? existing.avatarData : null);
    const color = document.getElementById("charEditorColor")?.value || "#171717";
    const noteNum = (document.getElementById("charEditorNoteNum")?.value || "").trim();

    const pair = (document.getElementById("charEditorPair")?.value || "").trim();

    if (existing) {
        existing.name = name;
        existing.pair = pair;
        existing.avatarData = avatarData;
        existing.color = color;
        existing.noteNum = noteNum;
        updateExistingDialogueNames(existing.id);
    } else {
        characters.push({ id: uid(), name, avatarData, color, pair, noteNum: noteNum || String(nextFreeNoteNum(pair)) });
    }
    if (pairFilter && pair !== currentPairName()) setPairFilter(pair || NO_PAIR); // 방금 저장한 캐릭터가 목록에서 안 보이지 않게

    renderCharacterList();
    closeCharacterEditor();
    saveCharactersToStorage();
    updateCanvas();
    pushHistory(true);
});

onClick("btnDeleteCharacter", () => {
    if (!editingCharacterId) return;
    if (!window.confirm("이 캐릭터를 삭제할까요? 이미 넣은 대사는 그대로 남아요.")) return;
    characters = characters.filter((c) => c.id !== editingCharacterId);
    renderCharacterList();
    closeCharacterEditor();
    saveCharactersToStorage();
});

const charEditorAvatarEl = document.getElementById("charEditorAvatar");
if (charEditorAvatarEl) {
    charEditorAvatarEl.addEventListener("click", () => {
        const input = document.getElementById("charAvatarInput");
        if (input) {
            input.value = "";
            input.click();
        }
    });
}

const charAvatarInputEl = document.getElementById("charAvatarInput");
if (charAvatarInputEl) {
    charAvatarInputEl.addEventListener("change", function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async function (ev) {
            const small = await shrinkAvatarDataUrl(ev.target.result);
            pendingCharAvatarData = small;
            const avatarBox = document.getElementById("charEditorAvatar");
            if (avatarBox) {
                avatarBox.style.backgroundImage = `url(${small})`;
                avatarBox.dataset.hasImage = "true";
            }
        };
        reader.readAsDataURL(file);
    });
}

loadCharactersFromStorage();
renderCharacterList();
shrinkStoredAvatars();
loadDialogueLinesFromStorage();
renderDialogueLineList();
loadReplacementRulesFromStorage();
renderReplacementRuleList();
loadFootnotesFromStorage();
renderFootnoteList();

onClick("btnClearAll", () => {
    if (!els.editor) return;
    const hasContent = els.editor.textContent.trim().length > 0 || els.editor.querySelector(".editor-image-block, .template-block, .dlg-editor-marker");
    if (hasContent && !window.confirm("본문을 대사 · 각주까지 전부 지울까요?\n(↺ 실행 취소로 되돌릴 수 있어요)")) return;
    pushHistory(true); // 방금 친 글자까지 되돌릴 수 있게 지우기 직전 상태를 먼저 남긴다
    els.editor.innerHTML = "";
    dropItemsMissingFromEditor(); // 대사 · 각주 목록도 같이 비운다 (안 비우면 다음 렌더링 때 되살아남)
    updateCanvas();
    pushHistory(true);
    showToast("본문을 전체 삭제했어요.");
});

// ==== 실행취소 / 다시실행 ====
// 대사 · 각주는 본문 HTML 밖(dialogueLines / footnotes)에 내용이 따로 있어서, 그 목록도 같이 기억한다.
// 목록은 "순서(id)"만 기억하고 내용은 knownItems의 최신 것을 쓴다 → 대사 칸에서 고친 글자가 실행취소로 날아가지 않는다.
let editorHistory = [];
let historyIndex = -1;
let historyPushTimer = null;
const knownItems = { lines: new Map(), notes: new Map() };

function updateHistoryButtons() {
    const undoBtn = document.getElementById("btnUndo");
    const redoBtn = document.getElementById("btnRedo");
    if (undoBtn) undoBtn.disabled = historyIndex <= 0;
    if (redoBtn) redoBtn.disabled = historyIndex >= editorHistory.length - 1;
}

function pushHistory(immediate) {
    if (!els.editor) return;
    const commit = () => {
        dialogueLines.forEach((l) => knownItems.lines.set(l.id, l));
        footnotes.forEach((n) => knownItems.notes.set(n.id, n));
        const entry = { html: els.editor.innerHTML, lines: dialogueLines.map((l) => l.id), notes: footnotes.map((n) => n.id), format: snapshotDialogueFormat() };
        if (editorHistory[historyIndex] && editorHistory[historyIndex].html === entry.html) {
            editorHistory[historyIndex] = entry;
            return;
        }
        editorHistory = editorHistory.slice(0, historyIndex + 1);
        editorHistory.push(entry);
        if (editorHistory.length > 60) editorHistory.shift();
        historyIndex = editorHistory.length - 1;
        updateHistoryButtons();
    };
    clearTimeout(historyPushTimer);
    historyPushTimer = null;
    if (immediate) commit();
    else historyPushTimer = setTimeout(() => { historyPushTimer = null; commit(); }, 500);
}

function resetHistory() {
    clearTimeout(historyPushTimer);
    editorHistory = [];
    historyIndex = -1;
    pushHistory(true);
    updateHistoryButtons();
}

function restoreHistoryEntry(entry) {
    els.editor.innerHTML = entry.html;
    dialogueLines = entry.lines.map((id) => knownItems.lines.get(id)).filter(Boolean);
    footnotes = entry.notes.map((id) => knownItems.notes.get(id)).filter(Boolean);
    restoreDialogueFormat(entry.format);
    saveDialogueLinesToStorage();
    saveFootnotesToStorage();
    renderDialogueLineList();
    renderFootnoteList();
}

// 본문에서 지워진 대사 블록 · 각주 번호는 목록에서도 뺀다.
// (예전엔 목록에 남아서, 지운 대사가 되살아나거나 각주 번호와 내용이 어긋났다)
function dropItemsMissingFromEditor() {
    if (!els.editor) return;
    const idsOf = (selector, key) => new Set(Array.from(els.editor.querySelectorAll(selector), (el) => el.dataset[key]));
    const lineIds = idsOf(".dlg-editor-marker", "lineId");
    const noteIds = idsOf(".footnote-marker", "footnoteId");
    if (dialogueLines.some((l) => !lineIds.has(l.id))) {
        dialogueLines = dialogueLines.filter((l) => lineIds.has(l.id));
        saveDialogueLinesToStorage();
        renderDialogueLineList();
    }
    if (footnotes.some((n) => !noteIds.has(n.id))) {
        footnotes = footnotes.filter((n) => noteIds.has(n.id));
        renumberFootnoteMarkers();
        renderFootnoteList();
    }
}

function undoEdit() {
    if (historyPushTimer) pushHistory(true); // 방금 고친 것이 아직 기록 전이면 먼저 기록한다
    if (historyIndex <= 0) return;
    historyIndex--;
    restoreHistoryEntry(editorHistory[historyIndex]);
    if (typeof deselectImageBlock === "function") deselectImageBlock();
    updateCanvas();
    updateHistoryButtons();
}

function redoEdit() {
    if (historyPushTimer) pushHistory(true);
    if (historyIndex >= editorHistory.length - 1) return;
    historyIndex++;
    restoreHistoryEntry(editorHistory[historyIndex]);
    if (typeof deselectImageBlock === "function") deselectImageBlock();
    updateCanvas();
    updateHistoryButtons();
}

onClick("btnUndo", undoEdit);
onClick("btnRedo", redoEdit);

// ==== 본문을 지울 때 옆에 있는 대사 블록은 지키기 ====
// 대사 블록은 통째로 하나라서, 본문만 지우려 해도 선택이 블록에 살짝 걸리거나 블록 바로 옆에서 ⌫를 한 번 더 누르면
// 브라우저가 대사를 통째로 지운다. 대사는 (1) 대사만 골랐을 때 (2) 앞뒤 글까지 같이 골랐을 때 (3) 전체 선택일 때만 지운다.
const isDialogueMarker = (node) => !!(node && node.nodeType === 1 && node.classList.contains("dlg-editor-marker"));
const hasBodyContent = (fragment) => !!fragment.textContent.replace(/[\u200b\n]/g, "") || !!fragment.querySelector("img, hr, [contenteditable='false']");

// 대사 글이 처음부터 끝까지 선택됐는가 (살짝 걸린 것은 아니다)
function coversDialogue(range, marker) {
    const inner = document.createRange();
    inner.selectNodeContents(marker.querySelector(".dlg-marker-content") || marker);
    const all = inner.toString();
    if (range.compareBoundaryPoints(Range.START_TO_START, inner) > 0) inner.setStart(range.startContainer, range.startOffset);
    if (range.compareBoundaryPoints(Range.END_TO_END, inner) < 0) inner.setEnd(range.endContainer, range.endOffset);
    return inner.toString() === all;
}

// 선택이 닿은 문단과 블록들: { node, marker } 대사 / { node, solid } 사진 · 상자 등 / { node, blank } 빈 줄 / { node, cut } 글 (cut = 그 문단에서 선택된 만큼)
function partsOfSelection(range) {
    const parts = [];
    let wholeBody = true;
    Array.from(els.editor.childNodes).forEach((node) => {
        const whole = document.createRange();
        whole.selectNode(node);
        const touches = range.compareBoundaryPoints(Range.END_TO_START, whole) < 0 && range.compareBoundaryPoints(Range.START_TO_END, whole) > 0;
        const marker = isDialogueMarker(node);
        if (marker || (node.nodeType === 1 && (node.contentEditable === "false" || node.nodeName === "IMG" || node.nodeName === "HR"))) {
            if (touches) parts.push(marker ? { node, marker } : { node, solid: true });
            if (!touches || (marker && !coversDialogue(range, node))) wholeBody = false;
            return;
        }
        const inner = document.createRange();
        inner.selectNodeContents(node);
        if (!hasBodyContent(inner.cloneContents())) { if (touches) parts.push({ node, blank: true }); return; }
        if (!touches) { wholeBody = false; return; }
        const cut = inner.cloneRange();
        if (range.compareBoundaryPoints(Range.START_TO_START, inner) > 0) cut.setStart(range.startContainer, range.startOffset);
        if (range.compareBoundaryPoints(Range.END_TO_END, inner) < 0) cut.setEnd(range.endContainer, range.endOffset);
        if (!hasBodyContent(cut.cloneContents())) { wholeBody = false; return; }
        if (cut.toString() !== inner.toString()) wholeBody = false;
        parts.push({ node, cut });
    });
    return { parts, wholeBody };
}

// 선택한 만큼만 직접 지운다.
// ⚠️ 브라우저의 지우기에 맡기면 뒤 문단을 끌어올려 합치면서 대사 글자 칸의 글까지 본문으로 꺼내 온다
// (그 뒤 대사 블록은 다시 그려지므로, 같은 대사가 지문처럼 하나 더 생겼다).
function deleteBodyRange(range) {
    const { parts, wholeBody } = partsOfSelection(range);
    const selection = window.getSelection();
    const placeCaret = (node, offset) => selection.collapse(node, offset);
    const isBlock = (node) => node.nodeType === 1 && /^(DIV|P|H[1-6]|BLOCKQUOTE|UL|OL)$/.test(node.nodeName);
    const newLine = () => { const line = document.createElement("div"); line.appendChild(document.createElement("br")); return line; };
    if (wholeBody && parts.length) {
        els.editor.replaceChildren(newLine());
        placeCaret(els.editor.firstChild, 0);
        return;
    }
    // 글을 골랐다면 양 끝에 걸린 대사 · 빈 줄은 남긴다
    if (parts.some((x) => x.cut)) {
        while (parts[0].marker || parts[0].blank) parts.shift();
        while (parts[parts.length - 1].marker || parts[parts.length - 1].blank) parts.pop();
    }
    if (!parts.length) return;
    const texts = parts.filter((x) => x.cut);
    const first = texts[0], last = texts[texts.length - 1];
    if (!first) {
        // 대사 · 사진 · 빈 줄만 골랐을 때: 그 자리에 빈 줄이 없으면 하나 둔다
        const next = parts[parts.length - 1].node.nextSibling;
        parts.forEach((x) => x.node.remove());
        let home = next && isBlock(next) && next.contentEditable !== "false" ? next : null;
        if (!home) { home = newLine(); els.editor.insertBefore(home, next); }
        placeCaret(home, 0);
        return;
    }
    parts.forEach((x) => {
        if (x !== first && x !== last) x.node.remove();
        else if (x.node.nodeType === 3) x.node.deleteData(x.cut.startOffset, x.cut.toString().length);
        else x.cut.deleteContents();
    });
    // 커서 자리를 표시해 두고, 여러 문단에 걸쳤으면 남은 글을 한 문단으로 잇는다
    const mark = document.createElement("span");
    if (first.node.nodeType === 3) first.node.splitText(Math.min(first.cut.startOffset, first.node.length)).before(mark);
    else { const at = first.cut.cloneRange(); at.collapse(true); at.insertNode(mark); }
    if (last !== first && isBlock(first.node) && isBlock(last.node)) {
        first.node.append(...last.node.childNodes);
        last.node.remove();
    }
    const home = mark.parentNode;
    const block = first.node.nodeType === 3 ? null : first.node;
    if (block ? !block.textContent && !block.querySelector("img, br, [contenteditable='false']") : !mark.previousSibling?.nodeValue && !mark.nextSibling?.nodeValue) {
        // 다 지웠으면 빈 줄로 남긴다
        const line = newLine();
        if (block && isBlock(block)) { block.replaceChildren(line.firstChild); placeCaret(block, 0); }
        else if (block) { block.replaceWith(line); placeCaret(line, 0); }
        else {
            [mark.previousSibling, mark.nextSibling].forEach((n) => { if (n && n.nodeType === 3) n.remove(); });
            mark.replaceWith(line);
            placeCaret(line, 0);
        }
        return;
    }
    const before = mark.previousSibling, after = mark.nextSibling, index = Array.prototype.indexOf.call(home.childNodes, mark);
    mark.remove();
    if (after && after.nodeType === 3) placeCaret(after, 0);
    else if (before && before.nodeType === 3) placeCaret(before, before.length);
    else placeCaret(home, index);
}

const bodyChanged = () => els.editor.dispatchEvent(new Event("input", { bubbles: true }));
const topBlockOf = (node) => { while (node && node.parentNode !== els.editor) node = node.parentNode; return node; };

// 커서로 한 글자씩 지울 때는 브라우저에 맡기되(한글 조합 때문), 대사 글이 딸려 나오면 되돌리고 그 글자만 지운다
let beforeNativeDelete = null; // { html, index, s, e }
function rememberBeforeDelete(e, block) {
    const near = [block.previousSibling, block.nextSibling, block.previousSibling?.previousSibling, block.nextSibling?.nextSibling];
    if (!near.some(isDialogueMarker)) return;
    const target = e.getTargetRanges?.()[0];
    const all = document.createRange();
    all.selectNodeContents(block);
    const offsetOf = (node, offset, fallback) => {
        if (!node || !block.contains(node)) return fallback;
        const r = all.cloneRange();
        r.setEnd(node, offset);
        return r.toString().length;
    };
    beforeNativeDelete = {
        html: els.editor.innerHTML,
        index: Array.prototype.indexOf.call(els.editor.childNodes, block),
        s: target ? offsetOf(target.startContainer, target.startOffset, 0) : 0,
        e: target ? offsetOf(target.endContainer, target.endOffset, all.toString().length) : 0,
    };
}
els.editor.addEventListener("input", () => {
    const saved = beforeNativeDelete;
    beforeNativeDelete = null;
    if (!saved) return;
    const markers = Array.from(els.editor.querySelectorAll(".dlg-editor-marker"));
    const count = (saved.html.match(/class="dlg-editor-marker"/g) || []).length;
    const intact = markers.length === count && markers.every((m) => !m.__drawnHTML || m.__drawnHTML === m.innerHTML)
        && !Array.from(els.editor.querySelectorAll("[data-dlg], .dlg-marker-content")).some((el) => !markerOf(el));
    if (intact) return;
    els.editor.innerHTML = saved.html;
    const block = els.editor.childNodes[saved.index];
    if (!block) return;
    const range = document.createRange();
    range.selectNodeContents(block);
    range.collapse(true);
    let at = 0, started = false;
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let n = block.nodeType === 3 ? block : walker.nextNode(); n; n = walker.nextNode()) {
        if (!started && saved.s <= at + n.length) { range.setStart(n, saved.s - at); started = true; }
        if (saved.e <= at + n.length) { range.setEnd(n, saved.e - at); break; }
        at += n.length;
    }
    if (range.collapsed) window.getSelection().collapse(range.startContainer, range.startOffset);
    else deleteBodyRange(range);
}, true);

// 대사까지 걸친 선택 위에 붙여넣을 때도 고른 본문만 먼저 지운다
els.editor.addEventListener("paste", () => {
    const range = currentEditorRange();
    if (range && !range.collapsed && partsOfSelection(range).parts.some((x) => x.marker)) deleteBodyRange(range);
}, true);

// 선택이 대사 칸에 걸치면 사파리가 지우기 신호(beforeinput)를 보내지 않을 때가 있어서, 키를 누른 순간 처리한다
els.editor.addEventListener("keydown", (e) => {
    if ((e.key !== "Backspace" && e.key !== "Delete") || e.isComposing) return;
    const range = currentEditorRange();
    if (!range || range.collapsed || markerOf(range.commonAncestorContainer) || !partsOfSelection(range).parts.some((x) => x.marker)) return;
    e.preventDefault();
    pushHistory(true);
    deleteBodyRange(range);
    bodyChanged();
});

els.editor.addEventListener("beforeinput", (e) => {
    beforeNativeDelete = null;
    if (!e.cancelable || !els.editor.querySelector(".dlg-editor-marker")) return;
    // 직접 지운 것은 브라우저의 실행 취소가 모르므로 ↺ 버튼과 같은 기록을 쓴다
    if (e.inputType === "historyUndo" || e.inputType === "historyRedo") {
        e.preventDefault();
        if (e.inputType === "historyUndo") undoEdit(); else redoEdit();
        return;
    }
    const range = currentEditorRange();
    if (!range || e.inputType === "deleteByDrag") return;
    const deleting = /^delete/.test(e.inputType);
    const selection = window.getSelection();

    if (!range.collapsed) {
        const typing = e.inputType === "insertText" || e.inputType === "insertParagraph" || e.inputType === "insertLineBreak";
        if (!deleting && !(typing && partsOfSelection(range).parts.some((x) => x.marker))) return;
        e.preventDefault();
        pushHistory(true);
        deleteBodyRange(range);
        if (e.inputType === "insertText" && e.data) document.execCommand("insertText", false, e.data);
        else if (typing) document.execCommand(e.inputType === "insertParagraph" ? "insertParagraph" : "insertLineBreak");
        bodyChanged();
        return;
    }
    if (!deleting) return;

    // 커서만 있을 때: 지우는 쪽 바로 옆이 대사면 대사는 두고, 비어 있는 줄만 정리한다
    const forward = /Forward$/.test(e.inputType);
    const near = (node) => forward ? node.nextSibling : node.previousSibling;
    if (range.startContainer === els.editor) {
        if (isDialogueMarker(els.editor.childNodes[forward ? range.startOffset : range.startOffset - 1])) e.preventDefault();
        return;
    }
    const block = topBlockOf(range.startContainer);
    if (!block || isDialogueMarker(block)) return;
    rememberBeforeDelete(e, block);
    if (!isDialogueMarker(near(block))) return;
    const side = document.createRange();
    side.selectNodeContents(block);
    const empty = !hasBodyContent(side.cloneContents()) && (block.nodeType === 3 || block.querySelectorAll("br").length <= 1);
    if (!empty) {
        if (forward) side.setStart(range.startContainer, range.startOffset); else side.setEnd(range.startContainer, range.startOffset);
        const rest = side.cloneContents();
        // 뒤쪽 끝에는 화면에 안 보이는 줄바꿈 태그가 하나 붙어 있을 수 있다
        if (hasBodyContent(rest) || rest.querySelectorAll("br").length > (forward ? 1 : 0)) return;
    }
    e.preventDefault();
    beforeNativeDelete = null;
    const other = forward ? block.previousSibling : block.nextSibling;
    if (!empty || !other || other.nodeType !== 1 || other.contentEditable === "false") return;
    block.remove();
    const caret = document.createRange();
    caret.selectNodeContents(other);
    caret.collapse(!forward);
    selection.removeAllRanges();
    selection.addRange(caret);
    bodyChanged();
});

els.editor.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
        const selection = window.getSelection();
        if (!selection.rangeCount) return;
        const node = selection.anchorNode;
        const el = node.nodeType === 3 ? node.parentNode : node;

        const currentField = el.closest ? el.closest(".tpl-field") : null;
        if (currentField) {
            // 여러 줄이 필요한 칸(본문, 대사 등)은 줄바꿈만 넣고 칸 밖으로 나가지 않게 함
            if (currentField.classList.contains("tpl-multiline")) {
                e.preventDefault();
                document.execCommand("insertLineBreak");
                return;
            }
            const templateBlock = currentField.closest(".template-block");
            if (templateBlock) {
                const fields = Array.from(templateBlock.querySelectorAll(".tpl-field"));
                const idx = fields.indexOf(currentField);
                const nextField = fields[idx + 1];
                e.preventDefault();
                if (nextField) {
                    const range = document.createRange();
                    range.selectNodeContents(nextField);
                    range.collapse(true);
                    selection.removeAllRanges();
                    selection.addRange(range);
                    nextField.scrollIntoView({ block: "center", behavior: "smooth" });
                } else {
                    document.execCommand("insertLineBreak");
                }
                return;
            }
        }

        // 칸(tpl-field) 밖이라도 템플릿 블록 내부라면, 기본 Enter 동작이 구조를 쪼개 형식을
        // 무너뜨리지 않도록 줄바꿈만 삽입한다.
        const insideTemplate = el.closest ? el.closest(".template-block") : null;
        if (insideTemplate) {
            e.preventDefault();
            document.execCommand("insertLineBreak");
            return;
        }

        const inDialogue = el.closest(".dialogue-line, .box-quote");
        if (inDialogue) { e.preventDefault(); document.execCommand("insertLineBreak"); }
    }
});

// ==== 토스트 알림 ====
let toastTimer = null;
function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) { alert(message); return; }
    // 미연시 대사창 말투: 안내 문구 끝에 ♡를 붙인다 (실패/오류 안내에는 붙이지 않음)
    const isBad = /실패|오류|못|없|불가|부족|확인|다시/.test(message);
    const hasMark = /[♡♥!?…]|[\u{1F300}-\u{1FAFF}]/u.test(message);
    toast.textContent = isBad || hasMark ? message : `${message} ♡`;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

// ==== PC 2단 화면 (Chat2Img 참고): 넓은 화면에서는 왼쪽 편집 패널 / 오른쪽 미리보기로 나눈다 ====
// 레이아웃 자체는 CSS(@media min-width: 1024px)가 담당하고, 여기서는 "PC에서는 설정 패널이 항상
// 하나는 열려 있어야 한다"는 것만 맞춰 준다. (폰에서는 예전처럼 바텀시트로 열고 닫는다)
const desktopLayoutQuery = window.matchMedia ? window.matchMedia("(min-width: 1024px)") : null;
function isDesktopLayout() {
    return !!(desktopLayoutQuery && desktopLayoutQuery.matches);
}
let lastTabPanelId = "panel-title";
function ensureDesktopPanelOpen() {
    if (!isDesktopLayout()) return;
    if (!document.querySelector(".tab-panel.active")) openSheetPanel(lastTabPanelId);
}

// 설정 탭 안의 "제목 + 그 아래 설정들"을 섹션별 카드(.panel-card)로 묶는다.
// (요소를 옮기기만 하므로 id·이벤트는 그대로 유지된다)
function wrapPanelSectionsIntoCards() {
    document.querySelectorAll(".tab-panel").forEach((panel) => {
        if (panel.dataset.cardsReady) return;
        panel.dataset.cardsReady = "1";
        let card = null;
        Array.from(panel.children).forEach((child) => {
            if (child.classList.contains("panel-section-title")) {
                card = document.createElement("div");
                card.className = "panel-card";
                panel.insertBefore(card, child);
                // 제목 줄: [♡ 제목 ▼] ······ № 01 (번호는 CSS 카운터가 붙인다)
                const head = document.createElement("div");
                head.className = "panel-card-head";
                card.appendChild(head);
                head.appendChild(child);
                return;
            }
            if (card) card.appendChild(child);
        });
    });
}
wrapPanelSectionsIntoCards();

// ==== 사진 탭: 넣을 곳(본문 안 · 본문 옆 · 스티커)을 고르면 그 칸만 보인다 ====
function setPhotoView(view) {
    setSegmentedValue("photoView", view);
    document.querySelectorAll("#panel-image .panel-card").forEach((card) => {
        const own = card.querySelector(".panel-card-head > [data-photo-view]")?.dataset.photoView;
        card.style.display = !own || own === view ? "" : "none";
    });
}
document.querySelectorAll('.segmented-control[data-target="photoView"] button').forEach((btn) => btn.addEventListener("click", () => setPhotoView(btn.dataset.value)));
onClick("btnPhotoInsert", () => document.getElementById("btnInsertImage")?.click());
setPhotoView("inline");

// ==== 바텀시트 열기/닫기 (탭 클릭, 사진 선택, 프리셋 버튼에서 공통으로 사용) ====
function openSheetPanel(panelId) {
    const subWindow = document.querySelector(".adaptive-settings-window");
    const overlay = document.getElementById("sheetOverlay");
    const targetPanel = document.getElementById(panelId);
    if (!subWindow || !targetPanel) return;

    els.tabs.forEach((t) => t.classList.toggle("active", t.getAttribute("data-target") === panelId));
    els.panels.forEach((p) => p.classList.toggle("active", p.id === panelId));
    subWindow.classList.add("active");
    if (overlay) overlay.classList.add("active");
    if (document.querySelector(`.tab-btn[data-target="${panelId}"]`)) lastTabPanelId = panelId;
    // PC: 아래로 스크롤해 둔 상태에서 탭을 바꾸면, 새 탭 내용의 맨 위부터 보이게 맞춘다
    if (isDesktopLayout()) {
        const pane = document.getElementById("editorPane");
        const nav = document.querySelector(".bottom-tab-bar");
        if (pane && nav) {
            const top = subWindow.offsetTop - nav.offsetHeight - 22;
            if (pane.scrollTop > top) pane.scrollTop = Math.max(0, top);
        }
    }
}

function closeSheetPanel() {
    // PC 2단 화면에서는 패널을 닫지 않는다. (프리셋을 보고 있었다면 직전 탭으로 돌아감)
    if (isDesktopLayout()) {
        const current = document.querySelector(".tab-panel.active");
        if (!current || current.id === "panel-presets") openSheetPanel(lastTabPanelId);
        return;
    }
    const subWindow = document.querySelector(".adaptive-settings-window");
    const overlay = document.getElementById("sheetOverlay");
    els.tabs.forEach((t) => t.classList.remove("active"));
    els.panels.forEach((p) => p.classList.remove("active"));
    if (subWindow) subWindow.classList.remove("active");
    if (overlay) overlay.classList.remove("active");
}

document.addEventListener("DOMContentLoaded", () => {
    els.tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            const targetId = tab.getAttribute("data-target");
            if (tab.classList.contains("active")) {
                closeSheetPanel();
            } else {
                openSheetPanel(targetId);
            }
        });
    });

    const sheetOverlay = document.getElementById("sheetOverlay");
    if (sheetOverlay) sheetOverlay.addEventListener("click", closeSheetPanel);

    ensureDesktopPanelOpen();
    if (desktopLayoutQuery) {
        const onLayoutChange = () => {
            ensureDesktopPanelOpen();
            if (typeof refitCanvasNow === "function") refitCanvasNow();
            else if (typeof applyPreviewScale === "function") applyPreviewScale();
        };
        if (desktopLayoutQuery.addEventListener) desktopLayoutQuery.addEventListener("change", onLayoutChange);
        else if (desktopLayoutQuery.addListener) desktopLayoutQuery.addListener(onLayoutChange);
    }

    const btnCloseSheet = document.getElementById("btnCloseSheet");
    if (btnCloseSheet) btnCloseSheet.addEventListener("click", closeSheetPanel);

    const btnOpenPresets = document.getElementById("btnOpenPresets");
    if (btnOpenPresets) {
        btnOpenPresets.addEventListener("click", () => {
            const isOpen = document.getElementById("panel-presets")?.classList.contains("active");
            if (isOpen) closeSheetPanel();
            else openSheetPanel("panel-presets");
        });
    }

    // ==== 본문 글자 수 표시 ====
    const editorMeta = document.getElementById("editorMeta");
    if (editorMeta && els.editor) {
        const refreshEditorMeta = () => {
            const len = (els.editor.innerText || "").replace(/\n/g, "").length;
            editorMeta.textContent = `${len}자`;
        };
        els.editor.addEventListener("input", refreshEditorMeta);
        refreshEditorMeta();
    }

    document.querySelectorAll(".segmented-control button").forEach((btn) => {
        btn.addEventListener("click", () => {
            const parent = btn.parentElement;
            parent.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            const hiddenInput = document.getElementById(parent.getAttribute("data-target"));
            if (hiddenInput) { hiddenInput.value = btn.getAttribute("data-value"); updateCanvas(); }
        });
    });

    document.querySelectorAll('input[name="gradMode"]').forEach((radio) => {
        radio.addEventListener("change", () => updateCanvas());
    });

    els.ratioSelect.addEventListener("change", () => {
        const customArea = document.getElementById("customWidthArea");
        const customHint = document.getElementById("customWidthHint");
        const isFree = els.ratioSelect.value === "free";
        if (customArea) customArea.style.display = isFree ? "flex" : "none";
        if (customHint) customHint.style.display = isFree ? "block" : "none";
        updateCanvas();
    });

    els.editor.addEventListener("input", () => {
        if (typeof currentImageBlock !== "undefined" && currentImageBlock && !els.editor.contains(currentImageBlock)) {
            deselectImageBlock();
        }
        dropItemsMissingFromEditor();
        updateCanvas();
        pushHistory();
    });
    pushHistory(true);
    if (typeof renderPresets === "function") renderPresets();

    if (els.columnToggle) {
        const toggleColumnRows = () => {
            const show = els.columnToggle.checked ? "flex" : "none";
            const splitArea = document.getElementById("columnSplitArea");
            const gapArea = document.getElementById("columnGapArea");
            if (splitArea) splitArea.style.display = show;
            if (gapArea) gapArea.style.display = show;
        };
        toggleColumnRows();
        els.columnToggle.addEventListener("change", () => {
            toggleColumnRows();
            updateCanvas();
        });
    }

    if (els.fadeToggle) {
        const toggleFadeRow = () => {
            const fadeStartArea = document.getElementById("fadeStartArea");
            if (fadeStartArea) fadeStartArea.style.display = els.fadeToggle.checked ? "flex" : "none";
        };
        toggleFadeRow();
        els.fadeToggle.addEventListener("change", () => {
            toggleFadeRow();
            updateCanvas();
        });
    }

    if (els.indentToggle) {
        els.indentToggle.addEventListener("change", () => updateCanvas());
    }

    // 대사 탭: 로그/블록 모드 전환 시 관련 설정 행 보이기/숨기기
    const dialogueModeGroup = document.querySelector('.segmented-control[data-target="dialogueMode"]');
    if (dialogueModeGroup) {
        dialogueModeGroup.querySelectorAll("button").forEach((btn) => {
            btn.addEventListener("click", syncDialogueModeUI);
        });
        syncDialogueModeUI();
    }

    // 대사 탭: 켜고 끄는 칸이 바뀌면 딸린 칸들도 보이기/숨기기 + 다시 그리기
    ["dlgParagraphLayout", "dlgShowName", "dlgNoteShowNum", "dlgShowAvatar", "dlgNoteShowAvatar", "dlgShowTranslation"].forEach((id) => {
        document.getElementById(id)?.addEventListener("change", syncDialogueModeUI);
    });

    // 제목/글자크기 등을 빠르게 여러 번 건드릴 때(타이핑, 슬라이더 드래그)
    // updateCanvas()가 매 입력마다 동기적으로 강제 레이아웃을 발생시켜서
    // 캔버스가 순간적으로 흔들리거나 깨져 보이는 것처럼 느껴지는 문제가 있었다.
    // 짧은 시간 안에 여러 번 호출되면 화면이 그려지기 직전(rAF) 한 번으로 묶는다.
    let _updateCanvasRAF = null;
    function scheduleUpdateCanvas() {
        if (_updateCanvasRAF) return;
        _updateCanvasRAF = requestAnimationFrame(() => {
            _updateCanvasRAF = null;
            updateCanvas();
        });
    }

    const autoTriggers = [
        els.titleInput, els.creatorInput, els.canvasWidth, els.paddingTop, els.paddingBottom, els.paddingLeft, els.paddingRight,
        els.bgType, els.bgColor1, els.gradColor1, els.gradColor2, els.gradColor3, els.gradientDir,
        els.globalTextColor, els.subTextColor, els.hlColorA, els.hlColorB, els.hlColorC,
        els.quoteLineColor, els.enableQuoteColor, els.quoteColor, els.enableParenColor, els.parenColor,
        els.boxQuoteColor, els.boxQuoteWidth, els.dividerColor, document.getElementById("dividerWidth"), document.getElementById("dividerStyle"), els.fadeCount, els.indentSize,
        els.fontSelect, els.wordBreak, els.fontSize, els.letterSpacing, els.lineHeight,
        els.paraSpacing, els.fontScaleX, els.infoFontSize,
        els.columnSplitIndex, els.columnGap, els.textVerticalAlign, els.textHorizontalAnchor, els.textBlockWidth,
        els.headingTitleInput, els.headingSubtitleInput,
        els.headingTitleFont, els.headingTitleSize, els.headingTitleBold, document.getElementById("headingTitleColor"),
        els.headingSubtitleFont, els.headingSubtitleSize, els.headingSubtitleBold, document.getElementById("headingSubtitleColor"),
        els.dlgNameSuffix, els.dlgQuoteStyle, els.dlgShowTranslation, els.dlgShowAvatar, els.dlgShowName,
        els.dlgAvatarSize, els.dlgUseCharColor, els.dlgLineGap, els.dlgContinuationGap,
        els.dlgNameGap, document.getElementById("dlgNameFontSize"), document.getElementById("hlOpacity"),
        document.getElementById("dlgParagraphIndent"), document.getElementById("dlgNameColumnWidth"),
        document.getElementById("dlgNoteNumSize"), document.getElementById("dlgNoteAvatarSize"), document.getElementById("dlgNoteShowAvatar"), document.getElementById("dlgNoteShowNum"),
        document.getElementById("footnoteColor"), document.getElementById("footnoteAlign"), document.getElementById("footnoteDividerShow"),
        document.getElementById("footnoteDividerColor"), document.getElementById("footnoteDividerWidth")
    ];
    autoTriggers.forEach((el) => {
        if (el) { el.addEventListener("input", scheduleUpdateCanvas); el.addEventListener("change", scheduleUpdateCanvas); }
    });

    // 최초 렌더링. 페이지가 열리자마자 한 번 그리고,
    updateCanvas();

    // ⚠️ 핵심 버그 수정: 구글 폰트/커스텀 폰트(woff2)는 네트워크로 늦게 로드되는데,
    // 폰트가 다 로드되기 "전"에 measure된 글자 폭으로 줄바꿈이 정해지면
    // 나중에 폰트가 실제로 적용될 때 글자 너비가 바뀌면서 줄바꿈 위치가
    // 달라져 버린다(=1번처럼 나와야 할 게 2번처럼 흐트러짐).
    // 이전에는 이걸 "50ms 뒤에 한 번 더 그리기"로 땜질했는데, 폰트 로딩이
    // 그보다 오래 걸리는 네트워크(특히 최초 접속/캐시 없는 경우)에서는
    // 여전히 늦게 도착한 폰트가 반영이 안 됐다.
    // → 모든 폰트가 실제로 로드 완료된 시점(document.fonts.ready)에
    //   반드시 한 번 더 다시 그리도록 고쳐서, 폰트 로딩 속도와 무관하게
    //   항상 최종 폰트 기준으로 줄바꿈/비율이 계산되게 함.
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => updateCanvas()).catch(() => {});
    }
    // 혹시 모를 브라우저 호환성/예외 상황을 위한 이중 안전망
    setTimeout(() => updateCanvas(), 300);
    setTimeout(() => updateCanvas(), 1200);
});

// 저장/복사 직전에 한 번 더 맞춰 두기:
// 폰트가 다 불러와진 뒤 글자 크기(자동 축소)/장식 위치를 지금 설정 기준으로 다시 계산해서,
// 화면에 보이는 그대로 저장되게 한다.
async function syncBeforeExport() {
    try {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
    } catch (e) {}
    // HTML 배경이 아직 그려지는 중이면 끝날 때까지 기다림
    if (typeof flushHtmlBackground === "function") await flushHtmlBackground();
    try {
        if (typeof refitCanvasNow === "function") refitCanvasNow();
    } catch (e) {}
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

document.getElementById("btnCopy").addEventListener("click", async () => {
    if (!els.captureArea) return;
    if (!beginExportBusy("복사할 이미지 만드는 중…")) return;
    await syncBeforeExport();
    const originalHeight = els.captureArea.style.height;
    const originalOverflow = els.captureArea.style.overflow;
    const originalTransform = els.captureArea.style.transform;
    els.captureArea.style.transform = "none";
    if (els.ratioSelect.value === "free") {
        els.captureArea.style.height = els.captureArea.scrollHeight + "px";
    }
    els.captureArea.style.overflow = "visible";
    prepareCanvasForCapture(els.captureArea);
    await bakeBackgroundBlurForCapture();
    withSharpHtml2CanvasPatterns(getExportScale(els.captureArea), () => html2canvas(els.captureArea, captureOptions(els.captureArea)))
        .then((canvas) => {
            restoreCanvasAfterCapture(els.captureArea);
            restoreBackgroundBlurAfterCapture();
            els.captureArea.style.height = originalHeight;
            els.captureArea.style.overflow = originalOverflow;
            els.captureArea.style.transform = originalTransform;
            applyPreviewScale();
            endExportBusy();
            try { canvas.toBlob((blob) => {
                if (!blob) { showToast("이미지 변환에 실패했어요."); return; }
                const item = new ClipboardItem({ "image/png": blob });
                navigator.clipboard.write([item])
                    .then(() => showToast("클립보드에 복사됐어요"))
                    .catch(() => showToast("복사가 막혀 있어요 — 저장 버튼을 이용해 주세요."));
            }, "image/png"); } catch (err) {
                console.warn("복사 실패:", err);
                showToast("이미지 변환에 실패했어요.");
            }
        })
        .catch(() => {
            restoreCanvasAfterCapture(els.captureArea);
            restoreBackgroundBlurAfterCapture();
            els.captureArea.style.height = originalHeight;
            els.captureArea.style.overflow = originalOverflow;
            els.captureArea.style.transform = originalTransform;
            applyPreviewScale();
            endExportBusy();
            showToast("이미지 변환에 실패했어요. 다시 눌러 주세요.");
        });
});

document.getElementById("btnSave").addEventListener("click", async () => {
    if (!els.captureArea) return;
    if (!beginExportBusy("이미지 만드는 중…")) return;
    await syncBeforeExport();
    // "여러 장으로 나눠 저장"이 켜져 있고 두 장 이상이면 pages.js가 처리한다 (한 장이면 평소대로)
    if (typeof exportInPages === "function" && await exportInPages()) return;
    const originalHeight = els.captureArea.style.height;
    const originalOverflow = els.captureArea.style.overflow;
    const originalTransform = els.captureArea.style.transform;
    els.captureArea.style.transform = "none";
    if (els.ratioSelect.value === "free") {
        els.captureArea.style.height = els.captureArea.scrollHeight + "px";
    }
    els.captureArea.style.overflow = "visible";
    prepareCanvasForCapture(els.captureArea);
    await bakeBackgroundBlurForCapture();
    withSharpHtml2CanvasPatterns(getExportScale(els.captureArea), () => html2canvas(els.captureArea, captureOptions(els.captureArea)))
        .then((canvas) => {
            restoreCanvasAfterCapture(els.captureArea);
            restoreBackgroundBlurAfterCapture();
            els.captureArea.style.height = originalHeight;
            els.captureArea.style.overflow = originalOverflow;
            els.captureArea.style.transform = originalTransform;
            applyPreviewScale();
            endExportBusy();
            try { canvas.toBlob((blob) => {
                if (!blob) { showToast("이미지 변환에 실패했어요."); return; }
                const blobURL = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = blobURL;
                link.download = `excerpt_${Date.now()}.png`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(blobURL), 1000);
            }, "image/png"); } catch (err) {
                console.warn("저장 실패:", err);
                showToast("이미지 변환에 실패했어요.");
            }
        })
        .catch(() => {
            restoreCanvasAfterCapture(els.captureArea);
            restoreBackgroundBlurAfterCapture();
            els.captureArea.style.height = originalHeight;
            els.captureArea.style.overflow = originalOverflow;
            els.captureArea.style.transform = originalTransform;
            applyPreviewScale();
            endExportBusy();
            showToast("이미지 변환에 실패했어요. 다시 눌러 주세요.");
        });
});

document.getElementById("bgImageInput").addEventListener("change", function (e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            document.getElementById("bgImageLayer").style.backgroundImage = `url(${event.target.result})`;
            updateBgImageStyles();
            syncBgImageRemoveButton();
            if (typeof updateCanvas === "function") updateCanvas();
        };
        reader.readAsDataURL(file);
    }
});

// 배경 사진 빼기: 넣은 사진을 지우고 같은 사진도 다시 고를 수 있게 입력칸을 비운다.
// (버튼은 사진이 들어 있을 때만 보인다 — 작업 복원 등으로 사진이 들어와도 맞춰 보이도록 주기적으로 확인)
function syncBgImageRemoveButton() {
    const btn = document.getElementById("btnBgImageRemove");
    const layer = document.getElementById("bgImageLayer");
    if (!btn || !layer) return;
    const has = !!layer.style.backgroundImage && layer.style.backgroundImage !== "none";
    btn.style.display = has ? "" : "none";
}
document.getElementById("btnBgImageRemove")?.addEventListener("click", () => {
    const layer = document.getElementById("bgImageLayer");
    const input = document.getElementById("bgImageInput");
    if (layer) layer.style.backgroundImage = "";
    if (input) input.value = "";
    syncBgImageRemoveButton();
    if (typeof updateCanvas === "function") updateCanvas();
    if (typeof showToast === "function") showToast("배경 사진을 뺐어요");
});

function updateBgImageStyles() {
    const bgLayer = document.getElementById("bgImageLayer");
    const overlayLayer = document.getElementById("bgOverlayLayer");
    bgLayer.style.backgroundSize = `${document.getElementById("bgImageSize").value}%`;
    bgLayer.style.backgroundPosition = `${document.getElementById("bgImageX").value}% ${document.getElementById("bgImageY").value}%`;
    bgLayer.style.filter = `blur(${document.getElementById("bgImageBlur").value}px)`;
    const colorHex = document.getElementById("bgOverlayColor").value;
    const colorRgb = hexToRgb(colorHex).replace("rgb(", "").replace(")", "");
    const opacity = document.getElementById("bgOverlayOpacity").value;
    overlayLayer.style.backgroundColor = `rgba(${colorRgb}, ${opacity})`;
}

["bgImageSize", "bgImageX", "bgImageY", "bgImageBlur", "bgOverlayColor", "bgOverlayOpacity"].forEach((id) => {
    document.getElementById(id).addEventListener("input", updateBgImageStyles);
});

document.getElementById("textEditor").addEventListener("paste", function (e) {
    e.preventDefault();
    const text = (e.originalEvent || e).clipboardData.getData("text/plain").replace(/\r\n?|[\u2028\u2029]/g, "\n");
    if (typeof pasteWithDialogues === "function") pasteWithDialogues(text); // 이름 | “대사” 줄은 대사 블록으로 (dialogue-import.js)
    else document.execCommand("insertText", false, text);
});

function normalizeParagraphs(container) {
    const paragraphs = [];
    const paragraphAligns = [];
    const paragraphIndents = [];
    let currentParagraphNodes = [];
    let currentAlign = null;
    let currentIndent = false;

    function flushParagraph() {
        if (currentParagraphNodes.length > 0) {
            paragraphs.push(currentParagraphNodes);
            paragraphAligns.push(currentAlign);
            paragraphIndents.push(currentIndent);
            currentParagraphNodes = [];
        }
    }

    function parseNodes(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            currentParagraphNodes.push(node.cloneNode(true));
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            const tagName = node.tagName;
            if (tagName === "BR") {
                if (currentParagraphNodes.length > 0) flushParagraph();
                else { paragraphs.push([]); paragraphAligns.push(currentAlign); paragraphIndents.push(currentIndent); }
            } else if (node.classList.contains("dialogue-line")) {
                flushParagraph();
                paragraphs.push(node.cloneNode(true));
                paragraphAligns.push(node.style.textAlign || null);
                paragraphIndents.push(false);
                flushParagraph();
            } else if (node.classList.contains("box-quote")) {
                flushParagraph();
                paragraphs.push(node.cloneNode(true));
                paragraphAligns.push(node.style.textAlign || null);
                paragraphIndents.push(false);
                flushParagraph();
            } else if (node.classList.contains("hr-divider")) {
                flushParagraph();
                paragraphs.push(node.cloneNode(true));
                paragraphAligns.push(null);
                paragraphIndents.push(false);
                flushParagraph();
            } else if (node.classList.contains("template-block")) {
                flushParagraph();
                paragraphs.push(node.cloneNode(true));
                paragraphAligns.push(null);
                paragraphIndents.push(false);
                flushParagraph();
            } else if (node.classList.contains("editor-image-block")) {
                flushParagraph();
                const imgClone = node.cloneNode(true);
                imgClone.classList.remove("selected");
                imgClone.querySelectorAll(".no-export").forEach((el) => el.remove());
                paragraphs.push(imgClone);
                paragraphAligns.push(null);
                paragraphIndents.push(false);
                flushParagraph();
            } else if (node.classList.contains("dlg-editor-marker")) {
                // "대사 추가"로 삽입된 실제 대사 블록. 내부 구조(absolute 프사, grid 등)를 그대로
                // 보존해야 캔버스에서도 정확히 같은 모양으로 나오므로, 다른 블록들처럼 통째로 보존한다.
                flushParagraph();
                const markerClone = node.cloneNode(true);
                markerClone.removeAttribute("contenteditable");
                const content = markerClone.querySelector(".dlg-marker-content");
                if (content) ["contenteditable", "spellcheck"].forEach((name) => content.removeAttribute(name));
                paragraphs.push(markerClone);
                paragraphAligns.push(null);
                paragraphIndents.push(false);
                flushParagraph();
            } else if (node.classList.contains("html-embed-block")) {
                // "HTML 삽입"으로 넣은 사용자 정의 HTML 블록. 안의 구조를 손대지 않고 통째로 보존한다.
                flushParagraph();
                const htmlClone = node.cloneNode(true);
                htmlClone.removeAttribute("contenteditable");
                paragraphs.push(htmlClone);
                paragraphAligns.push(null);
                paragraphIndents.push(false);
                flushParagraph();
            } else if (tagName === "DIV" || tagName === "P" || /^H[1-6]$/.test(tagName)) {
                flushParagraph();
                const prevAlign = currentAlign;
                const prevIndent = currentIndent;
                if (node.style.textAlign) currentAlign = node.style.textAlign;
                if (node.classList.contains("indent-para")) currentIndent = true;
                Array.from(node.childNodes).forEach(parseNodes);
                flushParagraph();
                currentAlign = prevAlign;
                currentIndent = prevIndent;
            } else {
                if (node.querySelector("div, p, br, .dialogue-line, .box-quote, .template-block, .dlg-editor-marker, .html-embed-block")) Array.from(node.childNodes).forEach(parseNodes);
                else currentParagraphNodes.push(node.cloneNode(true));
            }
        }
    }

    Array.from(container.childNodes).forEach(parseNodes);
    flushParagraph();

    while (paragraphs.length > 0) {
        const lastPara = paragraphs[paragraphs.length - 1];
        if (!(lastPara instanceof HTMLElement)) {
            if (lastPara.every((node) => node.textContent.trim() === "")) { paragraphs.pop(); paragraphAligns.pop(); paragraphIndents.pop(); continue; }
        }
        break;
    }

    container.innerHTML = "";
    paragraphs.forEach((pNodes, idx) => {
        const align = paragraphAligns[idx];
        const indented = paragraphIndents[idx];
        if (pNodes instanceof HTMLElement && (pNodes.classList.contains("dialogue-line") || pNodes.classList.contains("box-quote") || pNodes.classList.contains("hr-divider") || pNodes.classList.contains("template-block") || pNodes.classList.contains("editor-image-block") || pNodes.classList.contains("dlg-editor-marker") || pNodes.classList.contains("html-embed-block"))) {
            if (align && !pNodes.classList.contains("editor-image-block") && !pNodes.classList.contains("hr-divider")) pNodes.style.textAlign = align;
            container.appendChild(pNodes);
        } else {
            const newDiv = document.createElement("div");
            if (align) newDiv.style.textAlign = align;
            if (indented) newDiv.classList.add("indent-para");
            if (pNodes.length === 0) newDiv.appendChild(document.createElement("br"));
            else pNodes.forEach((n) => newDiv.appendChild(n));
            container.appendChild(newDiv);
        }
    });

    if (container.childNodes.length === 0) container.innerHTML = "<div><br></div>";
}

/* ========================================================================
   본문 내 사진 삽입 기능
   - 편집기(#textEditor) 안에 이미지 블록을 삽입하고,
   - 너비/높이/채우기 방식/정렬/모서리 둥글기를 자유롭게 조절할 수 있게 함.
   - 삽입된 블록은 normalizeParagraphs()에서 dialogue-line과 동일하게
     "그대로 보존해야 하는 블록"으로 취급되어 미리보기(canvas)에도 그대로 반영됨.
   ======================================================================== */

let currentImageBlock = null;

function applyImageAlign(block, align) {
    const prevAlign = block.dataset.align;
    block.dataset.align = align;
    if (align === "left") {
        // 사진을 좌측에 띄우고 글자가 사진 오른쪽으로 자유롭게 흐르게 함
        block.style.float = "left";
        block.style.marginLeft = "0";
        block.style.marginRight = "14px";
        block.style.marginTop = "2px";
        block.style.marginBottom = "8px";
    } else if (align === "right") {
        // 사진을 우측에 띄우고 글자가 사진 왼쪽으로 자유롭게 흐르게 함
        block.style.float = "right";
        block.style.marginLeft = "14px";
        block.style.marginRight = "0";
        block.style.marginTop = "2px";
        block.style.marginBottom = "8px";
    } else if (align === "fill") {
        // 가득 채우기: 사진이 좌우 여백까지 무시하고 캔버스 끝에서 끝까지 꽉 채움.
        // 실제 "끝까지 붙이는" 계산(여백만큼 음수 마진)은 캔버스에 그릴 때(updateCanvas)
        // 마다 현재 여백값 기준으로 다시 계산한다 — 편집창 안에서는 그냥 편집창 폭 100%로만 보여줌.
        //
        // Chat2Img 참고사항: 드래그로 아무렇게나 늘이는 게 아니라, 정해둔 비율(1:1, 16:9 등)
        // 중 하나를 고르면 그 비율대로 꽉 채운다. 비율은 폭에 상관없이 항상 동일하게 유지되므로
        // (aspect-ratio) 편집창에서 보이는 크롭 그대로 실제 캔버스에도 나온다 — 편집창·캔버스의
        // 실제 픽셀 폭이 서로 달라도 문제없다.
        if (prevAlign !== "fill") {
            block.dataset.widthBeforeFill = block.style.width || "240px";
        }
        if (!block.dataset.fillRatio) block.dataset.fillRatio = "16:9";
        block.style.float = "none";
        block.style.marginLeft = "0";
        block.style.marginRight = "0";
        block.style.marginTop = "10px";
        block.style.marginBottom = "10px";
        block.style.width = "100%";
        block.style.height = "auto";
        const [rw, rh] = block.dataset.fillRatio.split(":").map(Number);
        block.style.aspectRatio = `${rw || 16} / ${rh || 9}`;
        if (block.dataset.fillPosX === undefined) block.dataset.fillPosX = "50";
        if (block.dataset.fillPosY === undefined) block.dataset.fillPosY = "50";
        const img = block.querySelector("img");
        if (img) {
            img.style.objectFit = "cover";
            img.style.objectPosition = `${block.dataset.fillPosX}% ${block.dataset.fillPosY}%`;
        }
    } else {
        // 가운데: 사진이 자기 줄을 독립적으로 차지 (기존 방식)
        block.style.float = "none";
        block.style.marginLeft = "auto";
        block.style.marginRight = "auto";
        block.style.marginTop = "10px";
        block.style.marginBottom = "10px";
    }

    if (align !== "fill" && prevAlign === "fill") {
        // fill에서 돌아올 땐 폭/높이를 원래 비율 기준으로 되살리고, aspect-ratio는 제거한다.
        const restoredWidth = parseInt(block.dataset.widthBeforeFill, 10) || 240;
        const ratio = parseFloat(block.dataset.naturalRatio) || 1;
        block.style.width = `${restoredWidth}px`;
        block.style.height = `${Math.max(20, Math.round(restoredWidth / ratio))}px`;
        block.style.aspectRatio = "";
        const img = block.querySelector("img");
        if (img) img.style.objectPosition = "center center";
    }

    // 가득 채우기는 드래그 리사이즈 대신 정해진 비율만 쓰므로, 모서리 핸들은 숨긴다.
    const resizeHandle = block.querySelector(".image-resize-handle");
    if (resizeHandle) resizeHandle.style.display = align === "fill" ? "none" : "";
}

function applyImageFillPosition(block, x, y) {
    if (!block) return;
    block.dataset.fillPosX = String(x);
    block.dataset.fillPosY = String(y);
    const img = block.querySelector("img");
    if (img) img.style.objectPosition = `${x}% ${y}%`;
}

function applyImageFillRatio(block, ratioStr) {
    if (!block) return;
    block.dataset.fillRatio = ratioStr;
    const [rw, rh] = ratioStr.split(":").map(Number);
    block.style.aspectRatio = `${rw || 16} / ${rh || 9}`;
}

function scrollSheetToImageBlockPanel() {
    const target = document.getElementById("imageBlockPanel");
    if (!target) return;
    let p = target.parentElement;
    while (p && !(p.scrollHeight > p.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
    if (!p) return;
    const delta = target.getBoundingClientRect().top - p.getBoundingClientRect().top;
    p.scrollTop += delta - 56;
}

function selectImageBlock(block, scrollToPanel) {
    if (currentImageBlock && currentImageBlock !== block) {
        currentImageBlock.classList.remove("selected");
    }
    currentImageBlock = block;
    block.classList.add("selected");

    const panel = document.getElementById("imageBlockPanel");
    const emptyHint = document.getElementById("imageBlockEmptyHint");
    if (panel) panel.style.display = "flex";
    if (emptyHint) emptyHint.style.display = "none";
    setPhotoView("inline");
    openSheetPanel("panel-image");
    if (scrollToPanel) setTimeout(scrollSheetToImageBlockPanel, 60);

    const sizeInput = document.getElementById("imgBlockSize");
    const radiusInput = document.getElementById("imgBlockRadius");
    const sizeArea = document.getElementById("imgBlockSizeArea");
    const sizeHint = document.getElementById("imgBlockSizeHint");

    const align = block.dataset.align || "center";
    const isFill = align === "fill";

    if (sizeArea) sizeArea.style.display = isFill ? "none" : "";
    if (sizeHint) sizeHint.style.display = isFill ? "none" : "";
    if (sizeInput && !isFill) sizeInput.value = parseInt(block.style.width, 10) || block.offsetWidth || 240;
    if (radiusInput) radiusInput.value = parseInt(block.style.borderRadius, 10) || 0;

    document.querySelectorAll("#imgBlockAlignGroup button").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-value") === align);
    });

    const fillRatioArea = document.getElementById("imgBlockFillRatioArea");
    const fillRatioHint = document.getElementById("imgBlockFillRatioHint");
    const fillDirArea = document.getElementById("imgBlockFillDirArea");
    const fillDirYArea = document.getElementById("imgBlockFillDirYArea");
    const fillDirHint = document.getElementById("imgBlockFillDirHint");
    if (fillRatioArea) fillRatioArea.style.display = isFill ? "" : "none";
    if (fillRatioHint) fillRatioHint.style.display = isFill ? "" : "none";
    if (fillDirArea) fillDirArea.style.display = isFill ? "" : "none";
    if (fillDirYArea) fillDirYArea.style.display = isFill ? "" : "none";
    if (fillDirHint) fillDirHint.style.display = isFill ? "" : "none";
    if (isFill) {
        const ratioSelect = document.getElementById("imgBlockFillRatio");
        if (ratioSelect) ratioSelect.value = block.dataset.fillRatio || "16:9";
        const posXInput = document.getElementById("imgBlockFillPosX");
        const posYInput = document.getElementById("imgBlockFillPosY");
        if (posXInput) posXInput.value = block.dataset.fillPosX || "50";
        if (posYInput) posYInput.value = block.dataset.fillPosY || "50";
    }
}

function deselectImageBlock() {
    if (currentImageBlock) currentImageBlock.classList.remove("selected");
    currentImageBlock = null;
    const panel = document.getElementById("imageBlockPanel");
    const emptyHint = document.getElementById("imageBlockEmptyHint");
    if (panel) panel.style.display = "none";
    if (emptyHint) emptyHint.style.display = "block";
    const imagePanelOpen = document.getElementById("panel-image")?.classList.contains("active");
    if (imagePanelOpen) closeSheetPanel();
}

function applyPanelToBlock() {
    if (!currentImageBlock) return;
    const isFill = currentImageBlock.dataset.align === "fill";

    if (!isFill) {
        const sizeInput = document.getElementById("imgBlockSize");
        const ratio = parseFloat(currentImageBlock.dataset.naturalRatio) || 1;
        const w = Math.max(20, parseInt(sizeInput.value, 10) || 20);
        const h = Math.max(20, Math.round(w / ratio));
        currentImageBlock.style.width = `${w}px`;
        currentImageBlock.style.height = `${h}px`;
    }

    const radiusInput = document.getElementById("imgBlockRadius");
    if (radiusInput) {
        const radius = Math.max(0, parseInt(radiusInput.value, 10) || 0);
        currentImageBlock.style.borderRadius = `${radius}px`;
    }

    updateCanvas();
}

// 되돌리기/다시실행 등으로 편집창 내용이 통째로 다시 만들어지면 사진 블록의 크기 조절 핸들 이벤트가
// 사라져서 "사진 편집이 안 되는" 상태가 됐다. 그래서 캔버스를 갱신할 때마다 아직 이벤트가 안
// 붙은 사진 블록을 찾아 다시 붙여 준다. (핸들이 없으면 새로 만든다)
function rebindImageBlocks() {
    if (!els.editor) return;
    els.editor.querySelectorAll(".editor-image-block").forEach((block) => {
        if (block.__imgBound) return;
        if (!block.querySelector(".image-resize-handle")) {
            const handle = document.createElement("div");
            handle.className = "image-resize-handle no-export";
            block.appendChild(handle);
        }
        attachImageBlockInteractions(block);
        if (currentImageBlock && !els.editor.contains(currentImageBlock)) currentImageBlock = null;
    });
}

function attachImageBlockInteractions(block) {
    const handle = block.querySelector(".image-resize-handle");
    const img = block.querySelector("img");
    if (!handle || !img || block.__imgBound) return;
    block.__imgBound = true;

    // ---- 모서리 드래그 = 박스 크기 조절 (항상 비율 고정) ----
    let resizing = false;
    let startX, startY, startW, ratio;

    handle.addEventListener("pointerdown", (e) => {
        if (block.dataset.align === "fill") return; // 가득 채우기는 드래그로 늘이지 않고, 정해진 비율만 사용
        e.preventDefault();
        e.stopPropagation();
        resizing = true;
        try { handle.setPointerCapture(e.pointerId); } catch (err) {}
        startX = e.clientX;
        startY = e.clientY;
        startW = parseInt(block.style.width, 10) || block.offsetWidth;
        block.dataset.__resizeStartH = String(parseInt(block.style.height, 10) || block.offsetHeight);
        ratio = parseFloat(block.dataset.naturalRatio) || 1;
        selectImageBlock(block);
    });

    handle.addEventListener("pointermove", (e) => {
        if (!resizing) return;
        e.preventDefault();
        const dx = e.clientX - startX;
        const newW = Math.max(20, Math.round(startW + dx));
        const newH = Math.max(20, Math.round(newW / ratio));

        block.style.width = `${newW}px`;
        block.style.height = `${newH}px`;

        const sizeInput = document.getElementById("imgBlockSize");
        if (sizeInput) sizeInput.value = newW;
    });

    const endResize = (e) => {
        if (!resizing) return;
        resizing = false;
        try { handle.releasePointerCapture(e.pointerId); } catch (err) {}
        updateCanvas();
    };
    handle.addEventListener("pointerup", endResize);
    handle.addEventListener("pointercancel", endResize);
}

function insertImageBlock(dataURL, naturalW, naturalH) {
    const editor = els.editor;
    editor.focus();

    const editorWidth = editor.clientWidth || 300;
    // 기본으로 "글 옆에 사진"이 바로 보이도록, 전체 폭이 아니라
    // 편집창 폭의 절반 정도 + 좌측 정렬(float)을 기본값으로 삽입한다.
    // (그동안은 기본이 거의 전체 폭 + 가운데 정렬이라, 사진이 항상
    //  자기 혼자 한 줄을 차지해서 "옆으로 흐르는" 모습이 아예 안 보였음)
    const defaultSideWidth = Math.round(Math.min(editorWidth - 4, Math.max(140, editorWidth * 0.46)));
    let w = naturalW ? Math.min(defaultSideWidth, naturalW) : defaultSideWidth;
    let h = naturalW && naturalH ? Math.round((w * naturalH) / naturalW) : w;

    const block = document.createElement("div");
    block.className = "editor-image-block";
    block.setAttribute("contenteditable", "false");
    block.dataset.align = "left";
    block.dataset.naturalRatio = naturalW && naturalH ? (naturalW / naturalH).toFixed(6) : "1";
    block.style.width = `${w}px`;
    block.style.height = `${h}px`;
    block.style.borderRadius = "0px";
    block.dataset.originalSrc = dataURL;
    block.dataset.cropRect = JSON.stringify({ x: 0, y: 0, w: 100, h: 100 });
    applyImageAlign(block, "left");

    const img = document.createElement("img");
    img.src = dataURL;
    img.alt = "";
    img.draggable = false;
    img.style.objectFit = "cover";
    block.appendChild(img);

    const handle = document.createElement("div");
    handle.className = "image-resize-handle no-export";
    block.appendChild(handle);

    attachImageBlockInteractions(block);

    const selection = window.getSelection();
    let range;
    if (selection && selection.rangeCount && editor.contains(selection.anchorNode)) {
        range = selection.getRangeAt(0);
    } else {
        range = document.createRange();
        range.selectNodeContents(editor);
        range.collapse(false);
    }
    if (markerOf(range.endContainer)) moveRangeOutOfDialogue(range);
    else range.deleteContents();
    range.insertNode(block);

    if (!block.nextSibling) {
        const spacer = document.createElement("div");
        spacer.appendChild(document.createElement("br"));
        block.after(spacer);
    }

    const newRange = document.createRange();
    newRange.setStartAfter(block);
    newRange.collapse(true);
    if (selection) {
        selection.removeAllRanges();
        selection.addRange(newRange);
    }

    updateCanvas();
    selectImageBlock(block, true);
}

/* =========================================================
   사진 자르기(크롭) 오버레이 — 모서리 드래그로 자유롭게 영역 선택
   ========================================================= */
let cropTargetBlock = null;
let cropNaturalW = 0;
let cropNaturalH = 0;
let cropImgLeft = 0;
let cropImgTop = 0;
let cropImgW = 0;
let cropImgH = 0;
let cropAspectMode = "free"; // "free" | "1:1" | "original"
let cropBoxRect = { x1: 0, y1: 0, x2: 0, y2: 0 }; // 스테이지 좌표계(px), 절대값

function getCropAspectRatio() {
    if (cropAspectMode === "1:1") return 1;
    if (cropAspectMode === "original") return cropNaturalW / cropNaturalH || 1;
    return null;
}

function clampNum(v, min, max) {
    return Math.min(max, Math.max(min, v));
}

function layoutCropImage() {
    const stage = document.getElementById("cropStage");
    const stageImg = document.getElementById("cropStageImg");
    if (!stage || !stageImg || !cropNaturalW || !cropNaturalH) return;
    const pad = 20;
    const availW = Math.max(40, stage.clientWidth - pad * 2);
    const availH = Math.max(40, stage.clientHeight - pad * 2);
    const scale = Math.min(availW / cropNaturalW, availH / cropNaturalH);
    cropImgW = cropNaturalW * scale;
    cropImgH = cropNaturalH * scale;
    cropImgLeft = (stage.clientWidth - cropImgW) / 2;
    cropImgTop = (stage.clientHeight - cropImgH) / 2;
    stageImg.style.left = `${cropImgLeft}px`;
    stageImg.style.top = `${cropImgTop}px`;
    stageImg.style.width = `${cropImgW}px`;
    stageImg.style.height = `${cropImgH}px`;
}

function renderCropBox() {
    const box = document.getElementById("cropBox");
    if (!box) return;
    const { x1, y1, x2, y2 } = cropBoxRect;
    const left = Math.min(x1, x2);
    const top = Math.min(y1, y2);
    const w = Math.abs(x2 - x1);
    const h = Math.abs(y2 - y1);
    box.style.left = `${left}px`;
    box.style.top = `${top}px`;
    box.style.width = `${w}px`;
    box.style.height = `${h}px`;

    const stage = document.getElementById("cropStage");
    const stageW = stage ? stage.clientWidth : 0;
    const stageH = stage ? stage.clientHeight : 0;
    const dimTop = document.querySelector(".crop-dim-top");
    const dimBottom = document.querySelector(".crop-dim-bottom");
    const dimLeft = document.querySelector(".crop-dim-left");
    const dimRight = document.querySelector(".crop-dim-right");
    if (dimTop) {
        dimTop.style.left = "0px";
        dimTop.style.top = "0px";
        dimTop.style.width = `${stageW}px`;
        dimTop.style.height = `${top}px`;
    }
    if (dimBottom) {
        dimBottom.style.left = "0px";
        dimBottom.style.top = `${top + h}px`;
        dimBottom.style.width = `${stageW}px`;
        dimBottom.style.height = `${Math.max(0, stageH - (top + h))}px`;
    }
    if (dimLeft) {
        dimLeft.style.left = "0px";
        dimLeft.style.top = `${top}px`;
        dimLeft.style.width = `${left}px`;
        dimLeft.style.height = `${h}px`;
    }
    if (dimRight) {
        dimRight.style.left = `${left + w}px`;
        dimRight.style.top = `${top}px`;
        dimRight.style.width = `${Math.max(0, stageW - (left + w))}px`;
        dimRight.style.height = `${h}px`;
    }
}

function setCropBoxFromPercent(rect) {
    cropBoxRect = {
        x1: cropImgLeft + (rect.x / 100) * cropImgW,
        y1: cropImgTop + (rect.y / 100) * cropImgH,
        x2: cropImgLeft + ((rect.x + rect.w) / 100) * cropImgW,
        y2: cropImgTop + ((rect.y + rect.h) / 100) * cropImgH
    };
    renderCropBox();
}

function getCropBoxPercent() {
    const left = Math.min(cropBoxRect.x1, cropBoxRect.x2);
    const top = Math.min(cropBoxRect.y1, cropBoxRect.y2);
    const w = Math.abs(cropBoxRect.x2 - cropBoxRect.x1);
    const h = Math.abs(cropBoxRect.y2 - cropBoxRect.y1);
    const x = clampNum(((left - cropImgLeft) / cropImgW) * 100, 0, 100);
    const y = clampNum(((top - cropImgTop) / cropImgH) * 100, 0, 100);
    const wPct = clampNum((w / cropImgW) * 100, 0, 100 - x);
    const hPct = clampNum((h / cropImgH) * 100, 0, 100 - y);
    return { x, y, w: wPct, h: hPct };
}

function setCropAspectUI(mode) {
    cropAspectMode = mode;
    document.querySelectorAll("#cropAspectGroup button").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-aspect") === mode);
    });
    const aspect = getCropAspectRatio();
    if (!aspect) return;

    const bounds = { left: cropImgLeft, top: cropImgTop, right: cropImgLeft + cropImgW, bottom: cropImgTop + cropImgH };
    const centerX = (cropBoxRect.x1 + cropBoxRect.x2) / 2;
    const centerY = (cropBoxRect.y1 + cropBoxRect.y2) / 2;
    const curH = Math.abs(cropBoxRect.y2 - cropBoxRect.y1);

    let newW = Math.min(cropImgW, curH * aspect);
    let newH = newW / aspect;
    if (newH > cropImgH) {
        newH = cropImgH;
        newW = newH * aspect;
    }

    let x1 = centerX - newW / 2;
    let x2 = centerX + newW / 2;
    let y1 = centerY - newH / 2;
    let y2 = centerY + newH / 2;

    if (x1 < bounds.left) { x2 += bounds.left - x1; x1 = bounds.left; }
    if (x2 > bounds.right) { x1 -= x2 - bounds.right; x2 = bounds.right; }
    if (y1 < bounds.top) { y2 += bounds.top - y1; y1 = bounds.top; }
    if (y2 > bounds.bottom) { y1 -= y2 - bounds.bottom; y2 = bounds.bottom; }

    cropBoxRect = { x1, y1, x2, y2 };
    renderCropBox();
}

function openCropTool(block) {
    const overlay = document.getElementById("cropOverlay");
    const stageImg = document.getElementById("cropStageImg");
    if (!overlay || !stageImg) return;
    cropTargetBlock = block;
    const originalSrc = block.dataset.originalSrc || block.querySelector("img").src;

    overlay.style.display = "flex";

    stageImg.onload = () => {
        cropNaturalW = stageImg.naturalWidth;
        cropNaturalH = stageImg.naturalHeight;
        layoutCropImage();
        let rectPct;
        try {
            rectPct = JSON.parse(block.dataset.cropRect || "");
        } catch (err) {
            rectPct = null;
        }
        if (!rectPct || typeof rectPct.w !== "number") rectPct = { x: 0, y: 0, w: 100, h: 100 };
        setCropBoxFromPercent(rectPct);
        setCropAspectUI(block.dataset.cropAspect || "free");
    };
    stageImg.src = originalSrc;
}

function closeCropTool() {
    const overlay = document.getElementById("cropOverlay");
    if (overlay) overlay.style.display = "none";
    cropTargetBlock = null;
}

function applyCropTool() {
    if (!cropTargetBlock) return;
    const block = cropTargetBlock;
    const originalSrc = block.dataset.originalSrc || block.querySelector("img").src;
    const rectPct = getCropBoxPercent();

    const srcImg = new Image();
    srcImg.onload = () => {
        const natW = srcImg.naturalWidth;
        const natH = srcImg.naturalHeight;
        if (!natW || !natH) {
            showToast("이미지를 불러오지 못했어요. 다시 시도해주세요.");
            closeCropTool();
            return;
        }

        // 소스 이미지의 실제 범위를 절대 벗어나지 않도록 확실히 고정한다.
        // 범위를 살짝이라도 벗어나면 일부 브라우저(특히 모바일)에서
        // drawImage가 아무것도 그리지 않고 캔버스를 투명한 채로 남기는데,
        // 그 상태로 JPEG로 저장하면 투명 영역이 검게 칠해져서
        // 사진이 통째로 새까맣게 나오는 문제가 있었다.
        let sx = clampNum(Math.round((rectPct.x / 100) * natW), 0, natW - 1);
        let sy = clampNum(Math.round((rectPct.y / 100) * natH), 0, natH - 1);
        let sw = clampNum(Math.round((rectPct.w / 100) * natW), 1, natW - sx);
        let sh = clampNum(Math.round((rectPct.h / 100) * natH), 1, natH - sy);

        if (sw < 2 || sh < 2) {
            showToast("자르기 영역이 올바르지 않아요. 다시 잡아주세요.");
            closeCropTool();
            return;
        }

        const canvas = document.createElement("canvas");
        canvas.width = sw;
        canvas.height = sh;
        const ctx = canvas.getContext("2d");
        // 투명 영역이 JPEG로 저장될 때 검은색으로 채워지는 것을 막기 위해
        // 항상 흰 배경을 먼저 깔아둔다 (그림이 제대로 그려지면 안 보임).
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, sw, sh);

        try {
            ctx.drawImage(srcImg, sx, sy, sw, sh, 0, 0, sw, sh);
        } catch (err) {
            showToast("자르는 중 오류가 발생했어요. 다시 시도해주세요.");
            closeCropTool();
            return;
        }

        let mime = "image/jpeg";
        const mimeMatch = /^data:([^;]+);/.exec(originalSrc);
        if (mimeMatch && (mimeMatch[1] === "image/png" || mimeMatch[1] === "image/webp")) mime = mimeMatch[1];
        const croppedDataURL = canvas.toDataURL(mime, 0.92);

        const img = block.querySelector("img");
        if (img) img.src = croppedDataURL;
        block.dataset.naturalRatio = (sw / sh).toFixed(6);
        block.dataset.cropRect = JSON.stringify(rectPct);
        block.dataset.cropAspect = cropAspectMode;

        // 박스 비율을 잘라낸 이미지 비율과 항상 일치시킴 (너비 유지, 높이만 재계산)
        const curW = parseInt(block.style.width, 10) || block.offsetWidth || 240;
        const newH = Math.max(20, Math.round(curW / (sw / sh)));
        block.style.height = `${newH}px`;

        const sizeInput = document.getElementById("imgBlockSize");
        if (sizeInput) sizeInput.value = curW;

        updateCanvas();
        closeCropTool();
    };
    srcImg.onerror = () => {
        showToast("이미지를 불러오지 못했어요. 다시 시도해주세요.");
        closeCropTool();
    };
    srcImg.src = originalSrc;
}

document.addEventListener("DOMContentLoaded", () => {
    const cropBox = document.getElementById("cropBox");
    const btnCropCancel = document.getElementById("btnCropCancel");
    const btnCropApply = document.getElementById("btnCropApply");

    if (btnCropCancel) btnCropCancel.addEventListener("click", closeCropTool);
    if (btnCropApply) btnCropApply.addEventListener("click", applyCropTool);

    document.querySelectorAll("#cropAspectGroup button").forEach((btn) => {
        btn.addEventListener("click", () => {
            setCropAspectUI(btn.getAttribute("data-aspect"));
        });
    });

    window.addEventListener("resize", () => {
        const overlay = document.getElementById("cropOverlay");
        if (overlay && overlay.style.display !== "none") {
            const prevPct = getCropBoxPercent();
            layoutCropImage();
            setCropBoxFromPercent(prevPct);
        }
        // 화면 회전, 키보드 표시/숨김 등으로 실제 사용 가능한 폭이 바뀔 때마다
        // 캔버스/편집창 폭 계산을 다시 맞춰서, 오래된 값 그대로 남아
        // 글자가 잘리거나 비율이 어긋나 보이는 것을 방지
        updateCanvas();
    });
    if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", () => updateCanvas());
    }

    if (cropBox) {
        const minSize = 32;

        // ---- 크롭 박스 이동 ----
        let moving = false;
        let moveStartX = 0;
        let moveStartY = 0;
        let startRect = null;

        cropBox.addEventListener("pointerdown", (e) => {
            if (e.target.closest(".crop-handle")) return;
            e.preventDefault();
            moving = true;
            try { cropBox.setPointerCapture(e.pointerId); } catch (err) {}
            moveStartX = e.clientX;
            moveStartY = e.clientY;
            startRect = { ...cropBoxRect };
        });

        cropBox.addEventListener("pointermove", (e) => {
            if (!moving) return;
            e.preventDefault();
            const dx = e.clientX - moveStartX;
            const dy = e.clientY - moveStartY;
            const w = Math.abs(startRect.x2 - startRect.x1);
            const h = Math.abs(startRect.y2 - startRect.y1);
            const bounds = { left: cropImgLeft, top: cropImgTop, right: cropImgLeft + cropImgW, bottom: cropImgTop + cropImgH };
            const newLeft = clampNum(Math.min(startRect.x1, startRect.x2) + dx, bounds.left, bounds.right - w);
            const newTop = clampNum(Math.min(startRect.y1, startRect.y2) + dy, bounds.top, bounds.bottom - h);
            cropBoxRect = { x1: newLeft, y1: newTop, x2: newLeft + w, y2: newTop + h };
            renderCropBox();
        });

        const endMove = (e) => {
            if (!moving) return;
            moving = false;
            try { cropBox.releasePointerCapture(e.pointerId); } catch (err) {}
        };
        cropBox.addEventListener("pointerup", endMove);
        cropBox.addEventListener("pointercancel", endMove);

        // ---- 모서리 손잡이 = 크롭 영역 크기 조절 ----
        cropBox.querySelectorAll(".crop-handle").forEach((handle) => {
            const key = handle.getAttribute("data-handle");
            let resizing = false;

            handle.addEventListener("pointerdown", (e) => {
                e.preventDefault();
                e.stopPropagation();
                resizing = true;
                try { handle.setPointerCapture(e.pointerId); } catch (err) {}
            });

            handle.addEventListener("pointermove", (e) => {
                if (!resizing) return;
                e.preventDefault();
                const stage = document.getElementById("cropStage");
                const rect = stage.getBoundingClientRect();
                const px = e.clientX - rect.left;
                const py = e.clientY - rect.top;
                const bounds = { left: cropImgLeft, top: cropImgTop, right: cropImgLeft + cropImgW, bottom: cropImgTop + cropImgH };
                const aspect = getCropAspectRatio();

                let anchorX, anchorY;
                if (key === "tl") { anchorX = cropBoxRect.x2; anchorY = cropBoxRect.y2; }
                if (key === "tr") { anchorX = cropBoxRect.x1; anchorY = cropBoxRect.y2; }
                if (key === "bl") { anchorX = cropBoxRect.x2; anchorY = cropBoxRect.y1; }
                if (key === "br") { anchorX = cropBoxRect.x1; anchorY = cropBoxRect.y1; }

                const movesLeft = key === "tl" || key === "bl";
                const movesTop = key === "tl" || key === "tr";

                if (!aspect) {
                    let x1 = movesLeft ? clampNum(px, bounds.left, anchorX - minSize) : anchorX;
                    let x2 = movesLeft ? anchorX : clampNum(px, anchorX + minSize, bounds.right);
                    let y1 = movesTop ? clampNum(py, bounds.top, anchorY - minSize) : anchorY;
                    let y2 = movesTop ? anchorY : clampNum(py, anchorY + minSize, bounds.bottom);
                    cropBoxRect = { x1, y1, x2, y2 };
                } else {
                    const maxWFromBoundsX = movesLeft ? anchorX - bounds.left : bounds.right - anchorX;
                    const maxHFromBoundsY = movesTop ? anchorY - bounds.top : bounds.bottom - anchorY;
                    const maxWFromH = maxHFromBoundsY * aspect;
                    const effectiveMaxW = Math.max(minSize, Math.min(maxWFromBoundsX, maxWFromH));
                    const desiredW = Math.abs(px - anchorX);
                    const newW = clampNum(desiredW, minSize, effectiveMaxW);
                    const newH = newW / aspect;

                    let x1 = movesLeft ? anchorX - newW : anchorX;
                    let x2 = movesLeft ? anchorX : anchorX + newW;
                    let y1 = movesTop ? anchorY - newH : anchorY;
                    let y2 = movesTop ? anchorY : anchorY + newH;
                    cropBoxRect = { x1, y1, x2, y2 };
                }
                renderCropBox();
            });

            const endResize = (e) => {
                if (!resizing) return;
                resizing = false;
                try { handle.releasePointerCapture(e.pointerId); } catch (err) {}
            };
            handle.addEventListener("pointerup", endResize);
            handle.addEventListener("pointercancel", endResize);
        });
    }
});

document.addEventListener("DOMContentLoaded", () => {
    const btnInsertImage = document.getElementById("btnInsertImage");
    const imageInsertInput = document.getElementById("imageInsertInput");

    if (btnInsertImage && imageInsertInput) {
        btnInsertImage.addEventListener("click", () => {
            imageInsertInput.value = "";
            imageInsertInput.click();
        });

        imageInsertInput.addEventListener("change", function (e) {
            const file = e.target.files[0];
            if (!file) return;
            if (!file.type || !file.type.startsWith("image/")) {
                showToast("이미지 파일만 삽입할 수 있어요.");
                return;
            }
            const reader = new FileReader();
            reader.onload = async (event) => {
                let dataURL = event.target.result;
                const conv = await maybeAsciiConvert(dataURL);
                if (conv) dataURL = conv.dataUrl;
                const tempImg = new Image();
                tempImg.onload = () => insertImageBlock(dataURL, tempImg.naturalWidth, tempImg.naturalHeight);
                tempImg.onerror = () => insertImageBlock(dataURL, 0, 0);
                tempImg.src = dataURL;
            };
            reader.readAsDataURL(file);
        });
    }

    els.editor.addEventListener("click", (e) => {
        // 크기 조절 핸들 클릭/드래그는 선택 토글과 무관하게 별도로 처리됨
        if (e.target.closest(".image-resize-handle")) return;

        const block = e.target.closest(".editor-image-block");
        if (block && els.editor.contains(block)) {
            if (currentImageBlock === block) {
                // 선택된 사진을 한 번 더 누르면 선택 해제
                deselectImageBlock();
            } else {
                selectImageBlock(block, true);
            }
        } else {
            deselectImageBlock();
        }
    });

    document.addEventListener("click", (e) => {
        const panel = document.getElementById("imageBlockPanel");
        if (!panel || panel.style.display === "none") return;
        if (panel.contains(e.target) || els.editor.contains(e.target)) return;
        // 자르기 창에서 누른 것은 "바깥을 누른 것"이 아니다 (적용하면 사진 창이 닫혀서 자르기 초기화를 바로 못 눌렀다)
        if (e.target.closest && e.target.closest("#cropOverlay")) return;
        deselectImageBlock();
    });

    ["imgBlockSize", "imgBlockRadius"].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener("input", applyPanelToBlock);
        el.addEventListener("change", applyPanelToBlock);
    });

    const btnOpenCrop = document.getElementById("btnOpenCrop");
    if (btnOpenCrop) {
        btnOpenCrop.addEventListener("click", () => {
            if (!currentImageBlock) return;
            openCropTool(currentImageBlock);
        });
    }

    const btnResetCrop = document.getElementById("btnResetCrop");
    if (btnResetCrop) {
        btnResetCrop.addEventListener("click", () => {
            if (!currentImageBlock) return;
            const block = currentImageBlock;
            const originalSrc = block.dataset.originalSrc;
            if (!originalSrc) return;
            const img = block.querySelector("img");
            if (img) img.src = originalSrc;
            block.dataset.cropRect = JSON.stringify({ x: 0, y: 0, w: 100, h: 100 });
            const tempImg = new Image();
            tempImg.onload = () => {
                block.dataset.naturalRatio = (tempImg.naturalWidth / tempImg.naturalHeight).toFixed(6);
                const w = parseInt(block.style.width, 10) || block.offsetWidth || 240;
                const h = Math.max(20, Math.round(w / parseFloat(block.dataset.naturalRatio)));
                block.style.height = `${h}px`;
                updateCanvas();
            };
            tempImg.src = originalSrc;
        });
    }

    document.querySelectorAll('[data-img-step]').forEach((btn) => {
        btn.addEventListener("click", () => {
            if (!currentImageBlock) return;
            const prop = btn.getAttribute("data-img-step");
            const step = parseInt(btn.getAttribute("data-step"), 10) || 0;
            const inputId = prop === "size" ? "imgBlockSize" : "imgBlockRadius";
            const input = document.getElementById(inputId);
            if (!input) return;
            const minVal = prop === "radius" ? 0 : 20;
            const newVal = Math.max(minVal, (parseInt(input.value, 10) || 0) + step);
            input.value = newVal;
            input.dispatchEvent(new Event("input", { bubbles: true }));
        });
    });

    document.querySelectorAll("#imgBlockAlignGroup button").forEach((btn) => {
        btn.addEventListener("click", () => {
            if (!currentImageBlock) return;
            document.querySelectorAll("#imgBlockAlignGroup button").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            applyImageAlign(currentImageBlock, btn.getAttribute("data-value"));
            selectImageBlock(currentImageBlock); // 크기 입력 라벨/방향 패널 등 표시 상태 다시 동기화
            updateCanvas();
        });
    });

    const fillRatioSelect = document.getElementById("imgBlockFillRatio");
    if (fillRatioSelect) {
        fillRatioSelect.addEventListener("change", () => {
            if (!currentImageBlock) return;
            applyImageFillRatio(currentImageBlock, fillRatioSelect.value);
            updateCanvas();
        });
    }

    ["imgBlockFillPosX", "imgBlockFillPosY"].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener("input", () => {
            if (!currentImageBlock) return;
            const x = parseInt(document.getElementById("imgBlockFillPosX").value, 10) || 0;
            const y = parseInt(document.getElementById("imgBlockFillPosY").value, 10) || 0;
            applyImageFillPosition(currentImageBlock, x, y);
            updateCanvas();
        });
    });

    const btnRemoveImageBlock = document.getElementById("btnRemoveImageBlock");
    if (btnRemoveImageBlock) {
        btnRemoveImageBlock.addEventListener("click", () => {
            if (!currentImageBlock) return;
            const toRemove = currentImageBlock;
            deselectImageBlock();
            toRemove.remove();
            updateCanvas();
        });
    }
});


// ===== 본문 옆 사진 (Chat2Img 스타일: 한쪽 칸을 채우는 사진) =====
const sideImg = { src: "", nw: 0, nh: 0, posX: 50, posY: 50 };

// ===== 본문 옆 글자 (위 · 아래 · 왼쪽 · 오른쪽에 글자 칸 붙이기) =====
// 방향마다 글자 칸을 하나씩 둘 수 있고, 옆 사진과도 함께 쓸 수 있다.
const SIDE_DIRS = ["left", "right", "top", "bottom"];
function makeSideTextState() {
    return {
        text: "", size: 100, height: 0, fontSize: 14,
        followColor: true, color: "#333333", bold: false,
        align: "left", valign: "center",
        padding: 8, radius: 8, gap: 14,
    };
}
const sideTexts = {
    left: makeSideTextState(), right: makeSideTextState(),
    top: makeSideTextState(), bottom: makeSideTextState(),
};
const sideTextEls = {}; // 방향별 글자 칸 DOM (한 번 만들어 두고 계속 재사용)
// 옆 사진 칸은 사진이 없을 땐 화면 구조에서 빠져 있을 수 있어서(getElementById로 못 찾음),
// 처음 로드될 때 한 번 잡아 두고 계속 이 참조를 쓴다.
const SIDE_IMAGE_BOX = document.getElementById("sideImageBox");

function getSideTextEl(dir) {
    if (!sideTextEls[dir]) {
        const el = document.createElement("div");
        el.className = "side-text-box";
        el.dataset.dir = dir;
        const inner = document.createElement("div");
        inner.className = "side-text-inner";
        el.appendChild(inner);
        sideTextEls[dir] = el;
    }
    return sideTextEls[dir];
}

function styleSideTextBox(el, dir, st) {
    const isRowDir = dir === "left" || dir === "right";
    const color = st.followColor ? (els.globalTextColor?.value || "#333333") : st.color;
    const inner = el.firstChild;
    inner.textContent = st.text;
    inner.style.textAlign = st.align;

    el.style.display = "flex";
    el.style.flexDirection = "column";
    el.style.justifyContent = st.valign;
    el.style.boxSizing = "border-box";
    el.style.padding = `${st.padding}px`;
    el.style.borderRadius = `${st.radius}px`;
    el.style.border = "none";
    el.style.background = "transparent";
    el.style.color = color;
    el.style.fontFamily = els.fontSelect?.value || "inherit";
    el.style.fontSize = `${st.fontSize}px`;
    el.style.fontWeight = st.bold ? "700" : "400";
    el.style.lineHeight = "1.5";
    el.style.letterSpacing = `${parseFloat(els.letterSpacing?.value) || 0}px`;
    el.style.flexGrow = "0";
    el.style.flexShrink = "0";
    el.style.order = "";
    if (isRowDir) {
        el.style.flexBasis = `${st.size}px`;
        el.style.width = `${st.size}px`;
        el.style.height = "";
    } else {
        el.style.flexBasis = "auto";
        el.style.width = "";
        el.style.height = st.height ? `${st.height}px` : "auto";
    }
}

// 본문(core)을 가운데 두고, 옆에 붙일 칸(items)을 바깥쪽으로 한 겹씩 감싸 나간다.
// items 순서 = 안쪽부터 바깥쪽. 겹겹이 감싸는 방식이라 어떤 방향 조합이어도 서로 안 겹친다.
// (각 겹은 평범한 flex라서, 예전 absolute 방식에서 났던 "높이 0" 문제가 없다)
function buildSideLayout(row, core, imageBox, items) {
    const sig = items.map((it) => `${it.key}:${it.dir}`).join("|");
    const same = row._sideSig === sig && row._sideWraps && row._sideWraps.length === items.length
        && row.contains(core) && (items.length === 0 || row.firstChild === row._sideWraps[row._sideWraps.length - 1]);
    if (same) {
        // 구조가 그대로면 DOM을 다시 옮기지 않고 간격만 갱신한다.
        row._sideWraps.forEach((wrap, i) => { wrap.style.gap = `${items[i].gap}px`; });
        return;
    }

    // 1) 본문을 먼저 꺼내 놓고 나머지(이전 겹/칸)는 전부 치운다.
    row.appendChild(core);
    Array.from(row.children).forEach((ch) => { if (ch !== core) row.removeChild(ch); });
    row._sideWraps = [];
    row._sideSig = sig;

    if (!items.length) {
        // 옆 칸이 하나도 없으면 원래(기본) 레이아웃으로 되돌린다.
        row.insertBefore(imageBox, core);
        row.style.display = "";
        core.style.flex = "";
        core.style.width = "";
        core.style.minWidth = "";
        core.style.order = "";
        return;
    }

    row.style.display = "";
    const fitChild = (child, parentIsRow) => {
        child.style.flex = "1 1 auto";
        child.style.minWidth = "0";
        child.style.width = parentIsRow ? "" : "100%";
        child.style.order = "";
    };
    let cur = core;
    items.forEach((it) => {
        const isRow = it.dir === "left" || it.dir === "right";
        const wrap = document.createElement("div");
        wrap.className = "side-wrap";
        wrap.style.cssText = `display:flex;flex-direction:${isRow ? "row" : "column"};gap:${it.gap}px;align-items:stretch;width:100%;box-sizing:border-box;`;
        fitChild(cur, isRow);
        if (it.dir === "left" || it.dir === "top") { wrap.appendChild(it.el); wrap.appendChild(cur); }
        else { wrap.appendChild(cur); wrap.appendChild(it.el); }
        row._sideWraps.push(wrap);
        cur = wrap;
    });
    row.appendChild(cur);
}

// 요소 안에서 글자·사진이 실제로 그려진 세로 범위 {top, bottom} (화면 좌표). 없으면 null.
// 글자는 줄마다 글자 영역(형광펜·반전 배경이 칠해지는 높이)으로 재고, 빈 줄·문단 여백은 빼고 잰다.
function getRenderedContentExtent(root) {
    let top = Infinity, bottom = -Infinity;
    const take = (r) => {
        if (!r || r.width <= 0.5 || r.height <= 0) return;
        if (r.top < top) top = r.top;
        if (r.bottom > bottom) bottom = r.bottom;
    };
    const range = document.createRange();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.nodeValue || !node.nodeValue.trim()) continue;
        const parent = node.parentElement;
        if (!parent || parent.closest(".no-export, .dlg-marker-controls")) continue;
        range.selectNodeContents(node);
        Array.from(range.getClientRects()).forEach(take);
    }
    root.querySelectorAll("img, svg, canvas, .editor-image-block, .hr-divider, hr, .html-embed-block").forEach((el) => {
        if (el.closest(".no-export")) return;
        take(el.getBoundingClientRect());
    });
    return top < bottom ? { top, bottom } : null;
}

function applySideImage() {
    const row = document.getElementById("sideImageRow");
    const box = SIDE_IMAGE_BOX;
    const textContainer = document.getElementById("canvasTextContainer");
    const wrapper = document.getElementById("canvasTextWrapper");
    if (!row || !box || !textContainer || !wrapper) return;
    const controls = document.getElementById("sideImageControls");
    if (controls) controls.style.display = sideImg.src ? "" : "none";

    // 혹시 예전 방식(여백 트릭)이 남아있으면 초기화
    wrapper.style.paddingLeft = wrapper.style.paddingRight = wrapper.style.paddingTop = wrapper.style.paddingBottom = "";

    const items = []; // 안쪽 → 바깥쪽 순서

    // ---- 옆 사진 ----
    const v = (id, d) => { const n = parseFloat(document.getElementById(id)?.value); return isNaN(n) ? d : n; };
    if (sideImg.src) {
        const dir = document.getElementById("sideImageDir")?.value || "right";
        const size = v("sideImageSize", 120);
        const radius = v("sideImageRadius", 8), gap = v("sideImageGap", 14), border = v("sideImageBorder", 0);
        const isRowDir = dir === "left" || dir === "right";
        box.style.display = "block";
        box.style.position = "static";
        box.style.overflow = "hidden";
        box.style.boxSizing = "border-box";
        box.style.borderRadius = `${radius}px`;
        box.style.border = border ? `${border}px solid rgba(0,0,0,0.25)` : "none";
        box.style.touchAction = "none";
        box.style.cursor = "grab";
        box.style.flexShrink = "0";
        box.style.flexGrow = "0";
        box.style.flexBasis = `${size}px`;
        box.style.width = isRowDir ? `${size}px` : "";
        box.style.height = isRowDir ? "" : `${size}px`;
        box.style.order = "";
        items.push({ key: "img", el: box, dir, gap });
    } else {
        box.style.display = "none";
        box.style.backgroundImage = "";
    }

    // ---- 옆 글자 (왼/오 → 위/아래 순으로 바깥에 감싼다: 위·아래 글자가 폭 전체를 쓰게) ----
    ["left", "right", "top", "bottom"].forEach((dir) => {
        const st = sideTexts[dir];
        if (!st || !st.text.trim()) return;
        const el = getSideTextEl(dir);
        styleSideTextBox(el, dir, st);
        items.push({ key: `txt-${dir}`, el, dir, gap: st.gap });
    });

    buildSideLayout(row, textContainer, box, items);

    // 왼쪽/오른쪽 옆 사진: 높이를 "본문 글자가 실제로 차지하는 맨 위 ~ 맨 아래"에 딱 맞춘다.
    // (글자 칸이 캔버스 높이만큼 늘어나 있어도 사진이 따라 늘어나지 않게 — 아래 제작자·제목과는 별개)
    if (sideImg.src) {
        const sideDir = document.getElementById("sideImageDir")?.value || "right";
        if (sideDir === "left" || sideDir === "right") {
            box.style.alignSelf = "flex-start";
            box.style.height = "";
            box.style.marginTop = "";
            const scale = (textContainer.offsetHeight ? textContainer.getBoundingClientRect().height / textContainer.offsetHeight : 1) || 1;
            const boxTop = box.getBoundingClientRect().top;
            // 본문 "상자"가 아니라 실제로 글자가 그려진 범위(맨 윗줄 글자 윗단 ~ 맨 아랫줄 글자 아랫단)에 맞춘다.
            // (상자 높이에는 첫 줄 위 줄간격 여백과 마지막 문단 아래 여백까지 들어가서 사진이 위아래로 삐져나왔다)
            const extent = getRenderedContentExtent(wrapper);
            const wrapRect = wrapper.getBoundingClientRect();
            const top = extent ? extent.top : wrapRect.top;
            const bottom = extent ? extent.bottom : wrapRect.top + wrapper.offsetHeight * scale;
            box.style.marginTop = `${Math.max(0, (top - boxTop) / scale)}px`;
            box.style.height = `${Math.max(1, (bottom - top) / scale)}px`;
        } else {
            box.style.alignSelf = "";
            box.style.marginTop = "";
        }
    }

    // 사진을 칸에 꽉 채우고(cover) 확대/위치 적용 — flex가 이미 레이아웃을 확정했으니
    // clientWidth/Height로 실제 박스 크기를 바로 읽을 수 있다.
    if (sideImg.src) {
        const zoom = v("sideImageZoom", 100) / 100;
        const bw = box.clientWidth, bh = box.clientHeight;
        if (bw && bh && sideImg.nw && sideImg.nh) {
            const scale = Math.max(bw / sideImg.nw, bh / sideImg.nh) * zoom;
            box.style.backgroundImage = `url("${sideImg.src}")`;
            box.style.backgroundRepeat = "no-repeat";
            box.style.backgroundSize = `${sideImg.nw * scale}px ${sideImg.nh * scale}px`;
            box.style.backgroundPosition = `${sideImg.posX}% ${sideImg.posY}%`;
            box._scaled = { w: sideImg.nw * scale, h: sideImg.nh * scale, bw, bh };
        }
    }
}

(function setupSideText() {
    const $ = (id) => document.getElementById(id);
    const dirInput = $("sideTextDir");
    if (!dirInput) return;

    const curState = () => sideTexts[dirInput.value] || sideTexts.right;
    const num = (id, d) => { const n = parseFloat($(id)?.value); return isNaN(n) ? d : n; };
    const setSeg = (targetId, value) => {
        document.querySelectorAll(`.segmented-control[data-target="${targetId}"] button`).forEach((b) => {
            b.classList.toggle("active", b.dataset.value === value);
        });
        const hidden = $(targetId);
        if (hidden) hidden.value = value;
    };
    const syncColorRows = () => {
        const colorRow = $("sideTextColorRow");
        if (colorRow) colorRow.style.display = $("sideTextFollowColor").checked ? "none" : "";
    };

    // 화면의 설정칸 → 지금 고른 방향의 저장값
    function readControls() {
        const st = curState();
        st.text = $("sideTextContent").value;
        st.size = num("sideTextSize", 100);
        st.height = num("sideTextHeight", 0);
        st.fontSize = num("sideTextFontSize", 14);
        st.followColor = $("sideTextFollowColor").checked;
        st.color = $("sideTextColor").value;
        st.bold = $("sideTextBold").checked;
        st.align = $("sideTextAlign").value || "left";
        st.valign = $("sideTextVAlign").value || "center";
        st.padding = num("sideTextPadding", 8);
        st.radius = num("sideTextRadius", 8);
        st.gap = num("sideTextGap", 14);
    }

    // 지금 고른 방향의 저장값 → 화면의 설정칸
    function loadControls() {
        const st = curState();
        $("sideTextContent").value = st.text;
        $("sideTextSize").value = st.size;
        $("sideTextHeight").value = st.height;
        $("sideTextFontSize").value = st.fontSize;
        $("sideTextFollowColor").checked = st.followColor;
        $("sideTextColor").value = st.color;
        $("sideTextBold").checked = st.bold;
        setSeg("sideTextAlign", st.align);
        setSeg("sideTextVAlign", st.valign);
        $("sideTextPadding").value = st.padding;
        $("sideTextRadius").value = st.radius;
        $("sideTextGap").value = st.gap;
        syncColorRows();
        if (typeof syncColorSwatches === "function") syncColorSwatches();
    }
    window.__reloadSideTextControls = loadControls; // 작업 복원 후 설정칸을 다시 채울 때 사용

    const onChange = () => { readControls(); syncColorRows(); updateCanvas(); };
    ["sideTextContent", "sideTextSize", "sideTextHeight", "sideTextFontSize", "sideTextColor",
     "sideTextPadding", "sideTextRadius", "sideTextGap"].forEach((id) => {
        $(id)?.addEventListener("input", onChange);
    });
    ["sideTextFollowColor", "sideTextBold"].forEach((id) => {
        $(id)?.addEventListener("change", onChange);
    });

    // 정렬(가로/세로)은 눌린 버튼의 값을 직접 읽어서 반영 (공통 처리와 순서가 달라도 안전)
    ["sideTextAlign", "sideTextVAlign"].forEach((target) => {
        document.querySelectorAll(`.segmented-control[data-target="${target}"] button`).forEach((b) => {
            b.addEventListener("click", () => { setSeg(target, b.dataset.value); onChange(); });
        });
    });

    // 방향을 바꾸면 그 방향에 저장된 글자·설정을 다시 보여준다.
    document.querySelectorAll('.segmented-control[data-target="sideTextDir"] button').forEach((b) => {
        b.addEventListener("click", () => {
            setSeg("sideTextDir", b.dataset.value);
            loadControls();
            updateCanvas();
        });
    });

    $("btnClearSideText")?.addEventListener("click", () => {
        Object.assign(curState(), makeSideTextState());
        loadControls();
        updateCanvas();
    });

    loadControls();
})();

(function setupSideImage() {
    const input = document.getElementById("sideImageInput");
    const box = SIDE_IMAGE_BOX;
    if (!input || !box) return;
    input.addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = async (ev) => {
            let srcData = ev.target.result;
            const conv = await maybeAsciiConvert(srcData);
            if (conv) srcData = conv.dataUrl;
            const im = new Image();
            im.onload = () => {
                Object.assign(sideImg, { src: srcData, nw: im.naturalWidth, nh: im.naturalHeight, posX: 50, posY: 50 });
                updateCanvas();
            };
            im.src = srcData;
        };
        r.readAsDataURL(f);
    });
    ["sideImageSize", "sideImageZoom", "sideImageRadius", "sideImageGap", "sideImageBorder"].forEach((id) => {
        document.getElementById(id)?.addEventListener("input", updateCanvas);
    });
    document.querySelectorAll('.segmented-control[data-target="sideImageDir"] button').forEach((b) => {
        b.addEventListener("click", () => {
            const prevDir = document.getElementById("sideImageDir").value;
            const newDir = b.dataset.value;
            document.getElementById("sideImageDir").value = newDir;
            document.querySelectorAll('.segmented-control[data-target="sideImageDir"] button').forEach((x) => x.classList.toggle("active", x === b));
            // 세로(위/아래) ↔ 가로(좌/우)처럼 박스 모양 자체가 완전히 바뀌는 방향 전환이면,
            // 이전 방향에서 드래그해 둔 위치가 새 모양에서는 엉뚱한 곳을 잘라내 보여줄 수 있다.
            // (세로 박스에서 맞춰둔 위치를 가로 박스에 그대로 쓰면 축이 안 맞아 이상하게 잘림)
            // 그래서 가로축↔세로축이 바뀌는 전환에서는 가운데(50/50)로 되돌린다.
            const prevIsRow = prevDir === "left" || prevDir === "right";
            const newIsRow = newDir === "left" || newDir === "right";
            if (prevIsRow !== newIsRow) {
                sideImg.posX = 50;
                sideImg.posY = 50;
            }
            updateCanvas();
        });
    });
    document.getElementById("btnRemoveSideImage")?.addEventListener("click", () => {
        sideImg.src = ""; input.value = ""; box.style.backgroundImage = "";
        updateCanvas();
    });

    // 미리보기에서 드래그로 사진 위치 이동
    let drag = null;
    box.addEventListener("pointerdown", (e) => {
        if (!sideImg.src) return;
        e.preventDefault();
        window.__infoBadgeInteracting = true; // 확대창이 같이 열리지 않게
        drag = { x: e.clientX, y: e.clientY, px: sideImg.posX, py: sideImg.posY };
        try { box.setPointerCapture(e.pointerId); } catch (err) {}
        box.style.cursor = "grabbing";
    });
    box.addEventListener("pointermove", (e) => {
        if (!drag || !box._scaled) return;
        const s = box._scaled;
        const rect = box.getBoundingClientRect();
        const k = rect.width ? s.bw / rect.width : 1; // 화면 배율 보정
        const rx = s.w - s.bw, ry = s.h - s.bh;
        if (rx > 0) sideImg.posX = Math.min(100, Math.max(0, drag.px - ((e.clientX - drag.x) * k / rx) * 100));
        if (ry > 0) sideImg.posY = Math.min(100, Math.max(0, drag.py - ((e.clientY - drag.y) * k / ry) * 100));
        box.style.backgroundPosition = `${sideImg.posX}% ${sideImg.posY}%`;
    });
    const end = () => { if (!drag) return; drag = null; box.style.cursor = "grab"; setTimeout(() => { window.__infoBadgeInteracting = false; }, 0); };
    box.addEventListener("pointerup", end);
    box.addEventListener("pointercancel", end);
})();

// ==========================================================================
// 색상 설정 기억하기: 마지막에 골랐던 색을 새로고침해도 유지
// (글자색/보조색/형광펜/강조선/박스인용/가로선/배경색 등 color input 전부 대상,
//  캐릭터 카드처럼 "이 데이터 하나"에 귀속된 색은 제외)
// ==========================================================================
(function setupColorMemory() {
    const STORAGE_KEY = "quoteStudioColorPrefs";
    // 특정 캐릭터/항목 하나에 속한 색은 "마지막으로 쓴 공통 색"으로 취급하면 안 되므로 제외
    const EXCLUDE_IDS = new Set(["charEditorColor", "sideTextColor"]);

    function loadPrefs() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch (e) {
            return {};
        }
    }

    function savePrefs(prefs) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
        } catch (e) {}
    }

    function init() {
        const prefs = loadPrefs();
        const inputs = Array.from(document.querySelectorAll('input[type="color"]')).filter(
            (el) => el.id && !EXCLUDE_IDS.has(el.id)
        );

        // 저장된 값이 있으면 페이지에 적용 (HTML의 기본값 대신)
        let changed = false;
        inputs.forEach((el) => {
            if (prefs[el.id] && prefs[el.id] !== el.value) {
                el.value = prefs[el.id];
                changed = true;
            }
        });
        // 캔버스가 저장된 색을 반영해서 다시 그리도록 한 번만 갱신
        if (changed && typeof updateCanvas === "function") updateCanvas();

        // 이후 색을 바꿀 때마다 저장
        inputs.forEach((el) => {
            el.addEventListener("input", () => {
                const p = loadPrefs();
                p[el.id] = el.value;
                savePrefs(p);
            });
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();

// ==========================================================================
// ==========================================================================
// 색 선택칸 꾸미기: 아이폰 사파리는 <input type="color">에 무지개 링을 억지로 그려서
// CSS로는 지울 수 없다. 그래서 진짜 입력칸은 투명하게 위에 겹쳐 두고(터치/선택은 그대로 동작),
// 눈에 보이는 건 직접 그린 동그란 색 견본으로 바꾼다.
// ==========================================================================
function wrapColorInputs() {
    document.querySelectorAll('input[type="color"]').forEach((input) => {
        if (input.__swatchDot) return;
        const wrap = document.createElement("span");
        wrap.className = "color-swatch-wrap";
        const dot = document.createElement("span");
        dot.className = "color-swatch-dot";
        dot.style.background = input.value;
        input.parentNode.insertBefore(wrap, input);
        wrap.appendChild(dot);
        wrap.appendChild(input);
        input.__swatchDot = dot;
    });
}
function syncColorSwatches() {
    wrapColorInputs();
    document.querySelectorAll('input[type="color"]').forEach((input) => {
        if (input.__swatchDot) input.__swatchDot.style.background = input.value;
    });
}
["input", "change"].forEach((evt) => {
    document.addEventListener(evt, (e) => {
        const t = e.target;
        if (t && t.type === "color" && t.__swatchDot) t.__swatchDot.style.background = t.value;
    }, true);
});
wrapColorInputs();

// ==========================================================================
// 색 팔레트: 누르면 배경/글자/보조색/강조선/구분선/하프톤 색이 한 번에 바뀐다 (글 내용은 그대로)
// ==========================================================================
(function setupColorPalettes() {
    const grid = document.getElementById("paletteGrid");
    if (!grid) return;

    // bg 배경, text 글자, sub 보조색, accent 강조선+하프톤, divider 구분선
    const PALETTES = [
        { name: "로즈 핑크", bg: "#fff5f8", text: "#3a2a31", sub: "#b83b73", accent: "#e62c7a", divider: "#e8b4c8" },
        { name: "크림 모노", bg: "#faf7f2", text: "#222222", sub: "#8a8279", accent: "#222222", divider: "#cfc8bd" },
        { name: "블랙 로즈", bg: "#151215", text: "#f5eef1", sub: "#e8719f", accent: "#e62c7a", divider: "#4a3a42" },
        { name: "민트 소다", bg: "#f1fbf7", text: "#1f3a33", sub: "#3f9b86", accent: "#6fcfb4", divider: "#bfe3d8" },
        { name: "라벤더 밀크", bg: "#f6f3ff", text: "#2d2840", sub: "#7a62c9", accent: "#b9a6f2", divider: "#d6cdf5" },
        { name: "레몬 버터", bg: "#fffbe8", text: "#3a3320", sub: "#b58a12", accent: "#f2c94c", divider: "#efe2a8" },
        { name: "스카이 블루", bg: "#eff7ff", text: "#1d2f45", sub: "#3a7bd5", accent: "#7fb5ee", divider: "#c5dcf4" },
        { name: "버건디", bg: "#f7ece9", text: "#3b1f24", sub: "#9c2f45", accent: "#9c2f45", divider: "#e2c4c0" },
        { name: "미드나잇", bg: "#14192b", text: "#eef0fa", sub: "#8fa2ff", accent: "#5b6bff", divider: "#39415f" },
    ];

    const PALETTE_KEYS = ["bgType", "bgColor1", "globalTextColor", "subTextColor", "quoteLineColor", "dividerColor", "halftoneColor"];
    let appliedIdx = -1;
    let beforeSnap = null;
    const markApplied = () => {
        grid.querySelectorAll(".palette-chip").forEach((c, i) => c.classList.toggle("applied", i === appliedIdx));
    };

    PALETTES.forEach((p, idx) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "palette-chip";

        const preview = document.createElement("span");
        preview.className = "palette-chip-preview";
        preview.style.background = p.bg;
        preview.innerHTML = '<span class="pc-cg"></span><span class="pc-main">Aa</span><span class="pc-sub">가나</span><span class="pc-dot"></span>';
        const cg = preview.querySelector(".pc-cg");
        cg.textContent = `CG ${String(idx + 1).padStart(2, "0")}`;
        cg.style.color = p.sub;
        preview.querySelector(".pc-main").style.color = p.text;
        preview.querySelector(".pc-sub").style.color = p.sub;
        preview.querySelector(".pc-dot").style.background = p.accent;

        const name = document.createElement("span");
        name.className = "palette-chip-name";
        name.textContent = p.name;

        chip.appendChild(preview);
        chip.appendChild(name);
        chip.addEventListener("click", () => {
            if (typeof applyPresetSnapshot !== "function") return;

            // 이미 적용 중인 팔레트를 다시 누르면 → 팔레트를 누르기 전 색으로 되돌린다
            if (appliedIdx === idx && beforeSnap) {
                applyPresetSnapshot(beforeSnap);
                appliedIdx = -1;
                beforeSnap = null;
                markApplied();
                if (typeof showToast === "function") showToast(`${p.name} 팔레트 적용을 취소했어요`);
                return;
            }
            // 처음 누를 때만 "누르기 전 색"을 기억 (팔레트끼리 갈아타도 맨 처음 색으로 돌아갈 수 있게)
            if (appliedIdx === -1 && typeof getPresetSnapshot === "function") {
                const full = getPresetSnapshot();
                beforeSnap = {};
                PALETTE_KEYS.forEach((k) => { beforeSnap[k] = full[k]; });
            }
            appliedIdx = idx;
            markApplied();
            applyPresetSnapshot({
                bgType: "solid",
                bgColor1: p.bg,
                globalTextColor: p.text,
                subTextColor: p.sub,
                quoteLineColor: p.accent,
                dividerColor: p.divider,
                halftoneColor: p.accent,
            });
            if (typeof showToast === "function") showToast(`${p.name} 팔레트를 적용했어요`);
        });
        grid.appendChild(chip);
    });
})();

// ==========================================================================
// 설정 패널 꾸밈: 섹션 제목(.panel-section-title) 하나가 한 묶음.
// 묶음의 "첫 번째 칸"에는 왼쪽 위, "마지막 칸"에는 오른쪽 아래 모서리에 하트를 붙인다.
// 숨겨진 칸(display:none)은 건너뛰고 "보이는 칸" 기준으로 계산한다.
// (옵션에 따라 칸이 나타나고 사라지기 때문에 CSS만으로는 첫/마지막을 정확히 못 잡음)
// ==========================================================================
(function setupSectionCornerHearts() {
    const panels = document.querySelectorAll(".tab-panel");
    if (!panels.length) return;

    const isVisible = (el) => el.getClientRects().length > 0;
    const setClass = (el, name, on) => {
        if (el.classList.contains(name) !== on) el.classList.toggle(name, on);
    };

    let raf = 0;
    const run = () => {
        raf = 0;
        panels.forEach((panel) => {
            if (!isVisible(panel)) return; // 안 보이는 탭은 열릴 때 다시 계산됨

            const groups = [[]];
            panel.querySelectorAll(".panel-section-title, .control-minimal-row").forEach((el) => {
                if (el.classList.contains("panel-section-title")) {
                    groups.push([]);
                } else if (isVisible(el)) {
                    groups[groups.length - 1].push(el);
                }
            });

            const firsts = new Set();
            const lasts = new Set();
            groups.forEach((rows) => {
                if (!rows.length) return;
                firsts.add(rows[0]);
                lasts.add(rows[rows.length - 1]);
            });

            panel.querySelectorAll(".control-minimal-row").forEach((row) => {
                setClass(row, "corner-heart-tl", firsts.has(row));
                setClass(row, "corner-heart-br", lasts.has(row));
            });

            // 섹션 제목 오른쪽의 하트 게이지: 보이는 섹션 중 몇 번째인지만큼 채운다 (5칸)
            const heads = Array.from(panel.querySelectorAll(".panel-card-head")).filter(isVisible);
            heads.forEach((head, i) => {
                const filled = Math.max(1, Math.min(5, Math.ceil(((i + 1) / heads.length) * 5)));
                const on = "♥".repeat(filled);
                const off = "♥".repeat(5 - filled);
                if (head.getAttribute("data-gauge-on") !== on) head.setAttribute("data-gauge-on", on);
                if (head.getAttribute("data-gauge-off") !== off) head.setAttribute("data-gauge-off", off);
            });
        });
    };
    const schedule = () => {
        if (!raf) raf = requestAnimationFrame(run);
    };

    // 탭 전환 / 옵션에 따라 칸이 보이고 숨겨질 때 다시 계산 (캔버스는 감시 대상이 아니라서 가볍다)
    const host = panels[0].parentElement;
    if (host && typeof MutationObserver === "function") {
        new MutationObserver(schedule).observe(host, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ["style", "class", "hidden"],
        });
    }
    window.addEventListener("resize", schedule);
    schedule();
})();

// ==========================================================================
// 하프톤 장식: 점(도트)이 한쪽에서 점점 작아지며 사라지는 그라데이션 무늬
// 글자 뒤(배경 위)에 깔리고, 색/크기/범위/투명도를 고를 수 있다.
// ==========================================================================
function renderHalftoneLayer() {
    const layer = document.getElementById("halftoneLayer");
    const capture = document.getElementById("captureArea");
    if (!layer || !capture) return;
    layer.innerHTML = "";

    const dir = document.getElementById("halftoneDir")?.value || "none";
    if (dir === "none") return;

    const w = capture.clientWidth, h = capture.clientHeight;
    if (!w || !h) return;

    const color = document.getElementById("halftoneColor")?.value || "#e62c7a";
    const sizeVal = parseFloat(document.getElementById("halftoneSize")?.value) || 12;
    const rangePct = (parseFloat(document.getElementById("halftoneRange")?.value) || 60) / 100;
    const opacity = parseFloat(document.getElementById("halftoneOpacity")?.value) || 0.9;

    // 캔버스 폭에 비례해서 점 간격을 잡아야 미리보기/저장 어디서든 모양이 같다.
    const spacing = Math.max(4, sizeVal * (w / 420));
    const maxR = spacing * 0.55; // 0.5를 넘기면 가장 진한 곳에서 점들이 서로 붙어 꽉 찬 색이 된다
    const rowH = spacing * 0.866;
    const diag = Math.hypot(w, h);

    // (x,y)가 "시작 지점"에서 얼마나 떨어졌는지 0(시작)~1(끝)로 환산
    const distance = (x, y) => {
        switch (dir) {
            case "top": return y / (h * rangePct);
            case "bottom": return (h - y) / (h * rangePct);
            case "left": return x / (w * rangePct);
            case "right": return (w - x) / (w * rangePct);
            case "tl": return Math.hypot(x, y) / (diag * rangePct * 0.75);
            case "tr": return Math.hypot(w - x, y) / (diag * rangePct * 0.75);
            case "bl": return Math.hypot(x, h - y) / (diag * rangePct * 0.75);
            case "br": return Math.hypot(w - x, h - y) / (diag * rangePct * 0.75);
            case "edge": return Math.min(x, w - x, y, h - y) / (Math.min(w, h) * rangePct * 0.5);
            default: return 1;
        }
    };

    const f2 = (n) => Math.round(n * 100) / 100;
    let d = "";
    for (let row = 0, y = 0; y <= h + rowH; row++, y = row * rowH) {
        const xOff = (row % 2) * (spacing / 2); // 한 줄씩 엇갈리게 (인쇄 하프톤 느낌)
        for (let x = xOff; x <= w + spacing; x += spacing) {
            const v = 1 - distance(x, y);
            if (v <= 0) continue;
            const r = maxR * Math.pow(v, 0.85);
            if (r < 0.45) continue;
            d += `M${f2(x - r)},${f2(y)}a${f2(r)},${f2(r)} 0 1,0 ${f2(r * 2)},0a${f2(r)},${f2(r)} 0 1,0 ${f2(-r * 2)},0`;
        }
    }
    if (!d) return;

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.style.position = "absolute";
    svg.style.inset = "0";
    svg.style.display = "block";
    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", color);
    path.setAttribute("opacity", opacity);
    svg.appendChild(path);
    layer.appendChild(svg);
}

(function setupHalftone() {
    const ids = ["halftoneColor", "halftoneSize", "halftoneRange", "halftoneOpacity"];
    const areas = ["halftoneColorArea", "halftoneSizeArea", "halftoneRangeArea", "halftoneOpacityArea"];
    const dirEl = document.getElementById("halftoneDir");
    if (!dirEl) return;
    const sync = () => {
        const on = dirEl.value !== "none";
        areas.forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.style.display = on ? "" : "none";
        });
    };
    dirEl.addEventListener("change", () => { sync(); updateCanvas(); });
    ids.forEach((id) => document.getElementById(id)?.addEventListener("input", () => updateCanvas()));
    sync();
})();

// ==========================================================================
// 캔버스 스티커: 갖고 있는 사진(투명 PNG 포함)을 캔버스 위에 자유롭게 붙이기
// <img> 태그를 그대로 쓰기 때문에 PNG의 투명 배경은 브라우저가 알아서 그대로 살려준다
// (따로 처리할 필요 없음 — background-color를 깔지만 않으면 됨).
// ==========================================================================
(function setupStickers() {
    const input = document.getElementById("stickerInput");
    const layer = document.getElementById("stickerLayer");
    const capture = document.getElementById("captureArea");
    if (!input || !layer || !capture) return;

    let currentSticker = null;
    let stickerSeq = 0;

    // ---- 스티커 보관함: 한 번 등록한 사진은 브라우저(IndexedDB)에 저장해 두고 다음에도 꺼내 쓴다 ----
    const STICKER_DB = "camelia-stickers";
    const STICKER_STORE = "stickers";
    const STICKER_MAX_SIDE = 1024; // 너무 큰 사진은 줄여서 저장 (용량 절약)
    const libraryEl = document.getElementById("stickerLibrary");
    let dbPromise = null;

    function openStickerDB() {
        if (dbPromise) return dbPromise;
        dbPromise = new Promise((resolve, reject) => {
            if (!window.indexedDB) return reject(new Error("IndexedDB 미지원"));
            const req = indexedDB.open(STICKER_DB, 1);
            req.onupgradeneeded = () => req.result.createObjectStore(STICKER_STORE, { keyPath: "id" });
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
        return dbPromise;
    }
    async function dbRun(mode, fn) {
        const db = await openStickerDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(STICKER_STORE, mode);
            const req = fn(tx.objectStore(STICKER_STORE));
            tx.oncomplete = () => resolve(req && req.result);
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
        });
    }
    const dbAllStickers = () => dbRun("readonly", (s) => s.getAll()).then((list) => (list || []).sort((a, b) => a.created - b.created));
    const dbPutSticker = (rec) => dbRun("readwrite", (s) => s.put(rec));
    const dbDeleteSticker = (id) => dbRun("readwrite", (s) => s.delete(id));

    function quickHash(str) {
        let h = 5381;
        for (let i = 0; i < str.length; i += 7) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
        return `s${(h >>> 0).toString(36)}_${str.length.toString(36)}`;
    }

    // 큰 사진만 줄이고(투명 PNG는 PNG 그대로), 작은 사진은 원본 그대로 보관
    function prepareStickerImage(dataUrl, mime) {
        return new Promise((resolve) => {
            const probe = new Image();
            probe.onload = () => {
                const w = probe.naturalWidth, h = probe.naturalHeight;
                const longest = Math.max(w, h);
                if (longest <= STICKER_MAX_SIDE) return resolve({ dataUrl, w, h });
                const k = STICKER_MAX_SIDE / longest;
                const cw = Math.round(w * k), ch = Math.round(h * k);
                const cv = document.createElement("canvas");
                cv.width = cw; cv.height = ch;
                cv.getContext("2d").drawImage(probe, 0, 0, cw, ch);
                const keepAlpha = /png|webp|gif/.test(mime || "");
                resolve({ dataUrl: keepAlpha ? cv.toDataURL("image/png") : cv.toDataURL("image/jpeg", 0.9), w: cw, h: ch });
            };
            probe.onerror = () => resolve(null);
            probe.src = dataUrl;
        });
    }

    async function renderStickerLibrary() {
        if (!libraryEl) return;
        let items = [];
        try { items = await dbAllStickers(); } catch (err) { items = []; }
        libraryEl.innerHTML = "";
        if (!items.length) {
            const empty = document.createElement("div");
            empty.className = "sticker-library-empty";
            empty.textContent = "아직 보관한 스티커가 없어요. 위에서 사진을 추가해 보세요!";
            libraryEl.appendChild(empty);
            return;
        }
        items.forEach((rec) => {
            const cell = document.createElement("div");
            cell.className = "sticker-lib-item";

            const useBtn = document.createElement("button");
            useBtn.type = "button";
            useBtn.className = "sticker-lib-use";
            useBtn.title = "캔버스에 붙이기";
            const thumb = document.createElement("img");
            thumb.src = rec.dataUrl;
            thumb.alt = "";
            thumb.draggable = false;
            useBtn.appendChild(thumb);
            useBtn.addEventListener("click", () => createSticker(rec.dataUrl, rec.w, rec.h));

            const del = document.createElement("button");
            del.type = "button";
            del.className = "sticker-lib-del";
            del.title = "보관함에서 지우기";
            del.textContent = "✕";
            del.addEventListener("click", async () => {
                if (!window.confirm("이 스티커를 보관함에서 지울까요? 이미 캔버스에 붙인 건 그대로 남아요.")) return;
                try { await dbDeleteSticker(rec.id); } catch (err) {}
                renderStickerLibrary();
            });

            cell.appendChild(useBtn);
            cell.appendChild(del);
            libraryEl.appendChild(cell);
        });
    }

    // 브라우저가 저장 공간을 마음대로 비우지 않도록 요청 (지원하는 브라우저에서만 동작)
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (err) {}
    renderStickerLibrary();
    window.__renderStickerLibrary = renderStickerLibrary; // 전체 불러오기 후 보관함 새로고침용

    function selectSticker(item) {
        if (currentSticker && currentSticker !== item) currentSticker.classList.remove("selected");
        currentSticker = item;
        if (item) item.classList.add("selected");
        const area = document.getElementById("stickerLayerArea");
        if (area) area.style.display = item ? "" : "none";
    }

    // 캔버스 빈 곳을 누르면 선택 해제
    capture.addEventListener("pointerdown", (e) => {
        if (!e.target.closest(".sticker-item")) selectSticker(null);
    });

    function createSticker(dataUrl, naturalW, naturalH) {
        stickerSeq += 1;
        const item = document.createElement("div");
        item.className = "sticker-item no-export-outline";
        item.dataset.stickerId = String(stickerSeq);

        // 처음 올릴 때 캔버스 폭의 30% 정도 크기로, 비율은 사진 그대로 유지
        const capW = capture.clientWidth || 360;
        const startW = Math.max(40, Math.round(capW * 0.3));
        const ratio = naturalW && naturalH ? naturalW / naturalH : 1;
        const startH = Math.max(40, Math.round(startW / ratio));

        item.style.width = `${startW}px`;
        item.style.height = `${startH}px`;
        item.style.left = `${Math.round((capture.clientWidth - startW) / 2)}px`;
        item.style.top = `${Math.round((capture.clientHeight - startH) / 2)}px`;

        const img = document.createElement("img");
        img.src = dataUrl;
        img.draggable = false;
        item.appendChild(img);

        const delHandle = document.createElement("div");
        delHandle.className = "sticker-delete-handle no-export";
        delHandle.textContent = "✕";
        item.appendChild(delHandle);

        const resizeHandle = document.createElement("div");
        resizeHandle.className = "sticker-resize-handle no-export";
        item.appendChild(resizeHandle);

        layer.appendChild(item);
        attachStickerInteractions(item, resizeHandle, delHandle, ratio);
        selectSticker(item);
        return item;
    }
    // 작업 복원(자동 저장)에서 스티커를 다시 만들 때 쓴다
    window.__createSticker = createSticker;
    window.__selectSticker = selectSticker;

    function attachStickerInteractions(item, resizeHandle, delHandle, ratio) {
        // ---- 본체를 누르면 선택 + 드래그로 이동 ----
        let dragging = false;
        let startX, startY, startLeft, startTop;

        item.addEventListener("pointerdown", (e) => {
            if (e.target === resizeHandle || e.target === delHandle) return;
            e.preventDefault();
            e.stopPropagation();
            selectSticker(item);
            setPhotoView("sticker"); // 순서 바꾸기 칸이 바로 보이게
            dragging = true;
            startX = e.clientX;
            startY = e.clientY;
            startLeft = parseFloat(item.style.left) || 0;
            startTop = parseFloat(item.style.top) || 0;
            try { item.setPointerCapture(e.pointerId); } catch (err) {}
        });
        item.addEventListener("pointermove", (e) => {
            if (!dragging) return;
            e.preventDefault();
            item.style.left = `${startLeft + (e.clientX - startX)}px`;
            item.style.top = `${startTop + (e.clientY - startY)}px`;
        });
        const stopDrag = () => { dragging = false; };
        item.addEventListener("pointerup", stopDrag);
        item.addEventListener("pointercancel", stopDrag);

        // ---- 모서리 핸들 = 크기 조절 (비율 고정) ----
        let resizing = false;
        let rStartX, rStartW;
        resizeHandle.addEventListener("pointerdown", (e) => {
            e.preventDefault();
            e.stopPropagation();
            selectSticker(item);
            setPhotoView("sticker"); // 순서 바꾸기 칸이 바로 보이게
            resizing = true;
            rStartX = e.clientX;
            rStartW = parseFloat(item.style.width) || item.offsetWidth;
            try { resizeHandle.setPointerCapture(e.pointerId); } catch (err) {}
        });
        resizeHandle.addEventListener("pointermove", (e) => {
            if (!resizing) return;
            e.preventDefault();
            const newW = Math.max(24, Math.round(rStartW + (e.clientX - rStartX)));
            item.style.width = `${newW}px`;
            item.style.height = `${Math.max(24, Math.round(newW / ratio))}px`;
        });
        const stopResize = () => { resizing = false; };
        resizeHandle.addEventListener("pointerup", stopResize);
        resizeHandle.addEventListener("pointercancel", stopResize);

        // ---- 삭제 ----
        const removeThisSticker = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!item.isConnected) return;
            item.remove();
            if (currentSticker === item) selectSticker(null);
        };
        delHandle.addEventListener("pointerdown", removeThisSticker);
        // 일부 기기에서 pointerdown이 먹히지 않는 경우를 대비해 click/touchend도 같이 처리
        delHandle.addEventListener("click", removeThisSticker);
        delHandle.addEventListener("touchend", removeThisSticker, { passive: false });
    }

    input.addEventListener("change", (e) => {
        const files = Array.from(e.target.files || []);
        files.forEach((file) => {
            if (!file.type.startsWith("image/")) return;
            const reader = new FileReader();
            reader.onload = async (ev) => {
                let prepared = await prepareStickerImage(ev.target.result, file.type);
                if (!prepared) return;
                prepared = (await maybeAsciiConvert(prepared.dataUrl, prepared)) || prepared;
                createSticker(prepared.dataUrl, prepared.w, prepared.h);
                // 보관함에 저장 (같은 사진이면 중복 저장하지 않음)
                try {
                    await dbPutSticker({ id: quickHash(prepared.dataUrl), dataUrl: prepared.dataUrl, w: prepared.w, h: prepared.h, created: Date.now() });
                    renderStickerLibrary();
                } catch (err) {
                    if (typeof showToast === "function") showToast("보관함에 저장하지 못했어요. 이번엔 캔버스에만 붙었어요.");
                }
            };
            reader.readAsDataURL(file);
        });
        input.value = ""; // 같은 파일을 다시 선택해도 change가 또 뜨도록
    });

    document.getElementById("btnStickerFront")?.addEventListener("click", () => {
        if (currentSticker) layer.appendChild(currentSticker); // 마지막 자식 = 맨 앞
    });
    document.getElementById("btnStickerBack")?.addEventListener("click", () => {
        if (currentSticker) layer.insertBefore(currentSticker, layer.firstChild); // 첫 자식 = 맨 뒤
    });
})();

// ==========================================================================
// 값 변경 감시 도우미: 코드에서 input.value = ... 로 값을 바꿀 때도(프리셋 불러오기 등) 알림을 받는다
// ==========================================================================
function watchInputValue(el, fn) {
    const proto = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    const own = Object.getOwnPropertyDescriptor(el, "value");
    const get = own ? own.get : proto.get;
    const set = own ? own.set : proto.set;
    Object.defineProperty(el, "value", {
        configurable: true,
        get() { return get.call(this); },
        set(v) {
            set.call(this, v);
            try { fn(this); } catch (e) {}
        }
    });
}

// ==========================================================================
// ♥ 숫자(눌러서 입력) % 숫자칸
// 기존 [-] 숫자 [+] 칸을 없애고, 같은 id의 원래 입력칸은 그대로 두어(숨김) 다른 코드가 읽는 값은 바뀌지 않는다.
// 화면에 보이는 숫자 = 원래 값 그대로.
// ==========================================================================
// 숫자는 입력한 값 그대로 쓰고, 뒤의 "%"는 디자인용 표시일 뿐이다 (값 변환 없음)

// 엘리베이터 버튼을 한 번 누를 때 바뀌는 크기 (예전 +/- 버튼과 같은 값)
const HEART_STEPS = {
    dlgNoteNumSize: 1, dlgNoteAvatarSize: 1, headingTitleSize: 1, headingSubtitleSize: 1, fontSize: 1, letterSpacing: 0.5, lineHeight: 2, paraSpacing: 2,
    indentSize: 0.5, fontScaleX: 1, infoFontSize: 1, canvasWidth: 50,
    paddingTop: 5, paddingBottom: 5, paddingLeft: 5, paddingRight: 5, textBlockWidth: 5,
    columnSplitIndex: 1, columnGap: 4, boxQuoteWidth: 1, dividerWidth: 0.5, fadeCount: 1, footnoteDividerWidth: 0.5,
    imgBlockSize: 10, imgBlockRadius: 2,
    dlgAvatarSize: 2, dlgNameFontSize: 1, dlgContinuationGap: 2, dlgNameGap: 2, dlgParagraphIndent: 2,
    dlgNameColumnWidth: 4, dlgLineGap: 2, hlOpacity: 10
};

// 화면에 보이는 숫자칸들을 원래 값과 다시 맞추는 함수 목록
// (값이 setter를 거치지 않고 바뀌는 경우 — 사파리의 폼 복원, 앱 전환 후 복귀 등 — 에도 숫자가 비지 않게)
// (var: 이 줄보다 먼저 updateCanvas가 불려도 오류가 나지 않게)
var HEART_REFRESHERS = HEART_REFRESHERS || [];
function refreshHeartNumbers() {
    (HEART_REFRESHERS || []).forEach((fn) => { try { fn(); } catch (e) {} });
}
window.refreshHeartNumbers = refreshHeartNumbers;
window.addEventListener("pageshow", () => setTimeout(refreshHeartNumbers, 0));
document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(refreshHeartNumbers, 0); });
document.addEventListener("click", (e) => {
    if (e.target.closest && e.target.closest(".tab-btn")) setTimeout(refreshHeartNumbers, 0);
});

(function setupHeartNumbers() {
    function fmt(n) {
        return String(Math.round(n * 10) / 10);
    }

    function init() {
        document.querySelectorAll(".stepper-minimal.heart-num").forEach((box) => {
            const orig = box.querySelector('input[type="number"]');
            if (!orig || box.dataset.heartReady) return;
            box.dataset.heartReady = "1";
            const minAttr = orig.getAttribute("min");
            const maxAttr = orig.getAttribute("max");

            const shown = document.createElement("input");
            shown.type = "text";
            shown.inputMode = "decimal";
            shown.className = "heart-num-input";
            shown.autocomplete = "off";
            shown.setAttribute("aria-label", orig.id);
            orig.style.display = "none";
            orig.insertAdjacentElement("afterend", shown);

            const toShown = (v) => {
                const n = parseFloat(v);
                if (isNaN(n)) return "";
                return String(n);
            };
            const toValue = (txt) => {
                const n = parseFloat(String(txt).replace(",", "."));
                if (isNaN(n)) return null;
                let v = n;
                if (minAttr !== null && minAttr !== "" && v < parseFloat(minAttr)) v = parseFloat(minAttr);
                if (maxAttr !== null && maxAttr !== "" && v > parseFloat(maxAttr)) v = parseFloat(maxAttr);
                return v;
            };

            const refresh = () => {
                if (document.activeElement === shown) return; // 입력 중에는 덮어쓰지 않음
                const want = toShown(orig.value);
                if (shown.value !== want) shown.value = want;
                // 사파리: 입력하다가 칸 안 글자가 옆으로 밀린(스크롤된) 채로 남아 숫자가 안 보이는 경우가 있어 되돌림
                if (shown.scrollLeft) shown.scrollLeft = 0;
            };
            watchInputValue(orig, refresh);
            HEART_REFRESHERS.push(refresh);
            shown.value = toShown(orig.value);

            shown.addEventListener("focus", () => setTimeout(() => { try { shown.select(); } catch (e) {} }, 0));
            shown.addEventListener("input", () => {
                const v = toValue(shown.value);
                if (v === null) return;
                orig.value = v;
                orig.dispatchEvent(new Event("input", { bubbles: true }));
            });
            shown.addEventListener("change", () => {
                const v = toValue(shown.value);
                if (v !== null) {
                    orig.value = v;
                    orig.dispatchEvent(new Event("input", { bubbles: true }));
                    orig.dispatchEvent(new Event("change", { bubbles: true }));
                }
                shown.value = toShown(orig.value);
            });
            shown.addEventListener("blur", () => {
                shown.value = toShown(orig.value);
                shown.scrollLeft = 0;
                // 키보드가 내려가며 화면이 다시 그려진 뒤에도 한 번 더 확인
                setTimeout(refresh, 60);
            });
            shown.addEventListener("keydown", (e) => { if (e.key === "Enter") shown.blur(); });

            // 칸 전체에 물방울 무늬 배경을 입히기 위해 바깥 행에 표시를 달아둔다
            box.closest(".control-minimal-row")?.classList.add("row-dots");

            // ---- 엘리베이터 버튼 (▲ 늘리기 / ▼ 줄이기) ----
            const step = HEART_STEPS[orig.id] || 1;
            const decimals = (n) => (String(n).split(".")[1] || "").length;
            const nudge = (dir) => {
                const cur = parseFloat(orig.value);
                const base = isNaN(cur) ? 0 : cur;
                const prec = Math.max(decimals(step), Math.min(decimals(base), 2));
                let v = parseFloat((base + dir * step).toFixed(prec));
                if (minAttr !== null && minAttr !== "" && v < parseFloat(minAttr)) v = parseFloat(minAttr);
                if (maxAttr !== null && maxAttr !== "" && v > parseFloat(maxAttr)) v = parseFloat(maxAttr);
                if (document.activeElement === shown) shown.blur();
                orig.value = v;
                orig.dispatchEvent(new Event("input", { bubbles: true }));
            };
            const elev = document.createElement("span");
            elev.className = "heart-elev";
            [["elev-up", 1, "값 올리기"], ["elev-down", -1, "값 내리기"]].forEach(([cls, dir, label]) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = `elev-btn ${cls}`;
                btn.setAttribute("aria-label", label);
                let delay = null, timer = null, held = false;
                const stop = () => {
                    clearTimeout(delay); clearInterval(timer);
                    delay = timer = null;
                    btn.classList.remove("pressed");
                    if (held) orig.dispatchEvent(new Event("change", { bubbles: true }));
                    held = false;
                };
                btn.addEventListener("pointerdown", (e) => {
                    e.preventDefault(); // 입력칸에 포커스가 가서 키보드가 뜨는 걸 막음
                    btn.classList.add("pressed");
                    held = true;
                    nudge(dir);
                    // 꾹 누르고 있으면 빠르게 계속 올라가거나 내려감
                    delay = setTimeout(() => { timer = setInterval(() => nudge(dir), 80); }, 420);
                });
                ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => btn.addEventListener(ev, stop));
                btn.addEventListener("contextmenu", (e) => e.preventDefault());
                elev.appendChild(btn);
            });
            box.insertAdjacentElement("afterend", elev); // 숫자 알약 밖, 행의 오른쪽 끝
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();



// ==========================================================================
// 자간/크기가 글자마다 제멋대로 보이는 문제 해결
// 크롬/사파리의 편집창(contenteditable)은 글을 지우거나 붙이거나 줄을 합칠 때, 그 순간의
// 자간·글자 크기·줄 높이·글꼴을 해당 글자 <span>에 "인라인 스타일"로 박아 넣는다.
// 이후에 자간 같은 설정을 바꿔도 그 글자들만 옛 값을 계속 들고 있어서 문단마다 간격이 달라 보였다.
// 그래서 매번 지워서 폰트 탭의 설정 하나만 따르게 하되, 본문창 위 "폰트 · 크기"로 직접 고른 값
// (data-user-font / data-user-size)과 직접 넣은 HTML · 각주 번호 · 대사 · 사진 블록은 그대로 둔다.
// ==========================================================================
function stripStaleTypography(root) {
    if (!root || window.__clearingFormat) return; // "지우기"가 지우는 도중에 되살리지 않게
    const PROPS = ["letter-spacing", "word-spacing", "font-size", "line-height", "font-family"];
    const bodyLineHeight = parseFloat(els.lineHeight?.value) || 18;
    root.querySelectorAll("[style], [data-user-size], [data-user-font]").forEach((el) => {
        if (el.closest(".dlg-editor-marker, .editor-image-block, .html-embed-block, .template-block, .footnote-marker")) return;
        let touched = false;
        if (!el.closest(".dialogue-line")) PROPS.forEach((p) => {
            if (el.style.getPropertyValue(p)) { el.style.removeProperty(p); touched = true; }
        });
        if (el.dataset.userFont) el.style.fontFamily = el.dataset.userFont;
        if (el.dataset.userSize) {
            el.style.fontSize = el.dataset.userSize;
            // 줄 간격보다 큰 글자는 윗줄과 겹치지 않게 그 줄만 넓힌다
            if (parseFloat(el.dataset.userSize) * 1.15 > bodyLineHeight) el.style.lineHeight = "1.3";
        }
        if (touched && !el.getAttribute("style")) el.removeAttribute("style");
    });
}

// ==========================================================================
// 폰트 탭 '간격 디테일' 기본값 되돌리기 (이전 버전이 저장해 둔 "마지막 설정"은 지운다)
// ==========================================================================
const SPACING_DEFAULTS = { fontSize: 14, letterSpacing: 0, lineHeight: 18, paraSpacing: 2, indentSize: 1, fontScaleX: 100, infoFontSize: 11 };

function resetSpacingDefaults() {
    Object.keys(SPACING_DEFAULTS).forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.value = SPACING_DEFAULTS[id];
        el.dispatchEvent(new Event("input", { bubbles: true }));
    });
    if (typeof updateCanvas === "function") updateCanvas();
    if (typeof showToast === "function") showToast("간격 디테일을 기본값으로 되돌렸어요");
}

(function dropOldSpacingMemory() {
    try { localStorage.removeItem("quoteStudioSpacingPrefs"); } catch (e) {}
    document.addEventListener("DOMContentLoaded", () => {
        document.getElementById("btnResetSpacing")?.addEventListener("click", resetSpacingDefaults);
    });
    if (document.readyState !== "loading") {
        document.getElementById("btnResetSpacing")?.addEventListener("click", resetSpacingDefaults);
    }
})();

// ---- 사진 → 점자 도트 아스키아트 변환 ----
// 점자 한 칸(가로 2점 × 세로 4점)을 기준으로 사진을 점으로 바꿔 투명 PNG로 만든다.
// 어두운 부분일수록 점이 찍히고(반전하면 밝은 부분), 투명한 부분은 점이 없다.
// 중간 밝기는 오차 확산(디더링)으로 표현해서 장미 장식처럼 점 농도로 명암이 나온다.
function photoToBrailleDataUrl(dataUrl, opts) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const cells = Math.max(10, opts.cells || 60);
            const dotsW = cells * 2;
            const aspect = img.naturalHeight / img.naturalWidth;
            const cellsH = Math.max(1, Math.round((dotsW * aspect) / 4));
            const dotsH = cellsH * 4;

            const tmp = document.createElement("canvas");
            tmp.width = dotsW; tmp.height = dotsH;
            const tctx = tmp.getContext("2d", { willReadFrequently: true });
            tctx.drawImage(img, 0, 0, dotsW, dotsH);
            const px = tctx.getImageData(0, 0, dotsW, dotsH).data;

            // 점이 찍힐 정도(0~1): 어두울수록 1, 투명하면 0
            const dark = new Float32Array(dotsW * dotsH);
            let lo = 1, hi = 0;
            for (let i = 0; i < dotsW * dotsH; i++) {
                const a = px[i * 4 + 3] / 255;
                const lum = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255;
                let d = opts.invert ? lum : 1 - lum;
                d = d * a;
                dark[i] = d;
                if (a > 0.5) { if (d < lo) lo = d; if (d > hi) hi = d; }
            }
            // 대비를 늘려서 밋밋한 사진도 또렷하게
            const range = hi - lo > 0.05 ? hi - lo : 1;
            for (let i = 0; i < dark.length; i++) {
                const a = px[i * 4 + 3] / 255;
                dark[i] = a < 0.5 ? 0 : Math.min(1, Math.max(0, (dark[i] - lo) / range));
            }

            // Floyd–Steinberg 디더링
            const on = new Uint8Array(dotsW * dotsH);
            for (let y = 0; y < dotsH; y++) {
                for (let x = 0; x < dotsW; x++) {
                    const i = y * dotsW + x;
                    if (px[i * 4 + 3] < 128) continue;
                    const old = dark[i];
                    const nv = old >= 0.5 ? 1 : 0;
                    on[i] = nv;
                    const err = old - nv;
                    if (x + 1 < dotsW) dark[i + 1] += err * 7 / 16;
                    if (y + 1 < dotsH) {
                        if (x > 0) dark[i + dotsW - 1] += err * 3 / 16;
                        dark[i + dotsW] += err * 5 / 16;
                        if (x + 1 < dotsW) dark[i + dotsW + 1] += err * 1 / 16;
                    }
                }
            }

            // 점자 칸 사이는 살짝 더 띄워서 '점자 같은' 느낌을 낸다
            const p = 6, gapX = 4, gapY = 8, r = 2.2; // 가로·세로 평균 간격이 같아야(8px) 사진 비율이 안 틀어진다
            const outW = cells * (2 * p + gapX);
            const outH = cellsH * (4 * p + gapY);
            const out = document.createElement("canvas");
            out.width = outW; out.height = outH;
            const ctx = out.getContext("2d");
            ctx.fillStyle = opts.color || "#e62c7a";
            for (let y = 0; y < dotsH; y++) {
                for (let x = 0; x < dotsW; x++) {
                    if (!on[y * dotsW + x]) continue;
                    const cx = Math.floor(x / 2) * (2 * p + gapX) + (x % 2) * p + p / 2 + gapX / 2;
                    const cy = Math.floor(y / 4) * (4 * p + gapY) + (y % 4) * p + p / 2 + gapY / 2;
                    ctx.beginPath();
                    ctx.arc(cx, cy, r, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            resolve({ dataUrl: out.toDataURL("image/png"), w: outW, h: outH });
        };
        img.onerror = () => resolve(null);
        img.src = dataUrl;
    });
}


// 변환 옵션(점자 아스키아트 변환 섹션)이 켜져 있으면 점 그림으로 바꿔 {dataUrl,w,h}를 돌려주고,
// 꺼져 있거나 실패하면 null(= 원본 그대로 사용)
async function maybeAsciiConvert(dataUrl) {
    const toggle = document.getElementById("stickerAsciiToggle");
    if (!toggle || !toggle.checked) return null;
    return photoToBrailleDataUrl(dataUrl, {
        cells: parseInt(document.getElementById("stickerAsciiDetail")?.value, 10) || 60,
        color: document.getElementById("stickerAsciiColor")?.value || "#e62c7a",
        invert: !!document.getElementById("stickerAsciiInvert")?.checked
    });
}

(function setupAsciiOptionsUI() {
    const init = () => {
        const toggle = document.getElementById("stickerAsciiToggle");
        const options = document.getElementById("stickerAsciiOptions");
        if (!toggle || !options) return;
        const sync = () => { options.style.display = toggle.checked ? "" : "none"; };
        toggle.addEventListener("change", sync);
        sync();
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
})();


// ==========================================================================
// 저장/복사 해상도: 예전엔 항상 2배(가로 1040px 정도)라서 화질이 아쉬웠다.
// 이제 캔버스가 작으면 최대 4배까지 올리고, 아주 긴 글(자유 높이)은 아이폰 사파리의
// 캔버스 한계(약 1천6백만 픽셀)를 넘지 않는 선에서 자동으로 낮춘다. (최소 2배)
// ==========================================================================
function getExportScale(el) {
    const w = el.offsetWidth || 520;
    const h = Math.max(el.scrollHeight || 0, el.offsetHeight || 0) || 693;
    const MAX_PIXELS = 14000000;
    const fit = Math.sqrt(MAX_PIXELS / (w * h));
    return Math.min(4, Math.max(2, Math.floor(fit * 2) / 2));
}


// 본문 편집창을 감싸는 칸(overflow:hidden)은 사용자가 직접 스크롤할 일이 없다.
// 포커스/커서 이동 등으로 브라우저가 몰래 밀어도 바로 0으로 되돌려서 글자가 가려지지 않게 한다.
(function guardEditorOuterScroll() {
    const outer = document.getElementById("editorScrollX");
    if (!outer) return;
    outer.addEventListener("scroll", () => {
        if (outer.scrollTop !== 0) outer.scrollTop = 0;
        if (outer.scrollLeft !== 0) outer.scrollLeft = 0;
    });
})();


/* ========================================================================
   HTML 배경 (Chat2Img 방식)
   - 입력한 HTML을 캔버스 크기(px 그대로) 그림으로 바꿔서 배경 맨 아래에 깐다.
   - <style>·인라인 스타일 사용 가능, script/iframe/link 등은 제거된다.
   - 외부 이미지·폰트 주소는 미리 받아서 HTML 안에 넣는다(그림으로 바꾸면 외부 파일을 못 읽기 때문).
   ======================================================================== */
const htmlBgState = { key: null, seq: 0, timer: null, run: null, job: null, saveable: true };
const htmlBgUrlCache = new Map();

function setHtmlBgStatus(text, isError) {
    const el = document.getElementById("htmlBgStatus");
    if (!el) return;
    if (!el.dataset.defaultText) el.dataset.defaultText = el.textContent;
    el.textContent = text || el.dataset.defaultText;
    el.style.color = isError ? "#e11d48" : "";
}

async function htmlBgUrlToDataUrl(url) {
    if (htmlBgUrlCache.has(url)) return htmlBgUrlCache.get(url);
    const job = (async () => {
        try {
            const res = await fetch(url, { mode: "cors" });
            if (!res.ok) return null;
            const blob = await res.blob();
            return await new Promise((resolve) => {
                const fr = new FileReader();
                fr.onload = () => resolve(fr.result);
                fr.onerror = () => resolve(null);
                fr.readAsDataURL(blob);
            });
        } catch (e) {
            return null; // 외부 사이트가 막아두면 못 불러옴
        }
    })();
    htmlBgUrlCache.set(url, job);
    // 실패(네트워크 순간 끊김 등)는 기억하지 않음 — 다음에 그릴 때 다시 시도해서 그림이 영영 빠지지 않게
    job.then((d) => { if (!d && htmlBgUrlCache.get(url) === job) htmlBgUrlCache.delete(url); });
    return job;
}

function htmlBgResolveUrl(u) {
    if (!u || /^(data:|blob:|#)/i.test(u)) return null;
    try { return new URL(u, location.href).href; } catch (e) { return null; }
}

async function htmlBgInlineUrls(doc) {
    const tasks = [];
    doc.querySelectorAll("img[src], image[href]").forEach((el) => {
        const attr = el.hasAttribute("src") ? "src" : "href";
        const abs = htmlBgResolveUrl(el.getAttribute(attr));
        if (!abs) return;
        tasks.push(htmlBgUrlToDataUrl(abs).then((d) => { if (d) el.setAttribute(attr, d); }));
    });
    const urlRe = /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi;
    const fixCss = async (css) => {
        const found = [...css.matchAll(urlRe)].map((m) => m[2].trim());
        const map = new Map();
        await Promise.all([...new Set(found)].map(async (u) => {
            const abs = htmlBgResolveUrl(u);
            if (abs) map.set(u, await htmlBgUrlToDataUrl(abs));
        }));
        return css.replace(urlRe, (m, q, u) => {
            const d = map.get(u.trim());
            return d ? `url("${d}")` : m;
        });
    };
    doc.querySelectorAll("style").forEach((el) => {
        tasks.push(fixCss(el.textContent).then((css) => { el.textContent = css; }));
    });
    doc.querySelectorAll("[style]").forEach((el) => {
        tasks.push(fixCss(el.getAttribute("style")).then((css) => el.setAttribute("style", css)));
    });
    await Promise.all(tasks);
}

// 아이폰(사파리)은 foreignObject(SVG 안의 HTML)를 캔버스에 그리면 캔버스를 "오염"시켜서
// PNG로 바꾸는 게 막힌다. 그 상태로 배경에 깔면 미리보기는 보이지만 [저장]/[복사]가 통째로 실패했다.
// → 이때는 숨긴 iframe에 HTML을 그대로 띄우고 html2canvas로 직접 그려서 PNG를 만든다(오염 없음).
// HTML 배경을 그림으로 구울 배율. 예전엔 2배로 고정이라, 저장(최대 4배)이나 레티나 화면(3배)에서
// 배경 속 작은 글자·픽셀 글자가 흐릿하게 늘어났다. → 저장 배율과 화면 배율 중 큰 쪽에 맞추되,
// 그림이 너무 커지지 않게(약 1,400만 화소) 제한한다.
function htmlBgRasterScale(w, h) {
    const want = Math.max(2, Math.min(4, Math.max(window.devicePixelRatio || 1, 4)));
    const cap = Math.sqrt(14000000 / Math.max(1, w * h));
    return Math.max(1, Math.min(want, Math.floor(cap * 2) / 2));
}

// html2canvas는 배경 그림(background-image)을 화면 크기(1배)로 줄인 뒤 확대해서 그려서,
// 2~4배로 저장하면 배경 그림(HTML 배경·사진 배경 등) 속 글자·무늬가 흐려진다.
// 그리는 동안만 원본 해상도로 무늬를 만들게 바꿔 준다. (HTML 배경 굽기, 저장, 복사 모두에 씀)
async function withSharpHtml2CanvasPatterns(scale, run) {
    const C2D = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
    if (!C2D || scale <= 1 || typeof DOMMatrix !== "function") return run();
    const origDraw = C2D.drawImage;
    const origPattern = C2D.createPattern;
    const sources = new WeakMap();
    C2D.drawImage = function (img, ...a) {
        // html2canvas가 배경 그림을 줄일 때: 새 캔버스 전체에 원본 그림을 꽉 채워 그림
        if (a.length === 8 && this.canvas && a[0] === 0 && a[1] === 0 && a[4] === 0 && a[5] === 0 &&
            Math.abs(a[6] - this.canvas.width) < 1 && Math.abs(a[7] - this.canvas.height) < 1) {
            sources.set(this.canvas, { img, w: a[6], h: a[7] });
        }
        return origDraw.call(this, img, ...a);
    };
    C2D.createPattern = function (source, rep) {
        const rec = source && sources.get(source);
        if (rec) {
            try {
                const img = rec.img;
                const w = rec.w, h = rec.h; // 배경 크기 (소수점까지)
                const nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
                // 원본이 더 선명할 때만, 아이폰 캔버스 한도 안에서
                let k = Math.min(scale, Math.max(nw / w, nh / h));
                k = Math.min(k, Math.sqrt(8000000 / Math.max(1, w * h)));
                if (k > 1.01) {
                    const hw = Math.max(1, Math.round(w * k)), hh = Math.max(1, Math.round(h * k));
                    const hi = document.createElement("canvas");
                    hi.width = hw; hi.height = hh;
                    const hctx = hi.getContext("2d");
                    if (hctx) {
                        hctx.imageSmoothingQuality = "high";
                        origDraw.call(hctx, img, 0, 0, nw, nh, 0, 0, hw, hh);
                        const p = origPattern.call(this, hi, rep);
                        if (p && typeof p.setTransform === "function") {
                            p.setTransform(new DOMMatrix([w / hw, 0, 0, h / hh, 0, 0]));
                            return p;
                        }
                    }
                }
            } catch (e) {}
        }
        return origPattern.call(this, source, rep);
    };
    try {
        return await run();
    } finally {
        C2D.drawImage = origDraw;
        C2D.createPattern = origPattern;
    }
}

async function rasterizeHtmlBgWithHtml2Canvas(doc, w, h) {
    if (typeof html2canvas !== "function") throw new Error("html2canvas 없음");
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.style.cssText =
        `position:fixed;left:-${w + 200}px;top:0;width:${w}px;height:${h}px;border:0;` +
        "opacity:0;pointer-events:none;z-index:-1;";
    document.body.appendChild(frame);
    try {
        const fdoc = frame.contentDocument;
        fdoc.open();
        fdoc.write("<!DOCTYPE html>" + doc.documentElement.outerHTML);
        fdoc.close();
        // 이미지·폰트가 다 그려질 때까지 기다림
        await Promise.all([...fdoc.images].map((img) => img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; })));
        try { if (fdoc.fonts && fdoc.fonts.ready) await fdoc.fonts.ready; } catch (e) {}
        await new Promise((r) => requestAnimationFrame(() => r()));
        const scale = htmlBgRasterScale(w, h);
        const canvas = await withSharpHtml2CanvasPatterns(scale, () => html2canvas(fdoc.documentElement, {
            useCORS: true,
            backgroundColor: null,
            scale,
            width: w,
            height: h,
            windowWidth: w,
            windowHeight: h,
            x: 0,
            y: 0,
            scrollX: 0,
            scrollY: 0,
            logging: false
        }));
        return canvas.toDataURL("image/png");
    } finally {
        frame.remove();
    }
}

async function buildHtmlBgDataUrl(html, w, h) {
    const doc = new DOMParser().parseFromString(html || "", "text/html");
    doc.querySelectorAll("script, iframe, object, embed, link, meta, base").forEach((el) => el.remove());
    // onclick / onerror 같은 실행 코드 속성도 제거
    doc.querySelectorAll("*").forEach((el) => {
        [...el.attributes].forEach((a) => { if (/^on/i.test(a.name)) el.removeAttribute(a.name); });
    });
    await htmlBgInlineUrls(doc);

    // 안에 들어간 그림들을 미리 한 번씩 풀어(디코딩)둔다 — 사파리가 SVG 안 그림을 빼먹는 걸 줄여줌
    {
        const srcs = new Set();
        doc.querySelectorAll("img[src], image[href]").forEach((el) => srcs.add(el.getAttribute("src") || el.getAttribute("href")));
        const cssText = [...doc.querySelectorAll("style")].map((el) => el.textContent).join("\n") +
            [...doc.querySelectorAll("[style]")].map((el) => el.getAttribute("style")).join("\n");
        for (const m of cssText.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi)) srcs.add(m[2].trim());
        await Promise.all([...srcs].filter((u) => u && /^data:image\//i.test(u)).map((u) => {
            const im = new Image();
            im.src = u;
            return (im.decode ? im.decode() : Promise.resolve()).catch(() => {});
        }));
    }

    // 기본값: 여백 없이 캔버스 크기에 딱 맞게 (사용자 스타일이 뒤에 오므로 덮어쓸 수 있음)
    const font = (els.fontSelect && els.fontSelect.value) || "sans-serif";
    const baseStyle = doc.createElement("style");
    baseStyle.textContent =
        `html,body{margin:0;padding:0;width:${w}px;height:${h}px;overflow:hidden;}` +
        `body{position:relative;font-family:${font},sans-serif;}` +
        `*{box-sizing:border-box;}`;
    doc.head.insertBefore(baseStyle, doc.head.firstChild);

    const xhtml = new XMLSerializer().serializeToString(doc.documentElement);
    const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
        `<foreignObject x="0" y="0" width="${w}" height="${h}">${xhtml}</foreignObject></svg>`;
    const svgUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);

    // 1) SVG(foreignObject)로 그려서 PNG로 굽기 — 크롬/안드로이드 등에서는 이게 가장 정확함
    let svgLoaded = false;
    try {
        const img = new Image();
        await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = () => reject(new Error("HTML을 그림으로 바꾸지 못했어요"));
            img.src = svgUrl;
        });
        if (img.decode) { try { await img.decode(); } catch (e) {} }
        svgLoaded = true;
        const scale = htmlBgRasterScale(w, h);
        const c = document.createElement("canvas");
        c.width = Math.round(w * scale);
        c.height = Math.round(h * scale);
        const ctx = c.getContext("2d", { willReadFrequently: true });
        // ⚠️ 아이폰 사파리 버그: SVG 안의 HTML을 "처음" 그릴 때 안쪽 이미지·배경 그림·일부 요소를 아직
        // 준비 못 한 채로 그려버린다. 그래서 고칠 때마다 어떤 요소는 빠지고 어떤 땐 다시 나타났다.
        // → 같은 그림을 조금씩 기다리며 여러 번 그려서, 연속 두 번 결과가 똑같아질 때(=다 그려졌을 때) 확정한다.
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
        let prev = null;
        for (let i = 0; i < 8; i++) {
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.drawImage(img, 0, 0, c.width, c.height);
            const cur = new Uint32Array(ctx.getImageData(0, 0, c.width, c.height).data.buffer);
            if (prev && prev.length === cur.length) {
                let same = true;
                for (let k = 0; k < cur.length; k++) { if (cur[k] !== prev[k]) { same = false; break; } }
                if (same) break;
            }
            prev = cur;
            await frame();
            await wait(i < 2 ? 30 : 120);
        }
        return { url: c.toDataURL("image/png"), saveable: true }; // 막히는 브라우저는 아래 2)로
    } catch (e) {
        // 아래 2)로
    }

    // 2) 아이폰 사파리용: html2canvas로 직접 그리기
    try {
        return { url: await rasterizeHtmlBgWithHtml2Canvas(doc, w, h), saveable: true };
    } catch (e) {
        console.warn("HTML 배경 html2canvas 변환 실패:", e);
    }

    // 3) 둘 다 안 되면 미리보기용 SVG만 (저장할 때는 이 배경을 빼고 저장)
    if (!svgLoaded) throw new Error("HTML을 그림으로 바꾸지 못했어요");
    return { url: svgUrl, saveable: false };
}

function syncHtmlBackground() {
    const layer = document.getElementById("bgHtmlLayer");
    if (!layer || !els.captureArea) return;
    const html = (document.getElementById("bgHtml")?.value || "").trim();
    if (typeof syncBgLibraryActive === "function") syncBgLibraryActive();
    if (els.bgType.value !== "html" || !html) {
        layer.style.backgroundImage = "";
        htmlBgState.key = null;
        htmlBgState.seq++;
        htmlBgState.saveable = true;
        htmlBgState.run = null;
        htmlBgState.job = null;
        clearTimeout(htmlBgState.timer);
        setHtmlBgStatus("");
        return;
    }
    const w = els.captureArea.offsetWidth, h = els.captureArea.offsetHeight;
    if (!w || !h) return;
    const key = `${w}x${h}|${els.fontSelect ? els.fontSelect.value : ""}|${html}`;
    if (htmlBgState.key === key) return;
    htmlBgState.key = key;
    const mySeq = ++htmlBgState.seq;
    clearTimeout(htmlBgState.timer);
    setHtmlBgStatus("그리는 중…");
    const run = async () => {
        if (htmlBgState.run === run) htmlBgState.run = null;
        try {
            const result = await buildHtmlBgDataUrl(html, w, h);
            if (mySeq !== htmlBgState.seq) return;
            layer.style.backgroundImage = `url("${result.url}")`;
            htmlBgState.saveable = result.saveable;
            setHtmlBgStatus(result.saveable
                ? `적용됨 · 배경 크기 ${w} × ${h}px`
                : "⚠ 이 브라우저에서는 HTML 배경을 저장용 그림으로 바꾸지 못했어요. 미리보기에만 보이고 저장할 땐 빠져요.", !result.saveable);
        } catch (err) {
            if (mySeq !== htmlBgState.seq) return;
            console.warn("HTML 배경 오류:", err);
            htmlBgState.saveable = true;
            setHtmlBgStatus("⚠ HTML을 그리지 못했어요. 닫는 태그나 따옴표를 확인해 주세요.", true);
        }
    };
    htmlBgState.run = run;
    htmlBgState.timer = setTimeout(() => { htmlBgState.job = run(); }, 350);
}

// 저장/복사 직전: 아직 그리는 중인(또는 대기 중인) HTML 배경이 있으면 끝날 때까지 기다린다.
// (HTML을 고치자마자 저장을 누르면 배경이 빠지거나 예전 배경으로 저장되던 문제)
async function flushHtmlBackground() {
    try {
        if (typeof syncHtmlBackground === "function") syncHtmlBackground();
        if (htmlBgState.run) {
            clearTimeout(htmlBgState.timer);
            htmlBgState.job = htmlBgState.run();
        }
        if (htmlBgState.job) await htmlBgState.job;
    } catch (e) {}
}

(function setupHtmlBg() {
    const input = document.getElementById("bgHtml");
    if (!input) return;
    input.addEventListener("input", () => updateCanvas());
    document.getElementById("btnHtmlBgExample")?.addEventListener("click", () => {
        input.value =
`<style>
  body { background: linear-gradient(160deg, #ffe4ec, #e6f4fd); }
  .dot { position: absolute; border-radius: 50%; background: rgba(255,255,255,0.7); }
</style>
<div class="dot" style="width:140px;height:140px;left:-40px;top:-40px"></div>
<div class="dot" style="width:90px;height:90px;right:24px;bottom:48px"></div>
<div class="dot" style="width:40px;height:40px;right:90px;top:60px"></div>`;
        updateCanvas();
    });
    document.getElementById("btnHtmlBgClear")?.addEventListener("click", () => {
        input.value = "";
        updateCanvas();
    });
})();



// ==========================================================================
// 저장하고 돌아오면 비율·글자 크기가 기본값으로 돌아가던 문제
// 아이폰 사파리는 저장(큰 그림을 만드느라 메모리를 많이 씀) 후 사진 앱 등에 갔다 돌아오면
// 탭을 몰래 "새로고침"하는 경우가 많다. 그때 제목칸 같은 일부 입력칸만 복원되고
// 지정 너비·글자 크기·줄간격 같은 설정은 처음 값(520 / 14 / 18…)으로 돌아가 버렸다.
// → 화면을 떠나는 순간(그리고 저장 버튼을 누르는 순간) 지금 상태를 이 탭 전용 저장소(sessionStorage)에
//   적어 두고, 탭이 새로 열리면 그대로 되살린다. (탭을 닫으면 지워짐)
// ==========================================================================
(function keepStateAcrossReload() {
    const KEY = "quoteStudioSessionState";
    const TEXT_IDS = ["titleInput", "creatorInput", "headingTitleInput", "headingSubtitleInput"];

    function collect(level) {
        const data = { v: 1 };
        try { if (typeof getPresetSnapshot === "function") data.settings = getPresetSnapshot(); } catch (e) {}
        data.texts = {};
        TEXT_IDS.forEach((id) => { const el = document.getElementById(id); if (el) data.texts[id] = el.value; });
        if (level >= 1 && els.editor) data.editor = els.editor.innerHTML;
        if (level >= 2) {
            const bg = document.getElementById("bgImageLayer");
            if (bg && bg.style.backgroundImage) data.bgImage = bg.style.backgroundImage;
        }
        return data;
    }

    function save() {
        // 용량이 넘치면 배경 사진 → 본문 순으로 빼고 다시 시도 (설정값은 항상 남김)
        for (let level = 2; level >= 0; level--) {
            try {
                sessionStorage.setItem(KEY, JSON.stringify(collect(level)));
                return;
            } catch (e) {}
        }
    }
    window.__saveSessionState = save;

    function restore() {
        let data = null;
        try { data = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) {}
        if (!data || data.v !== 1) return;

        if (data.texts) {
            Object.keys(data.texts).forEach((id) => {
                const el = document.getElementById(id);
                if (el && !el.value && data.texts[id]) el.value = data.texts[id];
            });
        }
        // 본문은 비어 있을 때만 되살림 (사파리가 이미 복원해 둔 경우 덮어쓰지 않음)
        // ⚠️ 첫 렌더링 때 대사 블록이 이미 자동으로 들어가 있으므로, 그건 빼고 비었는지 봐야 한다.
        // (안 그러면 대사가 하나라도 있을 때 새로고침하면 지문이 통째로 사라졌다)
        if (els.editor && typeof data.editor === "string") {
            const typed = els.editor.cloneNode(true);
            typed.querySelectorAll(".dlg-editor-marker").forEach((el) => el.remove());
            if (!typed.textContent.trim() && !typed.querySelector("img")) els.editor.innerHTML = data.editor;
        }
        if (data.bgImage) {
            const bg = document.getElementById("bgImageLayer");
            if (bg && !bg.style.backgroundImage) {
                bg.style.backgroundImage = data.bgImage;
                if (typeof updateBgImageStyles === "function") { try { updateBgImageStyles(); } catch (e) {} }
            }
        }
        if (data.settings && typeof applyPresetSnapshot === "function") {
            try { applyPresetSnapshot(data.settings); } catch (e) { console.warn("설정 복원 실패:", e); }
        }
        // 비율 선택에 따라 보이는 칸(지정 너비 등)도 맞춤
        try { els.ratioSelect.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {}
        if (typeof updateCanvas === "function") updateCanvas();
        if (typeof refreshHeartNumbers === "function") refreshHeartNumbers();
    }

    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
    // 저장/복사는 메모리를 많이 써서 그 직후 탭이 새로고침될 수 있으니, 누르는 순간에도 적어 둠
    ["btnSave", "btnCopy"].forEach((id) => {
        document.getElementById(id)?.addEventListener("pointerdown", save, true);
        document.getElementById(id)?.addEventListener("click", save, true);
    });

    // 다른 초기화(첫 렌더링 등)가 다 끝난 다음에 되살린다
    const run = () => setTimeout(restore, 0);
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
    else run();
})();


// ==========================================================================
// 작업 자동 저장 + 다시 열면 "이어서 할까요?" (Chat2Img 참고)
// - 본문 · 제목/제작자 · 모든 설정 · 배경 사진 · 옆 사진/옆 글자 · 캔버스 스티커를 브라우저(IndexedDB)에 계속 저장한다.
//   (탭을 닫거나 다음 날 다시 열어도 남아 있다. 사진이 많아도 되도록 localStorage 대신 IndexedDB 사용)
// - 다음에 열면 복원 안내 창을 띄워 "이어서 하기 / 새로 시작"을 고르게 한다.
// - 고르기 전에는 저장하지 않는다(빈 화면이 저장돼서 이전 작업을 덮어쓰지 않게).
// - 같은 탭에서 새로고침된 경우(아이폰 사파리가 몰래 새로고침하는 경우 포함)는 기존 탭 저장으로
//   이미 되살아나므로 묻지 않고 바로 이어서 저장한다.
// ==========================================================================
(function setupWorkAutosave() {
    const DB_NAME = "camelia-autosave";
    const STORE = "work";
    const KEY = "current";
    const TEXT_IDS = ["titleInput", "creatorInput", "headingTitleInput", "headingSubtitleInput"];
    let enabled = false;
    let timer = null;
    let dbPromise = null;

    function openDB() {
        if (dbPromise) return dbPromise;
        dbPromise = new Promise((resolve, reject) => {
            if (!window.indexedDB) return reject(new Error("IndexedDB 미지원"));
            const req = indexedDB.open(DB_NAME, 1);
            req.onupgradeneeded = () => req.result.createObjectStore(STORE);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => { dbPromise = null; reject(req.error); };
        });
        return dbPromise;
    }
    async function dbDo(mode, fn) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE, mode);
            const req = fn(tx.objectStore(STORE));
            tx.oncomplete = () => resolve(req ? req.result : undefined);
            tx.onerror = tx.onabort = () => reject(tx.error);
        });
    }
    const readWork = () => dbDo("readonly", (st) => st.get(KEY));
    const writeWork = (data) => dbDo("readwrite", (st) => st.put(data, KEY));
    const clearWork = () => dbDo("readwrite", (st) => st.delete(KEY));

    function collect() {
        const data = { v: 1, savedAt: Date.now() };
        try { if (typeof getPresetSnapshot === "function") data.settings = getPresetSnapshot(); } catch (e) {}
        data.texts = {};
        TEXT_IDS.forEach((id) => { const el = document.getElementById(id); if (el) data.texts[id] = el.value; });
        if (els.editor) data.editor = els.editor.innerHTML;
        const bg = document.getElementById("bgImageLayer");
        data.bgImage = bg ? bg.style.backgroundImage || "" : "";
        try { data.sideImg = { ...sideImg }; } catch (e) {}
        try { data.sideTexts = JSON.parse(JSON.stringify(sideTexts)); } catch (e) {}
        data.stickers = Array.from(document.querySelectorAll("#stickerLayer .sticker-item")).map((item) => {
            const img = item.querySelector("img");
            return {
                src: img ? img.src : "",
                nw: img ? img.naturalWidth : 0,
                nh: img ? img.naturalHeight : 0,
                left: item.style.left, top: item.style.top, width: item.style.width, height: item.style.height,
            };
        }).filter((st) => st.src);
        return data;
    }

    function hasContent(d) {
        if (!d) return false;
        const box = document.createElement("div");
        box.innerHTML = d.editor || "";
        if (box.textContent.trim() || box.querySelector("img, .dlg-editor-marker, .editor-image-block")) return true;
        if (d.texts && Object.values(d.texts).some((v) => v && v.trim())) return true;
        return !!(d.bgImage || (d.sideImg && d.sideImg.src) || (d.stickers && d.stickers.length));
    }

    async function saveNow() {
        if (!enabled || window.__pagedExporting) return;
        clearTimeout(timer);
        timer = null;
        try { await writeWork(collect()); } catch (e) { console.warn("작업 자동 저장 실패:", e); }
    }
    function schedule() {
        if (!enabled) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
            // 저장 · 복사로 이미지를 만드는 중에는 끼어들지 않고 끝난 뒤에 저장한다
            if (window.__exportBusy) { schedule(); return; }
            saveNow();
        }, 700);
    }
    window.__saveWorkNow = saveNow;

    // 같은 탭 새로고침용: 탭 저장(sessionStorage)이 담지 못하는 사진류(옆 사진 · 옆 글자 · 스티커 · 배경 사진)만 채운다
    function restoreExtras(d) {
        let changed = false;
        if (d.sideImg && d.sideImg.src && !sideImg.src) { try { Object.assign(sideImg, d.sideImg); changed = true; } catch (e) {} }
        if (d.sideTexts) {
            try {
                Object.keys(d.sideTexts).forEach((dir) => {
                    if (sideTexts[dir] && !sideTexts[dir].text && d.sideTexts[dir] && d.sideTexts[dir].text) { Object.assign(sideTexts[dir], d.sideTexts[dir]); changed = true; }
                });
            } catch (e) {}
            if (changed && typeof window.__reloadSideTextControls === "function") { try { window.__reloadSideTextControls(); } catch (e) {} }
        }
        const bg = document.getElementById("bgImageLayer");
        if (bg && d.bgImage && !bg.style.backgroundImage) {
            bg.style.backgroundImage = d.bgImage;
            if (typeof updateBgImageStyles === "function") { try { updateBgImageStyles(); } catch (e) {} }
            changed = true;
        }
        if (Array.isArray(d.stickers) && d.stickers.length && !document.querySelector("#stickerLayer .sticker-item") && typeof window.__createSticker === "function") {
            d.stickers.forEach((st) => {
                const item = window.__createSticker(st.src, st.nw, st.nh);
                if (item) ["left", "top", "width", "height"].forEach((k) => { if (st[k]) item.style[k] = st[k]; });
            });
            if (typeof window.__selectSticker === "function") window.__selectSticker(null);
            changed = true;
        }
        if (changed && typeof updateCanvas === "function") updateCanvas();
    }

    function restore(d) {
        if (d.texts) TEXT_IDS.forEach((id) => { const el = document.getElementById(id); if (el && typeof d.texts[id] === "string") el.value = d.texts[id]; });
        if (els.editor && typeof d.editor === "string") els.editor.innerHTML = d.editor;
        const bg = document.getElementById("bgImageLayer");
        if (bg) bg.style.backgroundImage = d.bgImage || "";
        if (d.sideImg) { try { Object.assign(sideImg, d.sideImg); } catch (e) {} }
        if (d.sideTexts) {
            try { Object.keys(d.sideTexts).forEach((dir) => { if (sideTexts[dir]) Object.assign(sideTexts[dir], d.sideTexts[dir]); }); } catch (e) {}
            if (typeof window.__reloadSideTextControls === "function") { try { window.__reloadSideTextControls(); } catch (e) {} }
        }
        if (d.settings && typeof applyPresetSnapshot === "function") {
            try { applyPresetSnapshot(d.settings); } catch (e) { console.warn("설정 복원 실패:", e); }
        }
        try { els.ratioSelect.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {}
        if (bg && bg.style.backgroundImage && typeof updateBgImageStyles === "function") { try { updateBgImageStyles(); } catch (e) {} }
        if (Array.isArray(d.stickers) && d.stickers.length && typeof window.__createSticker === "function") {
            document.querySelectorAll("#stickerLayer .sticker-item").forEach((el) => el.remove());
            d.stickers.forEach((st) => {
                const item = window.__createSticker(st.src, st.nw, st.nh);
                if (!item) return;
                ["left", "top", "width", "height"].forEach((k) => { if (st[k]) item.style[k] = st[k]; });
            });
            if (typeof window.__selectSticker === "function") window.__selectSticker(null);
        }
        if (typeof updateCanvas === "function") updateCanvas();
        if (typeof refreshHeartNumbers === "function") refreshHeartNumbers();
        if (typeof pushHistory === "function") { try { pushHistory(true); } catch (e) {} }
    }

    function formatTime(ts) {
        try {
            const d = new Date(ts);
            const h = d.getHours();
            return `${d.getMonth() + 1}월 ${d.getDate()}일 ${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
        } catch (e) { return ""; }
    }

    function askRestore(d) {
        return new Promise((resolve) => {
            const overlay = document.createElement("div");
            overlay.className = "restore-modal";
            overlay.setAttribute("role", "dialog");
            overlay.setAttribute("aria-modal", "true");
            overlay.innerHTML =
                '<div class="restore-card">' +
                '<div class="restore-heart" aria-hidden="true">♥</div>' +
                '<div class="restore-title">작업 복원 안내</div>' +
                '<div class="restore-desc">이전에 편집하던 내용이 남아 있어요.<br>이어서 작업할까요?</div>' +
                (d.savedAt ? `<div class="restore-time">마지막 저장 · ${formatTime(d.savedAt)}</div>` : "") +
                '<div class="restore-btns">' +
                '<button type="button" class="restore-btn restore-new">새로 시작</button>' +
                '<button type="button" class="restore-btn restore-go">이어서 하기 ♡</button>' +
                "</div></div>";
            document.body.appendChild(overlay);
            const done = (yes) => { overlay.remove(); resolve(yes); };
            overlay.querySelector(".restore-go").addEventListener("click", () => done(true));
            overlay.querySelector(".restore-new").addEventListener("click", () => {
                if (window.confirm("저장해 둔 이전 작업을 지우고 새로 시작할까요?")) done(false);
            });
        });
    }

    async function start() {
        // 같은 탭 새로고침이면 탭 저장분이 이미 되살아나므로 묻지 않는다
        let sameTab = false;
        try { sameTab = !!sessionStorage.getItem("quoteStudioSessionState"); } catch (e) {}
        let saved = null;
        try { saved = await readWork(); } catch (e) {}
        // 공유 메뉴(단축어)로 넘어온 글이 있으면, 이전 작업을 되살린 다음 어디에 넣을지만 묻는다 (dialogue-import.js)
        const shared = typeof takeSharedText === "function" ? takeSharedText() : "";
        if (sameTab) {
            if (saved && saved.v === 1) { try { restoreExtras(saved); } catch (e) { console.warn("사진 복원 실패:", e); } }
        } else {
            if (saved && saved.v === 1 && hasContent(saved)) {
                const yes = shared || await askRestore(saved);
                if (yes) {
                    try { restore(saved); } catch (e) { console.warn("작업 복원 실패:", e); }
                    if (!shared && typeof showToast === "function") showToast("이전 작업을 불러왔어요");
                } else {
                    try { await clearWork(); } catch (e) {}
                    // 대사 · 각주 목록은 따로 저장돼 있어서 같이 비워야 한다 (캐릭터 · 치환 규칙은 그대로 둔다)
                    els.editor.innerHTML = "";
                    dropItemsMissingFromEditor();
                    updateCanvas();
                    resetHistory();
                }
            }
        }
        enabled = true;
        schedule();
        if (shared) await placeSharedText(shared);
    }

    // 무엇이 바뀌든 결국 캔버스를 다시 그리므로, updateCanvas가 불릴 때마다 (모아서) 저장한다
    if (typeof window.updateCanvas === "function") {
        const origUpdate = window.updateCanvas;
        window.updateCanvas = function () {
            const r = origUpdate.apply(this, arguments);
            schedule();
            return r;
        };
    }
    ["input", "change", "pointerup"].forEach((evt) => document.addEventListener(evt, schedule, true));
    window.addEventListener("pagehide", () => { saveNow(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) saveNow(); });

    const run = () => setTimeout(start, 50); // 탭 저장 복원(setTimeout 0)이 먼저 끝난 다음
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
    else run();
})();


// ==========================================================================
// 다크모드(보라) 켜고 끄기 (하트 스위치) — 라이트모드(핑크)는 그대로 두고, 다크모드일 때만 보라 색 · 배경으로 바뀐다.
// 직접 고르면 그 선택을 기억하고, 고른 적이 없으면 휴대폰/PC의 다크모드 설정을 따라간다.
// 저장 이미지는 모드와 상관없이 그대로다. (스타일은 style.css의 html.theme-violet)
// ==========================================================================
(function setupDarkMode() {
    const sw = document.getElementById("btnTheme"); // 하트 스위치 (켜면 다크모드)
    if (!sw) return;
    const root = document.documentElement;
    const KEY = "cameliaTheme";
    const systemDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const stored = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
    const sync = () => {
        const dark = root.classList.contains("theme-violet");
        sw.checked = dark;
        sw.setAttribute("aria-checked", dark ? "true" : "false");
    };
    sw.addEventListener("change", () => {
        const dark = sw.checked;
        root.classList.toggle("theme-violet", dark);
        try { localStorage.setItem(KEY, dark ? "dark" : "light"); } catch (e) {}
        sync();
        if (typeof showToast === "function") showToast(dark ? "다크모드 ☾" : "라이트모드 ☀");
    });
    // 직접 고른 적이 없으면, 기기 설정이 바뀔 때 따라 바꾼다
    if (systemDark) {
        const onSystem = (e) => {
            if (stored()) return;
            root.classList.toggle("theme-violet", e.matches);
            sync();
        };
        if (systemDark.addEventListener) systemDark.addEventListener("change", onSystem);
        else if (systemDark.addListener) systemDark.addListener(onSystem);
    }
    sync();
})();
