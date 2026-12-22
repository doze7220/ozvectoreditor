/**
 * 責務：キャラクターファイル・一式の zip を組み立ててダウンロードする手順と、プロジェクトのzipに入れるキャラクターファイルの組み立てを担う。
 * DOM に触れない。受理・処理中・知らせ・印は持たない（`CharacterFileOperations` が持つ）。import は `CharacterExportRules`・`CanvasZipRules` だけ。
 */
import { planCharacterCanvases, assembleCharacterModuleParts, assembleModuleCharacterAnchors, planProjectCharacters } from './CharacterExportRules.js';
import { classifyStoredCanvas, listCharacterSetZipEntries } from '../../common/edit/CanvasZipRules.js';

/**
 * 組み立てたスプライト（キャンバス1つ分）。
 * @typedef {Object} ExportedSprite
 * @property {string} text - スプライトのJSのテキスト（`buildSpriteModule` の結果）
 * @property {(Object|null)} bounds - 線を含む外枠（図形が0個なら `null`）
 */

/**
 * 「キャラクターだけ」の書き出しの結果。
 * @typedef {Object} CharacterExportResult
 * @property {boolean} downloaded - ダウンロードしたか（記録が無い・同じ名前のキャンバスがあるときは偽）
 * @property {string[]} blockedCanvasNames - 書き出すファイル名が同じになるキャンバスの名前（空でなければ書き出さない）
 * @property {string[]} missingPartNames - 表示するのに絵を読めず、描かれないパーツの名前
 * @property {({id: string, name: string, document: Object}|null)} exportedRecord - 押した時点の記録（印の控え用。記録が無ければ `null`）
 */

/**
 * 「一式」の書き出しの結果（`CharacterExportResult` に足す）。
 * @typedef {Object} CharacterSetExportResult
 * @property {boolean} downloaded - `CharacterExportResult` と同じ
 * @property {string[]} blockedCanvasNames - `CharacterExportResult` と同じ
 * @property {string[]} missingPartNames - `CharacterExportResult` と同じ
 * @property {({id: string, name: string, document: Object}|null)} exportedRecord - `CharacterExportResult` と同じ
 * @property {string[]} incompleteCanvasNames - 読めない・一部だけ読めたため、zip に全部を入れられなかったキャンバスの名前（計画の順）
 * @property {string[]} exportedCanvasIds - zip に全部を入れたキャンバスの識別子（開いているキャンバスと、`classifyStoredCanvas` が `'empty'`・`'all'` の物。`downloaded: false` なら空）
 */

/**
 * プロジェクトのzipに入れるキャラクターの計画（`planProject` の結果）。
 * @typedef {Object} ProjectCharacterExportPlan
 * @property {Array<{id: string, name: string, document: Object}>} included - 入れる記録（`listProjectDocuments` の並びのまま）
 * @property {Array<{characterName: string, canvasNames: string[]}>} blocked - 同じ名前のキャンバスがあって入れない記録
 * @property {string[]} canvasIds - 入れるキャラクターの表示するパーツの元のキャンバスの識別子（重ならない）
 * @property {Array<{id: string, name: string}>} canvases - 押した時点のキャンバスの一覧
 * @property {({id: string, sprite: ExportedSprite}|null)} openSprite - 開いているキャンバスが `canvasIds` にあるときの、押した時点のスプライト
 */

/**
 * キャラクターの書き出しの手順。
 *
 * ■ 最初の `await` の前に取る物（同期区間）と理由
 *   - 対象の記録（`listDocuments()`・`listProjectDocuments()`）：中身は書き換えられない物なので、参照を持てば押した時点の写しになる。
 *   - キャンバスの一覧（`canvasLibrary.getState().canvases`）・使うキャンバスの計画。
 *   - 開いているキャンバスのスプライト（`buildSpriteModule(openCanvas.items)`）：図形のインスタンスは処理中の編集で書き換わるため、
 *     押した後の編集を書き出しに入れない。開いているキャンバスの中身に `readCanvasDocument` は使わない（記録は画面より古いことがあるため）。
 *   - 一式の `modifiedAt = new Date()`（押した日時）。
 *   `exportCharacter`・`exportCharacterSet`・`planProject` は、これらを `await` の前に取る（`async` 関数の先頭からの同期の部分）。
 *
 * ■ 手順
 *   - `exportCharacter`：計画（表示するパーツだけ）→ 書き出せなければ中止 → 使うキャンバスの読み込み（開いている物は手順済み。ほかは `readCanvasDocument` を
 *     1つずつ順に1回。`classifyStoredCanvas` が `'unreadable'` なら入れない）→ `assembleCharacterModuleParts`・`assembleModuleCharacterAnchors`（記録のアンカー。3つの道とも `#assembleText` を通る）→ `toCharacterModuleText` → `downloadCharacterModule`。
 *   - `exportCharacterSet`：上に加えて、計画は隠したパーツも含み、`listCharacterSetZipEntries` の項目へ中身を当てて `downloadZip`（zip の中のパスは自分で組み立てない）。
 *     使わないキャンバスは入れない。読めなかったキャンバスは入れず、`'partial'` は読めた図形で入れ、どちらも `incompleteCanvasNames` に出す。
 *   - `planProject` → `buildProjectFiles`：プロジェクトのzipの手順（`CanvasZipExporter`）が、キャラクターの項目の一覧（`planProject` の `included`）と
 *     キャラクターファイルのテキスト（`buildProjectFiles`）を得るための2段。キャンバスは1つにつき1回だけ読む。
 *
 * 例外・reject は捕まえない（呼ぶ側が捕まえる）。読むだけで、保存先への書き込み・切り替えを起こさない。
 * 図形一式・キャラクターの中身・選択・履歴に触れない。受理・処理中・知らせ・印は持たない。
 *
 * 依存の制約（使う口だけ）：`characterLibrary` は `listDocuments`・`listProjectDocuments`、`canvasLibrary` は `getState`・`readCanvasDocument`、
 * `fileIO` は `toSpriteModuleFileName`・`toCharacterModuleFileName`・`toZipFolderName`・`downloadCharacterModule`・`downloadZip`。関数でない口の検査はしない。
 * アンカーのキャラ全体の位置・角度は、注入された `findCharacterAnchorParentPart`・`toCharacterAnchorWorldPose`（エディタの画面と同じ口）で求める（式を書き写さない）。
 */
export class CharacterExporter {
    #characterLibrary;
    #canvasLibrary;
    #buildSpriteModule;
    #toCharacterModuleText;
    #fileIO;
    #toNameKey;
    #findCharacterAnchorParentPart;
    #toCharacterAnchorWorldPose;

    /**
     * @param {Object} deps - 依存
     * @param {{listDocuments: Function, listProjectDocuments: Function}} deps.characterLibrary - `CharacterLibrary`（記録の読み取り）
     * @param {{getState: Function, readCanvasDocument: Function}} deps.canvasLibrary - `CanvasLibrary`（キャンバスの一覧と記録の読み出し）
     * @param {(items: Array<Object>) => ExportedSprite} deps.buildSpriteModule - `CanvasFileOperations.buildSpriteModule`
     * @param {(params: {parts: Array<Object>, characterAnchors: Array<Object>}) => string} deps.toCharacterModuleText - `CharacterModuleExporter.toModuleText`
     * @param {{toSpriteModuleFileName: Function, toCharacterModuleFileName: Function, toZipFolderName: Function, downloadCharacterModule: Function, downloadZip: Function}} deps.fileIO - `DocumentFileIO`
     * @param {(name: string) => string} deps.toNameKey - `DocumentFileIO.toCanvasNameKey`（書き出すファイル名が同じになるかの比べ方）
     * @param {Function} deps.findCharacterAnchorParentPart - `core/CharacterAnchorRules.findCharacterAnchorParentPart`（親が今のパーツに無いアンカーは原点の子として扱う判定。`edit/ → core/` を import しないので注入）
     * @param {Function} deps.toCharacterAnchorWorldPose - `core/CharacterAnchorRules.toCharacterAnchorWorldPose`（キャラ全体の位置・角度の口。注入）
     */
    constructor({
        characterLibrary, canvasLibrary, buildSpriteModule, toCharacterModuleText, fileIO, toNameKey,
        findCharacterAnchorParentPart, toCharacterAnchorWorldPose
    }) {
        this.#findCharacterAnchorParentPart = findCharacterAnchorParentPart;
        this.#toCharacterAnchorWorldPose = toCharacterAnchorWorldPose;
        this.#characterLibrary = characterLibrary;
        this.#canvasLibrary = canvasLibrary;
        this.#buildSpriteModule = buildSpriteModule;
        this.#toCharacterModuleText = toCharacterModuleText;
        this.#fileIO = fileIO;
        this.#toNameKey = toNameKey;
    }

    /**
     * キャラクターを、キャラクターファイル1つとしてダウンロードする（zip にしない）。手順はクラスの JSDoc のとおり。例外・reject は捕捉しない。
     * @param {Object} request - 依頼
     * @param {string} request.characterId - 書き出すキャラクターの識別子
     * @param {{id: (string|null), items: Array<Object>}} request.openCanvas - 押した時点の開いているキャンバスの識別子と `model.getItems()` の値
     * @returns {Promise<CharacterExportResult>}
     */
    async exportCharacter({ characterId, openCanvas }) {
        const prepared = this.#prepare({ characterId, openCanvas, includeHidden: false });
        if (prepared === null) {
            return { downloaded: false, blockedCanvasNames: [], missingPartNames: [], exportedRecord: null };
        }
        const { record, plan } = prepared;
        if (plan.blockedCanvasNames.length > 0) {
            return { downloaded: false, blockedCanvasNames: plan.blockedCanvasNames, missingPartNames: [], exportedRecord: record };
        }
        const collected = await this.#collectSprites({ canvasIds: plan.canvasIds, openSprite: prepared.openSprite });
        const { text, missingPartNames } = this.#assembleText(prepared, collected.sprites);
        this.#fileIO.downloadCharacterModule(text, record.name);
        return { downloaded: true, blockedCanvasNames: [], missingPartNames, exportedRecord: record };
    }

    /**
     * キャラクターと、使っているキャンバス（隠したパーツの分も）の JS を、フォルダ1つにまとめた zip でダウンロードする。
     * 手順はクラスの JSDoc のとおり。例外・reject は捕捉しない。
     * @param {Object} request - 依頼
     * @param {string} request.characterId - 書き出すキャラクターの識別子
     * @param {{id: (string|null), items: Array<Object>}} request.openCanvas - 押した時点の開いているキャンバスの識別子と `model.getItems()` の値
     * @returns {Promise<CharacterSetExportResult>}
     */
    async exportCharacterSet({ characterId, openCanvas }) {
        const modifiedAt = new Date();
        const prepared = this.#prepare({ characterId, openCanvas, includeHidden: true });
        if (prepared === null) {
            return { downloaded: false, blockedCanvasNames: [], missingPartNames: [], exportedRecord: null, incompleteCanvasNames: [], exportedCanvasIds: [] };
        }
        const { record, plan, canvases } = prepared;
        if (plan.blockedCanvasNames.length > 0) {
            return {
                downloaded: false, blockedCanvasNames: plan.blockedCanvasNames, missingPartNames: [], exportedRecord: record,
                incompleteCanvasNames: [], exportedCanvasIds: []
            };
        }
        const collected = await this.#collectSprites({ canvasIds: plan.canvasIds, openSprite: prepared.openSprite });
        const { text, missingPartNames } = this.#assembleText(prepared, collected.sprites);

        const nameById = new Map(canvases.map((canvas) => [canvas.id, canvas.name]));
        const zipCanvases = plan.canvasIds
            .filter((id) => collected.sprites.has(id))
            .map((id) => ({ id, name: nameById.get(id) }));
        const entries = listCharacterSetZipEntries({
            character: { id: record.id, name: record.name },
            canvases: zipCanvases,
            toWrapFolderName: (name) => this.#fileIO.toZipFolderName(name, modifiedAt),
            toCharacterFileName: (name) => this.#fileIO.toCharacterModuleFileName(name),
            toCanvasFileName: (name) => this.#fileIO.toSpriteModuleFileName(name)
        });
        const zipEntries = entries.map((entry) => {
            if (entry.kind === 'folder') {
                return { path: entry.path, content: null };
            }
            if (entry.kind === 'character') {
                return { path: entry.path, content: text };
            }
            return { path: entry.path, content: collected.sprites.get(entry.id).text };
        });
        this.#fileIO.downloadZip(zipEntries, record.name, modifiedAt);
        return {
            downloaded: true,
            blockedCanvasNames: [],
            missingPartNames,
            exportedRecord: record,
            incompleteCanvasNames: collected.incompleteIds.map((id) => nameById.get(id)),
            exportedCanvasIds: collected.completeIds
        };
    }

    /**
     * プロジェクトのzipに入れるキャラクターの計画を作る（同期。呼ぶ側 `CanvasZipExporter` が最初の `await` の前に呼ぶ）。
     * 入れる・入れないの振り分け（表示するパーツだけで、ファイル名が同じになるキャンバスがあるキャラクターは入れない）と、
     * 読むキャンバスの識別子（入れるキャラクターの表示するパーツの元のキャンバスの和）と、開いているキャンバスのスプライト（使うならここで作る）を返す。
     * @param {Object} request - 依頼
     * @param {string} request.projectId - プロジェクトの識別子
     * @param {{id: (string|null), items: Array<Object>}} request.openCanvas - 押した時点の開いているキャンバスの識別子と `model.getItems()` の値
     * @returns {ProjectCharacterExportPlan}
     */
    planProject({ projectId, openCanvas }) {
        const records = this.#characterLibrary.listProjectDocuments(projectId);
        const canvases = this.#listCanvases();
        const { included, blocked } = planProjectCharacters({ records, canvases, toNameKey: this.#toNameKey });
        const canvasIds = [];
        const seen = new Set();
        for (const record of included) {
            const plan = planCharacterCanvases({
                parts: listParts(record), canvases, includeHidden: false, toNameKey: this.#toNameKey
            });
            for (const id of plan.canvasIds) {
                if (!seen.has(id)) {
                    seen.add(id);
                    canvasIds.push(id);
                }
            }
        }
        return { included, blocked, canvasIds, canvases, openSprite: this.#buildOpenSprite(canvasIds, openCanvas) };
    }

    /**
     * `planProject` の計画から、入れるキャラクターのキャラクターファイルのテキストを作る。キャンバスは1つにつき1回だけ読む
     * （開いているキャンバスは `readCanvasDocument` を使わず、計画のスプライトを使う。`'unreadable'` は絵が無いパーツとして扱う）。
     * @param {ProjectCharacterExportPlan} plan - `planProject` の結果
     * @returns {Promise<{texts: Map<string, string>, missingParts: Array<{characterName: string, partNames: string[]}>}>}
     *   `texts` は入れる記録の識別子 → キャラクターファイルのテキスト。`missingParts` は絵が無いパーツのあるキャラクター（`included` の順）
     */
    async buildProjectFiles(plan) {
        const collected = await this.#collectSprites({ canvasIds: plan.canvasIds, openSprite: plan.openSprite });
        const texts = new Map();
        const missingParts = [];
        for (const record of plan.included) {
            const { text, missingPartNames } = this.#assembleText(
                { record, canvases: plan.canvases }, collected.sprites
            );
            texts.set(record.id, text);
            if (missingPartNames.length > 0) {
                missingParts.push({ characterName: record.name, partNames: missingPartNames });
            }
        }
        return { texts, missingParts };
    }

    /**
     * 押した時点の材料（記録・一覧・計画・開いているキャンバスのスプライト）を同期で取る。
     * @param {{characterId: string, openCanvas: {id: (string|null), items: Array<Object>}, includeHidden: boolean}} params - 依頼
     * @returns {({record: Object, canvases: Array<{id: string, name: string}>, plan: Object, openSprite: ({id: string, sprite: ExportedSprite}|null)}|null)} 記録が無ければ `null`
     */
    #prepare({ characterId, openCanvas, includeHidden }) {
        const record = this.#characterLibrary.listDocuments().find((entry) => entry.id === characterId);
        if (record === undefined) {
            return null;
        }
        const canvases = this.#listCanvases();
        const plan = planCharacterCanvases({
            parts: listParts(record), canvases, includeHidden, toNameKey: this.#toNameKey
        });
        const openSprite = plan.blockedCanvasNames.length > 0 ? null : this.#buildOpenSprite(plan.canvasIds, openCanvas);
        return { record, canvases, plan, openSprite };
    }

    /**
     * キャンバスの一覧（`{id, name}` だけの新しい並び）を取る。
     * @returns {Array<{id: string, name: string}>}
     */
    #listCanvases() {
        return this.#canvasLibrary.getState().canvases.map((canvas) => ({ id: canvas.id, name: canvas.name }));
    }

    /**
     * 開いているキャンバスが使うキャンバスにあれば、そのスプライトを組み立てる。
     * @param {string[]} canvasIds - 使うキャンバスの識別子
     * @param {{id: (string|null), items: Array<Object>}} openCanvas - 開いているキャンバス
     * @returns {({id: string, sprite: ExportedSprite}|null)}
     */
    #buildOpenSprite(canvasIds, openCanvas) {
        if (openCanvas && openCanvas.id !== null && canvasIds.includes(openCanvas.id)) {
            return { id: openCanvas.id, sprite: this.#buildSpriteModule(openCanvas.items) };
        }
        return null;
    }

    /**
     * 使うキャンバスのスプライトを集める。開いている物は組み立て済みを使い、ほかは `readCanvasDocument` で1つずつ順に1回読む。
     * @param {{canvasIds: string[], openSprite: ({id: string, sprite: ExportedSprite}|null)}} params - 材料
     * @returns {Promise<{sprites: Map<string, ExportedSprite>, completeIds: string[], incompleteIds: string[]}>}
     *   `sprites` は入れられる（`'unreadable'` でない）物。`completeIds` は全部を入れた物（開いている物と `'empty'`・`'all'`）、
     *   `incompleteIds` は `'partial'`・`'unreadable'`（どちらも `canvasIds` の順）
     */
    async #collectSprites({ canvasIds, openSprite }) {
        const sprites = new Map();
        const completeIds = [];
        const incompleteIds = [];
        for (const id of canvasIds) {
            if (openSprite !== null && openSprite.id === id) {
                sprites.set(id, openSprite.sprite);
                completeIds.push(id);
                continue;
            }
            const result = await this.#canvasLibrary.readCanvasDocument(id);
            const kind = classifyStoredCanvas(result);
            if (kind === 'unreadable') {
                incompleteIds.push(id);
                continue;
            }
            sprites.set(id, this.#buildSpriteModule(result.items));
            if (kind === 'partial') {
                incompleteIds.push(id);
            } else {
                completeIds.push(id);
            }
        }
        return { sprites, completeIds, incompleteIds };
    }

    /**
     * キャラクターファイルのテキストと、絵が無いパーツの名前を作る。
     * @param {{record: Object, canvases: Array<{id: string, name: string}>}} prepared - 記録とキャンバスの一覧
     * @param {Map<string, ExportedSprite>} sprites - 読めたキャンバスの識別子 → スプライト
     * @returns {{text: string, missingPartNames: string[]}}
     */
    #assembleText({ record, canvases }, sprites) {
        const parts = listParts(record);
        const { moduleParts, missingPartNames } = assembleCharacterModuleParts({
            parts,
            canvases,
            sprites,
            toSpriteFileName: (name) => this.#fileIO.toSpriteModuleFileName(name)
        });
        const characterAnchors = assembleModuleCharacterAnchors({
            parts,
            characterAnchors: listCharacterAnchors(record),
            findCharacterAnchorParentPart: this.#findCharacterAnchorParentPart,
            toCharacterAnchorWorldPose: this.#toCharacterAnchorWorldPose
        });
        return { text: this.#toCharacterModuleText({ parts: moduleParts, characterAnchors }), missingPartNames };
    }
}

/**
 * 記録のパーツの並びを取る（配列でなければ空）。
 * @param {{document: ({parts: Array<Object>}|undefined)}} record - キャラクターの記録
 * @returns {Array<Object>}
 */
function listParts(record) {
    return record.document && Array.isArray(record.document.parts) ? record.document.parts : [];
}

/**
 * 記録のアンカーの並びを取る（配列でなければ空）。`anchors` は記録の中身のキー。
 * @param {{document: ({anchors: Array<Object>}|undefined)}} record - キャラクターの記録
 * @returns {Array<Object>}
 */
function listCharacterAnchors(record) {
    return record.document && Array.isArray(record.document.anchors) ? record.document.anchors : [];
}
