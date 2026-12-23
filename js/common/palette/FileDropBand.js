/**
 * 責務：ファイルを引いている間の帯（#file-drop-band）の表示・隠すことと、その文言の表を持つ自己完結UI部品。
 * 出すかどうか・どの動作かの判定は持たない（呼ぶ側が決めて渡す）。
 */

/**
 * 帯の文言の表（このファイルだけに持つ）。
 * @type {{ importAction: string, openAction: string, note: string, characterAction: string, characterNote: string, soundAction: string, soundNote: string }}
 */
const BAND_TEXTS = {
    importAction: '離すと今のキャンバスへインポート',
    openAction: '離すと開く（Shift：今のキャンバスへインポート）',
    note: '画像は下絵に、フォルダは構成ごと読み込みます',
    characterAction: '離すと開く',
    characterNote: 'キャラクター・キャンバスのファイルとフォルダを読み込みます（画像は読みません）',
    soundAction: '離すと音を読み込む',
    soundNote: '音のファイル（.chip.json・.mp3・.wav）とフォルダを読み込みます'
};

/**
 * 引いている間の帯のDOM操作専任のUI部品。
 *
 * ■ 使い方：`show(mode)`で文言を入れて出し、`hide()`で隠す。出し入れの契機は`wiring/FileDropWiring`が決める。
 * ■ 要素（`#file-drop-band`・`#file-drop-band-action`・`#file-drop-band-note`）が欠けたとき：`console.warn`して何もしない部品になる。
 */
export class FileDropBand {
    /** @type {HTMLElement|null} */
    #band = null;
    /** @type {HTMLElement|null} */
    #action = null;
    /** @type {HTMLElement|null} */
    #note = null;

    /**
     * @param {HTMLElement|null} element 帯の`<div id="file-drop-band">`。子に`#file-drop-band-action`・`#file-drop-band-note`を持つ
     */
    constructor(element) {
        const action = element ? element.querySelector('#file-drop-band-action') : null;
        const note = element ? element.querySelector('#file-drop-band-note') : null;
        if (!element || !action || !note) {
            console.warn('FileDropBand: 帯の要素が見つからないため、ファイルを引いている間の帯を出しません。');
            return;
        }
        this.#band = element;
        this.#action = action;
        this.#note = note;
    }

    /**
     * 帯に文言を入れて出す。
     * @param {'open'|'import'|'character'|'sound'} mode 落としたときの動作。`'import'`のときだけ1行目が「今のキャンバスへインポート」、`'character'`のときは1行目・2行目ともキャラクターエディタ用、`'sound'`のときは1行目・2行目とも音の読み込み用の文言になる
     * @returns {void}
     */
    show(mode) {
        if (!this.#band) {
            return;
        }
        if (mode === 'character') {
            this.#action.textContent = BAND_TEXTS.characterAction;
            this.#note.textContent = BAND_TEXTS.characterNote;
        } else if (mode === 'sound') {
            this.#action.textContent = BAND_TEXTS.soundAction;
            this.#note.textContent = BAND_TEXTS.soundNote;
        } else {
            this.#action.textContent = mode === 'import' ? BAND_TEXTS.importAction : BAND_TEXTS.openAction;
            this.#note.textContent = BAND_TEXTS.note;
        }
        this.#band.hidden = false;
    }

    /**
     * 帯を隠す。
     * @returns {void}
     */
    hide() {
        if (!this.#band) {
            return;
        }
        this.#band.hidden = true;
    }
}
