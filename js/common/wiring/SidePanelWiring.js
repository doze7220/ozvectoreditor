/**
 * 責務：右のパネルの列の配線を担う。実測を規則へ渡して高さをUI部品へ渡し、見出しの折りたたみ・境目のドラッグを受けて一時的な状態（開閉・覚えている高さ）を更新する。
 * 判定・計算は`core/SidePanelLayoutRules`、DOMは`palette/SidePanelColumn`が持つ。状態は保存せず履歴にも入れない。
 * `wiring/DisplayWiring`・`wiring/ItemListWiring`と同じく、購読・DOMの取得・規則の結果の受け渡しと一時的な状態の保持を持つため、`core/`の規則にも、importを持たない`palette/`にも置けず、`main.js`は判定を持たないので、配線だけを持つ`wiring/`に置く。
 */
import { DragTracker } from '../core/DragTracker.js';
import {
    resolveAvailableHeight,
    resolveChromeHeight,
    resolvePanelMinHeight,
    resolvePanelHeights,
    resolveScrollHeight,
    resolveSplitterDrag,
    resolveSplitterStates,
    togglePanelOpen
} from '../core/SidePanelLayoutRules.js';
import { SidePanelColumn } from '../palette/SidePanelColumn.js';

/**
 * 境目のドラッグの控え（ドラッグ中だけ持つ。ドラッグ中でなければ`null`）。
 * @typedef {Object} SplitterDragMemo
 * @property {number} index 境目の番号（`i`番目＝`i`と`i+1`のパネルの間）
 * @property {number} startY 押した位置のy（クライアント座標）
 * @property {number} upperStartHeight 上のパネルの引き始めの高さ
 * @property {number} lowerStartHeight 下のパネルの引き始めの高さ
 * @property {number} upperMinHeight 上のパネルの最小の高さ
 * @property {number} lowerMinHeight 下のパネルの最小の高さ
 */

/**
 * 右のパネルの列の配線。
 *
 * 公開は、コンストラクタ・`relayout()`・`isDragging()`のみ。
 *
 * 保存しない・履歴に入れない一時的な状態（パネルごとの開閉と覚えている高さ）をここだけに持つ。
 * 作業データ・`VectorModel`・`HistoryManager`・`CanvasLibrary`・`DisplayState`・ブラウザの保存先には入れない。キャンバスの切り替えでは触れない。
 * 判定・計算は書かず、実測値を規則の関数へ渡してその結果をUI部品へ渡すだけにする。
 *
 * `Tab`での隠す/出すでは`relayout()`を呼ばない（`index.html`のCSSが`visibility: hidden`にするため、高さ・折りたたみ・スクロール位置はそのまま残る）。
 *
 * 行わないこと：パネルのドラッグでの移動・つなぎ替え、列の幅の変更（幅は`index.html`の`--item-list-width`の固定値）、利用者の操作としてのパネルの追加
 * （見出し・境目のイベントの入口は、見出しの`click`と境目の`mousedown`だけ）。
 *
 * `DragTracker`は各エディタの組み立てから注入せず、この配線が自分で1つ生成する。境目のドラッグはこの配線の中で閉じており、
 * `InputTracker`のドラッグ（キャンバスのパン等）や一覧の行のドラッグとセッションを共有する必要が無く、共有すると互いのセッションを取り合うため。
 */
export class SidePanelWiring {
    /** @type {SidePanelColumn} */
    #column;

    /** @type {DragTracker} */
    #dragTracker = new DragTracker((event) => ({ x: event.clientX, y: event.clientY }));

    /** @type {import('../core/SidePanelLayoutRules.js').SidePanelState[]} パネルごとの状態（上から） */
    #states = [];

    /** @type {import('../palette/SidePanelColumn.js').SidePanelMeasure} 最後の実測 */
    #lastMeasure = { columnHeight: 0, splitterHeights: [], panels: [] };

    /** @type {number[]} 最後の表示の高さ（パネルごと。上から） */
    #lastHeights = [];

    /** @type {SplitterDragMemo|null} 境目のドラッグの控え（ドラッグ中でなければ`null`） */
    #dragMemo = null;

    /**
     * 列のUI部品を生成し、起動時の実測で覚えている高さの初期値を決め、`window`の`resize`で`relayout()`し、1回`relayout()`する。
     * 覚えている高さの初期値は、各エディタの組み立てでの生成時（`canvasLibrary.start()`の前）のCSSだけの高さ。このとき知らせの欄は出ていない（`index.html`で`hidden`）。
     * 起動の後に知らせが出た場合は、パネルの高さは保ったまま一覧の部分が縮む。
     * @param {Object} deps
     * @param {HTMLElement} deps.columnElement 列のルート要素（`#side-panel-column`または`#character-side-panel-column`。列ごとに1つ作る）
     */
    constructor({ columnElement }) {
        this.#column = new SidePanelColumn(columnElement, {
            onHeaderClick: (index) => this.#handleHeaderClick(index),
            onSplitterPress: (index, event) => this.#handleSplitterPress(index, event)
        });
        // 起動時の実測：CSSだけの高さを覚えている高さの初期値にする（初期の配分はCSSの変数だけで決まり、ここは数値を持たない）
        const initial = this.#column.measure();
        this.#states = initial.panels.map((panel) => ({ open: true, requestedHeight: panel.panelHeight }));
        window.addEventListener('resize', () => this.relayout());
        this.relayout();
    }

    /**
     * 開閉・実測から、各パネルのスクロールする部分の高さと境目の可否を決めて書き直す。
     * パネルの数が状態の数と違う（配線されていない）ときは何もしない。
     * @returns {void}
     */
    relayout() {
        if (this.#column.getPanelCount() !== this.#states.length || this.#states.length === 0) {
            return;
        }
        this.#column.setOpenStates(this.#states.map((state) => state.open));
        const measure = this.#column.measure();
        this.#lastMeasure = measure;
        this.#applyLayout(measure);
    }

    /**
     * 境目のドラッグ（押下から離すまで）の最中かを返す。`KeyboardShortcuts`の`isDragging`の照会に使う。
     * `Esc`で中断できるドラッグ（`isCancelableDrag`）には含めない。
     * @returns {boolean}
     */
    isDragging() {
        return this.#dragTracker.isActive();
    }

    /**
     * 実測から規則でパネルごとの値を組む。
     * @param {import('../palette/SidePanelColumn.js').SidePanelMeasure} measure 生の実測値
     * @returns {{ availableHeight: number, panels: Array<{ headerHeight: number, minHeight: number, chromeHeight: number, panelHeight: number }> }}
     */
    #buildMeasured(measure) {
        const availableHeight = resolveAvailableHeight({
            columnHeight: measure.columnHeight,
            splitterHeights: measure.splitterHeights
        });
        const panels = measure.panels.map((entry) => {
            const chromeHeight = resolveChromeHeight({ panelHeight: entry.panelHeight, scrollHeight: entry.scrollHeight });
            return {
                headerHeight: entry.headerHeight,
                chromeHeight,
                panelHeight: entry.panelHeight,
                minHeight: resolvePanelMinHeight({ chromeHeight, scrollMinHeight: entry.scrollMinHeight })
            };
        });
        return { availableHeight, panels };
    }

    /**
     * 実測と状態から表示の高さを求め、UI部品へ書く。
     * @param {import('../palette/SidePanelColumn.js').SidePanelMeasure} measure 生の実測値
     * @returns {void}
     */
    #applyLayout(measure) {
        const { availableHeight, panels } = this.#buildMeasured(measure);
        const layoutInputs = panels.map((panel, index) => ({
            open: this.#states[index].open,
            headerHeight: panel.headerHeight,
            minHeight: panel.minHeight,
            requestedHeight: this.#states[index].requestedHeight
        }));
        const heights = resolvePanelHeights({ availableHeight, panels: layoutInputs });
        this.#lastHeights = heights;
        const scrollHeights = heights.map((height, index) => {
            if (!this.#states[index].open) {
                return null;
            }
            const panel = panels[index];
            const entry = measure.panels[index];
            return resolveScrollHeight({ panelHeight: height, chromeHeight: panel.chromeHeight, scrollMinHeight: entry.scrollMinHeight });
        });
        this.#column.setScrollHeights(scrollHeights);
        this.#column.setSplitterStates(resolveSplitterStates(layoutInputs));
    }

    /**
     * 見出しが押されたとき、開閉を反転して`relayout()`する。境目のドラッグ中は何もしない。
     * @param {number} index パネルの番号
     * @returns {void}
     */
    #handleHeaderClick(index) {
        if (this.isDragging()) {
            return;
        }
        this.#states = togglePanelOpen(this.#states, index);
        this.relayout();
    }

    /**
     * 境目に`mousedown`したとき、ドラッグを開始する。左ボタン以外・ドラッグ中・ドラッグできない境目なら何もしない。
     * `event.preventDefault()`を呼ぶのは、文字の選択とフォーカスの移動を起こさないため。
     * 境目のドラッグ中にキャンバスの上でほかのボタン（中ボタン等）を押したときの取り合いは止めない（通常の操作では起こりにくい）。
     * @param {number} index 境目の番号
     * @param {MouseEvent} event `mousedown`イベント
     * @returns {void}
     */
    #handleSplitterPress(index, event) {
        if (event.button !== 0 || this.isDragging()) {
            return;
        }
        if (!resolveSplitterStates(this.#states)[index]) {
            return;
        }
        event.preventDefault();
        this.relayout();
        const { panels } = this.#buildMeasured(this.#lastMeasure);
        this.#dragMemo = {
            index,
            startY: event.clientY,
            upperStartHeight: this.#lastHeights[index],
            lowerStartHeight: this.#lastHeights[index + 1],
            upperMinHeight: panels[index].minHeight,
            lowerMinHeight: panels[index + 1].minHeight
        };
        this.#dragTracker.clearSuppressedClick();
        this.#dragTracker.begin(event, {
            onMove: (moveEvent, screen) => this.#handleSplitterMove(screen),
            onEnd: () => {
                this.#dragMemo = null;
            },
            onCancel: () => {
                this.#dragMemo = null;
            }
        }, { threshold: 0 });
    }

    /**
     * 境目のドラッグ中の移動。上下のパネルの覚えている高さを置き換え、控えた実測で表示の高さを書き直す（実測し直さない）。
     * @param {{x: number, y: number}} screen 今の位置（クライアント座標）
     * @returns {void}
     */
    #handleSplitterMove(screen) {
        const memo = this.#dragMemo;
        if (memo === null) {
            return;
        }
        const result = resolveSplitterDrag({
            upperStartHeight: memo.upperStartHeight,
            lowerStartHeight: memo.lowerStartHeight,
            startY: memo.startY,
            currentY: screen.y,
            upperMinHeight: memo.upperMinHeight,
            lowerMinHeight: memo.lowerMinHeight
        });
        this.#states = this.#states.map((state, i) => {
            if (i === memo.index) {
                return { ...state, requestedHeight: result.upperHeight };
            }
            if (i === memo.index + 1) {
                return { ...state, requestedHeight: result.lowerHeight };
            }
            return state;
        });
        this.#applyLayout(this.#lastMeasure);
    }
}
