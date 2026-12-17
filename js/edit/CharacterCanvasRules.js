/**
 * 責務：キャラクターエディタとキャンバスの一覧をつなぐ規則（置くキャンバスの並び・使っているキャラクターの名前・削除の確認に足す文・パーツの元の名前の控えの合わせ方）を、状態を持たない関数として提供する。
 * DOM・保存先を知らず、import は `CanvasTreeRules` だけ。
 */

import { NODE_KIND, compareNodeNames } from './CanvasTreeRules.js';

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
