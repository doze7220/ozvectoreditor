/**
 * 責務：サウンドの画面の中央（`#sound-detail`）の、鳴らすボタン・状況の1行・選んでいる音のファイル名・種類・誤りの理由・覚え書きと、音が1つも無いときの案内のDOM表示を担う自己完結UI部品。
 */

/**
 * 種類ごとの表示の文字。`SoundPalette`の同じ表と揃える（パレットは何もimportしないため二重に持つ）。
 * @type {Readonly<Record<string, string>>}
 */
const KIND_LABELS = Object.freeze({ chip: 'CHIP', mp3: 'MP3', wav: 'WAV', se: '効果音', song: '曲' });

/** 表に無い種類の表示の文字。 */
const UNKNOWN_KIND_LABEL = '?';

/**
 * 状況の1行の文。キーは`SoundPlayView.status`の値。
 * @type {Readonly<Record<string, string>>}
 */
const STATUS_TEXTS = Object.freeze({ loading: '読み込み中…', unreadable: '音の中身を読み出せませんでした' });

/**
 * 値が変わったときだけ`textContent`を書く（調べの途中の描き直しで、選んだ文字の選択が外れないように）。
 * @param {HTMLElement} element 書く先
 * @param {string} text 文字
 * @returns {void}
 */
function writeText(element, text) {
    if (element.textContent !== text) {
        element.textContent = text;
    }
}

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

    /** @type {HTMLElement|null} 誤りの理由（`#sound-detail-error`） */
    #errorElement = null;

    /** @type {HTMLElement|null} 状況の1行（`#sound-play-status`） */
    #statusElement = null;

    /** @type {HTMLElement|null} スクロールする欄（`.sound-detail-scroll`） */
    #scrollElement = null;

    /** @type {HTMLButtonElement|null} 「1回鳴らす」（`#sound-play-once`） */
    #onceButton = null;

    /** @type {HTMLButtonElement|null} 「ループで流す」（`#sound-play-loop`） */
    #loopButton = null;

    /** @type {HTMLButtonElement|null} 「つなぎ目を聞く」（`#sound-play-seam`） */
    #seamButton = null;

    /** @type {string|null} 前に表示した音の識別子 */
    #selectedId = null;

    /**
     * ルート要素の中の要素を解決し、ボタンを配線する。1つでも欠けるときは警告して何も表示しない。
     * ボタンは、押した後に`Space`・`↑`・`↓`を取らないように、`blur()`してからコールバックを呼ぶ。
     * @param {HTMLElement|null} rootElement `#sound-detail`
     * @param {{onPlayOnce: () => void, onToggleLoop: () => void, onPlaySeam: () => void, onStop: () => void}} [actions] ボタンの操作
     */
    constructor(rootElement, actions = {}) {
        /**
         * ルート要素の中の要素を1つ解決する。
         * @param {string} selector セレクタ
         * @returns {HTMLElement|null} 見つからなければ`null`
         */
        const find = (selector) => rootElement?.querySelector(selector) ?? null;
        const elements = [
            '#sound-detail-empty', '#sound-detail-body', '#sound-detail-name', '#sound-detail-kind', '#sound-detail-memo',
            '#sound-detail-error', '#sound-play-status', '.sound-detail-scroll',
            '#sound-play-once', '#sound-play-loop', '#sound-play-seam', '#sound-play-stop'
        ].map(find);
        if (elements.some((element) => element === null)) {
            console.warn('SoundDetailView: 中央の表示の要素が見つかりません。配線しません。');
            return;
        }
        const [empty, body, name, kind, memo, error, status, scroll, once, loop, seam, stop] = elements;
        this.#emptyElement = empty;
        this.#bodyElement = body;
        this.#nameElement = name;
        this.#kindElement = kind;
        this.#memoElement = memo;
        this.#errorElement = error;
        this.#statusElement = status;
        this.#scrollElement = scroll;
        this.#onceButton = once;
        this.#loopButton = loop;
        this.#seamButton = seam;
        const { onPlayOnce, onToggleLoop, onPlaySeam, onStop } = actions;
        for (const [button, action] of [[once, onPlayOnce], [loop, onToggleLoop], [seam, onPlaySeam], [stop, onStop]]) {
            button.addEventListener('click', () => {
                button.blur();
                action();
            });
        }
    }

    /**
     * 表示を更新する。案内は、読み込み中でなく音が1つも無いときだけ出す。選んだ音が変わったら、スクロールを一番上へ戻す。
     * どのボタンが押せるか・何を出すかは`playView`に従い、ここでは決めない。
     * 「ループで流す」の押し込みは`.active`クラスで出し、`aria-pressed`は付けない。`InputTracker`・`CharacterInputTracker`の`keyup`は
     * `aria-pressed`のあるボタンでだけ`Space`の`click`を止めないので、付けると`Tab`でフォーカスして`Space`を押したときに、
     * キーの操作と`click`の2回が働く。
     * @param {{loading: boolean, sounds: Array<*>, selectedSound: ({id: string, name: string}|null)}} state `SoundLibrary.getState()`のうち3つ
     * @param {string|null} memo 選んでいる音の覚え書き（無ければ`null`）
     * @param {{buttons: {once: boolean, loop: boolean, seam: boolean}, isLoopPressed: boolean, displayKind: (string|null), errorReason: (string|null), status: ('loading'|'unreadable'|null)}} playView `resolveSoundPlayView`の結果
     * @returns {void}
     */
    render(state, memo, playView) {
        if (!this.#bodyElement || !state || !playView) {
            return;
        }
        this.#onceButton.disabled = !playView.buttons.once;
        this.#loopButton.disabled = !playView.buttons.loop;
        this.#seamButton.disabled = !playView.buttons.seam;
        this.#loopButton.classList.toggle('active', playView.isLoopPressed);
        writeText(this.#statusElement, playView.status === null ? '' : STATUS_TEXTS[playView.status]);

        this.#emptyElement.hidden = state.loading || state.sounds.length > 0;
        const sound = state.selectedSound;
        this.#bodyElement.hidden = !sound;
        writeText(this.#nameElement, sound ? sound.name : '');
        let kindLabel = '';
        if (sound) {
            kindLabel = Object.hasOwn(KIND_LABELS, playView.displayKind) ? KIND_LABELS[playView.displayKind] : UNKNOWN_KIND_LABEL;
        }
        writeText(this.#kindElement, kindLabel);
        const errorText = sound && playView.errorReason !== null ? playView.errorReason : '';
        writeText(this.#errorElement, errorText);
        this.#errorElement.hidden = errorText === '';
        const memoText = sound && typeof memo === 'string' ? memo : '';
        writeText(this.#memoElement, memoText);
        this.#memoElement.hidden = memoText === '';

        const selectedId = sound ? sound.id : null;
        if (selectedId !== this.#selectedId) {
            this.#selectedId = selectedId;
            this.#scrollElement.scrollTop = 0;
        }
    }
}
