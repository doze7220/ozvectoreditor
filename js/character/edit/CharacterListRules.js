/**
 * 責務：キャラクターの一覧の規則（属するプロジェクトのみなし・名前順の並び・同じ名前の判定・新しい名前・開くキャラクターと削除の後に開くキャラクターの選び方）を、状態を持たない関数として提供する。
 * import は `CanvasTreeRules`・`CanvasNameRules` だけ。名前の比べ方は引数 `toNameKey` で受け取り（呼ぶ側が `io/DocumentFileIO` の `toCanvasNameKey` を渡す）、`io/` を知らない。状態の持ち主は `CharacterLibrary`。
 */
import { compareNodeNames } from '../../common/edit/CanvasTreeRules.js';
import { findFirstFreeNumberedName, normalizeName } from '../../common/edit/CanvasNameRules.js';

/**
 * 新しいキャラクターの名前の接頭辞（`'キャラクター ' + n`。半角スペース1つ）。唯一の定義箇所（export しない）。
 * @type {string}
 */
const NEW_CHARACTER_NAME_PREFIX = 'キャラクター ';

/**
 * 一覧の規則が見るキャラクターの要約（記録のうち、一覧に要る値だけ）。
 * @typedef {Object} ListedCharacter
 * @property {string} id - キャラクターの識別子
 * @property {string} name - キャラクター名
 * @property {string} projectId - 記録に書かれたプロジェクトの識別子（空文字列や、今は無いプロジェクトの識別子もありうる）
 */

/**
 * プロジェクトの要約。
 * @typedef {Object} ListedProject
 * @property {string} id - プロジェクトの識別子
 * @property {string} name - プロジェクト名
 */

/**
 * キャラクター名の比べ方（`io/DocumentFileIO` の `toCanvasNameKey` を渡す）。
 * @callback CharacterNameKeyFunction
 * @param {string} name - キャラクター名
 * @returns {string} 同じ名前なら同じになる値
 */

/**
 * キャラクターが属するプロジェクトの識別子（みなしを含む唯一の規則）。
 * 記録の `projectId` が `projects` にあればそれ、無ければ（空文字列・消えたプロジェクト）`projects` の先頭（名前順、同じなら識別子順の一番目）。
 * 記録の `projectId` は書き直さない（この関数は求めるだけ）。
 * @param {string} recordProjectId - 記録に書かれたプロジェクトの識別子
 * @param {ListedProject[]} projects - 今あるプロジェクト
 * @returns {string|null} プロジェクトが1つも無ければ `null`
 */
export function resolveCharacterProjectId(recordProjectId, projects) {
    if (projects.some((project) => project.id === recordProjectId)) return recordProjectId;
    if (projects.length === 0) return null;
    return [...projects].sort(compareNodeNames)[0].id;
}

/**
 * `projectId` のプロジェクトに属する（みなしを含む）キャラクターを、名前順（`compareNodeNames`）で返す。引数は書き換えない。
 * @param {Object} params - 材料
 * @param {ListedCharacter[]} params.characters - 存在するキャラクター
 * @param {ListedProject[]} params.projects - 今あるプロジェクト
 * @param {string|null} params.projectId - プロジェクトの識別子
 * @returns {ListedCharacter[]} `projectId` が `null` なら空
 */
export function listProjectCharacters({ characters, projects, projectId }) {
    if (projectId === null) return [];
    return characters
        .filter((character) => resolveCharacterProjectId(character.projectId, projects) === projectId)
        .sort(compareNodeNames);
}

/**
 * 同じプロジェクトの中で、`name` と同じ名前のキャラクターを探す。
 * 対象は `projectId` のプロジェクトに属するキャラクター（みなしを含む）から `excludeId` を除いたもの。
 * 同じ名前が複数あるときは名前順（`compareNodeNames`）で最初の1つ。別のプロジェクトの名前は見ない。
 * @param {Object} params - 材料
 * @param {ListedCharacter[]} params.characters - 存在するキャラクター
 * @param {ListedProject[]} params.projects - 今あるプロジェクト
 * @param {string|null} params.projectId - プロジェクトの識別子
 * @param {string} params.name - 調べる名前
 * @param {string|null} [params.excludeId=null] - 比べから除くキャラクターの識別子（自分自身）
 * @param {CharacterNameKeyFunction} params.toNameKey - 名前の比べ方
 * @returns {{id: string, name: string}|null} ぶつかるキャラクター。無ければ `null`
 */
export function findCharacterNameConflict({ characters, projects, projectId, name, excludeId = null, toNameKey }) {
    const key = toNameKey(name);
    for (const character of listProjectCharacters({ characters, projects, projectId })) {
        if (character.id === excludeId) continue;
        if (toNameKey(character.name) === key) return { id: character.id, name: character.name };
    }
    return null;
}

/**
 * 新しいキャラクターの名前「キャラクター n」（新規作成の命名の唯一の規則）。
 * `projectId` のプロジェクトのキャラクターと `toNameKey` がぶつからない最小の正の整数 n。別のプロジェクトの名前は数えない。
 * @param {Object} params - 材料
 * @param {ListedCharacter[]} params.characters - 存在するキャラクター
 * @param {ListedProject[]} params.projects - 今あるプロジェクト
 * @param {string|null} params.projectId - 新しいキャラクターが属するプロジェクトの識別子
 * @param {CharacterNameKeyFunction} params.toNameKey - 名前の比べ方
 * @returns {string}
 */
export function nextCharacterName({ characters, projects, projectId, toNameKey }) {
    return findFirstFreeNumberedName(
        NEW_CHARACTER_NAME_PREFIX,
        (name) => findCharacterNameConflict({ characters, projects, projectId, name: normalizeName(name), toNameKey }) !== null
    );
}

/**
 * プロジェクトに入るときに開くキャラクターの識別子。
 * `preferredId`（そのプロジェクトで最後に開いていた物。文字列でなければ無視）が、そのプロジェクトのキャラクターにあればそれ、
 * 無ければ（別のプロジェクトの物・消した物を含む）名前順の先頭、キャラクターが無ければ `null`。
 * @param {Object} params - 材料
 * @param {ListedCharacter[]} params.characters - 存在するキャラクター
 * @param {ListedProject[]} params.projects - 今あるプロジェクト
 * @param {string|null} params.projectId - 入るプロジェクトの識別子
 * @param {*} params.preferredId - そのプロジェクトで最後に開いていたキャラクターの識別子
 * @returns {string|null}
 */
export function resolveOpenCharacterId({ characters, projects, projectId, preferredId }) {
    const listed = listProjectCharacters({ characters, projects, projectId });
    if (typeof preferredId === 'string' && listed.some((character) => character.id === preferredId)) return preferredId;
    return listed.length > 0 ? listed[0].id : null;
}

/**
 * 開いているキャラクターを消した後に開くキャラクターの識別子。
 * 消す前の並び（`projectId` のプロジェクトの名前順）で、消す物の次、無ければ前、どちらも無ければ `null`。
 * `deletedId` がその並びに無ければ `null`。`characters` は消す前の全キャラクター（消す物を含む）。
 * @param {Object} params - 材料
 * @param {ListedCharacter[]} params.characters - 消す前の全キャラクター
 * @param {ListedProject[]} params.projects - 今あるプロジェクト
 * @param {string|null} params.projectId - プロジェクトの識別子
 * @param {string} params.deletedId - 消すキャラクターの識別子
 * @returns {string|null}
 */
export function resolveCharacterAfterDelete({ characters, projects, projectId, deletedId }) {
    const listed = listProjectCharacters({ characters, projects, projectId });
    const index = listed.findIndex((character) => character.id === deletedId);
    if (index < 0) return null;
    if (index + 1 < listed.length) return listed[index + 1].id;
    if (index > 0) return listed[index - 1].id;
    return null;
}
