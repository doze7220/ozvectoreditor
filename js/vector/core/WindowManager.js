/**
 * 責務: `.float-window`要素群（`?dev`の確認用ウィンドウ`#window-dev-panel`だけ）の「ドラッグ移動」
 * 「アクティブ最前面化」「子要素からのイベント伝播遮断」を一元的に管理する。
 * VectorModel/InputTrackerが持つ状態には一切関与しない（DOM操作専任）。
 */

/**
 * `.float-window`要素のドラッグ移動・最前面化・イベント遮断を管理するクラス。
 * 管理するのは`.float-window`要素だけで、上端の2行（`#toolbar`）・ステータスバー・定規・左のツールバー（`#left-toolbar`）・
 * 右のパネルの列（`#side-panel-column`）は`.float-window`ではないので管理の対象外（ドラッグ移動・最前面化・イベント遮断をしない）。
 * それらとの重なりは`z-index`で決まり、フロートウィンドウ（10以上）はそれらの上へ動かせる。
 * 位置・表示状態は保存しない。動かせる範囲の制限もない。
 */
export class WindowManager {
    /**
     * @type {number} 最前面化のためのz-index採番カウンタ。mousedownの度に++してから書き込む。
     * 初期値は10。`index.html`の`.toolbar.is-menu-open`の`z-index`（1000000）は、この採番が届かない値として決めてある
     * （メニューを開いている間、上端の2行・プルダウン・覆いが`?dev`のウィンドウより手前に出る）。
     * @private
     */
    #currentMaxZIndex;

    /**
     * @type {HTMLElement|null} 現在ドラッグ中の`.float-window`要素。ドラッグ中でなければnull。
     * window単位のmousemoveはこのフィールドの有無でドラッグ中か否かを判定する
     * （mouseupは判定せず、常にこのフィールドをnullへ戻す）。
     * @private
     */
    #draggingWindow;

    /**
     * @type {number} ドラッグ開始時点のマウスX座標（clientX）。以後のdx計算の基準点。
     * @private
     */
    #dragStartMouseX;

    /**
     * @type {number} ドラッグ開始時点のマウスY座標（clientY）。以後のdy計算の基準点。
     * @private
     */
    #dragStartMouseY;

    /**
     * @type {number} ドラッグ開始時点の対象ウィンドウのleft座標（px）。dx加算の基準点。
     * @private
     */
    #dragStartLeft;

    /**
     * @type {number} ドラッグ開始時点の対象ウィンドウのtop座標（px）。dy加算の基準点。
     * @private
     */
    #dragStartTop;

    /**
     * DOM上に存在する`.float-window`要素を自動検知し、各要素へイベント遮断・最前面化・
     * ドラッグ開始の配線を行う。ドラッグ追従・解除はwindowレベルで1本だけ配線する
     * （マウスがウィンドウ外に外れても追従・解除が継続するようにするため）。
     * mouseupの取りこぼしに備え、windowの`blur`でもドラッグを解除する。
     * 動的に後から追加される`.float-window`の再検知（MutationObserver等）は行わない。
     * `hidden`で静的に置いたウィンドウ（`#window-dev-panel`。`?dev`のとき`VectorEditorSetup`が表示する）も起動時に配線される。
     * ドラッグ移動は表示中に位置を取得するので、表示に切り替えた後も働く。
     */
    constructor() {
        this.#currentMaxZIndex = 10;
        this.#draggingWindow = null;
        this.#dragStartMouseX = 0;
        this.#dragStartMouseY = 0;
        this.#dragStartLeft = 0;
        this.#dragStartTop = 0;

        const windowElements = document.querySelectorAll('.float-window');
        windowElements.forEach((windowEl) => this.#setupWindow(windowEl));

        window.addEventListener('mousemove', this.#handleWindowMouseMove.bind(this), true);
        window.addEventListener('mouseup', this.#handleWindowMouseUp.bind(this), true);
        window.addEventListener('blur', this.#endDrag.bind(this));
    }

    /**
     * 1つの`.float-window`要素に対し、イベント遮断・最前面化・ドラッグ開始の配線を行う。
     * mousedownリスナー1本で「イベント伝播遮断」と「最前面化（z-index更新）」の両方を担い、
     * click/mousemove/mouseupの3種は伝播遮断のみを担う。
     * `.window-header`が存在する場合のみ、そこへドラッグ開始用のmousedownリスナーを追加する。
     * @param {Element} windowEl 配線対象の`.float-window`要素
     * @private
     */
    #setupWindow(windowEl) {
        windowEl.addEventListener('mousedown', (event) => {
            event.stopPropagation();
            this.#currentMaxZIndex += 1;
            windowEl.style.zIndex = String(this.#currentMaxZIndex);
        });
        windowEl.addEventListener('click', (event) => event.stopPropagation());
        windowEl.addEventListener('mousemove', (event) => event.stopPropagation());
        windowEl.addEventListener('mouseup', (event) => event.stopPropagation());

        const header = windowEl.querySelector('.window-header');
        if (!header) {
            return;
        }

        header.addEventListener('mousedown', (event) => this.#startDrag(event, windowEl));
    }

    /**
     * `.window-header`上でのmousedownを受けてドラッグ状態を開始する。
     * `getBoundingClientRect()`で現在の表示位置を取得し、`style.right`を`'auto'`へ
     * クリアした上で`style.left`/`style.top`基準へ切り替える（`position: fixed`のため
     * 見た目上の位置は変化しない）。以後のマウス移動量(dx, dy)はこの開始時点の座標を
     * 基準に加算する。
     * @param {MouseEvent} event `.window-header`のmousedownイベント
     * @param {Element} windowEl ドラッグ対象の`.float-window`要素
     * @private
     */
    #startDrag(event, windowEl) {
        const rect = windowEl.getBoundingClientRect();

        windowEl.style.right = 'auto';
        windowEl.style.left = `${rect.left}px`;
        windowEl.style.top = `${rect.top}px`;

        this.#draggingWindow = windowEl;
        this.#dragStartMouseX = event.clientX;
        this.#dragStartMouseY = event.clientY;
        this.#dragStartLeft = rect.left;
        this.#dragStartTop = rect.top;
    }

    /**
     * window全体で1本だけ配線されるmousemoveハンドラ。ドラッグ中（`#draggingWindow`が
     * 非null）の場合のみ、ドラッグ開始時点からのマウス移動量(dx, dy)を開始時点の
     * left/topへ加算して対象ウィンドウの位置を更新する。ドラッグ中でなければ何もしない。
     * ただしmouseupを取りこぼした場合に備え、`event.buttons === 0`（どのボタンも押されて
     * いない）ならドラッグを解除して移動せずに戻る。
     * @param {MouseEvent} event windowのmousemoveイベント
     * @private
     */
    #handleWindowMouseMove(event) {
        if (!this.#draggingWindow) {
            return;
        }
        if (event.buttons === 0) {
            this.#endDrag();
            return;
        }

        const dx = event.clientX - this.#dragStartMouseX;
        const dy = event.clientY - this.#dragStartMouseY;

        this.#draggingWindow.style.left = `${this.#dragStartLeft + dx}px`;
        this.#draggingWindow.style.top = `${this.#dragStartTop + dy}px`;
    }

    /**
     * window全体で1本だけ配線されるmouseupハンドラ。`#draggingWindow`をnullへ戻し、
     * ドラッグ状態を終了する。ブラウザ外やタブ切り替え中に放されるなどでmouseupが届かない
     * 場合は、`blur`と`#handleWindowMouseMove`の`buttons`判定が解除を担う。
     * @private
     */
    #handleWindowMouseUp() {
        this.#endDrag();
    }

    /**
     * ドラッグ状態を終了する（`#draggingWindow`をnullへ戻す）。ドラッグ中でなくても安全に呼べる。
     * mouseup・windowの`blur`・`buttons === 0`のmousemoveから呼ばれる。
     * @private
     */
    #endDrag() {
        this.#draggingWindow = null;
    }
}
