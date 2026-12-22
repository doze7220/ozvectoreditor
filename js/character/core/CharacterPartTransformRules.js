/**
 * 責務: 選んでいるパーツの変形の外枠（1枚の傾いた枠・複数の縦横の枠）の組み立てと当たり・表示の外枠・カーソルの向きの直し方を、状態を持たない関数として提供する。
 * 外枠のハンドル・回転の範囲・反転の操作で前の値から後の値を求める計算も、この規則に置く。DOM・保存先・履歴を知らない。
 * パーツの値の形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照せず、読む項目だけを各関数に書く）。
 */
import { OperationMode } from '../../common/core/InputModes.js';
import { SCALE_HANDLE_NAMES, collectScaleFrame, hitTestScaleHandle, computeFrameCenter, computeBoundsScale } from '../../common/core/ScaleHandleRules.js';
import { hitTestRotationZone, rotateScaleFrame, resolveDisplayedScaleFrame, toRotationTransform, computeRotationAngle, ROTATION_SNAP_STEP } from '../../common/core/RotationRules.js';
import { CURSOR_SCENE } from '../../common/core/CursorSceneRules.js';
import { rotatePointByDegrees, computePartOrientedBounds, computePartFrameCorners, computePartMarkRect } from './CharacterPartRules.js';
import { CANVAS_ART_STATUS } from './CanvasArtRules.js';
import { PART_SCALE_RANGE, normalizePartRotation, clampPartScale } from './CharacterPartValueRules.js';

/*
 * 外枠のハンドルを「向きの座標」で使い回す理由（外枠の計算を書き写さず、今の規則を呼ぶため）。
 * 向きの座標は `v = R(-θ)·w`（画面の原点のまわりにパーツの角度 `-θ` を回すだけ。位置・倍率・反転は外さない）。
 * 元のキャンバスの座標へ戻して今の規則（`collectScaleFrame`・`hitTestScaleHandle`・`hitTestRotationZone`・`computeBoundsScale`）に渡すと、次のことが起きて使えない。
 *  - 当たりの大きさは画面上のpxで決まる（ハンドルは縦横とも `SCALE_HANDLE_HIT_SCREEN_PX / viewScale`、回転の範囲は角から `ROTATION_ZONE_SCREEN_PX / viewScale` の円）。
 *    元のキャンバスの座標は縦横で違う倍率・反転（`G`）を外した座標なので、画面では縦横に伸びた長方形・楕円になり、辺のハンドルを出す下限（辺の長さ×表示倍率）も画面の長さにならない。
 *  - スナップが画面の目に乗らない。反転したパーツでは `e` のハンドルが画面の左に出て、ハンドル名とカーソルの向きの表も逆になる。
 * 回転は長さも角度も変えないので、回転だけを外した向きの座標なら、当たりの大きさ・辺のハンドルの下限・回転の範囲が画面上のpxのまま正しく働く。
 * 倍率・反転は外枠 `B_v`（`computePartOrientedBounds`）に入っていて、`e` のハンドルはいつも向きの座標の右＝パーツの向きで右になる。
 * 描くときは向きの座標の外枠を `rotateScaleFrame` で画面へ写す。複数のとき・印のパーツのとき・角度が0のときは、向きの座標が画面の座標と同じ（`rotation = 0`）。
 */

/**
 * パーツの反転の軸の値の唯一の定義。`palette/` の部品は `core/` を import できないため、同じ文字列を非公開の定数で持つ（二重定義）。
 * @type {Readonly<{HORIZONTAL: string, VERTICAL: string}>}
 */
export const PART_FLIP_AXIS = Object.freeze({
    HORIZONTAL: 'horizontal',
    VERTICAL: 'vertical',
});

/**
 * 角度が90°の倍数かを見る許容（度）。
 * @type {number}
 */
const RIGHT_ANGLE_EPSILON_DEGREES = 1e-9;

/**
 * 変形の値の7つ。形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照せず、項目だけを書く）。
 * @typedef {Object} PartTransformValues
 * @property {number} x 元のキャンバスの原点を置く X（キャラクターの座標）
 * @property {number} y 元のキャンバスの原点を置く Y（キャラクターの座標）
 * @property {number} rotation 角度（度。画面で時計回りが正。-180より大きく180以下）
 * @property {number} scaleX 横の倍率（比。`1` が100%）
 * @property {number} scaleY 縦の倍率（比。`1` が100%）
 * @property {boolean} flipX 横の反転
 * @property {boolean} flipY 縦の反転
 */

/**
 * 操作の結果の1パーツ分。結果の並びは対象のパーツの並びの順。
 * @typedef {Object} PartTransformChange
 * @property {string} id パーツの識別子
 * @property {PartTransformValues} values 後の7つの値
 */

/**
 * 変形の外枠。
 * `frame` は向きの座標の外枠（1枚＝傾いた枠を回し戻した縦横の枠、複数・印＝画面の縦横の枠）。向きの座標から画面へは `rotation`（度）回す。
 * 印のパーツ（`empty`・`missing`）の外枠は印の四角でハンドルは空（拡大縮小できない。回転の範囲は角の外側で働く）。
 * @typedef {Object} PartTransformFrame
 * @property {'single'|'multi'} kind 1枚か複数か
 * @property {string[]} partIds 対象のパーツの識別子（並びの順。複数のときは読み込み中のものも含む）
 * @property {import('../../common/core/ScaleHandleRules.js').ScaleFrame} frame 向きの座標の外枠とハンドル
 * @property {number} rotation 向きの座標から画面への回転（度。複数・印は0）
 * @property {{x: number, y: number}} pivot 回転・反転の中心（1枚＝元のキャンバスの原点の位置、複数＝外枠の中心。キャラクターの座標）
 */

/**
 * 表示しているパーツだけを並びの順に返す（隠したパーツは画面での変形の対象にならない）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @template {{visible: boolean}} T
 * @param {T[]} parts パーツの並び
 * @returns {T[]} 表示しているパーツ（新しい配列）
 */
function listVisibleParts(parts) {
    return parts.filter((part) => part.visible);
}

/**
 * パーツの変形の7つの値を読み出す（7つの値の写しを作る所はここだけ。`CharacterPartFieldRules` もここを通す）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {{x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part パーツ
 * @returns {PartTransformValues} 7つの値（新しいオブジェクト）
 */
export function readPartTransformValues(part) {
    return { x: part.x, y: part.y, rotation: part.rotation, scaleX: part.scaleX, scaleY: part.scaleY, flipX: part.flipX, flipY: part.flipY };
}

/**
 * 角度（度）が0・90・180・-90（誤差 `1e-9` 度以内）のどれかか（90°の倍数の判定はここだけ）。
 * 90°の倍数では向きの座標への回転がちょうど（0・±1）で、刻みの目が原点のまわりの90°回転で自分に重なる。
 * @param {number} degrees 角度（度）
 * @returns {boolean} 90°の倍数なら真
 */
function isRightAngleRotation(degrees) {
    const quarter = degrees / 90;
    return Math.abs(quarter - Math.round(quarter)) * 90 <= RIGHT_ANGLE_EPSILON_DEGREES;
}

/**
 * 表示している複数のパーツの外枠の和（画面の縦横）を求める（外枠の和を求める所はここだけ。`collectPartTransformFrame` の複数のときと反転の軸が使う）。
 * 各パーツの `computePartFrameCorners` の4つの角（印は印の四角）の縦横の範囲の和。角が求められないパーツ（読み込み中）は和に入れない。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {Array<{canvasId: string, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} parts 表示しているパーツ
 * @param {function(string): import('./CanvasArtRules.js').CanvasArt} resolveArt キャンバスの識別子から絵の控えを引く
 * @param {number} viewScale 表示倍率（正の数）
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 外枠の和。角が1つも求められなければ `null`
 */
function unionPartFrameCorners(parts, resolveArt, viewScale) {
    let result = null;
    for (const part of parts) {
        const corners = computePartFrameCorners(part, resolveArt(part.canvasId), viewScale);
        if (!corners) {
            continue;
        }
        for (const corner of corners) {
            result = result === null
                ? { minX: corner.x, minY: corner.y, maxX: corner.x, maxY: corner.y }
                : {
                    minX: Math.min(result.minX, corner.x),
                    minY: Math.min(result.minY, corner.y),
                    maxX: Math.max(result.maxX, corner.x),
                    maxY: Math.max(result.maxY, corner.y),
                };
        }
    }
    return result;
}

/**
 * 選んでいるパーツの変形の外枠を組み立てる（描く・当たり・押したときの判定が共有する唯一の組み立て）。
 * 表示しているパーツだけを対象にする。`mode` が選択（`OperationMode.SELECT`）でない・対象が0枚なら `null`。
 * - 1枚・`ready`：`computePartOrientedBounds` を `collectScaleFrame` に通した枠（外枠が無い・出せないなら `null`）。`rotation = θ`、`pivot` は元のキャンバスの原点の位置。
 * - 1枚・`empty`・`missing`：印の四角（`computePartMarkRect`）を外枠にし、ハンドルは空。`rotation = 0`、`pivot` は印の中心（元のキャンバスの原点の位置）。
 * - 1枚・`loading`：`null`（外枠が出せない）。
 * - 2枚以上：各パーツの角（印は印の四角）の縦横の範囲の和を `collectScaleFrame` に通した枠。`rotation = 0`、`pivot` は外枠の中心。和が無い・出せないなら `null`。`partIds` は読み込み中も含む（一緒に動く）。
 * 外枠は保存しない・履歴に入れない（呼ぶたびに求める）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {string} args.mode 今働くツール（`OperationMode` の値）
 * @param {Array<{id: string, canvasId: string, visible: boolean, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts 選んでいるパーツ（並びの順）
 * @param {function(string): import('./CanvasArtRules.js').CanvasArt} args.resolveArt キャンバスの識別子から絵の控えを引く
 * @param {number} args.viewScale 表示倍率（正の数）
 * @returns {PartTransformFrame|null} 変形の外枠。出さないなら `null`
 */
export function collectPartTransformFrame({ mode, parts, resolveArt, viewScale }) {
    if (mode !== OperationMode.SELECT) {
        return null;
    }
    const targets = listVisibleParts(parts);
    if (targets.length === 0) {
        return null;
    }
    const partIds = targets.map((part) => part.id);
    if (targets.length === 1) {
        const part = targets[0];
        const art = resolveArt(part.canvasId);
        const pivot = { x: part.x, y: part.y };
        if (art.status === CANVAS_ART_STATUS.READY) {
            const oriented = computePartOrientedBounds(part, art);
            const frame = oriented ? collectScaleFrame(mode, oriented, viewScale) : null;
            return frame ? { kind: 'single', partIds, frame, rotation: part.rotation, pivot } : null;
        }
        if (art.status === CANVAS_ART_STATUS.EMPTY || art.status === CANVAS_ART_STATUS.MISSING) {
            const mark = computePartMarkRect(part, viewScale);
            const bounds = { minX: mark.x, minY: mark.y, maxX: mark.x + mark.width, maxY: mark.y + mark.height };
            return { kind: 'single', partIds, frame: { bounds, handles: [] }, rotation: 0, pivot };
        }
        return null;
    }
    const union = unionPartFrameCorners(targets, resolveArt, viewScale);
    const frame = union ? collectScaleFrame(mode, union, viewScale) : null;
    return frame ? { kind: 'multi', partIds, frame, rotation: 0, pivot: computeFrameCenter(frame.bounds) } : null;
}

/**
 * 点が変形の外枠のハンドルか回転の範囲に当たるかを調べる。
 * 点を向きの座標（`rotatePointByDegrees(point, -rotation)`）にして、`hitTestScaleHandle`（ハンドル）→ `hitTestRotationZone`（回転の範囲）の順に当てる。
 * ハンドルに当たれば回転の範囲は見ない（拡大縮小が優先）。
 * @param {PartTransformFrame|null} frame `collectPartTransformFrame` の結果
 * @param {{x: number, y: number}} point カーソル位置（キャラクターの座標）
 * @param {number} viewScale 表示倍率（正の数）
 * @returns {{handle: string|null, corner: string|null}} 当たったハンドル名・回転の範囲の角の名前（当たらなければどちらも `null`。`frame` が `null` でも両方 `null`）
 */
export function hitTestPartTransformFrame(frame, point, viewScale) {
    if (!frame) {
        return { handle: null, corner: null };
    }
    const oriented = rotatePointByDegrees(point, -frame.rotation);
    const handle = hitTestScaleHandle(frame.frame, oriented, viewScale);
    if (handle !== null) {
        return { handle, corner: null };
    }
    return { handle: null, corner: hitTestRotationZone(frame.frame, oriented, viewScale) };
}

/**
 * 描く外枠を求める（`CanvasManager.render` の `scaleFrame` へ渡す形）。
 * - `rotationView`（複数を回している間の `{frame, center, angle}`）があれば、`resolveDisplayedScaleFrame` で押した時点の外枠を回した形。
 * - なければ、`rotation` が0なら `frame.frame` のまま、0でなければ向きの座標の外枠を `rotateScaleFrame` で画面へ写した形。
 * `pivot`（回転・反転の中心の印）は1枚のときだけ。複数・回している間は `null`。
 * @param {PartTransformFrame|null} frame `collectPartTransformFrame` の結果
 * @param {import('../../common/core/RotationRules.js').RotationDragView|null} rotationView 複数を回している間の控え。回していなければ `null`
 * @returns {{scaleFrame: (import('../../common/core/ScaleHandleRules.js').ScaleFrame|import('../../common/core/RotationRules.js').RotatedScaleFrame), pivot: ({x: number, y: number}|null)}|null} 描く外枠と中心の印の位置。`frame` が `null` なら `null`
 */
export function resolvePartTransformFrameView(frame, rotationView) {
    if (!frame) {
        return null;
    }
    if (rotationView) {
        return { scaleFrame: resolveDisplayedScaleFrame(frame.frame, rotationView), pivot: null };
    }
    const pivot = frame.kind === 'single' ? { x: frame.pivot.x, y: frame.pivot.y } : null;
    if (frame.rotation === 0) {
        return { scaleFrame: frame.frame, pivot };
    }
    const transform = toRotationTransform({ x: 0, y: 0 }, (frame.rotation * Math.PI) / 180);
    return { scaleFrame: rotateScaleFrame(frame.frame, transform), pivot };
}

/**
 * ハンドル名の向き（`dirX`・`dirY`。−1・0・1）を読む。読み方は `ScaleHandleRules.SCALE_HANDLE_NAMES` の JSDoc と `computeBoundsScale` の `dirX`・`dirY` と同じ
 * （名前に `'w'` を含めば `dirX = -1`、`'e'` なら 1、`'n'` なら `dirY = -1`、`'s'` なら 1、ほかは 0）。ハンドル名と向きの表は書かない。
 * @param {string} name ハンドル名
 * @returns {{dirX: number, dirY: number}} 向き
 */
function readHandleDirection(name) {
    const dirX = name.includes('w') ? -1 : (name.includes('e') ? 1 : 0);
    const dirY = name.includes('n') ? -1 : (name.includes('s') ? 1 : 0);
    return { dirX, dirY };
}

/**
 * 向きの座標のハンドル名を、パーツの角度 `rotation`（度）回した画面の向きに最も近い45°刻みのハンドル名に直す。
 * ハンドルの向きを `rotatePointByDegrees` で回し、`Math.atan2` の角を45°刻みに丸めた向きから `SCALE_HANDLE_NAMES` の中の同じ向きの名前を選ぶ。
 * 向きの読めない名前（未知）はそのまま返す。
 * @param {string} name 向きの座標のハンドル名
 * @param {number} rotation パーツの角度（度）
 * @returns {string} 画面の向きのハンドル名
 */
function orientHandleName(name, rotation) {
    const { dirX, dirY } = readHandleDirection(name);
    if (dirX === 0 && dirY === 0) {
        return name;
    }
    const rotated = rotatePointByDegrees({ x: dirX, y: dirY }, rotation);
    const step = Math.round(Math.atan2(rotated.y, rotated.x) / (Math.PI / 4));
    const dx = Math.round(Math.cos(step * (Math.PI / 4)));
    const dy = Math.round(Math.sin(step * (Math.PI / 4)));
    const found = Object.values(SCALE_HANDLE_NAMES).find((candidate) => {
        const d = readHandleDirection(candidate);
        return d.dirX === dx && d.dirY === dy;
    });
    return found ?? name;
}

/**
 * カーソルの場面を、変形の外枠の向き `rotation`（度）に合わせて直した場面を返す（カーソルの形の表・絵の向きの表はそのまま使う）。
 * - `rotation` が0（か有限でない）・場面が `null`：`scene` のまま。
 * - 拡大縮小の場面（`CURSOR_SCENE.SELECT_SCALE`）：`handle` を画面の向きの名前に直した新しい場面。
 * - 回転の場面（`SELECT_ROTATE`・`SELECT_ROTATING`）：`angle` に `rotation` のラジアンを足した新しい場面（`angle` が `null` なら 0 とみなす）。
 * - ほかの場面：`scene` のまま。引数を書き換えない。
 * @param {import('../../common/core/CursorSceneRules.js').CursorScene|null} scene カーソルの場面
 * @param {number} rotation 外枠の向き（度。向きの座標から画面への回転）
 * @returns {import('../../common/core/CursorSceneRules.js').CursorScene|null} 直した場面
 */
export function orientPartCursorScene(scene, rotation) {
    if (!scene || !Number.isFinite(rotation) || rotation === 0) {
        return scene;
    }
    if (scene.name === CURSOR_SCENE.SELECT_SCALE && typeof scene.handle === 'string') {
        return { ...scene, handle: orientHandleName(scene.handle, rotation) };
    }
    if (scene.name === CURSOR_SCENE.SELECT_ROTATE || scene.name === CURSOR_SCENE.SELECT_ROTATING) {
        return { ...scene, angle: (scene.angle ?? 0) + (rotation * Math.PI) / 180 };
    }
    return scene;
}

/**
 * `Shift` で回すときの刻み（度）。`RotationRules.ROTATION_SNAP_STEP`（ラジアン）の15°と同じ大きさで、後の値をちょうどの15°の倍数にするために度で持つ。
 * @type {number}
 */
const ROTATION_SNAP_DEGREES = 15;

/**
 * 後の値の組を作る（前の値へ変える値を重ねる所はここだけ。写しを作る所は `readPartTransformValues`）。`-0` は0にする。
 * @param {PartTransformValues} base 前の値
 * @param {Partial<PartTransformValues>} overrides 変える値
 * @returns {PartTransformValues} 後の値（新しいオブジェクト）
 */
function buildChangedValues(base, overrides) {
    const values = { ...base, ...overrides };
    return { ...values, x: values.x + 0, y: values.y + 0 };
}

/**
 * 線形の部分 `R(θ)·G` に符号の対角の行列 `Σ = diag(σx, σy)`（`σ` は −1 か 1）を掛けた後の、角度と反転を求める（反転・複数の拡大縮小が共有する唯一の計算）。
 * `Σ·R(θ)·G` が `R(θ')·G'` の形に戻ることを使う（ゆがみが出ない）：`Σ = I` → 変わらない／`Σ = H`（`σx = −1`）→ `θ' = norm(−θ)`・`flipX` を切り替え／
 * `Σ = V`（`σy = −1`）→ `θ' = norm(−θ)`・`flipY` を切り替え／`Σ = −I` → `θ` は同じ・`flipX`・`flipY` を両方切り替え（`−I·R·G = R·(−G)`）。
 * 根拠の恒等式：`H·R(θ) = R(−θ)·H`・`V·R(θ) = R(−θ)·V`、対角の行列どうしは掛ける順を入れ替えてよい。
 * @param {PartTransformValues} values 前の値
 * @param {number} sigmaX 横の符号（負なら横に鏡写し）
 * @param {number} sigmaY 縦の符号（負なら縦に鏡写し）
 * @returns {{rotation: number, flipX: boolean, flipY: boolean}} 後の角度と反転
 */
function reflectPartLinear(values, sigmaX, sigmaY) {
    const mirrorX = sigmaX < 0;
    const mirrorY = sigmaY < 0;
    if (mirrorX && mirrorY) {
        return { rotation: values.rotation, flipX: !values.flipX, flipY: !values.flipY };
    }
    if (mirrorX || mirrorY) {
        return { rotation: normalizePartRotation(-values.rotation), flipX: mirrorX ? !values.flipX : values.flipX, flipY: mirrorY ? !values.flipY : values.flipY };
    }
    return { rotation: values.rotation, flipX: values.flipX, flipY: values.flipY };
}

/**
 * 倍率 `scale` のパーツが、操作の倍率 `k` の大きさ `|k|` として取れる範囲を求める（`scale·|k|` が `PART_SCALE_RANGE` の中に収まる範囲）。
 * @param {number} scale 今の倍率（比）
 * @returns {{lo: number, hi: number}} 大きさの下限・上限
 */
function readMagnitudeRange(scale) {
    return { lo: PART_SCALE_RANGE.min / scale, hi: PART_SCALE_RANGE.max / scale };
}

/**
 * 大きさを範囲へ収める。
 * @param {number} magnitude 大きさ（正の数）
 * @param {{lo: number, hi: number}} range 範囲
 * @returns {number} 収めた大きさ
 */
function clampMagnitude(magnitude, range) {
    return Math.min(range.hi, Math.max(range.lo, magnitude));
}

/**
 * 複数の範囲の重なり（下限の大きい方〜上限の小さい方）を返す。
 * @param {Array<{lo: number, hi: number}>} ranges 範囲の並び（1つ以上）
 * @returns {{lo: number, hi: number}} 重なり
 */
function intersectMagnitudeRanges(ranges) {
    return { lo: Math.max(...ranges.map((range) => range.lo)), hi: Math.min(...ranges.map((range) => range.hi)) };
}

/**
 * 符号（0は正）。
 * @param {number} value 値
 * @returns {number} −1 か 1
 */
function signOf(value) {
    return value < 0 ? -1 : 1;
}

/**
 * 1枚の拡大縮小（向きの座標の対角の拡大縮小 `K = diag(kx, ky)` と動かない点 `o`）の計算。`resolvePartScaleDrag` が呼ぶ。
 * 向きの座標 `v = R(−θ)·w` で `computeBoundsScale` を呼ぶ。後の値は `sx' = |kx|·sx`・`fx' = fx !== (kx < 0)`（縦も同じ）・`θ' = θ`・`p' = R(θ)·(o + K·(R(−θ)·p − o))`。
 * ゆがまない理由：画面での変換は `R(θ)∘(v ↦ o + K(v − o))∘R(−θ)` で、`R(θ)·K·R(−θ)·R(θ)·G = R(θ)·(K·G)`。`K·G` は対角なので `G' = K·G` として値の組で表せる。
 * 範囲：`Shift` でなければ軸ごとに `|k|` を `[min / s, max / s]` へ収める（符号は保つ）。`Shift` なら外枠の長さが0でない軸の `|k|`（`computeBoundsScale` が同じ値にしている）をそれらの範囲の重なりへ収める（長さ0の軸は `k = 1`）。
 * 刻み：`θ` が90°の倍数のときだけ渡された `step` を使い、それ以外は `null`（丸めない）。
 * @param {PartTransformFrame} frame 押した時点の外枠
 * @param {PartTransformValues} values 押した時点のパーツの値
 * @param {Object} args `resolvePartScaleDrag` の引数
 * @returns {{changes: PartTransformChange[], applied: {scaleX: number, scaleY: number}}} 結果
 */
function resolveSingleScale(frame, values, args) {
    const { handle, pointer, keepAspect, fromCenter, step, previous, id } = args;
    const bounds = frame.frame.bounds;
    const raw = computeBoundsScale({
        handle,
        bounds,
        pointer: rotatePointByDegrees(pointer, -values.rotation),
        keepAspect,
        fromCenter,
        step: isRightAngleRotation(values.rotation) ? step : null,
        previous,
    });
    const rangeX = readMagnitudeRange(values.scaleX);
    const rangeY = readMagnitudeRange(values.scaleY);
    let kx;
    let ky;
    if (keepAspect) {
        const hasX = bounds.maxX - bounds.minX !== 0;
        const hasY = bounds.maxY - bounds.minY !== 0;
        const ranges = [];
        if (hasX) {
            ranges.push(rangeX);
        }
        if (hasY) {
            ranges.push(rangeY);
        }
        if (ranges.length === 0) {
            kx = 1;
            ky = 1;
        } else {
            const magnitude = clampMagnitude(Math.abs(hasX ? raw.scaleX : raw.scaleY), intersectMagnitudeRanges(ranges));
            kx = hasX ? signOf(raw.scaleX) * magnitude : 1;
            ky = hasY ? signOf(raw.scaleY) * magnitude : 1;
        }
    } else {
        kx = signOf(raw.scaleX) * clampMagnitude(Math.abs(raw.scaleX), rangeX);
        ky = signOf(raw.scaleY) * clampMagnitude(Math.abs(raw.scaleY), rangeY);
    }
    const oriented = rotatePointByDegrees({ x: values.x, y: values.y }, -values.rotation);
    const scaled = { x: raw.originX + kx * (oriented.x - raw.originX), y: raw.originY + ky * (oriented.y - raw.originY) };
    const position = rotatePointByDegrees(scaled, values.rotation);
    const next = buildChangedValues(values, {
        x: position.x,
        y: position.y,
        scaleX: clampPartScale(Math.abs(kx) * values.scaleX),
        scaleY: clampPartScale(Math.abs(ky) * values.scaleY),
        flipX: values.flipX !== (kx < 0),
        flipY: values.flipY !== (ky < 0),
    });
    return { changes: [{ id, values: next }], applied: { scaleX: kx, scaleY: ky } };
}

/**
 * 複数の拡大縮小（画面の縦横の外枠で、比を保って全体をまとめて変える）の計算。`resolvePartScaleDrag` が呼ぶ。
 * `computeBoundsScale`（`keepAspect` 真）の結果から、大きさ `m`（引く軸の `|k|`。辺で長さ0の軸を1にする場合も `m` にそろえる）と向き `σx`・`σy`（引かない軸は +1）を求め、`K = diag(σx·m, σy·m)`。
 * 各パーツ：`p' = o + K·(p − o)`、`s' = m·s`、角度と反転は `reflectPartLinear`（`K·R(θ)·G = m·Σ·R(θ)·G` が値の組に戻る。縦横の倍率が違うとゆがむので、比を保つ）。
 * 範囲：`m` を全部のパーツの両方の軸の範囲の重なりへ収める（どれか1枚が端に着いたら全体が止まる）。
 * @param {PartTransformFrame} frame 押した時点の外枠
 * @param {Array<{id: string, values: PartTransformValues}>} entries 対象のパーツの識別子と値（並びの順）
 * @param {Object} args `resolvePartScaleDrag` の引数
 * @returns {{changes: PartTransformChange[], applied: {scaleX: number, scaleY: number}}} 結果
 */
function resolveMultiScale(frame, entries, args) {
    const { handle, pointer, fromCenter, step, previous } = args;
    const bounds = frame.frame.bounds;
    const raw = computeBoundsScale({ handle, bounds, pointer, keepAspect: true, fromCenter, step, previous });
    const { dirX, dirY } = readHandleDirection(handle);
    const pullsX = dirX !== 0 && bounds.maxX - bounds.minX !== 0;
    const pullsY = dirY !== 0 && bounds.maxY - bounds.minY !== 0;
    let magnitude = 1;
    if (pullsX) {
        magnitude = Math.abs(raw.scaleX);
    } else if (pullsY) {
        magnitude = Math.abs(raw.scaleY);
    }
    const sigmaX = pullsX ? signOf(raw.scaleX) : 1;
    const sigmaY = pullsY ? signOf(raw.scaleY) : 1;
    const ranges = [];
    for (const entry of entries) {
        ranges.push(readMagnitudeRange(entry.values.scaleX), readMagnitudeRange(entry.values.scaleY));
    }
    if (ranges.length > 0) {
        magnitude = clampMagnitude(magnitude, intersectMagnitudeRanges(ranges));
    }
    const changes = entries.map(({ id, values }) => {
        const linear = reflectPartLinear(values, sigmaX, sigmaY);
        return {
            id,
            values: buildChangedValues(values, {
                x: raw.originX + sigmaX * magnitude * (values.x - raw.originX),
                y: raw.originY + sigmaY * magnitude * (values.y - raw.originY),
                rotation: linear.rotation,
                scaleX: clampPartScale(magnitude * values.scaleX),
                scaleY: clampPartScale(magnitude * values.scaleY),
                flipX: linear.flipX,
                flipY: linear.flipY,
            }),
        };
    });
    return { changes, applied: { scaleX: sigmaX * magnitude, scaleY: sigmaY * magnitude } };
}

/**
 * 外枠のハンドルを引いたときの、前の値から後の値を求める。パーツの値は書き換えない（値を当てるのは `edit/`）。
 * 1枚（`frame.kind` が `'single'`）：向きの座標で引く（`resolveSingleScale`）。`keepAspect`・`step` は渡されたものを使い、`step` は角度が90°の倍数のときだけ働く。
 * 複数：全体の外枠で比を保って引く（`resolveMultiScale`。`keepAspect` は常に真として扱い、引数の値は見ない）。
 * 倍率と動かない点の計算・スナップの当て方は `computeBoundsScale`、倍率の範囲は `CharacterPartValueRules` を呼ぶ（式を写さない）。
 * どの場合も後の値は、角度・倍率・反転・位置の値の組で表せる（`reflectPartLinear` の説明のとおりゆがまない）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない。読む項目は `PartTransformValues` と `id`）。
 * @param {Object} args
 * @param {PartTransformFrame} args.frame 押した時点の外枠
 * @param {Array<{id: string, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts 押した時点の対象のパーツ（`frame.partIds` のもの）
 * @param {string} args.handle 引いているハンドル名（向きの座標の名前）
 * @param {{x: number, y: number}} args.pointer 今のカーソル位置（キャラクターの座標）
 * @param {boolean} args.keepAspect `Shift`（比を保つ）
 * @param {boolean} args.fromCenter `Alt`（中心を動かさない）
 * @param {number|null} args.step 刻み（`resolveUnitSnapStep` の結果。`null` なら丸めない）
 * @param {{scaleX: number, scaleY: number}} args.previous 直前の `applied`（最初は `{scaleX: 1, scaleY: 1}`）
 * @returns {{changes: PartTransformChange[], applied: {scaleX: number, scaleY: number}}} 後の値（`parts` の並びの順）と、次の追従の `previous`（範囲に収めた後の符号つきの倍率）
 */
export function resolvePartScaleDrag({ frame, parts, handle, pointer, keepAspect, fromCenter, step, previous }) {
    const entries = parts.map((part) => ({ id: part.id, values: readPartTransformValues(part) }));
    if (entries.length === 0) {
        return { changes: [], applied: { scaleX: previous.scaleX, scaleY: previous.scaleY } };
    }
    if (frame.kind === 'single') {
        return resolveSingleScale(frame, entries[0].values, { id: entries[0].id, handle, pointer, keepAspect, fromCenter, step, previous });
    }
    return resolveMultiScale(frame, entries, { handle, pointer, fromCenter, step, previous });
}

/**
 * 角の外側で回すときの、前の値から後の値を求める。パーツの値は書き換えない。
 * 中心は `frame.pivot`（1枚＝元のキャンバスの原点の位置、複数＝押した時点の外枠の中心）。回した量 `Δ`（度）は `computeRotationAngle` の `angle`（ラジアン）を度にしたもの
 * （`snapToStep` のときはちょうどの15°の倍数）。
 * 1枚：`θ' = norm(θ + Δ)`、位置・倍率・反転は同じ。複数：各パーツ `p' = C + R(Δ)·(p − C)`・`θ' = norm(θ + Δ)`、倍率・反転は同じ。
 * `R(Δ)·R(θ)·G = R(θ + Δ)·G` なのでゆがまない。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {PartTransformFrame} args.frame 押した時点の外枠
 * @param {Array<{id: string, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts 押した時点の対象のパーツ
 * @param {{x: number, y: number}} args.origin 押した位置（キャラクターの座標）
 * @param {{x: number, y: number}} args.pointer 今のカーソル位置（キャラクターの座標）
 * @param {number} args.previousRaw 直前の `raw`（最初は0）
 * @param {boolean} args.snapToStep `Shift`（15°刻み）
 * @returns {{changes: PartTransformChange[], raw: number, angle: number}} 後の値（`parts` の並びの順）、次の追従の `previousRaw`、回した角度（ラジアン）
 */
export function resolvePartRotationDrag({ frame, parts, origin, pointer, previousRaw, snapToStep }) {
    const rotation = computeRotationAngle({ center: frame.pivot, origin, pointer, previousRaw, snapToStep });
    const delta = snapToStep
        ? ROTATION_SNAP_DEGREES * Math.round(rotation.angle / ROTATION_SNAP_STEP) + 0
        : (rotation.angle * 180) / Math.PI;
    const changes = parts.map((part) => {
        const values = readPartTransformValues(part);
        const overrides = { rotation: normalizePartRotation(values.rotation + delta) };
        if (frame.kind === 'multi') {
            const moved = rotatePointByDegrees({ x: values.x - frame.pivot.x, y: values.y - frame.pivot.y }, delta);
            overrides.x = frame.pivot.x + moved.x;
            overrides.y = frame.pivot.y + moved.y;
        }
        return { id: part.id, values: buildChangedValues(values, overrides) };
    });
    return { changes, raw: rotation.raw, angle: rotation.angle };
}

/**
 * 反転（`Shift`＋`H`／`V`・ボタン・メニュー）の、前の値から後の値を求める。パーツの値は書き換えない。ツール（`mode`）は見ない。
 * 表示しているパーツだけを対象にする。0枚・未知の軸は `null`。
 * 1枚は外枠を使わず、元のキャンバスの原点を通る画面の縦（横）の線で写す（位置は変わらない）。2枚以上は `unionPartFrameCorners`（`collectPartTransformFrame` と同じ和）の外枠の中心 `C` を通る線で写す
 * （横：`x' = 2·Cx − x`、縦：`y' = 2·Cy − y`。外枠が求まらなければ `null`）。
 * 線形の部分は `reflectPartLinear`（横＝`σ = (−1, 1)`、縦＝`σ = (1, −1)`）。2回で元へ戻る。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {Array<{id: string, canvasId: string, visible: boolean, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts 選んでいるパーツ（並びの順）
 * @param {function(string): import('./CanvasArtRules.js').CanvasArt} args.resolveArt キャンバスの識別子から絵の控えを引く
 * @param {number} args.viewScale 表示倍率（正の数）
 * @param {string} args.axis 反転の軸（`PART_FLIP_AXIS` の値）
 * @returns {PartTransformChange[]|null} 後の値（表示しているパーツの並びの順）。反転できなければ `null`
 */
export function resolvePartFlip({ parts, resolveArt, viewScale, axis }) {
    const horizontal = axis === PART_FLIP_AXIS.HORIZONTAL;
    if (!horizontal && axis !== PART_FLIP_AXIS.VERTICAL) {
        return null;
    }
    const targets = listVisibleParts(parts);
    if (targets.length === 0) {
        return null;
    }
    let center = null;
    if (targets.length > 1) {
        const union = unionPartFrameCorners(targets, resolveArt, viewScale);
        if (!union) {
            return null;
        }
        center = computeFrameCenter(union);
    }
    return targets.map((part) => {
        const values = readPartTransformValues(part);
        const linear = reflectPartLinear(values, horizontal ? -1 : 1, horizontal ? 1 : -1);
        const overrides = { rotation: linear.rotation, flipX: linear.flipX, flipY: linear.flipY };
        if (center) {
            if (horizontal) {
                overrides.x = 2 * center.x - values.x;
            } else {
                overrides.y = 2 * center.y - values.y;
            }
        }
        return { id: part.id, values: buildChangedValues(values, overrides) };
    });
}
