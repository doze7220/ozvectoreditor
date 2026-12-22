/**
 * 責務：キャラクターファイルから読んだデータで、キャラクターを作る・上書きする手順（名前のぶつかり・パーツのつなぎ先と見つからないパーツ・パーツとアンカー（親の番号の対応・識別子の発行）の値の読み取り・印の控え）と、
 * 読み込んだキャラクターを開いて処理中の後にキャラクターエディタを出す手順を担う。DOM・形式を知らず、import は `CharacterCanvasRules` だけ（ほかは注入）。
 */
import { resolveImportedPartLinks } from './CharacterCanvasRules.js';

/**
 * 読み込みの結果。
 * `droppedCharacterAnchorCount` は読み取りで読めずに捨てたアンカーの数（読み取りの結果のまま。無ければ0）。
 * @typedef {{status: 'imported', id: string, name: string, overwritten: boolean, missingPartNames: string[], droppedCount: number, droppedCharacterAnchorCount: number}
 *   | {status: 'canceled'} | {status: 'unavailable'} | {status: 'saveFailed'}} CharacterImportOutcome
 */

/**
 * 名前のぶつかりの答え（`resolveConflict` の約束）。
 * @typedef {{action: 'overwrite'} | {action: 'rename', name: string} | {action: 'cancel'}} CharacterConflictAnswer
 */

/**
 * キャラクターファイルの読み込みの手順の持ち主。`CharacterEditorSetup` が1つだけ生成する。
 * 読み取った中身の形（`read`）の持ち主は `io/CharacterModuleExporter` の `CharacterModuleReadResult`（型参照だけ。`io/` の働きは注入で受ける）。
 *
 * ■ 名前のぶつかり（`importCharacter`）
 *   - ファイル名から求めた名前（`fileIO.toCharacterName`）を `checkNewCharacterName` で確かめる。ぶつからなければその名前で作る。
 *   - ぶつかるときは呼ぶ側の `resolveConflict`（小窓・欄は呼ぶ側が持つ）の答えに従う：
 *     ［上書き］は前からあるキャラクター（識別子・名前・プロジェクトはそのまま）の中身を入れ替える／［リネーム］は答えの名前でもう一度確かめ直す（ぶつかる間は繰り返す）／
 *     ［キャンセル］・小窓の例外は何も作らず `'canceled'`（知らせない）。
 *
 * ■ つなぎ先と見つからないパーツ
 *   - つなぎ先は名前が決まった後に求める（`CharacterCanvasRules.resolveImportedPartLinks`。同じドロップで読み込んだキャンバスを優先し、無ければ開いているプロジェクトの同じ名前のキャンバス）。
 *   - 見つからないパーツは、`canvasName` はファイルの値のまま、`canvasId` は新しい識別子（`partEditor.createPartIdIssuer`。どのキャンバスも指さない）にする。
 *     後から同じ名前のキャンバスができれば `CharacterCanvasLink.linkMissingParts` がつなぐ。パーツの値は解釈せず `readFilePart` に任せる（範囲・既定の値は持たない）。
 *
 * ■ アンカー
 *   - 読み取ったアンカー（`read.characterAnchors`。配列でなければ空）を、読み取りの結果の並びの順に中身の `anchors` へ入れる（上書きでも上書き前のアンカーは残らない）。
 *   - 親は、読み取りの結果のパーツの番号（`parentPartIndex`）→ 新しいパーツの識別子の対応で決める（読めずに捨てたパーツは `null`）。見つかれば相対の値（`local`）、
 *     見つからなければ原点の子にして `world`（キャラ全体の値）を相対の値として読む。値の選び方・範囲・既定の値は `readFileCharacterAnchor` に任せる（持たない）。
 *   - 識別子は `characterAnchorEditor.createCharacterAnchorIdIssuer`（新しいパーツの並びを渡す）で振る。形は知らない。
 *
 * ■ 失敗の扱い
 *   - キャラクターの保存先が使えない → `'unavailable'`／一覧の読み込み中・処理中・書き込みの失敗・予期しない例外（`console.warn`） → `'saveFailed'`。reject しない。
 *   - 上書きの書き込みの失敗は、メモリの中身が新しいまま（`CharacterLibrary` が書き直す）なので上書けた扱い。
 *
 * ■ 書き出していない変更の印
 *   - 上書きしたとき、またはファイルから求めた名前のまま作ったときは、`partEditor.syncCanvasNames()` の後（パーツの名前の控えの書き直しが済んだ状態）で `marks.markExported` に控える（印が付かない）。
 *     書き直しの前に控えると、指紋が書き直しの前の中身になり、直後に印が付いてしまうため。
 *   - リネームして作ったときは控えない（ファイルから求めた名前と作った名前が違うので印が付く。キャンバスと同じ決まり）。控えの失敗は `console.warn` だけ。
 *
 * ■ 上書きと履歴
 *   - 上書きしたキャラクターが開いているキャラクターなら、`partEditor.handleDocumentReplaced()` で取り消しの履歴・選択を空にする（入れ替え前の中身へ取り消せないようにする）。
 *
 * ■ 開く・出す（`openImported`・`showOpenedCharacter`）
 *   - 作った・上書きしたキャラクターを開くのは、作る手順の後に呼ぶ側が `openImported` で行う（ドロップでは最後の1つだけ）。
 *   - キャラクターエディタへの切り替えは、ファイル操作の処理中が終わった後でないと断られる（`canSwitchEditorMode`）ので、開くときは「出す予定」を立てるだけにし、
 *     `CanvasFileOperations` が処理中を終えた直後に `showOpenedCharacter()` を呼んで切り替える。予定が無ければ何もしない。
 *
 * 依存の制約:
 *   - import は `CharacterCanvasRules` だけ。一覧・パーツの口・印・形式の読み取りは注入で受ける。DOM に触れない。
 */
export class CharacterImporter {
    /** @type {Object} */
    #characterLibrary;

    /** @type {Object} */
    #canvasLink;

    /** @type {Object} */
    #partEditor;

    /** @type {Object} */
    #marks;

    /** @type {Object} */
    #fileIO;

    /** @type {(name: string) => string} */
    #toNameKey;

    /** @type {Function} */
    #readFilePart;

    /** @type {Function} */
    #readFileCharacterAnchor;

    /** @type {Object} */
    #characterAnchorEditor;

    /** @type {Function} */
    #createEmptyDocument;

    /** @type {() => *} */
    #switchToCharacter;

    /**
     * 開いたキャラクターをキャラクターエディタへ出す予定があるか。
     * @type {boolean}
     */
    #showPending = false;

    /**
     * @param {Object} deps - 注入する依存
     * @param {Object} deps.characterLibrary - `CharacterLibrary`（`getState`・`checkNewCharacterName`・`createCharacterFromFile`・`overwriteCharacterFromFile`・`openCharacter`・`listDocuments`）
     * @param {Object} deps.canvasLink - `CharacterCanvasLink`（`listProjectCanvases`）
     * @param {Object} deps.partEditor - `CharacterPartEditor`（`createPartIdIssuer`・`syncCanvasNames`・`handleDocumentReplaced`）
     * @param {Object} deps.characterAnchorEditor - `CharacterAnchorEditor`（使う口は `createCharacterAnchorIdIssuer` だけ）
     * @param {Object} deps.marks - `CharacterExportMarks`（`markExported`）
     * @param {Object} deps.fileIO - `io/DocumentFileIO`（`toCharacterName`）
     * @param {(name: string) => string} deps.toNameKey - 名前を比べる元へ直す関数
     * @param {Function} deps.readFilePart - `io/CharacterSerializer.readFilePart`
     * @param {Function} deps.readFileCharacterAnchor - `io/CharacterSerializer.readFileCharacterAnchor`
     * @param {Function} deps.createEmptyDocument - `io/CharacterSerializer.createEmptyDocument`
     * @param {() => *} deps.switchToCharacter - キャラクターエディタへ切り替える（`EditorModeWiring.switchTo` を包んだ物）
     */
    constructor({ characterLibrary, canvasLink, partEditor, characterAnchorEditor, marks, fileIO, toNameKey, readFilePart, readFileCharacterAnchor, createEmptyDocument, switchToCharacter }) {
        this.#characterAnchorEditor = characterAnchorEditor;
        this.#readFileCharacterAnchor = readFileCharacterAnchor;
        this.#characterLibrary = characterLibrary;
        this.#canvasLink = canvasLink;
        this.#partEditor = partEditor;
        this.#marks = marks;
        this.#fileIO = fileIO;
        this.#toNameKey = toNameKey;
        this.#readFilePart = readFilePart;
        this.#createEmptyDocument = createEmptyDocument;
        this.#switchToCharacter = switchToCharacter;
    }

    /**
     * 読み取ったキャラクターファイルの中身で、キャラクターを作る・上書きする（開かない）。reject しない。手順はクラスの説明のとおり。
     * `resolveConflict(check)` の約束：`check` は `checkNewCharacterName` の結果で、`Promise<CharacterConflictAnswer>` を返す（小窓・欄は呼ぶ側が持つ。例外は［キャンセル］扱い）。
     * @param {Object} args
     * @param {string} args.fileName - ファイル名（キャラクターの名前を求める元）
     * @param {{parts: Array<{canvasName: string, values: *}>, droppedCount: number, characterAnchors?: Array<Object>, droppedCharacterAnchorCount?: number}} args.read - 読み取った中身（`CharacterModuleReadResult` の `'ok'`。アンカーの2項目が無い前の形でも動く）
     * @param {Array<{fileCanvasName: string, id: string}>} [args.loadedCanvases] - 同じドロップで読み込めたキャンバス（`fileCanvasName` はファイルから求めた名前でリネームの前の物）
     * @param {(check: {name: string, conflict: {id: string, name: string}, projectName: string, suggestion: (string|null)}) => Promise<CharacterConflictAnswer>} args.resolveConflict - 名前がぶつかったときの答えを求める関数
     * @returns {Promise<CharacterImportOutcome>}
     */
    async importCharacter({ fileName, read, loadedCanvases = [], resolveConflict }) {
        try {
            const state = this.#characterLibrary.getState();
            if (!state.canManage) {
                return { status: 'unavailable' };
            }
            if (state.loading || state.busy) {
                return { status: 'saveFailed' };
            }
            let check = this.#characterLibrary.checkNewCharacterName(this.#fileIO.toCharacterName(fileName));
            const nameFromFile = check.name;
            let overwriteId = null;
            while (check.conflict !== null) {
                let answer;
                try {
                    answer = await resolveConflict(check);
                } catch (error) {
                    console.warn('CharacterImporter: 名前のぶつかりの答えを求める処理で例外が発生しました。', error);
                    answer = { action: 'cancel' };
                }
                const action = answer ? answer.action : 'cancel';
                if (action === 'overwrite') {
                    overwriteId = check.conflict.id;
                    break;
                }
                if (action === 'rename') {
                    check = this.#characterLibrary.checkNewCharacterName(answer.name);
                    continue;
                }
                return { status: 'canceled' };
            }

            const { document, missingPartNames } = this.#buildDocument(read, loadedCanvases);
            let id;
            let name;
            const overwritten = overwriteId !== null;
            if (overwritten) {
                if (!(await this.#characterLibrary.overwriteCharacterFromFile(overwriteId, document))) {
                    return { status: 'saveFailed' };
                }
                id = overwriteId;
                name = check.conflict.name;
                if (this.#characterLibrary.getState().openCharacterId === id) {
                    this.#partEditor.handleDocumentReplaced();
                }
            } else {
                id = await this.#characterLibrary.createCharacterFromFile(check.name, document);
                if (id === null) {
                    return { status: this.#characterLibrary.getState().canManage ? 'saveFailed' : 'unavailable' };
                }
                name = check.name;
            }

            if (overwritten || name === nameFromFile) {
                this.#markImported(id);
            }
            const droppedCharacterAnchorCount = typeof read.droppedCharacterAnchorCount === 'number' ? read.droppedCharacterAnchorCount : 0;
            return { status: 'imported', id, name, overwritten, missingPartNames, droppedCount: read.droppedCount, droppedCharacterAnchorCount };
        } catch (error) {
            console.warn('CharacterImporter: キャラクターファイルを読み込む処理で予期しないエラーが発生しました。', error);
            return { status: 'saveFailed' };
        }
    }

    /**
     * 読み込んだキャラクターを開き、成功したらキャラクターエディタへ出す予定を立てる。
     * 開いているキャラクターなら開かずに真。
     * `CharacterFileOperations` の受け口を通さず `characterLibrary.openCharacter` を直接呼ぶ理由：この呼び出しは `CanvasFileOperations` の
     * `openFile`・`importDrop` の処理中に走るので、受け口（ファイル操作の処理中は `openCharacter` を断る）を通すと必ず断られる。処理中の受理は呼ぶ側の `CanvasFileOperations` で済んでいる。
     * @param {string} id - 開くキャラクターの識別子
     * @returns {Promise<boolean>} 開いたか（例外は偽）
     */
    async openImported(id) {
        let opened;
        try {
            opened = this.#characterLibrary.getState().openCharacterId === id || await this.#characterLibrary.openCharacter(id) === true;
        } catch (error) {
            console.warn('CharacterImporter: 読み込んだキャラクターを開く処理で例外が発生しました。', error);
            return false;
        }
        if (opened) {
            this.#showPending = true;
        }
        return opened;
    }

    /**
     * 出す予定があれば、キャラクターエディタへ切り替える（今キャラクターエディタなら何も起きない）。予定が無ければ何もせず偽。
     * 呼ぶのは `CanvasFileOperations` が `openFile`・`importDrop` の処理中を終えた直後だけ
     * （処理中は `canSwitchEditorMode` が切り替えを断るため、処理中の中では切り替えない）。切り替えの例外は `console.warn` だけ。
     * @returns {boolean} 切り替えを試みたか
     */
    showOpenedCharacter() {
        if (!this.#showPending) {
            return false;
        }
        this.#showPending = false;
        try {
            this.#switchToCharacter();
        } catch (error) {
            console.warn('CharacterImporter: キャラクターエディタへの切り替えで例外が発生しました。', error);
        }
        return true;
    }

    /**
     * 読み取ったパーツから、キャラクターの中身と見つからないパーツの名前を組み立てる。
     * @param {{parts: Array<{canvasName: string, values: *}>, characterAnchors?: Array<Object>}} read - 読み取った中身
     * @param {Array<{fileCanvasName: string, id: string}>} loadedCanvases - 同じドロップで読み込めたキャンバス
     * @returns {{document: Object, missingPartNames: string[]}}
     */
    #buildDocument(read, loadedCanvases) {
        const links = resolveImportedPartLinks({
            canvasNames: read.parts.map((part) => part.canvasName),
            loadedCanvases,
            projectCanvases: this.#canvasLink.listProjectCanvases(),
            toNameKey: this.#toNameKey
        });
        const issue = this.#partEditor.createPartIdIssuer();
        const parts = [];
        const missingPartNames = [];
        /** 読み取りの結果の `parts` の番号 → 新しいパーツの識別子（読めずに捨てた物は `null`） */
        const newPartIds = [];
        read.parts.forEach((filePart, index) => {
            const link = links[index];
            const part = this.#readFilePart({
                id: issue(),
                canvasId: link ? link.id : issue(),
                canvasName: link ? link.name : filePart.canvasName,
                values: filePart.values
            });
            if (part === null) {
                newPartIds.push(null);
                return;
            }
            newPartIds.push(part.id);
            parts.push(part);
            if (!link) {
                missingPartNames.push(part.name ?? filePart.canvasName);
            }
        });
        const characterAnchors = this.#buildCharacterAnchors(read, parts, newPartIds);
        return { document: { ...this.#createEmptyDocument(), parts, anchors: characterAnchors }, missingPartNames };
    }

    /**
     * 読み取ったアンカーから、キャラクターの中身のアンカーの並びを組み立てる（読み取りの結果の並びの順）。
     * 親は `parentPartIndex`（読み取りの結果の `parts` の番号）を `newPartIds` で新しいパーツの識別子に直す。見つかれば相対の値（`local`）、
     * 見つからなければ（番号でない・範囲の外・`null`・パーツが読めずに捨てられた）原点の子として `world` を相対の値にする。値の読み取りは `readFileCharacterAnchor` に任せる。
     * 識別子は新しいパーツの並びを渡して発行し、パーツの識別子ともほかのアンカーとも重ならない。`read.characterAnchors` が配列でなければ空。
     * @param {{characterAnchors?: *}} read - 読み取った中身
     * @param {Array<{id: string}>} parts - 読み込む新しいパーツ
     * @param {Array<string|null>} newPartIds - 読み取りの結果の `parts` の番号 → 新しいパーツの識別子
     * @returns {Object[]} アンカーの並び
     */
    #buildCharacterAnchors(read, parts, newPartIds) {
        const characterAnchors = [];
        if (!Array.isArray(read.characterAnchors)) {
            return characterAnchors;
        }
        const issue = this.#characterAnchorEditor.createCharacterAnchorIdIssuer(parts);
        for (const fileCharacterAnchor of read.characterAnchors) {
            const parentId = Number.isInteger(fileCharacterAnchor.parentPartIndex) ? (newPartIds[fileCharacterAnchor.parentPartIndex] ?? null) : null;
            const characterAnchor = this.#readFileCharacterAnchor({
                id: issue(),
                name: fileCharacterAnchor.name,
                parentId,
                values: parentId === null ? fileCharacterAnchor.world : fileCharacterAnchor.local
            });
            if (characterAnchor !== null) {
                characterAnchors.push(characterAnchor);
            }
        }
        return characterAnchors;
    }

    /**
     * 作った・上書きしたキャラクターを、書き出していない変更の印が付かないように控える（名前の控えの書き直しの後）。
     * 一覧の読み込み中・記録が無いときは控えない。例外は `console.warn` だけ（印が付いたまま）。
     * @param {string} id - キャラクターの識別子
     * @returns {void}
     */
    #markImported(id) {
        try {
            this.#partEditor.syncCanvasNames();
            if (this.#characterLibrary.getState().loading) {
                return;
            }
            const record = this.#characterLibrary.listDocuments().find((entry) => entry.id === id);
            if (record) {
                this.#marks.markExported([record]);
            }
        } catch (error) {
            console.warn('CharacterImporter: 書き出していない変更の印の控えで例外が発生しました。', error);
        }
    }
}
