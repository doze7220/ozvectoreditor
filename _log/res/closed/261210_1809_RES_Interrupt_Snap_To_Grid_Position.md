# RES: 作業計画・作業レポート (Interrupt) : スナップを座標で丸める（図形・点を動かすときも、移動量ではなく座標をグリッドに乗せる）
* 参照元REQ: `./_log/req/261210_1655_REQ_Interrupt_Snap_To_Grid_Position.md`

## 1. 作業目的
スナップ（ステータスバーの🧲。1px またはグリッド10pxへの丸め）は今、点を打つときは座標を丸め、動かすときは押した位置からの移動量を丸めている。このため、グリッドからずれた図形・点はずれたまま動き、グリッドに乗せ直せない。本作業では、スナップがONの間、
*   頂点のハンドルを引くと、引いている点（押した点）がグリッドに乗る（ほかの選んだ点は押した点と同じ量だけ動く）、
*   図形の本体を引くと（`Alt`＋ドラッグの複製も）、位置の欄の基準点（線の太さを含まない外枠の上の、9か所のうち選んでいるもの）がグリッドに乗る、
*   本体ドラッグ中の `Shift` は、横・縦なら動かす軸だけ基準点を乗せ（もう一方は動かさない）、斜め45°なら今のまま両軸を同じ量（刻みの倍数）だけ動かす、

ようにする。`Ctrl` の間・スナップOFFでは丸めない、吸い付いた先を優先する、単位、ステータスバーの座標の表示、その他の操作（点を打つ位置・線を引く途中の `Shift`・ヒゲの先・グラデーション・拡大縮小・回転・下絵・矢印キー・数値の欄・貼り付けのずらし量）のふるまいは変えない。

## 2. アーキテクチャ設計
### 要件1: 頂点のハンドルを引くとき、引いている点がグリッドに乗る
*   `InputTracker#applyLeftDragUpdate` の `DRAGGING_HANDLE` の枝（末尾）で、吸い付かなかったときの押した点（アンカー）の行き先を、今の `roundPointFromOriginToUnit(#unitSnapHandleOrigin, カーソル, 刻み)` から **`roundPointToUnit(カーソル, 刻み)`** に替える。刻みは今どおり `resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), suppressed)`（`suppressed` は `hasCtrlModifier(event)`）。
    *   `#unitSnapHandleOrigin` が `null`（位置が得られない退避。通常は通らない）のときも丸める（丸めに押下時の位置が要らなくなったため。`null` の影響は「ほかの頂点の移動量が0になる」ことだけになる）。つまり `else if (this.#unitSnapHandleOrigin)` を `else` にする。
    *   吸い付いた（`snap` が真）ときは今どおり `target = snap`（丸めない）。
    *   `buildVertexDragUpdates(this.#vertexDragOrigins, anchor, target, this.#unitSnapHandleOrigin)` の呼び方は変えない（アンカーには行き先そのもの、ほかの頂点には「行き先 − 押下時のアンカーの位置」を足す。ほかの頂点はグリッドに乗るとは限らない）。`VertexDragRules` は変えない。
*   `#unitSnapHandleOrigin`（名前は変えない）は「ほかの頂点の移動量の基準（押下時のアンカーの位置）」として残す。JSDoc を今の役割に直す。
*   `UnitSnapRules.roundPointFromOriginToUnit` は呼び出し元が `InputTracker` のこの1か所だけなので、呼び出しを替えると同時に関数とそのテストを消す（使われない公開関数を残さない）。

### 要件2: 図形の本体を引くとき、外枠の基準点がグリッドに乗る
*   **基準点の控え（押下時に1回）**：`InputTracker` に作業用フィールド `#unitSnapMoveReference`（`{x, y}|null`）を足す。`#beginLeftDrag` で `MOVING_SELECTION` を開始できたとき（`#moveOrigin` を設定する所）に、注入の `this.#inputAssist.getSelectionFrameBounds()` で外枠を得て、`null` でなければ `ReferencePointRules.resolveReferencePointPosition(外枠, this.#inputAssist.getReferencePoint())` の結果を控える。外枠が `null` なら `null`。`MOVING_SELECTION` 以外の押下では `null`。`#finishLeftDrag` で `null` に戻す（寿命は `#moveOrigin` と同じ）。
    *   押下時の1回にする理由：動かしている途中は外枠も動くため、追従のたびに照会すると基準点が逃げる。
    *   外枠は位置の欄と同じもの（`main.js` の注入の実体が `shapeExtentReader.getSelectedGeometryBounds()`＝選んでいる変えられる図形の線を含まない外枠。位置の欄 `PositionInputEditor#resolveTargetAndBounds` も同じ照会と `resolveReferencePointPosition` を使う）。`getReferencePoint` の注入の実体も位置の欄と同じ `transformInputSettings.getReferencePoint()`。**`main.js` の注入のコードは変えない**（コメントだけ直す。要件5）。
    *   `Alt`＋ドラッグの複製は、閾値超過時に `duplicateInPlaceWithinEdit()`（同じ位置への複製）で複製を作り、以後は複製を動かす。複製は元と同じ位置にあるので、押下時に元から求めた基準点がそのまま複製の基準点になる（追加の処理は要らない）。
    *   `InputTracker` はスナップの設定・基準点の設定を持たない（注入の照会を呼び、ドラッグの進行に要る位置だけを控える）。
*   **丸めの計算（状態を持たない関数）**：`UnitSnapRules` に次の関数を足す（`node --test` で確かめる）。
    ```js
    export function roundMoveDeltaAtReferenceToUnit(reference, delta, constrained, step)
    // reference: {x, y}|null  押下時に控えた外枠の基準点（外枠が得られないときnull）
    // delta: {dx, dy}         押した位置からの移動量（constrained が真なら MoveDirectionRules.constrainMoveDirection の結果）
    // constrained: boolean    Shift で向きを限定したか
    // step: number|null       刻み（resolveUnitSnapStep の結果）
    // 戻り値: {dx, dy}         目標の移動量（新しいオブジェクト）
    ```
    *   判定の順（JSDoc にこの表を書く）：
        1. 刻みが丸めに使えない値（`isRoundingStep` が偽。`null`＝スナップOFF・`Ctrl` の間を含む）：`{ dx: delta.dx, dy: delta.dy }`（丸めない。入力のまま）。
        2. `reference` が `null`（外枠が得られない退避。通常は通らない）：`constrained` なら `roundConstrainedDeltaToUnit(delta, step)`、そうでなければ `roundDeltaToUnit(delta, step)`（今の「移動量の丸め」）。
        3. `constrained` が偽：`p = roundPointToUnit({ x: reference.x + delta.dx, y: reference.y + delta.dy }, step)` として `{ dx: p.x − reference.x, dy: p.y − reference.y }`（両軸とも基準点が刻みの目に乗る）。
        4. `constrained` が真：
            *   `dx`・`dy` とも0：`{ dx: 0, dy: 0 }`。
            *   横（`dy === 0`）：3と同じ `p` を求め、`{ dx: p.x − reference.x, dy: 0 }`（動かす軸だけ乗せ、もう一方は動かさない）。
            *   縦（`dx === 0`）：同様に `{ dx: 0, dy: p.y − reference.y }`。
            *   それ以外（斜め）：`roundConstrainedDeltaToUnit(delta, step)`（両軸を同じ量だけ動かし、その量は刻みの倍数。基準点が目の上になければずれたまま動く。線を引く途中の `Shift` と同じ考え方）。
    *   丸めの式は既存の `roundPointToUnit`・`roundDeltaToUnit`・`roundConstrainedDeltaToUnit` を呼び、新しく書かない。結果に `-0` を含めない（1の丸めない場合は入力のまま）。引数を書き換えない。`import` は足さない（`MoveDirectionRules`・`ReferencePointRules` を import しない。入力の形だけを前提にする）。
    *   浮動小数：`reference + 結果` は `p` と厳密に一致しないことがある（`1e-15` 程度。位置の欄の表示は小数第1位なので見た目には出ない）ことを JSDoc に書く。
*   **`InputTracker#resolveMoveDelta`** を次の形にする（押した位置からの移動量を加工する唯一の箇所のまま）：
    ```js
    const step = resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), hasCtrlModifier(event));
    const constrained = Boolean(event.shiftKey);
    const delta = constrained ? constrainMoveDirection(rawDelta.dx, rawDelta.dy) : rawDelta;
    return roundMoveDeltaAtReferenceToUnit(this.#unitSnapMoveReference, delta, constrained, step);
    ```
    戻り値の意味（押した位置からの目標の移動量）は今と同じなので、`#applyLeftDragUpdate` の `MOVING_SELECTION` の枝（`#appliedMoveDelta` との差分で `moveShapes` を呼ぶ）は変えない。
*   `InputTracker` の import：`./ReferencePointRules.js` から `resolveReferencePointPosition` を足す（`core/` の処理が `core/` の状態を持たない規則を import する向き。開発資料1章の表 `js/core/ -> js/core/` と「`core/` 内の import の向き」の範囲内）。`./UnitSnapRules.js` からは `roundDeltaToUnit`・`roundConstrainedDeltaToUnit`（要件2で使わなくなる）と `roundPointFromOriginToUnit`（要件1で消す）を外し、`roundMoveDeltaAtReferenceToUnit` を足す。`roundPointToUnit`・`roundConstrainedPointFromOriginToUnit`・`resolveUnitSnapStep` は残る。

### 要件3: 本体ドラッグ中の `Shift`
*   要件2の関数の判定4で満たす（横・縦は動かす軸だけ基準点を目に乗せ、斜めは今のまま）。`Shift` の読み方（追従のたびのイベントの `shiftKey`。途中で離すとカーソルの位置へ戻り、押すとその時点から限定）は変えない。

### 要件4: 変えないこと（確認）
*   `Ctrl` の間・スナップOFF：`resolveUnitSnapStep` が `null` を返し、新しい関数の判定1・`roundPointToUnit` の丸めない枝で丸めない（今と同じ）。
*   `UnitSnapRules` の既存の関数のうち残すもの（`resolveUnitSnapStep`・`roundPointToUnit`・`roundDeltaToUnit`・`roundConstrainedDeltaToUnit`・`roundConstrainedPointFromOriginToUnit`）の中身は変えない（JSDoc の「使う側」だけ直す）。点を打つ位置・線を引く途中の `Shift`・ヒゲの先（`BezierHandleRules`）・グラデーション（`GradientToolRules`）・拡大縮小（`ScaleHandleRules`）・ステータスバーの座標の表示（`DisplayWiring`）の結果は変わらない。
*   作業データ・履歴：`moveShapes`・`updateVertices` の呼び方、`beginEdit`／`commitEdit` の位置は変えない（1回の引きで1件のまま）。`DocumentSerializer`・`HistoryManager`・`VectorModel` に触れない。

### 要件5: コメントの直し
*   「動かすときは移動量を丸める」「頂点のハンドルの移動量を丸める基準」を前提にしたコメントを今の形に直す。コードを変えないファイル：`js/wiring/DisplayWiring.js`（`#syncCursorReadout` の JSDoc）、`js/shapes/Rect.js`（クラスの JSDoc の契約のメソッドの用途）、`js/shapes/Line.js`（`getHandlePosition` の JSDoc）、`js/core/UnitSnapSettings.js`（先頭の責務定義）、`js/main.js`（`InputTracker` への注入の前のコメントのうち外枠の照会・基準点の照会の2か所）。
*   スナップの言い回しは「座標（`Shift` で向きを限定して動かすときなどは移動量）を刻みの倍数へ丸めること」にそろえる（`UnitSnapRules`・`UnitSnapSettings` の先頭、`InputAssist` の `getUnitSnapStep` の typedef）。移動量の丸めは `Shift` の斜め・線を引く途中の `Shift`・ヒゲの `Shift`・外枠が得られない退避に残るため、「移動量」の語は消さない。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/core/` - 横断的な処理（`InputTracker`）・状態を持たない規則（`UnitSnapRules`）・状態を持つ設定（`UnitSnapSettings`。コメントだけ）
    *   `./test/core/` - `UnitSnapRules` のテスト
    *   `./js/shapes/` - 図形クラス `Rect`・`Line`（コメントだけ）
    *   `./js/wiring/` - `DisplayWiring`（コメントだけ）
    *   `./js/main.js` - 入口スクリプト（コメントだけ）
*   **関連する論理クラス**: `InputTracker`（本体ドラッグ・頂点のハンドルのドラッグの解釈）、`UnitSnapRules`（丸めの規則。関数1つを足し、1つを消す）、`ReferencePointRules`（`resolveReferencePointPosition`。読むだけ・呼ぶだけ）、`MoveDirectionRules`（`constrainMoveDirection`。読むだけ・呼ぶだけ）、`VertexDragRules`（`buildVertexDragUpdates`。読むだけ・呼ぶだけ）、`PositionInputEditor`（位置の欄の基準点の求め方の確認。読むだけ）。

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**
    *   `core/`：横断的な処理（入力→状態→描画の複数層にまたがるもの）・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品
    *   `shapes/`：図形種別ごとのデータ保持・描画・当たり判定・図形データとの相互変換。（本作業はコメントだけ）
    *   `wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たず、core/ の規則と部品…へ渡すだけ。（本作業はコメントだけ）
    *   import してよい向き：表の行 `js/core/       -> js/core/`。「`core/` 内の import の向きは次だけ。処理・レンダラー・小さな部品・状態を持つクラスが状態を持たない規則の関数を import する向き／…／規則の関数が別の規則の関数を import する向き…。逆向き（規則が状態を持つクラスを import する）は無い。」→ 本作業：`InputTracker`（処理）が `ReferencePointRules`（規則）を import する。`UnitSnapRules` は import を持たないまま。
*   **責務の持ち主（同2章）**
    *   履歴の積み方 → `js/core/HistoryManager.js` の `beginEdit`・`commitEdit` だけ
        *   → 本作業：触れない（`InputTracker` の `beginEdit`／`commitEdit` を呼ぶ位置も変えない）。
*   **ソースの引き方（同3章）**
    *   用語の使い分け：「**スナップ**：座標・移動量の丸め。識別子は `UnitSnap`・`unitSnap`・`unit-snap`・`UNIT_SNAP` を含み、丸めの関数は `round…ToUnit`。」「**吸い付くだけ**：…`UnitSnap` 系とは名前で区別する。」→ 本作業：新しい関数 `roundMoveDeltaAtReferenceToUnit`、新しいフィールド `#unitSnapMoveReference`。
    *   自動テスト：`test/` の中は `js/` の構成に合わせる。先頭行に単一責務の JSDoc（3行以内）、補助関数にも JSDoc。`node:test`・`node:assert/strict` だけを使う。対象は相対パスで import し、公開 API だけを通す。テストのためにソースを変えない。判定・規則を変えたらテストも直す。`js/core/InputTracker.js` にはテストを置かない（操作は発注者のテストプレイで確かめる）。
*   **関連するファイルの先頭の責務定義（要約。原文は各ファイルの先頭）**
    *   `js/core/UnitSnapRules.js`：スナップ（座標・移動量を刻みの倍数へ丸めること。端点への吸い付きとは別）の規則を状態を持たない関数として提供する。引数を書き換えず新しいオブジェクトを返す。importなし・DOMなし（図形・VectorModel・表示倍率・修飾キーを知らない）。単位の値はここに書かず `UnitSnapSettings` の `UNIT_SNAP_STEPS` が唯一の定義箇所。
    *   `js/core/InputTracker.js`：ユーザー入力（…本体ドラッグ・ハンドルドラッグ・頂点の複数選択とまとめ移動…）の解釈と Model・ビュー変換への反映（修飾キーの読み取りは、規則の関数へ渡すこと…にだけ使う）。クラスの JSDoc：移動方向の限定は `MoveDirectionRules`、丸めは `UnitSnapRules` の関数へ渡すだけで本クラスは持たない。
    *   `js/core/ReferencePointRules.js`：基準点（9か所）の名前の定義と、外枠の上の基準点の位置の唯一の求め方（状態なし）。外枠 `bounds` は引数で、線を含まない外枠は呼び出し側が渡す。
    *   `js/core/MoveDirectionRules.js`：移動量を横・縦・斜め45°の4本の直線のうち最も近いものへ限定する規則（状態なし・importなし）。
    *   `js/core/VertexDragRules.js`：頂点のまとめ移動で、押した頂点の行き先から動かす頂点すべての座標の組を組み立てる規則（状態なし・importなし。吸い付き・スナップを知らない）。
    *   `js/core/UnitSnapSettings.js`：スナップの設定（ON/OFF・単位）の保持・切り替え・変更通知のみ。importなし。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし。
    *   フォルダの追加・責務の持ち主の追加・移動は無い。新しい import（`InputTracker` → `ReferencePointRules`）は `core/` の処理が `core/` の規則を import する向きで、1章の表（`js/core/ -> js/core/`）と「`core/` 内の import の向き」の文の範囲内（表も文も変わらない）。
    *   3章の用語「スナップ：座標・移動量の丸め」は、移動量の丸めが `Shift` の斜めなどに残るため今の形のまま正しい（直さない）。
    *   このため、REQ の固定タスク（開発資料への反映）は不要とする。各タスクの実行時に影響が判明した場合はこの欄へ追記し、そのときは最終タスクを足す判断を発注者に仰ぐ（懸念事項に書く）。

## 3. タスクリスト
各タスクの終わりで、リポジトリのルートで `node --test` が全件合格（`fail 0`）し、`node tools/check-rules.js` が終了コード0になること（憲法1章）。各タスクの完了時に、そのタスクの詳細作業内容（4章）を記入し、該当タスクを `[x]` にする。コードを直したタスクでは、足した・直した関数・フィールド・typedef の JSDoc に漏れが無いことを確かめる。開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出ると分かったときは、資料本体は直さず『開発資料の更新予定』欄に追記する。

*   [x] タスク1: `UnitSnapRules` に本体ドラッグの丸めの関数を足す（テストつき）
    *   **監査** : あり（新しい規則の関数と判定の場合分け）
    *   **対象ファイル** :
        *   `./js/core/UnitSnapRules.js` :（更新）
        *   `./test/core/UnitSnapRules.test.js` :（更新）
    *   **作業内容** :
        *   `roundMoveDeltaAtReferenceToUnit(reference, delta, constrained, step)` を2章の要件2の判定の順のとおりに足す（`roundConstrainedPointFromOriginToUnit` の後、ファイルの末尾）。JSDoc に判定の表・引数・戻り値・使う側（`InputTracker` の本体ドラッグ。`Alt`＋ドラッグの複製も同じ）・`-0` を含めない・引数を書き換えない・import しない・浮動小数の注意を書く。見出しの記号は既存にならい `(f)` とする。
        *   先頭の責務定義を直す（3行以内のまま）：1行目のスナップの説明を2章の要件5の言い回しにそろえる。3行目の「点を打つ位置・移動量・拡大縮小・座標の表示が同じ規則を使う」を「点を打つ位置・図形や頂点を動かす位置・拡大縮小・座標の表示が同じ規則を使う」の趣旨に直す（単位の値の唯一の定義箇所の記述は残す）。
        *   既存の関数の中身は変えない。JSDoc の「使う側」だけ足す：`roundPointToUnit` に「本体ドラッグの基準点（`roundMoveDeltaAtReferenceToUnit` 経由）」、`roundDeltaToUnit`・`roundConstrainedDeltaToUnit` に「`roundMoveDeltaAtReferenceToUnit`（`roundConstrainedDeltaToUnit` は `Shift` の斜めと外枠が得られない退避、`roundDeltaToUnit` は外枠が得られない退避）」の趣旨。`roundPointFromOriginToUnit` はこのタスクでは消さない（タスク3で消す）。
        *   テスト（`describe('roundMoveDeltaAtReferenceToUnit', …)` を足す。値は浮動小数で厳密に表せるもの（.5・.25 など）を使う）：
            *   限定なし・半端な基準点が目に乗る：`reference {x: 7.5, y: 2.5}`・`delta {dx: 3.2, dy: -1.1}`・刻み1 → `{dx: 3.5, dy: -1.5}`。刻み10：`reference {x: 12, y: 7}`・`delta {dx: 20.4, dy: 1}` → `{dx: 18, dy: 3}`。
            *   限定なし・目の上の基準点では移動量の丸め（`roundDeltaToUnit`）と同じ結果になる。
            *   限定あり・横：`reference {x: 7.5, y: 2.5}`・`delta {dx: 3.2, dy: 0}`・刻み1 → `{dx: 3.5, dy: 0}`（`dy` は0のまま）。縦も同様。
            *   限定あり・斜め：`roundConstrainedDeltaToUnit(delta, step)` と同じ結果（基準点によらない。例：`delta {dx: 2.4, dy: -2.4}`・刻み1 → `{dx: 2, dy: -2}`）。
            *   限定あり・移動量0 → `{dx: 0, dy: 0}`。
            *   `reference` が `null`：限定なしは `roundDeltaToUnit`、限定ありは `roundConstrainedDeltaToUnit` と同じ結果。
            *   丸めない刻み（`null`・`0`・`-1`・`NaN`・`'10'`）：`delta` と同じ値の新しいオブジェクト（基準点・限定の有無によらない）。
            *   結果に `-0` を含めない（例：`reference {x: -3, y: -3}`・`delta {dx: 0.2, dy: 0.2}`・刻み1・限定なし → 両方 `Object.is(…, 0)`）。
            *   引数を書き換えない・同じ入力に同じ結果。
        *   先頭の責務定義（テストファイルの1行目付近）が対象の説明として古くならないか確かめる（必要なら言い回しをそろえる）。

*   [x] タスク2: 本体ドラッグで外枠の基準点をグリッドに乗せる（`InputTracker`）
    *   **監査** : あり（入力の解釈のロジックの変更・ファイルをまたぐ注入の使い方の変更）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
    *   **作業内容** :
        *   import：`./ReferencePointRules.js` から `resolveReferencePointPosition` を足す。`./UnitSnapRules.js` の import から `roundDeltaToUnit`・`roundConstrainedDeltaToUnit` を外し、`roundMoveDeltaAtReferenceToUnit` を足す（`roundPointFromOriginToUnit` はタスク3で外す）。
        *   作業用フィールド `#unitSnapMoveReference = null` を `#appliedMoveDelta` の後に足す。JSDoc：本体ドラッグ（`MOVING_SELECTION`）の押下時に、注入の `getSelectionFrameBounds()` の外枠と `getReferencePoint()` の基準点の名前から `ReferencePointRules.resolveReferencePointPosition` で求めた基準点の位置（ワールド座標）。スナップで目に乗せる点で、押下時の1回だけ求める（動かしている途中は外枠も動くため追従では求め直さない）。外枠が `null` なら `null`（移動量の丸めで動かす退避）。寿命は `#moveOrigin` と同じ。作業データ・履歴・保存先に入れない。`@type {{x: number, y: number}|null}`。
        *   `#beginLeftDrag`：`#moveOrigin`・`#appliedMoveDelta` を設定する所で、`isMoving` なら外枠を照会して基準点を求めて `#unitSnapMoveReference` に入れ、そうでなければ `null`（2章の要件2）。JSDoc の「MOVING_SELECTIONなら押下点#moveOriginと反映済みの移動量#appliedMoveDelta…」に基準点の控えを書き足す。`nextState` の `@param` の「#moveOrigin等はnullのまま」の記述と矛盾しないか確かめる。
        *   `#finishLeftDrag`：`#unitSnapMoveReference = null` を足し、JSDoc の作業用フィールドの列挙に足す。`#duplicateOnMove` の JSDoc の「移動量の作業用フィールド（#moveOrigin・#appliedMoveDelta）」にも足す。
        *   `#resolveMoveDelta` を2章の要件2の形に直し、JSDoc を直す（順序：移動量 → `Shift` なら `constrainMoveDirection` で限定 → `UnitSnapRules.roundMoveDeltaAtReferenceToUnit` で、押下時に控えた基準点が目に乗るように丸める。横・縦の限定では動かす軸だけ乗せ、斜めは両軸を同じ量（刻みの倍数）。基準点が無いときは移動量の丸め。戻り値は今と同じ「押した位置からの目標の移動量」。`Ctrl` の間は丸めない、`Shift` の読み方は今のまま）。
        *   `#applyLeftDragUpdate` の JSDoc の `MOVING_SELECTION` の段落は、`#resolveMoveDelta` が基準点を目に乗せることが分かる程度に直す（コードは変えない）。
        *   `InputAssist` の typedef：`getUnitSnapStep` のスナップの説明を2章の要件5の言い回しにそろえる。`getSelectionFrameBounds` に「本体ドラッグの押下で1回呼び、`ReferencePointRules.resolveReferencePointPosition` へ渡す（`null` なら本体ドラッグは移動量の丸め）」を足す。`getReferencePoint` の「回転のドラッグの押下（#beginRotateSelection）で1回だけ呼び」を、回転のドラッグの押下と本体ドラッグの押下（#beginLeftDragの`MOVING_SELECTION`）でそれぞれ1回呼び、`RotationRules.computeRotationCenter`・`ReferencePointRules.resolveReferencePointPosition` へ渡す形に直す（拡大縮小は呼ばないことは残す）。
        *   クラスの JSDoc（冒頭の長いコメント）の本体ドラッグの記述（「移動方向の限定はMoveDirectionRules、移動量の丸め（スナップ…）はUnitSnapRulesの関数へ渡すだけ…」「移動量は、押した位置からの移動量（限定・丸めの適用後）と反映済みの移動量の差分で求める」）を、「押下時に外枠の基準点を1回だけ求めて控え、目標の移動量は基準点がスナップの目に乗るように UnitSnapRules の関数で丸める（`Shift` の横・縦は動かす軸だけ、斜めは移動量の丸め）。図形へは目標の移動量と反映済みの移動量の差分を渡す」の趣旨に直す。頂点のハンドルの記述はタスク3で直す。

*   [x] タスク3: 頂点のハンドルを引くとき、引いている点をグリッドに乗せる（`InputTracker`）と、使われなくなる関数の削除
    *   **監査** : あり（入力の解釈のロジックの変更・公開関数の削除）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
        *   `./js/core/UnitSnapRules.js` :（更新）
        *   `./test/core/UnitSnapRules.test.js` :（更新）
    *   **作業内容** :
        *   `#applyLeftDragUpdate` の末尾：吸い付かなかったときの行き先を `roundPointToUnit(target, resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), suppressed))` にし、`else if (this.#unitSnapHandleOrigin)` を `else` にする（2章の要件1）。`buildVertexDragUpdates` の呼び出しは変えない。
        *   import から `roundPointFromOriginToUnit` を外す。
        *   JSDoc を直す：`#applyLeftDragUpdate` の `DRAGGING_HANDLE` の段落（「吸い付かなかったときは、ドラッグを始めた時点のハンドルの位置（#unitSnapHandleOrigin）を基準に…roundPointFromOriginToUnit…」「位置が得られない（#unitSnapHandleOriginがnull）ときは丸めず…」）を、「吸い付かなかったときはカーソル位置をスナップの刻みで丸めた位置（`roundPointToUnit`。`Ctrl` の間・スナップOFFでは丸めずカーソル位置）を押した点の座標にする。#unitSnapHandleOrigin が null（通常は通らない退避）のときは、ほかの頂点の移動量が0になり、押した点だけが動く」の趣旨に。`#unitSnapHandleOrigin` のフィールドの JSDoc（「スナップの丸めの基準で、『この位置＋丸めた移動量』を頂点の目標にする」「nullのときは頂点のハンドルを丸めない…」）を、「ほかの選んだ頂点を押した点と同じ量だけ動かすための、押した点の移動量の基準（`buildVertexDragUpdates` の `anchorOrigin`）。null のときはほかの頂点の移動量が0」の趣旨に（名前は変えない）。`#beginLeftDrag` の JSDoc の `#unitSnapHandleOrigin` の説明が今の役割と食い違えば直す。クラスの JSDoc の頂点のハンドルのドラッグの段落（「追従のたびにUnitSnapRulesの関数で、押下時のハンドル位置…に丸めた移動量を足した位置を、押したハンドル（アンカー）の目標にする」）を「吸い付かなかったときはカーソル位置を UnitSnapRules の関数で丸めた位置を押したハンドルの目標にする（`Ctrl` の間は丸めない）。押下時のハンドル位置（図形の getHandlePosition をポリモーフィックに呼んで得る）は、ほかの頂点を同じ量だけ動かす基準」の趣旨に直す。
        *   `UnitSnapRules.roundPointFromOriginToUnit`（`(d)` の関数）を JSDoc ごと消す。消した後、ほかの関数の見出しの記号（`(e)`・`(f)`）は振り直さない（記号の振り直しは指示外の整形）。`roundPointToUnit` の JSDoc の使う側に「頂点のハンドルのドラッグの引いている点（`InputTracker`）」を足す。
        *   `test/core/UnitSnapRules.test.js` から `roundPointFromOriginToUnit` の import と `describe('roundPointFromOriginToUnit', …)` を消す。
        *   `roundPointFromOriginToUnit` を参照する箇所がリポジトリ（`js/`・`test/`・`tools/`）に残っていないことを Grep で確かめる（`_log/` の記録は対象外）。

*   [x] タスク4: コメントだけの直し（図形クラス・座標の表示・スナップの設定・注入）
    *   **監査** : なし（コメント・JSDoc の文言だけ。コードを変えない）
    *   **対象ファイル** :
        *   `./js/shapes/Rect.js` :（更新。コメントだけ）
        *   `./js/shapes/Line.js` :（更新。コメントだけ）
        *   `./js/wiring/DisplayWiring.js` :（更新。コメントだけ）
        *   `./js/core/UnitSnapSettings.js` :（更新。先頭の責務定義だけ）
        *   `./js/main.js` :（更新。コメントだけ）
    *   **作業内容** :
        *   `Rect.js` のクラスの JSDoc の契約のメソッドの用途：「`getHandlePosition`はスナップが頂点のハンドルの移動量を丸めるため」を「`getHandlePosition`は頂点のハンドルのドラッグで、押した点とほかの選んだ頂点の押下時の位置（ほかの頂点を押した点と同じ量だけ動かす基準）を得るため」の趣旨に直す。
        *   `Line.js` の `getHandlePosition` の JSDoc：「呼び出し元の`InputTracker`は、スナップが頂点のハンドルの移動量を丸める基準の位置として…」から「…丸めずカーソル位置を使う）。」までの3行を、「呼び出し元の`InputTracker`は、頂点のハンドルのドラッグで、押した時点の押した点とほかの選んだ頂点の位置を本メソッドで求める（押した点の位置は、ほかの選んだ頂点を同じ量だけ動かす基準）。`hitTestHandle`が返し得るすべての名前は、本メソッドで位置に解決できなければならない（解決できないとほかの選んだ頂点を動かす基準を得られず、ほかの頂点が動かない）。」の趣旨に直す（円・弧の `setVertex` を理由にした括弧書きは、丸めの基準を前提にした説明で、円・弧は頂点のハンドルを持たないため消す）。
        *   `DisplayWiring.js` の `#syncCursorReadout` の JSDoc：「ドラッグ中・吸い付いているときは、表示（カーソル位置を丸めた値）と実際の点（移動量の丸め・ハンドルの元の位置を基準にした格子・吸い付いた点）が一致しないことがある。」を、「ドラッグ中・吸い付いているときは、表示（カーソル位置を丸めた値）と実際の点（本体ドラッグで外枠の基準点を目に乗せた位置・`Shift` で向きを限定した位置・吸い付いた点など）が一致しないことがある（頂点のハンドルを引いている点は、吸い付かなければ表示と同じ）。」の趣旨に直す。
        *   `UnitSnapSettings.js` の先頭の責務定義の1行目のスナップの説明を、2章の要件5の言い回し（「座標（`Shift` で向きを限定して動かすときなどは移動量）を単位の倍数へ丸めること。端点への吸い付きとは別」）にそろえる（3行以内のまま。2行目は変えない）。
        *   `main.js` の `InputTracker` の生成の前のコメントの「外枠のハンドルの照会（実体は…）」に「本体ドラッグの押下で基準点を求める元にも使う」の趣旨を足し、`getReferencePoint` の直前のコメント「回転のドラッグの中心にする基準点の名前の照会」を「回転のドラッグの中心・本体ドラッグでスナップの目に乗せる点にする基準点の名前の照会」の趣旨に直す。注入のコード（`getSelectionFrameBounds`・`getReferencePoint` の実体）は変えない。
        *   直した後、「移動量を丸め」「丸めの基準」「roundPointFromOriginToUnit」を `js/` で Grep し、本作業の前提と食い違う記述が残っていないか確かめる（残っていれば、対象ファイルの範囲内なら直し、範囲外なら懸念事項に書く）。

*   [x] タスク5: JSDoc の記載漏れの確認と作業レポートの完成
    *   **監査** : なし（確認と記録だけ）
    *   **対象ファイル** :
        *   `./_log/res/261210_1809_RES_Interrupt_Snap_To_Grid_Position.md` :（更新）
    *   **作業内容** :
        *   タスク1〜4で足した・直した関数・フィールド・typedef・先頭の責務定義の JSDoc に漏れ・食い違いが無いことを確かめる（`node tools/check-rules.js` と目視）。見つけたときは、そのタスクの対象ファイルの範囲で直し、直したことを記録する。
        *   各タスクの詳細作業内容（4章）がそろっていることを確かめ、『開発資料の更新予定』に追記が要るか確かめる（資料本体は直さない。追記が要るときは懸念事項にも書き、最終タスクを足す判断を発注者に仰ぐ）。
        *   `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）を確かめ、件数を記録する。
        *   発注者のテストプレイで確かめること（REQ の「テストプレイで確かめること」1〜9）を懸念事項に残す。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: `UnitSnapRules` に本体ドラッグの丸めの関数を足す（テストつき）
*   **作業内容** :
    *   `js/core/UnitSnapRules.js`：`roundMoveDeltaAtReferenceToUnit(reference, delta, constrained, step)` を `(f)` として末尾に追加（判定1〜4の表・使う側・-0・浮動小数の注意をJSDocに記載）。先頭の責務定義の言い回しを直し、`roundPointToUnit`・`roundDeltaToUnit`・`roundConstrainedDeltaToUnit` のJSDocに「使う側」を追記（中身は不変）。`roundPointFromOriginToUnit` は残した（タスク3で削除）。
    *   `test/core/UnitSnapRules.test.js`：`describe('roundMoveDeltaAtReferenceToUnit…')` を追加（計画のケースを網羅）。テストファイルの先頭の責務定義は変更不要と判断。
    *   `node --test` 全件合格（fail 0）、`node tools/check-rules.js` 合格。

### タスク2: 本体ドラッグで外枠の基準点をグリッドに乗せる（`InputTracker`）
*   **作業内容** :
    *   `js/core/InputTracker.js`：import を直した（`resolveReferencePointPosition` 追加、`roundDeltaToUnit`・`roundConstrainedDeltaToUnit` を外し `roundMoveDeltaAtReferenceToUnit` 追加。`roundPointFromOriginToUnit` はタスク3まで残す）。
    *   作業用フィールド `#unitSnapMoveReference` を追加。`#beginLeftDrag` で `MOVING_SELECTION` のとき `getSelectionFrameBounds()` と `getReferencePoint()` から1回だけ求めて控え（外枠 `null` なら `null`）、`#finishLeftDrag` で `null` に戻す。
    *   `#resolveMoveDelta` を `constrainMoveDirection` → `roundMoveDeltaAtReferenceToUnit` の形に変更。
    *   JSDoc：クラス冒頭・`#beginLeftDrag`・`#applyLeftDragUpdate`・`#resolveMoveDelta`・`#finishLeftDrag`・`#duplicateOnMove`・`InputAssist` typedef（`getUnitSnapStep`・`getSelectionFrameBounds`・`getReferencePoint`）を直した。頂点のハンドルの記述は未着手（タスク3）。
    *   `node --test` 5895件 fail 0、`node tools/check-rules.js` 終了コード0。

### タスク3: 頂点のハンドルを引くとき、引いている点をグリッドに乗せる（`InputTracker`）と、使われなくなる関数の削除
*   **作業内容** :
    *   `js/core/InputTracker.js`：`#applyLeftDragUpdate` 末尾の吸い付かなかった枝を `else`＋`roundPointToUnit(カーソル, resolveUnitSnapStep(...))` に変更（`buildVertexDragUpdates` 呼び出しは不変）。import から `roundPointFromOriginToUnit` を除去。JSDoc を直した：`#applyLeftDragUpdate`、`#unitSnapHandleOrigin` のフィールド、クラス冒頭の頂点のハンドルの段落。`#beginLeftDrag` の JSDoc は食い違いなしで未変更。
    *   `js/core/UnitSnapRules.js`：`roundPointFromOriginToUnit`（`(d)`）を JSDoc ごと削除（記号は振り直さず）。`roundPointToUnit` の使う側に頂点のハンドルのドラッグを追記。
    *   `test/core/UnitSnapRules.test.js`：該当の import と `describe` を削除。
    *   Grep で `js/`・`test/`・`tools/` に `roundPointFromOriginToUnit` が残っていないことを確認。`node --test` 5890件 fail 0、`node tools/check-rules.js` 終了コード0。

### タスク4: コメントだけの直し（図形クラス・座標の表示・スナップの設定・注入）
*   **作業内容** :
    *   コメントだけを直した（コードは不変）：`js/shapes/Rect.js`（クラスのJSDocの`getHandlePosition`の用途）、`js/shapes/Line.js`（`getHandlePosition`のJSDoc。円・弧の`setVertex`の括弧書きを削除）、`js/wiring/DisplayWiring.js`（`#syncCursorReadout`のJSDoc）、`js/core/UnitSnapSettings.js`（先頭の責務定義1行目。3行のまま）、`js/main.js`（外枠の照会・`getReferencePoint`のコメント。注入のコードは不変）。
    *   Grep（`移動量を丸め`・`丸めの基準`・`roundPointFromOriginToUnit`・`移動量の丸め`）：食い違う記述は`js/`に残っていない（残る「移動量の丸め」は`Shift`の斜め・外枠が得られない退避の正しい記述）。
    *   `node --test`・`node tools/check-rules.js` の結果は下記の実行のとおり。

### タスク5: JSDoc の記載漏れの確認と作業レポートの完成
*   **作業内容** :
    *   タスク1〜4で足した・直した `roundMoveDeltaAtReferenceToUnit`、`#unitSnapMoveReference`、`#unitSnapHandleOrigin`、`#beginLeftDrag`・`#applyLeftDragUpdate`・`#resolveMoveDelta`・`#finishLeftDrag`・`#duplicateOnMove` の JSDoc、`InputAssist` typedef、先頭の責務定義を `node tools/check-rules.js` と Grep で確認した。漏れ・食い違いは見つからず、直しは無し。
    *   各タスクの詳細作業内容（4章）はそろっている。開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定への追記は不要（計画時の「特になし」のまま）。最終タスク（開発資料への反映）は不要。
    *   `node --test`：5890件 pass 5890・fail 0。`node tools/check-rules.js`：違反 0 件（終了コード0）。
    *   発注者のテストプレイ（REQ の1〜9）は懸念事項に残した。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの（計画時）**：
    *   `js/edit/ShapeExtentReader.js` の `getSelectedGeometryBounds`（JSDoc と本体）：`InputTracker` の注入 `getSelectionFrameBounds` の実体が、位置の欄と同じ「選んでいる変えられる図形の線を含まない外枠」かを確かめるため。
    *   `js/edit/ClipboardController.js` の先頭のコメント（`duplicateInPlaceWithinEdit` の説明）：`Alt`＋ドラッグの複製が同じ位置に作られる（押下時に元から求めた基準点がそのまま使える）かを確かめるため。
    *   `js/edit/PositionInputRules.js` の `buildPositionInputView`・`resolvePositionDelta` の JSDoc：位置の欄の表示の丸め（小数第1位）を確かめ、浮動小数の誤差が見た目に出ないかを判断するため。
    *   `js/core/RotationRules.js` の `computeRotationCenter`：回転の中心が `resolveReferencePointPosition` を呼ぶだけであることを確かめるため（本体ドラッグは外枠を直接 `resolveReferencePointPosition` へ渡す。`computeRotationCenter` は外枠のハンドルの `frame` を受けるため使わない）。
    *   `js/core/BezierHandleRules.js`・`js/core/GradientToolRules.js`・`js/core/ScaleHandleRules.js` の `UnitSnapRules` の import と呼び出し（Grep の結果だけ）：残す関数の使う側を確かめ、結果を変えないことを確認するため。
*   **REQ の「図形クラス5つ」**：`js/shapes/` の図形クラスは `Rect`・`Line`・`Ellipse`・`Path` の4つで、`getHandlePosition` の用途として「移動量を丸める」を書いているのは `Rect.js`（クラスの JSDoc）と `Line.js`（`getHandlePosition` の JSDoc）の2つだけだった。`Ellipse.js`・`Path.js` には該当の記述が無いため、対象ファイルに含めない。
*   **`main.js` を対象に足した**：REQ では「読むだけの見込み」だったが、注入の前のコメント（`getReferencePoint` を「回転のドラッグの中心にする」照会と説明している）が本作業で実態と食い違うため、コメントだけを直す対象に足した（注入のコードは変えない）。
*   **頂点のハンドルの退避の変化**：`#unitSnapHandleOrigin` が `null`（押した点の位置が得られない。通常は通らない）のとき、今は丸めずカーソル位置だが、本作業後は丸める（丸めに押下時の位置が要らなくなったため）。ほかの頂点の移動量が0になることは今と同じ。
*   **`Alt`＋ドラッグで、選択に隠れている・ロックされている図形が混ざるとき**：基準点は押下時の「選んでいる変えられる図形」の外枠から求める。複製の後に動かすのも「選んでいる変えられる図形」（複製）で、複製は同じ位置に作られるため通常は一致する見込みだが、複製で変えられる・変えられないの別が元と変わる場合は外枠がずれ得る（実装時に気づいたら記録する）。
*   **浮動小数**：基準点が半端な値のとき、動かした後の基準点は刻みの倍数から `1e-15` 程度ずれ得る（`reference + (p − reference)` と `moveShapes` の差分の積み重ね）。位置の欄は小数第1位で表示するため見た目には出ない見込み。
*   **発注者のテストプレイで確かめること**：REQ の「テストプレイで確かめること」1〜9（`InputTracker` の操作は `node --test` で確かめられない）。準備：スナップOFFで半端な位置に四角と線を描いてからONにする（単位1px）。
    1.  頂点の選択（`A`）で隅・頂点を引くと、ステータスバーの座標どおりの整数の位置に点が来る（半端だった点も）。
    2.  頂点を2つ選んで片方を引くと、引いた点が整数に乗り、もう片方は同じ量だけ動く。
    3.  `V` で四角の本体を引いて離すと位置の欄の X・Y が整数（基準点は初期の中心）。基準点を左上に替えて引くと左上が整数に乗る。
    4.  図形を2つ選んで引くと2つ全体の外枠の基準点が乗る。`Alt`＋ドラッグの複製も、複製側の位置の欄が整数になる（隠れた・ロックされた図形が混ざる場合の外枠のずれにも注意）。
    5.  `Shift` で横に引くと横だけ動き X が整数・Y は不変。斜めは45°で動く。
    6.  単位10で基準点・引いた点が10の倍数に乗る。`Ctrl` の間・スナップOFFでは丸めない。
    7.  線の端点をほかの線の端点の近くへ引くと今どおり吸い付く。
    8.  点を打つ位置・ヒゲの先・外枠での拡大縮小・矢印キーは変わらない。
    9.  引いた後の `Ctrl`+`Z` で1回で元に戻る。
