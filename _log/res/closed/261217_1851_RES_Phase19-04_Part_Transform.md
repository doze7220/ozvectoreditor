# RES: 作業計画・作業レポート (Phase 19-04) : パーツの変形と数値の欄
* 参照元REQ: `./_log/req/261217_1153_REQ_Phase19-04_Part_Transform.md`

## 1. 作業目的
キャラクターエディタのパーツに、角度・横と縦の倍率・横と縦の反転の値を足し、選択のツールの外枠のハンドル・角の外側・`Shift`＋`H`／`V`・メニュー・オプションバーの数値の欄で、向きと大きさを変えられるようにする。変形はパーツの値を覚えるだけで、元のキャンバスの絵（図形）は書き換えない。1枚のときは傾いた外枠で、元のキャンバスの原点を中心に、パーツの向きに沿って変える。複数のときは縦横の外枠で、比を保って全体をまとめて変える。描く・当たり・範囲の当たり・外枠・全体表示・ステータスバーの大きさは、変形した見た目どおりに働く。次の作業でこの値をそのまま書き出し、ゲームの側で `ctx` の `translate`・`rotate`・`scale` で同じ変換を掛けられる形にする。

## 2. アーキテクチャ設計

### 設計0：パーツの変形の計算（REQ 作業手順2の「最初に書くこと」）

#### (1) 値から変換を求める式と、掛ける順
*   値：位置 `p = (x, y)`（元のキャンバスの原点(0, 0)を置く座標）、角度 `θ`（度。画面で時計回りが正。y軸が下向きの画面座標なので、数学の回転行列のままで時計回りになる）、横・縦の倍率 `sx`・`sy`（比。`1` が100%。`0.01`〜`100`＝1〜10000%）、横・縦の反転 `fx`・`fy`（真偽）。既定は `θ = 0`・`sx = sy = 1`・`fx = fy = false`。
*   符号付きの倍率：`gx = sx·(fx ? −1 : 1)`、`gy = sy·(fy ? −1 : 1)`、`G = diag(gx, gy)`。
*   回転：`R(θ) = [[c, −s], [s, c]]`、`c = cos θ`・`s = sin θ`。`θ` が90°の倍数のときはちょうどの値（0・±1）を使う（`RotationRules.toRotationTransform` を原点(0, 0)・ラジアンで呼んで `a`・`b` を読む。式を写さない）。
*   変換：`M(q) = p + R(θ)·G·q`（`q` は元のキャンバスの座標）。Canvas の並びでは `a = c·gx`、`b = s·gx`、`c' = −s·gy`、`d = c·gy`、`e = x`、`f = y`。
*   掛ける順：絵の点へは「反転と拡大縮小（`G`）→ 回転（`R(θ)`）→ 位置（`+p`）」の順に掛かる。どれも元のキャンバスの原点(0, 0)が中心（`G·0 = 0`・`R·0 = 0`）。線の太さも `ctx.transform` の中で一緒に変わる。
*   ゲームの側の同じ変換：`ctx.translate(x, y)` → `ctx.rotate(θ·π/180)` → `ctx.scale(gx, gy)`（`ctx` の命令は後に書いたものが先に点へ掛かるので、この順で上の掛ける順になる）。これを `io/CharacterSerializer` の `CharacterPart` の JSDoc と `core/CharacterPartRules` の `computePartTransform` の JSDoc に書く。
*   そろえ方：角度 `normalizePartRotation(t) = t − 360·⌈(t − 180) / 360⌉`（-180より大きく180以下。`-0` は0）、倍率 `clampPartScale(v) = min(100, max(0.01, v))`。持ち主は新しい `core/CharacterPartValueRules`（設計1）。

#### (2) 操作ごとの、前の値から後の値を求める式
記号：`H = diag(−1, 1)`（横の反転）、`V = diag(1, −1)`（縦の反転）。使う恒等式：`H·R(θ) = R(−θ)·H`、`V·R(θ) = R(−θ)·V`（両辺とも `[[−c, s], [s, c]]`・`[[c, −s], [−s, −c]]`）、`R(Δ)·R(θ) = R(θ + Δ)`、対角の行列どうしは掛ける順を入れ替えてよい（`K·G = G·K`）。

*   **反転・1枚**（`Shift`＋`H`／`V`・ボタン・メニュー）：元のキャンバスの原点を通る、画面の縦（横）の線 `X = x`（`Y = y`）で鏡に写す。`W(w) = p + H·(w − p)`。`W∘M(q) = p + H·R(θ)·G·q = p + R(−θ)·(H·G)·q`。
    *   横：`θ' = norm(−θ)`、`fx' = !fx`、位置・倍率・`fy` は同じ。縦：`θ' = norm(−θ)`、`fy' = !fy`、ほかは同じ。
    *   2回で元へ戻る（`−(−θ) = θ`、反転の2回の切り替え）。位置は変わらない。傾いたパーツは角度の符号が変わる（画面で見たとおりに左右が入れ替わる）。`θ = 180` は `−180` を `norm` して `180`。
*   **反転・複数**：全体の外枠（設計4の `collectPartTransformFrame` の2枚以上のときの、各パーツの外枠の角（印は印の四角）の縦横の範囲の和）の中心 `C` を通る縦（横）の線で写す。各パーツの位置 `x' = 2·Cx − x`（縦は `y' = 2·Cy − y`）、線形の部分は1枚と同じ（`θ' = norm(−θ)`・反転の切り替え）。
*   **回転・1枚**：中心は元のキャンバスの原点の今の位置 `p`。回した量 `Δ`（度）は `RotationRules.computeRotationAngle({center: p, origin: 押した位置, pointer, previousRaw, snapToStep: Shift})` の `angle`（ラジアン）を度にしたもの（`Shift` のときは `15·round(angle / ROTATION_SNAP_STEP)` で、ちょうどの15°の倍数にする）。`θ' = norm(θ + Δ)`。位置・倍率・反転は同じ。
*   **回転・複数**：中心は押した時点の全体の外枠の中心 `C`。各パーツ `p' = C + R(Δ)·(p − C)`、`θ' = norm(θ + Δ)`。倍率・反転は同じ。
*   **拡大縮小・1枚**（設計0(4)の「向きの座標」で計算する）：
    *   向きの座標：`v = R(−θ)·w`（画面の原点(0, 0)のまわりに `−θ` 回すだけ。位置は引かない）。パーツの点は `v = R(−θ)·p + G·q` なので、外枠（線を含まない外枠 `geometryBounds`）は向きの座標で縦横の矩形 `B_v`（`x` は `R(−θ)·p` の `x` に `gx·minX`・`gx·maxX` を足した2つの小さい方〜大きい方、`y` も同じ）。
    *   `ScaleHandleRules.computeBoundsScale({handle, bounds: B_v, pointer: R(−θ)·カーソル, keepAspect: Shift, fromCenter: Alt, step, previous})` の `scaleX = kx`・`scaleY = ky`・`originX`・`originY = o` を使う（向きの座標の対角の拡大縮小 `K = diag(kx, ky)`、動かない点 `o`）。
    *   範囲に収める（設計0(5)）。
    *   後の値：`sx' = |kx|·sx`、`fx' = fx !== (kx < 0)`（`sy'`・`fy'` も同じ）、`θ' = θ`、向きの座標の位置 `p_v = R(−θ)·p` から `p_v' = o + K·(p_v − o)`、`p' = R(θ)·p_v'`。
    *   正しさ：画面での変換は `W = R(θ)∘(v ↦ o + K(v − o))∘R(−θ)`。`W∘M(q) = R(θ)·(o + K·(R(−θ)p + Gq − o)) = R(θ)·p_v' + R(θ)·(K·G)·q`。`K·G = diag(kx·gx, ky·gy)` は対角なので、`G' = K·G` として値の組で表せる。
    *   スナップの `step`：`θ` が 0・90・180・−90（誤差 `1e-9` 度以内）のときだけ `resolveUnitSnapStep(今の刻み, Ctrl)`、それ以外は `null`（丸めない）。90°の倍数では `R(−θ)` がちょうど（0・±1）で、刻みの目（原点からの刻みの倍数の格子）は原点のまわりの90°回転で自分に重なるので、向きの座標で引いている辺・角を目に乗せると、画面の座標でも目に乗る。
*   **拡大縮小・複数**：全体の外枠 `B`（画面の縦横）で、`computeBoundsScale({handle, bounds: B, pointer: カーソル, keepAspect: true, fromCenter: Alt, step, previous})`。
    *   比を保つ：大きさ `m` は引く軸の `|k|`（角は両方同じ `|k|`）、向き `σx = sign(kx)`・`σy = sign(ky)`（引かない軸は `+1`）、`K = diag(σx·m, σy·m)`。`computeBoundsScale` が辺で長さ0の軸を `1` にする場合も `m` にそろえる（どのハンドルでも縦横の比を保つため）。
    *   範囲に収める（設計0(5)）。
    *   各パーツ：`p' = o + K·(p − o)`、`s' = m·s`（両方の軸）。線形の部分 `K·R(θ)·G = m·Σ·R(θ)·G`（`Σ = diag(σx, σy)`）を次で値に戻す：`Σ = I` → `θ` も反転も同じ／`Σ = H` → `θ' = norm(−θ)`・`fx` を切り替え／`Σ = V` → `θ' = norm(−θ)`・`fy` を切り替え／`Σ = −I` → `θ` は同じ・`fx`・`fy` を両方切り替え（`−I·R·G = R·(−G)`）。
    *   スナップ：いつも `resolveUnitSnapStep(今の刻み, Ctrl)`（外枠が画面の縦横なのでそのまま目に乗る）。

#### (3) 後の値がいつも値の組で表せること（ゆがみが出ないこと）の確かめ
*   値の組で表せる変換は「`R(θ)·G`（回転×対角）の線形の部分＋位置」で、ゆがみ（シアー）が無い形だけ。どの操作の後も線形の部分がこの形になることを、上の式で確かめた：
    *   回転：`R(Δ)·R(θ)·G = R(θ + Δ)·G`。
    *   反転：`H·R(θ)·G = R(−θ)·(H·G)`、`V` も同じ。`H·G`・`V·G` は対角。
    *   1枚の拡大縮小：`R(θ)·K·R(−θ)` を掛けるので `R(θ)·(K·G)`。`K` はパーツ自身の向きの対角の行列なので、縦横の倍率が違っても、反対側を越えても（`k < 0`）対角のまま。
    *   複数の拡大縮小：`K = m·Σ` で、`Σ` は `I`・`H`・`V`・`−I` のどれか（反転の積）なので、上の反転と同じ形に戻る。複数で縦横の倍率が違うと、傾いたパーツでは `diag(kx, ky)·R(θ)` が `R(θ')·対角` で表せず（θ が90°の倍数でないとき）ゆがむ。複数のときに比を保つ（REQ 要件3の発注者の決定）のはこのため。
*   位置はどの操作でも `W(p)`（操作の変換で元のキャンバスの原点の位置を写した点）で、自由に表せる。
*   これらの式は `core/CharacterPartTransformRules` のテストで「操作の後の値から求めた点 ＝ 前の値から求めた点に操作の変換を当てた点」として確かめる（要件7）。

#### (4) 外枠のハンドルの使い回し方と理由（REQ 作業手順2の「次に書くこと」）
*   **調べたこと：カーソルを元のキャンバスの座標へ戻して今の規則に渡せるか** → 渡せない（使わない）。
    *   当たりの大きさが画面上のpxで決まっている（`hitTestScaleHandle` は縦横とも `SCALE_HANDLE_HIT_SCREEN_PX / viewScale` の正方形、`hitTestRotationZone` は角から `ROTATION_ZONE_SCREEN_PX / viewScale` の円）。元のキャンバスの座標は `G`（縦横で違う倍率・反転）を外した座標なので、そこで同じ大きさを当てると、画面では縦横に伸びた長方形・楕円になり、倍率が大きく違うと当たりがつぶれる・はみ出す。`collectScaleFrame` の辺のハンドルを出す下限（辺の長さ×表示倍率）も、元の座標の長さでは画面の長さにならない。
    *   スナップが画面の目に乗らない：元のキャンバスの座標で `roundPointToUnit` すると、`p` だけずれて `G` 倍した目に乗り、画面の整数px・グリッドに乗らない。
    *   反転したパーツは元の座標の `e` のハンドルが画面の左に出るので、ハンドル名とカーソルの向きの表（`resolveScaleHandleCursor`）が逆になる。
*   **使う形：回転だけを外した「向きの座標」** `v = R(−θ)·w`（画面の原点のまわりに回すだけ。位置・倍率・反転は外さない）。
    *   回転は長さ・角度を変えないので、画面上のpxの当たりの大きさ・辺のハンドルの下限・回転の範囲の円が、そのまま正しく働く。今の規則（`collectScaleFrame`・`hitTestScaleHandle`・`hitTestRotationZone`・`computeBoundsScale`）を書き写さず、引数の座標だけを向きの座標にして呼ぶ。
    *   倍率・反転は外枠 `B_v` に入っている（`G·geometryBounds` を小さい方〜大きい方に並べ直す）ので、`e` のハンドルはいつも向きの座標の右＝パーツの向きで右になる。
    *   スナップは、90°の倍数のときだけ向きの座標で丸めても画面の目に乗る（設計0(2)）。それ以外の角度では丸めない（REQ 要件4）。
    *   描くとき：向きの座標の外枠を `RotationRules.rotateScaleFrame(frame, toRotationTransform({x: 0, y: 0}, θのラジアン))` で画面へ写し（`corners` と `handles` の位置）、`CanvasManager.render` の `scaleFrame` に渡す（傾いた枠の線とハンドルの描き方はベクターエディタの回している間の外枠と同じ。ハンドルの四角は `CanvasManager` の決まりで傾けず、位置だけが傾いた枠に沿う）。
    *   カーソル：拡大縮小のハンドル名は向きの座標の名前なので、ハンドルの向き（`e` なら向きの座標の右）を `θ` 回した画面の向きに最も近い45°刻みの名前に直して場面へ入れる（カーソルの形の表・絵の向きの表はそのまま使う）。
        *   向きの求め方（ハンドル名と向きの8件の表を新しく書かない。`CursorSpriteRules` の非公開の `SCALE_HANDLE_DEGREES` と二重にしないため）：ハンドル名の文字から `dirX`（`'w'` を含めば −1、`'e'` なら 1、ほかは 0）・`dirY`（`'n'` なら −1、`'s'` なら 1、ほかは 0）を求める（`ScaleHandleRules.SCALE_HANDLE_NAMES` の JSDoc と `computeBoundsScale` の `dirX`・`dirY` と同じ読み方）。`(dirX, dirY)` を `rotatePointByDegrees` で `θ` 回し、`Math.atan2` の角を45°刻みに丸めた向きの `cos`・`sin` を `Math.round` して `(dx, dy)`（−1・0・1）にし、`Object.values(SCALE_HANDLE_NAMES)` の中から、同じ読み方で `(dx, dy)` になる名前を選ぶ。回転のカーソルは、場面の `angle` に `θ` のラジアンを足す（絵の向きは `resolveRotationCursorDegrees` が角の向き＋`angle` で求める）。
    *   複数のとき・印のパーツ（1枚）のとき・角度が0のときは、向きの座標が画面の座標と同じ（`θ = 0` として同じ関数を通す）。

#### (5) 倍率の範囲の端で止める
*   1枚・`Shift` でない：軸ごとに `|k|` を `[0.01 / s, 100 / s]` へ収める（符号は保つ）。
*   1枚・`Shift`：外枠の長さが0でない軸は `computeBoundsScale` が同じ `|k|` にしているので、それらの軸をまとめて、`|k|` を各軸の範囲の重なり（下限の大きい方〜上限の小さい方）へ収める（比を保ったまま止まる）。長さ0の軸は `k = 1` のまま。
*   複数：`m` を、全部のパーツの両方の軸の範囲の重なり `[max(0.01 / s_ia), min(100 / s_ia)]` へ収める（どれか1枚が端に着いたら全体が止まる）。値はどれも範囲の中にあるので重なりは `1` を含む。
*   収めた倍率を次の追従の `previous` にする（`computeBoundsScale` の「ちょうど0なら直前の倍率」に、収めた値が使われる）。

### 設計1：パーツの値の範囲とそろえ方（`js/core/CharacterPartValueRules.js` 新規）
*   責務：パーツの変形の値（角度・横と縦の倍率）の範囲とそろえ方を、状態を持たない関数と定数として提供する。import しない。
*   `PART_SCALE_RANGE = {min: 0.01, max: 100}`（比。`1` が100%）、`normalizePartRotation(degrees)`（設計0(1)の式。有限の数を受ける）、`clampPartScale(value)`（有限の数を受ける）。
*   置き場所の理由：読み取り（`io/CharacterSerializer`）・操作の計算（`core/CharacterPartTransformRules`）・欄（`core/CharacterPartFieldRules`）の3か所が同じ範囲を使う。`core/` は `io/` を import できないので、`io/` から import できる `core/` の import を持たないファイルに置く（`io/ -> core/` は表にある）。
*   キーと既定の値の持ち主は今のまま `io/CharacterSerializer`（`readPart`・`createPart`）。

### 設計2：パーツの値と読み取り（`js/io/CharacterSerializer.js` 更新）
*   `CharacterPart` に `rotation`（度。-180より大きく180以下。既定0）・`scaleX`・`scaleY`（比。0.01〜100。既定1）・`flipX`・`flipY`（真偽。既定 `false`）を足す。JSDoc に、設計0(1)の掛ける順・角度の向き（画面で時計回りが正）・ゲームの側の `translate`→`rotate`→`scale(gx, gy)` を書く。
*   `readPart`：`rotation` は有限の数なら `normalizePartRotation`、そうでなければ0。`scaleX`・`scaleY` は正の有限の数なら `clampPartScale`、そうでなければ1。`flipX`・`flipY` は真偽値ならそのまま、そうでなければ `false`。`createPart` は既定の値を足す。
*   版（`CHARACTER_FORMAT_VERSION`）は1のまま（足すキーは無い記録でも既定の値で読め、古い記録がそのまま開けるため。版の JSDoc の決まりのとおり）。
*   先頭の責務定義の「ほかのファイルを import しない」を「import は `core/CharacterPartValueRules` だけ」に直す。

### 設計3：変換と、変換を当てる計算（`js/core/CharacterPartRules.js` 更新）
*   `computePartTransform(part)`：設計0(1)の式（`RotationRules.toRotationTransform({x: 0, y: 0}, θ·π/180)` の `a`・`b` を cos・sin に使う）。読む項目は `x`・`y`・`rotation`・`scaleX`・`scaleY`・`flipX`・`flipY`（パーツは `readPart`・`createPart` を通るので必ず持つ。無いキーを既定で補うことはしない＝既定の値の持ち主を増やさない）。JSDoc の「今は位置の平行移動だけ…後で…」を今の形に直し、変換の種類を足すときはこの関数だけを変える、と書く。
*   新しい export：
    *   `rotatePointByDegrees(point, degrees)`：画面の原点(0, 0)のまわりに `degrees`（時計回りが正）回した点。`toRotationTransform` と内部の `applyPartTransform` を使う（90°の倍数でちょうど）。向きの座標（`R(−θ)`・`R(θ)`）と複数の回転（`C + R(Δ)(p − C)`）が使う。
    *   `computePartOrientedBounds(part, art)`：`ready` で `geometryBounds` があれば、向きの座標の外枠 `B_v`（設計0(2)の直接の式。角を写してから回し戻さない）。ほかは `null`。
    *   `computePartLinearScale(part)`：`√(scaleX·scaleY)`（変換の面積の比の平方根）。画面上で一定にしたい太さ・許容誤差を元のキャンバスの座標へ直す倍率。
*   `findPartAt`（内側の `isPartHitAt`）の許容誤差を `tolerancePx / (viewScale · computePartLinearScale(part))` にする（JSDoc の「後で…」を今の形に直す）。
*   `findPartsInRect`・`transformPartBounds`・`computePartsBounds`・`computePartFrameCorners`・`computePartMarkRect`・`toPartLocalPoint` は今のまま（どれも `computePartTransform` を通しているので、変形した見た目どおりになる）。印の四角は画面上一定の縦横の四角のまま（回らない・大きさが変わらない）。
*   ホバー（`core/CharacterPartOverlayRenderer.drawPartHover`）は `drawHover(ctx, viewScale · computePartLinearScale(part))` にする（JSDoc の「次の作業で…」を今の形に直す）。

### 設計4：変形の外枠・当たり・操作の計算（`js/core/CharacterPartTransformRules.js` 新規）
*   責務：選んでいるパーツの変形の外枠（1枚の傾いた枠・複数の縦横の枠）の組み立てと当たり・カーソルの向きの直し方と、外枠のハンドル・回転の範囲・反転の操作で前の値から後の値を求める計算を、状態を持たない関数として提供する。DOM・保存先・履歴を知らない。
*   import：`InputModes`（`OperationMode`）・`ScaleHandleRules`・`RotationRules`・`CursorSceneRules`（`CURSOR_SCENE`）・`CharacterPartRules`・`CharacterPartValueRules`・`CanvasArtRules`（`CANVAS_ART_STATUS`）。`shapes/` は import しない（表の `core/ -> shapes/` は `ShapeFactory`・`RotationRules` だけ。点を回すのは `CharacterPartRules.rotatePointByDegrees`）。
*   型：
    *   `PartTransformValues`：`{x, y, rotation, scaleX, scaleY, flipX, flipY}`（形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照せず、項目だけを書く）。
    *   `PartTransformChange`：`{id: string, values: PartTransformValues}`。操作の結果はこの並び（対象のパーツの並びの順）。
    *   `PartTransformFrame`：`{kind: 'single'|'multi', partIds: string[], frame: ScaleFrame（向きの座標）, rotation: number（度。向きの座標→画面の回転。複数・印は0）, pivot: {x, y}（1枚＝元のキャンバスの原点の位置、複数＝外枠の中心）}`。
*   `PART_FLIP_AXIS = {HORIZONTAL: 'horizontal', VERTICAL: 'vertical'}`（パーツの反転の軸の値の唯一の定義。`palette/` の部品は同じ文字列を非公開の定数で持つ二重定義）。
*   `collectPartTransformFrame({mode, parts, resolveArt, viewScale})`：`parts` は選んでいるパーツ（並びの順）。表示しているものだけを対象にする（隠したパーツは画面での変形の対象にならない）。`mode` が選択（`OperationMode.SELECT`）でない・対象が0枚なら `null`。
    *   1枚・`ready`：`computePartOrientedBounds` を `collectScaleFrame(mode, B_v, viewScale)` に通した枠（`null` なら `null`）、`rotation = θ`、`pivot = (x, y)`。
    *   1枚・`empty`・`missing`：`computePartMarkRect` の四角を外枠にし、ハンドルは空（拡大縮小できない。回転の範囲は角の外側で働く）、`rotation = 0`、`pivot = (x, y)`。
    *   1枚・`loading`（外枠が出せない）：`null`。
    *   2枚以上：各パーツの `computePartFrameCorners` の4つの角（印は印の四角）の縦横の範囲の和を `collectScaleFrame` に通した枠、`rotation = 0`、`pivot` は外枠の中心（`computeFrameCenter`）。和が無ければ `null`。`partIds` は表示している対象の全部（`loading` も含む＝一緒に動く）。
*   `hitTestPartTransformFrame(frame, point, viewScale)`：`point` を向きの座標（`rotatePointByDegrees(point, −rotation)`）にし、`hitTestScaleHandle` → `hitTestRotationZone` の順に当てて `{handle, corner}`（当たらなければどちらも `null`。`frame` が `null` なら両方 `null`）。
*   `resolvePartTransformFrameView(frame, rotationView)`：描く外枠を返す（`{scaleFrame, pivot}`。`frame` が `null` なら `null`）。`rotationView`（複数を回している間の `{frame, center, angle}`）があれば `RotationRules.resolveDisplayedScaleFrame` で押した時点の外枠を回した形、なければ `rotation` が0なら `frame.frame` のまま、0でなければ `rotateScaleFrame(frame.frame, toRotationTransform({x: 0, y: 0}, rotationのラジアン))`。`pivot` は1枚のときだけ（複数・回している間は `null`）。
*   `orientPartCursorScene(scene, rotation)`：`rotation` が0なら `scene` のまま。拡大縮小の場面（`CURSOR_SCENE.SELECT_SCALE`）は `handle` を画面の向きの名前に直し（設計0(4)の「向きの求め方」。ハンドル名の n・e・s・w の文字から求め、8件の表を書かない）、回転の場面（`SELECT_ROTATE`・`SELECT_ROTATING`）は `angle` に `rotation` のラジアンを足した新しい場面を返す。
*   `resolvePartScaleDrag({frame, parts, handle, pointer, keepAspect, fromCenter, step, previous})` → `{changes, applied}`：`parts` は押した時点の対象の値（`frame.partIds` のパーツ）。1枚・複数は `frame.kind` で分け（設計0(2)）、`keepAspect` は複数なら常に真、`step` は複数なら渡された値・1枚なら90°の倍数のときだけ渡された値（それ以外は `null`）。範囲の端（設計0(5)）。`applied` は次の追従の `previous`（`{scaleX, scaleY}`。収めた後の `K` の対角）。
*   `resolvePartRotationDrag({frame, parts, origin, pointer, previousRaw, snapToStep})` → `{changes, raw, angle}`：中心は `frame.pivot`（1枚＝原点、複数＝押した時点の外枠の中心）。`computeRotationAngle` を呼び、設計0(2)の式で後の値を求める。`raw` は次の追従の `previousRaw`、`angle`（ラジアン）はカーソルの場面・回している間の外枠の控えに使う。
*   `resolvePartFlip({parts, resolveArt, viewScale, axis})` → `changes|null`：`parts` は選んでいるパーツ。表示しているものだけを対象にする。0枚・未知の軸は `null`。1枚は外枠を使わず原点を軸に、2枚以上は `collectPartTransformFrame` と同じ和の外枠の中心を軸にする（外枠が求まらなければ `null`）。ツール（`mode`）は見ない（キーとメニューはツールによらず働く。外枠の和は内部の関数を `collectPartTransformFrame` と共有し、書き写さない）。
*   角度の「90°の倍数」の判定・値の読み出し・外枠の和は、このファイルの内部の関数にまとめ、操作ごとに書かない。

### 設計5：押したときの判定の順（`js/core/CharacterPartSelectRules.js` 更新）
*   `resolvePartPressAction(hit, isSelected, additive, frameHit = null)`：`frameHit`（`hitTestPartTransformFrame` の結果）の `handle` があれば `{type: 'scaleSelection', handle}`、なければ `corner` があれば `{type: 'rotateSelection', corner}`（パーツの本体・空いている所より優先。結果の形は `PressActionRules.resolvePressAction` と同じで、`CursorSceneRules` へそのまま渡せる）。それ以外は今のまま（選んでいないパーツを `Shift` なしで押すと選んで引ける、は変えない）。JSDoc の「外枠のハンドル・回転の範囲は扱わない（無い）」を今の形に直す。

### 設計6：値を当てる規則と、変形の手順（`js/edit/CharacterPartEditRules.js`・`js/edit/CharacterPartEditor.js` 更新）
*   `CharacterPartEditRules.applyPartTransformValues(parts, changes)`：`changes` の `id` のパーツへ7つの値を当てた並び（ほかの要素は同じ参照）。どのパーツも値が変わらないときは `null`。知らない `id` は無視。`edit/` は `core/` の型を import しないので、`changes` の形は項目だけを書く。
*   `CharacterPartEditor`（`core/` を import しない今のまま。計算済みの `changes` を受けて当てるだけ）：
    *   変形しているかの照会の公開メソッド（`isTransforming` など）は足さない（ソースに呼ぶ所が無く、テストのためだけの口になるため。テストは `getParts`・`canPlace`・`undo` の振る舞いで確かめる）。
    *   変形の手順（ドラッグ）：`beginPartTransform(ids)`（受け付けるとき `beginEdit` して引き始めの並びを控える。対象が今の並びに無い・受け付けない・動かしている／変形している途中は `false`）→ `previewPartTransform(changes)`（引き始めの並びに当てた並びを控えに持って通知。中身は書かない）→ `endPartTransform()`（離したとき。控えの並びを中身へ書いて1件として記録。変わらなければ記録しない）／`cancelPartTransform()`（`Esc`・フォーカスが外れた・ツールの切り替え。中身を書かず `commitEdit`（前後が同じなので記録されない）して通知＝引き始めに戻る）。
    *   変形している間は、動かしている間と同じく `getParts()` が控えの並びを返し、`canPlace()` が `null`、`undo`・`redo` は何もしない。開いているキャラクターが替わったら控えを捨てる。
    *   1回で当てる変更（欄・反転）：`applyTransformValues(changes)`（`#commitParts` と `applyPartTransformValues` で1件。変わらなければ `false`）。
    *   `describeEditState()` に `canFlip`（受け付けるときに、選んでいて表示しているパーツがある＝`listMovablePartIds` が1つ以上）を足す。
    *   クラスの JSDoc の「履歴」「パーツの値」に変形の手順を足す。

### 設計7：キャンバスの入力（`js/core/CharacterInputTracker.js` 更新）
*   押したとき：画面の移動でない左の押下で、先に `collectPartTransformFrame`（選んでいるパーツ・今のツール・表示倍率）と `hitTestPartTransformFrame` を求める。`handle` か `corner` に当たったら、ダブルクリックの記録を捨て、`resolvePartPressAction(hit, …, frameHit)` の結果（`scaleSelection`・`rotateSelection`）で変形のドラッグを始める。当たらなければ今の流れ（当たり → ダブルクリック → 押下の表）。
*   変形のドラッグ（`#dragKind` に `'scale'`・`'rotate'` を足す）：押した時点の `PartTransformFrame`・対象の値の写し・ハンドル名／角・押した位置・`previous = {scaleX: 1, scaleY: 1}`・`previousRaw = 0`・`angle = 0` を控え、`DragTracker` を閾値 `PART_DRAG_THRESHOLD`・クリック抑止 `'whenMoved'` で始める（ベクターエディタの拡大縮小・回転と同じ）。
    *   閾値を超えたとき：ホバーを消し、注入の `beginPartTransform(partIds)`（偽なら以後の追従で何もしない）。
    *   追従：拡大縮小は `resolvePartScaleDrag`（`Shift`・`Alt`・`Ctrl` は追従のたびのイベントで読む。`step = resolveUnitSnapStep(getUnitSnapStep(), readCtrlModifier(event))`）、回転は `resolvePartRotationDrag`（`Shift`）。結果の `changes` を注入の `previewPartTransform` へ渡し、`previous`・`previousRaw`・`angle` を控え直す（回転の控えは `previewPartTransform` を呼ぶ前に直す。描き直しで回している間の外枠を読むため）。ドラッグ中のホイールのズームの後は、今の動かすドラッグと同じく求め直す。
    *   離したとき：注入の `endPartTransform`（1件）。中断（`blur`・`setMode`・`Esc`）：注入の `cancelPartTransform`（引き始めに戻し、記録しない。ベクターエディタの拡大縮小・回転の中断と同じ）。
*   公開の口：
    *   `isCancelableDrag()`：変形のドラッグ中か（閾値以前を含む）。`Esc` で中断できるドラッグの照会（`main.js` の `characterShortcutActions.isCancelableDrag` へ足す）。
    *   `cancelTransformDrag()`：変形のドラッグ中なら `DragTracker.cancel({suppressClick: true})` で中断して `true`、それ以外は `false`（`characterShortcutActions.cancel` の先頭へ足す）。
    *   `getRotationDragView()`：複数を回している間（閾値を超えた後）だけ `{frame: 押した時点の ScaleFrame, center, angle}`、ほかは `null`（描く側が `resolvePartTransformFrameView` へ渡す）。
    *   `flipSelection(axis)`：`resolvePartFlip`（選んでいるパーツ・絵の控え・表示倍率）の結果を注入の `applyPartTransformValues` へ渡し、当てたら `true`。ドラッグ中は何もせず `false`（キーはドラッグ中に呼ばれないが、ボタンから呼ばれたときのため）。
*   カーソル：`#resolveCursorState` に `SCALING_SELECTION`・`ROTATING_SELECTION` を足し、`drag` に引いているハンドル名・押した角・`angle` を入れる。待機中の「押したら起きること」に、カーソル位置の外枠の `rotation` を控える。`resolveCursorScene` の結果を `orientPartCursorScene(scene, rotation)` に通してから形・絵の値を求める（ドラッグ中は押した時点の `frame.rotation`）。
*   注入を足す：`beginPartTransform`・`previewPartTransform`・`endPartTransform`・`cancelPartTransform`・`applyPartTransformValues`（実体は `CharacterPartEditor` の同じ名前・`applyTransformValues`）。
*   先頭の責務定義と、クラス・`setMode`・`#handleMouseDown`・`#handlePartPress` の JSDoc の「変形は持たない」を今の形に直す。`setMode` の中断の扱いに「変形しているなら引き始めに戻す」を足す。

### 設計8：外枠と中心の印を描く（`js/wiring/CharacterViewWiring.js`・`js/core/CharacterPartOverlayRenderer.js` 更新）
*   `CharacterViewWiring.#renderCanvas`：`collectPartTransformFrame({mode: inputTracker.getMode(), parts: 選んでいるパーツ, resolveArt, viewScale})` と `inputTracker.getRotationDragView()` を `resolvePartTransformFrameView` に通し、`scaleFrame` を `canvasManager.render` の `scaleFrame` に渡す（外枠とハンドルは `CanvasManager` が描く。描き方を写さない）。`pivot` があれば `drawContent` の最後に `drawPartTransformPivot` で描く。
*   ツールの切り替え（`inputTracker.onModeChange`）でも描き直す（キャンバス移動のツールでは外枠を出さない）。
*   `CharacterPartOverlayRenderer.drawPartTransformPivot(ctx, pivot, options)`：回転・反転の中心（元のキャンバスの原点の位置）に、画面上一定の大きさの十字と小さな丸を、選択の枠の色（`colors.selectionFrame`）で描く（新しい色は足さない）。

### 設計9：反転のキーとメニュー（`js/core/KeyboardShortcuts.js`・`js/core/CharacterMenuItemRules.js`・`js/main.js` 更新）
*   `SHORTCUT_BINDINGS` の `flipHorizontal`・`flipVertical`（`Shift`＋`H`・`Shift`＋`V`）に `modes: BOTH_MODES` を足し、`ShortcutActions` の2つの JSDoc にキャラクターエディタの動き（選んでいて表示しているパーツ。1枚は原点、複数は全体の外枠の中心。反転した場合のみ true）を足す。
*   `CHARACTER_MENU_DEFINITIONS` の編集のメニューに、選択の反転の後に区切りと `flipHorizontal`・`flipVertical`（ベクターエディタの項目を `pickMenu` で取り出す）を足す。`resolveCharacterMenuItemStates` は `canTransform: facts.parts?.canFlip === true` を渡す（`facts.parts` の typedef に `canFlip`）。
*   `main.js` の `characterShortcutActions` に `flipHorizontal: () => characterInputTracker.flipSelection(PART_FLIP_AXIS.HORIZONTAL)`・`flipVertical`（同じ形）を足す（同じタスクで足さないと `KeyboardShortcuts` の生成が注入の抜けで例外になる）。

### 設計10：数値の欄の規則（`js/core/CharacterPartFieldRules.js` 新規）
*   責務：キャラクターエディタのオプションバーのパーツの欄（位置・角度・倍率・比率の鍵・反転）を出すか・出す内容（今の値・混在）・入力からパーツの値の変更を求める規則を、状態を持たない関数として提供する。import は `InputModes`・`CharacterPartValueRules` だけ。
*   置き場所を `core/` にする理由：`edit/ -> core/` の import は表の「出元だけ」の列挙に無いファイルではできず、資料（表）は最後のタスクでしか直せないため、各タスクの終わりで検査が通るように、`core/` の規則（`core/ -> core/` は表で許される）に置く。値の範囲（`CharacterPartValueRules`）も `core/` にある。
*   `PART_FIELD = {X: 'x', Y: 'y', ROTATION: 'rotation', SCALE_X: 'scaleX', SCALE_Y: 'scaleY'}`（欄の名前の唯一の定義。`palette/` の部品は同じ文字列の二重定義）。
*   `isPartFieldGroupVisible(mode)`：選択のツール（`OperationMode.SELECT`）のときだけ真（キャラクターエディタのオプションバーのまとまりの出す・隠すの唯一の判定）。
*   `formatPartFieldNumber(value)`：小数第2位まで（末尾の0なし。`-0` は `0`）の文字列（`UnderlayRules.buildUnderlayFieldView` の倍率と同じ形。値そのものは丸めない）。
*   `buildPartFieldView(parts, aspectLocked)`：`parts` は選んでいるパーツ（隠したものも含む）。0枚は全部空・押せない。各欄は全部のパーツで値が同じならその値（倍率は `×100` の%）、違えば `{text: '', mixed: true}`（部品が `placeholder` に「混在」を出す）。比率の鍵は `aspectLocked` を出す。反転のボタンは押せるかだけ（`disabled`）。
    *   反転のボタンの `disabled`：`parts` に表示している（`visible` が真の）パーツが1枚も無いとき（0枚・隠したパーツだけのとき）は真（押せない）。キー・メニュー（`resolvePartFlip`・`canFlip` は表示しているものだけを対象にする）と同じ動きにするため。欄と比率の鍵は隠したパーツも対象のまま（要件5）。
*   `resolvePartFieldInput({field, text, parts, aspectLocked})` → `PartTransformChange[]|null`：文字列が空・有限の数でない・知らない欄は `null`（部品が元の表示に書き戻す）。各パーツについて、X・Y はその値、角度は `normalizePartRotation(値)`、倍率は `clampPartScale(値 / 100)`。比率の鍵が掛かっているときは、変えた軸の倍率の割合（後÷前）をもう片方へ掛けて `clampPartScale` する（パーツごと）。どのパーツも変わらないときは `null`。`changes` の形は `CharacterPartTransformRules` の `PartTransformChange`（型参照は `core/ -> core/` なので使ってよい）。

### 設計11：欄のUI部品と鍵の設定と配線（`js/palette/CharacterPartTransformGroup.js`・`js/core/CharacterPartFieldSettings.js`・`js/wiring/CharacterPartFieldWiring.js` 新規・`index.html`・`js/main.js` 更新）
*   `index.html`：`#character-option-row` に `<div id="character-part-transform-group" class="toolbar-group">`（X・Y・角度（°）・横の倍率（%）・比率の鍵・縦の倍率（%）・横の反転・縦の反転）を足す。欄は `<input type="number" step="any">`、値の初期値・`hidden` は書かない。鍵は `aria-pressed="false" disabled`、反転は `disabled`。絵は `data-sprite-icon-from`（`option-size-lock`・`option-flip-horizontal`・`option-flip-vertical`）で同じ絵を指す。`title` に意味（X・Y＝元のキャンバスの原点を置く座標、角度＝時計回りが正・0で元の向き、倍率＝1〜10000%・100で元の大きさ、反転＝`Shift`＋`H`／`V`）を書く。`#character-option-row` の直前の HTML のコメント「今は空。後の作業で…」を、キャラクターエディタのオプションバーのまとまりを足す手順（`index.html` にまとまり、`palette/` にUI部品、`wiring/` に配線、出す・隠すの判定は `CharacterPartFieldRules.isPartFieldGroupVisible` の形の規則、`main.js` に生成）に直す。
*   `asset/sprite/ICONS.md`：`data-sprite-icon-from` で同じ絵を使うキャラクターエディタのボタンの一覧の行に、3つのボタンを足す（新しいファイルは要らない）。
*   `CharacterPartTransformGroup`（`palette/`。import しない）：`render(view)`・`setVisible(visible)`。欄の `change` で `onFieldChange(欄の名前, 文字列)`（戻り値が `false` なら最後の表示へ書き戻す）、`blur` で書き戻す、鍵の `click` で `onAspectLockToggle()`、反転のボタンの `click` で `onFlip(軸)`。混在は `placeholder` に「混在」・値は空。フォーカスがある欄は `render` で書き換えない。ベクターエディタの `OptionBarSizeGroup`・`OptionBarTransformGroup` と同じ決まり（手本。そのファイルは変えない）。
*   `CharacterPartFieldSettings`（`core/`。新規 `js/core/CharacterPartFieldSettings.js`。import しない）：キャラクターエディタのパーツの欄の設定（比率の鍵）の保持・切り替え・変更通知だけを担う。`isAspectLocked()`・`toggleAspectLock()`・`onChange(listener)`。初めは掛かっている。保存・履歴・取り消しに入れず、アプリ全体で1つ（`main.js` だけが生成する）。
    *   `core/` に置く理由：層の地図で「状態を持つ設定と表示専用の状態のクラス」は `core/` の役目で、ベクターエディタの比率の鍵も `core/TransformInputSettings` にある（`wiring/` は配線だけで状態を持たせない）。
    *   `TransformInputSettings` を使い回さない理由：あちらはベクターエディタの基準点と鍵（初めは外れている）で、ベクターエディタを変えない（REQ）。パーツの鍵は初めは掛かっていて意味も別（要件5）。
*   `CharacterPartFieldWiring`（`wiring/`）：部品を生成し、`partEditor`（`getParts`・`onChange`・`applyTransformValues`）・`selection`（`isSelected`・`onChange`）・入力の `getMode`・`onModeChange`・`flipSelection`・`fieldSettings`（`CharacterPartFieldSettings` の `isAspectLocked`・`toggleAspectLock`・`onChange`）を注入で受ける。状態は持たない。同期は `buildPartFieldView(pickSelectedParts(...), fieldSettings.isAspectLocked())` と `isPartFieldGroupVisible(getMode())` を部品へ当てるだけ（`fieldSettings.onChange` でも同期する）。鍵の `click` は `fieldSettings.toggleAspectLock()`。欄の確定は `resolvePartFieldInput` → `partEditor.applyTransformValues`。反転のボタンは `flipSelection(軸)`（キーと同じ経路）。
*   `main.js`：`CharacterPartFieldSettings`・`CharacterPartFieldWiring` の import と生成（`characterInputTracker`・`characterPartEditor`・`characterPartSelection` の後）。

### 要件ごとの対応
*   要件1：設計0(1)・設計1・設計2・設計3。
*   要件2・3：設計0(2)〜(5)・設計4〜8。
*   要件4：スナップ（設計0(2)・(5)）、範囲（設計0(5)）、`Esc`・フォーカス（設計7）、1回のドラッグが1件（設計6）、印のパーツ（設計4）、隠したパーツ（設計4・設計10）、カーソル（設計0(4)・設計7）、押したときの順（設計5・設計7）。
*   要件5：設計9〜11。
*   要件6：設計3（当たりの許容誤差・ホバーの太さ・全体表示とステータスバーは `computePartsBounds` のまま）。不透明度・切り抜き・グラデーション・線の位置は `CharacterPartRenderer` が `ctx.transform` の中で `drawUnit` を呼ぶ今の形で、`drawWithOpacity` は回転・縦横の倍率が違う変換もそのまま扱う（`OpacityLayerRenderer` の JSDoc の手順4）ので、描く側は変えない（目視で確かめる）。
*   要件7：各タスクのテスト（設計12）。

### 設計12：自動テスト
*   `test/core/CharacterPartValueRules.test.js`（新規）：角度のそろえ方（180・−180・190・540・−0）、倍率の端。
*   `test/io/CharacterSerializer.parts.test.js`（更新）：前に保存したキャラクター（キーの無いパーツ）が既定の値で開く、範囲の外・型の違う値の読み方、`createPart` の既定の値。
*   `test/core/CharacterPartRules.test.js`（更新）：変換の掛ける順（反転・拡大縮小 → 回転 → 位置）と反転、`rotatePointByDegrees`（90°でちょうど）、`computePartOrientedBounds`、左右対称の翼（同じキャンバスを2回置き、片方を `flipX`。点が原点の縦線で対称）。`.hit`・`.rect` のテスト（更新）：変形したパーツの点の当たり・範囲選択の当たり・外枠（`computePartFrameCorners`・`computePartsBounds`）、大きく拡大・縮小したパーツの当たりの幅が画面上で変わらない。
*   `test/core/CharacterPartOverlayRenderer.test.js`（更新）：ホバーの `drawHover` へ渡す倍率、中心の印。
*   `test/core/CharacterPartTransformRules.test.js`・`.drag.test.js`（新規）：外枠（1枚の傾いた枠・印・複数・隠したパーツ・ツール）と当たり、表示の外枠、カーソルの向き。1枚の拡大縮小（傾いたとき・裏返るとき・`Shift`・`Alt`・端の値・スナップが90°の倍数だけ）、1枚の回転（中心が原点・`Shift` の15°）、反転（傾いたパーツを2回反転すると元に戻る・位置が変わらない）、複数の拡大縮小・回転・反転（操作の後の値から求めた点が、前の値から求めた点に全体の変換を当てた点と一致する・比を保つ・どれか1枚が端で全体が止まる）。
*   `test/core/CharacterPartSelectRules.test.js`（更新）：外枠のハンドル → 回転の範囲 → 本体 → 空いている所の順。
*   `test/edit/CharacterPartEditRules.test.js`・`test/edit/CharacterPartEditor.transform.test.js`（更新・新規）：値の当て方、変形の手順（引く間は書かない・1件・中断で記録しない・変形中の undo/redo と他の変更）、`applyTransformValues`、`describeEditState().canFlip`。
*   `test/core/KeyboardShortcuts*.test.js`・`test/core/MenuItemRules.test.js`・`test/core/CharacterMenuItemRules.test.js`（更新）：キャラクターエディタの `Shift`＋`H`・`Shift`＋`V` とメニューの反転の項目。
*   `test/core/CursorShapeRules.test.js`（更新）：回転の場面（待機中）の `angle` の扱い。
*   `test/core/CharacterPartFieldRules.test.js`（新規）：欄の表示・混在・受け付け・比率の鍵・角度のそろえ方・倍率の端・出すか・反転のボタンの `disabled`（隠したパーツだけのとき押せない）。
*   `test/core/CharacterPartFieldSettings.test.js`（新規）：鍵の初めの値（掛かっている）・切り替え・変更の通知（`TransformInputSettings.test.js` と同じ形）。
*   入力（`CharacterInputTracker`）・配線（`wiring/`）の操作と見た目は、開発資料の「テストを置かないもの」のとおり発注者のテストプレイで確かめる。
*   UI部品（`palette/CharacterPartTransformGroup`）は、前例（ベクターエディタの欄の部品 `palette/OptionBar*Group` にテストが無い）に合わせてテストを置かない。部品は受けた表示を要素へ当てて入力を渡すだけで、表示の内容・受け付けの判定・計算は `CharacterPartFieldRules` のテストで確かめる。見た目と操作は発注者のテストプレイで確かめる。

### main.js に足す行と理由（大きいファイルに積み増さないため、生成・注入・つなぎだけ）
*   `CharacterInputTracker` の注入に `beginPartTransform`・`previewPartTransform`・`endPartTransform`・`cancelPartTransform`・`applyPartTransformValues` の5行（変形のドラッグと反転の当て方は `CharacterPartEditor` だけが中身を書くため）。
*   `characterShortcutActions`：`isCancelableDrag` に `characterInputTracker.isCancelableDrag()`、`cancel` の先頭に `characterInputTracker.cancelTransformDrag() ||`（`Esc` で変形のドラッグを引き始めに戻すため）、`flipHorizontal`・`flipVertical` の2行（キー・メニューの実体）、その前のコメントの直し。
*   `PART_FLIP_AXIS` の import（反転の軸の値を書き写さないため）、`CharacterPartFieldSettings`・`CharacterPartFieldWiring` の import と生成（数行。比率の鍵の設定はアプリ全体で1つを `main.js` だけが生成し、配線へ注入する。オプションバーの欄の配線）。
*   `js/core/InputTracker.js`・`js/edit/CanvasLibrary.js`・`js/palette/CanvasPalette.js` には何も足さない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（値の範囲・変換・変形の規則・欄の規則・押下の規則・入力・レンダラー・キーとメニューの表・カーソルの形の表）、`./js/edit/`（値を当てる規則・変形の手順）、`./js/io/`（パーツの値の形と読み取り）、`./js/palette/`（欄のUI部品）、`./js/wiring/`（描画の配線・欄の配線）、`./index.html`、`./asset/sprite/ICONS.md`、`./js/main.js`、`./test/`。
*   **新しい論理クラス・規則**: `CharacterPartValueRules`（値の範囲とそろえ方）、`CharacterPartTransformRules`（変形の外枠・当たり・操作の計算）、`CharacterPartFieldRules`（欄の規則）、`CharacterPartFieldSettings`（欄の比率の鍵の設定）、`CharacterPartTransformGroup`（欄のUI部品）、`CharacterPartFieldWiring`（欄の配線）。
*   **変える論理クラス**: `CharacterSerializer`・`CharacterPartRules`・`CharacterPartOverlayRenderer`・`CharacterPartSelectRules`・`CharacterPartEditRules`・`CharacterPartEditor`・`CharacterInputTracker`・`CharacterViewWiring`・`KeyboardShortcuts`・`CharacterMenuItemRules`・`CursorShapeRules`（回転の場面の `angle` を読む1行）・`CursorSceneRules`（`CursorScene` の `angle` の JSDoc のみ）。

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：`core/`＝横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品／`edit/`＝手順。DOM・操作モードを知らず、状態を持つ依存は注入で受ける。`core/` から import するのは表の「出元だけ」のファイルだけ（`CharacterPartEditor`・`CharacterPartEditRules` は無い）／`io/`＝形式・保存先（`io/ -> io/ core/`）／`palette/`＝自己完結するUI部品（何も import しない。型参照もしない）／`wiring/`＝DOMの取得・購読・同期の配線。判定・計算は規則へ渡すだけ（`wiring/ -> core/ edit/ palette/`）／`shapes/`＝図形と幾何（`core/ -> shapes/` は `ShapeFactory`・`RotationRules`（`applyAffineTransformToPoint` のみ）だけ）。
*   **import の向き**：表（`import-rules`）は変えない。どのタスクの終わりでも `node tools/check-rules.js` が通るよう、新しい import は表で許される向き（`core/` の規則→規則、状態を持つクラス・レンダラー→規則、`io/ -> core/`、`wiring/ -> core/ palette/`、`main.js -> wiring/ core/`）だけにする。表で照らせない向き：規則どうしは使われる側が使う側を import しない一方向（`CharacterPartValueRules` は何も import しない、`CharacterPartRules` → `RotationRules`（`CharacterPartValueRules` は使わないので import しない）、`CharacterPartTransformRules`・`CharacterPartFieldRules` → それらと既存の規則。逆は無い）。
*   **責務の持ち主（2章）から**：キャラクターの中身の形式・パーツの値の形と既定の値（`createPart`）→ `CharacterSerializer` だけ／パーツの値からパーツの変換を求める式と、その変換を点・外枠へ当てる計算 → `CharacterPartRules.computePartTransform` と同じファイルの内部の関数だけ（描く・当たり・範囲の当たり・外枠・選択の枠・印の位置はその結果を使う）／パーツの選択 → `CharacterPartSelection` だけ（履歴の `selectedIds` へ写す・戻すのは `CharacterPartEditor` の `capture`・`restore` だけ）／パーツを引いている間の並び → `CharacterPartEditor` の動かす手順だけ（変形の手順の控えも同じクラスに置く）／キャンバスの絵の控え → `CanvasArtCache` だけ／履歴の積み方 → `HistoryManager` の `beginEdit`・`commitEdit` だけ／オプションバーのまとまりの出す・隠す → `OptionBarGroupRules` の `resolveOptionBarGroupVisibility` だけ（ベクターエディタのまとまり。読むだけで変えない。キャラクターエディタのまとまりの判定は `CharacterPartFieldRules` に置き、資料の行を直す）／再描画・UI同期のきっかけ（キャラクターの側）→ `CharacterViewWiring` だけ（表示を同期する配線は担当の購読を持つ＝`CharacterPartFieldWiring` は欄の表示の購読を持つ）／画面の配色 → `index.html` の配色の定義だけ（色は足さない）／ボタンとアイコンのスプライトJSのファイル名の対応 → `index.html` の `data-sprite-icon` だけ（同じ絵は `data-sprite-icon-from`。`ICONS.md` はその写し）／キャンバスの上のカーソルの場面の判定 → `CursorSceneRules.resolveCursorScene` だけ／場面から形への表 → `CursorShapeRules.resolveSceneCursor` だけ（ハンドルの向きの矢印は `ScaleHandleRules`、回転の絵は `RotationRules`）／場面からカーソルの絵 → `CursorSpriteRules` だけ（回転の絵の向きは `RotationRules`）／キャンバス要素の大きさを使う計算 → `CharacterViewWiring` の `resetView`・`zoomStep`・`fitView` だけ。
*   **複数のファイルに書き足す手順（3章）から**：パーツの値のキーの追加 → `CharacterSerializer` の `CHARACTER_FORMAT_VERSION` の JSDoc（`CharacterPart`・`readPart`・`createPart`）／パーツの変換（角度・倍率・反転）の追加 → `CharacterPartRules.computePartTransform` の JSDoc／キャラクターエディタのメニューの項目 → `CharacterMenuItemRules` の `CHARACTER_MENU_DEFINITIONS` の直前／モードごとのキー → `KeyboardShortcuts` の `SHORTCUT_BINDINGS` の JSDoc（`modes`）／オプションバーのまとまりの追加 → `index.html` の `.toolbar-group` の直前の CSS のコメント（ベクターエディタの手順。キャラクターエディタの手順は `#character-option-row` の直前の HTML のコメントに書く）／カーソルの場面・絵の追加 → `CursorSceneRules` の `CURSOR_SCENE` の JSDoc（場面は足さない）。
*   **関係するファイルの先頭の責務定義（要約）**：`CharacterPartRules`＝パーツの値から変換を求め、それを通した点・外枠・落とす位置・点の当たり・範囲の当たり・選択の枠の角・印の四角の範囲（DOM・VectorModel・図形の種別・保存先を知らない）／`CharacterSerializer`＝キャラクターの記録と中身の形・版と読み取り（DOM・保存先に依存しない）／`CharacterPartSelectRules`＝押下の結果・引いて動かす量・選べるパーツ（import は `MoveDirectionRules`・`UnitSnapRules`）／`CharacterPartEditRules`＝パーツの並び・値の変更の結果（`ShapeOrderRules` だけを import）／`CharacterPartEditor`＝パーツの照会と変更の手順（保存は `CharacterLibrary`、履歴は注入の `HistoryManager`。import は `CharacterCanvasRules`・`CharacterPartEditRules` だけ）／`CharacterInputTracker`＝キャラクターエディタのキャンバスの入力（`VectorModel` を知らない）／`CharacterViewWiring`＝キャラクターエディタの描画と表示の同期（判定・計算は規則へ）／`CharacterPartOverlayRenderer`＝パーツに重ねる表示（選択の枠・ホバー）／`ScaleHandleRules`＝外枠とハンドルの出し方・当たり・カーソルの向き・倍率と動かない点・スナップの当て方／`RotationRules`＝回転の範囲の当たり・カーソルの絵と向き・回した角度・回転の変換・回している間の外枠／`UnitSnapRules`＝丸め／`KeyboardShortcuts`＝キーの対応表と受理判定／`CharacterMenuItemRules`＝キャラクターエディタのメニューの定義と状態（共通の項目は書き写さない）／`CursorShapeRules`＝場面から cursor の値への表／`palette/OptionBar*Group`＝ベクターエディタのオプションバーのまとまりのUI部品（手本。変えない）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章：`import-rules` の表は変えない。表で照らせない向きの説明も変えない（新しい向きは今ある形だけ）。
*   2章「責務の持ち主」：
    *   新しい行：パーツの角度・倍率の範囲とそろえ方 → `js/core/CharacterPartValueRules.js` だけ（読み取り・操作・欄はそれを呼ぶ）。
    *   新しい行：パーツの変形の操作（外枠のハンドル・回転の範囲・反転のキーとボタンとメニュー）で前の値から後の値を求める計算と、変形の外枠（1枚の傾いた枠・複数の縦横の枠）の組み立て・当たり・カーソルの向きの直し方 → `js/core/CharacterPartTransformRules.js` だけ（欄の値の当て方は `js/core/CharacterPartFieldRules.js`）。
    *   「オプションバーのまとまりの出す・隠す」の行を、ベクターエディタのまとまりの行とし、キャラクターエディタのまとまりの出す・隠す → `js/core/CharacterPartFieldRules.js` の `isPartFieldGroupVisible` だけ、を足す。
    *   「パーツを引いている間の並び」の行を、動かす手順・変形の手順の控えの行にする。
*   3章「複数のファイルに書き足す手順」：「パーツの変換（角度・倍率・反転）の追加」を「パーツの変換の値の種類の追加」にする。キャラクターエディタのオプションバーのまとまりの追加 → `index.html` の `#character-option-row` の直前の HTML のコメント、を足す。

## 3. タスクリスト
共通：どのタスクも、終わりに `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）を通し、画面が起動時にエラーにならない形で終える（新しい import は「参照する責務」の import の向きのとおり、表で許される向きだけにする）。作る・変える関数・クラス・typedef に JSDoc を書き（新しい `.js` の先頭行は「責務:」で始まる3行以内の責務定義）、REQ・RES・Phase の番号をソースに書かない。`core/`・`edit/` の引数のパーツの型は `io/CharacterSerializer` の `CharacterPart` を型参照せず、読む項目だけを書いて「形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない」と添える（今の書き方）。ただし `edit/CharacterPartEditRules` は今の typedef（`@typedef {import('../io/CharacterSerializer.js').CharacterPart} CharacterPart`）を型参照しているので、このファイルでは今の typedef をそのまま使ってよい（消さない・書き換えない）。テストのためにソースの `export` を足さない。先頭の責務定義とは別に置き場所の理由などを書くときは、先頭の責務定義（3行以内・5行目までに閉じる）の後に、別のブロックコメント（`tools/check-rules.js` の2つめのコメント「概要」の塊と同じ形）として書く。開発資料に影響が出るときは2章の「更新予定」へ追記する（資料本体は直さない）。終わったら4章の自分の欄を書き、3章の自分のタスクを [x] にする。

*   [x] タスク1: パーツの値の範囲とそろえ方・パーツの値のキーと読み取り（`CharacterPartValueRules`・`CharacterSerializer`）
    *   **監査** : あり（保存の形の変更・新しい規則）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartValueRules.js` : 新規
        *   `./js/io/CharacterSerializer.js` : 更新
        *   `./test/core/CharacterPartValueRules.test.js` : 新規
        *   `./test/io/CharacterSerializer.parts.test.js` : 更新
        *   `./test/io/CharacterSerializer.test.js`・`./test/edit/CharacterLibrary*.test.js`・`./test/edit/CharacterPartEditor*.test.js` : 更新（読み取り・`createPart` の結果を丸ごと比べているテストがあれば、足したキーに合わせる。無ければ変えない）
    *   **作業内容** :
        *   設計1のとおり `CharacterPartValueRules` を作る（先頭の責務定義、`PART_SCALE_RANGE`・`normalizePartRotation`・`clampPartScale` の JSDoc。置き場所の理由は、先頭の責務定義とは別の、その直後のブロックコメントに書く。`tools/check-rules.js` の「概要」の塊と同じ形）。
        *   設計2のとおり `CharacterPart`・`readPart`・`createPart` に5つのキーを足す。`CharacterPart` の JSDoc に掛ける順・角度の向き・ゲームの側の `translate`→`rotate`→`scale` を書く。`CHARACTER_FORMAT_VERSION` の JSDoc の手順に沿い、版は上げない。先頭の責務定義の import の記述を直す。
        *   テスト：設計12の該当の項。

*   [x] タスク2: 変換に角度・倍率・反転を入れ、当たりの幅とホバーの太さを画面上で一定にする（`CharacterPartRules`・`CharacterPartOverlayRenderer`）
    *   **監査** : あり（変換の式の変更）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartRules.js` : 更新
        *   `./js/core/CharacterPartOverlayRenderer.js` : 更新
        *   `./js/core/CharacterPartRenderer.js` : 更新（JSDocのみ。変換が角度・倍率・反転を含むことの記述が要れば）
        *   `./test/core/CharacterPartRules.test.js` : 更新
        *   `./test/core/CharacterPartRules.hit.test.js` : 更新
        *   `./test/core/CharacterPartRules.rect.test.js` : 更新
        *   `./test/core/CharacterPartOverlayRenderer.test.js` : 更新
        *   `./test/core/CharacterPartRenderer.test.js` : 更新（パーツの値に5つのキーを足す）
    *   **作業内容** :
        *   設計3のとおり `computePartTransform` を設計0(1)の式にし（`RotationRules.toRotationTransform` を import）、`rotatePointByDegrees`・`computePartOrientedBounds`・`computePartLinearScale` を足し、`findPartAt` の許容誤差を直す。各関数の JSDoc の読む項目に5つのキーを足し、「後で…」の記述を今の形に直す。
        *   `CharacterPartRules` の先頭の責務定義に、画面の原点のまわりに点を回すこと（`rotatePointByDegrees`）・向きの座標の外枠（`computePartOrientedBounds`）・線形の倍率（`computePartLinearScale`）を足す（3行以内・5行目までに閉じる形のまま）。
        *   `drawPartHover` の `drawHover` へ渡す倍率を `viewScale · computePartLinearScale(part)` にし、JSDoc を直す。
        *   今のテストのパーツの値（`{x, y}` だけのもの）に5つの既定の値を足す（各テストファイルの中の補助関数で作ってよい）。
        *   テスト：設計12の該当の項（掛ける順・反転・左右対称の翼・変形したパーツの当たり・範囲の当たり・外枠・当たりの幅）。

*   [x] タスク3: 変形の外枠・当たり・表示の外枠・カーソルの向き（`CharacterPartTransformRules` の前半・`CursorShapeRules`）
    *   **監査** : あり（新しい規則）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartTransformRules.js` : 新規
        *   `./js/core/CursorShapeRules.js` : 更新（`SELECT_ROTATE` の値を `resolveRotationCursor(scene.corner, scene.angle ?? 0)` にする1行と、表の JSDoc）
        *   `./js/core/CursorSceneRules.js` : 更新（JSDocのみ。`CursorScene` の `angle`：`selectRotating` の今当てている角度に加え、`selectRotate` でも外枠の向き（ラジアン）を入れてよいこと。`resolveCursorScene` は今のまま `null` を入れる）
        *   `./test/core/CharacterPartTransformRules.test.js` : 新規
        *   `./test/core/CursorShapeRules.test.js` : 更新
    *   **作業内容** :
        *   設計4のうち、先頭の責務定義・型（`PartTransformValues`・`PartTransformChange`・`PartTransformFrame`）・`PART_FLIP_AXIS`・`collectPartTransformFrame`・`hitTestPartTransformFrame`・`resolvePartTransformFrameView`・`orientPartCursorScene` と、内部の関数（値の読み出し・外枠の和・90°の倍数の判定）を作る。設計0(4)（向きの座標を使う理由）は、先頭の責務定義とは別の、その直後のブロックコメントに書く（`tools/check-rules.js` の「概要」の塊と同じ形）。`orientPartCursorScene` のハンドル名の直し方は設計0(4)の「向きの求め方」のとおり（8件の表を書かない）。
        *   `CursorSceneRules` の `CursorScene` の `angle` の JSDoc を、`selectRotate` でも読む形に直す（JSDocのみ）。
        *   `CursorShapeRules` の回転の場面（待機中）が `angle` を読むようにする（ベクターエディタは `angle` が `null` なので形は変わらない）。
        *   テスト：設計12の外枠・当たり・表示の外枠・カーソルの向きの項と、`CursorShapeRules` の回転の場面。

*   [x] タスク4: 拡大縮小・回転・反転の計算（`CharacterPartTransformRules` の後半）
    *   **監査** : あり（新しい計算の規則）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartTransformRules.js` : 更新
        *   `./test/core/CharacterPartTransformRules.drag.test.js` : 新規
    *   **作業内容** :
        *   設計0(2)・(5)と設計4のとおり `resolvePartScaleDrag`・`resolvePartRotationDrag`・`resolvePartFlip` を作る。式と、ゆがみが出ない理由（設計0(3)）を JSDoc に書く。範囲は `CharacterPartValueRules` を呼び、`computeBoundsScale`・`computeRotationAngle` の式を写さない。
        *   テスト：設計12の操作ごとの計算の項（1枚の拡大縮小・回転・反転、複数の拡大縮小・回転・反転を、点を写して比べる）。

*   [x] タスク5: 押したときの判定の順に外枠のハンドルと回転の範囲を足す（`CharacterPartSelectRules`）
    *   **監査** : あり（判定の順の変更）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartSelectRules.js` : 更新
        *   `./test/core/CharacterPartSelectRules.test.js` : 更新
    *   **作業内容** :
        *   設計5のとおり `resolvePartPressAction` に4つめの引数 `frameHit` を足し、JSDoc の判定の順を直す（今の3つの引数の呼び出しはそのまま働く）。
        *   テスト：外枠のハンドル → 回転の範囲 → 本体 → 空いている所の順、`frameHit` を省いたときは今と同じ。

*   [x] タスク6: 値を当てる規則と、変形の手順（`CharacterPartEditRules`・`CharacterPartEditor`）
    *   **監査** : あり（履歴・中身の書き方の変更）
    *   **対象ファイル** :
        *   `./js/edit/CharacterPartEditRules.js` : 更新
        *   `./js/edit/CharacterPartEditor.js` : 更新
        *   `./test/edit/CharacterPartEditRules.test.js` : 更新
        *   `./test/edit/CharacterPartEditor.transform.test.js` : 新規
        *   `./test/edit/CharacterPartEditor.commands.test.js` : 更新（`describeEditState` の結果を丸ごと比べていれば `canFlip` を足す）
    *   **作業内容** :
        *   設計6のとおり `applyPartTransformValues` と、`beginPartTransform`・`previewPartTransform`・`endPartTransform`・`cancelPartTransform`・`applyTransformValues`・`describeEditState().canFlip` を作る（`isTransforming` などの照会の公開メソッドは足さない。設計6）。変形している間の `getParts`・`canPlace`・`undo`・`redo`・`handleLibraryChange` を、動かしている間と同じ扱いにする。クラスの JSDoc を直す。
        *   `CharacterPartEditRules` と `CharacterPartEditor` の先頭の責務定義の、並べた変更の種類に変形（値の当て方・変形の手順（引く間の並び・1件の確定・中断））を足す（3行以内・5行目までに閉じる形のまま）。`CharacterPartEditRules` の今の `CharacterPart` の typedef はそのまま使う。
        *   テスト：設計12の該当の項。

*   [x] タスク7: キャンバスの入力に拡大縮小・回転のドラッグ・`Esc`・反転を足す（`CharacterInputTracker`・`main.js`）
    *   **監査** : あり（入力の流れ・ファイルをまたぐ注入）
    *   **対象ファイル** :
        *   `./js/core/CharacterInputTracker.js` : 更新
        *   `./js/main.js` : 更新（`CharacterInputTracker` の注入5行・`characterShortcutActions` の `isCancelableDrag`・`cancel` と、その前のコメント）
    *   **作業内容** :
        *   設計7のとおり、押したときの外枠の当たり、変形のドラッグ（閾値・追従・離す・中断）、`isCancelableDrag`・`cancelTransformDrag`・`getRotationDragView`・`flipSelection`、カーソル（状態・ドラッグの控え・`orientPartCursorScene`）、注入の5つを足す。先頭の責務定義とクラス・メソッドの JSDoc を直す。
        *   `main.js` は「main.js に足す行と理由」の1・2つめのうち、注入5行と `isCancelableDrag`・`cancel` だけを足す（反転のキーはタスク9）。
        *   この時点では外枠が描かれないが、ハンドル・角の外側の当たりでの変形・`Esc` は働く（起動時にエラーにならない）。テストは置かない（開発資料の「テストを置かないもの」）。

*   [x] タスク8: 変形の外枠と中心の印を描く（`CharacterViewWiring`・`CharacterPartOverlayRenderer`）
    *   **監査** : あり（描画の配線の変更）
    *   **対象ファイル** :
        *   `./js/wiring/CharacterViewWiring.js` : 更新
        *   `./js/core/CharacterPartOverlayRenderer.js` : 更新
        *   `./test/core/CharacterPartOverlayRenderer.test.js` : 更新
    *   **作業内容** :
        *   設計8のとおり `drawPartTransformPivot` を足し、`#renderCanvas` で外枠（`scaleFrame`）と中心の印を描く。ツールの切り替えで描き直す。クラスの JSDoc の描く順・きっかけを直す。
        *   `CharacterViewWiring` の先頭の責務定義の描画の並び（キャンバス・パーツ・選択の枠・ホバー・範囲選択の矩形・定規）に、変形の外枠と中心の印を足す（3行以内・5行目までに閉じる形のまま）。
        *   `CharacterPartOverlayRenderer` の先頭の責務定義の「選択の枠・ホバーの強調」に、回転・反転の中心の印を足す（3行以内・5行目までに閉じる形のまま）。
        *   テスト：中心の印の描き方（偽の `ctx`）。

*   [x] タスク9: 反転のキーとメニュー（`KeyboardShortcuts`・`CharacterMenuItemRules`・`main.js`）
    *   **監査** : あり（キーの表・メニューの定義の変更）
    *   **対象ファイル** :
        *   `./js/core/KeyboardShortcuts.js` : 更新
        *   `./js/core/CharacterMenuItemRules.js` : 更新
        *   `./js/main.js` : 更新（`PART_FLIP_AXIS` の import と `characterShortcutActions` の `flipHorizontal`・`flipVertical`）
        *   `./test/core/KeyboardShortcuts*.test.js`・`./test/core/MenuItemRules.test.js`・`./test/core/CharacterMenuItemRules.test.js` : 更新（キャラクターエディタで働くキー・項目の一覧を比べているものを直し、反転を確かめる）
    *   **作業内容** :
        *   設計9のとおり。`KeyboardShortcuts` の表の変更と `main.js` の注入は同じタスクで行う（片方だけでは生成が例外になる）。`CHARACTER_MENU_DEFINITIONS` の JSDoc の並びの記述を直す。

*   [x] タスク10: 数値の欄の規則と比率の鍵の設定（`CharacterPartFieldRules`・`CharacterPartFieldSettings`）
    *   **監査** : あり（新しい規則・新しい設定のクラス）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartFieldRules.js` : 新規
        *   `./js/core/CharacterPartFieldSettings.js` : 新規
        *   `./test/core/CharacterPartFieldRules.test.js` : 新規
        *   `./test/core/CharacterPartFieldSettings.test.js` : 新規
    *   **作業内容** :
        *   設計10のとおり作る（置き場所の理由は、先頭の責務定義とは別の、その直後のブロックコメントに書く。`tools/check-rules.js` の「概要」の塊と同じ形）。ベクターエディタの角度の欄（入れた分だけ回す）と意味が違う（今の値を出す）ことを JSDoc に書く。反転のボタンの `disabled` は設計10のとおり表示しているパーツで決める。
        *   設計11の `CharacterPartFieldSettings` を作る（`TransformInputSettings` と同じ形の小さな設定のクラス。`core/` に置く理由と `TransformInputSettings` を使い回さない理由を、先頭の責務定義とは別のコメントかクラスの JSDoc に書く）。この時点ではどこからも生成しない（生成はタスク12）。
        *   テスト：設計12の該当の項。

*   [x] タスク11: 欄のUI部品と画面の要素（`CharacterPartTransformGroup`・`index.html`・`ICONS.md`）
    *   **監査** : あり（新しいUI部品）
    *   **対象ファイル** :
        *   `./js/palette/CharacterPartTransformGroup.js` : 新規
        *   `./index.html` : 更新（`#character-option-row` のまとまりと、その直前のコメント）
        *   `./asset/sprite/ICONS.md` : 更新（`data-sprite-icon-from` のボタンの一覧の行）
    *   **作業内容** :
        *   設計11の `index.html`・`ICONS.md`・UI部品を作る。部品の typedef（表示の内容）は `CharacterPartFieldRules` の表示の内容と同じ内容の二重定義とし、そう書く。
        *   この時点では配線しないので、欄は空のまま出る（起動時にエラーにならない。`test/core/SpriteIconRules.list.test.js` が通ること）。

*   [x] タスク12: 欄の配線（`CharacterPartFieldWiring`・`main.js`）
    *   **監査** : あり（新しい配線・ファイルをまたぐ注入）
    *   **対象ファイル** :
        *   `./js/wiring/CharacterPartFieldWiring.js` : 新規
        *   `./js/main.js` : 更新（`CharacterPartFieldSettings`・`CharacterPartFieldWiring` の import と生成の数行）
    *   **作業内容** :
        *   設計11の配線を作り、`main.js` で `CharacterPartFieldSettings` を1つ生成して配線へ注入し、配線を生成する。配線は状態を持たず、比率の鍵は注入の `fieldSettings` を読む・切り替えるだけであることと、表示の購読を持つこと（資料の「再描画・UI同期のきっかけ」の例外）をクラスの JSDoc に書く。テストは置かない（開発資料の「テストを置かないもの」）。

*   [x] タスク13: JSDoc の記載漏れの確認と作業レポートの完成
    *   **監査** : なし（確認と記録のみ）
    *   **対象ファイル** :
        *   タスク1〜12で作った・変えた `.js`（直すのは漏れがあったときの JSDoc だけ）
        *   `./_log/res/261217_1851_RES_Phase19-04_Part_Transform.md` : 更新
    *   **作業内容** :
        *   作った・変えた関数・クラス・メソッド・typedef の JSDoc の漏れと、先頭の責務定義が中身に合っているかを確かめる（`node tools/check-rules.js` の `jsdoc`・`header` も通す）。
        *   4章の各タスクの欄がそろっているかを確かめ、5章の懸念事項を整える。開発資料に影響が出る変更が「開発資料の更新予定」にそろっているかを確かめる（資料本体は直さない）。

*   [x] タスク14: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新
    *   **作業内容** :
        *   2章「開発資料の更新予定」（各タスクで足した分を含む）を、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方だけ。ファイルの責務・決まり・手順・Phase の番号・経緯は書かない）。`import-rules` の表は変えない。

## 4. 詳細作業内容

### タスク1: パーツの値の範囲とそろえ方・パーツの値のキーと読み取り（`CharacterPartValueRules`・`CharacterSerializer`）
*   **作業内容** :
    *   `js/core/CharacterPartValueRules.js` を新規作成（`PART_SCALE_RANGE`・`normalizePartRotation`・`clampPartScale`。置き場所の理由は責務定義の後の別ブロックコメント）。
    *   `js/io/CharacterSerializer.js`：`CharacterPart` に `rotation`・`scaleX`・`scaleY`・`flipX`・`flipY` と変形の掛かり方（ゲーム側の translate→rotate→scale）を JSDoc で追記。`readPart`（非公開の `readScale` を足した）・`createPart` に既定値を追加。版は1のまま。責務定義の import 記述を直した。
    *   テスト：`test/core/CharacterPartValueRules.test.js` 新規、`test/io/CharacterSerializer.parts.test.js`（既定値・範囲外・型違いの読み方）と `test/io/CharacterSerializer.test.js`（キー足しに合わせた期待値）を更新。
    *   `node --test`：fail 0（pass 7436）、`node tools/check-rules.js`：合格。

### タスク2: 変換に角度・倍率・反転を入れ、当たりの幅とホバーの太さを画面上で一定にする（`CharacterPartRules`・`CharacterPartOverlayRenderer`）
*   **作業内容** :
    *   `js/core/CharacterPartRules.js`：`computePartTransform` を設計0(1)の式にした（`RotationRules.toRotationTransform` を import。掛け算で出る `-0` は `+ 0` で消す）。JSDoc に掛ける順・角度の向き・ゲーム側の `translate`→`rotate`→`scale(gx, gy)`・無いキーを補わないことを書いた。`rotatePointByDegrees`・`computePartOrientedBounds`・`computePartLinearScale` を足した。`findPartAt` の許容誤差を `tolerancePx / (viewScale · computePartLinearScale(part))` にした。各関数の JSDoc のパーツの型に5つのキーを足し、「後で…」の記述を今の形に直した。先頭の責務定義に回す・向きの座標の外枠・線形の倍率を足した（3行のまま）。
    *   `js/core/CharacterPartOverlayRenderer.js`：`drawHover` の倍率を `viewScale · computePartLinearScale(part)` にし、JSDoc を直した。
    *   `js/core/CharacterPartRenderer.js`：JSDoc のパーツの型に5つのキーを足した（コードは変えていない）。
    *   テスト：`CharacterPartRules.test.js`（掛ける順・90°のちょうどの値・左右対称の翼・`rotatePointByDegrees`・`computePartLinearScale`・`computePartOrientedBounds`）、`.hit.test.js`（変形したパーツの当たり・当たりの幅が拡大・縮小でも一定）、`.rect.test.js`（変形したパーツの範囲の当たり）、`CharacterPartOverlayRenderer.test.js`（ホバーの倍率・傾いた選択の枠）。`CharacterPartRenderer.test.js`・各テストの補助関数のパーツへ5つの既定の値を足した。外枠（`computePartFrameCorners`・`computePartsBounds`）は変換を通す今のテストと傾いた選択の枠のテストで確かめた。
    *   `node --test`：fail 0（pass 7449）、`node tools/check-rules.js`：合格。

### タスク3: 変形の外枠・当たり・表示の外枠・カーソルの向き（`CharacterPartTransformRules` の前半・`CursorShapeRules`）
*   **作業内容** :
    *   `js/core/CharacterPartTransformRules.js` を新規作成：先頭の責務定義（3行）、設計0(4)の理由の別ブロックコメント、`PART_FLIP_AXIS`、型（`PartTransformValues`・`PartTransformChange`・`PartTransformFrame`）、`collectPartTransformFrame`・`hitTestPartTransformFrame`・`resolvePartTransformFrameView`・`orientPartCursorScene`。内部の関数：`listVisibleParts`（表示しているものだけ）・`readPartTransformValues`（7つの値の読み出し）・`isRightAngleRotation`（90°の倍数の判定）・`unionPartFrameCorners`（外枠の和）・`readHandleDirection`・`orientHandleName`（ハンドル名の向きの直し。8件の表は持たず `SCALE_HANDLE_NAMES` から選ぶ）。
    *   `js/core/CursorShapeRules.js`：`SELECT_ROTATE` を `resolveRotationCursor(scene.corner, scene.angle ?? 0)` にし、表の JSDoc を直した。`js/core/CursorSceneRules.js`：`CursorScene` の `angle` の JSDoc のみ（`selectRotate` でも外枠の向きを入れてよい）。
    *   テスト：`test/core/CharacterPartTransformRules.test.js` 新規（1枚の傾き・倍率・反転・印・読み込み中・隠し・ツール、複数の和と `partIds`、当たり、表示の外枠、カーソルの向き）、`test/core/CursorShapeRules.test.js` に回転の場面（待機中）の `angle`。
    *   `node --test`：fail 0（pass 7479）、`node tools/check-rules.js`：合格。
    *   タスク4へ：`unionPartFrameCorners(parts, resolveArt, viewScale)`・`listVisibleParts`・`readPartTransformValues`・`isRightAngleRotation` は内部の関数（タスク4の `resolvePartFlip`・拡大縮小・回転が呼ぶ）。タスク3の時点ではまだ呼ばれていない（`readPartTransformValues`・`isRightAngleRotation`）。`CharacterPartValueRules` はタスク4で import する。

### タスク4: 拡大縮小・回転・反転の計算（`CharacterPartTransformRules` の後半）
*   **作業内容** :
    *   `js/core/CharacterPartTransformRules.js`：`resolvePartScaleDrag`（1枚は `resolveSingleScale`、複数は `resolveMultiScale`）・`resolvePartRotationDrag`・`resolvePartFlip` を足した。`CharacterPartValueRules`（`PART_SCALE_RANGE`・`normalizePartRotation`・`clampPartScale`）、`computeBoundsScale`・`computeRotationAngle`・`ROTATION_SNAP_STEP` を import。値の読み出し・90°の倍数の判定・外枠の和は `readPartTransformValues`・`isRightAngleRotation`・`unionPartFrameCorners` を呼び、書き写していない。
    *   内部の関数：`reflectPartLinear`（`Σ = diag(σx, σy)` を掛けた後の角度と反転。反転と複数の拡大縮小が共有。ゆがまない理由を JSDoc に記載）、`buildChangedValues`（後の値の組み立て・`-0` を0に）、`readMagnitudeRange`・`clampMagnitude`・`intersectMagnitudeRanges`・`signOf`（範囲の端）、`ROTATION_SNAP_DEGREES`（15）。
    *   テスト：`test/core/CharacterPartTransformRules.drag.test.js` 新規（反転 1枚・複数・2回で元へ・隠し／回転 1枚・複数・`Shift`／拡大縮小 1枚の傾き・縦横違い・越える・`Shift`・端・刻みが90°の倍数だけ、複数の `I`・`H`・`V`・`-I`・端で全体が止まる・`Alt`。点を写して比べる）。
    *   `node --test`：fail 0（pass 7505）、`node tools/check-rules.js`：合格。
    *   タスク7へ：`resolvePartScaleDrag` の `step` は呼ぶ側が `resolveUnitSnapStep(getUnitSnapStep(), Ctrl)` で求めた値を渡す（1枚で90°の倍数でないときは中で `null` にする）。`parts` は押した時点の値、`previous` は直前の `applied`。

### タスク5: 押したときの判定の順に外枠のハンドルと回転の範囲を足す（`CharacterPartSelectRules`）
*   **作業内容** :
    *   `js/core/CharacterPartSelectRules.js`：`resolvePartPressAction(hit, isSelected, additive, frameHit = null)` に4つめの引数を足した。`frameHit.handle` が空でない文字列なら `{type: 'scaleSelection', handle}`、なければ `frameHit.corner` で `{type: 'rotateSelection', corner}`（本体・空いている所より優先。`hitTestPartTransformFrame` の結果をそのまま受け、import は増やしていない）。それ以外は今のまま。JSDoc に判定の順を書き、「外枠のハンドル・回転の範囲は扱わない」を削除した。
    *   テスト：`test/core/CharacterPartSelectRules.test.js` に、ハンドル優先・回転の範囲優先・ハンドルと範囲の両方ならハンドルが先・`frameHit` を省く／`null`／どちらも `null` なら今と同じ、を足した。
    *   `node --test`：fail 0（pass 7509）、`node tools/check-rules.js`：合格。
    *   タスク7へ：呼ぶ側は `hitTestPartTransformFrame` の結果（`{handle, corner}`）をそのまま `frameHit` へ渡す。

### タスク6: 値を当てる規則と、変形の手順（`CharacterPartEditRules`・`CharacterPartEditor`）
*   **作業内容** :
    *   `js/edit/CharacterPartEditRules.js`：`applyPartTransformValues(parts, changes)` を足した（7つの値を `id` のパーツへ当てる。変わらないパーツは同じ参照、どれも変わらない・知らない `id` だけなら `null`）。先頭の責務定義に変形の値の当て方を足した（3行のまま）。今の `CharacterPart` の typedef は触っていない。
    *   `js/edit/CharacterPartEditor.js`：`beginPartTransform(ids)`・`previewPartTransform(changes)`・`endPartTransform()`・`cancelPartTransform()`・`applyTransformValues(changes)`、`describeEditState().canFlip` を足した。控え `#transform`（`characterId`・`baseParts`・`parts`）を持ち、変形中は `getParts` が控えの並びを返し、`canPlace` が `null`・`undo`・`redo` は何もしない。`handleLibraryChange` で控えを捨てる。`isTransforming` などの照会は足していない。クラスの JSDoc と先頭の責務定義を直した。
    *   テスト：`CharacterPartEditRules.test.js` に `applyPartTransformValues`、`CharacterPartEditor.transform.test.js` 新規（引く間は書かない・1件で記録して取り消し・変わらなければ記録しない・中断・変形中の undo/redo と他の変更・始められない場合・キャラクターが替わったら捨てる・`applyTransformValues`・`canFlip`）、`CharacterPartEditor.commands.test.js` の `describeEditState` の期待値に `canFlip` を足した。
    *   `node --test`：fail 0（pass 7521）、`node tools/check-rules.js`：合格。
    *   タスク7へ：`previewPartTransform` の `changes` は押した時点の対象の全部の値（引き始めの並びに当てる。前の `preview` に重ねない）。`endPartTransform`・`cancelPartTransform` は変形中でなければ何もせず `false`。`beginPartTransform` は `ids` のうち今の並びにあるものが1つも無いと `false`（表示・隠しの絞り込みは呼ぶ側＝`collectPartTransformFrame` の `partIds`）。

### タスク7: キャンバスの入力に拡大縮小・回転のドラッグ・`Esc`・反転を足す（`CharacterInputTracker`・`main.js`）
*   **作業内容** :
    *   `js/core/CharacterInputTracker.js`：押したとき `#probeTransformFrame`（`collectPartTransformFrame`＋`hitTestPartTransformFrame`）で外枠に当たれば、ダブルクリックの記録を捨て `resolvePartPressAction(null, false, Shift, frameHit)` の結果で `#beginTransformDrag`（`#dragKind` に `'scale'`・`'rotate'` を追加。押した時点の外枠・対象の値の写し・ハンドル名／角・`previous`・`previousRaw`・`angle` を控える）。閾値超過で `beginPartTransform(frame.partIds)`、追従 `#followTransformDrag`（拡大縮小は `Shift`・`Alt`・`Ctrl` を追従のたびのイベントで読む。回転は控えを `previewPartTransform` の前に直す）、離したとき `endPartTransform`、中断（`blur`・`setMode`・`Esc`）で `cancelPartTransform`。公開の口 `isCancelableDrag`・`cancelTransformDrag`・`getRotationDragView`（複数を回している間だけ）・`flipSelection(axis)` を追加。カーソルは `SCALING_SELECTION`・`ROTATING_SELECTION` を足し、待機中は `#pointerPress.rotation`（当たった外枠の向き）、ドラッグ中は押した時点の `frame.rotation` で `orientPartCursorScene` に通す。注入5つ（`beginPartTransform`・`previewPartTransform`・`endPartTransform`・`cancelPartTransform`・`applyPartTransformValues`）を追加。先頭の責務定義・クラス・`setMode`・`#handleMouseDown`・`#handlePartPress` ほかの JSDoc を直した。
    *   `js/main.js`：`CharacterInputTracker` の注入5行、`characterShortcutActions` の `isCancelableDrag`（`characterInputTracker.isCancelableDrag()` を先頭に追加）・`cancel`（先頭に `characterInputTracker.cancelTransformDrag() ||`）と、その前のコメントを直した（反転のキーはタスク9）。
    *   テストは置かない（開発資料の「テストを置かないもの」）。`node --test`：fail 0（pass 7521）、`node tools/check-rules.js`：合格。
    *   タスク8へ：描く側は `inputTracker.getRotationDragView()` を `resolvePartTransformFrameView` へ渡す（複数を回している間だけ非 `null`）。

### タスク8: 変形の外枠と中心の印を描く（`CharacterViewWiring`・`CharacterPartOverlayRenderer`）
*   **作業内容** :
    *   `js/core/CharacterPartOverlayRenderer.js`：`drawPartTransformPivot(ctx, pivot, options)` を足した（画面上一定の十字＋丸を `colors.selectionFrame`・画面上1pxで描く。定数 `PIVOT_CROSS_HALF_PX`=6・`PIVOT_RADIUS_PX`=3）。先頭の責務定義に中心の印を足した（3行以内）。
    *   `js/wiring/CharacterViewWiring.js`：`#renderCanvas` で `collectPartTransformFrame`（選んでいるパーツ・今のツール・倍率）と `inputTracker.getRotationDragView()` を `resolvePartTransformFrameView` に通し、`scaleFrame` を `canvasManager.render` へ渡し、`pivot` があれば `drawContent` の最後に `drawPartTransformPivot`。`inputTracker.onModeChange` でも `#renderCanvas`。先頭の責務定義・クラスの JSDoc（描く順・きっかけ）・`#renderCanvas` の JSDoc・`deps.inputTracker` の JSDoc を直した。
    *   テスト：`CharacterPartOverlayRenderer.test.js` に中心の印（十字・丸の位置と太さ・色・`save`/`restore` 対）を足した。`node --test`：fail 0（pass 7522）、`node tools/check-rules.js`：合格。

### タスク9: 反転のキーとメニュー（`KeyboardShortcuts`・`CharacterMenuItemRules`・`main.js`）
*   **作業内容** :
    *   `js/core/KeyboardShortcuts.js`：`flipHorizontal`・`flipVertical` の2エントリに `modes: BOTH_MODES` を足し、`ShortcutActions` の2つの JSDoc にキャラクターエディタの動きを足した。
    *   `js/core/CharacterMenuItemRules.js`：編集のメニューの選択の反転の後に、区切り・`flipHorizontal`・`flipVertical` を足した。`resolveCharacterMenuItemStates` は `canTransform: facts.parts?.canFlip === true` を渡す（`facts.parts` の typedef に `canFlip`）。`CHARACTER_MENU_DEFINITIONS`・関数の JSDoc の並び・判定の記述を直した。
    *   `js/main.js`：`PART_FLIP_AXIS` の import、`characterShortcutActions` に `flipHorizontal`・`flipVertical`（`characterInputTracker.flipSelection`）とコメント。
    *   テスト：`KeyboardShortcuts.keydown.test.js`（キャラクターのキーの表・注入の名前に反転2つ）、`CharacterMenuItemRules.test.js`（項目の並び・状態のキー・反転の押せる判定・共通項目の件数20）、`MenuItemRules.test.js`（キャラクターのキーのある項目の件数16→18）。
    *   `node --test`：fail 0（pass 7523）、`node tools/check-rules.js`：合格。

### タスク10: 数値の欄の規則と比率の鍵の設定（`CharacterPartFieldRules`・`CharacterPartFieldSettings`）
*   **作業内容** :
    *   `js/core/CharacterPartFieldRules.js` を新規作成：`PART_FIELD`・`isPartFieldGroupVisible`・`formatPartFieldNumber`・`buildPartFieldView`（表示の内容は `{disabled, x, y, rotation, scaleX, scaleY（各 {text, mixed}）, aspectLocked, flipDisabled}`）・`resolvePartFieldInput`。置き場所の理由は責務定義の後のブロックコメント、角度の欄がベクターエディタと意味が違うことは `buildPartFieldView` の JSDoc。
    *   `js/core/CharacterPartFieldSettings.js` を新規作成（`isAspectLocked`・`toggleAspectLock`・`onChange`。初めは掛かっている。`core/` に置く理由と `TransformInputSettings` を使い回さない理由は責務定義の後のブロックコメント）。どこからも生成していない。
    *   テスト：`test/core/CharacterPartFieldRules.test.js`・`CharacterPartFieldSettings.test.js`（新規）。
    *   `node --test`：fail 0（pass 7543）、`node tools/check-rules.js`：合格。

### タスク11: 欄のUI部品と画面の要素（`CharacterPartTransformGroup`・`index.html`・`ICONS.md`）
*   **作業内容** :
    *   `js/palette/CharacterPartTransformGroup.js` を新規作成（import なし）：`render(view)`・`setVisible(visible)`。欄の `change` で `onFieldChange(欄の名前, 文字列)`（`false` なら書き戻し）、`blur` で書き戻し、鍵の `click` で `onAspectLockToggle()`、反転の `click` で `onFlip(軸)`。混在は値を空にして `placeholder` に「混在」。フォーカス中の欄は書き換えない。`view.disabled` で欄と鍵、`view.flipDisabled` で反転2つを無効にする。欄の名前・反転の軸は `PART_FIELD`・`PART_FLIP_AXIS` と同じ文字列の二重定義（JSDoc に明記）。
    *   `index.html`：`#character-option-row` に `#character-part-transform-group`（X・Y・角度・横の倍率・鍵・縦の倍率・反転2つ）を足した。要素の id は `character-part-x`・`-y`・`-rotation`・`-scale-x`・`-scale-y`・`-aspect-lock`・`-flip-horizontal`・`-flip-vertical`。直前の「今は空」のコメントを、キャラクターエディタのまとまりを足す手順に直した。
    *   `asset/sprite/ICONS.md`：キャラクターエディタの同じ絵のボタンの説明に3つのボタンを足した。
    *   テスト：置かない（設計12）。`node --test`：fail 0（pass 7543）、`node tools/check-rules.js`：合格。

### タスク12: 欄の配線（`CharacterPartFieldWiring`・`main.js`）
*   **作業内容** :
    *   `js/wiring/CharacterPartFieldWiring.js` を新規作成：`CharacterPartTransformGroup` を生成し、`partEditor.onChange`・`selection.onChange`・`fieldSettings.onChange`・入力の `onModeChange` で `#sync`（`buildPartFieldView(pickSelectedParts(...), 鍵)` を `render`、`isPartFieldGroupVisible(getMode())` を `setVisible`）。欄の確定は `resolvePartFieldInput` → `partEditor.applyTransformValues`（結果の真偽を部品へ返し、偽なら書き戻し）、鍵は `fieldSettings.toggleAspectLock()`、反転は `flipSelection(軸)`。状態は持たない。状態を持たないこと・表示の購読を持つことをクラスの JSDoc に書いた。
    *   `js/main.js`：`CharacterPartFieldSettings`・`CharacterPartFieldWiring` の import と、`characterPartListWiring` の後での生成（設定1つを注入）。
    *   テストは置かない。`node --test`：fail 0（pass 7543）、`node tools/check-rules.js`：合格。

### タスク13: JSDoc の記載漏れの確認と作業レポートの完成
*   **作業内容** :
    *   タスク1〜12で作った・変えた `.js`（20ファイル）について `node tools/check-rules.js` を実行し、`jsdoc`・`header` を含め合格（違反 0 件）。JSDoc・責務定義の直しは不要だった（`.js` は変更していない）。
    *   4章のタスク1〜12の欄がそろっていることを確かめた。2章「開発資料の更新予定」は、責務の持ち主の新しい行（`CharacterPartValueRules`・`CharacterPartTransformRules`）・オプションバーのまとまりの出す・隠す・パーツを引いている間の並びの行・3章の手順（変換の値の種類・オプションバーのまとまりの追加）がそろっており、追記は不要と判断した。
    *   5章に、タスク7の監査で出た観点外のメモ（外枠のハンドル・回転の範囲を動かさずに押して離したときの選択の外れ）を目視確認の項目として足した。コードは直していない。

### タスク14: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` を、2章「開発資料の更新予定」のとおり直した。1章（`import-rules` の表・説明）は変えていない。
        *   2章：「パーツを引いている間の並び」の行を「動かす手順・変形の手順だけ」にした。新しい行 `CharacterPartValueRules`（角度・倍率の範囲とそろえ方）・`CharacterPartTransformRules`（変形の計算と外枠）を足した。「オプションバーのまとまりの出す・隠す」の行をベクターエディタのまとまりの行にし、キャラクターエディタのまとまり（`CharacterPartFieldRules.isPartFieldGroupVisible`）の行を足した。
        *   3章：「パーツの変換（角度・倍率・反転）の追加」を「パーツの変換の値の種類の追加」にし、キャラクターエディタのオプションバーのまとまりの追加 → `index.html` の `#character-option-row` の直前の HTML のコメント、を足した。
    *   コードは変えていない（資料のみ）。

### テストプレイ
*   2026-12-17、発注者がテストプレイを行い、OKの回答（テストプレイ後の修正なし）。

## 5. 懸念事項・要確認ポイント
* **前の作業でできている前提の確かめ**：REQ【前提】の「前の作業でできているもの」は、今のソースと一致した（パーツの値の形と既定の値・`computePartTransform` を通す描く／当たり／範囲の当たり／外枠・選ぶ／動かす／複製／削除／並べ替え／表示／名前／取り消し・印・空のオプションバーの行・`resolvePartPressAction` の決まり）。
* **倍率の保存の形**：倍率は比（`1` が100%）で保存し、欄は `×100` の%で出す（ゲームの側で `ctx.scale` にそのまま使えるため）。%で保存したいなら計画を直す。
* **角度の欄の向き**：パーツの角度の欄は値そのもの（時計回りが正）を出す。ベクターエディタの角度の欄は「プラスで反時計回り・入れた分だけ回す」で向きが逆（REQ【前提】のとおり別の部品・規則）。テストプレイで紛らわしければ知らせてほしい。
* **縦横で倍率が違うときの当たりの幅とホバーの太さ**：画面上で一定にする倍率に `√(sx·sy)` を使う。縦横の倍率が同じなら画面上でちょうど一定、違うときは軸の向きで少し太い・細いが出る（1つの数では縦横を両方合わせられないため）。
* **傾いた外枠のハンドルの四角**：ハンドルの位置は傾いた枠に沿うが、四角は `CanvasManager` の今の描き方（回している間の外枠と同じ）で傾けない。当たりは向きの座標の正方形（傾いた四角）なので、45°付近で見た目の四角と当たりの角が少しずれる（目視で確かめてほしい）。
* **中心の印の色**：新しい色は足さず、選択の枠の色で描く。見分けにくければ色を足す作業を別に決めてほしい。
* **比率の鍵と範囲の端**：欄で片方を変えたとき、もう片方は同じ割合で変えてから範囲の端に直す（もう片方が端に着くと比はそろわない）。ハンドルの `Shift` と複数の拡大縮小は比を保って止まる（REQ 要件4）。
* **複数の拡大縮小で、辺の長さが0の軸**：`computeBoundsScale` は長さ0の軸を倍率1にするが、パーツは比を保つため同じ大きさ `m` にそろえる（設計0(2)）。
* **両方の軸を越えたとき**：1つの角を両方の向きへ越えて引いた（`Σ = −I`）ときは、角度を180°足すのではなく、横と縦の反転を両方切り替える（反転を2回したのと同じ値）。見た目は同じ。
* **版を上げない**：パーツのキーを足しても `CHARACTER_FORMAT_VERSION` は1のまま（`readPart` が無いキーを既定で読むため）。前の版のエディタで開くと変形が無視されて見える（知らないキーは残るので壊れない）。
* **`computePartTransform` と欠けたキー**：パーツは必ず `readPart`・`createPart`（複製は写し）を通るので、`computePartTransform` は無いキーを既定で補わない（既定の値の持ち主を `CharacterSerializer` だけにするため）。今のテストの `{x, y}` だけのパーツは、タスク2で値を足して直す。
* **欄の規則を `core/` に置く理由**：ベクターエディタの欄の規則は `edit/` にあるが、`edit/ -> core/` は表の「出元だけ」の列挙に無い新しいファイルではできず、表は最後のタスクでしか直せないので、各タスクの終わりで検査が通るよう `core/` に置く（設計10）。`edit/` に置きたいなら、表の行を足すタスクを先に置く形へ計画を直す必要がある。
* **`CursorShapeRules` の変更**：回転の場面（待機中）の予備の形（絵が無いとき）が `angle` を読むようにする1行だけ。ベクターエディタは `angle` が `null` なので変わらない。
* **関係する範囲の外で読んだもの（読んだ範囲と理由）**：`js/core/CursorSceneRules.js`（場面の一覧と選択のモードの場面の決め方。変形のドラッグの状態と押下の結果を渡す形を決めるため）、`js/core/CursorShapeRules.js`・`js/core/CursorSpriteRules.js`（先頭と回転・拡大縮小の場面の行。傾いた枠でカーソルの向きを合わせる方法を決めるため）、`js/core/OpacityLayerRenderer.js`（先頭と `drawWithOpacity` の JSDoc。回転・縦横の倍率が違う変換で薄い絵が崩れないかを確かめるため）、`js/core/StatusReadoutRules.js`（`formatReadoutNumber`。欄の小数の桁を決めるため）、`js/core/TransformInputSettings.js`（先頭。ベクターエディタの比率の鍵の持ち方の手本）、`js/core/DragTracker.js`・`js/core/CharacterPartSelection.js`（メソッドの一覧）、`js/core/CanvasArtRules.js`・`js/edit/CharacterPartEditRules.js`・`js/wiring/CharacterViewWiring.js` ほか前の作業のキャラクターエディタのファイル、`js/shapes/Rect.js`（`drawHover` の倍率の使い方）、`js/core/InputTracker.js`（拡大縮小・回転の開始と中断・`cancelDraftOrClearSelection` の箇所だけ）、`js/wiring/ToolIconWiring.js`・`asset/sprite/ICONS.md`（`data-sprite-icon-from` の扱い）、`tools/check-rules.js`（先頭。各タスクで検査を通すため）、`_log/res/261217_1539_RES_Phase19-03_Select_Move_Assemble.md`（計画書の書き方の確かめ）。
* **タスク1の記録**：`readPart` は `rotation` に `Infinity`・文字列などが来たら0、倍率は0以下・非有限なら1（範囲外の正の数は端へ収める）。`CharacterPart` の変形の説明は、タスク2で `computePartTransform` の JSDoc にも同じ内容を書く必要がある。
* **タスク2の記録**：`findPartAt` の当たりの幅は、線の太さ（図形の `lineWidth`）を含まず辺から画面上の許容誤差ぴったり（拡大・縮小しても同じ）で、テストはこの前提で書いた。`computePartOrientedBounds` は `geometryBounds` が無いと `null`（`art.bounds` は見ない）。`computePartTransform` の `+ 0` は `-0` を `0` にするためで、消すと `Object.is` で比べるテストやカンバスの呼び出しの記録が `-0` になる。
* **タスク3：印のパーツの回転の範囲**：印（`empty`・`missing`）の外枠はハンドルが空のため、`hitTestRotationZone` は四角の内側以外・角から20px以内で働く。印の四角の縁（辺の外側）でも、角に近ければ回転の範囲になる（ベクターエディタの外枠と同じ決まり）。目視で確かめたい。
* **タスク3：内部の関数の先置き**：`readPartTransformValues`・`isRightAngleRotation` は計画（設計4）どおりタスク3で作ったが、呼ぶのはタスク4。`CharacterPartTransformRules` の `import` のうち `CharacterPartValueRules` はタスク4で足す。
* **タスク3：`resolvePartTransformFrameView` の `pivot`**：1枚のとき `frame.pivot` の写しを返す（呼ぶ側が書き換えても外枠の控えに影響しない）。
* **タスク4：複数の拡大縮小の `keepAspect`**：`resolvePartScaleDrag` は複数のとき引数の `keepAspect` を見ず常に真で `computeBoundsScale` を呼ぶ（設計4のとおり）。
* **タスク4：1枚の拡大縮小の `previous`**：`computeBoundsScale` の `previous` は収めた後の符号つきの倍率（`applied`）。複数の `applied` は `{σx·m, σy·m}`。
* **タスク4：位置の `-0`**：`buildChangedValues` が `x`・`y` に `+ 0` を足して `-0` を0にする（`rotatePointByDegrees` 経由の位置が `-0` になりうるため）。
* **`previewPartTransform` の `changes` の意味（タスク6）**：毎回「引き始めの並び」へ当て直すので、`changes` は押した時点の値から求めた後の値（`resolvePartScaleDrag`・`resolvePartRotationDrag` の結果）をそのまま渡す。前の `preview` の結果から求め直した値を渡すと二重に掛かる。
* **タスク7：外枠の上のホバーと押したときの順**：カーソルがハンドル・回転の範囲の上にあるとき、ホバー（`setHoveredId`）は出さず、押したら起きることは `scaleSelection`・`rotateSelection`（押したときと同じ順）。外枠はキャンバス移動のツール・ドラッグ中は出ない（`collectPartTransformFrame` が `null`）。
* **タスク7：変形のドラッグ中の `mouseleave`**：`#handleMouseLeave` は `#pointerPress` を捨てるだけでドラッグは続く（今の動かすドラッグと同じ）。
* **タスク7：目視で確かめたい点**：傾いたパーツ・複数のパーツのハンドル／角の外側のドラッグ、`Esc` で引き始めに戻る、ツール切り替え・フォーカスが外れたときに戻る、カーソルの向き（傾いた枠で矢印・回転の絵の向きが合うか）。外枠はタスク8まで描かれない。
* **タスク10：欄の規則の判断**：混在の判定は生の値の厳密な一致（倍率は `比×100` どうし）。`disabled`（欄全体が押せない）は設計に名前が無いので、0枚のとき真の項目として足した。`resolvePartFieldInput` の結果は、変わらないパーツも含めた全パーツ分の並び（1枚でも変わるなら返し、全部同じなら `null`）。タスク11・12の部品・配線はこの表示の内容の形（`PartFieldView`）に合わせる。
* **タスク8：目視で確かめたい点**：1枚（傾き・反転・倍率違い）の傾いた外枠とハンドル、元のキャンバスの原点の位置の十字と丸の印、複数を回している間の外枠（押した時点の枠が回る）、キャンバス移動のツールで外枠と印が消えること、印のパーツ（ハンドル無し・角の外側だけ回転）。中心の印の大きさ（半長6px・半径3px）は設計に数値の指定が無いため決めた値で、見た目を見て調整してよい。変形の外枠は `#renderCanvas` のたびに求め直す（保存しない）。
* **タスク11：部品の形**：`render` が受ける表示の内容は `PartFieldView` と同じ形（`PartFieldGroupView` として二重定義）。`view.disabled` は欄と鍵に、`view.flipDisabled` は反転2つに当てる。`onFieldChange` の戻り値が `false` のときだけ書き戻す（`undefined` は受理扱い。配線は受理の可否を真偽で返すこと）。欄の名前・反転の軸の文字列は `PART_FIELD`・`PART_FLIP_AXIS` と揃えること。
* **タスク11：目視で確かめたい点**：まとまりが `hidden` の初期状態になっていない（タスク12で `setVisible` を呼ぶまでは常に出る）、混在の `placeholder`、欄の幅の収まり（既存の `.toolbar-group` のスタイルのまま）。部品は配線されるまでどこからも生成されない。
* **目視で確かめたい点（タスク7の監査のメモ）：動かさずに外枠を押して離したとき**：選択のツールで外枠のハンドル・回転の範囲を、動かさずに押して離すと、離した後のクリックが空白のクリックとして扱われ、選択が全部外れるおそれがある（`CharacterInputTracker` の `#handleClick` は当たりだけで選択を決め、変形のドラッグは閾値以内なら click を抑止しない）。ベクターエディタと同じ扱いかはテストプレイで確かめる。コードは直していない。
* **タスク12：判断と目視で確かめたい点**：選んでいるパーツの取り出しは `CharacterPartSelectRules.pickSelectedParts`（`core/` の規則）を使う。同期は購読のたびに即時（1フレームにまとめない）。ドラッグ中（変形・移動）は `partEditor.onChange` の通知で欄が追従する。欄の確定が `applyTransformValues` で変わらない（`false`）ときは書き戻す。目視：欄の値が選択・移動・変形・取り消しで追従する、ツールをキャンバス移動にするとまとまりが隠れる、鍵のボタンの押下状態、混在の表示、反転のボタンの無効。
* **通しの監査の修正（軽微3件）**：`computePartTransform` の JSDoc を「値の種類を足すときの書き足す所の一覧」に書き換え、`readPartTransformValues` を export して `CharacterPartFieldRules` の `copyValues` を無くし（振る舞いは同じ）、タスク13の欄の `.js` の数を21から20に直した。
