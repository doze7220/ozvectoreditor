/**
 * 責務：音の一覧・選んでいる音・知らせの状態と、操作の受理、保存の手順（読み込んだ音を書く・削除・プロジェクトへの追いつき・プロジェクトの削除・全消去）を担う。
 * 判定は `SoundListRules` に任せ、DOM・保存先の実体・ファイルの読み取りを知らない（注入で受ける）。
 */
import {
    listProjectSounds,
    findSoundByName,
    resolveSoundAfterDelete,
    resolveSoundByArrow,
    resolveSelectionAfterImport,
    resolveSelectionAfterProjectChange
} from './SoundListRules.js';

/** @typedef {import('./SoundListRules.js').SoundSummary} SoundSummary */

/**
 * 保存先（`io/SoundStorage`）の口のうち、本クラスが使うもの。いずれも Promise を返す。
 * @typedef {Object} SoundLibraryStorage
 * @property {() => Promise<void>} open
 * @property {() => Promise<Array<*>>} getAllSummaries - 全部の音の軽い値（検証されていない）
 * @property {(summary: SoundSummary, content: (string|Blob)) => Promise<void>} putSound - 軽い値と中身を一度に書く
 * @property {(id: string) => Promise<({summary: SoundSummary, content: (string|Blob)}|null)>} getSoundWithContent - 軽い値と中身を一度に読む
 * @property {(ids: string[]) => Promise<void>} deleteSounds - 軽い値と中身を一度に消す
 */

/**
 * `handleFileStateChange` が受け取る状態（`canvasFileOperations.getState()` のうち使う値）。
 * @typedef {Object} SoundFileState
 * @property {boolean} loading - キャンバスの一覧の読み込み中か
 * @property {boolean} busy - 処理中か（ファイル操作の処理中を含む）
 * @property {boolean} canManage - キャンバスの管理ができるか（偽ならプロジェクトの識別子はその場限り）
 * @property {{id: string, name: string}|null} project - 開いているプロジェクト
 * @property {Array<{id: string, name: string}>} projects - プロジェクトの一覧（名前順）
 */

/**
 * 知らせ（最後に起きたもの1つ）。文言は表示側が持つ。
 *   - `imported`: 読み込みの結果（`importedCount` は差し替えを含む数）。
 *   - `deleteFailed`: 音を削除できなかった。
 *   - `projectSoundsDeleteFailed`: プロジェクトは削除したが、その中の音の記録を削除できなかった。
 *   - `savedDataEraseFailed`: 保存データの消去に失敗した。
 * @typedef {Object} SoundNotice
 * @property {'imported'|'deleteFailed'|'projectSoundsDeleteFailed'|'savedDataEraseFailed'} kind - 知らせの種類
 * @property {number} [importedCount] - 読み込んだ数（`imported` のみ）
 * @property {number} [replacedCount] - そのうち差し替えた数（`imported` のみ）
 */

/**
 * 一覧に出す音。
 * @typedef {Object} SoundListItem
 * @property {string} id - 音の識別子
 * @property {string} name - ファイル名
 * @property {import('../../common/core/SoundFileRules.js').SoundFileKind} kind - 種類
 * @property {number} revision - 中身を書くたびに1増える数
 */

/**
 * `getState()` の戻り値（毎回新しいオブジェクト）。
 * @typedef {Object} SoundLibraryState
 * @property {boolean} loading - 自分かキャンバスの一覧が読み込み中か
 * @property {boolean} busy - 自分が処理中か、ファイル操作の処理中か
 * @property {boolean} canSwitchProject - プロジェクトの切り替えを受理できるか（`switchProject` の受理と同じ1つの判定）
 * @property {Array<{id: string, name: string}>} projects - プロジェクトの一覧
 * @property {{id: string, name: string}|null} project - 開いているプロジェクト
 * @property {SoundListItem[]} sounds - 開いているプロジェクトの音（名前順）
 * @property {string|null} selectedId - 選んでいる音の識別子
 * @property {SoundListItem|null} selectedSound - 選んでいる音
 * @property {'unavailable'|null} issue - 保存できない状態か（自分の保存先が使えない、またはキャンバスの管理ができない）
 * @property {SoundNotice|null} notice - 知らせ
 * @property {boolean} erasing - 保存データの消去中か。全消去の間は一覧が残るので、鳴っている音を止める側はこれを見る
 */

/**
 * 新しい音の識別子を作る（`sound-<Date.now()の36進>-<Math.randomの36進8文字>`）。形式の知識は本関数に閉じる。
 * @returns {string}
 */
function createSoundId() {
    const randomPart = Math.random().toString(36).slice(2).padEnd(8, '0').slice(0, 8);
    return `sound-${Date.now().toString(36)}-${randomPart}`;
}

/**
 * 保存先から読んだ値が、一覧に出せる音の軽い値か。
 * @param {*} raw - 保存先から読んだ値
 * @returns {boolean}
 */
function isReadableSummary(raw) {
    return Boolean(raw)
        && typeof raw.id === 'string'
        && typeof raw.projectId === 'string'
        && typeof raw.name === 'string'
        && typeof raw.kind === 'string'
        && Number.isFinite(raw.revision);
}

/**
 * 音の一覧の持ち主。`SoundEditorSetup` が1つだけ生成する。
 *
 * ■ 持つ状態
 *   - 音の軽い値だけをメモリ `#sounds` に持つ。中身はメモリに持たず、`readContent` で1件ずつ読む。
 *   - プロジェクト・処理中は自分では決めない。`canvasFileOperations.onChange` のたびに
 *     `handleFileStateChange(canvasFileOperations.getState())` を呼んでもらい、控える。
 *   - 選択は保存しない。プロジェクトが変わったら外す（途中の `null` では外さない）。知らせは次の操作（読み込み・削除・プロジェクトの切り替え）と `beginErase` で消える。
 *
 * ■ 受理（操作を受け付ける判定は本クラスだけが持つ。呼ぶ側は `loading`・`busy` を見て断り直さない）
 *   - 選ぶ：読み込み中・処理中でなく、今の一覧にある。
 *   - 消す `requestDelete`：同上。受理できない間は確認を呼ばない。
 *   - プロジェクトの切り替え：読み込み中・処理中でなく、キャンバスの管理ができる（`#canAcceptProjectSwitch`）。
 *   - 読み込み `canImport`：読み込み中・処理中でない。保存先が使えないときも受理し、1件ごとに保存できない物になる。
 *   - `putSound`・`finishImport` は、呼ぶ側が処理中を借りている間に呼ばれるので、`busy` では断らない。
 *
 * ■ 保存の順序
 *   - 書き込み・削除は、保存先の完了を待ってから手元の一覧を直す（失敗したら前のまま）。
 *   - 削除は、確認の後 `await` を挟まずに `runExclusiveTask` を借り、その中で行う。
 *
 * ■ 読み込みの呼ぶ順
 *   `canImport()` → 処理中を借りる → 1件ずつ `putSound` → `finishImport`。`canImport` と借りる間に `await` を挟まない。
 *
 * ■ 保存データの消去
 *   - 受理は呼ぶ側（`SavedDataEraser`）が済ませる。`beginErase()` は断らない。直後に保存先の `clearAll()` を呼ぶこと（`await` を挟まない）。
 *
 * どの公開メソッドも reject しない。DOM に触れない。
 */
export class SoundLibrary {
    /** @type {SoundLibraryStorage} 保存先 */
    #storage;

    /** @type {(task: () => Promise<*>) => Promise<{accepted: boolean, value: *}>} 処理中を借りる口 */
    #runExclusiveTask;

    /** @type {(projectId: string) => Promise<boolean>} プロジェクトの切り替え */
    #requestSwitchProject;

    /** @type {() => void} 中の音の記録を消せなかったことを、削除の操作をした画面へ知らせる口 */
    #reportProjectSoundsDeleteFailed;

    /** @type {() => string} 識別子を作る関数 */
    #createId;

    /** @type {Map<string, SoundSummary>} 読めた音（識別子 → 軽い値） */
    #sounds = new Map();

    /** @type {Set<string>} プロジェクトの削除で消している途中の識別子（一覧から隠す） */
    #removingIds = new Set();

    /** @type {Array<{id: string, name: string}>} 控え：プロジェクトの一覧 */
    #projects = [];

    /** @type {string|null} 控え：開いているプロジェクトの識別子 */
    #projectId = null;

    /** @type {string|null} 最後に開いていたプロジェクト（`null` を除く。選択を外すかの比較に使う） */
    #lastProjectId = null;

    /** @type {boolean} 控え：キャンバスの一覧の読み込み中か（最初の通知が来るまで真） */
    #canvasLoading = true;

    /** @type {boolean} 控え：処理中か */
    #canvasBusy = false;

    /** @type {boolean} 控え：キャンバスの管理ができるか（読み込み中の値は使わない） */
    #canvasCanManage = true;

    /** @type {boolean} 自分の読み込み中か（`start()` の完了まで真） */
    #isLoading = true;

    /** @type {boolean} 自分の処理中か（プロジェクトの削除・消去） */
    #isBusy = false;

    /** @type {boolean} 保存データの消去中か */
    #isErasing = false;

    /** @type {'unavailable'|null} 自分の保存先の問題 */
    #issue = null;

    /** @type {SoundNotice|null} 知らせ */
    #notice = null;

    /** @type {string|null} 選んでいる音の識別子 */
    #selectedId = null;

    /** @type {Function[]} 変更通知のリスナー */
    #listeners = [];

    /**
     * @param {Object} deps - 注入する依存
     * @param {SoundLibraryStorage} deps.storage - 保存先
     * @param {(task: () => Promise<*>) => Promise<{accepted: boolean, value: *}>} deps.runExclusiveTask - 処理中を借りる口（`canvasFileOperations.runExclusiveTask`）
     * @param {(projectId: string) => Promise<boolean>} deps.switchProject - プロジェクトの切り替え（`canvasLibrary.switchProject`）
     * @param {() => void} deps.reportProjectSoundsDeleteFailed - プロジェクトの中の音の記録を消せなかったことを、削除の操作をした画面へ知らせる口
     *     （`canvasFileOperations.reportProjectSoundsDeleteFailed`）
     * @param {() => string} [deps.createId] - 識別子を作る関数
     */
    constructor({ storage, runExclusiveTask, switchProject, reportProjectSoundsDeleteFailed, createId = createSoundId }) {
        this.#storage = storage;
        this.#runExclusiveTask = runExclusiveTask;
        this.#requestSwitchProject = switchProject;
        this.#reportProjectSoundsDeleteFailed = reportProjectSoundsDeleteFailed;
        this.#createId = createId;
    }

    /**
     * 起動：保存先を開いて全部の音の軽い値を読む（中身は読まない）。
     * 開けない・読めないときは `issue` を `'unavailable'` にして一覧を空にする。どの場合も読み込みは終わる。rejectしない。
     * 一覧に出せない値は警告して飛ばす（保存先からは消さない）。
     * @returns {Promise<void>}
     */
    async start() {
        try {
            await this.#storage.open();
            const summaries = await this.#storage.getAllSummaries();
            for (const raw of summaries) {
                if (!isReadableSummary(raw)) {
                    console.warn('SoundLibrary: 読めない音の記録を一覧に出しません（保存先からは消しません）。');
                    continue;
                }
                const { id, projectId, name, kind, revision } = raw;
                this.#sounds.set(id, { id, projectId, name, kind, revision });
            }
        } catch (error) {
            console.warn('SoundLibrary: 音の保存先を読み込めませんでした。', error);
            this.#sounds.clear();
            this.#issue = 'unavailable';
        } finally {
            this.#isLoading = false;
            this.#notifyChange();
        }
    }

    /**
     * ファイル操作の状態の変化を受け取り、控えを更新して通知する。開いているプロジェクトが前と変わったら、選択と知らせを外す。
     * @param {SoundFileState} state - `canvasFileOperations.getState()`
     * @returns {void}
     */
    handleFileStateChange(state) {
        this.#canvasLoading = state.loading;
        this.#canvasBusy = state.busy;
        this.#canvasCanManage = state.canManage;
        this.#projects = state.projects.map((project) => ({ id: project.id, name: project.name }));
        this.#projectId = state.project ? state.project.id : null;
        if (this.#projectId !== null) {
            if (this.#lastProjectId !== null && this.#lastProjectId !== this.#projectId) {
                this.#selectedId = resolveSelectionAfterProjectChange(this.#lastProjectId, this.#projectId, this.#selectedId);
                this.#notice = null;
            }
            this.#lastProjectId = this.#projectId;
        }
        this.#notifyChange();
    }

    /**
     * 現在の状態を返す（毎回新しいオブジェクト）。
     * @returns {SoundLibraryState}
     */
    getState() {
        const sounds = this.#listSounds(this.#projectId).map(({ id, name, kind, revision }) => ({ id, name, kind, revision }));
        const selected = sounds.find((sound) => sound.id === this.#selectedId) ?? null;
        const project = this.#projects.find((candidate) => candidate.id === this.#projectId);
        return {
            loading: this.#isAnyLoading(),
            busy: this.#isAnyBusy(),
            canSwitchProject: this.#canAcceptProjectSwitch(),
            projects: this.#projects.map((candidate) => ({ id: candidate.id, name: candidate.name })),
            project: project ? { id: project.id, name: project.name } : null,
            sounds,
            selectedId: selected ? selected.id : null,
            selectedSound: selected ? { ...selected } : null,
            issue: this.#effectiveIssue(),
            notice: this.#notice,
            erasing: this.#isErasing
        };
    }

    /**
     * 状態の変化時に呼び出されるリスナーを登録する。
     * @param {Function} listener - 登録するリスナー（関数以外は無視する）
     * @returns {void}
     */
    onChange(listener) {
        if (typeof listener === 'function') {
            this.#listeners.push(listener);
        }
    }

    /**
     * 音を選ぶ。受理しない・今の一覧に無い・もう選んでいるときは何もしない。
     * @param {string} id - 音の識別子
     * @returns {boolean} 選択が変わったか
     */
    select(id) {
        if (!this.#canAcceptItemOperation(id) || id === this.#selectedId) {
            return false;
        }
        this.#selectedId = id;
        this.#notifyChange();
        return true;
    }

    /**
     * 選択を1つ上か下へ移す（移り方は `resolveSoundByArrow`）。
     * @param {-1|1} direction - `-1` は上、`1` は下
     * @returns {boolean} 選択が変わったか
     */
    moveSelection(direction) {
        const ids = this.#listSounds(this.#projectId).map((sound) => sound.id);
        const nextId = resolveSoundByArrow(ids, this.#selectedId, direction);
        return nextId === null ? false : this.select(nextId);
    }

    /**
     * 読み込みを受理できるか（読み込み中・処理中でない。保存できない状態でも受理する）。
     * @returns {boolean}
     */
    canImport() {
        return !this.#isAnyLoading() && !this.#isAnyBusy();
    }

    /**
     * 読み込んだ音を1件書く。同じプロジェクトに同じ名前の音があれば、同じ識別子・`revision + 1`・新しい名前で差し替える。
     * 処理中では断らない（呼ぶ側が処理中を借りている間に呼ぶため）。書けてから一覧を直す。rejectしない。
     * 読み込み中・消去中・保存できない状態・プロジェクトが決まっていないとき・書き込みの失敗は `failed`（前の音は残る）。
     * @param {Object} sound - 読み込んだ音
     * @param {string} sound.name - 拡張子まで含むファイル名
     * @param {import('../../common/core/SoundFileRules.js').SoundFileKind} sound.kind - 種類
     * @param {string|Blob} sound.content - 中身
     * @returns {Promise<{result: ('added'|'replaced'|'failed'), id: (string|null)}>} 結果と、書いた音の識別子（`failed` は `null`）
     */
    async putSound({ name, kind, content }) {
        this.#notice = null;
        const projectId = this.#projectId;
        if (this.#isAnyLoading() || this.#isErasing || this.#effectiveIssue() === 'unavailable' || projectId === null) {
            return { result: 'failed', id: null };
        }
        try {
            const existing = findSoundByName(this.#listSounds(projectId), name);
            const summary = {
                id: existing ? existing.id : this.#createId(),
                projectId,
                name,
                kind,
                revision: existing ? existing.revision + 1 : 1
            };
            await this.#storage.putSound({ ...summary }, content);
            this.#sounds.set(summary.id, summary);
            this.#notifyChange();
            return { result: existing ? 'replaced' : 'added', id: summary.id };
        } catch (error) {
            console.warn('SoundLibrary: 音を保存できませんでした。', error);
            return { result: 'failed', id: null };
        }
    }

    /**
     * 読み込みの終わりに、選択と知らせを決める。選んでいる音が無ければ、読み込んだ音のうち並びの最初を選ぶ。
     * 1件も読み込めていなければ知らせは出さない。処理中では断らない。消去中は何もしない。
     * 知らせの読み込んだ数は、ここで `importedIds` の数から求める（ほかで数えない）。
     * @param {Object} result - 読み込みの結果
     * @param {string[]} result.importedIds - 書けた音の識別子（`putSound` の `id`）
     * @param {number} result.replacedCount - そのうち差し替えた数
     * @returns {void}
     */
    finishImport({ importedIds, replacedCount }) {
        if (this.#isErasing) {
            return;
        }
        this.#selectedId = resolveSelectionAfterImport({
            ids: this.#listSounds(this.#projectId).map((sound) => sound.id),
            selectedId: this.#selectedId,
            importedIds
        });
        this.#notice = importedIds.length > 0
            ? { kind: 'imported', importedCount: importedIds.length, replacedCount }
            : null;
        this.#notifyChange();
    }

    /**
     * 確認を挟んで音を削除する。受理しないときは確認を呼ばない。「はい」なら `await` を挟まずに処理中を借りて消す。
     * 保存先から消えてから一覧と選択を直す。失敗したら一覧に残して知らせ `deleteFailed` を出す。rejectしない。
     * @param {string} id - 音の識別子
     * @param {(name: string) => boolean} confirmDelete - 名前を示して削除を確かめる（同期）
     * @returns {Promise<boolean>} 消したか
     */
    async requestDelete(id, confirmDelete) {
        if (!this.#canAcceptItemOperation(id)) {
            return false;
        }
        try {
            if (!confirmDelete(this.#sounds.get(id).name)) {
                return false;
            }
            /**
             * 処理中を借りている間に行う削除の手順。
             * @returns {Promise<boolean>} 消したか
             */
            const task = () => this.#deleteSound(id);
            const { accepted, value } = await this.#runExclusiveTask(task);
            return accepted && value === true;
        } catch (error) {
            console.warn('SoundLibrary: 音を削除する処理で予期しないエラーが発生しました。', error);
            return false;
        }
    }

    /**
     * プロジェクトを切り替える。受理は `#canAcceptProjectSwitch` の1か所。
     * 受理しない・知らないプロジェクト・今のプロジェクトのときは、注入の `switchProject` を呼ばない。
     * 一覧と選択は、切り替えの後の `handleFileStateChange` で変わる。rejectしない。
     * @param {string} projectId - 切り替え先のプロジェクトの識別子
     * @returns {Promise<boolean>} 切り替えたか
     */
    async switchProject(projectId) {
        if (!this.#canAcceptProjectSwitch()
            || projectId === this.#projectId
            || !this.#projects.some((project) => project.id === projectId)) {
            return false;
        }
        this.#notice = null;
        this.#notifyChange();
        try {
            return (await this.#requestSwitchProject(projectId)) === true;
        } catch (error) {
            console.warn('SoundLibrary: プロジェクトを切り替える処理で予期しないエラーが発生しました。', error);
            return false;
        }
    }

    /**
     * 音の中身を1件読む。`revision` と中身は保存先から一度に読んだ組。rejectしない。
     * @param {string} id - 音の識別子
     * @returns {Promise<({id: string, revision: number, kind: string, content: (string|Blob)}|null)>} 一覧に無い・読めないときは `null`
     */
    async readContent(id) {
        if (!this.#sounds.has(id) || this.#removingIds.has(id) || this.#isErasing) {
            return null;
        }
        try {
            const found = await this.#storage.getSoundWithContent(id);
            if (!found) {
                return null;
            }
            const { revision, kind } = found.summary;
            return { id, revision, kind, content: found.content };
        } catch (error) {
            console.warn('SoundLibrary: 音の中身を読めませんでした。', error);
            return null;
        }
    }

    /**
     * プロジェクトの中の音の数（プロジェクトの削除の確認の文に出す。一覧に見えている数と同じ）。
     * `deleteNodeWithSounds` が受理しない間（読み込み中・処理中）は `null`。
     * @param {string} projectId - プロジェクトの識別子
     * @returns {number|null}
     */
    countProjectSounds(projectId) {
        if (this.#isAnyLoading() || this.#isAnyBusy()) {
            return null;
        }
        return this.#listSounds(projectId).length;
    }

    /**
     * プロジェクトの削除と、その中の音の削除をまとめる。フォルダは `deleteNode` をそのまま呼ぶ。
     * プロジェクトは、消す音を先に求めて一覧から隠し、`deleteNode` が成功したときだけ音の記録を消す。
     * `deleteNode` が偽・例外なら元に戻す。音の記録を消せなかったら一覧に戻して知らせる（一番目のプロジェクトの物として残る）。
     * このとき、自分の知らせに加えて、注入の `reportProjectSoundsDeleteFailed` を1回だけ呼ぶ。
     * 読み込み中・処理中は `deleteNode` を呼ばずに `false`。
     * @param {string} nodeId - 削除するプロジェクト・フォルダの識別子
     * @param {(nodeId: string) => Promise<boolean>} deleteNode - ノードの削除（成否を返す）
     * @returns {Promise<boolean>} 削除したか（プロジェクトは、プロジェクトを消せたら `true`）
     */
    async deleteNodeWithSounds(nodeId, deleteNode) {
        if (!this.#projects.some((project) => project.id === nodeId)) {
            return deleteNode(nodeId);
        }
        if (this.#isAnyLoading() || this.#isAnyBusy()) {
            return false;
        }
        const ids = this.#listSounds(nodeId).map((sound) => sound.id);
        for (const id of ids) {
            this.#removingIds.add(id);
        }
        this.#notice = null;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            let deleted = false;
            try {
                deleted = (await deleteNode(nodeId)) === true;
            } catch (error) {
                console.warn('SoundLibrary: プロジェクトを削除できませんでした。', error);
            }
            if (deleted && ids.length > 0) {
                try {
                    await this.#storage.deleteSounds(ids);
                    for (const id of ids) {
                        this.#sounds.delete(id);
                    }
                } catch (error) {
                    console.warn('SoundLibrary: プロジェクトの中の音の記録を削除できませんでした。', error);
                    this.#notice = { kind: 'projectSoundsDeleteFailed' };
                    try {
                        this.#reportProjectSoundsDeleteFailed();
                    } catch (reportError) {
                        console.warn('SoundLibrary: 音の記録を削除できなかったことを知らせられませんでした。', reportError);
                    }
                }
            }
            return deleted;
        } finally {
            for (const id of ids) {
                this.#removingIds.delete(id);
            }
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * 保存データの消去を始める（同期。**断らない**。受理は呼ぶ側が済ませている）。処理中にし、選択と知らせを外して通知する。
     * 呼んだ直後（`await` を挟まずに）保存先の `clearAll()` を呼ぶこと。成功のときは読み込み直すまで消去中のまま。
     * @returns {void}
     */
    beginErase() {
        this.#isBusy = true;
        this.#isErasing = true;
        this.#selectedId = null;
        this.#notice = null;
        this.#notifyChange();
    }

    /**
     * 保存データの消去に失敗したときだけ呼ぶ。消去中でなければ何もしない。
     * 処理中を解き、`issue` を `'unavailable'`・知らせを `savedDataEraseFailed` にして通知する。
     * @returns {void}
     */
    failErase() {
        if (!this.#isErasing) {
            return;
        }
        this.#isErasing = false;
        this.#isBusy = false;
        this.#issue = 'unavailable';
        this.#notice = { kind: 'savedDataEraseFailed' };
        this.#notifyChange();
    }

    /**
     * 削除の本体（処理中を借りている間に呼ぶ）。
     * @param {string} id - 音の識別子
     * @returns {Promise<boolean>} 消したか
     */
    async #deleteSound(id) {
        const ids = this.#listSounds(this.#projectId).map((sound) => sound.id);
        this.#notice = null;
        this.#notifyChange();
        try {
            await this.#storage.deleteSounds([id]);
        } catch (error) {
            console.warn('SoundLibrary: 音の記録を削除できませんでした。', error);
            this.#notice = { kind: 'deleteFailed' };
            this.#notifyChange();
            return false;
        }
        this.#sounds.delete(id);
        if (this.#selectedId === id) {
            this.#selectedId = resolveSoundAfterDelete(ids, id);
        }
        this.#notifyChange();
        return true;
    }

    /**
     * プロジェクトの音を名前順で返す（消している途中の物を除く）。
     * @param {string|null} projectId - プロジェクトの識別子
     * @returns {SoundSummary[]}
     */
    #listSounds(projectId) {
        const visible = [...this.#sounds.values()].filter((sound) => !this.#removingIds.has(sound.id));
        return listProjectSounds(visible, this.#projects, projectId);
    }

    /**
     * 自分かキャンバスの一覧が読み込み中か。
     * @returns {boolean}
     */
    #isAnyLoading() {
        return this.#isLoading || this.#canvasLoading;
    }

    /**
     * 自分が処理中か、ファイル操作の処理中か。
     * @returns {boolean}
     */
    #isAnyBusy() {
        return this.#isBusy || this.#canvasBusy;
    }

    /**
     * 外へ見せる `issue`。キャンバスの管理ができないとき（読み込みの後）も `'unavailable'`（自分の `#issue` は書き換えない）。
     * @returns {'unavailable'|null}
     */
    #effectiveIssue() {
        return !this.#canvasLoading && !this.#canvasCanManage ? 'unavailable' : this.#issue;
    }

    /**
     * 1件の音への操作（選ぶ・消す）を受理できるか。
     * @param {string} id - 音の識別子
     * @returns {boolean}
     */
    #canAcceptItemOperation(id) {
        return !this.#isAnyLoading() && !this.#isAnyBusy()
            && this.#listSounds(this.#projectId).some((sound) => sound.id === id);
    }

    /**
     * プロジェクトの切り替えを受理できるか（唯一の判定）。自分の保存先の可否は見ない。
     * @returns {boolean}
     */
    #canAcceptProjectSwitch() {
        return !this.#isAnyLoading() && !this.#isAnyBusy() && this.#canvasCanManage;
    }

    /**
     * 登録されたすべてのリスナーに変更を通知する。リスナーの例外は1件ずつ捕捉して残りを続ける。
     * @returns {void}
     */
    #notifyChange() {
        for (const listener of this.#listeners) {
            try {
                listener();
            } catch (error) {
                console.warn('SoundLibrary: 変更通知のリスナーで例外が発生しました。', error);
            }
        }
    }
}
