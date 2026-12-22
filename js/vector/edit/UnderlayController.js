/**
 * 責務: 開いているキャンバスの下絵の状態（どのキャンバスのものか・画像・位置・倍率・不透明度）の持ち主として、読み込み・合わせる・外す・キャンバスの切り替えでの読み直しと、ブラウザ内の保存先（注入）への読み書きの手順を担う。
 * DOMに触れず、操作モードを知らない。
 */
import {
    UNDERLAY_DEFAULTS,
    computeCenteredPlacement,
    isValidPlacement,
    resolvePositionInput,
    resolveScaleInput,
    resolveUnderlayDragPlacement,
    parseOpacityText,
    readUnderlayRecord,
    toUnderlayRecord,
    buildUnderlayFieldView,
    buildUnderlayDrawSource,
} from './UnderlayRules.js';

/**
 * 下絵の状態の持ち主。
 *
 * 持ち主: 下絵の状態は本クラスだけが持つ。描画・オプションバー・メニューは照会
 * （`getDrawSource`・`getFieldView`・`hasUnderlay`）だけを使い、変更は公開メソッド
 * （`loadImage`・`setPlacement`・`setPosition`・`setScale`・`setOpacity`・`remove`・`handleCanvasLibraryChange`と、
 * キャンバスの上で引く口`beginPlacementDrag`・`previewPlacementDrag`・`endPlacementDrag`）だけを通す。
 *
 * 位置・倍率を変える口は`setPlacement`の1つ。欄の`setPosition`・`setScale`も、キャンバスの上のドラッグ（`previewPlacementDrag`・`endPlacementDrag`）も、これを通す。
 *
 * 引いている間の保存: 引いている途中は`persist: false`で表示だけ変え、離したとき（`endPlacementDrag(false)`）に変わっていれば1回だけ覚える。
 * 取りやめ（`endPlacementDrag(true)`）は引き始めに戻して覚えない。下絵を置き換える・外す・キャンバスを切り替える・保存されていた下絵を当てると
 * 控え（`#placementDrag`）を消し、その回の追従・離す・取りやめは何もしない（消えた下絵・別のキャンバスの下絵へ書き込まないため）。
 *
 * 非同期の取り違えを防ぐ印（本クラスの中だけ）:
 * - `#canvasToken`: 開いているキャンバスが替わるたびに変わる。どの非同期の結果も、開始時と同じでなければ捨てる。
 * - `#stateVersion`: 利用者の操作で下絵を置き換える・外すたびに増える。保存されていた下絵の読み直しは、
 *   開始時の`#canvasToken`と`#stateVersion`が今も同じときだけ当てる（読み込み中に新しい画像を置いたら古い記録で上書きしない）。
 * - `#loadSeq`: 利用者の読み込みの通し番号。利用者の読み込みは、開始時の`#canvasToken`が同じで、自分が最後に始めた読み込みのときだけ当てる。
 *
 * 保存の順序: どの書き込みも`await storage.open()`の後に同期的に`storage`の口を呼ぶ。
 * `UnderlayStorage`は呼び出し時点でトランザクションを生成する（生成順に実行される）ので、書き込みは呼んだ順に反映される。
 * 記録は呼んだ時点で同期的に作る（その後の状態の変更に影響されない）。
 *
 * 消し方: 起動時の最初の一覧の通知で、一覧に無いキャンバスの記録を消す。以降は一覧から識別子が消えたとき（`handleCanvasLibraryChange`の差）に消す。
 *
 * 失敗の扱い: 書き込みの失敗は`console.warn`＋通知（`'underlaySaveFailed'`）。読み出し・デコード・消す処理の失敗は`console.warn`だけ（下絵なしで続ける）。
 * 画像の読み込みの失敗は`console.warn`＋通知（`'underlayReadFailed'`）で、今の下絵は残す。
 *
 * 触れないもの: 取り消し/やり直し（`HistoryManager`）・自動保存・未保存の印・作業データには触れない。
 *
 * 依存の制約: importは`UnderlayRules`だけ。保存先・デコード・画面の中心・表示・通知は注入で受け取る。
 * DOMに触れず、操作モードを知らない。`window`へ公開しない。
 */
export class UnderlayController {
    /** @type {string|null} 開いているキャンバスの識別子 */
    #canvasId = null;
    /** @type {import('./UnderlayRules.js').Underlay|null} 下絵の状態 */
    #underlay = null;
    /** @type {import('./UnderlayRules.js').UnderlayPlacement|null} キャンバスの上で引いている間の引き始めの位置・倍率の控え。引いていなければ`null` */
    #placementDrag = null;
    /** @type {Set<string>|null} 直前に知った一覧の識別子（起動時の掃除の前は`null`） */
    #knownCanvasIds = null;
    /** @type {number} キャンバスの切り替えのたびに増える印 */
    #canvasToken = 0;
    /** @type {number} 利用者の操作で下絵を置き換える・外すたびに増える印 */
    #stateVersion = 0;
    /** @type {number} 利用者の読み込みの通し番号 */
    #loadSeq = 0;
    /** @type {Array<() => void>} 変更通知のリスナー */
    #listeners = [];

    /**
     * @param {Object} deps - 注入する依存
     * @param {{open: () => Promise<void>, getRecord: (canvasId: string) => Promise<*>, putRecord: (record: *) => Promise<void>, deleteRecord: (canvasId: string) => Promise<void>, deleteRecordsExcept: (keepIds: string[]) => Promise<number>}} deps.storage - 下絵の保存先（`UnderlayStorage`）
     * @param {(blob: Blob) => Promise<{image: ImageBitmap, width: number, height: number}>} deps.decodeImage - 画像のデコード
     * @param {() => {x: number, y: number}} deps.getViewCenter - 今見ている画面の中心のワールド座標
     * @param {() => void} deps.showUnderlay - 下絵の表示を「表示」にする
     * @param {(kind: ('underlayReadFailed'|'underlaySaveFailed'|null)) => void} deps.reportNotice - 通知を出す・消す
     * @throws {Error} 保存先が無い、または他の依存が関数でないとき
     */
    constructor({ storage, decodeImage, getViewCenter, showUnderlay, reportNotice } = {}) {
        if (typeof storage !== 'object' || storage === null) {
            throw new Error('UnderlayController: storage が必要です');
        }
        if (typeof decodeImage !== 'function' || typeof getViewCenter !== 'function'
            || typeof showUnderlay !== 'function' || typeof reportNotice !== 'function') {
            throw new Error('UnderlayController: decodeImage・getViewCenter・showUnderlay・reportNotice は関数である必要があります');
        }
        this.storage = storage;
        this.decodeImage = decodeImage;
        this.getViewCenter = getViewCenter;
        this.showUnderlay = showUnderlay;
        this.reportNotice = reportNotice;
    }

    /**
     * キャンバス一覧の変更を受ける。`VectorEditorSetup`の`canvasLibrary.onChange`から呼ぶ。
     * 一覧から識別子が消えるのは削除の成功（プロジェクト・フォルダの中身ごとの削除で中のキャンバスがまとめて消える場合を含む）と、新規作成・開く（ファイル）の中止で新しい要約を除くとき（後者は下絵の記録を持たない）だけなので、
     * 一覧の差で下絵の記録を消す（`CanvasLibrary`を変えずに済ませるため）。
     * 起動時の最初の通知（`loading`が偽）では、一覧に無い識別子の記録をまとめて消す。
     * `canManage`が真でないとき（一覧がメモリ上の1枚だけ）は、ほかのキャンバスの下絵を消さないため掃除しない。
     * 開いているキャンバスが替わっていれば、そのキャンバスの下絵へ替える。
     * @param {{loading?: boolean, canManage?: boolean, openCanvasId?: (string|null), canvases?: Array<{id: string}>}|null|undefined} state - `CanvasLibrary.getState()`の形
     * @returns {void}
     */
    handleCanvasLibraryChange(state) {
        if (!state || state.loading || !Array.isArray(state.canvases)) {
            return;
        }
        const ids = state.canvases.map((canvas) => canvas.id);
        if (this.#knownCanvasIds === null) {
            this.#knownCanvasIds = new Set(ids);
            if (state.canManage === true) {
                void this.#runInBackground(() => this.storage.deleteRecordsExcept(ids));
            }
        } else {
            const current = new Set(ids);
            for (const id of this.#knownCanvasIds) {
                if (!current.has(id)) {
                    void this.#runInBackground(() => this.storage.deleteRecord(id));
                }
            }
            this.#knownCanvasIds = current;
        }
        const openId = typeof state.openCanvasId === 'string' ? state.openCanvasId : null;
        if (openId !== this.#canvasId) {
            this.#switchTo(openId);
        }
    }

    /**
     * 画像を下絵として読み込む（どの経路もここへ集まる）。今の下絵は置き換える。
     * 画面の中心に倍率100%・不透明度50%で置き、表示を「表示」にし、ブラウザ内に覚える。
     * デコードに失敗したら今の下絵を残して通知する。rejectしない。
     * @param {Blob} blob - 読み込む画像
     * @returns {Promise<boolean>} 下絵を置き換えたらtrue。開いているキャンバスが無い・失敗・古い読み込みはfalse
     */
    async loadImage(blob) {
        if (this.#canvasId === null) {
            return false;
        }
        this.reportNotice(null);
        const token = this.#canvasToken;
        const seq = ++this.#loadSeq;
        let decoded;
        try {
            decoded = await this.decodeImage(blob);
        } catch (error) {
            if (token === this.#canvasToken && seq === this.#loadSeq) {
                console.warn('UnderlayController: 画像を読み込めませんでした', error);
                this.reportNotice('underlayReadFailed');
            }
            return false;
        }
        if (token !== this.#canvasToken || seq !== this.#loadSeq) {
            return false;
        }
        const placement = computeCenteredPlacement(this.getViewCenter(), decoded.width, decoded.height);
        if (placement === null) {
            console.warn('UnderlayController: 下絵を置く位置を決められませんでした');
            this.reportNotice('underlayReadFailed');
            return false;
        }
        this.#placementDrag = null;
        this.#underlay = {
            blob,
            image: decoded.image,
            imageWidth: decoded.width,
            imageHeight: decoded.height,
            x: placement.x,
            y: placement.y,
            scale: placement.scale,
            opacity: UNDERLAY_DEFAULTS.opacity,
        };
        this.#stateVersion++;
        this.showUnderlay();
        this.#notifyChange();
        this.#persist();
        return true;
    }

    /**
     * 位置と倍率を変える唯一の口。欄の`setPosition`・`setScale`も、キャンバスの上のドラッグもここを通す。
     * 取り消し/やり直しには入れない。
     * `persist`が偽なら表示（と欄）だけ変え、保存先へ書かない（キャンバスの上で引いている途中）。欄の`setPosition`・`setScale`は省略（覚える）で呼ぶ。
     * @param {import('./UnderlayRules.js').UnderlayPlacement} placement - 新しい位置と倍率
     * @param {Object} [options] - 付帯の指定
     * @param {boolean} [options.persist=true] - 変えたらブラウザ内に覚えるか
     * @returns {boolean} 変えたらtrue。下絵が無い・値が受理できない・今と同じならfalse
     */
    setPlacement(placement, { persist = true } = {}) {
        if (this.#underlay === null || !isValidPlacement(placement)) {
            return false;
        }
        const underlay = this.#underlay;
        if (placement.x === underlay.x && placement.y === underlay.y && placement.scale === underlay.scale) {
            return false;
        }
        underlay.x = placement.x;
        underlay.y = placement.y;
        underlay.scale = placement.scale;
        this.#notifyChange();
        if (persist) {
            this.#persist();
        }
        return true;
    }

    /**
     * キャンバスの上で下絵を引き始める。今の位置・倍率を引き始めとして控える。
     * 呼び出し元は`VectorEditorSetup`から`InputTracker`へ注入する`beginUnderlayDrag`。取り消し/やり直しには入れない（`beginEdit`・`commitEdit`は呼ばない）。
     * @returns {boolean} 控えたらtrue。下絵が無ければfalse
     */
    beginPlacementDrag() {
        if (this.#underlay === null) {
            return false;
        }
        const { x, y, scale } = this.#underlay;
        this.#placementDrag = { x, y, scale };
        return true;
    }

    /**
     * 引いている途中の変化を、控えた引き始めから求めて映す（`setPlacement`を`persist: false`で通す。保存先へは書かない）。
     * 呼び出し元は注入の`previewUnderlayDrag`。取り消し/やり直しには入れない。
     * @param {import('../../common/core/UnderlayDragRules.js').UnderlayDragChange} change - 引いたときの変化
     * @returns {boolean} 変えたらtrue。控えが無い・変化が無効・今と同じならfalse
     */
    previewPlacementDrag(change) {
        if (this.#placementDrag === null || this.#underlay === null) {
            return false;
        }
        const placement = resolveUnderlayDragPlacement(this.#placementDrag, change);
        if (placement === null) {
            return false;
        }
        return this.setPlacement(placement, { persist: false });
    }

    /**
     * キャンバスの上で下絵を引き終える。控えは必ず消す。
     * 呼び出し元は注入の`endUnderlayDrag`。取り消し/やり直しには入れない。
     * @param {boolean} restore - 真なら引き始めに戻して覚えない（取りやめ）。偽なら変わっていれば1回だけ覚える（離した）
     * @returns {boolean} 控えがあり下絵も残っていたらtrue。控えが無い・下絵が無ければfalse
     */
    endPlacementDrag(restore) {
        const start = this.#placementDrag;
        if (start === null) {
            return false;
        }
        this.#placementDrag = null;
        const underlay = this.#underlay;
        if (underlay === null) {
            return false;
        }
        if (restore) {
            this.setPlacement(start, { persist: false });
            return true;
        }
        if (underlay.x !== start.x || underlay.y !== start.y || underlay.scale !== start.scale) {
            this.#persist();
        }
        return true;
    }

    /**
     * X・Yの欄の入力で位置を変える（`setPlacement`を通す）。
     * @param {string} axis - `POSITION_AXIS`の値
     * @param {string} text - 欄の文字列
     * @returns {boolean} 変えたらtrue。受け付けない・同じ値・下絵なしならfalse
     */
    setPosition(axis, text) {
        if (this.#underlay === null) {
            return false;
        }
        const placement = resolvePositionInput(axis, text, this.#underlay);
        return placement === null ? false : this.setPlacement(placement);
    }

    /**
     * 倍率の欄の入力で倍率を変える（`setPlacement`を通す。左上は動かさない）。
     * @param {string} text - 欄の文字列
     * @returns {boolean} 変えたらtrue。受け付けない・同じ値・下絵なしならfalse
     */
    setScale(text) {
        if (this.#underlay === null) {
            return false;
        }
        const placement = resolveScaleInput(text, this.#underlay);
        return placement === null ? false : this.setPlacement(placement);
    }

    /**
     * 不透明度の欄の入力で不透明度を変える。
     * @param {string} text - 欄の文字列
     * @returns {boolean} 変えたらtrue。受け付けない・同じ値・下絵なしならfalse
     */
    setOpacity(text) {
        if (this.#underlay === null) {
            return false;
        }
        const opacity = parseOpacityText(text);
        if (opacity === null || opacity === this.#underlay.opacity) {
            return false;
        }
        this.#underlay.opacity = opacity;
        this.#notifyChange();
        this.#persist();
        return true;
    }

    /**
     * 下絵を外し、保存した記録も消す。確かめない・取り消しできない。
     * @returns {boolean} 外したらtrue。下絵が無ければfalse
     */
    remove() {
        if (this.#underlay === null) {
            return false;
        }
        const id = this.#canvasId;
        this.#placementDrag = null;
        this.#underlay = null;
        this.#stateVersion++;
        this.#notifyChange();
        void this.#write(() => this.storage.deleteRecord(id));
        return true;
    }

    /**
     * 下絵があるか。
     * @returns {boolean} あればtrue
     */
    hasUnderlay() {
        return this.#underlay !== null;
    }

    /**
     * 欄に出す内容を返す。
     * @returns {import('./UnderlayRules.js').UnderlayFieldView} 欄に出す内容
     */
    getFieldView() {
        return buildUnderlayFieldView(this.#underlay);
    }

    /**
     * 描くための値を返す。
     * @returns {import('./UnderlayRules.js').UnderlayDrawSource|null} 描く値。下絵が無ければ`null`
     */
    getDrawSource() {
        return buildUnderlayDrawSource(this.#underlay);
    }

    /**
     * 変更通知のリスナーを足す。
     * @param {() => void} listener - 下絵の状態が変わったときに呼ぶ関数（関数以外は無視する）
     * @returns {void}
     */
    onChange(listener) {
        if (typeof listener === 'function') {
            this.#listeners.push(listener);
        }
    }

    /**
     * 開いているキャンバスを替え、そのキャンバスの保存された下絵を読み直す。
     * @param {string|null} canvasId - 新しく開いたキャンバスの識別子
     * @returns {void}
     */
    #switchTo(canvasId) {
        this.#canvasId = canvasId;
        this.#canvasToken++;
        this.#placementDrag = null;
        this.#underlay = null;
        this.#notifyChange();
        if (canvasId !== null) {
            void this.#loadStored(canvasId, this.#canvasToken, this.#stateVersion);
        }
    }

    /**
     * 保存されていた下絵を読み直して当てる。読み出し・デコードの失敗は`console.warn`だけ（下絵なしで続ける）。
     * 開始時の印が今と違うときは当てない。表示は変えず、保存もしない。
     * @param {string} canvasId - 読み直すキャンバスの識別子
     * @param {number} token - 開始時の`#canvasToken`
     * @param {number} version - 開始時の`#stateVersion`
     * @returns {Promise<void>}
     */
    async #loadStored(canvasId, token, version) {
        const isStale = () => token !== this.#canvasToken || version !== this.#stateVersion;
        let record;
        try {
            await this.storage.open();
            record = await this.storage.getRecord(canvasId);
        } catch (error) {
            console.warn('UnderlayController: 保存された下絵を読み出せませんでした', error);
            return;
        }
        if (isStale() || record === null || record === undefined) {
            return;
        }
        const stored = readUnderlayRecord(record, canvasId);
        if (stored === null) {
            console.warn('UnderlayController: 保存された下絵の記録が正しくありません');
            return;
        }
        let decoded;
        try {
            decoded = await this.decodeImage(stored.blob);
        } catch (error) {
            console.warn('UnderlayController: 保存された下絵の画像を読み込めませんでした', error);
            return;
        }
        if (isStale()) {
            return;
        }
        this.#placementDrag = null;
        this.#underlay = {
            blob: stored.blob,
            image: decoded.image,
            imageWidth: decoded.width,
            imageHeight: decoded.height,
            x: stored.x,
            y: stored.y,
            scale: stored.scale,
            opacity: stored.opacity,
        };
        this.#notifyChange();
    }

    /**
     * 今の下絵を記録にして書く（記録は呼んだ時点で同期的に作る）。
     * @returns {void}
     */
    #persist() {
        if (this.#underlay === null || this.#canvasId === null) {
            return;
        }
        const record = toUnderlayRecord(this.#canvasId, this.#underlay);
        void this.#write(() => this.storage.putRecord(record));
    }

    /**
     * 保存先への書き込みを行う。失敗は`console.warn`＋通知。rejectしない。
     * @param {() => Promise<*>} operate - `open`の後に呼ぶ書き込み
     * @returns {Promise<void>}
     */
    async #write(operate) {
        try {
            await this.storage.open();
            await operate();
        } catch (error) {
            console.warn('UnderlayController: 下絵をブラウザに保存できませんでした', error);
            this.reportNotice('underlaySaveFailed');
        }
    }

    /**
     * 保存先への裏の書き込み（起動時の掃除・キャンバスの削除に伴う削除）を行う。失敗は`console.warn`だけ。rejectしない。
     * @param {() => Promise<*>} operate - `open`の後に呼ぶ処理
     * @returns {Promise<void>}
     */
    async #runInBackground(operate) {
        try {
            await this.storage.open();
            await operate();
        } catch (error) {
            console.warn('UnderlayController: 下絵の記録を消せませんでした', error);
        }
    }

    /**
     * リスナーを順に呼ぶ。
     * @returns {void}
     */
    #notifyChange() {
        for (const listener of this.#listeners) {
            listener();
        }
    }
}
