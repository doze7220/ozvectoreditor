/**
 * 責務: パーツの変形の値（角度・横と縦の倍率）の範囲とそろえ方を、状態を持たない関数と定数として提供する。
 * ほかのファイルを import しない。
 */

/**
 * 置き場所の理由: パーツの値の読み取り（`io/CharacterSerializer`）・操作の計算（`core/CharacterPartTransformRules`）・
 * 欄の規則（`core/CharacterPartFieldRules`）の3か所が同じ範囲を使う。`core/` は `io/` を import できないので、
 * `io/` から import できる、何も import しないファイルとしてここに置く。
 */

/**
 * パーツの倍率の範囲（比。`1`が100%）。
 * @type {{min: number, max: number}}
 */
export const PART_SCALE_RANGE = Object.freeze({ min: 0.01, max: 100 });

/**
 * パーツの角度（度）を、-180より大きく180以下にそろえる。`-0`は0にする。
 * @param {number} degrees 有限の数（度）
 * @returns {number}
 */
export function normalizePartRotation(degrees) {
    const result = degrees - 360 * Math.ceil((degrees - 180) / 360);
    return result === 0 ? 0 : result;
}

/**
 * パーツの倍率（比）を`PART_SCALE_RANGE`の範囲へ収める。
 * @param {number} value 有限の数（比）
 * @returns {number}
 */
export function clampPartScale(value) {
    return Math.min(PART_SCALE_RANGE.max, Math.max(PART_SCALE_RANGE.min, value));
}
