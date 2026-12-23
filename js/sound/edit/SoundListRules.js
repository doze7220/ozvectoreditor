/**
 * 責務: 音の一覧の規則（属するプロジェクトのみなし・名前順の並び・同じ名前の比べ方・選択の移り方）を、状態を持たない関数として提供する。
 * 引数は書き換えない。一覧・選択の状態は持たない。
 */
import { compareNodeNames } from '../../common/edit/CanvasTreeRules.js';

/**
 * 音の一覧に要る値（中身を含まない）。
 * `js/sound/io/SoundStorage.js` の `SoundStorageSummary` と同じ形の二重定義（値を足す・変えるときは両方をそろえること）。
 * @typedef {Object} SoundSummary
 * @property {string} id - 音の識別子
 * @property {string} projectId - 記録に書かれたプロジェクトの識別子（今は無いプロジェクトの識別子もありうる）
 * @property {string} name - 拡張子まで含むファイル名
 * @property {import('../../common/core/SoundFileRules.js').SoundFileKind} kind - 種類
 * @property {number} revision - 中身を書くたびに1増える数
 */

/**
 * プロジェクトの要約。
 * @typedef {Object} SoundProject
 * @property {string} id - プロジェクトの識別子
 * @property {string} name - プロジェクト名
 */

/**
 * 音が属するプロジェクトの識別子（みなしを含む唯一の規則）。
 * 記録の `projectId` が `projects` にあればそれ、無ければ一番目のプロジェクト。記録は書き直さない。
 * @param {{ projectId: string }} sound - 音
 * @param {SoundProject[]} projects - 今あるプロジェクト（名前順。先頭が一番目）
 * @returns {string|null} プロジェクトが1つも無ければ `null`
 */
export function resolveSoundProjectId(sound, projects) {
    if (projects.some((project) => project.id === sound.projectId)) return sound.projectId;
    return projects.length > 0 ? projects[0].id : null;
}

/**
 * プロジェクトに属する（みなしを含む）音を名前順で返す。
 * 一覧・数・プロジェクトの削除で消す物は、全部この関数で求める（ほかで数え直さない）。
 * @param {SoundSummary[]} sounds - 全部の音
 * @param {SoundProject[]} projects - 今あるプロジェクト（名前順）
 * @param {string|null} projectId - プロジェクトの識別子
 * @returns {SoundSummary[]} 新しい配列。`projectId` が `null` なら空
 */
export function listProjectSounds(sounds, projects, projectId) {
    if (projectId === null) return [];
    return sounds
        .filter((sound) => resolveSoundProjectId(sound, projects) === projectId)
        .sort(compareNodeNames);
}

/**
 * 同じ名前かを比べる値（唯一の比べ方）。ファイル名全体を、大文字と小文字を区別せずに比べる。
 * キャンバスの名前の比べ方は使わない（先頭の記号を除くので、別の音を差し替えてしまう）。
 * @param {string} name - ファイル名
 * @returns {string} 同じ名前なら同じになる値
 */
export function toSoundNameKey(name) {
    return name.toLowerCase();
}

/**
 * 1つのプロジェクトの音の中から、同じ名前の音を探す。
 * @param {SoundSummary[]} projectSounds - プロジェクトの音（`listProjectSounds` の結果）
 * @param {string} name - ファイル名
 * @returns {SoundSummary|null} 同じ名前が複数あれば並びの最初の1つ。無ければ `null`
 */
export function findSoundByName(projectSounds, name) {
    const key = toSoundNameKey(name);
    return projectSounds.find((sound) => toSoundNameKey(sound.name) === key) ?? null;
}

/**
 * 選んでいる音を消した後に選ぶ音。消す前の並びの次、無ければ前。
 * @param {string[]} ids - 消す前の並び（消す音を含む）
 * @param {string} deletedId - 消す音の識別子
 * @returns {string|null} どちらも無い・`deletedId` が並びに無ければ `null`
 */
export function resolveSoundAfterDelete(ids, deletedId) {
    const index = ids.indexOf(deletedId);
    if (index < 0) return null;
    return ids[index + 1] ?? ids[index - 1] ?? null;
}

/**
 * 矢印キーで移った後に選ぶ音。端では止まる。
 * 何も選んでいない（`selectedId` が並びに無い）ときは、下へは先頭、上へは末尾。
 * @param {string[]} ids - 一覧の並び
 * @param {string|null} selectedId - 選んでいる音
 * @param {-1|1} direction - `-1` は上、`1` は下
 * @returns {string|null} 一覧が空なら `null`
 */
export function resolveSoundByArrow(ids, selectedId, direction) {
    if (ids.length === 0) return null;
    const index = ids.indexOf(selectedId);
    if (index < 0) return direction > 0 ? ids[0] : ids[ids.length - 1];
    return ids[Math.min(ids.length - 1, Math.max(0, index + direction))];
}

/**
 * 読み込んだ後に選ぶ音。選んでいる音が並びにあればそのまま、無ければ読み込んだ音のうち並びの最初の物。
 * @param {Object} params - 材料
 * @param {string[]} params.ids - 読み込んだ後の一覧の並び（名前順）
 * @param {string|null} params.selectedId - 選んでいる音
 * @param {string[]} params.importedIds - 読み込んだ音
 * @returns {string|null} どちらも無ければ `null`
 */
export function resolveSelectionAfterImport({ ids, selectedId, importedIds }) {
    if (ids.includes(selectedId)) return selectedId;
    return ids.find((id) => importedIds.includes(id)) ?? null;
}

/**
 * プロジェクトが変わった後の選択。変われば外れる。
 * @param {string|null} previousProjectId - 前に開いていたプロジェクト
 * @param {string|null} nextProjectId - 今開いているプロジェクト
 * @param {string|null} selectedId - 選んでいる音
 * @returns {string|null}
 */
export function resolveSelectionAfterProjectChange(previousProjectId, nextProjectId, selectedId) {
    return previousProjectId === nextProjectId ? selectedId : null;
}
