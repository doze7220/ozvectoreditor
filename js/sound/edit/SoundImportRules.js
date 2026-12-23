/**
 * 責務: 音の読み込みの計画（読む順・同じ名前の除き方・読む前に決まる報告の区分・読み込んだ数）を、状態を持たない関数として提供する。
 * ファイルの中身は読まない。引数は書き換えない。
 */
import { compareNodeNames } from '../../common/edit/CanvasTreeRules.js';
import { resolveSoundFileKind } from '../../common/core/SoundFileRules.js';
import { toSoundNameKey } from './SoundListRules.js';

/**
 * 読み終えた落としたフォルダ。
 * `js/common/io/DroppedItemReader.js` の `DroppedFolder` と同じ形の二重定義（そろえること。`edit/` は `common/io/` を型参照しない）。
 * @typedef {Object} SoundDroppedFolder
 * @property {string} name - フォルダの名前
 * @property {SoundDroppedFolder[]} folders - 中のフォルダ
 * @property {Array<{ name: string, file: (Object|null) }>} files - 中のファイル。`file` は得られなければ `null`
 * @property {boolean} incomplete - 中身の一覧を最後まで読めなかったか
 */

/**
 * 読み込みの結果の小窓の中身（区分ごとの名前の並び）。
 * `js/common/palette/DropReportDialog.js` の `SoundDropReport`・`REPORT_SECTIONS` と揃える（二重定義。区分を足す・変えるときは両方）。
 * @typedef {Object} SoundImportReport
 * @property {string[]} soundNotAudio - 音のファイルではないため読まなかったバラのファイル
 * @property {string[]} soundDuplicates - 同じ名前が複数あるため読まなかったファイル
 * @property {string[]} soundUnreadable - 読み取れなかったファイル（フォルダは末尾 `/`）
 * @property {string[]} soundSaveFailed - 保存できなかったファイル
 * @property {string[]} soundlessFolders - 音が1つも無かった落としたフォルダ（末尾 `/`）
 */

/**
 * 読み込むファイル1件。
 * @typedef {Object} SoundImportItem
 * @property {string} name - ファイル名（一覧の名前になる）
 * @property {import('../../common/core/SoundFileRules.js').SoundFileKind} kind - 種類
 * @property {Object} file - 中身を読むファイル
 * @property {string} label - 報告に出す名前（バラは名前、フォルダの中は `効果音/武器/shot.wav` の形）
 */

/**
 * 空の報告を作る。呼ぶたびに新しい配列を返す。
 * @returns {SoundImportReport}
 */
export function createEmptySoundImportReport() {
    return {
        soundNotAudio: [],
        soundDuplicates: [],
        soundUnreadable: [],
        soundSaveFailed: [],
        soundlessFolders: []
    };
}

/**
 * 報告がすべて空か（小窓を出さなくてよいか）。
 * @param {SoundImportReport} report - 調べる報告
 * @returns {boolean}
 */
export function isSoundImportReportEmpty(report) {
    return Object.values(report).every((names) => names.length === 0);
}

/**
 * 知らせに出す数を、1件ごとの保存の結果から決める。読み込んだ数は、追加と差し替えの合計（保存できなかった物は数えない）。
 * @param {Array<'added'|'replaced'|'failed'>} results - 1件ごとの保存の結果
 * @returns {{ importedCount: number, replacedCount: number }}
 */
export function countSoundImport(results) {
    const replacedCount = results.filter((result) => result === 'replaced').length;
    const addedCount = results.filter((result) => result === 'added').length;
    return { importedCount: addedCount + replacedCount, replacedCount };
}

/**
 * 名前の並びで複製を並べ替える。大文字と小文字だけが違う名前は文字コードの順、全く同じ名前は渡された順。
 * @template T
 * @param {T[]} items - 並べる物
 * @param {function(T): string} getName - 名前を返す関数
 * @returns {T[]} 新しい配列
 */
function sortByName(items, getName) {
    /**
     * 比べに使う形にする。
     * @param {T} item - 並べる物
     * @returns {{ id: string, name: string }}
     */
    const toNode = (item) => ({ id: getName(item), name: getName(item) });
    return [...items].sort((a, b) => compareNodeNames(toNode(a), toNode(b)));
}

/**
 * 落とした・選んだ物から、読み込むファイルと読む順を決める。
 * 1. 同じ入力なら、渡す順によらず同じ順になる（全く同じ名前のバラのファイル・落としたフォルダどうしは渡された順）。
 * 2. バラのファイル（名前順）が先。音でなければ `soundNotAudio`。
 * 3. 次に落としたフォルダ（名前順）。1つのフォルダの中は上の段から（幅優先。同じ段は、上の段の順、その中でフォルダの名前順）、
 *    フォルダの中のファイルは名前順。音でないファイルは黙って飛ばす。
 * 4. `toSoundNameKey` が同じ物は最初の1つだけを残し、ほかは `soundDuplicates`。最初の1つが読み取れなくても繰り上げない。
 * 5. `file` が無い物と、中身を最後まで読めなかったフォルダ（末尾 `/`）は `soundUnreadable`。
 *    音が1つも無く、最後まで読めた落としたフォルダは `soundlessFolders`。
 * @param {Object} params - 材料
 * @param {Object[]} params.files - バラのファイル
 * @param {SoundDroppedFolder[]} params.folders - 読み終えた落としたフォルダ
 * @param {function(Object): string} params.getFileName - ファイルの名前を返す関数
 * @returns {{ items: SoundImportItem[], report: SoundImportReport }} 読む順の並びと、読む前に決まる報告
 */
export function planSoundImport({ files, folders, getFileName }) {
    const items = [];
    const report = createEmptySoundImportReport();
    const usedKeys = new Set();
    /**
     * 音のファイル1件を、読む物か報告のどれかに振り分ける。
     * @param {string} name - ファイル名
     * @param {import('../../common/core/SoundFileRules.js').SoundFileKind} kind - 種類
     * @param {Object|null} file - ファイル
     * @param {string} label - 報告に出す名前
     * @returns {void}
     */
    const addSound = (name, kind, file, label) => {
        const key = toSoundNameKey(name);
        if (usedKeys.has(key)) {
            report.soundDuplicates.push(label);
            return;
        }
        usedKeys.add(key);
        if (file === null) {
            report.soundUnreadable.push(label);
            return;
        }
        items.push({ name, kind, file, label });
    };

    for (const file of sortByName(files, getFileName)) {
        const name = getFileName(file);
        const kind = resolveSoundFileKind(name);
        if (kind === null) report.soundNotAudio.push(name);
        else addSound(name, kind, file, name);
    }

    for (const root of sortByName(folders, (folder) => folder.name)) {
        const queue = [{ folder: root, path: root.name }];
        let hasSound = false;
        let incomplete = false;
        for (let index = 0; index < queue.length; index += 1) {
            const { folder, path } = queue[index];
            if (folder.incomplete) {
                incomplete = true;
                report.soundUnreadable.push(`${path}/`);
            }
            for (const entry of sortByName(folder.files, (item) => item.name)) {
                const kind = resolveSoundFileKind(entry.name);
                if (kind === null) continue;
                hasSound = true;
                addSound(entry.name, kind, entry.file, `${path}/${entry.name}`);
            }
            for (const child of sortByName(folder.folders, (item) => item.name)) {
                queue.push({ folder: child, path: `${path}/${child.name}` });
            }
        }
        if (!hasSound && !incomplete) report.soundlessFolders.push(`${root.name}/`);
    }
    return { items, report };
}
