/**
 * 責務：右のパネルの列の高さの配分・最小の高さ・境目のドラッグ・折りたたみの規則（パネルの並びを配列で受け、何枚でも同じ規則）。
 * 状態を持たず、DOMにも触れず、何もimportしない。`wiring/SidePanelWiring`から使う。引数を書き換えず、新しい値・配列を返す。
 * `core/`に置く理由：判定・計算を状態・DOMから切り離して`node --test`で確かめるため。`palette/`は何もimportしない。判定・計算は`core/`に置き、`main.js`・`wiring/`はそれを呼ぶ。
 */

/**
 * 配線が持つパネルごとの一時的な状態。
 * @typedef {Object} SidePanelState
 * @property {boolean} open - 開いているか（たたんでいなければ真）
 * @property {number|null} requestedHeight - 覚えている高さ（利用者が選んだ高さ。未指定は`null`）
 */

/**
 * 高さの配分を求めるときのパネル1枚の入力。
 * @typedef {Object} SidePanelLayoutInput
 * @property {boolean} open - 開いているか
 * @property {number} headerHeight - たたんだときの高さ（見出しの高さ）
 * @property {number} minHeight - 開いているときの最小の高さ
 * @property {number|null} requestedHeight - 覚えている高さ（`null`・不正なら最小の高さを使う）
 */

/**
 * 長さの引数を、有限の0以上の数に直す（そうでなければ0）。
 * @param {*} value - 長さ
 * @returns {number} 有限の0以上の数
 */
function toLength(value) {
    return (typeof value === 'number' && Number.isFinite(value) && value >= 0) ? value : 0;
}

/**
 * パネルに配れる高さを求める（列の高さから境目の高さの合計を引く）。
 * @param {Object} params - 引数
 * @param {number} params.columnHeight - 列の`clientHeight`
 * @param {number[]} params.splitterHeights - 各境目の`offsetHeight`（配列でなければ空として扱う）
 * @returns {number} `max(0, columnHeight − 境目の合計)`
 */
export function resolveAvailableHeight({ columnHeight, splitterHeights }) {
    const splitters = Array.isArray(splitterHeights) ? splitterHeights : [];
    const total = splitters.reduce((sum, height) => sum + toLength(height), 0);
    return Math.max(0, toLength(columnHeight) - total);
}

/**
 * 開いているパネルの見出し以外の固定の高さを求める。
 * @param {Object} params - 引数
 * @param {number} params.panelHeight - パネルの`offsetHeight`
 * @param {number} params.scrollHeight - スクロールする部分の`offsetHeight`
 * @returns {number} `max(0, panelHeight − scrollHeight)`
 */
export function resolveChromeHeight({ panelHeight, scrollHeight }) {
    return Math.max(0, toLength(panelHeight) - toLength(scrollHeight));
}

/**
 * 開いているパネルの最小の高さを求める（見出しなどの固定の高さ＋スクロールする部分の最小の高さ）。
 * 高さは実測で決まる。目安は、キャンバスの一覧が約108px（見出し24px＋プロジェクトの行27px＋行1つ27px＋下端の帯約30pxの見積もり。知らせの欄は非表示のとき高さに入らない）、
 * 図形の一覧が見出し＋不透明度の欄＋下端のボタンの帯＋行1つで約114px（行の高さは`index.html`の`--list-row-height`の27pxの見積もり）。
 * @param {Object} params - 引数
 * @param {number} params.chromeHeight - 見出し以外の固定の高さ
 * @param {number} params.scrollMinHeight - スクロールする部分の最小の高さ（`parseFloat`の結果をそのまま受ける。数でなければ0）
 * @returns {number} `chromeHeight + scrollMinHeight`
 */
export function resolvePanelMinHeight({ chromeHeight, scrollMinHeight }) {
    return toLength(chromeHeight) + toLength(scrollMinHeight);
}

/**
 * 残りを使うパネル（開いているパネルのうち一番下のもの）の番号を求める。
 * @param {SidePanelLayoutInput[]} panels - パネルの並び（上から）
 * @returns {number} 番号。開いているパネルが無ければ-1
 */
export function resolveFillPanelIndex(panels) {
    for (let i = panels.length - 1; i >= 0; i--) {
        if (panels[i].open) return i;
    }
    return -1;
}

/**
 * 各パネルの表示の高さを求める。覚えている高さは変えない（高さを返すだけ）ため、画面が戻れば元の高さになる。
 * 手順：
 * (1) たたんでいるパネルは`headerHeight`。
 * (2) 残りを使うパネル以外の開いているパネルは`max(minHeight, requestedHeight)`（`requestedHeight`が`null`・不正なら`minHeight`）。
 * (3) 残りを使うパネルは`availableHeight`から(1)(2)の合計を引いた残り。
 * (4) 残りが残りを使うパネルの`minHeight`より小さいときは、足りない分を、残りを使うパネルより上の開いているパネルから
 *     近い順に（下から上へ）それぞれの`minHeight`まで縮めて作り、残りを使うパネルは`minHeight`にする
 *     （それでも足りなければ、全部最小のまま合計が`availableHeight`を超える）。
 * (5) 開いているパネルが無ければ(1)だけ。
 * @param {Object} params - 引数
 * @param {number} params.availableHeight - パネルに配れる高さ（`resolveAvailableHeight`の結果）
 * @param {SidePanelLayoutInput[]} params.panels - パネルの並び（上から）
 * @returns {number[]} 各パネルの表示の高さ（新しい配列）
 */
export function resolvePanelHeights({ availableHeight, panels }) {
    const fillIndex = resolveFillPanelIndex(panels);
    const heights = panels.map((panel, i) => {
        if (!panel.open) return toLength(panel.headerHeight);
        const minHeight = toLength(panel.minHeight);
        if (i === fillIndex) return minHeight;
        return Math.max(minHeight, toLength(panel.requestedHeight));
    });
    if (fillIndex < 0) return heights;

    const fixedTotal = heights.reduce((sum, height, i) => (i === fillIndex ? sum : sum + height), 0);
    const remaining = toLength(availableHeight) - fixedTotal;
    const fillMin = heights[fillIndex];
    if (remaining >= fillMin) {
        heights[fillIndex] = remaining;
        return heights;
    }
    let shortage = fillMin - remaining;
    for (let i = fillIndex - 1; i >= 0 && shortage > 0; i--) {
        if (!panels[i].open) continue;
        const shrink = Math.min(shortage, Math.max(0, heights[i] - toLength(panels[i].minHeight)));
        heights[i] -= shrink;
        shortage -= shrink;
    }
    return heights;
}

/**
 * 開いているパネルのスクロールする部分の高さを求める。
 * @param {Object} params - 引数
 * @param {number} params.panelHeight - パネルの表示の高さ
 * @param {number} params.chromeHeight - 見出し以外の固定の高さ
 * @param {number} params.scrollMinHeight - スクロールする部分の最小の高さ
 * @returns {number} `max(scrollMinHeight, panelHeight − chromeHeight)`
 */
export function resolveScrollHeight({ panelHeight, chromeHeight, scrollMinHeight }) {
    return Math.max(toLength(scrollMinHeight), toLength(panelHeight) - toLength(chromeHeight));
}

/**
 * 境目ごとに、ドラッグできるか（上下のパネルが両方開いているか）を求める。
 * @param {SidePanelLayoutInput[]|SidePanelState[]} panels - パネルの並び（上から。`open`だけを見る）
 * @returns {boolean[]} `i`番目＝`i`と`i+1`のパネルの間。長さは`panels.length − 1`（1枚以下なら空）
 */
export function resolveSplitterStates(panels) {
    const states = [];
    for (let i = 0; i + 1 < panels.length; i++) {
        states.push(Boolean(panels[i].open && panels[i + 1].open));
    }
    return states;
}

/**
 * 境目をドラッグしたときの上下のパネルの新しい高さを求める。上下の合計は保つ。
 * 移動量の計算では、y座標は負もありうるため`toLength`（負を0にする）を使わない。
 * @param {Object} params - 引数
 * @param {number} params.upperStartHeight - 上のパネルの引き始めの高さ
 * @param {number} params.lowerStartHeight - 下のパネルの引き始めの高さ
 * @param {number} params.startY - 押した位置のy（クライアント座標）
 * @param {number} params.currentY - 今の位置のy（クライアント座標）。移動量は`currentY − startY`をここで求める（どちらかが有限の数でなければ移動量0）
 * @param {number} params.upperMinHeight - 上のパネルの最小の高さ
 * @param {number} params.lowerMinHeight - 下のパネルの最小の高さ
 * @returns {{upperHeight: number, lowerHeight: number}} 上下の新しい高さ
 */
export function resolveSplitterDrag({ upperStartHeight, lowerStartHeight, startY, currentY, upperMinHeight, lowerMinHeight }) {
    const diff = (Number.isFinite(startY) && Number.isFinite(currentY)) ? currentY - startY : 0;
    const delta = Number.isFinite(diff) ? diff : 0;
    const upperStart = toLength(upperStartHeight);
    const total = upperStart + toLength(lowerStartHeight);
    const lowerBound = toLength(upperMinHeight);
    const upperBound = Math.max(lowerBound, total - toLength(lowerMinHeight));
    const upperHeight = Math.min(upperBound, Math.max(lowerBound, upperStart + delta));
    return { upperHeight, lowerHeight: total - upperHeight };
}

/**
 * `index`のパネルの`open`だけを反転した新しい配列を返す（`requestedHeight`はそのまま＝開き直すとたたむ前の配分に戻る）。
 * @param {SidePanelState[]} states - パネルごとの状態（書き換えない）
 * @param {number} index - 反転するパネルの番号（範囲の外なら写しを返す）
 * @returns {SidePanelState[]} 新しい配列
 */
export function togglePanelOpen(states, index) {
    return states.map((state, i) => (i === index ? { ...state, open: !state.open } : { ...state }));
}
