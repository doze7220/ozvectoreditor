/**
 * 責務：キャラクターの書き出していない変更の印の状態（書き出したときの名前と中身の控え）と、その保存先への読み書き・変更通知を担う。
 * 決め方・並べ方は `CharacterMarkRules`。DOM・保存先の実体を知らず（注入で受ける）、import は `CharacterMarkRules` だけ。
 */
import {
    toExportFingerprint,
    readExportedFingerprints,
    isCharacterUnexported,
    carryExportedFingerprint,
    listUnexportedCharacters
} from './CharacterMarkRules.js';

/**
 * 保存先（`io/CharacterStorage`）の口。
 * @typedef {Object} CharacterMarksStorageLike
 * @property {() => Promise<void>} open
 * @property {() => Promise<Object>} getExportedCharacterMarks
 * @property {(marks: Object) => Promise<void>} setExportedCharacterMarks
 */

/**
 * キャラクターの一覧（`CharacterLibrary`）の口（読むだけ）。
 * @typedef {Object} CharacterMarksLibraryLike
 * @property {() => Array<{id: string, name: string, document: Object}>} listDocuments
 * @property {(projectId: string) => Array<{id: string, name: string, document: Object}>} listProjectDocuments
 * @property {() => {projects: Array<{id: string, name: string}>}} getState
 */

/**
 * キャラクターの書き出していない変更の印の状態の持ち主。`CharacterEditorSetup` が1つだけ生成する。
 *
 * ■ 決め方
 *   - 書き出したときの「名前と中身の `parts`・`anchors`」の控え（指紋）と、今の名前と中身を比べ、違えば印（控えが無ければ印）。決め方と、履歴の識別ではなく中身で比べる理由は `CharacterMarkRules`。
 *   - 読み込み前（`start()` の終わりまで）は全部に印を出す。
 *
 * ■ 控えの置き場所
 *   - 保存先（`CharacterStorage`）の `meta` のキー `exportedCharacterMarks`（キャラクターの識別子 → 指紋）。全体を1つの値として置き換えて書く。データベースの版は上げない。
 *   - 保存データの消去（`CharacterStorage.clearAll`）では `meta` ごと消える。
 *
 * ■ 書き込みの失敗の扱い
 *   - 書き込み（`markExported`）は待たず、失敗は `console.warn` だけ（メモリの控えは残るので、そのタブの間は印が外れたまま。次に開いたときは印が戻りうる）。
 *   - 書き込みは前の書き込みの終わりの後に行う。読み込み（`start()`）の終わりより前の `markExported` は、メモリにだけ控え、保存先へは読み込みの終わりに保存先の控えと合わせて1回書く（読み込み前に書いて、保存先の控えを消さないため）。
 *   - 読み込みの失敗は `console.warn` で控え無しとして続ける（全部に印）。`start()` は reject しない。
 *
 * ■ 控えの絞り込み
 *   - 書くときは、今ある記録（`listDocuments`）と今回の記録の識別子だけに絞る（消したキャラクターの控えを残さないため）。
 *
 * ■ 自動の書き直し（`keepMarks`）
 *   - 利用者の操作ではない中身の書き直し（絵が無いパーツを後からつなぐ、など）の前後で、印の有無を変えない。呼ぶ側は `isLoaded()` が真のときだけ呼ぶ（読み終える前は何もせず `false`。つなぐ前の印の有無が分からないため）。
 *   - 手当ての仕方：指紋の比べ方は変えず、控えのほうを付け直す（`CharacterMarkRules.carryExportedFingerprint` の表）。
 *     指紋（名前と `parts`。`canvasId`・`canvasName` を含む）の比べ方を変えると、名前を変える・取り消して書き出した時点へ戻る、などの付く・外れる条件を全部確かめ直すことになり、
 *     `canvasId` を比べから外すと「名前は同じで別のキャンバスへつながった」ことを区別できなくなる。
 *   - `markExported` で付け直さない理由：書き直す前に印があったキャラクターの印まで外してしまうため（`keepMarks` は印があったときは控えを替えない）。
 *   - 書くときの控えの絞り込みはしない（一覧の読み込み中に呼ばれても、まだ一覧に無い記録の控えを消さないため）。
 *
 * 依存の制約:
 *   - import は `CharacterMarkRules` だけ。保存先・一覧は注入で受ける。DOM に触れない。
 */
export class CharacterExportMarks {
    /** @type {CharacterMarksStorageLike} */
    #storage;

    /** @type {CharacterMarksLibraryLike} */
    #characterLibrary;

    /**
     * 書き出したときの指紋（キャラクターの識別子 → 指紋）。
     * @type {Map<string, string>}
     */
    #fingerprints = new Map();

    /**
     * 控えを保存先から読み終えたか（失敗して控え無しで続けるときも真）。
     * @type {boolean}
     */
    #loaded = false;

    /**
     * 読み込み・書き込みの順を保つ鎖。
     * @type {Promise<void>}
     */
    #chain = Promise.resolve();

    /**
     * 読み込みの終わりより前に `markExported` があり、保存先へまだ書いていないか。
     * @type {boolean}
     */
    #hasUnwrittenMarks = false;

    /** @type {Function[]} */
    #listeners = [];

    /**
     * @param {Object} deps - 依存
     * @param {CharacterMarksStorageLike} deps.storage - 保存先
     * @param {CharacterMarksLibraryLike} deps.characterLibrary - キャラクターの一覧
     */
    constructor({ storage, characterLibrary }) {
        this.#storage = storage;
        this.#characterLibrary = characterLibrary;
    }

    /**
     * 控えを保存先から読み込む。読み終えたら通知する。失敗は `console.warn` で控え無しとして続ける。reject しない。
     * @returns {Promise<void>}
     */
    async start() {
        const loading = this.#chain.then(async () => {
            try {
                await this.#storage.open();
                const stored = readExportedFingerprints(await this.#storage.getExportedCharacterMarks());
                for (const [id, fingerprint] of stored) {
                    if (!this.#fingerprints.has(id)) {
                        this.#fingerprints.set(id, fingerprint);
                    }
                }
            } catch (error) {
                console.warn('CharacterExportMarks: 書き出した控えを読めませんでした。', error);
            }
            this.#loaded = true;
            if (this.#hasUnwrittenMarks) {
                this.#hasUnwrittenMarks = false;
                await this.#write(Object.fromEntries(this.#fingerprints));
            }
            this.#notifyChange();
        });
        this.#chain = loading;
        await loading;
    }

    /**
     * 印のあるキャラクターの識別子（全プロジェクト）。読み込み前は、一覧にある全部。
     * @returns {Set<string>}
     */
    listUnexportedIds() {
        const ids = new Set();
        for (const record of this.#characterLibrary.listDocuments()) {
            if (this.#isUnexported(record)) {
                ids.add(record.id);
            }
        }
        return ids;
    }

    /**
     * 消去の確認に並べる、印のあるキャラクター（プロジェクトの順 → キャラクターの名前順）。
     * @returns {import('./CharacterMarkRules.js').UnexportedCharacterItem[]}
     */
    listUnexportedCharacters() {
        return listUnexportedCharacters({
            projects: this.#characterLibrary.getState().projects,
            listProjectDocuments: (projectId) => this.#characterLibrary.listProjectDocuments(projectId),
            isUnexported: (record) => this.#isUnexported(record)
        });
    }

    /**
     * 書き出したキャラクターの控えを、押した時点の名前と中身で置き換えて、印を外す。
     * 控えは今ある記録（と今回の記録）の識別子だけに絞り、保存先へ全体を書く（待たない。失敗は `console.warn`）。通知する。
     * @param {Array<{id: string, name: string, document: Object}>} records - 書き出した記録（押した時点の物）
     * @returns {void}
     */
    markExported(records) {
        if (!Array.isArray(records) || records.length === 0) {
            return;
        }
        for (const record of records) {
            this.#fingerprints.set(record.id, toExportFingerprint({ name: record.name, document: record.document }));
        }
        const existing = new Set(this.#characterLibrary.listDocuments().map((entry) => entry.id));
        for (const record of records) {
            existing.add(record.id);
        }
        for (const id of [...this.#fingerprints.keys()]) {
            if (!existing.has(id)) {
                this.#fingerprints.delete(id);
            }
        }
        if (this.#loaded) {
            const snapshot = Object.fromEntries(this.#fingerprints);
            this.#chain = this.#chain.then(() => this.#write(snapshot));
        } else {
            this.#hasUnwrittenMarks = true;
        }
        this.#notifyChange();
    }

    /**
     * 控えを保存先から読み終えたか（失敗して控え無しで続けるときも真）。
     * @returns {boolean}
     */
    isLoaded() {
        return this.#loaded;
    }

    /**
     * 自動の書き直しの前後で、印の有無を変えないように控えを付け直す（決め方は `CharacterMarkRules.carryExportedFingerprint`）。
     * 読み終える前は何もせず `false`。控えを変えたら、保存先へ全体を書き（`markExported` と同じ鎖・待たない・失敗は `console.warn`）、通知する。
     * 控えの絞り込みはしない。
     * @param {Array<{id: string, name: string, before: Object, after: Object}>} changes - 書き直した記録（`before`・`after` は書き直しの前後の中身）
     * @returns {boolean} 控えを変えたか
     */
    keepMarks(changes) {
        if (!this.#loaded || !Array.isArray(changes)) {
            return false;
        }
        let changed = false;
        for (const change of changes) {
            const exported = this.#fingerprints.get(change.id);
            const next = carryExportedFingerprint({
                exported,
                before: toExportFingerprint({ name: change.name, document: change.before }),
                after: toExportFingerprint({ name: change.name, document: change.after })
            });
            if (next === exported) {
                continue;
            }
            if (next === undefined) {
                this.#fingerprints.delete(change.id);
            } else {
                this.#fingerprints.set(change.id, next);
            }
            changed = true;
        }
        if (!changed) {
            return false;
        }
        const snapshot = Object.fromEntries(this.#fingerprints);
        this.#chain = this.#chain.then(() => this.#write(snapshot));
        this.#notifyChange();
        return true;
    }

    /**
     * 状態の変化（控えの読み込みの終わり・書き出しの記録）時に呼ばれるリスナーを登録する。
     * @param {Function} listener - 登録するリスナー（関数以外は無視する）
     * @returns {void}
     */
    onChange(listener) {
        if (typeof listener === 'function') {
            this.#listeners.push(listener);
        }
    }

    /**
     * 控え全体を保存先へ書く。失敗は `console.warn` だけ（reject しない）。
     * @param {Object} snapshot - キャラクターの識別子 → 指紋
     * @returns {Promise<void>}
     */
    async #write(snapshot) {
        try {
            await this.#storage.setExportedCharacterMarks(snapshot);
        } catch (error) {
            console.warn('CharacterExportMarks: 書き出した控えを保存できませんでした。', error);
        }
    }

    /**
     * 記録に印を付けるか。
     * @param {{id: string, name: string, document: Object}} record - 記録
     * @returns {boolean}
     */
    #isUnexported(record) {
        return isCharacterUnexported({ record, fingerprints: this.#fingerprints, loaded: this.#loaded });
    }

    /**
     * 登録されたリスナーへ通知する。例外は1件ずつ捕まえて `console.warn` する。
     * @returns {void}
     */
    #notifyChange() {
        for (const listener of this.#listeners) {
            try {
                listener();
            } catch (error) {
                console.warn('CharacterExportMarks: 変更通知のリスナーで例外が発生しました。', error);
            }
        }
    }
}
