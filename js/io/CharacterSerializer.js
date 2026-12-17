/**
 * 責務: キャラクターの記録とその中身（キャラクターデータ形式）の形・識別子・版の定義と、保存先から読んだ値の読み取り・検証を担う。
 * DOM・保存先に依存しない。import は `core/CharacterPartValueRules` だけ。
 */

import { clampPartScale, normalizePartRotation } from '../core/CharacterPartValueRules.js';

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
 * `parts`の要素は`CharacterPart`の決まりで読む（プレーンなオブジェクトでない・`id`か`canvasId`が空でない文字列でない要素は捨てる。
 * 前の要素と同じ`id`の要素は捨てる。知っているキーは既定の値で補い、知らないキーはそのまま残す）。
 * パーツの値のキーを足す手順: `CharacterPart`に足し、`readPart`に既定の値の補いを足し、`createPart`に足し、`readFilePart`に足す
 * （既定の値の持ち主は`createPart`と`readPart`だけ。キーを並べる所は`createPart`・`readPart`・`readFilePart`。`readFilePart`はキーを並べて`readPart`で読むので、既定の値は書かない）。
 * あわせて、キャラクターファイルに書くか決め、書くなら`io/CharacterModuleExporter`の`#toDataPart`と`#fromDataPart`の両方に足し、描く・置く変換に効く値なら描く/外枠のテキストにも足して、
 * `CHARACTER_MODULE_FORMAT_VERSION`の基準で版を上げるか決める。
 * @type {number}
 */
const CHARACTER_FORMAT_VERSION = 1;

/**
 * パーツ：キャラクターに置いた、元のキャンバス（スプライト）1つ分の置き方。図形のデータは持たない。
 * パーツを新しく作る所は`createPart`と、ファイルから読んだ値で作る`readFilePart`だけ（複製は元のパーツの写しに新しい`id`・位置を当てる。`edit/CharacterPartEditRules`の`insertPartDuplicates`）。並び（`CharacterDocument.parts`）が重なり順（後ろほど手前）。
 * @typedef {Object} CharacterPart
 * @property {string} id 識別子（空でない文字列。1つのキャラクターの中で重ならない）
 * @property {string} canvasId 元のキャンバスの識別子（空でない文字列）
 * @property {string} canvasName 元のキャンバスの名前の控え（既定は空文字列）。元が見つからないときに出す
 * @property {string|null} name パーツの名前（`null`は元のキャンバスの名前で出す。空文字列・文字列でない値は`null`として読む）
 * @property {boolean} visible 表示するか（既定は`true`）
 * @property {number} x 元のキャンバスの原点(0, 0)を置く、キャラクターのx座標（有限の数。既定は0）
 * @property {number} y 同じく、キャラクターのy座標（有限の数。既定は0）
 * @property {number} rotation 角度（度。画面で時計回りが正。-180より大きく180以下。既定は0）
 * @property {number} scaleX 横の倍率（比。`1`が100%。0.01〜100。既定は1）
 * @property {number} scaleY 縦の倍率（比。0.01〜100。既定は1）
 * @property {boolean} flipX 横の反転（既定は`false`）
 * @property {boolean} flipY 縦の反転（既定は`false`）
 *
 * 変形の掛かり方: 元のキャンバスの点`q`は、`gx = scaleX * (flipX ? -1 : 1)`・`gy = scaleY * (flipY ? -1 : 1)`として、
 * 「`(gx, gy)`を掛ける（反転と拡大縮小）→ `rotation`だけ回す → `(x, y)`を足す」の順に動く。どれも元のキャンバスの原点(0, 0)が中心。
 * ゲームの側で同じ変換を掛けるには、`ctx.translate(x, y)` → `ctx.rotate(rotation * Math.PI / 180)` → `ctx.scale(gx, gy)`の順に呼ぶ。
 */

/**
 * キャラクターの中身（記録の`document`）。
 * @typedef {Object} CharacterDocument
 * @property {string} format 形式の識別子（`oz-vector-editor-character`）
 * @property {number} version 版（整数）
 * @property {Array<CharacterPart>} parts パーツの並び（後ろほど手前）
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
 * 有限の数なら、そのまま。そうでなければ`fallback`。
 * @param {*} value 調べる値
 * @param {number} fallback 既定の値
 * @returns {number}
 */
function readFiniteNumber(value, fallback) {
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/**
 * 倍率を読む。正の有限の数なら範囲へ収め、そうでなければ1。
 * @param {*} value 調べる値
 * @returns {number}
 */
function readScale(value) {
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? clampPartScale(value) : 1;
}

/**
 * 複製済みのパーツ1つを読む。知っているキーは既定の値で補い、知らないキーはそのまま残す。
 * @param {*} part 複製済みの要素
 * @returns {CharacterPart|null} プレーンなオブジェクトでない・`id`か`canvasId`が空でない文字列でない要素は`null`
 */
function readPart(part) {
    if (!isPlainObject(part) || !isNonEmptyString(part.id) || !isNonEmptyString(part.canvasId)) {
        return null;
    }
    return {
        ...part,
        canvasName: typeof part.canvasName === 'string' ? part.canvasName : '',
        name: isNonEmptyString(part.name) ? part.name : null,
        visible: typeof part.visible === 'boolean' ? part.visible : true,
        x: readFiniteNumber(part.x, 0),
        y: readFiniteNumber(part.y, 0),
        rotation: typeof part.rotation === 'number' && Number.isFinite(part.rotation) ? normalizePartRotation(part.rotation) : 0,
        scaleX: readScale(part.scaleX),
        scaleY: readScale(part.scaleY),
        flipX: typeof part.flipX === 'boolean' ? part.flipX : false,
        flipY: typeof part.flipY === 'boolean' ? part.flipY : false
    };
}

/**
 * 複製済みのパーツの並びを読む。読めない要素と、前の要素と同じ`id`の要素は捨てる。
 * @param {Array<*>} parts 複製済みの並び
 * @returns {Array<CharacterPart>}
 */
function readParts(parts) {
    const result = [];
    const ids = new Set();
    for (const element of parts) {
        const part = readPart(element);
        if (part === null || ids.has(part.id)) {
            continue;
        }
        ids.add(part.id);
        result.push(part);
    }
    return result;
}

/**
 * パーツを作る（既定の値で新しいパーツを作る所はここだけ。ファイルから読んだ値で作るのは`readFilePart`。`edit/`は`io/`を import できないので、注入で受ける）。
 * 複製は元のパーツの写しに新しい`id`・位置を当てる（`edit/CharacterPartEditRules`の`insertPartDuplicates`）ので、キーと既定の値は元のパーツのまま。
 * 既定の値の持ち主はここと`readPart`だけ。キーを並べる所はここ・`readPart`・`readFilePart`（`readFilePart`はキーを並べて`readPart`で読むので既定の値を持たない）。
 * @param {{id: string, canvasId: string, canvasName: string, x: number, y: number}} values 識別子・元のキャンバス・置く位置
 * @returns {CharacterPart} `name`は`null`、`visible`は`true`、`rotation`は0、`scaleX`・`scaleY`は1、`flipX`・`flipY`は`false`
 */
export function createPart({ id, canvasId, canvasName, x, y }) {
    return {
        id, canvasId, canvasName, name: null, visible: true, x, y,
        rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false
    };
}

/**
 * キャラクターファイルから読んだパーツの値で、パーツを作る（`readPart`の決まりで読む）。
 * 値のキーを並べて`readPart`へ渡すので、範囲の外の角度・倍率は範囲へ収まり、壊れた値は既定の値になる（範囲・既定の値はここに持たない。
 * 保存したキャラクターを読むときと同じ決まり）。この直しは知らせない。知らないキーは入れない。
 * `values`がプレーンなオブジェクトでなければ、空のオブジェクトとして扱う。引数は書き換えない。
 * @param {{id: string, canvasId: string, canvasName: string, values: *}} args `id`・`canvasId`は空でない文字列（呼ぶ側が決めた値）、`values`はファイルの値（`name`・`visible`・`x`・`y`・`rotation`・`scaleX`・`scaleY`・`flipX`・`flipY`）
 * @returns {CharacterPart|null} `id`・`canvasId`が空でない文字列でなければ`null`
 */
export function readFilePart({ id, canvasId, canvasName, values }) {
    const source = isPlainObject(values) ? values : {};
    return readPart({
        id,
        canvasId,
        canvasName,
        name: source.name,
        visible: source.visible,
        x: source.x,
        y: source.y,
        rotation: source.rotation,
        scaleX: source.scaleX,
        scaleY: source.scaleY,
        flipX: source.flipX,
        flipY: source.flipY
    });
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
 *   - `parts`の要素は複製の後に`CharacterPart`として読む：プレーンなオブジェクトでない・`id`か`canvasId`が空でない文字列でない要素、
 *     前の要素と同じ`id`の要素は捨てる／知っているキーは既定の値で補い、知らないキーはそのまま残す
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
        parts = readParts(parts);
    }
    return {
        id: raw.id,
        name: raw.name,
        projectId: typeof raw.projectId === 'string' ? raw.projectId : '',
        updatedAt: typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0,
        document: { format: CHARACTER_FORMAT, version, parts }
    };
}
