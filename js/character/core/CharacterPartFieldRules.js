/**
 * 責務: キャラクターエディタのオプションバーのパーツ・アンカーの欄のまとまりを出すか、パーツの欄（位置・角度・倍率・比率の鍵・反転）の出す内容・入力からパーツの値の変更を求める規則を、状態を持たない関数として提供する。
 * import は `InputModes`・`CharacterPartValueRules`・`CharacterPartTransformRules`（7つの値の読み出しだけ）だけ。DOM・保存先・履歴を知らない。
 */

/*
 * 置き場所の理由: ベクターエディタの欄の規則は `edit/` にあるが、表に `js/character/edit/ -> js/character/core/` の向きが無いから、`edit/ -> core/` の import はできない。
 * 値の範囲（`CharacterPartValueRules`）も `core/` にあるので、`core/ -> core/` で許される `core/` に置く。
 */

import { OperationMode } from '../../common/core/InputModes.js';
import { clampPartScale, normalizePartRotation } from './CharacterPartValueRules.js';
import { readPartTransformValues } from './CharacterPartTransformRules.js';

/**
 * 欄の名前の唯一の定義。`palette/` の部品は同じ文字列を非公開の定数で持つ（二重定義）。
 * @type {Readonly<{X: string, Y: string, ROTATION: string, SCALE_X: string, SCALE_Y: string}>}
 */
export const PART_FIELD = Object.freeze({
    X: 'x',
    Y: 'y',
    ROTATION: 'rotation',
    SCALE_X: 'scaleX',
    SCALE_Y: 'scaleY',
});

/**
 * 1つの欄の表示の内容。
 * @typedef {Object} PartFieldCell
 * @property {string} text 欄に出す文字列（混在・空のときは空文字）
 * @property {boolean} mixed 選んでいるパーツで値が違う（部品が `placeholder` に「混在」を出す）
 */

/**
 * パーツの欄の表示の内容。
 * @typedef {Object} PartFieldView
 * @property {boolean} disabled 欄を押せない（選んでいるパーツが0枚）
 * @property {PartFieldCell} x X
 * @property {PartFieldCell} y Y
 * @property {PartFieldCell} rotation 角度（度）
 * @property {PartFieldCell} scaleX 横の倍率（%）
 * @property {PartFieldCell} scaleY 縦の倍率（%）
 * @property {boolean} aspectLocked 比率の鍵が掛かっているか
 * @property {boolean} flipDisabled 反転のボタンを押せない（表示しているパーツが1枚も無い）
 */

/**
 * キャラクターエディタのオプションバーのパーツの欄のまとまりを出すか。選択のツールで、アンカーを選んでいないときだけ真。
 * この関数と `isCharacterAnchorFieldGroupVisible` の2つで、キャラクターエディタのまとまりの出す・隠すの唯一の判定
 * （ベクターエディタのまとまりは `OptionBarGroupRules`）。
 * @param {string} mode 今働くツール（`OperationMode` の値）
 * @param {boolean} [characterAnchorSelected] アンカーを選んでいるか（省けば偽）
 * @returns {boolean}
 */
export function isPartFieldGroupVisible(mode, characterAnchorSelected = false) {
    return mode === OperationMode.SELECT && characterAnchorSelected !== true;
}

/**
 * キャラクターエディタのオプションバーのアンカーの欄のまとまりを出すか。選択のツールで、アンカーを選んでいるときだけ真。
 * `isPartFieldGroupVisible` と対で、キャラクターエディタのまとまりの出す・隠すの唯一の判定。
 * @param {string} mode 今働くツール（`OperationMode` の値）
 * @param {boolean} characterAnchorSelected アンカーを選んでいるか
 * @returns {boolean}
 */
export function isCharacterAnchorFieldGroupVisible(mode, characterAnchorSelected) {
    return mode === OperationMode.SELECT && characterAnchorSelected === true;
}

/**
 * 欄に出す数を、小数第2位まで（末尾の0なし。`-0`は`0`）の文字列にする。値そのものは丸めない。
 * @param {number} value 有限の数
 * @returns {string}
 */
export function formatPartFieldNumber(value) {
    return String(Math.round(value * 100) / 100 + 0);
}

/**
 * 全部のパーツで同じ値なら、その値の文字列。違えば混在。
 * @param {Array<Object>} parts 選んでいるパーツ
 * @param {function(Object): number} read パーツから値を読む関数
 * @returns {PartFieldCell}
 */
function buildCell(parts, read) {
    if (parts.length === 0) {
        return { text: '', mixed: false };
    }
    const first = read(parts[0]);
    for (const part of parts) {
        if (read(part) !== first) {
            return { text: '', mixed: true };
        }
    }
    return { text: formatPartFieldNumber(first), mixed: false };
}

/**
 * 欄の表示の内容を求める。
 * 今の値を出す（ベクターエディタの角度の欄は「入れた分だけ回す」で、向きも逆。ここは値そのもの＝時計回りが正を出す）。
 * 倍率は`×100`の%で出す。欄と比率の鍵は隠したパーツも対象のまま。反転のボタンだけは表示しているパーツで決める
 * （キー・メニューの `resolvePartFlip`・`canFlip` と同じ動きにするため）。
 * @param {Array<Object>} parts 選んでいるパーツ（隠したものも含む。`x`・`y`・`rotation`・`scaleX`・`scaleY`・`visible` を読む）
 * @param {boolean} aspectLocked 比率の鍵が掛かっているか
 * @returns {PartFieldView}
 */
export function buildPartFieldView(parts, aspectLocked) {
    return {
        disabled: parts.length === 0,
        x: buildCell(parts, (part) => part.x),
        y: buildCell(parts, (part) => part.y),
        rotation: buildCell(parts, (part) => part.rotation),
        scaleX: buildCell(parts, (part) => part.scaleX * 100),
        scaleY: buildCell(parts, (part) => part.scaleY * 100),
        aspectLocked: aspectLocked === true,
        flipDisabled: !parts.some((part) => part.visible === true),
    };
}

/**
 * 文字列を有限の数にする。空・空白だけ・数でない・有限でないものは `null`。
 * パーツの欄とアンカーの欄（`CharacterAnchorFieldRules`）の同じ受け付け。
 * @param {string} text 入力の文字列
 * @returns {number|null}
 */
export function parsePartFieldNumber(text) {
    if (typeof text !== 'string' || text.trim() === '') {
        return null;
    }
    const value = Number(text);
    return Number.isFinite(value) ? value : null;
}

/**
 * 欄の入力から、選んでいるパーツ全部の後の値を求める。
 * 文字列が空・有限の数でない・知らない欄は `null`（部品が元の表示へ書き戻す）。
 * X・Yはその値、角度は `normalizePartRotation`、倍率は `clampPartScale(値 / 100)`。
 * 比率の鍵が掛かっているときは、変えた軸の倍率の割合（後÷前）をもう片方へ掛けて `clampPartScale` する（パーツごと）。
 * どのパーツも変わらないときも `null`。
 * @param {Object} args
 * @param {string} args.field 欄の名前（`PART_FIELD` の値）
 * @param {string} args.text 入力の文字列
 * @param {Array<Object>} args.parts 選んでいるパーツ（隠したものも含む）
 * @param {boolean} args.aspectLocked 比率の鍵が掛かっているか
 * @returns {Array<import('./CharacterPartTransformRules.js').PartTransformChange>|null} 後の値（`parts` の並びの順）
 */
export function resolvePartFieldInput({ field, text, parts, aspectLocked }) {
    if (!Object.values(PART_FIELD).includes(field)) {
        return null;
    }
    const input = parsePartFieldNumber(text);
    if (input === null || parts.length === 0) {
        return null;
    }
    let changed = false;
    const changes = parts.map((part) => {
        const values = readPartTransformValues(part);
        if (field === PART_FIELD.X) {
            values.x = input + 0;
        } else if (field === PART_FIELD.Y) {
            values.y = input + 0;
        } else if (field === PART_FIELD.ROTATION) {
            values.rotation = normalizePartRotation(input);
        } else {
            const isX = field === PART_FIELD.SCALE_X;
            const own = isX ? 'scaleX' : 'scaleY';
            const other = isX ? 'scaleY' : 'scaleX';
            values[own] = clampPartScale(input / 100);
            if (aspectLocked === true) {
                values[other] = clampPartScale(part[other] * (values[own] / part[own]));
            }
        }
        for (const key of Object.keys(values)) {
            if (values[key] !== part[key]) {
                changed = true;
            }
        }
        return { id: part.id, values };
    });
    return changed ? changes : null;
}
