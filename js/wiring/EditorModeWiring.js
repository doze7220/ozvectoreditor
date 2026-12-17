/**
 * 責務：モードの切り替えのボタン（`#editor-mode-switch`）の配線と、今のモードを画面へ出す1か所（`body`のクラス`is-character-mode`・ボタンの文字・`document.title`）を担う。
 * 切り替えの受理の判定・モードの名前と次のモード・タイトルの組み立ては`core/EditorModeRules`へ、今のモードの持ち主は`core/EditorModeState`へ委ねる。
 */
import { EDITOR_MODE, getEditorModeLabel, resolveNextEditorMode, resolveDocumentTitle } from '../core/EditorModeRules.js';

/**
 * `body`に付けるクラス。キャラクターエディタのときだけ付く。どの要素がどちらのモードの物かは`index.html`の`data-mode-only`・`data-mode-only-keep-size`とCSSの塊「モードごとの出し分け」が持つ。
 * このクラスを付け外しするのは本ファイルだけ。
 * @type {string}
 */
const CHARACTER_MODE_CLASS = 'is-character-mode';

/**
 * モードの切り替えの配線。
 *
 * - 生成のときに、今のモードで`body`のクラス・ボタンの文字・`document.title`を1回同期する。`EditorModeState`の初めの値はコンストラクタで受けるので通知が来ず、
 *   `onChange`だけでは、覚えていたモードがキャラクターエディタでもクラスが付かないため。`onChange`のときと同じ同期の関数（`#sync`）を呼ぶ。
 * - ボタンを押したとき：`blur()` の後、`switchTo(次のモード)`（切り替えの手順はここ1か所）。押せない間もボタンの見た目は変えない。
 * - `switchTo(mode)`：今のモードと同じ・知らないモード・注入の`canSwitch()`が偽なら何もしない → フォーカスが残る欄があれば`document.activeElement.blur()`
 *   （隠れた欄がキーを奪わないように）→ 注入の`leaveHandlers[今のモード]()`（今のモードを離れる処理）→ `setMode(mode)`。
 * - `document.title`を書くのは本ファイルだけ。名前は`titleSources[モード] = { getName, onChange }`で受け、今のモードの名前でタイトルを組み、
 *   どちらのモードの`onChange`でも（今のモードの物のときだけ）書き直す（隠れているモードの通知が、今のモードのタイトルを書き換えないため）。
 * - 公開メソッドは`switchTo`だけ（ボタン以外から切り替えるとき（パーツのダブルクリックでベクターエディタへ移る）に`main.js`が使う）。
 */
export class EditorModeWiring {
    /** @type {import('../core/EditorModeState.js').EditorModeState} */
    #editorModeState;

    /** @type {() => boolean} */
    #canSwitch;

    /** @type {Object<string, () => void>} */
    #leaveHandlers;

    /** @type {Object<string, {getName: () => (string|null), onChange: (callback: () => void) => void}>} */
    #titleSources;

    /** @type {HTMLElement|null} */
    #buttonElement;

    /**
     * @param {Object} deps 注入する依存
     * @param {import('../core/EditorModeState.js').EditorModeState} deps.editorModeState 今のモードの持ち主
     * @param {() => boolean} deps.canSwitch 今、モードを切り替えてよいかの照会（判定は`canSwitchEditorMode`。`main.js`は値を渡すだけ）
     * @param {{vector: () => void, character: () => void}} deps.leaveHandlers モードごとの、そのモードを離れる処理
     * @param {{vector: {getName: () => (string|null), onChange: (callback: () => void) => void}, character: {getName: () => (string|null), onChange: (callback: () => void) => void}}} deps.titleSources
     *     モードごとのタイトルの元。`getName`は開いている物の名前（読み込み中・無いときは`null`）、`onChange`はその名前が変わりうる通知の購読
     * @throws {Error} 依存が欠けている・関数でないとき
     */
    constructor({ editorModeState, canSwitch, leaveHandlers, titleSources } = {}) {
        if (!editorModeState || typeof canSwitch !== 'function') {
            throw new Error('EditorModeWiring: editorModeState・canSwitch は必須です');
        }
        for (const mode of Object.values(EDITOR_MODE)) {
            if (typeof leaveHandlers?.[mode] !== 'function') {
                throw new Error(`EditorModeWiring: leaveHandlers.${mode} は関数である必要があります`);
            }
            if (typeof titleSources?.[mode]?.getName !== 'function' || typeof titleSources[mode].onChange !== 'function') {
                throw new Error(`EditorModeWiring: titleSources.${mode} は getName・onChange（関数）を持つ必要があります`);
            }
        }
        this.#editorModeState = editorModeState;
        this.#canSwitch = canSwitch;
        this.#leaveHandlers = leaveHandlers;
        this.#titleSources = titleSources;
        this.#buttonElement = document.getElementById('editor-mode-switch');

        if (this.#buttonElement) {
            this.#buttonElement.addEventListener('click', () => this.#handleClick());
        } else {
            console.warn('EditorModeWiring: #editor-mode-switch が見つかりません。モードのボタンは配線しません。');
        }
        this.#editorModeState.onChange(() => this.#sync());
        for (const mode of Object.values(EDITOR_MODE)) {
            this.#titleSources[mode].onChange(() => {
                if (this.#editorModeState.getMode() === mode) {
                    this.#syncTitle();
                }
            });
        }

        this.#sync();
    }

    /**
     * モードを切り替える（ボタンの`click`と同じ手順。順は 受理 → 残るフォーカスを外す → 今のモードを離れる → `setMode`）。
     * 今のモードと同じ・知らないモード・`canSwitch()`が偽のときは何もせず`false`。
     * @param {string} mode 切り替え先（`EDITOR_MODE`の値）
     * @returns {boolean} 切り替えたとき`true`
     */
    switchTo(mode) {
        const current = this.#editorModeState.getMode();
        if (mode === current || !Object.values(EDITOR_MODE).includes(mode)) {
            return false;
        }
        if (!this.#canSwitch()) {
            return false;
        }
        const focused = document.activeElement;
        if (focused && focused !== document.body && typeof focused.blur === 'function') {
            focused.blur();
        }
        this.#leaveHandlers[current]();
        this.#editorModeState.setMode(mode);
        return true;
    }

    /**
     * ボタンが押されたときの処理（`blur()`の後、次のモードへ`switchTo`）。
     * @returns {void}
     */
    #handleClick() {
        this.#buttonElement.blur();
        this.switchTo(resolveNextEditorMode(this.#editorModeState.getMode()));
    }

    /**
     * 今のモードを画面へ出す（`body`のクラス・ボタンの文字・`document.title`）。生成のときの1回と`EditorModeState.onChange`から呼ぶ。
     * @returns {void}
     */
    #sync() {
        const mode = this.#editorModeState.getMode();
        document.body.classList.toggle(CHARACTER_MODE_CLASS, mode === EDITOR_MODE.CHARACTER);
        if (this.#buttonElement) {
            this.#buttonElement.textContent = getEditorModeLabel(mode);
        }
        this.#syncTitle();
    }

    /**
     * `document.title`を、今のモードの名前から組み直す。
     * @returns {void}
     */
    #syncTitle() {
        document.title = resolveDocumentTitle(this.#titleSources[this.#editorModeState.getMode()].getName());
    }
}
