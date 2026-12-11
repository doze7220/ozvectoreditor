/**
 * 責務: ドラッグ＆ドロップで落としたファイル・フォルダを読み込む手順（確認 → フォルダを読む → 計画 → フォルダを作る・合わせる → 読む → 名前のぶつかり →
 * 作る・上書きする・インポートする → 最後の1つを開く → 下絵 → 一覧）を担う。DOM に触れない。受理・処理中は持たない（edit/CanvasFileOperations）。import は CanvasDropRules だけ。
 */
import {
    hasLaterCanvasStep,
    isDropReportEmpty,
    needsDropConfirm,
    planDropImport,
    resolveConflictAnswer
} from './CanvasDropRules.js';

// 使い手は edit/CanvasFileOperations（`importDrop` が `run` を呼び、`readFile`・`importItems` を渡す。typedef DropReadOutcome・DropInsertOutcome は型参照で使う）。
// 依存（canvasLibrary・fileIO・readDroppedFolder・isImageFile・各小窓の口）の出元は main.js の注入：
//   readDroppedFolder = io/DroppedItemReader、isImageFile = core/UnderlayTransferRules、fileIO = io/DocumentFileIO、
//   confirmFileCount = palette/CanvasPalette.confirmDropFiles、askNameConflict = palette/CanvasNameConflictDialog.askWithApplyToRest、
//   promptCanvasName = palette/CanvasPalette.promptCanvasName、loadUnderlay = UnderlayController.loadImage、showReport = palette/DropReportDialog.show。
// 計画・答えの当て方・一覧の空の判定は CanvasDropRules が持つ。この手順は io/・core/ を import しない（edit/ -> io/・core/ は表に無い）。

/**
 * `run` の引数。
 * @typedef {Object} DropRequest
 * @property {import('../io/DroppedItemReader.js').CapturedDrop} captured `drop` のイベントの中で取り出した落とした物
 * @property {boolean} shiftKey `Shift` を押して落としたか（`true` のときだけインポート）
 * @property {function(Object): Promise<DropReadOutcome>} readFile ファイル1つの読み取り＋判定（reject しない。CanvasFileOperations が渡す）
 * @property {function(Array): DropInsertOutcome} importItems 読めた図形を今のキャンバスへ足す（同期。CanvasFileOperations が渡す）
 */

/**
 * `readFile` の結果の形（この形の唯一の定義。CanvasFileOperations が型参照で使う）。
 * @typedef {Object} DropReadOutcome
 * @property {('unreadable'|'empty'|'partial'|'all')} kind 読めない・図形なし・一部だけ読めた・全部読めた
 * @property {number} skippedCount 読み飛ばした図形の個数
 * @property {Array} items 読めた図形（`'unreadable'` は空）
 */

/**
 * `importItems` の結果の形（この形の唯一の定義。CanvasFileOperations が型参照で使う）。
 * @typedef {Object} DropInsertOutcome
 * @property {boolean} inserted 図形を足せたか
 * @property {number} skippedCount 足すときに読み飛ばした図形の個数
 */

/**
 * ドロップの読み込みの手順。
 *
 * ■ 手順（`run`）
 *   1. バラのファイルの数で確認（`needsDropConfirm`。「いいえ」なら何も読まず一覧も出さずに `null`）。
 *   2. 落としたフォルダの中身を読む（`readDroppedFolder`。失敗は `incomplete` のフォルダとして続ける）。
 *   3. 入れる先（`getCreationParentId`）を1回だけ求める。
 *   4. `planDropImport` で読む順・下絵・一覧の区分を決める。
 *   5. 手順を順に行う（`folder`：`ensureFolder`、`canvas`：読む → 名前のぶつかり → `createCanvasWithoutOpening`／`overwriteCanvasInPlace`、`import`：`importItems`）。
 *   6. 最後の1つを開く（インポートを1つも行っていないときだけ）。
 *   7. 下絵（`loadUnderlay`。待たない）。
 *   8. 一覧（空でなければ `showReport`）。
 *
 * ■ 決まり
 *   - 1枚ずつ画面に開かない：作るのは `createCanvasWithoutOpening`（開かずに作る）で、開くのは最後の1つだけ（開いているキャンバスの切り替えの確定手順を1回で済ませる）。
 *   - 入れる先は落とした時点で1回だけ求める（途中で開いているキャンバスは替わらないので、ファイルごとに求め直さない）。
 *   - 「残りも同じにする」はそのドロップの間だけ覚える（`remembered`）。そのファイル自身は今どおり。
 *   - ぶつかりの［キャンセル］・［リネーム］の欄のキャンセルは、そのファイルを読まずに残りを続ける（一覧にも出さない）。
 *   - ドロップの知らせは一覧の小窓だけ（パレットの `readFailed`・`partialRead`・`noShapes` は使わない）。下絵の知らせだけは今の知らせ欄（`loadUnderlay` の側）。
 *   - 予期しない例外・reject は `console.warn` して残りを続ける（手順は止まらない）。保存できなかったものは `saveFailed` に出す。
 *
 * ■ 依存の制約
 *   - `canvasLibrary` は `getState`・`getCreationParentId`・`checkNewCanvasName`・`ensureFolder`・`createCanvasWithoutOpening`・`overwriteCanvasInPlace`・`openCanvas` だけを使う。`createCanvasWithoutOpening` の第4引数 `{ fileCanvasName }` は、ファイルから求めた名前（ぶつかりで名前を変える前の値）で、印の判定に使われる。
 *   - `fileIO` は `getFileName`・`toCanvasName`・`isOpenableFileName`・`isSpriteModuleFileName` だけを使う。
 *   - 依存は検査しない（`main.js` は必ず渡す）。
 */
export class CanvasDropImporter {
    /**
     * @param {Object} deps 依存
     * @param {Object} deps.canvasLibrary キャンバス一覧の持ち主（上の「依存の制約」の口だけ使う）
     * @param {Object} deps.fileIO ファイル名の見分け（`getFileName`・`toCanvasName`・`isOpenableFileName`・`isSpriteModuleFileName`）
     * @param {function(import('../io/DroppedItemReader.js').CapturedFolder): Promise<import('../io/DroppedItemReader.js').DroppedFolder>} deps.readDroppedFolder フォルダの中身の読み取り
     * @param {function(Object): boolean} deps.isImageFile 画像かの判定
     * @param {function({ count: number, isImport: boolean }): boolean} deps.confirmFileCount 数の確認（CanvasPalette.confirmDropFiles）
     * @param {function({ projectName: string, canvasName: string, canApplyToRest: boolean }): Promise<{ answer: string, applyToRest: boolean }>} deps.askNameConflict 名前のぶつかりの小窓（CanvasNameConflictDialog.askWithApplyToRest）
     * @param {function(string): (string|null)} deps.promptCanvasName 名前の入力欄（CanvasPalette.promptCanvasName。キャンセルは文字列以外）
     * @param {function(Object): *} deps.loadUnderlay 下絵の読み込み（UnderlayController.loadImage）
     * @param {function(Object): Promise<*>} deps.showReport 一覧の小窓（DropReportDialog.show）
     */
    constructor({
        canvasLibrary,
        fileIO,
        readDroppedFolder,
        isImageFile,
        confirmFileCount,
        askNameConflict,
        promptCanvasName,
        loadUnderlay,
        showReport
    }) {
        this.canvasLibrary = canvasLibrary;
        this.fileIO = fileIO;
        this.readDroppedFolder = readDroppedFolder;
        this.isImageFile = isImageFile;
        this.confirmFileCount = confirmFileCount;
        this.askNameConflict = askNameConflict;
        this.promptCanvasName = promptCanvasName;
        this.loadUnderlay = loadUnderlay;
        this.showReport = showReport;
    }

    /**
     * 落とした物を読み込む（手順1〜8）。reject しない。
     * @param {DropRequest} request 落とした物・`Shift` の有無・読み取りとインポートの関数
     * @returns {Promise<(import('./CanvasDropRules.js').DropReport|null)>} 一覧の報告。数の確認で「いいえ」なら null
     */
    async run({ captured, shiftKey, readFile, importItems }) {
        const files = Array.isArray(captured?.files) ? captured.files : [];
        const capturedFolders = Array.isArray(captured?.folders) ? captured.folders : [];
        const isImport = shiftKey === true;

        // 1. 数の確認
        if (needsDropConfirm(files.length) && !this.#confirm(files.length, isImport)) {
            return null;
        }

        // 2. フォルダの中身を読む
        const folders = [];
        for (const folder of capturedFolders) {
            folders.push(await this.#readFolder(folder));
        }

        // 3〜4. 入れる先・計画
        const canManage = this.canvasLibrary.getState().canManage === true;
        const targetParentId = this.canvasLibrary.getCreationParentId();
        const plan = planDropImport({
            files,
            folders,
            shiftKey: isImport,
            canManage,
            getFileName: (file) => this.fileIO.getFileName(file),
            isImageFile: this.isImageFile,
            isOpenableFileName: (name) => this.fileIO.isOpenableFileName(name),
            isSpriteModuleFileName: (name) => this.fileIO.isSpriteModuleFileName(name)
        });
        const report = plan.report;

        // 5. 手順
        const state = {
            folderIds: new Map(),
            failedFolders: new Set(),
            remembered: null,
            lastCanvasId: null,
            imported: false
        };
        for (let index = 0; index < plan.steps.length; index += 1) {
            const step = plan.steps[index];
            try {
                if (step.kind === 'folder') {
                    await this.#runFolderStep(step, targetParentId, state);
                } else if (step.kind === 'canvas') {
                    await this.#runCanvasStep(step, index, plan.steps, targetParentId, readFile, report, state);
                } else {
                    await this.#runImportStep(step, readFile, importItems, report, state);
                }
            } catch (error) {
                console.warn('CanvasDropImporter: 手順の途中で例外が起きました', step.label, error);
                if (step.kind === 'folder') {
                    state.failedFolders.add(step.folderIndex);
                } else {
                    report.unreadable.push(step.label);
                }
            }
        }

        // 6. 最後の1つを開く
        await this.#openLast(state);

        // 7. 下絵
        this.#startUnderlay(plan.underlayFile);

        // 8. 一覧
        if (!isDropReportEmpty(report)) {
            try {
                await this.showReport(report);
            } catch (error) {
                console.warn('CanvasDropImporter: 一覧の小窓で例外が起きました', error);
            }
        }
        return report;
    }

    /**
     * 数の確認を出す。例外は `console.warn` して「いいえ」として扱う。
     * @param {number} count バラのファイルの個数
     * @param {boolean} isImport インポートか（文面の切り替え）
     * @returns {boolean} 続けてよいか
     */
    #confirm(count, isImport) {
        try {
            return this.confirmFileCount({ count, isImport }) === true;
        } catch (error) {
            console.warn('CanvasDropImporter: 数の確認で例外が起きました', error);
            return false;
        }
    }

    /**
     * 落としたフォルダ1つの中身を読む。reject・例外は `console.warn` して `incomplete` の空のフォルダとして返す。
     * @param {import('../io/DroppedItemReader.js').CapturedFolder} folder 落としたフォルダ
     * @returns {Promise<import('../io/DroppedItemReader.js').DroppedFolder>} 読み終えたフォルダ
     */
    async #readFolder(folder) {
        try {
            return await this.readDroppedFolder(folder);
        } catch (error) {
            console.warn('CanvasDropImporter: フォルダの中身を読めませんでした', folder?.name, error);
            return { name: folder?.name ?? '', folders: [], files: [], incomplete: true };
        }
    }

    /**
     * `folder` の手順：親の下に同じ名前のフォルダを探す／作る。親が作れなかったなら自分も作れなかったものにする。
     * @param {Object} step `folder` の手順
     * @param {(string|null)} targetParentId 入れる先
     * @param {Object} state 手順の間の状態
     * @returns {Promise<void>}
     */
    async #runFolderStep(step, targetParentId, state) {
        const parentId = this.#resolveParent(step.parentFolderIndex, targetParentId, state);
        if (parentId === null) {
            state.failedFolders.add(step.folderIndex);
            return;
        }
        const id = await this.canvasLibrary.ensureFolder(parentId, step.name);
        if (typeof id === 'string') {
            state.folderIds.set(step.folderIndex, id);
        } else {
            state.failedFolders.add(step.folderIndex);
        }
    }

    /**
     * 手順の親の識別子を求める。作れなかったフォルダの下は null。
     * @param {(number|null)} parentFolderIndex 親のフォルダの `folderIndex`（入れる先の直下なら null）
     * @param {(string|null)} targetParentId 入れる先
     * @param {Object} state 手順の間の状態
     * @returns {(string|null)} 親の識別子。作れなかったなら null
     */
    #resolveParent(parentFolderIndex, targetParentId, state) {
        if (parentFolderIndex === null) {
            return targetParentId;
        }
        return state.folderIds.get(parentFolderIndex) ?? null;
    }

    /**
     * `canvas` の手順：読む → 名前のぶつかりを解く → 開かずに作る／上書きする。
     * 作るときは、ファイルから求めた名前 `fileCanvasName` を `createCanvasWithoutOpening` の第4引数で渡すだけ（書き出していない変更の印を付けるかは CanvasLibrary が決める。ここは印を持たない）。
     * @param {Object} step `canvas` の手順
     * @param {number} index 手順の位置（「残りも同じにする」を出すかの判定に使う）
     * @param {Array<Object>} steps 読む順の手順全部
     * @param {(string|null)} targetParentId 入れる先
     * @param {function(Object): Promise<DropReadOutcome>} readFile ファイルの読み取り＋判定
     * @param {import('./CanvasDropRules.js').DropReport} report 一覧の報告（書き足す）
     * @param {Object} state 手順の間の状態
     * @returns {Promise<void>}
     */
    async #runCanvasStep(step, index, steps, targetParentId, readFile, report, state) {
        const parentId = this.#resolveParent(step.parentFolderIndex, targetParentId, state);
        if (parentId === null) {
            report.saveFailed.push(step.label);
            return;
        }
        const outcome = await readFile(step.file);
        if (outcome.kind === 'unreadable') {
            report.unreadable.push(step.label);
            return;
        }
        const fileCanvasName = this.fileIO.toCanvasName(this.fileIO.getFileName(step.file));
        let candidate = fileCanvasName;
        for (;;) {
            const check = this.canvasLibrary.checkNewCanvasName(candidate);
            if (check.conflict === null) {
                const id = await this.canvasLibrary.createCanvasWithoutOpening(parentId, check.name, outcome.items, { fileCanvasName });
                this.#finishCanvas(typeof id === 'string' ? id : null, step, outcome, report, state);
                return;
            }
            const resolved = await this.#resolveConflict(check, index, steps, state);
            if (resolved.action === 'overwrite') {
                const ok = await this.canvasLibrary.overwriteCanvasInPlace(check.conflict.id, outcome.items);
                this.#finishCanvas(ok === true ? check.conflict.id : null, step, outcome, report, state);
                return;
            }
            if (resolved.action === 'renameWithSuggestion') {
                if (typeof check.suggestion !== 'string') {
                    report.saveFailed.push(step.label);
                    return;
                }
                candidate = check.suggestion;
            } else if (resolved.action === 'rename') {
                const name = this.promptCanvasName(check.suggestion);
                if (typeof name !== 'string') {
                    return;
                }
                candidate = name;
            } else {
                return;
            }
        }
    }

    /**
     * 名前がぶつかったときの答えを決める。覚えが無いときだけ小窓を出す（例外は `'cancel'`）。
     * @param {Object} check `checkNewCanvasName` の結果（ぶつかるとき）
     * @param {number} index 手順の位置
     * @param {Array<Object>} steps 読む順の手順全部
     * @param {Object} state 手順の間の状態（`remembered` を更新する）
     * @returns {Promise<{ action: string }>} 今回の動作
     */
    async #resolveConflict(check, index, steps, state) {
        let response = null;
        if (state.remembered === null) {
            try {
                response = await this.askNameConflict({
                    projectName: check.projectName,
                    canvasName: check.conflict.name,
                    canApplyToRest: hasLaterCanvasStep(steps, index)
                });
            } catch (error) {
                console.warn('CanvasDropImporter: 名前のぶつかりの小窓で例外が起きました', error);
                response = { answer: 'cancel', applyToRest: false };
            }
        }
        const resolved = resolveConflictAnswer(state.remembered, response);
        state.remembered = resolved.remembered;
        return resolved;
    }

    /**
     * キャンバスを作れた／上書けた後の控え。作れなかったなら `saveFailed`、一部だけ読めたなら `partial` に出す。
     * @param {(string|null)} id 作った・上書きしたキャンバスの識別子。作れなかったなら null
     * @param {Object} step `canvas` の手順
     * @param {DropReadOutcome} outcome 読み取りの結果
     * @param {import('./CanvasDropRules.js').DropReport} report 一覧の報告
     * @param {Object} state 手順の間の状態（`lastCanvasId` を更新する）
     * @returns {void}
     */
    #finishCanvas(id, step, outcome, report, state) {
        if (id === null) {
            report.saveFailed.push(step.label);
            return;
        }
        state.lastCanvasId = id;
        if (outcome.kind === 'partial') {
            report.partial.push({ label: step.label, skippedCount: outcome.skippedCount });
        }
    }

    /**
     * `import` の手順：読んで今のキャンバスへ足す。
     * @param {Object} step `import` の手順
     * @param {function(Object): Promise<DropReadOutcome>} readFile ファイルの読み取り＋判定
     * @param {function(Array): DropInsertOutcome} importItems 図形を足す関数
     * @param {import('./CanvasDropRules.js').DropReport} report 一覧の報告
     * @param {Object} state 手順の間の状態（`imported` を更新する）
     * @returns {Promise<void>}
     */
    async #runImportStep(step, readFile, importItems, report, state) {
        const outcome = await readFile(step.file);
        if (outcome.kind === 'unreadable') {
            report.unreadable.push(step.label);
            return;
        }
        if (outcome.kind === 'empty') {
            report.noShapes.push(step.label);
            return;
        }
        const inserted = importItems(outcome.items);
        if (inserted.inserted !== true) {
            report.unreadable.push(step.label);
            return;
        }
        state.imported = true;
        const skippedCount = (outcome.skippedCount ?? 0) + (inserted.skippedCount ?? 0);
        if (skippedCount >= 1) {
            report.partial.push({ label: step.label, skippedCount });
        }
    }

    /**
     * 最後に作った・上書きしたキャンバスを開く。インポートを行っていて、または既に開いているなら何もしない。
     * 開けなかったときも作ったキャンバスは一覧に残る（一覧の小窓には出さない）。
     * @param {Object} state 手順の間の状態
     * @returns {Promise<void>}
     */
    async #openLast(state) {
        if (state.imported || state.lastCanvasId === null) {
            return;
        }
        if (this.canvasLibrary.getState().openCanvasId === state.lastCanvasId) {
            return;
        }
        try {
            await this.canvasLibrary.openCanvas(state.lastCanvasId);
        } catch (error) {
            console.warn('CanvasDropImporter: 作ったキャンバスを開けませんでした', error);
        }
    }

    /**
     * 下絵を読み込む（待たない）。同期の例外・reject は `console.warn` する。
     * @param {(Object|null)} underlayFile 下絵にする1枚
     * @returns {void}
     */
    #startUnderlay(underlayFile) {
        if (underlayFile === null) {
            return;
        }
        try {
            Promise.resolve(this.loadUnderlay(underlayFile)).catch((error) => {
                console.warn('CanvasDropImporter: 下絵を読み込めませんでした', error);
            });
        } catch (error) {
            console.warn('CanvasDropImporter: 下絵を読み込めませんでした', error);
        }
    }
}
