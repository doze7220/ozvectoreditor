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
 * アンカー（`anchors`の要素）の値のキーを足す手順: `CharacterAnchor`に足し、`readCharacterAnchor`に既定の値の補いを足し、`createCharacterAnchor`に足し、`readFileCharacterAnchor`に足す
 * （既定の値の持ち主は`createCharacterAnchor`と`readCharacterAnchor`だけ。キーを並べる所は`createCharacterAnchor`・`readFileCharacterAnchor`。`readFileCharacterAnchor`はキーを並べて`readCharacterAnchor`で読むので、既定の値は書かない）。キャラクターファイルに書くかは`io/CharacterModuleExporter`で決める。
 * `anchors`（中身のキー）は版を上げずに足せる：無い記録は空の並びで読め、今あるキー（`parts`）の意味を変えず、
 * 古いエディタが無視してもパーツは正しく描けるため（古いエディタで書き戻すとアンカーは落ちる）。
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
 * アンカー：キャラクターに置いた名前付きの点（位置と向き）。親（パーツか原点）と、親からの相対の値だけを持つ。
 * キャラクター全体の位置・角度は保存しない（いつも親のパーツの今の値から求める。求める所は`core/CharacterAnchorRules`）。
 * アンカーを新しく作る所は`createCharacterAnchor`と、ファイルから読んだ値で作る`readFileCharacterAnchor`だけ（複製は別の手順）。
 * @typedef {Object} CharacterAnchor
 * @property {string} id 識別子（空でない文字列。そのキャラクターのパーツ・ほかのアンカーの識別子と重ならない）
 * @property {string} name 名前（空でない文字列）
 * @property {string|null} parentId 親のパーツの識別子（`null`は原点(0, 0)。読み取りで今のパーツに無い識別子は`null`にする）
 * @property {number} x 親からの相対の位置x（有限の数。既定は0）。親がパーツならそのパーツの元のキャンバスの座標、原点ならキャラクター全体の座標と同じ
 * @property {number} y 同じく相対の位置y（既定は0）
 * @property {number} angle 親からの相対の角度（度。画面で時計回りが正。0度は右(+x)向き。-180より大きく180以下。既定は0）。親がパーツならそのパーツの向き（元のキャンバスの+xからの角度）が基準
 */

/**
 * キャラクターの中身（記録の`document`）。
 * @typedef {Object} CharacterDocument
 * @property {string} format 形式の識別子（`oz-vector-editor-character`）
 * @property {number} version 版（整数）
 * @property {Array<CharacterPart>} parts パーツの並び（後ろほど手前）
 * @property {Array<CharacterAnchor>} anchors アンカーの並び（置いた順。前ほど古い。`parts`とは別の並び）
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
 * パーツの並び・アンカーの並びを複製する（読んだ値を変えても元が変わらないようにするため）。複製できない値が含まれるときは`null`。
 * @param {Array<*>} list 元の並び（パーツの並びまたはアンカーの並び）
 * @returns {Array<*>|null}
 */
function cloneList(list) {
    try {
        return structuredClone(list);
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
 * 複製済みのアンカー1つを読む。知っているキーは既定の値で補い、知らないキーはそのまま残す。
 * @param {*} anchor 複製済みの要素
 * @param {Set<string>} partIds 読んだパーツの識別子の集まり（`parentId`が今のパーツかの確かめ）
 * @returns {CharacterAnchor|null} プレーンなオブジェクトでない・`id`か`name`が空でない文字列でない要素は`null`
 */
function readCharacterAnchor(anchor, partIds) {
    if (!isPlainObject(anchor) || !isNonEmptyString(anchor.id) || !isNonEmptyString(anchor.name)) {
        return null;
    }
    return {
        ...anchor,
        parentId: typeof anchor.parentId === 'string' && partIds.has(anchor.parentId) ? anchor.parentId : null,
        x: readFiniteNumber(anchor.x, 0),
        y: readFiniteNumber(anchor.y, 0),
        angle: typeof anchor.angle === 'number' && Number.isFinite(anchor.angle) ? normalizePartRotation(anchor.angle) : 0
    };
}

/**
 * 複製済みのアンカーの並びを読む。読めない要素と、パーツの識別子・前の要素と同じ`id`の要素は捨てる。
 * @param {Array<*>} anchors 複製済みの並び
 * @param {Set<string>} partIds 読んだパーツの識別子の集まり
 * @returns {Array<CharacterAnchor>}
 */
function readCharacterAnchors(anchors, partIds) {
    const result = [];
    const ids = new Set();
    for (const element of anchors) {
        const anchor = readCharacterAnchor(element, partIds);
        if (anchor === null || partIds.has(anchor.id) || ids.has(anchor.id)) {
            continue;
        }
        ids.add(anchor.id);
        result.push(anchor);
    }
    return result;
}

/**
 * アンカーを作る（アンカーを新しく作る所はここだけ。複製は別の手順）。値をそのまま並べた新しいオブジェクトを返す。
 * 既定の値の持ち主はここと`readCharacterAnchor`だけ。`edit/`は`io/`を import できないので、注入で受ける。
 * @param {{id: string, name: string, parentId: string|null, x: number, y: number, angle: number}} values 識別子・名前・親・親からの相対の位置と角度
 * @returns {CharacterAnchor}
 */
export function createCharacterAnchor({ id, name, parentId, x, y, angle }) {
    return { id, name, parentId, x, y, angle };
}

/**
 * キャラクターファイルから読んだアンカーの値で、アンカーを作る（`readCharacterAnchor`の決まりで読む）。
 * 値のキーを並べて`readCharacterAnchor`へ渡すので、壊れた位置は0、角度は有限の数なら範囲へそろえ、そうでなければ0になる
 * （範囲・既定の値はここに持たない。保存したキャラクターを読むときと同じ決まり）。この直しは知らせない。知らないキーは入れない。
 * `parentId`はそのまま使い、親が今のパーツにあるかを確かめるのは呼ぶ側（文字列でない値は`null`になる）。
 * `values`がプレーンなオブジェクトでなければ、空のオブジェクトとして扱う。引数は書き換えない。
 * @param {{id: string, name: string, parentId: string|null, values: *}} args `id`・`name`は空でない文字列（呼ぶ側が決めた値）、`values`はファイルの値（`x`・`y`・`angle`）
 * @returns {CharacterAnchor|null} `id`・`name`が空でない文字列でなければ`null`
 */
export function readFileCharacterAnchor({ id, name, parentId, values }) {
    const source = isPlainObject(values) ? values : {};
    // readCharacterAnchor は partIds に無い parentId を null にするので、parentId だけを入れた集合を渡してそのまま残す
    const parentIds = typeof parentId === 'string' ? new Set([parentId]) : new Set();
    return readCharacterAnchor({ id, name, parentId, x: source.x, y: source.y, angle: source.angle }, parentIds);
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
 * @returns {CharacterDocument} 現行版の、パーツもアンカーも無い中身
 */
export function createEmptyDocument() {
    return { format: CHARACTER_FORMAT, version: CHARACTER_FORMAT_VERSION, parts: [], anchors: [] };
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
 *   - `anchors`が無い → 空の並び／あって配列でない（または複製できない値を含む） → `null`
 *   - `anchors`の要素は複製の後に`CharacterAnchor`として読む：プレーンなオブジェクトでない・`id`か`name`が空でない文字列でない要素、
 *     パーツの`id`か前の要素と同じ`id`の要素は捨てる／`parentId`は読んだパーツの`id`のどれかと同じ文字列ならそのまま、そうでなければ`null`（原点）／
 *     `x`・`y`は有限の数でなければ0、`angle`は有限の数なら範囲へそろえ、そうでなければ0／知らないキーはそのまま残す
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
        parts = cloneList(source.parts);
        if (parts === null) {
            return null;
        }
        parts = readParts(parts);
    }
    let anchors = [];
    if (source.anchors !== undefined) {
        if (!Array.isArray(source.anchors)) {
            return null;
        }
        anchors = cloneList(source.anchors);
        if (anchors === null) {
            return null;
        }
        anchors = readCharacterAnchors(anchors, new Set(parts.map((part) => part.id)));
    }
    return {
        id: raw.id,
        name: raw.name,
        projectId: typeof raw.projectId === 'string' ? raw.projectId : '',
        updatedAt: typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0,
        document: { format: CHARACTER_FORMAT, version, parts, anchors }
    };
}
