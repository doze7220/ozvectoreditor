/**
 * 責務: ドロップの読み込みの計画（ファイルの見分け・読む順・パス・下絵にする1枚・読む前に決まる一覧の区分）を、状態を持たない関数として提供する。
 * あわせて数の確認の要否と「残りも同じにする」の答えの当て方を決める。名前の見分けと画像の判定は引数の関数で受け取り、io/・core/ を知らない。
 */
import { compareNodeNames } from './CanvasTreeRules.js';

// 使い手は edit/CanvasDropImporter（計画・答えの当て方・一覧の空の判定・数の確認の要否）。
// palette/DropReportDialog.js はタスク9で作り、DropReport を二重定義する（揃えること）。
// 名前の見分け（isOpenableFileName・isSpriteModuleFileName）は io/DocumentFileIO、画像の判定（isImageFile）は core/UnderlayTransferRules が持つ。
// main.js 経由で注入された関数を引数で受け取るので、この規則は io/・core/ を import しない（実行時の import は CanvasTreeRules の compareNodeNames だけ）。
// フォルダの型参照 import('../io/DroppedItemReader.js').DroppedFolder は JSDoc の型だけで、実行時の import ではない。
// 引数は書き換えない（並べ替えは複製に対して行う）。

/**
 * バラのファイルの確認を出す境目の個数。まちがえてフォルダの中身を全部落としたときの歯止めで、技術の上での限界ではない。
 * この個数を超えたときだけ確認する（この値の唯一の定義箇所）。
 * @type {number}
 */
export const DROP_CONFIRM_FILE_COUNT = 10;

/**
 * 読む順の手順1つ。
 * - `folder`：フォルダを作る（または同じ名前に合わせる）。`parentFolderIndex` が `null` は入れる先の直下。`label` は `英雄/武器/` の形（末尾 `/`）。
 * - `canvas`：ファイルを開く（キャンバスとして読む）。バラのファイルは `parentFolderIndex: null`。`label` は `英雄/武器/sword.js`（バラは名前だけ）。
 * - `import`：`Shift` で落としたバラのファイルを今のキャンバスへインポートする。
 * @typedef {(
 *   { kind: 'folder', folderIndex: number, parentFolderIndex: (number|null), name: string, label: string }
 *   | { kind: 'canvas', parentFolderIndex: (number|null), file: Object, label: string }
 *   | { kind: 'import', file: Object, label: string }
 * )} DropStep
 */

/**
 * 一覧の小窓の中身（区分ごとの名前の並び）。`palette/DropReportDialog.js` に同じ形の二重定義がある（揃えること）。
 * @typedef {Object} DropReport
 * @property {Array<string>} unreadable 読めなかった・読まない種類のファイル（フォルダは末尾 `/`）
 * @property {Array<{ label: string, skippedCount: number }>} partial 一部の図形だけ読めたファイル
 * @property {Array<string>} noShapes 図形が読み取れなかったファイル
 * @property {Array<string>} unusedImages 下絵に使わなかった画像（2枚目以降）
 * @property {Array<string>} unavailable ブラウザに保存できないため開けなかったファイル
 * @property {Array<string>} saveFailed 保存できなかったファイル
 */

/**
 * `planDropImport` の結果。
 * @typedef {Object} DropPlan
 * @property {Array<DropStep>} steps 読む順の手順（フォルダ → バラのファイル）
 * @property {(Object|null)} underlayFile 下絵にする1枚（バラの画像の名前順の先頭）。無ければ null
 * @property {DropReport} report 読む前に決まる一覧の区分だけを入れた報告
 */

/**
 * 空の `DropReport` を作る。呼ぶたびに新しい配列を返す。
 * @returns {DropReport} どの配列も空の報告
 */
export function createEmptyDropReport() {
    return {
        unreadable: [],
        partial: [],
        noShapes: [],
        unusedImages: [],
        unavailable: [],
        saveFailed: []
    };
}

/**
 * 報告がすべて空か（一覧の小窓を出さなくてよいか）。
 * @param {DropReport} report 調べる報告
 * @returns {boolean} どの配列も空なら true
 */
export function isDropReportEmpty(report) {
    return report.unreadable.length === 0
        && report.partial.length === 0
        && report.noShapes.length === 0
        && report.unusedImages.length === 0
        && report.unavailable.length === 0
        && report.saveFailed.length === 0;
}

/**
 * バラのファイルの個数が確認を要するか。数えるのはバラのファイル（種類によらない）だけで、フォルダの中身は数えない。
 * @param {number} looseFileCount バラのファイルの個数
 * @returns {boolean} 整数で `DROP_CONFIRM_FILE_COUNT` を超えるとき true（整数でなければ false）
 */
export function needsDropConfirm(looseFileCount) {
    return Number.isInteger(looseFileCount) && looseFileCount > DROP_CONFIRM_FILE_COUNT;
}

/**
 * 名前の並び（`compareNodeNames`）で複製を並べ替える。同じ名前は元の順（安定）。引数の配列は書き換えない。
 * @template T
 * @param {Array<T>} items 並べる項目
 * @param {function(T): string} getName 項目の名前を返す関数
 * @returns {Array<T>} 並べ替えた新しい配列
 */
function sortByName(items, getName) {
    return items
        .slice()
        .sort((a, b) => compareNodeNames({ id: '', name: getName(a) }, { id: '', name: getName(b) }));
}

/**
 * フォルダ1つを深さ優先でたどり、手順と報告を足す。
 * 中のフォルダを名前順に（上にまとめて）、その後に中のファイルを名前順にたどる。
 * 中のファイルは `isSpriteModuleFileName` が偽なら数えず一覧にも出さない（画像・`.ozve.json` などを黙って読み飛ばす）。
 * @param {Object} context たどりの共有状態
 * @param {Array<DropStep>} context.steps 手順の出力先
 * @param {DropReport} context.report 報告の出力先
 * @param {{ next: number }} context.counter `folderIndex` の通し番号（出した順）
 * @param {boolean} context.canManage プロジェクト・フォルダを作れるか
 * @param {function(string): boolean} context.isSpriteModuleFileName スプライトのJSの名前の見分け
 * @param {import('../io/DroppedItemReader.js').DroppedFolder} folder たどるフォルダ
 * @param {string} path このフォルダの `英雄/武器` の形のパス（末尾 `/` なし）
 * @param {(number|null)} parentFolderIndex 親のフォルダの `folderIndex`（入れる先の直下なら null）
 * @returns {void}
 */
function walkFolder(context, folder, path, parentFolderIndex) {
    const { steps, report, counter, canManage, isSpriteModuleFileName } = context;
    let ownIndex = null;
    if (canManage) {
        ownIndex = counter.next;
        counter.next += 1;
        steps.push({
            kind: 'folder',
            folderIndex: ownIndex,
            parentFolderIndex,
            name: folder.name,
            label: path + '/'
        });
    }
    if (folder.incomplete === true) {
        report.unreadable.push(path + '/');
    }
    for (const child of sortByName(folder.folders, (item) => item.name)) {
        walkFolder(context, child, path + '/' + child.name, ownIndex);
    }
    for (const entry of sortByName(folder.files, (item) => item.name)) {
        if (!isSpriteModuleFileName(entry.name)) {
            continue;
        }
        const label = path + '/' + entry.name;
        if (!canManage) {
            report.unavailable.push(label);
        } else if (entry.file === null) {
            report.unreadable.push(label);
        } else {
            steps.push({ kind: 'canvas', parentFolderIndex: ownIndex, file: entry.file, label });
        }
    }
}

/**
 * 落とした物から読み込みの計画を立てる。引数は書き換えない。
 * 読む順は「フォルダ（名前順。各段で中のフォルダが上・名前順）→ バラのファイル（名前順）」。
 * パスは `英雄/武器/sword.js`（落としたフォルダの名前から始まる元の名前を `/` でつなぐ。フォルダの `label` は末尾 `/`）。
 * バラのファイルの見分けの順は「画像 → 開ける名前 → それ以外」：
 * - 画像：`Shift` によらず下絵。名前順の先頭1枚が `underlayFile`、ほかは `report.unusedImages`。
 * - 開ける名前：`shiftKey === true` なら `import`、そうでなければ `canManage` が偽のとき `report.unavailable`、真なら `canvas`（`parentFolderIndex: null`）。
 * - それ以外：`report.unreadable`（読まない種類のファイル）。
 * `canManage` が偽のとき、フォルダの手順は出さず、フォルダの中の `.js` は `report.unavailable`（`Shift` のバラのファイルのインポートは働く）。
 * フォルダの中の `file` が `null` の `.js` と、`incomplete` のフォルダ（`path/`）は `report.unreadable`。
 * 名前の見分けと画像の判定は引数で受け取る（`io/`・`core/` を import しない）。
 * @param {Object} params 引数
 * @param {Array<Object>} params.files 落としたバラのファイル
 * @param {Array<import('../io/DroppedItemReader.js').DroppedFolder>} params.folders 読み終えた落としたフォルダ
 * @param {boolean} params.shiftKey `Shift` を押して落としたか（`true` のときだけインポート）
 * @param {boolean} params.canManage プロジェクト・フォルダ・キャンバスを作れるか（`'unavailable'` でないか）
 * @param {function(Object): string} params.getFileName ファイルの名前を返す関数
 * @param {function(Object): boolean} params.isImageFile 画像かの判定（core/UnderlayTransferRules の `isImageFile`）
 * @param {function(string): boolean} params.isOpenableFileName 開く・インポートで読む名前かの判定（io/DocumentFileIO）
 * @param {function(string): boolean} params.isSpriteModuleFileName スプライトのJSの名前かの判定（io/DocumentFileIO）
 * @returns {DropPlan} 手順・下絵にする1枚・読む前に決まる報告
 */
export function planDropImport({
    files,
    folders,
    shiftKey,
    canManage,
    getFileName,
    isImageFile,
    isOpenableFileName,
    isSpriteModuleFileName
}) {
    const steps = [];
    const report = createEmptyDropReport();
    const context = {
        steps,
        report,
        counter: { next: 0 },
        canManage: canManage === true,
        isSpriteModuleFileName
    };
    for (const folder of sortByName(folders, (item) => item.name)) {
        walkFolder(context, folder, folder.name, null);
    }

    let underlayFile = null;
    for (const file of sortByName(files, getFileName)) {
        const name = getFileName(file);
        if (isImageFile(file)) {
            if (underlayFile === null) {
                underlayFile = file;
            } else {
                report.unusedImages.push(name);
            }
        } else if (isOpenableFileName(name)) {
            if (shiftKey === true) {
                steps.push({ kind: 'import', file, label: name });
            } else if (context.canManage) {
                steps.push({ kind: 'canvas', parentFolderIndex: null, file, label: name });
            } else {
                report.unavailable.push(name);
            }
        } else {
            report.unreadable.push(name);
        }
    }
    return { steps, underlayFile, report };
}

/**
 * `index` より後に `canvas` の手順があるか（名前のぶつかりの小窓に「残りも同じにする」を出すかの判定）。
 * インポート（`import`）・フォルダ（`folder`）は数えない。
 * @param {Array<DropStep>} steps 読む順の手順
 * @param {number} index 今の手順の位置
 * @returns {boolean} 後に `kind === 'canvas'` の手順があれば true
 */
export function hasLaterCanvasStep(steps, index) {
    for (let i = index + 1; i < steps.length; i += 1) {
        if (steps[i].kind === 'canvas') {
            return true;
        }
    }
    return false;
}

/**
 * 名前がぶつかったときの答えを、覚えている答え（「残りも同じにする」）と小窓の答えから決める。
 * - `remembered` が `null` でないとき（✓して答えた後）：小窓を出さずに同じ答え。`'rename'` は `'renameWithSuggestion'`
 *   （入力欄を出さず `suggestion` の名前で入れる）、ほかはそのまま。`remembered` は変えない。
 * - `remembered` が `null` のとき：`response.answer` が `action`（`'overwrite'|'rename'|'cancel'` 以外・`response` が無いときは `'cancel'`）。
 *   `response.applyToRest === true` ならその答えを `remembered` にする。そのファイル自身は今どおり
 *   （［リネーム］ならそのファイルは入力欄を出し、2つ目から `suggestion` の名前で入れる）。
 * @param {('overwrite'|'rename'|'cancel'|null)} remembered 覚えている答え（無ければ null）
 * @param {({ answer: string, applyToRest: boolean }|null|undefined)} response 小窓の答え
 * @returns {{ action: ('overwrite'|'rename'|'renameWithSuggestion'|'cancel'), remembered: ('overwrite'|'rename'|'cancel'|null) }} 今回の動作と、次に覚えている答え
 */
export function resolveConflictAnswer(remembered, response) {
    if (remembered !== null && remembered !== undefined) {
        return {
            action: remembered === 'rename' ? 'renameWithSuggestion' : remembered,
            remembered
        };
    }
    const answer = response !== null && typeof response === 'object' ? response.answer : undefined;
    const isValid = answer === 'overwrite' || answer === 'rename' || answer === 'cancel';
    const applyToRest = isValid && response.applyToRest === true;
    return { action: isValid ? answer : 'cancel', remembered: applyToRest ? answer : null };
}
