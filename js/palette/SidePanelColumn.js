/**
 * 責務：右のパネルの列（`#side-panel-column`・`#character-side-panel-column`。インスタンスごとに1つの列）のDOMの取得・見出しと境目のイベントの通知・開閉と境目の可否のクラスの書き込み・スクロールする部分の高さの書き込み・生の実測値の読み取りを担う。
 * パネルの中身・高さの規則・折りたたみの状態は知らない。DOM操作と通知だけ（足し引き・判定をしない）。
 */

/**
 * 右のパネルの列の設定。
 * @typedef {Object} SidePanelColumnOptions
 * @property {(index: number) => void} onHeaderClick パネルの見出しが押されたとき呼ばれる（引数はパネルの番号。上から0始まり）
 * @property {(index: number, event: MouseEvent) => void} onSplitterPress 境目に`mousedown`したとき呼ばれる（引数は境目の番号。`i`番目＝`i`と`i+1`のパネルの間。`preventDefault()`は呼ばない）
 */

/**
 * パネル1つの生の実測値（px）。たたんでいるパネルも同じ4つを返す（使うかどうかは使う側が決める）。
 * @typedef {Object} SidePanelMeasureEntry
 * @property {number} headerHeight 見出しの`offsetHeight`
 * @property {number} panelHeight パネルの`offsetHeight`
 * @property {number} scrollHeight スクロールする部分の`offsetHeight`（たたんでいるパネルは`display: none`の中のため0）
 * @property {number} scrollMinHeight スクロールする部分の`parseFloat(getComputedStyle(…).minHeight)`の結果（`NaN`のこともある。そのまま返す）
 */

/**
 * 列の生の実測値（px）。
 * @typedef {Object} SidePanelMeasure
 * @property {number} columnHeight 列の`clientHeight`
 * @property {number[]} splitterHeights 各境目の`offsetHeight`
 * @property {SidePanelMeasureEntry[]} panels パネルごとの実測値（上から）
 */

/**
 * 右のパネルの列のDOMの部品。
 *
 * ■ 構成（`index.html`が持つDOM。この部品は作らない）
 * - 列`aside#side-panel-column`（キャラクターエディタの列`aside#character-side-panel-column`も同じ形で、`SidePanelColumn`をもう1つ作る）の直接の子は「パネル（`.side-panel`）・境目（`.side-panel-splitter`）・パネル…」の交互の並び（先頭と末尾はパネル。パネルは1枚以上）。
 * - パネルの直接の子は見出し`.side-panel-header`と中身`.side-panel-body`。中身の中に、縦にスクロールする部分`.side-panel-scroll`がちょうど1つある（最初の1つを使う）。
 * - たたんでいるパネルには`is-collapsed`のクラスを付ける（印と中身の非表示はCSSが描く）。上下のパネルが両方開いていない境目（ドラッグできない境目）には`is-disabled`のクラスを付ける。
 * - 見出し・境目は`button`にせず`div`にする（フォーカスを受けないため、`Space`・`Enter`・`Tab`の扱いが変わらない）。
 * - パネルを足す手順は`index.html`の`#side-panel-column`の直前のコメントにある（`#character-side-panel-column`も同じ）。本クラスは列の子の並びから読むので、パネルを足しても変えない。
 *
 * ■ 知らないこと
 * パネルの中身（`CanvasPalette`・`ItemListPanel`）・高さの規則（`core/SidePanelLayoutRules`）・開閉と覚えている高さの状態（`wiring/SidePanelWiring`）・
 * `VectorModel`・図形データ・操作モードを知らない。
 *
 * ■ 高さの決め方
 * 使う側はパネルの高さを直接書かず、スクロールする部分の高さだけを書く（`setScrollHeights`）。パネルは中身の高さ＝見出し以外の固定の高さ＋スクロールする部分で決まる。
 * このため見出し以外の固定の高さ（見出し・ボタンの段・知らせの欄など）は、パネルとスクロールする部分の実測の値の差でいつも正しく求まり、
 * 一覧のスクロールする部分の高さが計算の外で変わってスクロール位置が失われることも無い。
 *
 * 公開は`getPanelCount()`・`setOpenStates()`・`setSplitterStates()`・`measure()`・`setScrollHeights()`のみ。
 */
export class SidePanelColumn {
    /** @type {HTMLElement|null} 列の要素（欠けて配線できなかったときは`null`） */
    #column = null;

    /** @type {HTMLElement[]} パネルの要素（上から） */
    #panels = [];

    /** @type {HTMLElement[]} 境目の要素（上から。長さはパネルの数−1） */
    #splitters = [];

    /** @type {HTMLElement[]} 見出しの要素（パネルと同じ順） */
    #headers = [];

    /** @type {HTMLElement[]} スクロールする部分の要素（パネルと同じ順） */
    #scrolls = [];

    /** @type {(index: number) => void} */
    #onHeaderClick;

    /** @type {(index: number, event: MouseEvent) => void} */
    #onSplitterPress;

    /**
     * 要素を解決してイベントを配線する。要素が欠けていれば`console.warn`して配線しない（以後の公開メソッドは何もしない）。
     * @param {HTMLElement} columnElement 列のルート要素（`#side-panel-column`または`#character-side-panel-column`）
     * @param {SidePanelColumnOptions} options 設定
     * @throws {Error} `onHeaderClick`・`onSplitterPress`のいずれかが関数でないとき
     */
    constructor(columnElement, options) {
        if (!options || typeof options.onHeaderClick !== 'function') {
            throw new Error('SidePanelColumn: options.onHeaderClickは関数である必要があります。');
        }
        if (typeof options.onSplitterPress !== 'function') {
            throw new Error('SidePanelColumn: options.onSplitterPressは関数である必要があります。');
        }
        this.#onHeaderClick = options.onHeaderClick;
        this.#onSplitterPress = options.onSplitterPress;
        if (!this.#resolveElements(columnElement)) {
            console.warn('SidePanelColumn: 右のパネルの列の要素が見つからないため、配線しません。');
            return;
        }
        this.#attachEvents();
    }

    /**
     * 列の直接の子を順に見て、パネル・境目・見出し・スクロールする部分を解決する。すべてそろったときだけ控えを書く。
     * @param {HTMLElement} columnElement 列のルート要素
     * @returns {boolean} 構成がそろっていれば`true`
     */
    #resolveElements(columnElement) {
        if (!columnElement || !columnElement.children) {
            return false;
        }
        const children = Array.from(columnElement.children);
        if (children.length === 0 || children.length % 2 === 0) {
            return false;
        }
        const panels = [];
        const splitters = [];
        const headers = [];
        const scrolls = [];
        for (let i = 0; i < children.length; i++) {
            const child = children[i];
            if (i % 2 === 0) {
                if (!child.classList || !child.classList.contains('side-panel')) {
                    return false;
                }
                const header = Array.from(child.children).find((e) => e.classList.contains('side-panel-header'));
                const body = Array.from(child.children).find((e) => e.classList.contains('side-panel-body'));
                if (!header || !body) {
                    return false;
                }
                const scroll = body.querySelector('.side-panel-scroll');
                if (!scroll) {
                    return false;
                }
                panels.push(child);
                headers.push(header);
                scrolls.push(scroll);
            } else {
                if (!child.classList || !child.classList.contains('side-panel-splitter')) {
                    return false;
                }
                splitters.push(child);
            }
        }
        this.#column = columnElement;
        this.#panels = panels;
        this.#splitters = splitters;
        this.#headers = headers;
        this.#scrolls = scrolls;
        return true;
    }

    /**
     * 見出しの`click`と境目の`mousedown`を配線する（通知するだけ。`preventDefault()`は呼ばない）。
     * @returns {void}
     */
    #attachEvents() {
        this.#headers.forEach((header, index) => {
            header.addEventListener('click', () => {
                this.#onHeaderClick(index);
            });
        });
        this.#splitters.forEach((splitter, index) => {
            splitter.addEventListener('mousedown', (event) => {
                this.#onSplitterPress(index, event);
            });
        });
    }

    /**
     * パネルの数を返す。配線されていなければ0。
     * @returns {number} パネルの数
     */
    getPanelCount() {
        return this.#panels.length;
    }

    /**
     * 各パネルの`is-collapsed`のクラスを`!openFlags[i]`に合わせる。
     * @param {boolean[]} openFlags パネルごとに開いているか（上から）
     * @returns {void}
     */
    setOpenStates(openFlags) {
        this.#panels.forEach((panel, index) => {
            panel.classList.toggle('is-collapsed', !openFlags[index]);
        });
    }

    /**
     * 各境目の`is-disabled`のクラスを`!enabledFlags[i]`に合わせる。
     * @param {boolean[]} enabledFlags 境目ごとにドラッグできるか（上から）
     * @returns {void}
     */
    setSplitterStates(enabledFlags) {
        this.#splitters.forEach((splitter, index) => {
            splitter.classList.toggle('is-disabled', !enabledFlags[index]);
        });
    }

    /**
     * 生の実測値だけを返す（読むだけで書かない。足し引き・判定・`NaN`の置き換えをしない）。
     * 配線されていなければ`{ columnHeight: 0, splitterHeights: [], panels: [] }`。
     * @returns {SidePanelMeasure} 生の実測値
     */
    measure() {
        if (!this.#column) {
            return { columnHeight: 0, splitterHeights: [], panels: [] };
        }
        return {
            columnHeight: this.#column.clientHeight,
            splitterHeights: this.#splitters.map((splitter) => splitter.offsetHeight),
            panels: this.#panels.map((panel, index) => ({
                headerHeight: this.#headers[index].offsetHeight,
                panelHeight: panel.offsetHeight,
                scrollHeight: this.#scrolls[index].offsetHeight,
                scrollMinHeight: parseFloat(getComputedStyle(this.#scrolls[index]).minHeight),
            })),
        };
    }

    /**
     * 各パネルの`style.flex`を`'none'`にし（パネルの高さは中身で決まる）、
     * `heights[i]`が数のパネルはスクロールする部分の`style.flex`を`'none'`・`style.height`を`${heights[i]}px`にする（`null`のパネルはスクロールする部分に触れない）。
     * @param {Array<number|null>} heights パネルごとのスクロールする部分の高さ（px。たたんでいるパネルは`null`）
     * @returns {void}
     */
    setScrollHeights(heights) {
        this.#panels.forEach((panel, index) => {
            panel.style.flex = 'none';
            const height = heights[index];
            if (typeof height === 'number') {
                this.#scrolls[index].style.flex = 'none';
                this.#scrolls[index].style.height = `${height}px`;
            }
        });
    }
}
