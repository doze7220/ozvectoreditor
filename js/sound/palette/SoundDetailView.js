/**
 * 責務：サウンドの画面の中央（`#sound-detail`）の、選んでいる音のファイル名・種類・覚え書きと、音が1つも無いときの案内のDOM表示を担う自己完結UI部品。
 */

/**
 * 種類ごとの表示の文字。`SoundPalette`の同じ表と揃える（パレットは何もimportしないため二重に持つ）。
 * @type {Readonly<Record<string, string>>}
 */
const KIND_LABELS = Object.freeze({ chip: 'CHIP', mp3: 'MP3', wav: 'WAV' });

/** 表に無い種類の表示の文字。 */
const UNKNOWN_KIND_LABEL = '?';

/**
 * サウンドの画面の中央のDOM部品。名前・覚え書きは`textContent`だけで設定する（HTMLとして解釈しない。改行はCSSの`white-space: pre-wrap`で出す）。
 */
export class SoundDetailView {
    /** @type {HTMLElement|null} 音が1つも無いときの案内（`#sound-detail-empty`） */
    #emptyElement = null;

    /** @type {HTMLElement|null} 選んでいる音の欄（`#sound-detail-body`） */
    #bodyElement = null;

    /** @type {HTMLElement|null} ファイル名（`#sound-detail-name`） */
    #nameElement = null;

    /** @type {HTMLElement|null} 種類（`#sound-detail-kind`） */
    #kindElement = null;

    /** @type {HTMLElement|null} 覚え書き（`#sound-detail-memo`） */
    #memoElement = null;

    /**
     * ルート要素の中の要素を解決する。1つでも欠けるときは警告して何も表示しない。
     * @param {HTMLElement|null} rootElement `#sound-detail`
     */
    constructor(rootElement) {
        const empty = rootElement?.querySelector('#sound-detail-empty');
        const body = rootElement?.querySelector('#sound-detail-body');
        const name = rootElement?.querySelector('#sound-detail-name');
        const kind = rootElement?.querySelector('#sound-detail-kind');
        const memo = rootElement?.querySelector('#sound-detail-memo');
        if (!empty || !body || !name || !kind || !memo) {
            console.warn('SoundDetailView: 中央の表示の要素が見つかりません。配線しません。');
            return;
        }
        this.#emptyElement = empty;
        this.#bodyElement = body;
        this.#nameElement = name;
        this.#kindElement = kind;
        this.#memoElement = memo;
    }

    /**
     * 表示を更新する。案内は、読み込み中でなく音が1つも無いときだけ出す。
     * @param {{loading: boolean, sounds: Array<*>, selectedSound: ({name: string, kind: string}|null)}} state `SoundLibrary.getState()`のうち3つ
     * @param {string|null} memo 選んでいる音の覚え書き（無ければ`null`）
     * @returns {void}
     */
    render(state, memo) {
        if (!this.#bodyElement || !state) {
            return;
        }
        this.#emptyElement.hidden = state.loading || state.sounds.length > 0;
        const sound = state.selectedSound;
        this.#bodyElement.hidden = !sound;
        this.#nameElement.textContent = sound ? sound.name : '';
        let kindLabel = '';
        if (sound) {
            kindLabel = Object.hasOwn(KIND_LABELS, sound.kind) ? KIND_LABELS[sound.kind] : UNKNOWN_KIND_LABEL;
        }
        this.#kindElement.textContent = kindLabel;
        const memoText = sound && typeof memo === 'string' ? memo : '';
        this.#memoElement.textContent = memoText;
        this.#memoElement.hidden = memoText === '';
    }
}
