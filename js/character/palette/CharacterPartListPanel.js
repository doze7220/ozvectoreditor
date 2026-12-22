/**
 * 責務：キャラクターエディタの右の列の「パーツ」のパネル（`#character-part-panel`内の`#character-part-list`）の行の表示（差分の反映・目のアイコン・元のキャンバスが無い印）・スクロール・名前の欄の提供・アンカーの名前の知らせの表示を担う。
 * パーツ・選択・履歴・状態の持ち主には関与しない。DOM操作と通知だけ（表示の規則・選択の規則は持たない）。
 * フォルダ・鍵・三角・サムネイル・描き込む先・行のホバーは持たない（`ItemListPanel`と違い、パーツの行はこの部品が持つ項目だけ）。
 */

/**
 * アンカーの名前の知らせの文言を作る関数の表（`#character-anchor-notice`に出す）。キーは知らせの種類。
 * 二重に持つ：キー（知らせの種類）は`CharacterAnchorNameRules.CHARACTER_ANCHOR_NAME_PROBLEM`の値の写し。
 * 文言の中の決まりの説明（使える文字・長さ・`__proto__`は使えない）は`CharacterAnchorNameRules.isValidCharacterAnchorName`の写し。
 * このパネルは何もimportしないため写している。変えるときは両方をそろえること（キーが食い違うと、知らない種類として知らせが黙って隠れる）。
 * 長さの上限の数は文言に書き写さず、知らせの値の`maxLength`（`resolveCharacterAnchorRename`が結果に入れた物）を使う。
 * @type {Readonly<Record<string, (notice: CharacterAnchorNotice) => string>>}
 */
const CHARACTER_ANCHOR_NOTICE_MESSAGES = Object.freeze({
    characterAnchorNameInvalid: (notice) => `「${notice.name}」はアンカーの名前に使えません（半角の英字か_で始まり、半角の英数字と_だけの${notice.maxLength}文字以内。__proto__は使えません）。`,
    characterAnchorNameTaken: (notice) => `「${notice.name}」という名前のアンカーがすでにあります。`
});

/**
 * アンカーの名前の知らせ。`CharacterAnchorEditor.getCharacterAnchorNotice`の値と同じ形。
 * @typedef {Object} CharacterAnchorNotice
 * @property {string} kind 知らせの種類（`CHARACTER_ANCHOR_NOTICE_MESSAGES`のキー）
 * @property {string} name 受け付けなかった名前
 * @property {number} maxLength 名前の長さの上限
 */

/**
 * 一覧の1行の表示内容。
 * @typedef {Object} CharacterPartRowView
 * @property {string} id パーツ（`kind`が`'characterAnchor'`ならアンカー）の識別子
 * @property {'part'|'characterAnchor'} [kind] 行の種類（省くと`'part'`。`CharacterPartListRules`の見た目の写し）
 * @property {number} [indent] 字下げの幅（px。省くと0。`--row-indent`へ書く）
 * @property {string} name 表示する名前
 * @property {boolean} [selected] 選ばれているか（アンカーの行はアンカーの選択）
 * @property {boolean} [visible] 表示しているか（偽なら行に`item-hidden`・目に`is-off`。アンカーの行は読まない）
 * @property {boolean} [missing] 元のキャンバスが無いか（真なら名前の前に印`part-row-missing-mark`を出す。アンカーの行は読まない）
 */

/**
 * 一覧の見えている範囲の情報。
 * @typedef {Object} CharacterPartListViewport
 * @property {number} scrollTop スクロール位置（px）
 * @property {number} height 一覧の見えている高さ（`clientHeight`）
 * @property {number} rowHeight 1行の高さ（最初の行の`offsetHeight`。0行なら0）
 */

/**
 * 一覧の箱の位置と寸法（行のドラッグのドロップ位置・自動スクロールの計算用。クライアント座標px）。
 * @typedef {Object} CharacterPartListArea
 * @property {number} left 箱の左端
 * @property {number} right 箱の右端
 * @property {number} top 箱の上端
 * @property {number} height 見えている高さ（`clientHeight`）
 * @property {number} scrollTop スクロール位置
 * @property {number} maxScrollTop スクロールできる最大の位置（0以上）
 * @property {number} rowHeight 1行の高さ（行が無ければ0）
 */

/**
 * 行ごとの控え。
 * @typedef {Object} CharacterPartRowEntry
 * @property {HTMLDivElement} element 行の要素
 * @property {'part'|'characterAnchor'} kind 行の種類
 * @property {HTMLSpanElement|null} markElement 元のキャンバスが無い印の`<span class="part-row-missing-mark">`（アンカーの行は`null`）
 * @property {HTMLSpanElement} nameElement 名前の`<span class="item-row-name">`
 * @property {HTMLSpanElement|null} eyeElement 目の`<span class="item-row-state item-row-eye">`（アンカーの行は`null`）
 * @property {number} indent 表示中の字下げ（px）
 * @property {string|null} name 表示中の名前（`null`は未描画）
 * @property {boolean} selected 表示中の選択
 * @property {boolean} hidden 表示中の`item-hidden`と目の`is-off`
 * @property {boolean} missing 表示中の印の有無
 */

/**
 * 編集中の名前の欄の控え。
 * @typedef {Object} CharacterPartNameEdit
 * @property {string} id 編集中の行の識別子
 * @property {'part'|'characterAnchor'} kind 編集中の行の種類（確定をどちらの通知へ渡すかを決める）
 * @property {HTMLInputElement} input 名前の欄
 */

/**
 * コンストラクタの設定。
 * @typedef {Object} CharacterPartListPanelOptions
 * @property {() => void} onScroll 一覧がスクロールされたときに呼ばれる
 * @property {(id: string, event: MouseEvent, isEditingRow: boolean, isOnStateIcon: boolean) => void} onRowPress 行の上で`mousedown`されるたびに行の識別子・`MouseEvent`・その行が名前の編集中か・押したのが目のアイコンの上かで呼ばれる（名前の欄の中・修飾キー付き・左以外のボタンでも呼ぶ。`preventDefault()`しない）
 * @property {(id: string, icon: string, event: MouseEvent) => void} onStateIconClick 目のアイコンがクリックされたときに行の識別子・アイコンの種類（`data-state-icon`の値。`'visible'`）・`MouseEvent`で呼ばれる（アイコンの上で押して離したときだけ。このとき`onRowClick`は呼ばれない）
 * @property {(id: string, event: MouseEvent) => void} onRowClick 行がクリックされたときに行の識別子と`MouseEvent`で呼ばれる（行の無い所のクリックでは呼ばれない）
 * @property {(id: string, event: MouseEvent) => void} onNameEditRequest 名前の`<span>`がダブルクリックされたときに行の識別子と`MouseEvent`で呼ばれる
 * @property {(id: string, text: string) => void} onNameCommit パーツの行の名前の欄が確定されたときに行の識別子と欄の文字列で呼ばれる
 * @property {(id: string, event: MouseEvent) => void} onCharacterAnchorRowClick アンカーの行がクリックされたときにアンカーの識別子と`MouseEvent`で呼ばれる
 * @property {(id: string, event: MouseEvent) => void} onCharacterAnchorNameEditRequest アンカーの行の名前の`<span>`がダブルクリックされたときにアンカーの識別子と`MouseEvent`で呼ばれる
 * @property {(id: string, text: string) => void} onCharacterAnchorNameCommit アンカーの行の名前の欄が確定されたときにアンカーの識別子と欄の文字列で呼ばれる
 * @property {(key: string, isComposing: boolean) => ('commit'|'cancel'|null)} resolveNameEditKey 名前の欄のキーを確定・取りやめ・無関係（`null`）に対応づける規則
 */

/**
 * 「パーツ」の一覧のパネルのUI部品。importを持たず、パーツ・選択・履歴・`CharacterPartEditor`を参照しない。
 * 表示・選択・名前の整え方の規則も知らない（受け取るのは`views`の値だけで、選択集合の写しを持たない）。
 *
 * ■ 構成
 *   - ルート要素（`#character-part-panel`）の中の`#character-part-list`に、行（`<div class="item-row" data-part-id>`）を並べる。クラスは図形の一覧（`ItemListPanel`）と同じ`.item-list`・`.item-row`…で、見た目をそろえる。
 *   - 行は`<span class="part-row-missing-mark">`（元のキャンバスが無いときだけ出す。`title`で知らせる）・`<span class="item-row-name">`・`<span class="item-row-states">`（目`<span class="item-row-state item-row-eye" data-state-icon="visible">`だけ）。名前は`textContent`・`title`だけで書く。
 *   - アンカーの行（`kind`が`'characterAnchor'`）は`<div class="item-row character-anchor-row" data-character-anchor-id>`に、頭のアイコン`<span class="character-anchor-row-icon">`と名前`<span class="item-row-name">`だけ（目・印は無い）。字下げは`--row-indent`（`ItemListPanel`と同じ）。選ばれた行は`selected`（`getSelectedRowIds`にも入る）。`data-part-id`を持たないので、押す（`mousedown`）は`#findRowId`が行として扱わず行のドラッグが始まらない。クリック・ダブルクリックは`#findCharacterAnchorRowId`で引いて`onCharacterAnchorRowClick`・`onCharacterAnchorNameEditRequest`を呼び、名前の欄の確定は`onCharacterAnchorNameCommit`へ渡す。線（`showDropMark`）・薄く出す（`setDraggedRows`）はアンカーの行にも出る。同じ識別子で種類が変わったときだけ行を作り直す。
 *   - 隠れている行は`item-hidden`、目は`is-off`のクラスで書く（クラスの書き換えと押した通知だけ）。選ばれた行は`selected`。
 *   - `render`は差分だけをDOMへ反映する（行の要素は識別子ごとに持ち回る）。
 *
 * ■ アンカーの名前の知らせ
 *   - 一覧の次の`<p id="character-anchor-notice">`に`renderCharacterAnchorNotice`が書く（文言は`CHARACTER_ANCHOR_NOTICE_MESSAGES`。要素が無ければ何もしない）。
 *
 * ■ 行のドラッグの表示
 *   - `setDraggedRows`（行の`dragging`・一覧の`row-dragging`）・`showDropMark`（行の`drop-before`／`drop-after`）はクラスだけを書く。線はCSSの疑似要素で描き、`.item-list`の子に行以外の要素を足さない（`render`・`getSelectedRowIds`・`getViewport`が子＝行を前提にしているため）。
 *   - 行のドラッグの進行（`ItemListRowDrag`）が使う口（`setDraggedRows`・`showDropMark`・`getListArea`・`setScrollTop`）は`ItemListPanel`と同じ意味。
 *
 * ■ 名前の編集
 *   - 行に`<input>`を足して行う（名前の`<span>`の直後）。確定・取りやめの出口は`#finishNameEdit`の1つ。編集中の行の要素はDOMの中で動かさない。
 *   - パネル・行に`tabindex`を付けず、`mousedown`を`preventDefault()`しない（キャンバスの`mousedown`と同じく、数値の欄などのフォーカスが外れて確定するため。図形の一覧と同じ）。
 */
export class CharacterPartListPanel {
    /** @type {HTMLElement|null} スクロールする一覧の要素（配線済みのときのみ） */
    #list = null;
    /** @type {boolean} 要素がそろい、配線済みか */
    #wired = false;
    /** @type {() => void} */
    #onScroll;
    /** @type {(id: string, event: MouseEvent, isEditingRow: boolean, isOnStateIcon: boolean) => void} */
    #onRowPress;
    /** @type {(id: string, icon: string, event: MouseEvent) => void} */
    #onStateIconClick;
    /** @type {(id: string, event: MouseEvent) => void} */
    #onRowClick;
    /** @type {(id: string, event: MouseEvent) => void} */
    #onNameEditRequest;
    /** @type {(id: string, text: string) => void} */
    #onNameCommit;
    /** @type {(id: string, event: MouseEvent) => void} */
    #onCharacterAnchorRowClick;
    /** @type {(id: string, event: MouseEvent) => void} */
    #onCharacterAnchorNameEditRequest;
    /** @type {(id: string, text: string) => void} */
    #onCharacterAnchorNameCommit;
    /** @type {HTMLElement|null} アンカーの名前の知らせの要素（無ければ`null`） */
    #characterAnchorNoticeElement = null;
    /** @type {string} 知らせの要素に出している文言（出していなければ空文字列） */
    #characterAnchorNoticeText = '';
    /** @type {(key: string, isComposing: boolean) => ('commit'|'cancel'|null)} */
    #resolveNameEditKey;
    /** @type {Map<string, CharacterPartRowEntry>} 識別子→行の控え */
    #rows = new Map();
    /** @type {CharacterPartNameEdit|null} 編集中の名前の欄の控え（編集中でなければ`null`） */
    #editing = null;
    /** @type {boolean} 直近の`mousedown`が名前の欄の中で始まったか */
    #mouseDownInInput = false;
    /** @type {Element|null} 直近の`mousedown`で押したアイコンの要素（アイコンの上でなければ`null`） */
    #pressedStateIcon = null;
    /** @type {Set<string>} `dragging`を書いている行の識別子 */
    #draggedIds = new Set();
    /** @type {{id: string, edge: 'before'|'after'}|null} 線を出している行と側 */
    #dropMark = null;

    /**
     * 要素を解決してイベントを配線する。要素が欠ければ`console.warn`して配線しない（以後の公開メソッドは何もしない）。
     * @param {HTMLElement} rootElement パネルのルート要素（`#character-part-panel`）
     * @param {CharacterPartListPanelOptions} options 設定
     * @throws {Error} `onScroll`・`onRowPress`・`onStateIconClick`・`onRowClick`・`onNameEditRequest`・`onNameCommit`・`onCharacterAnchorRowClick`・`onCharacterAnchorNameEditRequest`・`onCharacterAnchorNameCommit`・`resolveNameEditKey`のいずれかが関数でないとき
     */
    constructor(rootElement, options) {
        const names = ['onScroll', 'onRowPress', 'onStateIconClick', 'onRowClick', 'onNameEditRequest', 'onNameCommit', 'onCharacterAnchorRowClick', 'onCharacterAnchorNameEditRequest', 'onCharacterAnchorNameCommit', 'resolveNameEditKey'];
        for (const name of names) {
            if (!options || typeof options[name] !== 'function') {
                throw new Error(`CharacterPartListPanel: options.${name}は関数である必要があります。`);
            }
        }
        this.#onScroll = options.onScroll;
        this.#onRowPress = options.onRowPress;
        this.#onStateIconClick = options.onStateIconClick;
        this.#onRowClick = options.onRowClick;
        this.#onNameEditRequest = options.onNameEditRequest;
        this.#onNameCommit = options.onNameCommit;
        this.#onCharacterAnchorRowClick = options.onCharacterAnchorRowClick;
        this.#onCharacterAnchorNameEditRequest = options.onCharacterAnchorNameEditRequest;
        this.#onCharacterAnchorNameCommit = options.onCharacterAnchorNameCommit;
        this.#resolveNameEditKey = options.resolveNameEditKey;

        const list = rootElement ? rootElement.querySelector('#character-part-list') : null;
        if (!list) {
            console.warn('CharacterPartListPanel: パーツの一覧の要素が見つからないため、配線しません。');
            return;
        }
        this.#list = list;
        this.#characterAnchorNoticeElement = rootElement.querySelector('#character-anchor-notice');
        list.addEventListener('scroll', () => this.#onScroll());
        // スクロールする箱はクリックでフォーカスを受けることがある。キー操作をキャンバス側に残すため自分で手放す
        list.addEventListener('focus', () => list.blur());
        // クリックはこの一覧へのイベント委譲。mousedownはpreventDefaultしない（キャンバスのmousedownと同じく、他の欄の確定を妨げない）
        // 名前の欄の中のクリック・ドラッグ（欄から文字を選ぶドラッグの終わりのclick）は行を押したことにしない
        list.addEventListener('mousedown', (event) => {
            this.#mouseDownInInput = this.#isInNameInput(event.target);
            const id = this.#findRowId(event);
            this.#pressedStateIcon = id !== null ? this.#findStateIcon(event.target) : null;
            if (id !== null) this.#onRowPress(id, event, this.#editing !== null && this.#editing.id === id, this.#pressedStateIcon !== null);
        });
        list.addEventListener('click', (event) => {
            const startedInInput = this.#mouseDownInInput;
            this.#mouseDownInInput = false;
            const pressedIcon = this.#pressedStateIcon;
            this.#pressedStateIcon = null;
            if (startedInInput || this.#isInNameInput(event.target)) return;
            const id = this.#findRowId(event);
            if (id === null) {
                const characterAnchorId = this.#findCharacterAnchorRowId(event);
                if (characterAnchorId !== null) this.#onCharacterAnchorRowClick(characterAnchorId, event);
                return;
            }
            // アイコンの上で押した・アイコンの上のclickは行のクリックにしない。押したアイコンと同じ要素の上のclickだけがアイコンのクリック
            const targetIcon = this.#findStateIcon(event.target);
            if (pressedIcon !== null || targetIcon !== null) {
                if (pressedIcon !== null && pressedIcon === targetIcon) {
                    event.preventDefault();
                    this.#onStateIconClick(id, targetIcon.dataset.stateIcon, event);
                }
                return;
            }
            this.#onRowClick(id, event);
        });
        list.addEventListener('dblclick', (event) => {
            const target = event.target;
            if (!target || typeof target.closest !== 'function' || !target.closest('.item-row-name')) return;
            const id = this.#findRowId(event);
            if (id !== null) {
                this.#onNameEditRequest(id, event);
                return;
            }
            const characterAnchorId = this.#findCharacterAnchorRowId(event);
            if (characterAnchorId !== null) this.#onCharacterAnchorNameEditRequest(characterAnchorId, event);
        });
        this.#wired = true;
    }

    /**
     * 行を差分で反映する。無くなった行を除き、足りない行を作り、変わった名前・選択・隠れ・印だけ書き、並びが違うときだけ並べ替える。
     * 行の要素は識別子ごとに持ち回り、作り直さない（ダブルクリックの2回のクリックの間に同期が走っても成り立つ）。
     * 編集中の名前の欄の`value`には触れない。
     * @param {CharacterPartRowView[]} views 表示する行（先頭＝いちばん上）
     * @returns {void}
     */
    render(views) {
        if (!this.#wired) return;
        const list = this.#list;

        const nextKinds = new Map(views.map((view) => [view.id, view.kind === 'characterAnchor' ? 'characterAnchor' : 'part']));
        for (const [id, entry] of this.#rows) {
            if (nextKinds.get(id) !== entry.kind) {
                // 編集中の行が無くなった：要素を除く前に控えを捨てる（除いたときのblurで確定させない）
                if (this.#editing && this.#editing.id === id) this.#editing = null;
                entry.element.remove();
                this.#rows.delete(id);
            }
        }

        for (const view of views) {
            const kind = nextKinds.get(view.id);
            let entry = this.#rows.get(view.id);
            if (!entry) {
                entry = kind === 'characterAnchor' ? this.#createCharacterAnchorRow(view.id) : this.#createRow(view.id);
                this.#rows.set(view.id, entry);
            }
            if (entry.name !== view.name) {
                entry.nameElement.textContent = view.name;
                entry.nameElement.title = view.name;
                entry.name = view.name;
            }
            const indent = typeof view.indent === 'number' ? view.indent : 0;
            if (entry.indent !== indent) {
                entry.element.style.setProperty('--row-indent', `${indent}px`);
                entry.indent = indent;
            }
            const selected = view.selected === true;
            if (entry.selected !== selected) {
                entry.element.classList.toggle('selected', selected);
                entry.selected = selected;
            }
            if (kind === 'characterAnchor') continue;
            const hidden = view.visible === false;
            if (entry.hidden !== hidden) {
                entry.element.classList.toggle('item-hidden', hidden);
                entry.eyeElement.classList.toggle('is-off', hidden);
                entry.hidden = hidden;
            }
            const missing = view.missing === true;
            if (entry.missing !== missing) {
                entry.markElement.hidden = !missing;
                entry.missing = missing;
            }
        }

        // 編集中の行の要素はDOMの中で動かさない（動かすとblurが起きて確定してしまう）
        const editingElement = this.#editing ? this.#rows.get(this.#editing.id).element : null;
        let cursor = list.firstChild;
        for (const view of views) {
            const element = this.#rows.get(view.id).element;
            if (element === cursor) {
                cursor = cursor.nextSibling;
            } else if (element === editingElement) {
                // 編集中の行を固定し、cursorから手前までの行を末尾へ移す（移した行は後で正しい位置に置かれる）
                while (cursor !== editingElement) {
                    const next = cursor.nextSibling;
                    list.appendChild(cursor);
                    cursor = next;
                }
                cursor = editingElement.nextSibling;
            } else {
                list.insertBefore(element, cursor);
            }
        }
    }

    /**
     * 表示中の選ばれた行（パーツの行とアンカーの行）の識別子を上から返す。使う側（`CharacterPartListWiring`の`sync`）が「選択が変わったか」を決める比較に使う。
     * @returns {string[]} `selected`の行の識別子（パーツの行は`data-part-id`、アンカーの行は`data-character-anchor-id`）
     */
    getSelectedRowIds() {
        if (!this.#wired) return [];
        const ids = [];
        for (const element of this.#list.children) {
            if (element.classList.contains('selected')) {
                ids.push(element.dataset.partId ?? element.dataset.characterAnchorId);
            }
        }
        return ids;
    }

    /**
     * アンカーの名前の知らせを書く。`notice`が`null`・知らない種類・要素が無いときは隠す（文言を空にする）。
     * @param {CharacterAnchorNotice|null} notice 知らせ
     * @returns {boolean} 表示（文言・隠れているか）が変わったとき真
     */
    renderCharacterAnchorNotice(notice) {
        const element = this.#characterAnchorNoticeElement;
        if (!this.#wired || !element) return false;
        const makeMessage = notice ? CHARACTER_ANCHOR_NOTICE_MESSAGES[notice.kind] : undefined;
        const text = typeof makeMessage === 'function' ? makeMessage(notice) : '';
        if (text === this.#characterAnchorNoticeText) return false;
        this.#characterAnchorNoticeText = text;
        element.textContent = text;
        element.hidden = text === '';
        return true;
    }

    /**
     * 動かしている行のクラスを書き換える（今までの分は消す）。一覧には`row-dragging`を付ける。空なら全部消す。一覧に無い行の識別子は飛ばす。
     * @param {string[]} ids 動かしている行の識別子
     * @returns {void}
     */
    setDraggedRows(ids) {
        if (!this.#wired) return;
        for (const id of this.#draggedIds) {
            const entry = this.#rows.get(id);
            if (entry) entry.element.classList.remove('dragging');
        }
        this.#draggedIds = new Set();
        for (const id of ids) {
            const entry = this.#rows.get(id);
            if (!entry) continue;
            entry.element.classList.add('dragging');
            this.#draggedIds.add(id);
        }
        this.#list.classList.toggle('row-dragging', this.#draggedIds.size > 0);
    }

    /**
     * 入る場所の線を出す行を切り替える（今までの線は消す）。`null`・一覧に無い行なら消すだけ。
     * @param {{id: string, edge: 'before'|'after'|'inside', indent?: number}|null} mark 線を出す行と側（`before`＝行の上端、`after`＝行の下端。パーツの行はフォルダでないので`inside`は来ない。`indent`は読まない）
     * @returns {void}
     */
    showDropMark(mark) {
        if (!this.#wired) return;
        if (this.#dropMark) {
            const previous = this.#rows.get(this.#dropMark.id);
            if (previous) previous.element.classList.remove('drop-before', 'drop-after');
            this.#dropMark = null;
        }
        if (!mark) return;
        const entry = this.#rows.get(mark.id);
        if (!entry) return;
        entry.element.classList.add(mark.edge === 'before' ? 'drop-before' : 'drop-after');
        this.#dropMark = { id: mark.id, edge: mark.edge === 'before' ? 'before' : 'after' };
    }

    /**
     * 一覧の箱の位置と寸法を返す（クライアント座標px）。
     * @returns {CharacterPartListArea} 配線されていなければ全て0
     */
    getListArea() {
        if (!this.#wired) {
            return { left: 0, right: 0, top: 0, height: 0, scrollTop: 0, maxScrollTop: 0, rowHeight: 0 };
        }
        const list = this.#list;
        const rect = list.getBoundingClientRect();
        const first = list.firstElementChild;
        return {
            left: rect.left,
            right: rect.right,
            top: rect.top,
            height: list.clientHeight,
            scrollTop: list.scrollTop,
            maxScrollTop: Math.max(0, list.scrollHeight - list.clientHeight),
            rowHeight: first ? first.offsetHeight : 0
        };
    }

    /**
     * 見えている範囲の情報を返す。
     * @returns {CharacterPartListViewport} スクロール位置・見えている高さ・1行の高さ
     */
    getViewport() {
        if (!this.#wired) return { scrollTop: 0, height: 0, rowHeight: 0 };
        const first = this.#list.firstElementChild;
        return {
            scrollTop: this.#list.scrollTop,
            height: this.#list.clientHeight,
            rowHeight: first ? first.offsetHeight : 0
        };
    }

    /**
     * スクロール位置を設定する。
     * @param {number} top 設定するスクロール位置（px）
     * @returns {void}
     */
    setScrollTop(top) {
        if (!this.#wired) return;
        this.#list.scrollTop = top;
    }

    /**
     * 行の名前を編集する欄を出し、全体を選んだ状態でフォーカスする。編集中なら先に確定する。行が無ければ何もしない。
     * 欄は`<input type="text">`で、`spellcheck`・`autocomplete`は切り、`maxlength`は付けない（長さの整えは使う側の規則）。
     * `Enter`・`Esc`以外のキー（`Tab`を含む）は`resolveNameEditKey`が`null`を返して扱わない。欄の`blur`で確定する（`onNameCommit`を呼ぶ）。
     * @param {string} id 行の識別子（パーツの行・アンカーの行のどちらでもよい。確定は行の種類で通知先が変わる）
     * @param {string} name 欄に入れる今の名前
     * @returns {void}
     */
    startNameEdit(id, name) {
        if (!this.#wired) return;
        this.#finishNameEdit(true);
        const entry = this.#rows.get(id);
        if (!entry) return;

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'item-row-name-input';
        input.spellcheck = false;
        input.autocomplete = 'off';
        input.value = name;
        input.addEventListener('keydown', (event) => {
            const action = this.#resolveNameEditKey(event.key, event.isComposing);
            if (action === null) return;
            // 欄を消すとフォーカスがbodyへ移り、同じkeydownがdocumentへ届いた時点でテキスト入力中でなくなり、Escが選択の解除を起こしてしまうため、伝播を止める
            event.preventDefault();
            event.stopPropagation();
            this.#finishNameEdit(action === 'commit');
        });
        input.addEventListener('blur', () => {
            if (this.#editing && this.#editing.input === input) this.#finishNameEdit(true);
        });
        entry.nameElement.hidden = true;
        entry.nameElement.after(input);
        this.#editing = { id, kind: entry.kind, input };
        input.focus();
        input.select();
    }

    /**
     * 編集中の名前の欄を、確定せずに捨てる（編集中でなければ何もしない）。
     * @returns {void}
     */
    cancelNameEdit() {
        this.#finishNameEdit(false);
    }

    /**
     * 名前の編集の唯一の出口。控えを先に`null`にし（欄を除いたときのblurで二重に確定しない）、欄を除いて`<span>`を戻す。
     * @param {boolean} shouldCommit 真なら欄の文字列で`onNameCommit`を呼ぶ
     * @returns {void}
     */
    #finishNameEdit(shouldCommit) {
        const editing = this.#editing;
        if (!editing) return;
        this.#editing = null;
        const text = editing.input.value;
        editing.input.remove();
        const entry = this.#rows.get(editing.id);
        if (entry) entry.nameElement.hidden = false;
        if (shouldCommit) {
            if (editing.kind === 'characterAnchor') this.#onCharacterAnchorNameCommit(editing.id, text);
            else this.#onNameCommit(editing.id, text);
        }
    }

    /**
     * イベントの対象が名前の欄の中かを返す。
     * @param {EventTarget|null} target イベントの対象
     * @returns {boolean} 名前の欄（`.item-row-name-input`）の中なら true
     */
    #isInNameInput(target) {
        return !!target && typeof target.closest === 'function' && !!target.closest('.item-row-name-input');
    }

    /**
     * イベントの対象が含まれる目のアイコンの要素を返す。
     * @param {EventTarget|null} target イベントの対象
     * @returns {Element|null} アイコン（`.item-row-state`）の要素（一覧の中に無ければ`null`）
     */
    #findStateIcon(target) {
        if (!target || typeof target.closest !== 'function') return null;
        const icon = target.closest('.item-row-state');
        return icon && this.#list.contains(icon) ? icon : null;
    }

    /**
     * イベントの対象が含まれる行の識別子を返す。
     * @param {MouseEvent} event マウスイベント
     * @returns {string|null} 行の識別子（行の無い所なら`null`）
     */
    #findRowId(event) {
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return null;
        const row = target.closest('.item-row');
        if (!row || !this.#list.contains(row)) return null;
        return row.dataset.partId ?? null;
    }

    /**
     * イベントの対象が含まれるアンカーの行の識別子を返す。
     * @param {MouseEvent} event マウスイベント
     * @returns {string|null} アンカーの識別子（アンカーの行の無い所なら`null`）
     */
    #findCharacterAnchorRowId(event) {
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return null;
        const row = target.closest('.item-row');
        if (!row || !this.#list.contains(row)) return null;
        return row.dataset.characterAnchorId ?? null;
    }

    /**
     * 1行の要素を作る（名前・選択等は未設定。`render`が書く）。
     * @param {string} id パーツの識別子
     * @returns {CharacterPartRowEntry} 行の控え
     */
    #createRow(id) {
        const element = document.createElement('div');
        element.className = 'item-row';
        element.dataset.partId = id;

        const markElement = document.createElement('span');
        markElement.className = 'part-row-missing-mark';
        markElement.title = '元のキャンバスが見つかりません';
        markElement.hidden = true;

        const nameElement = document.createElement('span');
        nameElement.className = 'item-row-name';

        // 目（行の末尾。値は`render`が書く）。その行だけの表示（Alt）は無い
        const eyeElement = document.createElement('span');
        eyeElement.className = 'item-row-state item-row-eye';
        eyeElement.dataset.stateIcon = 'visible';
        eyeElement.title = '表示/非表示';
        const statesElement = document.createElement('span');
        statesElement.className = 'item-row-states';
        statesElement.append(eyeElement);

        element.append(markElement, nameElement, statesElement);
        return {
            element,
            kind: 'part',
            markElement,
            nameElement,
            eyeElement,
            indent: 0,
            name: null,
            selected: false,
            hidden: false,
            missing: false
        };
    }

    /**
     * アンカーの1行の要素を作る（頭のアイコンと名前だけ。`data-part-id`は持たず`data-character-anchor-id`を持つ。名前・字下げ・選択は`render`が書く）。
     * @param {string} id アンカーの識別子
     * @returns {CharacterPartRowEntry} 行の控え（`markElement`・`eyeElement`は`null`）
     */
    #createCharacterAnchorRow(id) {
        const element = document.createElement('div');
        element.className = 'item-row character-anchor-row';
        element.dataset.characterAnchorId = id;

        const iconElement = document.createElement('span');
        iconElement.className = 'character-anchor-row-icon';

        const nameElement = document.createElement('span');
        nameElement.className = 'item-row-name';

        element.append(iconElement, nameElement);
        return {
            element,
            kind: 'characterAnchor',
            markElement: null,
            nameElement,
            eyeElement: null,
            indent: 0,
            name: null,
            selected: false,
            hidden: false,
            missing: false
        };
    }
}
