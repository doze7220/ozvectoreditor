/**
 * 責務: キャラクターの記録とその中身（キャラクターデータ形式）の形・識別子・版の定義と、保存先から読んだ値の読み取り・検証を担う。
 * DOM・保存先に依存しない。ほかのファイルを import しない。
 */

/**
 * キャラクターの中身の形式の識別子。記録の`document.format`に格納する（作業データ・スプライトデータの識別子とは別の値）。
 * @type {string}
 */
const CHARACTER_FORMAT = 'oz-vector-editor-character';

/**
 * キャラクターの中身の形式の現行版番号（唯一の定義箇所）。`readRecord`は版1〜現行版を受理し、新しい版の記録は読めない物として扱う
 * （新しい版の記録を古いエディタが読んで書き戻し、壊すことを防ぐため）。
 *
 * パーツの値（`parts`の要素）を足すときの決まり:
 *   - 足すキーは、無い記録でも既定の値で読めるようにする（古い記録が、そのまま開けること）。
 *   - 古い記録が今までどおり開ける足し方なら、版は上げない。
 *   - 古いエディタが未知のキーとして無視すると正しく扱えなくなる足し方（意味が変わる・必須になる）のときだけ版を上げる。
 *
 * 版を上げる手順:
 *   1. 本定数を+1する
 *   2. `readRecord`に、旧版の記録を新しい形へ直す読み取りを足す（旧版の値を壊さず、引数は書き換えない）
 *   3. `createEmptyDocument`が新しい版を返すことを、テストで確かめる
 * なお現時点の`parts`の要素は、中身を解釈せず並びのまま持つ。
 * @type {number}
 */
const CHARACTER_FORMAT_VERSION = 1;

/**
 * キャラクターの中身（記録の`document`）。
 * @typedef {Object} CharacterDocument
 * @property {string} format 形式の識別子（`oz-vector-editor-character`）
 * @property {number} version 版（整数）
 * @property {Array<*>} parts パーツの並び（この版では中身を解釈せず、並びのまま持つ）
 */

/**
 * キャラクターの記録：保存先の1件ずつの単位。
 * @typedef {Object} CharacterRecord
 * @property {string} id 識別子（空でない文字列。`character-<Date.now()の36進>-<乱数8文字>`）
 * @property {string} name 名前（空でない文字列）
 * @property {string} projectId 属するプロジェクトの識別子（構成に無いときは一番目のプロジェクトのものとして扱われる。空文字列もありうる）
 * @property {number} updatedAt 最後に中身を書いた時刻（ミリ秒。有限の数）
 * @property {CharacterDocument} document キャラクターの中身
 */

/**
 * 値がプレーンなオブジェクト（`null`・配列でない`object`）か。
 * @param {*} value 調べる値
 * @returns {boolean}
 */
function isPlainObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 空でない文字列か。
 * @param {*} value 調べる値
 * @returns {boolean}
 */
function isNonEmptyString(value) {
    return typeof value === 'string' && value.length > 0;
}

/**
 * パーツの並びを複製する（読んだ値を変えても元が変わらないようにするため）。複製できない値が含まれるときは`null`。
 * @param {Array<*>} parts 元の並び
 * @returns {Array<*>|null}
 */
function cloneParts(parts) {
    try {
        return structuredClone(parts);
    } catch (error) {
        void error;
        return null;
    }
}

/**
 * 新しい（空の）キャラクターの中身を作る。
 * @returns {CharacterDocument} 現行版の、パーツが無い中身
 */
export function createEmptyDocument() {
    return { format: CHARACTER_FORMAT, version: CHARACTER_FORMAT_VERSION, parts: [] };
}

/**
 * 保存先から読んだ値を、キャラクターの記録として読み取る（形・版の持ち主）。引数は書き換えず、返す値は元と構造を共有しない。
 *
 * 読み取りの決まり:
 *   - 記録・`document`がプレーンなオブジェクトでない、`id`・`name`が空でない文字列でない → `null`
 *   - `document.format`が違う、`version`が整数でない・1未満・現行版より大きい → `null`
 *   - `projectId`が文字列でない → 空文字列／`updatedAt`が有限の数でない → 0／`parts`が無い → 空の並び
 *   - `parts`があって配列でない（または複製できない値を含む） → `null`
 * `null`の記録は、呼び出し側が警告して一覧に出さない（保存先からは消さない・書き換えない）。
 * @param {*} raw 保存先から読んだ値
 * @returns {CharacterRecord|null} 読めない記録は`null`
 */
export function readRecord(raw) {
    if (!isPlainObject(raw)) {
        return null;
    }
    if (!isNonEmptyString(raw.id) || !isNonEmptyString(raw.name)) {
        return null;
    }
    const source = raw.document;
    if (!isPlainObject(source) || source.format !== CHARACTER_FORMAT) {
        return null;
    }
    const version = source.version;
    if (!Number.isInteger(version) || version < 1 || version > CHARACTER_FORMAT_VERSION) {
        return null;
    }
    let parts = [];
    if (source.parts !== undefined) {
        if (!Array.isArray(source.parts)) {
            return null;
        }
        parts = cloneParts(source.parts);
        if (parts === null) {
            return null;
        }
    }
    return {
        id: raw.id,
        name: raw.name,
        projectId: typeof raw.projectId === 'string' ? raw.projectId : '',
        updatedAt: typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0,
        document: { format: CHARACTER_FORMAT, version, parts }
    };
}
