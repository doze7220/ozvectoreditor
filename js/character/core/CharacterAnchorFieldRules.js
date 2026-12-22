/**
 * 責務: キャラクターエディタのオプションバーのアンカーの欄（全体・相対のX・Y・角度）の出す内容と、入力からアンカーの後の値（相対の位置・角度）を求める規則を、状態を持たない関数として提供する。
 * import は `CharacterPartFieldRules`（数の書式・受け付け）・`CharacterAnchorRules`・`CharacterPartValueRules` だけ。DOM・保存先・履歴を知らない。
 */

/*
 * 置き場所の理由: `CharacterPartFieldRules` と同じ。表に `js/character/edit/ -> js/character/core/` の向きが無いから、`edit/ -> core/` の import はできない。そのため `core/` に置く。
 */

import { formatPartFieldNumber, parsePartFieldNumber } from './CharacterPartFieldRules.js';
import {
    findCharacterAnchorParentPart,
    resolveCharacterAnchorPose,
    toCharacterAnchorRelativePose,
} from './CharacterAnchorRules.js';
import { normalizePartRotation } from './CharacterPartValueRules.js';

/**
 * アンカーの欄の名前の唯一の定義。`palette/` の部品は同じ文字列を非公開の定数で持つ（二重定義）。
 * 全体＝キャラ全体の値、相対＝親からの相対の値。
 * @type {Readonly<{WORLD_X: string, WORLD_Y: string, WORLD_ANGLE: string, X: string, Y: string, ANGLE: string}>}
 */
export const CHARACTER_ANCHOR_FIELD = Object.freeze({
    WORLD_X: 'worldX',
    WORLD_Y: 'worldY',
    WORLD_ANGLE: 'worldAngle',
    X: 'x',
    Y: 'y',
    ANGLE: 'angle',
});

/**
 * 1つの欄の表示の内容。
 * @typedef {Object} CharacterAnchorFieldCell
 * @property {string} text 欄に出す文字列（アンカーが無いときは空文字）
 */

/**
 * アンカーの欄の表示の内容。
 * @typedef {Object} CharacterAnchorFieldView
 * @property {boolean} disabled 欄を押せない（アンカーが無い）
 * @property {CharacterAnchorFieldCell} worldX 全体のX
 * @property {CharacterAnchorFieldCell} worldY 全体のY
 * @property {CharacterAnchorFieldCell} worldAngle 全体の角度（度）
 * @property {CharacterAnchorFieldCell} x 相対のX
 * @property {CharacterAnchorFieldCell} y 相対のY
 * @property {CharacterAnchorFieldCell} angle 相対の角度（度）
 */

/**
 * アンカーの欄の入力から求めた、アンカーの後の値（親は変えない）。
 * @typedef {Object} CharacterAnchorFieldChange
 * @property {number} x 親からの相対のX
 * @property {number} y 親からの相対のY
 * @property {number} angle 親からの相対の角度（度）
 */

/**
 * アンカーの欄の表示の内容を求める。全体は `resolveCharacterAnchorPose`、相対はアンカーの値を `formatPartFieldNumber`（小数2桁まで。値は丸めない）で出す。
 * 親が原点（または今のパーツに無い）なら全体と相対は同じ数になる。
 * @param {Object} args
 * @param {{parentId: string|null, x: number, y: number, angle: number}|null} args.anchor 選んでいるアンカー。無ければ `null`
 * @param {Array<Object>} args.parts パーツの並び
 * @returns {CharacterAnchorFieldView}
 */
export function buildCharacterAnchorFieldView({ anchor, parts }) {
    if (!anchor) {
        const empty = { text: '' };
        return { disabled: true, worldX: empty, worldY: empty, worldAngle: empty, x: empty, y: empty, angle: empty };
    }
    const world = resolveCharacterAnchorPose(anchor, parts);
    const cell = (value) => ({ text: formatPartFieldNumber(value) });
    return {
        disabled: false,
        worldX: cell(world.x),
        worldY: cell(world.y),
        worldAngle: cell(world.angle),
        x: cell(anchor.x),
        y: cell(anchor.y),
        angle: cell(anchor.angle),
    };
}

/**
 * 欄の入力から、アンカーの後の値（親からの相対の位置・角度）を求める。親は変えない。
 * 文字列が空・有限の数でない・知らない欄・アンカーが無い・親の変換が逆にできないときは `null`（部品が元の表示へ書き戻す）。前と同じ値でも `null`（記録しない）。
 * 全体のX・Y：全体の値の該当の成分を入れた値に替え、親の相対へ戻す（角度は今のまま）。全体の角度：入れた角度（`normalizePartRotation`）を親の相対へ戻す（位置は今のまま）。
 * 相対のX・Y：その値（`-0` は0）。相対の角度：`normalizePartRotation`。
 * @param {Object} args
 * @param {string} args.field 欄の名前（`CHARACTER_ANCHOR_FIELD` の値）
 * @param {string} args.text 入力の文字列
 * @param {{parentId: string|null, x: number, y: number, angle: number}|null} args.anchor 選んでいるアンカー
 * @param {Array<Object>} args.parts パーツの並び
 * @returns {CharacterAnchorFieldChange|null}
 */
export function resolveCharacterAnchorFieldInput({ field, text, anchor, parts }) {
    if (!anchor || !Object.values(CHARACTER_ANCHOR_FIELD).includes(field)) {
        return null;
    }
    const input = parsePartFieldNumber(text);
    if (input === null) {
        return null;
    }
    let next;
    if (field === CHARACTER_ANCHOR_FIELD.X) {
        next = { x: input + 0, y: anchor.y, angle: anchor.angle };
    } else if (field === CHARACTER_ANCHOR_FIELD.Y) {
        next = { x: anchor.x, y: input + 0, angle: anchor.angle };
    } else if (field === CHARACTER_ANCHOR_FIELD.ANGLE) {
        next = { x: anchor.x, y: anchor.y, angle: normalizePartRotation(input) };
    } else {
        const world = resolveCharacterAnchorPose(anchor, parts);
        const key = field === CHARACTER_ANCHOR_FIELD.WORLD_X ? 'x' : (field === CHARACTER_ANCHOR_FIELD.WORLD_Y ? 'y' : 'angle');
        const target = { ...world, [key]: key === 'angle' ? normalizePartRotation(input) : input };
        if (target[key] === world[key]) {
            return null;
        }
        const relative = toCharacterAnchorRelativePose(findCharacterAnchorParentPart(parts, anchor.parentId), target);
        if (!relative) {
            return null;
        }
        next = key === 'angle'
            ? { x: anchor.x, y: anchor.y, angle: relative.angle }
            : { x: relative.x + 0, y: relative.y + 0, angle: anchor.angle };
    }
    if (next.x === anchor.x && next.y === anchor.y && next.angle === anchor.angle) {
        return null;
    }
    return next;
}
