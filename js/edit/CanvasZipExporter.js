/**
 * 責務：プロジェクト・フォルダの中のキャンバスを zip 1つにしてダウンロードする手順（照会 → 中身の一覧 → JS の組み立て → ダウンロード）と、プロジェクトの zip へのキャラクターファイルの追加（組み立ては注入の `characterFiles`）を担う。
 * DOM に触れない。受理・処理中・知らせは持たない（`CanvasFileOperations` が持つ）。import は `CanvasZipRules` だけ。
 */
import { listCanvasZipEntries, classifyStoredCanvas } from './CanvasZipRules.js';

/**
 * zip の手順の結果。
 * @typedef {Object} ZipExportResult
 * @property {boolean} downloaded - zip をダウンロードしたか（入れ物が無いなどで作らなかったら偽）
 * @property {string[]} incompleteNames - 全部を入れられなかったキャンバスの元の名前（zip の中の並び順）
 * @property {string[]} exportedCanvasIds - zip に全部を入れたキャンバスの識別子（zip の中の並び順。開いているキャンバスと、`classifyStoredCanvas` が `'empty'`・`'all'` のもの。`'partial'`・`'unreadable'` と、絞られて一覧に無いキャンバスは入らない。`downloaded: false` なら空）
 * @property {Array<{id: string, name: string, document: Object}>} exportedCharacters - zip に入れたキャラクターの記録（zip の中の並び順。フォルダの zip・`characterFiles` が無いとき・`downloaded: false` なら空）
 * @property {Array<{characterName: string, canvasNames: string[]}>} blockedCharacters - 同じ名前のキャンバスがあって入れなかったキャラクター（フォルダの zip・依存なしは空）
 * @property {Array<{characterName: string, partNames: string[]}>} missingParts - 入れたキャラクターのうち、絵が読めず描かれないパーツ（フォルダの zip・依存なしは空）
 */

/**
 * zip の手順への依頼。
 * @typedef {Object} ZipExportRequest
 * @property {string} containerId - zip にするプロジェクト・フォルダの識別子
 * @property {{id: string|null, items: Array}} openCanvas - 押した時点の開いているキャンバスの識別子と `model.getItems()` の値
 * @property {(items: Array) => string} toModuleText - 「出力（JS）」と同じ JS のテキストの組み立て（`CanvasFileOperations` が渡す）
 */

/**
 * プロジェクト・フォルダの zip の手順。
 *
 * 手順（`exportContainer`）：
 * 1. `modifiedAt = new Date()`（押した時点。zip の名前の日付時間と中の各項目の更新日時）。
 * 2. `canvasLibrary.describeContainer(containerId)`。`null` なら `{ downloaded: false, incompleteNames: [], exportedCanvasIds: [] }`。
 * 3. `canvasLibrary.getState().issue === 'unavailable'` なら、行をフォルダの行と開いているキャンバスの行だけに絞る
 *    （ブラウザ内の記録を読めないので、構成はメモリ上のまま、開いているキャンバス1つだけの zip になる。ほかのキャンバスは知らせに出さない）。
 * 4. `listCanvasZipEntries` で zip の中の項目の一覧を作る（名前の変え方・パスの比べ方は `fileIO` の口を渡す）。
 * 5. 開いているキャンバスが一覧にあれば、**最初の `await` より前に** その JS を作る。
 *    図形のインスタンスは処理中の編集で書き換わるため、押した後の編集を zip に入れないための決まり。
 * 4.5. 入れ物がプロジェクトで `characterFiles` があるときだけ、**最初の `await` より前に** `characterFiles.planProject({ projectId: containerId, openCanvas })` を取り、
 *    入れる記録（`included`）を手順4の `characters` へ渡す（キャラクターの項目の並び・パスは `CanvasZipRules` が決める。ここでは組み立てない）。
 * 6. 一覧を順に：フォルダは `content: null`。開いているキャンバスは手順5の JS。ほかのキャンバスは `readCanvasDocument` を1つずつ順に読み、
 *    `classifyStoredCanvas` で分ける（`'unreadable'` は入れずに名前を控える・`'partial'` は読めた図形で入れて名前を控える・`'empty'`・`'all'` はそのまま入れる）。
 *    開いているキャンバスの中身に `readCanvasDocument` は使わない（記録は画面より古いことがあるため）。
 *    全部を入れたキャンバスの識別子も控える（開いているキャンバスと、`'empty'`・`'all'`。`classifyStoredCanvas` の結果をそのまま使い、数え直さない）。
 * 6.5. キャラクターの項目があれば、キャンバスの読み込みの後に `characterFiles.buildProjectFiles(plan)` を待ち、各項目の内容にそのテキストを当てる
 *    （項目の並びは一覧のまま。キャンバスの記録の2回目の読み込みは `characterFiles` の中で起こる。中身は処理中に変わらないので結果は同じ）。
 * 7. `fileIO.downloadZip(zipEntries, outline.name, modifiedAt)`。
 * 8. `{ downloaded: true, incompleteNames, exportedCanvasIds, exportedCharacters, blockedCharacters, missingParts }`（控えた名前・識別子は zip の中の並び順）。
 *
 * `characterFiles` が無いとき・入れ物がフォルダのときは、今までのとおり（キャラクターの項目を入れず、`exportedCharacters`・`blockedCharacters`・`missingParts` は空）。
 *
 * 例外・reject は捕捉しない（呼ぶ側 `CanvasFileOperations` が捕捉して知らせる）。
 * 読むだけで、自動保存・切り替え・保存先への書き込みを起こさない。図形一式・選択・履歴・ビュー変換・操作モードに触れない。
 * 状態を持たない（依存だけを持つ）。受理・処理中・知らせは持たない。
 *
 * 依存の制約（使う口だけ）：`canvasLibrary` は `describeContainer`・`readCanvasDocument`・`getState`、
 * `fileIO` は `toFolderName`・`toSpriteModuleFileName`・`toZipPathKey`・`downloadZip`
 * （`characterFiles` があるときは `toCharacterModuleFileName` も）のみ。`characterFiles` は任意で `planProject`・`buildProjectFiles` のみ。関数でない口の検査はしない。
 */
export class CanvasZipExporter {
    #canvasLibrary;
    #fileIO;
    #characterFiles;

    /**
     * @param {Object} deps - 依存
     * @param {{describeContainer: Function, readCanvasDocument: Function, getState: Function}} deps.canvasLibrary - `CanvasLibrary`（読むだけの照会と状態）
     * @param {{toFolderName: Function, toSpriteModuleFileName: Function, toZipPathKey: Function, downloadZip: Function, toCharacterModuleFileName?: Function}} deps.fileIO - `DocumentFileIO`（`toCharacterModuleFileName` は `characterFiles` があるとき必須）
     * @param {{planProject: Function, buildProjectFiles: Function}} [deps.characterFiles] - 任意。`CharacterExporter` の2段（無ければキャラクターを入れない）
     */
    constructor({ canvasLibrary, fileIO, characterFiles = null }) {
        this.#canvasLibrary = canvasLibrary;
        this.#fileIO = fileIO;
        this.#characterFiles = characterFiles;
    }

    /**
     * 入れ物（プロジェクト・フォルダ）の中のキャンバスを zip 1つにしてダウンロードする。手順はクラスの JSDoc のとおり。
     * 例外・reject は捕捉しない。
     * @param {ZipExportRequest} request - 依頼
     * @returns {Promise<ZipExportResult>} ダウンロードしたかと、全部を入れられなかったキャンバスの名前と、全部を入れたキャンバスの識別子
     */
    async exportContainer({ containerId, openCanvas, toModuleText }) {
        const modifiedAt = new Date();
        const outline = this.#canvasLibrary.describeContainer(containerId);
        if (outline === null) {
            return { downloaded: false, incompleteNames: [], exportedCanvasIds: [], exportedCharacters: [], blockedCharacters: [], missingParts: [] };
        }

        const fileIO = this.#fileIO;
        const rows = this.#canvasLibrary.getState().issue === 'unavailable'
            ? outline.rows.filter((row) => row.kind === 'folder' || row.id === openCanvas.id)
            : outline.rows;
        const characterFiles = outline.kind === 'project' ? this.#characterFiles : null;
        // 最初の await より前に取る（押した時点のキャラクターとスプライト）。
        const characterPlan = characterFiles ? characterFiles.planProject({ projectId: containerId, openCanvas }) : null;
        const entries = listCanvasZipEntries({
            container: outline,
            rows,
            toFolderName: (name) => fileIO.toFolderName(name),
            toCanvasFileName: (name) => fileIO.toSpriteModuleFileName(name),
            toPathKey: (path) => fileIO.toZipPathKey(path),
            ...(characterPlan
                ? {
                    characters: characterPlan.included.map((record) => ({ id: record.id, name: record.name })),
                    toCharacterFileName: (name) => fileIO.toCharacterModuleFileName(name)
                }
                : {})
        });

        // 最初の await より前に作る（押した後の編集を zip に入れない）。
        const openEntry = entries.find((entry) => entry.kind === 'canvas' && entry.id === openCanvas.id);
        const openCanvasText = openEntry ? toModuleText(openCanvas.items) : null;

        const zipEntries = [];
        const incompleteNames = [];
        const exportedCanvasIds = [];
        const characterSlots = [];
        for (const entry of entries) {
            if (entry.kind === 'folder') {
                zipEntries.push({ path: entry.path, content: null });
                continue;
            }
            if (entry.kind === 'character') {
                const zipEntry = { path: entry.path, content: null };
                zipEntries.push(zipEntry);
                characterSlots.push({ id: entry.id, zipEntry });
                continue;
            }
            if (entry === openEntry) {
                zipEntries.push({ path: entry.path, content: openCanvasText });
                exportedCanvasIds.push(entry.id);
                continue;
            }
            const result = await this.#canvasLibrary.readCanvasDocument(entry.id);
            const kind = classifyStoredCanvas(result);
            if (kind === 'unreadable') {
                incompleteNames.push(entry.name);
                continue;
            }
            if (kind === 'partial') incompleteNames.push(entry.name);
            else exportedCanvasIds.push(entry.id);
            zipEntries.push({ path: entry.path, content: toModuleText(result.items) });
        }

        let exportedCharacters = [];
        let missingParts = [];
        if (characterPlan && characterSlots.length > 0) {
            const built = await characterFiles.buildProjectFiles(characterPlan);
            for (const slot of characterSlots) slot.zipEntry.content = built.texts.get(slot.id);
            const slotIds = new Set(characterSlots.map((slot) => slot.id));
            exportedCharacters = characterPlan.included.filter((record) => slotIds.has(record.id));
            missingParts = built.missingParts;
        }

        fileIO.downloadZip(zipEntries, outline.name, modifiedAt);
        return {
            downloaded: true,
            incompleteNames,
            exportedCanvasIds,
            exportedCharacters,
            blockedCharacters: characterPlan ? characterPlan.blocked : [],
            missingParts
        };
    }
}
