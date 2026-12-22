/**
 * 責務：キャンバス・プロジェクト・フォルダ（キャラクターの名前も `CharacterListRules`・`CharacterLibrary` が使う）の名前の規則（正規化・同じ名前の判定・新しい名前・番号を足した名前）を、状態を持たない関数として提供する。
 * import は `CanvasTreeRules` だけ。キャンバス名の比べ方は引数 `toNameKey` で受け取り（呼ぶ側が `io/DocumentFileIO` の `toCanvasNameKey` を渡す）、`io/` を知らない。
 */
import {
    NODE_KIND,
    compareNodeNames,
    getContainerKind,
    listSubtree,
    resolveParentId,
    resolveProjectId
} from './CanvasTreeRules.js';

/**
 * 名前の最大文字数（`Array.from` で数えた文字数。サロゲートペアを1文字と数える）。
 * キャンバス・プロジェクト・フォルダで共通（キャラクターの名前も `normalizeName` を通すので同じ長さになる）。唯一の定義箇所（export しない）。
 * @type {number}
 */
const NAME_MAX_LENGTH = 100;

/**
 * 新しいプロジェクトの名前の接頭辞（`'プロジェクト ' + n`）。唯一の定義箇所（export しない）。
 * @type {string}
 */
const NEW_PROJECT_NAME_PREFIX = 'プロジェクト ';

/**
 * 新しいフォルダの名前の接頭辞（`'フォルダ ' + n`）。唯一の定義箇所（export しない）。
 * @type {string}
 */
const NEW_FOLDER_NAME_PREFIX = 'フォルダ ';

/**
 * 新しいキャンバスの名前の接頭辞（`'無題 ' + n`。半角スペース1つ）。唯一の定義箇所（export しない）。
 * @type {string}
 */
const UNTITLED_CANVAS_NAME_PREFIX = '無題 ';

/**
 * 名前を持つキャンバスの要約。
 * @typedef {Object} NamedCanvas
 * @property {string} id - キャンバスの識別子
 * @property {string} name - キャンバス名
 */

/**
 * キャンバス名の比べ方（書き出すファイル名が同じになるかの比べ方）。`io/DocumentFileIO` の `toCanvasNameKey` を渡す。
 * @callback NameKeyFunction
 * @param {string} name - キャンバス名
 * @returns {string} 同じ名前なら同じになる値
 */

/**
 * 名前の正規化（キャンバス・プロジェクト・フォルダ共通の唯一の規則。キャラクターの名前も `CharacterListRules`・`CharacterLibrary` がこれを使う）。
 * 前後の空白を除き、100文字を超える場合は先頭から切り詰め（`Array.from` でサロゲートペアを分断しない）、
 * 切り詰めで末尾に残った空白も除く。
 * @param {*} rawName - 名前の候補
 * @returns {string} 正規化した名前（文字列でない・空白のみなら空文字列）
 */
export function normalizeName(rawName) {
    if (typeof rawName !== 'string') {
        return '';
    }
    return Array.from(rawName.trim()).slice(0, NAME_MAX_LENGTH).join('').trimEnd();
}

/**
 * プロジェクト・フォルダの名前の比べ方。正規化し、大文字と小文字の違いを除く。
 * @param {*} name - 名前
 * @returns {string}
 */
export function toNodeNameKey(name) {
    return normalizeName(name).toLowerCase();
}

/**
 * 同じプロジェクトの中で、`name` と同じ名前のキャンバスを探す。
 * 対象は `projectId` のプロジェクトに属するキャンバス（実際の親をたどる。みなしを含む）から `excludeId` を除いたもの。
 * 同じ名前が複数あるときは名前順（`compareNodeNames`）で最初の1つ。
 * @param {Object} params - 材料
 * @param {import('./CanvasTreeRules.js').CanvasTree} params.tree - 構成
 * @param {NamedCanvas[]} params.canvases - 存在するキャンバス
 * @param {string} params.projectId - プロジェクトの識別子
 * @param {string} params.name - 調べる名前
 * @param {string|null} [params.excludeId=null] - 比べから除くキャンバスの識別子（自分自身）
 * @param {NameKeyFunction} params.toNameKey - キャンバス名の比べ方
 * @returns {{id: string, name: string}|null} ぶつかるキャンバス。無ければ `null`
 */
export function findCanvasNameConflict({ tree, canvases, projectId, name, excludeId = null, toNameKey }) {
    const key = toNameKey(name);
    const sorted = [...canvases].sort(compareNodeNames);
    for (const canvas of sorted) {
        if (canvas.id === excludeId) continue;
        if (resolveProjectId(tree, canvas.id) !== projectId) continue;
        if (toNameKey(canvas.name) === key) return { id: canvas.id, name: canvas.name };
    }
    return null;
}

/**
 * 実際の親が `parentId` のフォルダのうち、`name` と同じ名前（`toNodeNameKey`）のものを探す。
 * @param {Object} params - 材料
 * @param {import('./CanvasTreeRules.js').CanvasTree} params.tree - 構成
 * @param {string} params.parentId - 親（プロジェクトかフォルダ）の識別子
 * @param {string} params.name - 調べる名前
 * @param {string|null} [params.excludeId=null] - 比べから除くフォルダの識別子（自分自身）
 * @returns {{id: string, name: string}|null} ぶつかるフォルダ。無ければ `null`
 */
export function findFolderNameConflict({ tree, parentId, name, excludeId = null }) {
    const key = toNodeNameKey(name);
    const sorted = [...tree.folders].sort(compareNodeNames);
    for (const folder of sorted) {
        if (folder.id === excludeId) continue;
        if (resolveParentId(tree, folder.id) !== parentId) continue;
        if (toNodeNameKey(folder.name) === key) return { id: folder.id, name: folder.name };
    }
    return null;
}

/**
 * プロジェクトどうしで、`name` と同じ名前（`toNodeNameKey`）のプロジェクトを探す。
 * @param {Object} params - 材料
 * @param {import('./CanvasTreeRules.js').CanvasTree} params.tree - 構成
 * @param {string} params.name - 調べる名前
 * @param {string|null} [params.excludeId=null] - 比べから除くプロジェクトの識別子（自分自身）
 * @returns {{id: string, name: string}|null} ぶつかるプロジェクト。無ければ `null`
 */
export function findProjectNameConflict({ tree, name, excludeId = null }) {
    const key = toNodeNameKey(name);
    const sorted = [...tree.projects].sort(compareNodeNames);
    for (const project of sorted) {
        if (project.id === excludeId) continue;
        if (toNodeNameKey(project.name) === key) return { id: project.id, name: project.name };
    }
    return null;
}

/**
 * 移すのをやめる理由を調べる（移す物 `nodeId` を `parentId` の中へ移すとき）。
 * 1. フォルダを移すとき、移し先 `parentId` の直下に同じ名前のフォルダ（自分を除く）があれば `{ kind: 'folder', name: 移すフォルダの名前 }`。
 * 2. 属するプロジェクトが変わるとき、移す物（キャンバスなら自分、フォルダなら中のキャンバスすべて）のうち、
 *    移し先のプロジェクトのキャンバスと `toNameKey` が同じものがあれば `{ kind: 'canvas', name: 移す側のキャンバスの名前 }`（名前順で最初）。
 * 移す物どうしの重複は見ない（今ある重複は触らない）。プロジェクトは移せないので `null`。
 * 注：2. の `canvas` の理由は、`CanvasTreeRules.resolveDropParent` が別のプロジェクトへの移動を落とせない（`null`）判定にするため、
 * 今は `CanvasLibrary.moveNode` から通らない。将来、別のプロジェクトへの移動を足すときのために残している。
 * @param {Object} params - 材料
 * @param {import('./CanvasTreeRules.js').CanvasTree} params.tree - 構成
 * @param {NamedCanvas[]} params.canvases - 存在するキャンバス
 * @param {string} params.nodeId - 移すフォルダかキャンバスの識別子
 * @param {string} params.parentId - 移し先（プロジェクトかフォルダ）の識別子
 * @param {NameKeyFunction} params.toNameKey - キャンバス名の比べ方
 * @returns {{kind: 'folder'|'canvas', name: string}|null} やめる理由。移せるなら `null`
 */
export function findMoveConflict({ tree, canvases, nodeId, parentId, toNameKey }) {
    if (getContainerKind(tree, nodeId) === NODE_KIND.PROJECT) return null;
    const folder = tree.folders.find((item) => item.id === nodeId) || null;
    if (folder) {
        const folderConflict = findFolderNameConflict({
            tree, parentId, name: folder.name, excludeId: folder.id
        });
        if (folderConflict) return { kind: 'folder', name: folder.name };
    }
    const fromProjectId = resolveProjectId(tree, nodeId);
    const toProjectId = resolveProjectId(tree, parentId);
    if (fromProjectId === toProjectId) return null;
    const canvasIds = canvases.map((canvas) => canvas.id);
    const movingIds = folder ? new Set(listSubtree(tree, canvasIds, nodeId).canvasIds) : new Set([nodeId]);
    const moving = canvases.filter((canvas) => movingIds.has(canvas.id)).sort(compareNodeNames);
    const remaining = canvases.filter((canvas) => !movingIds.has(canvas.id));
    for (const canvas of moving) {
        const conflict = findCanvasNameConflict({
            tree, canvases: remaining, projectId: toProjectId, name: canvas.name, toNameKey
        });
        if (conflict) return { kind: 'canvas', name: canvas.name };
    }
    return null;
}

/**
 * 名前の候補を `1, 2, 3…` の順に作り、`isTaken` が偽になる最初の番号の名前を返す関数
 * （「無題 n」「プロジェクト n」「フォルダ n」の番号の探し方の唯一の定義箇所。
 * 「キャラクター n」も `CharacterListRules.nextCharacterName` がこれを使う）。
 * @param {string} prefix - 接頭辞
 * @param {function(string): boolean} isTaken - その名前がすでに使われているか
 * @returns {string}
 */
export function findFirstFreeNumberedName(prefix, isTaken) {
    for (let n = 1; ; n += 1) {
        const candidate = prefix + n;
        if (!isTaken(candidate)) return candidate;
    }
}

/**
 * 新しいキャンバスの名前「無題 n」（新規作成・名前が空のときの命名の唯一の規則）。
 * `projectId` のプロジェクトのキャンバスと `toNameKey` がぶつからない最小の正の整数 n。
 * 別のプロジェクトのキャンバスは数えない。
 * @param {Object} params - 材料
 * @param {import('./CanvasTreeRules.js').CanvasTree} params.tree - 構成
 * @param {NamedCanvas[]} params.canvases - 存在するキャンバス
 * @param {string} params.projectId - 新しいキャンバスが属するプロジェクトの識別子
 * @param {NameKeyFunction} params.toNameKey - キャンバス名の比べ方
 * @returns {string}
 */
export function nextUntitledCanvasName({ tree, canvases, projectId, toNameKey }) {
    return findFirstFreeNumberedName(
        UNTITLED_CANVAS_NAME_PREFIX,
        (name) => findCanvasNameConflict({ tree, canvases, projectId, name, toNameKey }) !== null
    );
}

/**
 * 新しいプロジェクトの名前「プロジェクト n」。ほかのプロジェクトと `toNodeNameKey` がぶつからない最小の正の整数 n。
 * @param {import('./CanvasTreeRules.js').CanvasTree} tree - 構成
 * @returns {string}
 */
export function nextProjectName(tree) {
    return findFirstFreeNumberedName(
        NEW_PROJECT_NAME_PREFIX,
        (name) => findProjectNameConflict({ tree, name }) !== null
    );
}

/**
 * 新しいフォルダの名前「フォルダ n」。同じ親のフォルダと `toNodeNameKey` がぶつからない最小の正の整数 n。
 * @param {import('./CanvasTreeRules.js').CanvasTree} tree - 構成
 * @param {string} parentId - 作る先の親（プロジェクトかフォルダ）の識別子
 * @returns {string}
 */
export function nextFolderName(tree, parentId) {
    return findFirstFreeNumberedName(
        NEW_FOLDER_NAME_PREFIX,
        (name) => findFolderNameConflict({ tree, parentId, name }) !== null
    );
}

/**
 * 名前に「 2」「 3」…を足した、`isTaken` が偽になる最初の名前（「hero」→「hero 2」）。
 * 元の名前は `normalizeName` で正規化する。足した結果が100文字を超えるときは、元の名前を切り詰めて（末尾の空白も除いて）100文字に収める。
 * @param {*} name - 元の名前
 * @param {function(string): boolean} isTaken - その名前がすでに使われている（ぶつかる）か
 * @returns {string}
 */
export function suggestNumberedName(name, isTaken) {
    const base = normalizeName(name);
    for (let n = 2; ; n += 1) {
        const suffix = ` ${n}`;
        const room = Math.max(0, NAME_MAX_LENGTH - suffix.length);
        const head = Array.from(base).slice(0, room).join('').trimEnd();
        const candidate = head + suffix;
        if (!isTaken(candidate)) return candidate;
    }
}
