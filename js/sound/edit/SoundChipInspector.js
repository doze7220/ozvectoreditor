/**
 * 責務: 開いているプロジェクトの `.chip.json` の種類と誤りを1件ずつ調べ、結果をページを開いている間だけ覚える。
 * 一覧の状態・中身の読み取り・エンジンの調べる口は注入で受け、DOM を知らない。
 */

/** @typedef {import('./SoundPlayRules.js').SoundInspection} SoundInspection */
/** @typedef {import('./SoundPlayRules.js').SoundPlayTarget} SoundPlayTarget */

/**
 * 一覧の状態（`SoundLibrary.getState()`）のうち、本クラスが使うもの。
 * @typedef {Object} SoundChipInspectorState
 * @property {boolean} loading - 一覧が読み込み中か
 * @property {boolean} erasing - 全消去中か
 * @property {SoundPlayTarget[]} sounds - 開いているプロジェクトの音（一覧の順）
 * @property {SoundPlayTarget|null} selectedSound - 選んでいる音
 */

/**
 * 覚える結果。`revision` は、調べた中身と一度に読んだ値（中身を取り出せなかったときは、調べ始めた一覧の値）。
 * @typedef {{revision: number, status: 'ok', chipKind: string}
 *   | {revision: number, status: 'error', reason: string}
 *   | {revision: number, status: 'unreadable'}
 *   | {revision: number, status: 'outdated'}} SoundInspectionRecord
 */

/**
 * `.chip.json` の種類と誤りの結果の持ち主。
 *
 * ■ 進め方
 *   - 1件ずつ調べる（前の1件が終わるまで次の中身を読まない）。1件ごとに今の状態を見て次を決める。
 *   - 順は、`request` された音（鳴らす要求が待っている音）→ 選んでいる音 → 一覧の順。
 *   - 働くのは `isActive()` が真で、一覧が読み込み中でも全消去中でもないときだけ。途中で離れたら、今の1件を終えて止まる。
 *     状態の変化は自分では知らないので、呼ぶ側がモードを開いたときと一覧が変わったときに `update()` を呼ぶ。
 *
 * ■ 結果と `revision`
 *   - 結果は `id` ごとに1つ。今の一覧の `revision` と違う結果は使わず、調べ直す。
 *   - 中身の `revision` が今の一覧より新しいときは、調べずに `'outdated'` と覚えて通知する（待っている要求は、
 *     受け取る側がこの結果で終える）。一覧が追いつくまでは調べ直さず、追いついたら調べ直す（このタブの差し替えが
 *     同じ番号になることがあるので、先に読んだ中身の結果を使い回さない）。別のタブの差し替えは、保存先の
 *     `revision` だけが進んでこのタブに通知が来ないため、通知を待たない。
 *   - 中身の `revision` が、調べ始めた一覧の値より古いときは `'unreadable'`（読み直しても変わらないので、繰り返さない）。
 *
 * ■ 自動では調べ直さない物
 *   - `'unreadable'` と `'outdated'` は自動では調べ直さない（同じ物を読み続けないため。`'outdated'` は一覧が
 *     追いついたときを除く）。一時的な失敗でページを開き直すまで鳴らせなくならないように、`request` で調べ直す。
 *
 * ■ 種類
 *   - データの `kind` は自分で読まず、`inspectChip` の `{ kind, error }` をそのまま使う（正しいかどうかと種類の
 *     決まりは、音のエンジンが持つ）。
 */
export class SoundChipInspector {
    /** @type {() => SoundChipInspectorState} 一覧の今の状態 */
    #getState;

    /** @type {() => boolean} 調べてよいモードか */
    #isActive;

    /** @type {(id: string) => Promise<({revision: number, content: string}|null)>} 中身を読む口（rejectしない） */
    #readContent;

    /** @type {(data: *) => Promise<{kind: (string|null), error: (string|null)}>} 種類と誤りを調べる口 */
    #inspectChip;

    /** @type {Map<string, SoundInspectionRecord>} 識別子ごとの結果 */
    #records = new Map();

    /** @type {string|null} 次に調べる音 */
    #requestedId = null;

    /** @type {Promise<void>|null} 調べている間の Promise */
    #running = null;

    /** @type {Function[]} 変更通知のリスナー */
    #listeners = [];

    /**
     * @param {Object} deps - 注入する依存
     * @param {() => SoundChipInspectorState} deps.getState - 一覧の今の状態（`soundLibrary.getState()`）
     * @param {() => boolean} deps.isActive - サウンドのモードか
     * @param {(id: string) => Promise<({revision: number, content: string}|null)>} deps.readContent - 中身を読む口（`soundLibrary.readContent`）
     * @param {(data: *) => Promise<{kind: (string|null), error: (string|null)}>} deps.inspectChip - 種類と誤りを調べる口
     */
    constructor({ getState, isActive, readContent, inspectChip }) {
        this.#getState = getState;
        this.#isActive = isActive;
        this.#readContent = readContent;
        this.#inspectChip = inspectChip;
    }

    /**
     * 調べる物があり、働ける条件なら、調べ始める（もう調べていれば、そのまま任せる）。rejectしない。
     * @returns {Promise<void>} 調べる物が無くなるか、働けなくなったら解決する
     */
    update() {
        if (this.#running === null) {
            this.#running = Promise.resolve().then(() => this.#run());
        }
        return this.#running;
    }

    /**
     * 音を調べた結果。
     * @param {SoundPlayTarget} sound - 一覧の音
     * @returns {SoundInspection} `.chip.json` でない・まだ・今の `revision` の結果でないときは `null`。
     *   `'outdated'` は、中身が一覧より新しい間だけ返す
     */
    getInspection(sound) {
        const record = sound.kind === 'chip' ? this.#records.get(sound.id) : undefined;
        if (!record) {
            return null;
        }
        if (record.status === 'outdated') {
            return record.revision > sound.revision ? { status: 'outdated' } : null;
        }
        if (record.revision !== sound.revision) {
            return null;
        }
        const { revision, ...inspection } = record;
        return inspection;
    }

    /**
     * その音を次に調べる。`'unreadable'`・`'outdated'` の結果は消して調べ直す（消したら通知する）。
     * @param {string} id - 音の識別子
     * @returns {void}
     */
    request(id) {
        this.#requestedId = id;
        const status = this.#records.get(id)?.status;
        if (status === 'unreadable' || status === 'outdated') {
            this.#records.delete(id);
            this.#notifyChange();
        }
        this.update();
    }

    /**
     * 1件の結果が決まるたび（と `request` で結果を消したとき）に呼ばれるリスナーを登録する。
     * @param {Function} listener - 登録するリスナー（関数以外は無視する）
     * @returns {void}
     */
    onChange(listener) {
        if (typeof listener === 'function') {
            this.#listeners.push(listener);
        }
    }

    /**
     * 調べる物が無くなるまで、1件ずつ調べる。
     * @returns {Promise<void>}
     */
    async #run() {
        try {
            for (let target = this.#pickNext(); target; target = this.#pickNext()) {
                await this.#inspect(target);
            }
        } catch (error) {
            console.warn('SoundChipInspector: 音を調べる処理で予期しないエラーが発生しました。', error);
        } finally {
            this.#running = null;
        }
    }

    /**
     * 次に調べる音を今の状態から決める。
     * @returns {SoundPlayTarget|null} 働けないか、調べる物が無ければ `null`
     */
    #pickNext() {
        if (!this.#isActive()) {
            return null;
        }
        const { loading, erasing, sounds, selectedSound } = this.#getState();
        if (loading || erasing) {
            return null;
        }
        const requested = sounds.find((sound) => sound.id === this.#requestedId);
        return [requested, selectedSound, ...sounds]
            .find((sound) => sound && sound.kind === 'chip' && this.getInspection(sound) === null) ?? null;
    }

    /**
     * 1件を調べ、結果が決まれば覚えて通知する。
     * @param {SoundPlayTarget} target - 調べ始めた時点の一覧の音
     * @returns {Promise<void>}
     */
    async #inspect(target) {
        const found = await this.#readContent(target.id);
        const { erasing, sounds } = this.#getState();
        const current = sounds.find((sound) => sound.id === target.id);
        if (!found) {
            if (current && !erasing && this.#isActive()) {
                this.#record(target.id, { revision: target.revision, status: 'unreadable' });
            }
            return;
        }
        const listRevision = current ? current.revision : target.revision;
        if (found.revision > listRevision) {
            this.#record(target.id, { revision: found.revision, status: 'outdated' });
        } else if (found.revision < target.revision) {
            this.#record(target.id, { revision: target.revision, status: 'unreadable' });
        } else if (found.revision === listRevision) {
            this.#record(target.id, { revision: found.revision, ...await this.#judge(found.content) });
        }
        // どれでもないのは、読んでいる間に差し替わったとき。覚えずに、次の回で読み直す。
    }

    /**
     * 中身の種類と誤りを調べる。
     * @param {string} content - `.chip.json` の中身
     * @returns {Promise<SoundInspection>}
     */
    async #judge(content) {
        let data;
        try {
            data = JSON.parse(content);
        } catch (error) {
            return { status: 'error', reason: `JSON として読めません: ${error.message}` };
        }
        try {
            const { kind, error } = await this.#inspectChip(data);
            return error === null ? { status: 'ok', chipKind: kind } : { status: 'error', reason: error };
        } catch (error) {
            console.warn('SoundChipInspector: 音のデータを調べられませんでした。', error);
            return { status: 'unreadable' };
        }
    }

    /**
     * 結果を覚えて通知する。
     * @param {string} id - 音の識別子
     * @param {SoundInspectionRecord} record - 結果
     * @returns {void}
     */
    #record(id, record) {
        this.#records.set(id, record);
        if (this.#requestedId === id) {
            this.#requestedId = null;
        }
        this.#notifyChange();
    }

    /**
     * 登録されたすべてのリスナーに通知する。リスナーの例外は1件ずつ捕捉して残りを続ける。
     * @returns {void}
     */
    #notifyChange() {
        for (const listener of this.#listeners) {
            try {
                listener();
            } catch (error) {
                console.warn('SoundChipInspector: 変更通知のリスナーで例外が発生しました。', error);
            }
        }
    }
}
