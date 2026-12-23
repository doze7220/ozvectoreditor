/**
 * 責務: ドロップで落としたファイル・フォルダを読み込む手順（確認 → 計画 → フォルダ → 読む → ぶつかり → 作る・上書き・インポート → 空のフォルダの片付け →
 * 開く → キャラクターの段 → 下絵 → 一覧）を担う。DOM に触れない。受理・処理中は持たない（CanvasFileOperations）。import は CanvasDropRules だけ。
 */
import {
    hasLaterCanvasStep,
    isDropReportEmpty,
    needsDropConfirm,
    planDropImport,
    planEmptyFolderRemoval,
    resolveConflictAnswer
} from './CanvasDropRules.js';

// 使い手は edit/CanvasFileOperations（`importDrop` が `run` を呼び、`readFile`・`importItems` を渡す。typedef DropReadOutcome・DropInsertOutcome は型参照で使う）。
// 依存（canvasLibrary・fileIO・readDroppedFolder・isImageFile・isSoundFileName・各小窓の口）の出元は main.js の注入：
//   readDroppedFolder = io/DroppedItemReader、isImageFile = core/UnderlayTransferRules、isSoundFileName = core/SoundFileRules の見分け、fileIO = io/DocumentFileIO、
//   confirmFileCount = palette/CanvasPalette.confirmDropFiles、askNameConflict = palette/CanvasNameConflictDialog.askWithApplyToRest、
//   promptCanvasName = palette/CanvasPalette.promptCanvasName、loadUnderlay = UnderlayController.loadImage、showReport = palette/DropReportDialog.show、
//   characterImporter = edit/CharacterImporter（`importCharacter`・`openImported`）、promptCharacterName = palette/CharacterPalette.promptCharacterName（どちらも任意）。
// 計画・答えの当て方・一覧の空の判定は CanvasDropRules が持つ。この手順は io/・core/ を import しない（edit/ -> io/・core/ は表に無い）。

/**
 * `run` の引数。
 * @typedef {Object} DropRequest
 * @property {import('../io/DroppedItemReader.js').CapturedDrop} captured `drop` のイベントの中で取り出した落とした物
 * @property {boolean} shiftKey `Shift` を押して落としたか（`true` のときだけインポート）
 * @property {boolean} [skipsImages] 画像を下絵にしないか（`true` だけが真。`planDropImport` へそのまま渡す）
 * @property {function(Object): Promise<DropReadOutcome>} readFile ファイル1つの読み取り＋判定（reject しない。CanvasFileOperations が渡す）
 * @property {function(Array): DropInsertOutcome} importItems 読めた図形を今のキャンバスへ足す（同期。CanvasFileOperations が渡す）
 */

/**
 * `readFile` の結果の形（この形の唯一の定義。CanvasFileOperations が型参照で使う）。
 * @typedef {Object} DropReadOutcome
 * @property {('unreadable'|'empty'|'partial'|'all'|'character'|'newerCharacter')} kind 読めない・図形なし・一部だけ読めた・全部読めた・
 *   キャラクターファイル・新しい版のキャラクターファイル
 * @property {number} skippedCount 読み飛ばした図形の個数
 * @property {Array} items 読めた図形（`'unreadable'`・`'character'`・`'newerCharacter'` は空）
 * @property {Object} [character] `kind` が `'character'` のときの読み取り結果（`io/CharacterModuleExporter` の `CharacterModuleReadResult` の `'ok'`。解釈せず `characterImporter` へ渡す）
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
 *      キャラクターの口があるときだけ：`canvas` で中身がキャラクターなら作らずに控え（新しい版は一覧へ）、`import` で中身がキャラクターなら「インポートできない」へ出す。
 *      作れた・上書けたキャンバスは「一緒に読み込んだキャンバス」として、ファイルから求めた名前と識別子で控える。
 *   5.1. 空のフォルダの片付け（キャラクターの口があるときだけ。`planEmptyFolderRemoval` が決めたフォルダを `deleteNode` で消す。失敗は `console.warn` だけ）。
 *   6. 最後の1つを開く（インポートを1つも行っていないときだけ）。
 *   6.1. 控えたキャラクターを控えた順に `characterImporter.importCharacter` で作る・上書きする（開かない）。
 *   6.2. 作った・上書きしたキャラクターがあり、インポートを1つも行っていなければ、最後の1つを `characterImporter.openImported` で開く。
 *   7. 下絵（`loadUnderlay`。待たない）。
 *   8. 一覧（空でなければ `showReport`）。
 *   （キャラクターエディタへの切り替えは、処理中が終わった後に `CanvasFileOperations` が行う。ここでは切り替えない。）
 *
 * ■ 読む順
 *   - 読む順（キャラクターの段を含む）は `planDropImport` の決まりに従う。ここで別に決めない。
 *   - キャラクターの口（`characterImporter`）が無いときは今までどおり：中身がキャラクターのファイルは `unreadable`、片付けはしない。
 *
 * ■ 決まり
 *   - 1枚ずつ画面に開かない：作るのは `createCanvasWithoutOpening`（開かずに作る）で、開くのは最後の1つだけ（開いているキャンバスの切り替えの確定手順を1回で済ませる）。
 *   - 入れる先は落とした時点で1回だけ求める（途中で開いているキャンバスは替わらないので、ファイルごとに求め直さない）。
 *   - 「残りも同じにする」はそのドロップの間だけ覚える（`remembered`。キャラクターは別に `rememberedCharacter` で覚える）。そのファイル自身は今どおり。
 *   - ぶつかりの［キャンセル］・［リネーム］の欄のキャンセルは、そのファイルを読まずに残りを続ける（一覧にも出さない）。
 *   - ドロップの知らせは一覧の小窓だけ（パレットの `readFailed`・`partialRead`・`noShapes` は使わない）。下絵の知らせだけは今の知らせ欄（`loadUnderlay` の側）。
 *   - 予期しない例外・reject は `console.warn` して残りを続ける（手順は止まらない）。保存できなかったものは `saveFailed` に出す。
 *
 * ■ 依存の制約
 *   - `canvasLibrary` は `getState`・`getCreationParentId`・`checkNewCanvasName`・`ensureFolder`・`createCanvasWithoutOpening`・`overwriteCanvasInPlace`・`openCanvas` に加え、
 *     キャラクターの口があるときだけ `describeContainer`（入れる先の属するプロジェクトの今のフォルダの控え）・`deleteNode`（空のフォルダの片付け）を使う。`createCanvasWithoutOpening` の第4引数 `{ fileCanvasName }` は、ファイルから求めた名前（ぶつかりで名前を変える前の値）で、印の判定に使われる。
 *   - `fileIO` は `getFileName`・`toCanvasName`・`isOpenableFileName`・`isSpriteModuleFileName` だけを使う。
 *   - `characterImporter` は `importCharacter`・`openImported` だけを使う。`importCharacter` はキャラクターを作る・上書きする（開かない）、`openImported` は開く
 *     （ファイル操作の処理中に呼ぶ。理由は `CharacterImporter.openImported`）。
 *   - 依存は検査しない（`main.js` は必ず渡す。`characterImporter`・`promptCharacterName` は任意で、無ければキャラクターの段は無い）。
 */
export class CanvasDropImporter {
    /**
     * @param {Object} deps 依存
     * @param {Object} deps.canvasLibrary キャンバス一覧の持ち主（上の「依存の制約」の口だけ使う）
     * @param {Object} deps.fileIO ファイル名の見分け（`getFileName`・`toCanvasName`・`isOpenableFileName`・`isSpriteModuleFileName`）
     * @param {function(import('../io/DroppedItemReader.js').CapturedFolder): Promise<import('../io/DroppedItemReader.js').DroppedFolder>} deps.readDroppedFolder フォルダの中身の読み取り
     * @param {function(Object): boolean} deps.isImageFile 画像かの判定
     * @param {function(string): boolean} deps.isSoundFileName 音のファイルの名前かの判定（`planDropImport` へそのまま渡す）
     * @param {function({ count: number, isImport: boolean }): boolean} deps.confirmFileCount 数の確認（CanvasPalette.confirmDropFiles）
     * @param {function({ projectName: string, canvasName: string, canApplyToRest: boolean, itemKind?: string }): Promise<{ answer: string, applyToRest: boolean }>} deps.askNameConflict 名前のぶつかりの小窓（CanvasNameConflictDialog.askWithApplyToRest。キャラクターは `itemKind: 'character'`）
     * @param {function(string): (string|null)} deps.promptCanvasName 名前の入力欄（CanvasPalette.promptCanvasName。キャンセルは文字列以外）
     * @param {function(Object): *} deps.loadUnderlay 下絵の読み込み（UnderlayController.loadImage）
     * @param {function(Object): Promise<*>} deps.showReport 一覧の小窓（DropReportDialog.show）
     * @param {{importCharacter: Function, openImported: Function}} [deps.characterImporter] キャラクターを作る・上書きする・開く口（無ければキャラクターの段は無い）
     * @param {function(string): (string|null)} [deps.promptCharacterName] キャラクター名の入力欄（CharacterPalette.promptCharacterName。キャンセルは文字列以外）
     */
    constructor({
        canvasLibrary,
        fileIO,
        readDroppedFolder,
        isImageFile,
        isSoundFileName,
        confirmFileCount,
        askNameConflict,
        promptCanvasName,
        loadUnderlay,
        showReport,
        characterImporter,
        promptCharacterName
    }) {
        this.canvasLibrary = canvasLibrary;
        this.fileIO = fileIO;
        this.readDroppedFolder = readDroppedFolder;
        this.isImageFile = isImageFile;
        this.isSoundFileName = isSoundFileName;
        this.confirmFileCount = confirmFileCount;
        this.askNameConflict = askNameConflict;
        this.promptCanvasName = promptCanvasName;
        this.loadUnderlay = loadUnderlay;
        this.showReport = showReport;
        this.characterImporter = characterImporter;
        this.promptCharacterName = promptCharacterName;
    }

    /**
     * 落とした物を読み込む（手順1〜8）。reject しない。
     * @param {DropRequest} request 落とした物・`Shift` の有無・読み取りとインポートの関数
     * @returns {Promise<(import('./CanvasDropRules.js').DropReport|null)>} 一覧の報告。数の確認で「いいえ」なら null
     */
    async run({ captured, shiftKey, skipsImages, readFile, importItems }) {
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
        const hasCharacter = this.#hasCharacterImporter();
        const plan = planDropImport({
            files,
            folders,
            shiftKey: isImport,
            canManage,
            getFileName: (file) => this.fileIO.getFileName(file),
            isImageFile: this.isImageFile,
            isOpenableFileName: (name) => this.fileIO.isOpenableFileName(name),
            isSpriteModuleFileName: (name) => this.fileIO.isSpriteModuleFileName(name),
            isSoundFileName: this.isSoundFileName,
            skipsImages: skipsImages === true
        });
        const report = plan.report;

        // 5. 手順
        const state = {
            folderIds: new Map(),
            failedFolders: new Set(),
            remembered: null,
            lastCanvasId: null,
            imported: false,
            hasCharacter,
            existingFolderIds: hasCharacter ? this.#listExistingFolderIds(targetParentId) : null,
            createdFolderIndexes: new Set(),
            filledFolderIndexes: new Set(),
            // 落としたフォルダ（一番上）の直下にキャラクターファイルがあったフォルダの folderIndex（入れ子の下のフォルダは入れない）
            characterFolderIndexes: new Set(),
            loadedCanvases: [],
            characterSteps: [],
            rememberedCharacter: null,
            lastCharacterId: null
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

        // 5.1. 空のフォルダの片付け
        await this.#removeEmptyFolders(plan.steps, state);

        // 6. 最後の1つを開く
        await this.#openLast(state);

        // 6.1〜6.2. キャラクター
        await this.#runCharacterSteps(report, state);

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
     * キャラクターの口（`characterImporter.importCharacter`）があるか。無ければキャラクターの段は無く、今までどおり。
     * @returns {boolean} あるなら true
     */
    #hasCharacterImporter() {
        return typeof this.characterImporter?.importCharacter === 'function';
    }

    /**
     * 入れる先の属するプロジェクトの、落とす前からあるフォルダの識別子を控える（このドロップで作ったフォルダの見分け用）。
     * 求められないとき（入れる先が無い・照会が `null`・例外）は `null`（片付けをしない。前からあるフォルダを消さないため）。
     * @param {(string|null)} targetParentId 入れる先
     * @returns {(Set<string>|null)} フォルダの識別子。求められなければ null
     */
    #listExistingFolderIds(targetParentId) {
        if (typeof targetParentId !== 'string') {
            return null;
        }
        try {
            const rows = this.canvasLibrary.describeContainer(targetParentId)?.rows;
            if (!Array.isArray(rows)) {
                return null;
            }
            return new Set(rows.filter((row) => row.kind === 'folder').map((row) => row.id));
        } catch (error) {
            console.warn('CanvasDropImporter: 前からあるフォルダを控えられませんでした', error);
            return null;
        }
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
            if (state.existingFolderIds !== null && !state.existingFolderIds.has(id)) {
                state.createdFolderIndexes.add(step.folderIndex);
            }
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
        if (outcome.kind === 'character' || outcome.kind === 'newerCharacter') {
            if (!state.hasCharacter) {
                report.unreadable.push(step.label);
                return;
            }
            // 控えるのは、直接の親が落としたフォルダ（一番上＝その手順の親が null）のときだけ
            const parentFolderStep = step.parentFolderIndex === null
                ? null
                : steps.find((s) => s.kind === 'folder' && s.folderIndex === step.parentFolderIndex);
            if (parentFolderStep && parentFolderStep.parentFolderIndex === null) {
                state.characterFolderIndexes.add(step.parentFolderIndex);
            }
            if (outcome.kind === 'newerCharacter') {
                report.newerVersion.push(step.label);
            } else {
                state.characterSteps.push({ step, read: outcome.character });
            }
            return;
        }
        const fileCanvasName = this.fileIO.toCanvasName(this.fileIO.getFileName(step.file));
        let candidate = fileCanvasName;
        for (;;) {
            const check = this.canvasLibrary.checkNewCanvasName(candidate);
            if (check.conflict === null) {
                const id = await this.canvasLibrary.createCanvasWithoutOpening(parentId, check.name, outcome.items, { fileCanvasName });
                this.#finishCanvas(typeof id === 'string' ? id : null, { step, outcome, fileCanvasName, created: true }, report, state);
                return;
            }
            const resolved = await this.#resolveConflict(check, index, steps, state);
            if (resolved.action === 'overwrite') {
                const ok = await this.canvasLibrary.overwriteCanvasInPlace(check.conflict.id, outcome.items);
                this.#finishCanvas(ok === true ? check.conflict.id : null, { step, outcome, fileCanvasName, created: false }, report, state);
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
     * 作れた・上書けたキャンバスは「一緒に読み込んだキャンバス」（キャラクターのつなぎ先）として、ファイルから求めた名前（リネームの前）と識別子で控える。
     * 作ったときは、親のフォルダを「キャンバスが入った」と控える（上書きは前からある場所なので数えない）。
     * @param {(string|null)} id 作った・上書きしたキャンバスの識別子。作れなかったなら null
     * @param {{ step: Object, outcome: DropReadOutcome, fileCanvasName: string, created: boolean }} done `canvas` の手順・読み取りの結果・ファイルから求めた名前・作ったか（上書きでないか）
     * @param {import('./CanvasDropRules.js').DropReport} report 一覧の報告
     * @param {Object} state 手順の間の状態（`lastCanvasId`・`loadedCanvases`・`filledFolderIndexes` を更新する）
     * @returns {void}
     */
    #finishCanvas(id, { step, outcome, fileCanvasName, created }, report, state) {
        if (id === null) {
            report.saveFailed.push(step.label);
            return;
        }
        state.lastCanvasId = id;
        state.loadedCanvases.push({ fileCanvasName, id });
        if (created && step.parentFolderIndex !== null) {
            state.filledFolderIndexes.add(step.parentFolderIndex);
        }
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
        if (outcome.kind === 'character' || outcome.kind === 'newerCharacter') {
            (state.hasCharacter ? report.notImportable : report.unreadable).push(step.label);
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
     * 空のフォルダの片付け（手順5.1）。キャラクターの口があり、前からあるフォルダを控えられたときだけ。
     * 消すフォルダは `planEmptyFolderRemoval` が決め、`canvasLibrary.deleteNode` で中身ごと消す。失敗は `console.warn` だけ（フォルダが残る）。
     * @param {Array<Object>} steps 読む順の手順全部
     * @param {Object} state 手順の間の状態
     * @returns {Promise<void>}
     */
    async #removeEmptyFolders(steps, state) {
        if (!state.hasCharacter || state.existingFolderIds === null || state.characterFolderIndexes.size === 0) {
            return;
        }
        const indexes = planEmptyFolderRemoval({
            steps,
            createdFolderIndexes: state.createdFolderIndexes,
            filledFolderIndexes: state.filledFolderIndexes,
            characterFolderIndexes: state.characterFolderIndexes
        });
        for (const index of indexes) {
            const id = state.folderIds.get(index);
            if (typeof id !== 'string') {
                continue;
            }
            try {
                await this.canvasLibrary.deleteNode(id);
            } catch (error) {
                console.warn('CanvasDropImporter: 空のフォルダを片付けられませんでした', error);
            }
        }
    }

    /**
     * 控えたキャラクターを控えた順に作る・上書きし（手順6.1。開かない）、最後の1つを開く（手順6.2。インポートを行っていないときだけ）。
     * 結果の当て方：`'imported'` → 最後の1つ・見つからないパーツ（`missingParts`）・読めなかったパーツ（`droppedParts`）、`'unavailable'` → `unavailable`、
     * `'saveFailed'`・例外・想定外の値 → `saveFailed`、`'canceled'` → 何もしない。例外で残りを止めない。
     * @param {import('./CanvasDropRules.js').DropReport} report 一覧の報告（書き足す）
     * @param {Object} state 手順の間の状態
     * @returns {Promise<void>}
     */
    async #runCharacterSteps(report, state) {
        const total = state.characterSteps.length;
        for (let index = 0; index < total; index += 1) {
            const { step, read } = state.characterSteps[index];
            const fileName = this.fileIO.getFileName(step.file);
            let outcome;
            try {
                outcome = await this.characterImporter.importCharacter({
                    fileName,
                    read,
                    loadedCanvases: [...state.loadedCanvases],
                    resolveConflict: (check) => this.#resolveCharacterConflict(check, index < total - 1, state)
                });
            } catch (error) {
                console.warn('CanvasDropImporter: キャラクターの読み込みで例外が起きました', step.label, error);
                outcome = { status: 'saveFailed' };
            }
            this.#applyCharacterOutcome(outcome, step, report, state);
        }
        if (state.lastCharacterId === null || state.imported) {
            return;
        }
        try {
            await this.characterImporter.openImported(state.lastCharacterId);
        } catch (error) {
            console.warn('CanvasDropImporter: 読み込んだキャラクターを開けませんでした', error);
        }
    }

    /**
     * キャラクター1つの読み込み結果を一覧の区分へ当てる。
     * @param {Object} outcome `importCharacter` の結果
     * @param {Object} step `canvas` の手順
     * @param {import('./CanvasDropRules.js').DropReport} report 一覧の報告
     * @param {Object} state 手順の間の状態（`lastCharacterId` を更新する）
     * @returns {void}
     */
    #applyCharacterOutcome(outcome, step, report, state) {
        const status = outcome?.status;
        if (status === 'imported') {
            state.lastCharacterId = outcome.id;
            if (Array.isArray(outcome.missingPartNames) && outcome.missingPartNames.length >= 1) {
                report.missingParts.push({ label: step.label, partNames: outcome.missingPartNames });
            }
            if (outcome.droppedCount >= 1) {
                report.droppedParts.push({ label: step.label, droppedCount: outcome.droppedCount });
            }
        } else if (status === 'unavailable') {
            report.unavailable.push(step.label);
        } else if (status !== 'canceled') {
            report.saveFailed.push(step.label);
        }
    }

    /**
     * キャラクターの名前がぶつかったときの答えを決める（`CharacterImporter.importCharacter` の `resolveConflict`）。
     * 覚えが無いときだけ小窓を出し（`itemKind: 'character'`。例外は `'cancel'`）、「残りも同じにする」はキャラクターだけで覚える（`rememberedCharacter`）。
     * ［リネーム］は入力欄（`promptCharacterName`。文字列以外は `'cancel'`）、覚えた［リネーム］の2つ目からは欄を出さず `suggestion`。
     * @param {Object} check `checkNewCharacterName` の結果（ぶつかるとき）
     * @param {boolean} hasLaterCharacter 後にまだ控えたキャラクターがあるか（「残りも同じにする」を出すか）
     * @param {Object} state 手順の間の状態（`rememberedCharacter` を更新する）
     * @returns {Promise<{ action: string, name?: string }>} `CharacterConflictAnswer`
     */
    async #resolveCharacterConflict(check, hasLaterCharacter, state) {
        let response = null;
        if (state.rememberedCharacter === null) {
            try {
                response = await this.askNameConflict({
                    projectName: check.projectName,
                    canvasName: check.conflict.name,
                    canApplyToRest: hasLaterCharacter,
                    itemKind: 'character'
                });
            } catch (error) {
                console.warn('CanvasDropImporter: 名前のぶつかりの小窓で例外が起きました', error);
                response = { answer: 'cancel', applyToRest: false };
            }
        }
        const resolved = resolveConflictAnswer(state.rememberedCharacter, response);
        state.rememberedCharacter = resolved.remembered;
        if (resolved.action === 'overwrite') {
            return { action: 'overwrite' };
        }
        if (resolved.action === 'renameWithSuggestion') {
            return typeof check.suggestion === 'string' ? { action: 'rename', name: check.suggestion } : { action: 'cancel' };
        }
        if (resolved.action === 'rename') {
            const name = typeof this.promptCharacterName === 'function' ? this.promptCharacterName(check.suggestion) : null;
            return typeof name === 'string' ? { action: 'rename', name } : { action: 'cancel' };
        }
        return { action: 'cancel' };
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
