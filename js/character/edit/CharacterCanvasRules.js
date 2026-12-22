/**
 * 責務：キャラクターエディタとキャンバスの一覧をつなぐ規則（置くキャンバスの並び・使っているキャラクターの名前・削除の確認に足す文・パーツの元の名前の控えの合わせ方・
 * ファイルから読んだパーツと絵が無いパーツのつなぎ先の決め方）を、状態を持たない関数として提供する。DOM・保存先を知らず、import は `CanvasTreeRules` だけ。
 */

import { NODE_KIND, compareNodeNames } from '../../common/edit/CanvasTreeRules.js';

/** 確認の文に名前を出すキャラクターの数の上限。これを超えた分は「ほか n件」にまとめる。 */
export const USAGE_NOTE_NAME_LIMIT = 3;

/**
 * 一覧の行（`canvasLibrary.describeContainer(開いているプロジェクトの識別子).rows` の物）から、
 * 指定した項目が指すキャンバスを、行の並びの順に返す。
 * 行は閉じた印によらない全部の行を渡すこと（閉じたフォルダの中のキャンバスも含めるため。
 * また、重なり順に一覧の行の並び（名前順・各段でフォルダが上）が要るため、並びを持たない `CanvasTreeRules.listSubtree` は使わない）。
 * `nodeId` の行がキャンバスならその1つ、フォルダなら `ancestorIds` に `nodeId` を含むキャンバスの行全部（入れ子の中も）。
 * 行が無ければ空の配列。
 * @param {Array<{id: string, kind: string, name: string, ancestorIds: string[]}>} rows - 一覧の全部の行（形の持ち主は `CanvasTreeRules` の `CanvasTreeRow`）
 * @param {string} nodeId - キャンバスかフォルダの識別子
 * @returns {Array<{id: string, name: string}>}
 */
export function listNodeCanvases(rows, nodeId) {
    const result = [];
    for (const row of rows) {
        if (row.kind !== NODE_KIND.CANVAS) continue;
        if (row.id === nodeId || (Array.isArray(row.ancestorIds) && row.ancestorIds.includes(nodeId))) {
            result.push({ id: row.id, name: row.name });
        }
    }
    return result;
}

/**
 * 画面へ置くキャンバスの並びを、置く順で返す。`listNodeCanvases` の逆順。
 * パーツの並びは後ろほど手前なので、後に足すほど手前になる。逆順に置くことで、一覧で上にある行ほど手前になる。
 * @param {Array<{id: string, kind: string, name: string, ancestorIds: string[]}>} rows - 一覧の全部の行
 * @param {string} nodeId - キャンバスかフォルダの識別子
 * @returns {Array<{id: string, name: string}>}
 */
export function listPlacementCanvases(rows, nodeId) {
    return listNodeCanvases(rows, nodeId).reverse();
}

/**
 * 指定したキャンバスのどれかをパーツに使っているキャラクターの名前を、名前順（`compareNodeNames`）で返す。
 * `parts` に同じキャンバスが何回あっても、キャラクターは1回だけ数える。全プロジェクトのキャラクターを渡すこと。
 * パーツの形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない。
 * @param {Array<{id: string, name: string, document: {parts?: Array<{canvasId: string}>}}>} characters - キャラクター
 * @param {string[]} canvasIds - 調べるキャンバスの識別子
 * @returns {string[]}
 */
export function listCharacterNamesUsingCanvases(characters, canvasIds) {
    const targets = new Set(canvasIds);
    if (targets.size === 0) return [];
    const used = [];
    for (const character of characters) {
        const parts = character.document?.parts;
        if (!Array.isArray(parts)) continue;
        if (parts.some((part) => targets.has(part?.canvasId))) {
            used.push({ id: character.id, name: character.name });
        }
    }
    return used.sort(compareNodeNames).map((character) => character.name);
}

/**
 * 削除の確認に足す、使っているキャラクターの文を組み立てる。
 * 0件は `''`。`USAGE_NOTE_NAME_LIMIT` 件までは `キャラクター「a」「b」で使っています。`、
 * それを超えるときは先頭の `USAGE_NOTE_NAME_LIMIT` 件だけ出し `キャラクター「a」「b」「c」ほか n件で使っています。`（n は残りの数）。
 * @param {string[]} names - 使っているキャラクターの名前（並びは呼ぶ側が決める）
 * @returns {string}
 */
export function buildCanvasUsageNote(names) {
    if (names.length === 0) return '';
    const shown = names.slice(0, USAGE_NOTE_NAME_LIMIT).map((name) => `「${name}」`).join('');
    const rest = names.length - USAGE_NOTE_NAME_LIMIT;
    if (rest > 0) return `キャラクター${shown}ほか ${rest}件で使っています。`;
    return `キャラクター${shown}で使っています。`;
}

/**
 * パーツの元のキャンバスの名前の控え（`canvasName`）を、一覧の今の名前に合わせる。
 * 一覧にある `canvasId` のパーツだけを合わせ、一覧に無いものは控えのまま（元が無いときに出すため）。
 * 1つも変わらなければ同じ配列を返し、変わったら新しい配列（変わったパーツは新しいオブジェクト、ほかは同じオブジェクト）を返す。引数を書き換えない。
 * パーツの形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない。
 * @template {{canvasId: string, canvasName: string}} P
 * @param {P[]} parts - パーツの並び
 * @param {Array<{id: string, name: string}>} canvases - 一覧のキャンバス（`canvasLibrary.getState().canvases`）
 * @returns {P[]}
 */
export function syncPartCanvasNames(parts, canvases) {
    const names = new Map(canvases.map((canvas) => [canvas.id, canvas.name]));
    let changed = false;
    const next = parts.map((part) => {
        if (!names.has(part.canvasId)) return part;
        const name = names.get(part.canvasId);
        if (part.canvasName === name) return part;
        changed = true;
        return { ...part, canvasName: name };
    });
    return changed ? next : parts;
}

/**
 * キャラクターファイルから読んだパーツごとに、つなぐキャンバスを決める。
 * 比べ方は `toNameKey`（フォルダの場所は問わない）。パーツごとに、ファイルの `canvasName` の比べ方の元で次の順に探し、最初に見つかった物を使う。
 *
 * | 同じ名前のキャンバスのファイルを同じドロップで読んだときの答え | つなぐ先 |
 * | --- | --- |
 * | ぶつからずに作った・［上書き］・［リネーム］ | `loadedCanvases` の物（ファイルから求めた名前で控えてあるので、名前が替わっても読み込んだほうにつながる） |
 * | ［キャンセル］・読めなかった・作れなかった・同じドロップで読んでいない（「開く」を含む） | `projectCanvases` の同じ名前の最初の物（行の並びの順） |
 * | どちらにも無い | `null`（呼ぶ側が「絵が無い」パーツにする） |
 *
 * `loadedCanvases` に同じ比べ方の元の物が2つ以上あれば、後の物を使う。その識別子が `projectCanvases` に無ければ使わない（防御）。
 * 返す名前は、つなぐキャンバスの `projectCanvases` での今の名前。引数を書き換えない。
 * @param {Object} args
 * @param {string[]} args.canvasNames - ファイルのパーツの `canvasName`（パーツの並びの順）
 * @param {Array<{fileCanvasName: string, id: string}>} args.loadedCanvases - 同じドロップで読み込めたキャンバス（`fileCanvasName` はファイルから求めた名前でリネームの前の物）
 * @param {Array<{id: string, name: string}>} args.projectCanvases - 開いているプロジェクトのキャンバス（一覧の行の並び）
 * @param {(name: string) => string} args.toNameKey - 名前を比べる元へ直す関数（`DocumentFileIO.toCanvasNameKey`）
 * @returns {Array<{id: string, name: string}|null>} `canvasNames` と同じ長さ・同じ順
 */
export function resolveImportedPartLinks({ canvasNames, loadedCanvases, projectCanvases, toNameKey }) {
    const projectById = new Map(projectCanvases.map((canvas) => [canvas.id, canvas]));
    const loadedByKey = new Map();
    for (const loaded of loadedCanvases) {
        // 後に読んだ物を優先するため、同じ比べ方の元は上書きする。
        loadedByKey.set(toNameKey(loaded.fileCanvasName), loaded.id);
    }
    const projectByKey = new Map();
    for (const canvas of projectCanvases) {
        const key = toNameKey(canvas.name);
        if (!projectByKey.has(key)) projectByKey.set(key, canvas);
    }
    return canvasNames.map((canvasName) => {
        const key = toNameKey(canvasName);
        const loadedId = loadedByKey.get(key);
        const loadedCanvas = loadedId === undefined ? undefined : projectById.get(loadedId);
        const found = loadedCanvas ?? projectByKey.get(key);
        return found ? { id: found.id, name: found.name } : null;
    });
}

/**
 * 元のキャンバスが一覧に無い（絵が無い）パーツだけを、開いているプロジェクトの同じ名前のキャンバスにつなぐ。
 * `canvasIds` に `canvasId` があるパーツは変えない。無いパーツは、`projectCanvases` で `toNameKey(part.canvasName)` が同じ最初の物があれば
 * `canvasId` と `canvasName`（その今の名前）を替える。1つも変わらなければ同じ配列、変われば新しい配列（変わったパーツだけ新しいオブジェクト）を返す。
 * `syncPartCanvasNames` と同じ形。引数を書き換えない。パーツの形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない。
 * @template {{canvasId: string, canvasName: string}} P
 * @param {Object} args
 * @param {P[]} args.parts - パーツの並び
 * @param {Set<string>|string[]} args.canvasIds - 一覧の全部のキャンバスの識別子（全プロジェクト）
 * @param {Array<{id: string, name: string}>} args.projectCanvases - 開いているプロジェクトのキャンバス（一覧の行の並び）
 * @param {(name: string) => string} args.toNameKey - 名前を比べる元へ直す関数
 * @returns {P[]}
 */
export function linkMissingParts({ parts, canvasIds, projectCanvases, toNameKey }) {
    const existing = canvasIds instanceof Set ? canvasIds : new Set(canvasIds);
    const projectByKey = new Map();
    for (const canvas of projectCanvases) {
        const key = toNameKey(canvas.name);
        if (!projectByKey.has(key)) projectByKey.set(key, canvas);
    }
    let changed = false;
    const next = parts.map((part) => {
        if (existing.has(part.canvasId)) return part;
        const target = projectByKey.get(toNameKey(part.canvasName));
        if (!target) return part;
        changed = true;
        return { ...part, canvasId: target.id, canvasName: target.name };
    });
    return changed ? next : parts;
}
