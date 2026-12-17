/**
 * 責務：キャンバスとキャラクターファイルを zip に入れるときのパスの一覧（プロジェクト・フォルダの zip の包み方・同じフォルダの合わせ方・ぶつかりの番号と、キャラクター一式の zip）と、ブラウザ内の記録の読み込み結果の分類を、状態を持たない関数として提供する。
 * 親・並びは `CanvasTreeRules` の行を使い、名前の変え方とパスの比べ方は引数で受け取る。DOM・保存先を知らず、何も import しない。
 */

/**
 * zip の中の入れ物の1つ（プロジェクトかフォルダ。`CanvasLibrary.describeContainer` の値のうち本関数が使う部分）。
 * @typedef {Object} CanvasZipContainer
 * @property {'project'|'folder'} kind - 入れ物の種類（プロジェクトは包まず、フォルダはフォルダ名のフォルダ1つで包む）
 * @property {string} id - 入れ物の識別子
 * @property {string} name - 入れ物の名前
 */

/**
 * zip の中の項目（並び順に返す）。
 * フォルダは `path` が `/` で終わる。キャンバス・キャラクターの `name` は元の名前（知らせに使う。`path` は名前を変えた後のパス）。
 * @typedef {{kind: 'folder', path: string} | {kind: 'canvas', id: string, name: string, path: string} | {kind: 'character', id: string, name: string, path: string}} CanvasZipEntry
 */

/**
 * 記録の読み込み結果の分類。
 * @typedef {'unreadable'|'empty'|'partial'|'all'} StoredCanvasClass
 */

/** 同じパスにぶつかったときに付ける番号の最初（` (2)`）。 */
const FIRST_COLLISION_NUMBER = 2;

/**
 * 使われていない最小の番号を付けた名前を求める。
 * `makePath(number)` が返すパスの比べ方の元（`toPathKey`）が `usedKeys` に無い最初の番号（2から）を使う。
 * @param {(number: number) => string} makePath - 番号を付けたパスを作る関数
 * @param {Set<string>} usedKeys - 使われているパスの比べ方の元の集合
 * @param {(path: string) => string} toPathKey - パスの比べ方の元
 * @returns {string} 使われていない番号を付けたパス
 */
function findFreeNumberedPath(makePath, usedKeys, toPathKey) {
    let number = FIRST_COLLISION_NUMBER;
    for (;;) {
        const path = makePath(number);
        if (!usedKeys.has(toPathKey(path))) return path;
        number += 1;
    }
}

/**
 * 同じパスにぶつからないファイルのパスを求める。ぶつかるときはファイル名の最後の `.` の前
 * （`.` が無ければ末尾）に ` (2)`・` (3)`… の使われていない最小の番号を付ける（例 `ship.js` → `ship (2).js`）。
 * @param {string} parentPath - 親のパス（接頭辞。'' か末尾 `/` 付き）
 * @param {string} fileName - ファイル名
 * @param {Set<string>} usedKeys - 使われているパスの比べ方の元の集合
 * @param {(path: string) => string} toPathKey - パスの比べ方の元
 * @returns {string} 使われていないパス
 */
function makeFreeFilePath(parentPath, fileName, usedKeys, toPathKey) {
    const path = parentPath + fileName;
    if (!usedKeys.has(toPathKey(path))) return path;
    const dotIndex = fileName.lastIndexOf('.');
    const stem = dotIndex > 0 ? fileName.slice(0, dotIndex) : fileName;
    const extension = dotIndex > 0 ? fileName.slice(dotIndex) : '';
    return findFreeNumberedPath((number) => parentPath + stem + ' (' + number + ')' + extension, usedKeys, toPathKey);
}

/**
 * キャンバスとキャラクターファイルを zip に入れるときのパスの一覧を、zip の中の並び順で作る。引数は書き換えない。
 *
 * 親・並びを求め直さない：`rows`（`CanvasTreeRules.buildCanvasTreeRows` の結果）の順と `ancestorIds` をそのまま使う
 * （各段でフォルダが上に名前順、その下にキャンバスが名前順。親は子より前に来る）。
 * 名前の変え方の規則とパスの比べ方を持たない：`DocumentFileIO` の口（`toFolderName`・`toSpriteModuleFileName`・`toZipPathKey`）を引数で受け取る。
 *
 * 手順：
 * 1. 包み：`container.kind === 'project'` は包まない（接頭辞 ''）。`'folder'` は先頭に `toFolderName(container.name) + '/'` のフォルダ項目を出し、それを接頭辞にする。
 * 2. `rows` のうち `row.id !== container.id` かつ `row.ancestorIds` に `container.id` を含む行だけを、`rows` の順に処理する。
 *    行の親のパスは `ancestorIds[0]` のパス（入れ物自身なら接頭辞）。求めたフォルダのパスは識別子 → パスの表に控える。
 * 3. フォルダの行：`親のパス + toFolderName(row.name)`。同じパス（`toPathKey` の値が同じ）のフォルダが既にあれば同じフォルダとして合わせる
 *    （項目を出さず、先に出したパスの綴りを使う）。同じパスのファイルが既にあれば、名前の後ろに ` (2)`・` (3)`… の使われていない最小の番号を付けた新しいフォルダにする。
 *    新しいフォルダは `/` で終わる項目を出す（中身があってもなくても出す）。
 * 4. キャンバスの行：`親のパス + toCanvasFileName(row.name)`。同じパスのファイル・フォルダが既にあれば、ファイル名の最後の `.` の前に
 *    ` (2)`・` (3)`… の使われていない最小の番号を付ける（例 `ship.js` → `ship (2).js`。`.` が無ければ末尾に付ける）。知らせは出さない。
 * 5. 「使われている」は、それまでに出したファイル・フォルダのパスの `toPathKey` の値の1つの集合で見る（手順3・4の「同じパス」もこの値で比べる）。
 *
 * 6. キャラクター（任意の `characters`）：キャンバスの項目の後ろに、入れ物の一番上（プロジェクトは接頭辞 ''、フォルダは包みの下）へ
 *    `{kind: 'character', id, name, path: 接頭辞 + toCharacterFileName(name)}` を `characters` の並びのまま出す。
 *    同じパスは手順4と同じ番号の付け方で、使われているパスの集合を共有する。
 *
 * 例：プロジェクト直下にフォルダ `背景`・キャンバス `ship` → `背景/`・`背景/…`・`ship.js`。
 * フォルダ `英雄` の zip → `英雄/`・`英雄/武器/`・`英雄/武器/sword.js`・`英雄/hero.js`。
 *
 * @param {Object} params - 材料
 * @param {CanvasZipContainer} params.container - zip にする入れ物
 * @param {Array<import('./CanvasTreeRules.js').CanvasTreeRow>} params.rows - その入れ物の属するプロジェクトの、すべてを開いた一覧の行
 * @param {(name: string) => string} params.toFolderName - フォルダ名・包みのフォルダ名を1段のパスにする関数（実体 `DocumentFileIO.toFolderName`）
 * @param {(name: string) => string} params.toCanvasFileName - キャンバス名をファイル名にする関数（実体 `DocumentFileIO.toSpriteModuleFileName`）
 * @param {(path: string) => string} params.toPathKey - zip の中のパス（末尾 `/` 付きでも可）が同じになるかの比べ方の元（実体 `DocumentFileIO.toZipPathKey`）
 * @param {Array<{id: string, name: string}>} [params.characters] - 任意。入れるキャラクターの記録（既定は空。空・無いときは今と同じ並びを返す）
 * @param {(name: string) => string} [params.toCharacterFileName] - 任意。キャラクター名をファイル名にする関数（実体 `DocumentFileIO.toCharacterModuleFileName`。`characters` があるとき必須）
 * @returns {CanvasZipEntry[]} zip の中の並び順の項目
 */
export function listCanvasZipEntries({ container, rows, toFolderName, toCanvasFileName, toPathKey, characters = [], toCharacterFileName }) {
    /** @type {CanvasZipEntry[]} */
    const entries = [];
    const usedKeys = new Set();
    // フォルダの比べ方の元 → 先に出したフォルダのパス（末尾 `/` 付き）。同じフォルダを合わせるのに使う。
    const folderPathByKey = new Map();
    // 入れ物・フォルダの識別子 → そのパス（接頭辞として使う形。包まないなら ''、それ以外は末尾 `/` 付き）。
    const pathById = new Map();

    let prefix = '';
    if (container.kind === 'folder') {
        const wrapperPath = toFolderName(container.name) + '/';
        entries.push({ kind: 'folder', path: wrapperPath });
        usedKeys.add(toPathKey(wrapperPath));
        folderPathByKey.set(toPathKey(wrapperPath), wrapperPath);
        prefix = wrapperPath;
    }
    pathById.set(container.id, prefix);

    for (const row of rows) {
        if (row.id === container.id || !row.ancestorIds.includes(container.id)) continue;
        const parentPath = pathById.has(row.ancestorIds[0]) ? pathById.get(row.ancestorIds[0]) : prefix;
        if (row.kind === 'folder') {
            const baseName = toFolderName(row.name);
            const plainKey = toPathKey(parentPath + baseName + '/');
            if (folderPathByKey.has(plainKey)) {
                pathById.set(row.id, folderPathByKey.get(plainKey));
                continue;
            }
            const folderBase = usedKeys.has(plainKey)
                ? findFreeNumberedPath((number) => parentPath + baseName + ' (' + number + ')', usedKeys, (path) => toPathKey(path + '/'))
                : parentPath + baseName;
            const folderPath = folderBase + '/';
            entries.push({ kind: 'folder', path: folderPath });
            usedKeys.add(toPathKey(folderPath));
            folderPathByKey.set(toPathKey(folderPath), folderPath);
            pathById.set(row.id, folderPath);
        } else {
            const path = makeFreeFilePath(parentPath, toCanvasFileName(row.name), usedKeys, toPathKey);
            entries.push({ kind: 'canvas', id: row.id, name: row.name, path });
            usedKeys.add(toPathKey(path));
        }
    }
    for (const character of characters) {
        const path = makeFreeFilePath(prefix, toCharacterFileName(character.name), usedKeys, toPathKey);
        entries.push({ kind: 'character', id: character.id, name: character.name, path });
        usedKeys.add(toPathKey(path));
    }
    return entries;
}

/**
 * キャラクター一式の zip の項目の一覧を、zip の中の並び順で作る。引数は書き換えない。
 *
 * 並び：包みのフォルダ（`toWrapFolderName(character.name) + '/'`）→ キャラクターファイル（包み + `toCharacterFileName(character.name)`）
 * → `canvases` の順のキャンバスの JS（包み + `toCanvasFileName(canvas.name)`）。
 *
 * 番号を付けない前提：ぶつかりの番号（` (2)`…）は付けず、パスをそのまま出す。キャンバスのファイル名が互いに重ならないことは
 * 呼ぶ側の計画（`CharacterExportRules.planCharacterCanvases`）が保つ。キャンバスの JS の名前は先頭の `+` を除くので、
 * 先頭が `+` のキャラクターファイルとぶつからない。パスの組み立ては本関数だけで行い、呼ぶ側（`CharacterExporter`）は組み立てない。
 *
 * @param {Object} params - 材料
 * @param {{id: string, name: string}} params.character - 書き出すキャラクター
 * @param {Array<{id: string, name: string}>} params.canvases - 入れるキャンバス（zip に入れる順）
 * @param {(name: string) => string} params.toWrapFolderName - キャラクター名を包みのフォルダ名にする関数（実体 `DocumentFileIO.toZipFolderName` に押した日時を当てた関数）
 * @param {(name: string) => string} params.toCharacterFileName - キャラクター名をキャラクターファイル名にする関数（実体 `DocumentFileIO.toCharacterModuleFileName`）
 * @param {(name: string) => string} params.toCanvasFileName - キャンバス名をファイル名にする関数（実体 `DocumentFileIO.toSpriteModuleFileName`）
 * @returns {CanvasZipEntry[]} zip の中の並び順の項目
 */
export function listCharacterSetZipEntries({ character, canvases, toWrapFolderName, toCharacterFileName, toCanvasFileName }) {
    const wrapPath = toWrapFolderName(character.name) + '/';
    /** @type {CanvasZipEntry[]} */
    const entries = [
        { kind: 'folder', path: wrapPath },
        { kind: 'character', id: character.id, name: character.name, path: wrapPath + toCharacterFileName(character.name) }
    ];
    for (const canvas of canvases) {
        entries.push({ kind: 'canvas', id: canvas.id, name: canvas.name, path: wrapPath + toCanvasFileName(canvas.name) });
    }
    return entries;
}

/**
 * ブラウザ内の記録の読み込み結果（`CanvasLibrary.readCanvasDocument` の結果）を分類する。
 * 言葉と区切りは `CanvasFileOperations` の「読み込みの判定の表」（`#classifyRead`）と同じ。判定は `result.shapes`・`result.skipped` の件数で行い、作業データの `shapes` は見ない。
 *
 * | 読み込み結果 | 分類 |
 * |---|---|
 * | `null`（記録が無い・読み出せない）・`ok` が偽 | `'unreadable'`（入れない） |
 * | 図形が0個で、読めなかった図形が1件以上 | `'unreadable'`（入れない） |
 * | 図形・読めなかった図形とも0件 | `'empty'`（空のスプライトのJSとして入れる） |
 * | 図形が1個以上で、読めなかった図形が1件以上 | `'partial'`（読めた図形で入れ、名前を知らせに出す） |
 * | それ以外 | `'all'`（そのまま入れる） |
 *
 * @param {{ok: boolean, shapes?: Array, skipped?: Array}|null} result - `DocumentSerializer.deserialize` の結果、または `null`
 * @returns {StoredCanvasClass}
 */
export function classifyStoredCanvas(result) {
    if (result === null || result === undefined || !result.ok) return 'unreadable';
    const shapeCount = Array.isArray(result.shapes) ? result.shapes.length : 0;
    const skippedCount = Array.isArray(result.skipped) ? result.skipped.length : 0;
    if (shapeCount === 0 && skippedCount > 0) return 'unreadable';
    if (shapeCount === 0 && skippedCount === 0) return 'empty';
    if (skippedCount > 0) return 'partial';
    return 'all';
}
