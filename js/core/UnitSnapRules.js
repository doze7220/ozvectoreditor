/**
 * 責務: スナップ（座標（`Shift`で向きを限定して動かすときなどは移動量）を刻みの倍数へ丸めること。端点への吸い付きとは別）の規則を、状態を持たない関数として提供する。
 * 引数を書き換えず新しいオブジェクトを返す。importなし・DOMなし（図形・VectorModel・表示倍率・修飾キーを知らない）。
 * 点を打つ位置・図形や頂点を動かす位置・拡大縮小・座標の表示が同じ規則を使うので、規則を変えるとそれらが同時に変わる。単位の値（1・10）はここに書かず、`UnitSnapSettings`の`UNIT_SNAP_STEPS`が唯一の定義箇所。
 */

/**
 * 刻みが丸めに使える値か（正の有限の数値か）を判定する。モジュール内だけで使う（exportしない）。
 * `null`（スナップOFF・`Ctrl`を押している間）やその他の値は丸めない刻みとして扱う。
 * @param {*} step 刻み
 * @returns {boolean} 正の有限の数値なら true
 */
function isRoundingStep(step) {
    return typeof step === 'number' && Number.isFinite(step) && step > 0;
}

/**
 * 1つの値を刻みの倍数へ丸める。モジュール内だけで使う（exportしない）。
 * ちょうど中間の値は0から遠い側へ丸める（`2.5`→`3`、`-2.5`→`-3`。符号について対称で、同じ入力には常に同じ結果）。
 * 結果が0（`-0`を含む）のときは`0`を返す（`-0`を返さない）。有限の数値と正の有限の刻みを前提とする（NaN・Infinityは扱わない）。
 * @param {number} value 丸める値
 * @param {number} step 刻み（正の有限の数値）
 * @returns {number} 刻みの倍数
 */
function roundScalarToUnit(value, step) {
    const rounded = Math.sign(value) * Math.round(Math.abs(value) / step) * step;
    return rounded === 0 ? 0 : rounded;
}

/**
 * 今効いている刻みと「一時無効か」を組み合わせて、実際に丸めに使う刻みを返す（この組み合わせを行う唯一の箇所）。
 * `suppressed`は呼び出し側が読んだ`Ctrl`（`⌘`を含む）の有無。一時無効にする修飾キーは`Ctrl`だけで、`Ctrl`以外の修飾キーでの一時無効・キーの購読による即時の反映は持たない
 * （`Ctrl`を押した・離しただけでは反映せず、次のマウスの移動・wheelで切り替わる）。スナップのON/OFFを切り替える専用のキーは無い（切り替えは`UnitSnapGroup`のボタン）。
 * @param {number|null} activeStep 今効いている刻み（`null`＝スナップOFF）
 * @param {boolean} suppressed 一時無効か（真なら丸めない）
 * @returns {number|null} 一時無効なら`null`、そうでなければ`activeStep`をそのまま返す
 */
export function resolveUnitSnapStep(activeStep, suppressed) {
    return suppressed ? null : activeStep;
}

/**
 * (a) 点の座標を軸ごとに独立に刻みの倍数へ丸める。
 * 刻みが正の有限の数値でないとき（`null`等）は丸めず、入力と同じ値（`-0`もそのまま）を新しいオブジェクトで返す。
 * 丸めた結果に`-0`は含めない。引数を書き換えない。
 * 丸めた位置を示す表示や、定規の印を丸めた位置へ動かすことはしない（この関数は値を返すだけ）。
 * 使う側：点を打つ位置のほか、グラデーションのツールの引いている点・引き直しの線（`GradientToolRules`）、本体ドラッグの基準点（`roundMoveDeltaAtReferenceToUnit`経由）。
 * @param {{x: number, y: number}} point 点（ワールド座標）
 * @param {number|null} step 刻み
 * @returns {{x: number, y: number}} 丸めた点（新しいオブジェクト）
 */
export function roundPointToUnit(point, step) {
    if (!isRoundingStep(step)) {
        return { x: point.x, y: point.y };
    }
    return { x: roundScalarToUnit(point.x, step), y: roundScalarToUnit(point.y, step) };
}

/**
 * (b) 移動量を軸ごとに独立に刻みの倍数へ丸める。
 * 刻みが正の有限の数値でないときは丸めず、入力と同じ値を新しいオブジェクトで返す。
 * 丸めた結果に`-0`は含めない。引数を書き換えない。
 * 使う側：`roundMoveDeltaAtReferenceToUnit`（外枠が得られない退避）。
 * 既存の図形・読み込み・出力・貼り付けのずらし量は丸めない。ペンのヒゲの先は丸める（`BezierHandleRules`経由で`roundPointToUnit`などを呼ぶ）。曲線のツールの制御点は打った点から求め直す値なので丸めない。
 * @param {{dx: number, dy: number}} delta 移動量
 * @param {number|null} step 刻み
 * @returns {{dx: number, dy: number}} 丸めた移動量（新しいオブジェクト）
 */
export function roundDeltaToUnit(delta, step) {
    if (!isRoundingStep(step)) {
        return { dx: delta.dx, dy: delta.dy };
    }
    return { dx: roundScalarToUnit(delta.dx, step), dy: roundScalarToUnit(delta.dy, step) };
}

/**
 * (c) `MoveDirectionRules.constrainMoveDirection`の結果（横・縦・斜め45°に限定した移動量）を、限定した直線の上に保ったまま丸める。
 * `|dx| === |dy|`が厳密に成り立つ入力（`constrainMoveDirection`の結果）なら、(b)でも45°は崩れず、本関数と同じ結果になる。
 * (b)とは別の規則を持つ理由：`|dx|`と`|dy|`が厳密には等しくない斜めの入力でも、結果を必ず45°（`|dx| === |dy|`）にするため
 * （例：刻み1で`{ dx: 2.4, dy: 2.6 }` → (b)は`{ dx: 2, dy: 3 }`、本関数は`{ dx: 3, dy: 3 }`）。
 * - 刻みが正の有限の数値でないとき：丸めず入力と同じ値を返す。
 * - `dx`・`dy`とも0：`{ dx: 0, dy: 0 }`。
 * - `dy === 0`（横）：`dx`だけを丸め、`dy`は0。
 * - `dx === 0`（縦）：`dy`だけを丸め、`dx`は0。
 * - それ以外（斜め）：`s = round((|dx| + |dy|) / 2)`として`{ sign(dx) * s, sign(dy) * s }`（`|dx| === |dy|`が厳密に成り立つ）。
 * `MoveDirectionRules`をimportしない（入力の形だけを前提にする）。結果に`-0`は含めない。引数を書き換えない。
 * 使う側：`roundMoveDeltaAtReferenceToUnit`（`Shift`の斜めと外枠が得られない退避）。
 * @param {{dx: number, dy: number}} delta 方向を限定した移動量
 * @param {number|null} step 刻み
 * @returns {{dx: number, dy: number}} 丸めた移動量（新しいオブジェクト）
 */
export function roundConstrainedDeltaToUnit(delta, step) {
    if (!isRoundingStep(step)) {
        return { dx: delta.dx, dy: delta.dy };
    }
    const { dx, dy } = delta;
    if (dx === 0 && dy === 0) {
        return { dx: 0, dy: 0 };
    }
    if (dy === 0) {
        return { dx: roundScalarToUnit(dx, step), dy: 0 };
    }
    if (dx === 0) {
        return { dx: 0, dy: roundScalarToUnit(dy, step) };
    }
    const s = roundScalarToUnit((Math.abs(dx) + Math.abs(dy)) / 2, step);
    const rx = Math.sign(dx) * s;
    const ry = Math.sign(dy) * s;
    return { dx: rx === 0 ? 0 : rx, dy: ry === 0 ? 0 : ry };
}

/**
 * (d) 基準点`origin`からの移動量を丸めた位置を返す（頂点のハンドルのドラッグが使う）。
 * 基準点が小数の座標でも小数の部分が保たれる（`origin + 丸めた移動量`）。
 * 刻みが正の有限の数値でないときは`{ x: target.x, y: target.y }`をそのまま返し、`origin + (target − origin)`は計算しない
 * （浮動小数の誤差で今の値と変わってしまうため）。結果に`-0`は含めない。引数を書き換えない。
 * 小数の座標の基準点に丸めた移動量を足すため、`0.1`のような値は`1e-15`程度の誤差を含み得る。
 * @param {{x: number, y: number}} origin 基準点（ドラッグ開始時のハンドルの位置）
 * @param {{x: number, y: number}} target 目標の点（カーソル位置）
 * @param {number|null} step 刻み
 * @returns {{x: number, y: number}} 丸めた位置（新しいオブジェクト）
 */
export function roundPointFromOriginToUnit(origin, target, step) {
    if (!isRoundingStep(step)) {
        return { x: target.x, y: target.y };
    }
    const d = roundDeltaToUnit({ dx: target.x - origin.x, dy: target.y - origin.y }, step);
    const x = origin.x + d.dx;
    const y = origin.y + d.dy;
    return { x: x === 0 ? 0 : x, y: y === 0 ? 0 : y };
}

/**
 * (e) 基準点`origin`に、向きを限定した移動量`delta`を丸めた移動量を足した位置を返す（線を引く途中の`Shift`が使う）。
 * `delta`は`MoveDirectionRules.constrainMoveDirection`の結果を想定し、`roundConstrainedDeltaToUnit`で丸める（限定した向きが崩れない）。
 * 基準点が刻みの倍数なら結果も刻みの倍数になる。基準点が小数の座標でも小数の部分が保たれる。
 * 刻みが正の有限の数値でないとき（`null`＝スナップOFF・`Ctrl`の間を含む）は丸めず`origin + delta`を返す。
 * 使う側：線を引く途中の`Shift`のほか、グラデーションのツールの引いている点・引き直しの線（`GradientToolRules`）。
 * 結果に`-0`は含めない。引数を書き換えない。`MoveDirectionRules`をimportしない。
 * @param {{x: number, y: number}} origin 基準点（最後に打った点）
 * @param {{dx: number, dy: number}} delta 方向を限定した移動量
 * @param {number|null} step 刻み
 * @returns {{x: number, y: number}} 丸めた位置（新しいオブジェクト）
 */
export function roundConstrainedPointFromOriginToUnit(origin, delta, step) {
    const d = roundConstrainedDeltaToUnit(delta, step);
    const x = origin.x + d.dx;
    const y = origin.y + d.dy;
    return { x: x === 0 ? 0 : x, y: y === 0 ? 0 : y };
}

/**
 * (f) 本体ドラッグで、押した位置からの移動量を「外枠の基準点が刻みの倍数に乗る」移動量へ直す。
 * 基準点`reference`は押下時に控えた外枠の上の点（位置の欄の基準点）。`reference + delta`を丸めた点との差を移動量として返す。
 * 判定の順：
 * 1. 刻みが正の有限の数値でない（`null`＝スナップOFF・`Ctrl`の間を含む）：丸めず`{ dx: delta.dx, dy: delta.dy }`（入力のまま）。
 * 2. `reference`が`null`（外枠が得られない退避。通常は通らない）：`constrained`なら`roundConstrainedDeltaToUnit`、そうでなければ`roundDeltaToUnit`（移動量の丸め）。
 * 3. `constrained`が偽：`p = roundPointToUnit(reference + delta)`として`{ dx: p.x − reference.x, dy: p.y − reference.y }`（両軸とも基準点が刻みの目に乗る）。
 * 4. `constrained`が真：
 *    - `dx`・`dy`とも0：`{ dx: 0, dy: 0 }`。
 *    - 横（`dy === 0`）：3と同じ`p`を求め`{ dx: p.x − reference.x, dy: 0 }`（動かす軸だけ乗せ、もう一方は動かさない）。
 *    - 縦（`dx === 0`）：`{ dx: 0, dy: p.y − reference.y }`。
 *    - それ以外（斜め）：`roundConstrainedDeltaToUnit(delta, step)`（両軸を同じ量だけ動かし、その量は刻みの倍数。基準点が目の上になければずれたまま動く）。
 * 使う側：`InputTracker`の本体ドラッグ（`Alt`＋ドラッグの複製も同じ）。丸めの式は既存の関数を呼ぶだけで新しく書かない。
 * 結果に`-0`は含めない（1の丸めない場合は入力のまま）。引数を書き換えない。`MoveDirectionRules`・`ReferencePointRules`をimportしない（入力の形だけを前提にする）。
 * 浮動小数の注意：`reference + 結果`は`p`と厳密に一致しないことがある（`1e-15`程度。位置の欄の表示は小数第1位なので見た目には出ない）。
 * @param {{x: number, y: number}|null} reference 押下時に控えた外枠の基準点（ワールド座標。外枠が得られないとき`null`）
 * @param {{dx: number, dy: number}} delta 押した位置からの移動量（`constrained`が真なら`MoveDirectionRules.constrainMoveDirection`の結果）
 * @param {boolean} constrained `Shift`で向きを限定したか
 * @param {number|null} step 刻み（`resolveUnitSnapStep`の結果）
 * @returns {{dx: number, dy: number}} 目標の移動量（新しいオブジェクト）
 */
export function roundMoveDeltaAtReferenceToUnit(reference, delta, constrained, step) {
    if (!isRoundingStep(step)) {
        return { dx: delta.dx, dy: delta.dy };
    }
    if (reference === null) {
        return constrained ? roundConstrainedDeltaToUnit(delta, step) : roundDeltaToUnit(delta, step);
    }
    const p = roundPointToUnit({ x: reference.x + delta.dx, y: reference.y + delta.dy }, step);
    const dx = p.x - reference.x;
    const dy = p.y - reference.y;
    if (!constrained) {
        return { dx: dx === 0 ? 0 : dx, dy: dy === 0 ? 0 : dy };
    }
    if (delta.dx === 0 && delta.dy === 0) {
        return { dx: 0, dy: 0 };
    }
    if (delta.dy === 0) {
        return { dx: dx === 0 ? 0 : dx, dy: 0 };
    }
    if (delta.dx === 0) {
        return { dx: 0, dy: dy === 0 ? 0 : dy };
    }
    return roundConstrainedDeltaToUnit(delta, step);
}
