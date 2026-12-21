# RES: 作業計画・作業レポート (Phase 20-02) : アンカーを直す
* 参照元REQ: `./_log/req/261221_1351_REQ_Phase20-02_Edit_Anchors.md`

## 1. 作業目的
キャラクターエディタで、前の作業で置いたアンカーを選び（1つだけ。パーツとは同時に選ばない）、位置を動かし（引く・矢印キー）、向きを変え（矢印の先を引く）、オプションバーの欄（全体・相対のX・Y・角度）で数を入れ、一覧で名前を付け、親のリンクの端を引いて親を付け直し、複製し、消せるようにする。どの変更も取り消しの1件で、選択は保存・履歴の中身に入らない（取り消し・やり直しで前・後の選択に戻る）。あわせて、「親が今のパーツに無いアンカーは原点の子として扱う」の判定を `CharacterAnchorRules` の1か所にそろえ、名前の決まりを次の作業（書き出し・読み込み）でも使える状態を持たない関数として置く。

## 2. アーキテクチャ設計

### 設計0：アンカーの選択の持ち方（REQ 作業手順2の「最初に書くこと」）
*   **持ち主**：パーツの選択の持ち主 `js/core/CharacterPartSelection.js` を広げる（別のクラスにしない）。理由：「パーツとアンカーを同時に選ばない」を1つの状態の中で守れる（別にすると、パーツを選ぶすべての所（クリック・範囲選択・一覧・すべて選択・選択の反転・置く・複製・取り消し）でもう片方を外す呼び出しが散らばる）。画面・一覧・欄・メニュー・入力・手順は今も同じ1つを注入で受けているので、注入の線を増やさない。
*   **持つ値**（保存・キャラクターの中身・履歴の中身に入れない。何も import しない形のまま）：
    *   `#selectedCharacterAnchorId: string|null`（選んでいるアンカー。1つだけ）。
    *   `#hoveredCharacterAnchorId: string|null`（カーソルを置いたアンカー）。
    *   一覧の `Shift` の起点（`#anchorId`・`getAnchorId`・`setAnchorId`）は今のまま（パーツの行の起点。キャラクターのアンカーとは別。新しい名前は `getAnchor…`・`anchorId` の形を使わない）。
*   **口**（どれも変わったときだけ1回通知）：
    *   `getSelectedCharacterAnchorId()`・`isCharacterAnchorSelected(id)`。
    *   `setSelectedCharacterAnchorId(id)`：`id` が文字列なら、そのアンカーを選び、パーツの選択（`#selectedIds`）を空にする。`null` ならアンカーの選択を外すだけ。
    *   `setSelectedIds(ids)`（今の口）：パーツを選ぶ口なので、呼ぶとアンカーの選択も外す（`ids` が空でも外す。空いている所のクリック・範囲選択の0件・すべて選択の0件でもアンカーが外れる）。「変わったか」の比べに `#selectedCharacterAnchorId` を含める。
    *   `getHoveredCharacterAnchorId()`・`setHoveredCharacterAnchorId(id)`。
    *   `reset()`：新しい2つも空にする。
*   **同時に選ばれないことを守る所**：`CharacterPartSelection` の `setSelectedIds`・`setSelectedCharacterAnchorId` の2つだけ（クラスの JSDoc に決まりと理由を書く）。呼ぶ側は外す処理を書かない。
*   **取り消しのスナップショットへの写し方**：`CharacterPartEditor.capture()` が `{document, selectedIds, selectedCharacterAnchorId}`（`selection.getSelectedCharacterAnchorId()` の写し）を返し、`restore()` が中身を戻した後、`selectedCharacterAnchorId` が文字列で、戻した中身の `anchors` にその識別子があれば `setSelectedCharacterAnchorId(id)`、そうでなければ今までどおり `setSelectedIds(今あるパーツだけ)`。写す・戻すのは今までどおり `capture`・`restore` だけ（開発資料の「責務の持ち主」の行を広げる）。
*   選択の変化は今までどおり保存にも履歴にも入らない（`setSelected…` を呼ぶだけ）。アンカーの変更は `CharacterPartEditor.commitCharacterAnchors` の `beginEdit` → 中身の更新 → 選択の更新 → `commitEdit` の順なので、取り消すとその変更の前、やり直すと後に選んでいたアンカーが選ばれる。

### 設計1：選択のツールで押したときの判定の順と、操作ごとの値の求め方（REQ 作業手順2の「次に書くこと」）

#### (1) 押したときの判定の順（アンカーの中の1〜3は `core/CharacterAnchorHitRules.hitTestCharacterAnchors`、アンカーとパーツの間の順は `core/CharacterPartSelectRules.resolveCharacterSelectPressAction`。`CharacterInputTracker` の `#handlePartPress` は当たりを集めてこの関数へ渡し、結果の種類で振り分けるだけ）
1.  選んでいるアンカーの矢印の先（`kind: 'arrow'`）。
2.  選んでいるアンカーの親のリンクの親の側の端（`kind: 'link'`。`displayState.isCharacterAnchorLinksVisible()` が偽なら調べない）。
3.  アンカーの印（`kind: 'mark'`。どのアンカーも。並びの後ろ＝後に置いた物から調べ、最初に当たった物）。
4.  ここまでで当たらなければ、今までの順（パーツの外枠のハンドル → 回転の範囲 → パーツの本体 → 空いている所。`resolvePartPressAction` のまま）。
*   アンカーとパーツの間の順（1〜3 が 4 より先）は、`resolveCharacterSelectPressAction({characterAnchorHit, frameHit, hit, isSelected, additive})`（`CharacterPartSelectRules`。状態なし。import を足さない＝アンカーの当たりは `hitTestCharacterAnchors` の結果を、外枠の当たりは今と同じく `hitTestPartTransformFrame` の結果をそのまま受ける）が決める：`characterAnchorHit` が `null` でなければ `{type: 'characterAnchor', characterAnchorHit}`（外枠・パーツ・`Shift` は見ない）、そうでなければ `resolvePartPressAction(hit, isSelected, additive, frameHit)` の結果をそのまま返す。`node --test` でこの順（アンカーの当たりがあれば外枠のハンドル・回転の範囲・パーツの本体・空いている所より先、無ければ今の結果と同じ）を確かめる。
*   印・矢印の先・親のリンクの端の位置は `CharacterAnchorRules.listCharacterAnchorMarks`（キャラ全体の値と親のリンクの先）から求める。矢印の先は `resolveCharacterAnchorArrowTip(mark, viewScale) = (mark.x, mark.y) + toCharacterAnchorDirection(mark.angle) · (CHARACTER_ANCHOR_ARROW_LENGTH_PX / viewScale)`（描く側も同じ口を使い、描いた先と当たる先を食い違わせない）。
*   当たりの大きさ（画面の上のpx。表示倍率によらない）：印は中心からの距離 `≤ CHARACTER_ANCHOR_MARK_HIT_PX`（8）、矢印の先・親のリンクの端は `≤ CHARACTER_ANCHOR_HANDLE_HIT_PX`（8）。距離はキャラクターの座標の距離 × `viewScale` で比べる。
*   ホバー（`#updatePointer`）も同じ関数（`resolveCharacterSelectPressAction`）の結果で振り分ける：種類が `'characterAnchor'` なら `setHoveredCharacterAnchorId(当たったアンカー)`・パーツのホバーは `null`・押したら起きることの控え（`#pointerPress`）は `null`（カーソルは `characterAnchorTarget` で決まる）、そうでなければアンカーのホバーを `null` にして今の形（パーツのホバーと `#pointerPress`）へ進む。ホバーでは、外枠に当たったときは今のまま `findPartAt` を呼ばずパーツの当たりを `null` にして規則へ渡す（今の `#updatePointer` の形。外枠のハンドルの上でパーツのホバーを出さない今の振る舞いを変えない）。外枠に当たっても `findPartAt` を呼ぶのは押したとき（`#handlePartPress`）だけ（設計2）。
*   カーソルの場面（持ち主は `CursorSceneRules`）：印＝`characterAnchorMove`（`move`）、矢印の先＝`characterAnchorRotate`（回転の絵。矢印の向きに合わせて回す）、親のリンクの端＝`characterAnchorLink`（`grab`）、親のリンクの端を引いている間＝`characterAnchorLinking`（`grabbing`）。引いている間も同じ場面（回す間は今の向き）。

#### (2) 押したとき
*   印：そのアンカーを選び（`setSelectedCharacterAnchorId`。`Shift`・`Ctrl` を見ない）、引く準備。矢印の先・親のリンクの端：選んでいるアンカーなので選択はそのまま、引く準備。
*   どれも `DragTracker` を閾値 `PART_DRAG_THRESHOLD`（3px）・click の抑止 `'always'` で始める（押した後の click が `#handleClick` の当たりでパーツを選び直し、アンカーの選択を外すのを防ぐ）。ダブルクリックの記録は捨てる。
*   引き始め（閾値を超えた時点）の値：押した時点のアンカーの写し `a0`、押した位置 `pressWorld`、パーツの並び `parts`（アンカーを引く間は変わらない）。

#### (3) 値の式（記号：`P = findCharacterAnchorParentPart(parts, a0.parentId)`（親が無ければ `null`＝原点）、`w0 = resolveCharacterAnchorPose(a0, parts)`（押した時点のキャラ全体の位置・角度）、`toRel(P, pose) = toCharacterAnchorRelativePose(P, pose)`。パーツの変換の式は書き写さず、すべて `CharacterAnchorRules` の口を通す）
*   **引いて動かす**（`resolveCharacterAnchorMoveDrag`）：`d = pointer − pressWorld`、`d' = resolvePartMoveDelta({delta: d, constrained: Shift, reference: (w0.x, w0.y), step: resolveUnitSnapStep(今の刻み, Ctrl)})`（パーツを引くときと同じ関数。`Shift` で横・縦・斜め45°、基準点＝アンカーのキャラ全体の位置を刻みの目に乗せる丸め、`Ctrl` で丸めない）、`w = w0 + d'`、`r = toRel(P, {x: w.x, y: w.y, angle: w0.angle})`。後の値は `{x: r.x, y: r.y, angle: a0.angle}`（親は変えない。向きは位置によらないので相対の角度はそのまま）。`r` が `null` なら `null`（前の値のまま）。
*   **矢印キー・複製のずらし**（`resolveCharacterAnchorOffset({anchor, parts, delta})`）：`w = w0 + delta`（丸めない）、`r = toRel(P, {x: w.x, y: w.y, angle: w0.angle})`、後の値は `{x: r.x, y: r.y, angle: anchor.angle}`。
*   **矢印の先を引いて回す**（`resolveCharacterAnchorRotationDrag`）：`v = pointer − (w0.x, w0.y)`。`v` が (0, 0) なら `null`（前の値のまま）。`θ = toCharacterAnchorAngle(v)`（向きから角度へ戻す口。今の内部の `toAngleDegrees` を export する）。`Shift` なら `s = Math.round(ROTATION_SNAP_STEP · 180 / π)`（`RotationRules` の15°）として `θ = normalizePartRotation(s · Math.round(θ / s))`（キャラ全体の角度を15°の倍数にする）。`r = toRel(P, {x: w0.x, y: w0.y, angle: θ})`、後の値は `{x: a0.x, y: a0.y, angle: r.angle}`（位置は変えない）。押した位置は使わない（矢印がカーソルの方を向く）。
*   **親のリンクの端を引いて付け直す**（`resolveCharacterAnchorRelink({anchor, parts, resolveArt, point, viewScale, tolerancePx})`。離した時点で1回）：
    *   離した所の親：`findPartAt({parts, resolveArt, point, viewScale, tolerancePx})`（`isSelected` を渡さない＝絵がある一番手前。隠したパーツは当たらない）に当たればそのパーツ。当たらず `Math.hypot(point.x, point.y) · viewScale ≤ PART_ORIGIN_SNAP_PX`（`CharacterPartRules`。パーツの原点に合わせる距離と同じ）なら原点。どちらでもなければ `null`（付け直さない）。
    *   新しい親が今の親（`P` の識別子。`P` が `null` なら原点）と同じなら `null`。
    *   `w = resolveCharacterAnchorPose(anchor, parts)`、`r = toRel(新しい親, w)`。`r` が `null` なら `null`。結果は `{parentId: 新しい親の識別子かnull, x: r.x, y: r.y, angle: r.angle}`（`CharacterAnchorPlacement`）。往復で画面の上の位置と向きは変わらない（`toCharacterAnchorWorldPose(新しい親, r)` が `w` に戻る）。
    *   一覧の行は、手順の側で並びの最後へ移す（`listPartRowEntries` は同じ親のアンカーを並びの順に出すので、新しい親のアンカーの行の一番下になる）。
    *   引いている間は、親のリンクの端がカーソルについてくる（`listCharacterAnchorMarks` に `characterAnchorLinkDrag: {characterAnchorId, x, y}` を渡すと、そのアンカーの `linkX`・`linkY` をその点にする）。
*   **欄**（`CharacterAnchorFieldRules.resolveCharacterAnchorFieldInput`）：数は `parsePartFieldNumber`（今の `parseFieldNumber` を export した物。数でない・空は `null`）。
    *   全体X・全体Y：`w = resolveCharacterAnchorPose(anchor, parts)` の該当の成分を入れた値に替え、`r = toRel(P, {x, y, angle: w.angle})`、後の値は `{x: r.x, y: r.y, angle: anchor.angle}`。
    *   全体の角度：`r = toRel(P, {x: w.x, y: w.y, angle: normalizePartRotation(入力)})`、後の値は `{x: anchor.x, y: anchor.y, angle: r.angle}`。
    *   相対X・Y：その値（`+ 0` で `-0` を0に）。相対の角度：`normalizePartRotation(入力)`。
    *   どれも前と同じ値なら `null`（記録しない）。`r` が `null` でも `null`。親は変えない。
    *   表示（`buildCharacterAnchorFieldView`）：全体は `w`、相対は `anchor` の `x`・`y`・`angle` を `formatPartFieldNumber`（小数2桁まで。値は丸めない）で出す。親が原点なら全体と相対は同じ数になる。
*   **複製**：位置は `resolveCharacterAnchorOffset({anchor, parts, delta: {dx: 複製のずらし量, dy: 複製のずらし量}})`（パーツの複製と同じ量 `PASTE_OFFSET_STEP` を画面の右下へ）。親・相対の角度は元のまま（同じ親なので画面の向きも同じ）。

### 設計2：ファイルの分け方と、大きいファイルに足す行

| 中身 | 置き場所 | 理由 |
| --- | --- | --- |
| 親が今のパーツに無いアンカーの判定（`findCharacterAnchorParentPart`）・向きから角度の口（`toCharacterAnchorAngle`）・置くときの親に「選んでいるアンカーの親」・親のリンクを引く間の印 | `js/core/CharacterAnchorRules.js`（更新） | 相対の値とキャラ全体の値の行き来・角度と向きの換算・置くときの親の決まりの持ち主（開発資料2章）。 |
| 名前の決まり（使える文字・長さ・`__proto__`・同じ名前・名前の変更の受け付け・複製の名前・置いたばかりの名前（`edit/CharacterAnchorEditRules` から移す）） | `js/core/CharacterAnchorNameRules.js`（新規） | 次の作業でファイルから読んだ名前の検査に使う。`io/` からは `core/` を import でき、`edit/` へは注入で渡せる（`edit/` に置くと `io/` から使えない）。同じ名前の判定と名前の接頭辞 `anchor` を1か所にするため、置いたばかりの名前もここへ移す（`main.js -> core/` は表の向き。`CharacterAnchorEditor` へは `main.js` が注入する）。 |
| 当たり・掴む所の画面の上の大きさ・矢印の先の位置 | `js/core/CharacterAnchorHitRules.js`（新規） | 入力と描く側が同じ大きさ・同じ先を使う。レンダラーに当たりを持たせない（レンダラーの定数を規則が import する向きを作らない）。 |
| 選択のツールの押下の結果のうち、アンカーとパーツの間の順（`resolveCharacterSelectPressAction`） | `js/core/CharacterPartSelectRules.js`（更新） | パーツの側の順（外枠のハンドル → 回転の範囲 → 本体 → 空いている所）を持つ `resolvePartPressAction` と同じ所に置き、押下の順を1つのファイルで `node --test` で確かめる。外枠の当たりと同じく、アンカーの当たりは結果を受けるだけで import しない（import の列挙は変わらない）。 |
| 引いて動かす・矢印キー・複製のずらし・回す・付け直すの後の値 | `js/core/CharacterAnchorTransformRules.js`（新規） | パーツの `CharacterPartTransformRules` と同じ考え方の、状態を持たない計算。`node --test` で確かめる。 |
| 欄の表示と入力からの後の値 | `js/core/CharacterAnchorFieldRules.js`（新規） | `CharacterPartFieldRules` と同じ置き場所の理由（`edit/ → core/` は「出元だけ」に無いファイルではできない）。 |
| 欄のまとまりの出す・隠す | `js/core/CharacterPartFieldRules.js`（更新。`isPartFieldGroupVisible` に引数・`isCharacterAnchorFieldGroupVisible` を足す） | キャラクターエディタのまとまりの出す・隠すの持ち主（開発資料2章）を1か所のまま保つ。 |
| 一覧・欄・キーの手順（選んで置く・値を直す・引く間の並び・付け直す・名前・複製・消す・矢印キー・名前の知らせ） | `js/edit/CharacterAnchorEditor.js`（更新）・`js/edit/CharacterAnchorEditRules.js`（更新） | 中身へ書くのは `CharacterPartEditor.commitCharacterAnchors` を呼ぶだけ。`core/` の計算は `main.js` から注入で受ける（`CharacterPartEditor` の `releaseCharacterAnchors` と同じ形。import の表を変えない）。 |
| 選択のツールでのアンカーの押下・引く操作（当たり・押した時点の控え・追従・離す・中断・カーソルの材料・親のリンクを引く間の点） | `js/core/CharacterAnchorSelectTool.js`（新規。注入の依存と引く間の控えだけを持つ処理の部品） | `CharacterInputTracker`（1075行）に判定と値の計算・控えを書かない。`CharacterAnchorTool` と同じ形。 |
| 欄のUI部品 | `js/palette/CharacterAnchorFieldGroup.js`（新規） | `CharacterPartTransformGroup` にアンカーの分岐を足さない。 |
| 欄の配線 | `js/wiring/CharacterAnchorFieldWiring.js`（新規） | `CharacterPartFieldWiring` と同じ形の別の配線。 |
| 押したときの場面 | `js/core/CursorSceneRules.js`・`js/core/CursorShapeRules.js`（更新） | 場面の判定・形の表の持ち主。 |

*   `js/core/CharacterInputTracker.js` に足す行（約85行。100行を超えない）と理由。判定・値の計算は持たず、振り分けと注入先の呼び出しだけ：
    *   注入 `characterAnchorSelectTool`（フィールド・引数・既定 `null`・JSDoc。約6行）。
    *   `#handlePartPress` を「当たりを集める（`tool.probe` の結果（ツールが無ければ `null`）・外枠の当たり・`findPartAt`）→ `resolveCharacterSelectPressAction` → 結果の種類で振り分ける」の形に直す。`'characterAnchor'` ならダブルクリックの記録を捨て、`tool.press(hit, point)` が真なら `#beginLeftDrag(event, 'characterAnchor', point, null)` して終わる。`scaleSelection`・`rotateSelection` は今のまま（記録を捨てて変形のドラッグ）。それ以外はダブルクリックの判定 → 今の `moveSelection`・`marquee`・`null` の扱い（約15行の差し替え・追加。押したときの順の1〜3を外枠より先にする順は規則が持ち、ここは順を書かない）。外枠に当たったときも `findPartAt` を呼ぶ（当たりを集めてから規則に渡すため。結果は外枠が勝つので使われない）。これは押したときだけの話で、ホバー（`#updatePointer`）は下の項のとおり今の形のまま外枠に当たったらパーツの当たりを `null` にする。
    *   `#beginLeftDrag` の click の抑止を、種類が `'characterAnchor'` なら `'always'`（1行。理由は設計1(2)）。
    *   `#startLeftDrag`・`#followLeftDrag`・`#finishLeftDrag`・`#cancelLeftDrag` に `'characterAnchor'` の分岐で `tool.start()`・`tool.follow({world, shift, ctrl})`（とカーソルの当て直し）・`tool.finish({world, viewScale, moved})`・`tool.cancel()` を呼ぶ数行ずつ（約12行。追従・離す・中断・`Esc`・ツールの切り替え・`blur` の流れを今の `DragTracker` の1つに乗せ、`isDragging()` がアンカーを引く間も真になるようにする＝キー・メニュー・取り消しが今の受理判定で止まる）。
    *   `isCancelableDrag()` に `'characterAnchor'`（1行）と、`cancelCharacterAnchorDrag()`（`'characterAnchor'` の間だけ `#drag.cancel({suppressClick: true})`。約10行。`main.js` の `cancel` の鎖から呼ぶ。`Esc` で引き始めに戻す）。
    *   `clearSelection()` を、アンカーを選んでいるときも外して真を返す形に（約3行。`Esc` の選択の解除）。
    *   `#updatePointer`（`resolveCharacterSelectPressAction` の結果で振り分ける。設計1(1)のホバー。外枠に当たったときに `findPartAt` を呼ばずパーツの当たりを `null` にする今の形は変えない＝外枠のハンドルの上でパーツのホバーを出さない）・`#clearPointer` にアンカーのホバーとカーソルの材料（`#pointerCharacterAnchorTarget`）の数行、`refreshCursor` の入力に `characterAnchorTarget`（`#resolveCharacterAnchorCursorTarget()`：引いている間は `tool.getCursorTarget()`、待機中の選択のツールは控え、ほかは `null`。約15行）。
    *   `#dragKind` の型・先頭の責務定義・クラスと `#handleMouseDown`・`#handlePartPress`・`#updatePointer` の JSDoc の直し（約10行）。
*   `js/main.js` に足す行（生成・注入・つなぎだけ。約45行）：import（`CharacterAnchorSelectTool`・`CharacterAnchorFieldWiring`・名前の規則3つ（置いたばかりの名前・名前の変更の受け付け・複製の名前）・`resolveCharacterAnchorOffset`）、`CharacterAnchorEditor` の注入の6行、`CharacterAnchorTool` の注入1行、`CharacterAnchorSelectTool` の生成、`CharacterInputTracker`・`CharacterViewWiring` の注入、色の2行、`CharacterPartListWiring` の注入1行、`CharacterAnchorFieldWiring` の生成、`characterShortcutActions` の `duplicate`・`deleteSelection`・`nudgeSelection`・`cancel` の `||` のつなぎ、メニューの事実（`characterAnchors`）と `deleteSelectionOrVertices` のつなぎ。
*   `js/edit/CharacterPartEditor.js` に足す行（約25行）：`capture`・`restore` のアンカーの選択（設計0。スナップショットの選択の写しの持ち主がここだけのため）、`commitCharacterAnchors(compute, options)` の `options.select`（選択の更新。`beginEdit` と `commitEdit` の間で呼ぶ）・`options.groupKey`（矢印キーのまとめの鍵。`commitEdit(groupKey)` へ渡す）、`#selection` の型・JSDoc の直し。アンカーの手順（名前・複製・付け直し・値）は書かない。
*   `js/edit/CharacterLibrary.js` は変えない（中身を解釈しない）。

### 設計3：親が無いアンカーの判定（要件9。`CharacterAnchorRules`・`CharacterPartListRules`）
*   `CharacterAnchorRules` の内部の `findParentPart` を `findCharacterAnchorParentPart(parts, parentId)` として export する（中身は今のまま：`parentId` が `null`・`undefined`、または `parts` にその識別子が無ければ `null`、あればそのパーツ）。JSDoc に「親が今のパーツに無いアンカーは原点の子として扱う、の判定はここだけ。一覧・置く・選ぶ・付け直す・欄・複製・書き出しはこれを呼ぶ（記録の読み取り `CharacterSerializer` の `parentId` の直しは読み取りの決まりで別）」と書く。内部の呼び出し（`resolveCharacterAnchorPose`・`listCharacterAnchorMarks`）を新しい名前に直す。
*   `CharacterPartListRules`：`listPartRowEntries` の「原点のアンカーか」を `findCharacterAnchorParentPart(parts, anchor.parentId) === null` に、`resolvePartDropOrder` の `parts.some((part) => part.id === anchor.parentId)` を `findCharacterAnchorParentPart(parts, anchor.parentId) !== null` に直す（パーツの直下のアンカー（`anchor.parentId === part.id`）はそのパーツが今の並びにあるので判定と同じ）。行の並び・見た目・落とす場所・新しい並びの結果は変えない。先頭の責務定義の import の列挙に `CharacterAnchorRules` を足す。
*   `CharacterAnchorEditRules.appendCharacterAnchor` の「`parentId` が `null` でも今のパーツでもないなら足さない」は、新しく置く値の受け付けの検査で、原点の子として扱う判定ではない（変えない。JSDoc にその旨を1行足す）。

### 設計4：選択の持ち主と履歴（`CharacterPartSelection`・`CharacterPartEditor`・`HistoryManager`（コメント））
*   設計0のとおり。`CharacterPartSelection` の先頭の責務定義を「パーツとキャラクターのアンカーの選択の表示の状態（選んでいるパーツの識別子・選んでいるアンカー（1つ）・一覧の `Shift` の起点・パーツとアンカーのホバー・範囲選択の矩形）」に直す（3行以内）。クラスの JSDoc に「パーツとアンカーは同時に選ばない。守るのは `setSelectedIds`・`setSelectedCharacterAnchorId` だけ」と、`getAnchorId`・`setAnchorId` は一覧の `Shift` の起点でキャラクターのアンカーではないことを書く。
*   `CharacterPartEditor.commitCharacterAnchors(compute, {select, groupKey} = {})`：受け付ける・中身がある・`compute` が `null` でないとき、`beginEdit` → `updateOpenDocument` → `select?.()` → `commitEdit(groupKey)` → 通知。JSDoc を直す（選択は `select` が変える）。
*   `HistoryManager.commitEdit` の JSDoc の「渡す呼び出し元は `NudgeEditor` と `CharacterPartEditor` の矢印キー（`nudgeSelected`）だけ」に、タスク2では `CharacterPartEditor.commitCharacterAnchors`（`commitCharacterAnchors` が受けた `groupKey` を渡す）とだけ足す（コメントだけ）。「アンカーの矢印キー」の語は、その動き（`CharacterAnchorEditor.nudgeSelectedCharacterAnchor`）を入れるタスク6で足す（まだ無い動きを先に書かない。設計8）。

### 設計5：名前の決まり（`js/core/CharacterAnchorNameRules.js` 新規。何も import しない）
*   `CHARACTER_ANCHOR_NAME_MAX_LENGTH = 64`。
*   `CHARACTER_ANCHOR_NAME_PREFIX = 'anchor'`（置いたばかりの名前と、複製の名前の予備の元。`edit/CharacterAnchorEditRules` から移し、ここだけに置く。export しない内部の定数でよい）。
*   `resolveNextCharacterAnchorName(anchors)`：`edit/CharacterAnchorEditRules` から中身を変えずに移す（`anchor<n>` の `n = 1, 2, …` の一番小さい物）。名前の集まりとの重なりは `hasCharacterAnchorName`（下）か、同じファイルの中の同じ判定で調べる（同じ名前の判定をこのファイルの外に残さない）。`CharacterAnchorEditRules` からは関数と接頭辞を消し、`CharacterAnchorEditor` は `main.js` から注入で受ける（`edit/ → core/` は「出元だけ」に無いので import しない）。
*   `CHARACTER_ANCHOR_NAME_PROBLEM = Object.freeze({INVALID: 'characterAnchorNameInvalid', TAKEN: 'characterAnchorNameTaken'})`（知らせの種類にもそのまま使う）。一覧のパネルの知らせの文言の表（設計14の `CHARACTER_ANCHOR_NOTICE_MESSAGES`）のキーがこの値を写すので、この JSDoc に「値を変えるときは一覧のパネル（`CharacterPartListPanel`）の知らせの表のキーもそろえる」と書く（二重定義の注記。食い違うと知らない種類として知らせが出ない。文言の表ができるタスク13で足す。タスク3では書かない）。
*   `isValidCharacterAnchorName(name)`：文字列で、`/^[A-Za-z_][A-Za-z0-9_]*$/` に合い、長さ1〜`CHARACTER_ANCHOR_NAME_MAX_LENGTH`、`'__proto__'` でない（JSDoc に理由：ゲームのコードで `anchors.vulcan_l` と書ける文字・書き出したJSのデータで `__proto__` は特別な意味）。一覧のパネルの知らせの文言（設計14の `CHARACTER_ANCHOR_NOTICE_MESSAGES`）がこの決まりの説明を写すので、この JSDoc に「決まりを変えるときは一覧のパネル（`CharacterPartListPanel`）の知らせの文言もそろえる」と書く（二重定義の注記。文言の表ができるタスク13で足す。タスク3では書かない＝まだ無い物を先に書かない）。
*   `hasCharacterAnchorName({anchors, name, exceptCharacterAnchorId})`：`exceptCharacterAnchorId` 以外のアンカーに `name` と同じ名前（大文字と小文字は別）があるか。
*   `resolveCharacterAnchorRename({anchors, characterAnchorId, text})`：`name = String(text).trim()`。使えない → `{name, problem: INVALID, maxLength}`、ほかのアンカーと同じ → `{name, problem: TAKEN, maxLength}`、そうでなければ `{name, problem: null, maxLength}`（`maxLength` はどれも `CHARACTER_ANCHOR_NAME_MAX_LENGTH`。知らせの文言が上限の数を書き写さずに済むよう、結果に入れて渡す）。
*   `resolveCharacterAnchorDuplicateName({name, anchors})`：`base = name` の末尾の数字を除いた部分（`/\d+$/`）。`base` が空、または `isValidCharacterAnchorName(base)` が偽なら `base = CHARACTER_ANCHOR_NAME_PREFIX`。`n = 2, 3, …` で `candidate = base.slice(0, 64 − String(n).length) + n` が、どのアンカーの名前とも重ならない一番小さい物（例：`vulcan_l` → `vulcan_l2`、`anchor1` → `anchor2`（`anchor2` があれば `anchor3`）、64文字の名前は末尾の数字を除いた部分を縮めて収める）。
*   先頭の責務定義の後のコメントに、置き場所の理由（次の作業のファイルから読んだ名前の検査も使う。`edit/` へは `main.js` が注入する）を書く。

### 設計6：当たり（`js/core/CharacterAnchorHitRules.js` 新規、`CharacterAnchorRenderer` 更新）
*   import は `CharacterAnchorRules`（`toCharacterAnchorDirection`）だけ。
*   `CHARACTER_ANCHOR_ARROW_LENGTH_PX = 28`（`CharacterAnchorRenderer` の `ARROW_LENGTH_PX` をここへ移す）・`CHARACTER_ANCHOR_MARK_HIT_PX = 8`・`CHARACTER_ANCHOR_HANDLE_HIT_PX = 8`・`CHARACTER_ANCHOR_HIT_KIND = Object.freeze({ARROW: 'arrow', LINK: 'link', MARK: 'mark'})`。
*   `resolveCharacterAnchorArrowTip(mark, viewScale)`：設計1(1)の式。
*   `hitTestCharacterAnchors({marks, selectedCharacterAnchorId, showLinks, point, viewScale})` → `{kind, characterAnchorId}|null`。判定の順は設計1(1)の1〜3（JSDoc に順と理由・画面の上の大きさを書く）。
*   `CharacterAnchorRenderer`：矢印の先を `resolveCharacterAnchorArrowTip` で求める（矢印の長さの定数を持たない）。先頭の責務定義の「求めるのは `CharacterAnchorRules`」に矢印の先は `CharacterAnchorHitRules` を足す。

### 設計7：操作の値（`js/core/CharacterAnchorTransformRules.js` 新規、`CharacterAnchorRules`・`CharacterPartSelectRules`（JSDoc）更新）
*   import：`CharacterAnchorRules`（`findCharacterAnchorParentPart`・`resolveCharacterAnchorPose`・`toCharacterAnchorRelativePose`・`toCharacterAnchorAngle`）・`CharacterPartSelectRules`（`resolvePartMoveDelta`）・`CharacterPartRules`（`findPartAt`・`PART_ORIGIN_SNAP_PX`）・`CharacterPartValueRules`（`normalizePartRotation`）・`RotationRules`（`ROTATION_SNAP_STEP`）・`UnitSnapRules`（`resolveUnitSnapStep`）。
*   関数（export。式は設計1(3)）：`resolveCharacterAnchorMoveDrag({anchor, parts, pressWorld, pointer, constrained, activeStep, ctrl})`・`resolveCharacterAnchorOffset({anchor, parts, delta})`・`resolveCharacterAnchorRotationDrag({anchor, parts, pointer, snapToStep})`・`resolveCharacterAnchorRelink({anchor, parts, resolveArt, point, viewScale, tolerancePx})`。値の形は `CharacterAnchorValues = {x, y, angle}`（相対の値。親は変えない）と `CharacterAnchorPlacement`（付け直し）。引数を書き換えない。
*   `CharacterAnchorRules`：内部の `toAngleDegrees` を `toCharacterAnchorAngle(vector)` として export する（向きから角度へ戻す所はここだけのまま。内部の呼び出しを直す）。
*   `CharacterPartSelectRules.resolvePartMoveDelta` の JSDoc に「アンカーを引くときも同じ決まりでこの関数を呼ぶ（`CharacterAnchorTransformRules`）」を1行足す（コードは変えない）。

### 設計8：手順（`CharacterAnchorEditRules`・`CharacterAnchorEditor` 更新）
*   `CharacterAnchorEditRules`（import しない。状態を持たない）：`resolveNextCharacterAnchorName` と接頭辞はタスク3で `core/CharacterAnchorNameRules` へ移してある（ここに名前の決まりを置かない）。足す：
    *   `replaceCharacterAnchorValues({anchors, characterAnchorId, values})`：そのアンカーの `x`・`y`・`angle` を `values` にした新しい並び（ほかのキー・並びの順はそのまま。`+ 0` で `-0` を0に）。無い・変わらないときは `null`。
    *   `applyCharacterAnchorRelink({parts, anchors, characterAnchorId, placement})`：そのアンカーを `{...anchor, parentId, x, y, angle}` にして並びの最後へ移した新しい並び。無い・`placement.parentId` が `null` でも今のパーツでもない・今と同じ `parentId` のときは `null`。
    *   `applyCharacterAnchorRename({anchors, characterAnchorId, name})`：名前を替えた新しい並び。無い・同じ名前は `null`（受け付けの検査は呼ぶ側）。
    *   `removeCharacterAnchor({anchors, characterAnchorId})`：除いた新しい並び。無いときは `null`。
    *   `buildCharacterAnchorNudgeGroupKey(characterAnchorId)`：`JSON.stringify({type: 'characterAnchor', characterAnchorId})`（パーツの `{type: 'parts', …}` と重ならない）。
*   `CharacterAnchorEditor`（import は `CharacterAnchorEditRules` だけのまま）：
    *   依存（足す）：`selection`（`getSelectedCharacterAnchorId`・`setSelectedCharacterAnchorId`）、`duplicateOffset`（`PASTE_OFFSET_STEP`）、`resolveCharacterAnchorRename`・`resolveCharacterAnchorDuplicateName`（`core/CharacterAnchorNameRules`。`resolveNextCharacterAnchorName` はタスク3で足してある）、`resolveCharacterAnchorOffset`（`core/CharacterAnchorTransformRules`）。`partEditor` は `canPlace`・`getParts`・`commitCharacterAnchors` を使う。
    *   `getCharacterAnchors()`：引いている間（控えがあり、開いているキャラクターがその識別子のとき）は引く間の並び、ほかは中身の並び。`getSelectedCharacterAnchor()`：その並びから選んでいるアンカー（無ければ `null`）。
    *   `placeCharacterAnchor(placement)`：今の形に、`select` で置いたアンカーを選ぶ（パーツの選択は外れる）を足す。
    *   引く手順：`beginCharacterAnchorDrag(characterAnchorId)`（受け付けない・無い・引いている途中なら `false`。控え `{characterId, characterAnchorId, values: null, anchors}` を持つ。中身は書かない）・`previewCharacterAnchorDrag(values)`（控えの並びを `replaceCharacterAnchorValues` で作り直して通知）・`endCharacterAnchorDrag()`（控えを捨て、`values` があれば `commitCharacterAnchors((document) => replaceCharacterAnchorValues({anchors: document.anchors, …}))` の1件。開いているキャラクターが替わっていたら書かない）・`cancelCharacterAnchorDrag()`（控えを捨てて通知。記録しない）。
    *   1回で当てる手順（どれも1件の取り消し。受け付けないときは `false`）：`updateCharacterAnchor(characterAnchorId, values)`（欄）・`relinkCharacterAnchor(characterAnchorId, placement)`（付け直し）・`renameCharacterAnchor(characterAnchorId, text)`（`resolveCharacterAnchorRename` が問題を返したら書かず、知らせ `{kind: problem, name, maxLength}`（`maxLength` は結果の値をそのまま）を出して `false`）・`duplicateSelectedCharacterAnchor()`（識別子は `#issueCharacterAnchorId`、名前は `resolveCharacterAnchorDuplicateName`、位置は `resolveCharacterAnchorOffset`、値は元の写し `{...anchor, id, name, x, y}`（知らないキーも写す。パーツの複製と同じ考え方）を `appendCharacterAnchor` で最後へ。写しを選ぶ）・`deleteSelectedCharacterAnchor()`（消して選択を外す）・`nudgeSelectedCharacterAnchor(delta)`（`resolveCharacterAnchorOffset`、`groupKey` は `buildCharacterAnchorNudgeGroupKey`。あわせて `HistoryManager.commitEdit` の JSDoc の `CharacterPartEditor.commitCharacterAnchors` の項に「アンカーの矢印キー」の語を足す（設計4。コメントだけ））。選んでいるアンカーが無いときは `false`（`main.js` の `||` のつなぎでパーツの手順へ進む）。
    *   `describeCharacterAnchorEditState()` → `{hasSelection}`（受け付けるときに選んでいるアンカーがあるか。メニューの材料）。
    *   名前の知らせ：`getCharacterAnchorNotice()` → `{kind, name, maxLength}|null`。持つのは `{kind, name, maxLength, characterId}` で、開いているキャラクター（`characterLibrary.getState().openCharacterId`。依存の型に `getState` を足す）が替わったら `null` を返す。アンカーの手順を1つ始めるたび（置く・引き始め・欄・付け直し・名前・複製・消す・矢印キー）に消す。
    *   `onChange(listener)`：引く間の並び・知らせが変わったときの通知（中身へ書いたときは `CharacterPartEditor` の通知が出る）。
    *   先頭の責務定義・クラスの JSDoc（中身へ書くのは `commitCharacterAnchors` だけ・`core/` の計算は注入・引く間の並びはここだけ・選択は `select` で変える）を直す。

### 設計9：アンカーのツールの親（要件1。`CharacterAnchorRules`・`CharacterAnchorTool`）
*   `resolveCharacterAnchorParent`・`resolveCharacterAnchorPlacement` に省ける `selectedCharacterAnchor`（選んでいるアンカー。既定 `null`）を足す。`null` でなければ `findCharacterAnchorParentPart(parts, selectedCharacterAnchor.parentId)` を親にする（選んでいるパーツは見ない）。優先は選んでいるアンカー → 選んでいるパーツ → 原点（パーツとアンカーは同時に選ばれないので順は1つに決まる）。
*   `CharacterAnchorTool`：注入 `getSelectedCharacterAnchor`（省ける。既定は `() => null`。`CharacterAnchorEditor.getSelectedCharacterAnchor`）を `selectedCharacterAnchor` に渡す。置いたアンカーを選ぶのは手順の側（設計8）。

### 設計10：キーとメニュー（`main.js`・`CharacterMenuItemRules`・`KeyboardShortcuts`（JSDoc））
*   `main.js` の `characterShortcutActions`：`duplicate` は `characterAnchorEditor.duplicateSelectedCharacterAnchor() || characterPartEditor.duplicateSelected()`（常に `true`）、`deleteSelection` は `characterAnchorEditor.deleteSelectedCharacterAnchor() || characterPartEditor.deleteSelected()`、`nudgeSelection` は `characterAnchorEditor.nudgeSelectedCharacterAnchor(delta) || characterPartEditor.nudgeSelected(delta)`。メニューの `deleteSelectionOrVertices` も `deleteSelection` と同じ形。反転・重なり順はそのまま（アンカーを選んでいる間はパーツの選択が空なので何もしない）。前のコメントを直す。
*   `CharacterMenuItemRules.resolveCharacterMenuItemStates`：`facts.characterAnchors`（`{hasSelection}`。省くと偽）を足す。複製・削除は `parts.hasSelection || characterAnchors.hasSelection`、アンカーを選んでいるときは重なり順の4つと横・縦に反転を押せない（`canReorder` を全部偽・`canTransform` を偽で渡す）。JSDoc を直す。`main.js` のメニューの事実に `characterAnchors: characterAnchorEditor.describeCharacterAnchorEditState()`。
*   `KeyboardShortcuts`：`ShortcutActions` の typedef の `deleteSelection`・`duplicate`・`nudgeSelection` の「キャラクターエディタでは…」に、アンカーを選んでいるときの動き（そのアンカーを消す・写しを選ぶ・動かす）を足す（コメントだけ。表は変えない。タスク8）。`cancel` の説明に「キャラクターエディタでは、引いているアンカーを引き始めに戻す／アンカーの選択も外す」の文を新しく足すのは（今の `cancel` の説明にキャラクターエディタの文は無い）、その動き（アンカーを引くドラッグ・`clearSelection`・`cancel` の鎖の `cancelCharacterAnchorDrag`）を入れるタスク12で足す（まだ無い動きを先に書かない）。

### 設計11：カーソルの場面（`CursorSceneRules`・`CursorShapeRules`）
*   `CURSOR_SCENE` に `CHARACTER_ANCHOR_MOVE: 'characterAnchorMove'`・`CHARACTER_ANCHOR_ROTATE: 'characterAnchorRotate'`・`CHARACTER_ANCHOR_LINK: 'characterAnchorLink'`・`CHARACTER_ANCHOR_LINKING: 'characterAnchorLinking'`。絵は持たない（`CursorSpriteRules` の表・`CURSORS.md` へは足さない）。
*   `CursorSceneInput` に省ける `characterAnchorTarget: {kind: 'mark'|'arrow'|'link', dragging: boolean, angle: number}|null`（`angle` は矢印の向き＝キャラ全体の角度のラジアン）。`resolveCursorScene` の `heldScene` の後・モードの振り分けの前に、「選択のモードで `characterAnchorTarget` があれば `resolveCharacterAnchorScene`（印→MOVE、矢印→ROTATE（`angle`）、リンク→引いていればLINKING、そうでなければLINK）」を足す。ベクターエディタは渡さないので変わらない。判定の順の JSDoc を直す。
*   `CursorShapeRules.SCENE_CURSORS`：MOVE は `'move'`、ROTATE は `(scene) => resolveRotationCursor(SCALE_HANDLE_NAMES.NE, (scene.angle ?? 0) + Math.PI / 4) ?? 'default'`（回転の絵の基準は右上の角＝向き −45° なので、矢印の向きに合わせて +45° 回す。JSDoc に書く）、LINK は `'grab'`、LINKING は `'grabbing'`。

### 設計12：選択のツールの押下と引く操作（`js/core/CharacterAnchorSelectTool.js` 新規、`CharacterInputTracker`・`CharacterAnchorRules`・`CharacterViewWiring`・`main.js` 更新）
*   `CharacterAnchorSelectTool`（import は `CharacterAnchorRules`・`CharacterAnchorHitRules`・`CharacterAnchorTransformRules` だけ）：
    *   依存：`getParts`・`characterAnchorEditor`（`getCharacterAnchors`・`beginCharacterAnchorDrag`・`previewCharacterAnchorDrag`・`endCharacterAnchorDrag`・`cancelCharacterAnchorDrag`・`relinkCharacterAnchor`）・`selection`（`getSelectedCharacterAnchorId`・`setSelectedCharacterAnchorId`）・`isCharacterAnchorLinksVisible`・`resolveArt`・`getUnitSnapStep`・`hitTolerancePx`。
    *   `probe({world, viewScale})`：`hitTestCharacterAnchors`（印は `listCharacterAnchorMarks`）。`describeCursorTarget(hit)`：`{kind, dragging: false, angle: そのアンカーのキャラ全体の角度のラジアン}`。
    *   `press(hit, world)`：印ならそのアンカーを選ぶ。押した時点の控え（種類・識別子・アンカーの写し・押した位置）を持って `true`。
    *   `start()`：印・矢印は `beginCharacterAnchorDrag`、リンクは引く間の点を押した位置にして通知。
    *   `follow({world, shift, ctrl})`：印は `resolveCharacterAnchorMoveDrag`、矢印は `resolveCharacterAnchorRotationDrag`（`snapToStep: shift`）の結果（`null` でなければ）を `previewCharacterAnchorDrag` へ。リンクは引く間の点を今の位置にして通知。
    *   `finish({world, viewScale, moved})`：印・矢印は始めていれば `endCharacterAnchorDrag`。リンクは `moved` なら `resolveCharacterAnchorRelink` の結果が `null` でなければ `relinkCharacterAnchor`。控えと引く間の点を捨てて通知。
    *   `cancel()`：印・矢印は `cancelCharacterAnchorDrag`、リンクは点を捨てる（付け直さない）。通知。
    *   `getCursorTarget()`（引いている間：`{kind, dragging: true, angle: 今の角度}`）・`getCharacterAnchorLinkDragView()`（`{characterAnchorId, x, y}|null`）・`onChange(listener)`（引く間の点が変わったとき）。
*   `CharacterPartSelectRules.resolveCharacterSelectPressAction`：設計1(1)のとおり（アンカーとパーツの間の順）。先頭の責務定義を「選択のツールの押下の結果（アンカーの当たりとパーツの間の順を含む）・引いて動かす量・…」に直す（import の列挙は変えない）。`resolvePartPressAction` は変えない。
*   `CharacterInputTracker`：設計2の行。
*   `CharacterAnchorRules.listCharacterAnchorMarks({anchors, parts, characterAnchorLinkDrag})`：省ける `characterAnchorLinkDrag` のアンカーは、親のリンクの先をその点にする。
*   分け方：規則と部品（`CharacterAnchorSelectTool`・`resolveCharacterSelectPressAction`・`listCharacterAnchorMarks` の `characterAnchorLinkDrag`）とそのテストはタスク11、入力・描画の配線と `main.js` のつなぎ（`CharacterInputTracker`・`CharacterViewWiring`・`main.js`・`KeyboardShortcuts` の `cancel` の説明）はタスク12。タスク11の後は部品がどこからも呼ばれないが、`node --test` は通り画面も今のまま開ける。
*   `CharacterViewWiring`：注入 `characterAnchorSelectTool`（`getCharacterAnchorLinkDragView`・`onChange`）、その `onChange` で描き直し、`listCharacterAnchorMarks` に `characterAnchorLinkDrag` を渡す。
*   `main.js`：`CharacterAnchorSelectTool` の生成（`characterAnchorSelectTool`）と `CharacterInputTracker`・`CharacterViewWiring` への注入、`cancel` の鎖に `characterInputTracker.cancelCharacterAnchorDrag()`（`cancelTransformDrag` の次）。

### 設計13：描く（`CharacterAnchorRenderer`・`CharacterViewWiring`・`index.html`・`main.js`）
*   `drawCharacterAnchors(ctx, marks, {viewScale, colors: {mark, outline, link, selected, hover}, showLinks, selectedCharacterAnchorId, hoveredCharacterAnchorId})`：ホバーのアンカーは先に `colors.hover` の太い線（画面上約7px）で同じ形を描いて強調し、選んでいるアンカーは印・矢印を `colors.selected` の少し太い線（画面上約2.5px）で描く（ほかは今のまま）。省いたときは今の見た目。
*   `CharacterViewWiring`：`characterAnchorEditor.onChange` の購読で描き直す（引く間の並び）。`selectedCharacterAnchorId`・`hoveredCharacterAnchorId` は `selection` から渡す（`selection.onChange` で描き直すのは今のまま）。
*   `index.html` の配色の定義：`--color-character-anchor-selected`（選んでいるアンカー。橙と見分けられる明るい黄、例 `#ffe14d`）・`--color-character-anchor-hover`（ホバーの縁取り。`color-mix(in srgb, var(--color-character-anchor) 45%, transparent)`）。行のコメントに「main.jsが読む」、前のコメントのアンカーの色の列挙に足す。`main.js` の `characterAnchorColors` に2行。

### 設計14：一覧（`CharacterPartListRules`・`CharacterPartListPanel`・`CharacterPartListWiring`・`index.html`・`main.js`）
*   `CharacterPartListRules.resolvePartRowViews` に省ける `isCharacterAnchorSelected`（既定は常に偽）。アンカーの行の見た目に `selected` を足す（`resolvePartRowHighlight` がアンカーの行も拾うので、画面で選んだアンカーの行が見える所までスクロールする。パーツの行と同じ決まり）。typedef を直す。
*   `CharacterPartListPanel`：
    *   アンカーの行にも `selected` のクラスを書く。`getSelectedRowIds` はアンカーの行の識別子（`data-character-anchor-id`）も返す。
    *   新しい注入 `onCharacterAnchorRowClick(id, event)`・`onCharacterAnchorNameEditRequest(id, event)`・`onCharacterAnchorNameCommit(id, text)`（必須）。`click`・`dblclick` で、パーツの行が見つからないとき内部の `#findCharacterAnchorRowId` でアンカーの行を引いて呼ぶ。`mousedown` は今のまま（`#findRowId` はパーツの行だけ＝アンカーの行からは行のドラッグが始まらない）。名前の欄は今の `startNameEdit` を使い、編集の控えに行の種類を持って、確定をアンカーの行なら `onCharacterAnchorNameCommit` へ渡す。
    *   知らせ：`#character-anchor-notice` を解決し、`renderCharacterAnchorNotice(notice)`（`notice` は `{kind, name, maxLength}|null`。`CHARACTER_ANCHOR_NOTICE_MESSAGES` の文言を `textContent`、`null`・知らない種類は `hidden`。変わったかを返す）。文言（`name`・`maxLength` から作る関数の表）：`characterAnchorNameInvalid` → `「${name}」はアンカーの名前に使えません（半角の英字か_で始まり、半角の英数字と_だけの${maxLength}文字以内。__proto__は使えません）。`、`characterAnchorNameTaken` → `「${name}」という名前のアンカーがすでにあります。`（種類の文字列は `CharacterAnchorNameRules` の写し。何も import しない約束。長さの上限の数は文言に書かず、知らせの値の `maxLength`（`CharacterAnchorNameRules.CHARACTER_ANCHOR_NAME_MAX_LENGTH` を `resolveCharacterAnchorRename` が結果に入れた物）を使う）。`CHARACTER_ANCHOR_NOTICE_MESSAGES` の JSDoc に二重定義の注記「表のキー（知らせの種類）は `CharacterAnchorNameRules.CHARACTER_ANCHOR_NAME_PROBLEM` の値の写し。文言の中の決まりの説明（使える文字・`__proto__` は使えない）は `CharacterAnchorNameRules.isValidCharacterAnchorName` の写し。変えるときは両方をそろえる」を書く（手本は `js/palette/CharacterPalette.js` の `buildZipIncompleteMessage` の JSDoc の「二重に持つ…両方を揃えること」。キーが食い違うと知らない種類として知らせが黙って隠れる）。あわせて `CharacterAnchorNameRules` の `CHARACTER_ANCHOR_NAME_PROBLEM` の JSDoc に「値を変えるときは一覧のパネルの知らせの表のキーもそろえる」、`isValidCharacterAnchorName` の JSDoc に「変えるときは一覧のパネルの知らせの文言もそろえる」を足す（設計5）。
    *   クラスの JSDoc の構成を直す。
*   `CharacterPartListWiring`：アンカーの行のクリック（行のドラッグの直後の click は捨てる → `resolveRowPressAction`（`toPartListRowMode`）で `NONE` なら何もしない・キャンバス移動のツールなら選択のツールへ → `selection.setSelectedCharacterAnchorId(id)` → `sync({allowScroll: false})`。修飾キーは見ない）、名前のダブルクリック（`canStartNameEdit` → 今の名前で欄）、確定（`characterAnchorEditor.renameCharacterAnchor(id, text)`。パーツと同じく `isDragging()`・ロック中を見ない）、`sync` で `isCharacterAnchorSelected` と知らせを渡す（知らせの表示が変わったら注入の `relayoutPanels` を呼ぶ）、`characterAnchorEditor.onChange` の購読。クラスの JSDoc の「アンカーの行は出すだけで…」を直す（選べる・名前を直せる・引いても何も起きない）。
*   `index.html`：`#character-part-list` の後に `<p id="character-anchor-notice" class="canvas-notice" hidden></p>`、列の HTML のコメントの「一覧の下の帯・知らせの欄は置かない」を直す。
*   `main.js`：`CharacterPartListWiring` の注入 `relayoutPanels: () => characterSidePanelWiring.relayout()`。
*   `ItemListRowDrag`・`resolvePartDropPlace`・`resolvePartDropOrder` は変えない。

### 設計15：欄（`CharacterAnchorFieldRules`・`CharacterPartFieldRules`・`CharacterAnchorFieldGroup`・`CharacterAnchorFieldWiring`・`CharacterPartFieldWiring`・`index.html`・`main.js`）
*   分け方：規則（`CharacterAnchorFieldRules`・`CharacterPartFieldRules`）とそのテストはタスク14、部品・配線・`index.html`・`main.js` はタスク15（タスク14の後は `isPartFieldGroupVisible` の第2引数の既定が偽なので画面は今のまま）。
*   `CharacterPartFieldRules`：`isPartFieldGroupVisible(mode, characterAnchorSelected = false)`（選択のツールで、アンカーを選んでいないとき）、`isCharacterAnchorFieldGroupVisible(mode, characterAnchorSelected)`（選択のツールで、アンカーを選んでいるとき）。2つで「キャラクターエディタのまとまりの出す・隠す」の1か所（JSDoc に書く）。内部の `parseFieldNumber` を `parsePartFieldNumber` として export（アンカーの欄も同じ受け付け）。先頭の責務定義を直す。
*   `CharacterAnchorFieldRules`（import は `CharacterPartFieldRules`（`formatPartFieldNumber`・`parsePartFieldNumber`）・`CharacterAnchorRules`・`CharacterPartValueRules`）：`CHARACTER_ANCHOR_FIELD = {WORLD_X: 'worldX', WORLD_Y: 'worldY', WORLD_ANGLE: 'worldAngle', X: 'x', Y: 'y', ANGLE: 'angle'}`、`buildCharacterAnchorFieldView({anchor, parts})`（`{disabled, worldX: {text}, …}`。`anchor` が `null` なら `disabled` と空）、`resolveCharacterAnchorFieldInput({field, text, anchor, parts})`（設計1(3)）。
*   `CharacterAnchorFieldGroup`（`palette/`。何も import しない。手本は `CharacterPartTransformGroup`）：`#character-anchor-field-group` の6つの欄、`render(view)`・`setVisible(visible)`、`onFieldChange(field, text)` が偽なら書き戻す、フォーカス中の欄は書き換えない。欄の名前は `CHARACTER_ANCHOR_FIELD` の写し（二重定義の注記）。
*   `CharacterAnchorFieldWiring`：依存 `characterAnchorEditor`（`getSelectedCharacterAnchor`・`updateCharacterAnchor`・`onChange`）・`partEditor`（`getParts`・`onChange`）・`selection`（`getSelectedCharacterAnchorId`・`onChange`）・`getMode`・`onModeChange`。同期で `buildCharacterAnchorFieldView` と `isCharacterAnchorFieldGroupVisible(mode, selection.getSelectedCharacterAnchorId() !== null)` を当てる。確定は `resolveCharacterAnchorFieldInput` → `updateCharacterAnchor`。
*   `CharacterPartFieldWiring`：`isPartFieldGroupVisible(getMode(), selection.getSelectedCharacterAnchorId() !== null)`（`selection` の型に足す）。
*   `index.html`：`#character-option-row` の `#character-part-transform-group` の後に `#character-anchor-field-group`（`全体` `X:` `#character-anchor-world-x` `Y:` `#character-anchor-world-y` `∠` `#character-anchor-world-angle` `°` `相対` `X:` `#character-anchor-x` `Y:` `#character-anchor-y` `∠` `#character-anchor-angle` `°`。`type="number" step="any"`、`title` で意味（全体＝キャラ全体の座標、相対＝親のパーツの元のキャンバスの座標・親のパーツの向きからの角度））。手順のコメントの4を「`isPartFieldGroupVisible`・`isCharacterAnchorFieldGroupVisible` の形の規則」に直す。
*   `main.js`：`CharacterAnchorFieldWiring` の生成。

### 要件ごとの対応
*   要件1：設計0・設計4・設計8（置いたら選ぶ）・設計9・設計12（画面のクリック）・設計13（強調）・設計14（一覧）。
*   要件2：設計1(1)(2)・設計6・設計11・設計12（アンカーとパーツの間の順は `resolveCharacterSelectPressAction`）。
*   要件3：設計1(3)・設計7・設計8（引く間・矢印キー）・設計10・設計12。
*   要件4：設計1(3)・設計7・設計12。
*   要件5：設計1(3)・設計15。
*   要件6：設計5・設計8（名前・知らせ）・設計14。
*   要件7：設計1(3)・設計7・設計8・設計12・設計14（`ItemListRowDrag` は変えない）。
*   要件8：設計5（複製の名前）・設計8・設計10。
*   要件9：設計3。
*   要件10：設計16（押したときの順のうち、アンカーの中の順は `CharacterAnchorHitRules`、アンカーとパーツの間の順は `CharacterPartSelectRules.resolveCharacterSelectPressAction` のテストで確かめる）。

### 設計16：自動テスト
*   `test/core/CharacterAnchorRules.test.js`（更新）：`findCharacterAnchorParentPart`（`null`・今のパーツに無い識別子・ある識別子）、`toCharacterAnchorAngle`、置くときの親（選んでいるアンカー（親がパーツ・原点・見つからない））、`characterAnchorLinkDrag` の印。
*   `test/core/CharacterPartListRules.test.js`（更新）：親が見つからないアンカーを含む行の並び・落とす場所・新しい並びが今と同じ、アンカーの行の `selected` とスクロールの材料。
*   `test/core/CharacterPartSelection.test.js`（更新）：同時に選ばれない（両向き）・`setSelectedIds([])` でアンカーも外れる・通知の回数・ホバー・`reset`。
*   `test/edit/CharacterPartEditor.characterAnchors.test.js`（更新）：`capture`・`restore` のアンカーの選択、`commitCharacterAnchors` の `select`・`groupKey`。
*   `test/core/CharacterAnchorNameRules.test.js`（新規）：使える文字・長さ（0・1・64・65）・`__proto__`・同じ名前・大文字と小文字・前後の空白、`resolveCharacterAnchorRename` の結果の `maxLength` が `CHARACTER_ANCHOR_NAME_MAX_LENGTH`、複製の名前の番号と64文字の収め方・使えない元の名前（予備の元が `anchor`）、置いたばかりの名前（`test/edit/CharacterAnchorEditRules.test.js` の `resolveNextCharacterAnchorName` の場合をここへ移す）。
*   `test/core/CharacterPartSelectRules.test.js`（更新）：`resolveCharacterSelectPressAction` の順（アンカーの当たりがあれば、外枠のハンドル・回転の範囲・選んでいる／いないパーツの本体・空いている所・`Shift` のどれと重なっても `{type: 'characterAnchor', …}`。無ければ同じ引数の `resolvePartPressAction` の結果と同じ）。今の `resolvePartPressAction` のテストはそのまま通す。
*   `test/core/CharacterAnchorHitRules.test.js`（新規）：判定の順（矢印の先・親のリンクの端・印・選んでいないアンカーには掴む所が無い・リンクを隠すと端は掴めない・重なりは後の物）と、印・掴む所の画面の上の大きさ（表示倍率を変えても画面上8pxの内と外）。`test/core/CharacterAnchorRenderer.test.js` は今のまま通す。
*   `test/core/CharacterAnchorTransformRules.test.js`（新規）：動かす（`Shift`・刻み・`Ctrl`・親が回転・反転・縦横で違う倍率でも画面の位置が引いた量だけ動く・親は変わらない）、矢印キーの量、回す（カーソルの方を向く・`Shift` でキャラ全体の角度が15°の倍数・中心に重なると `null`）、付け直し（パーツに当てる・隠したパーツは当たらない・原点の近く・どちらでもない・今の親と同じ・位置と向きが保たれる）。
*   `test/edit/CharacterAnchorEditRules.test.js`・`test/edit/CharacterAnchorEditor.test.js`（更新）：（タスク3）`resolveNextCharacterAnchorName` の場合を `CharacterAnchorNameRules` のテストへ移し、`CharacterAnchorEditor` の組み立てに注入の `resolveNextCharacterAnchorName` を足す（置いたばかりの名前が今と同じ）。（タスク6）置くと選ばれる、引く間の並びと1件の確定・中断、欄・付け直し（一覧の行が新しい親の一番下＝`buildPartRows` で確かめる）・名前（受け付け・知らせ）・複製（名前・位置・写しを選ぶ）・消す・矢印キー（まとまる）がどれも1件で、取り消し・やり直しで値と選択が戻る。
*   `test/core/CharacterAnchorTool.test.js`（更新）：選んでいるアンカーの親に置く。
*   `test/core/CharacterMenuItemRules.test.js`（更新）：アンカーを選んでいるときの複製・削除・反転・重なり順。
*   `test/core/CursorSceneRules.test.js`・`CursorShapeRules.test.js`・`CursorSpriteRules.test.js`（更新）：新しい4つの場面（絵は空の並び）。
*   `test/core/CharacterAnchorSelectTool.test.js`（新規。偽の依存）：押す・追従・離す・中断の値の受け渡し、リンクの点、カーソルの材料。
*   `test/core/CharacterAnchorRenderer.test.js`（更新）：選んでいる・ホバーのアンカーの線の色と太さ。
*   `test/core/CharacterAnchorFieldRules.test.js`（新規）・`test/core/CharacterPartFieldRules.test.js`（更新）：欄の表示（全体・相対・親が原点なら同じ数）・受け付け（数でない・同じ値）・全体の欄に入れた値がそのまま画面の位置・角度になる（親が回転・反転・縦横で違う倍率）・相互の表示、まとまりの出す・隠す。
*   入力（`CharacterInputTracker`）・配線（`wiring/`）・UI部品（`palette/`）の見た目と操作は、開発資料の「テストを置かないもの」のとおり発注者のテストプレイで確かめる。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（アンカーの規則・名前・当たり・操作の値・欄・選択の状態・選択のツールの部品・入力・カーソル・メニュー・一覧の規則・レンダラー）、`./js/edit/`（アンカーの手順・規則・パーツの手順）、`./js/palette/`（一覧・欄の部品）、`./js/wiring/`（描画・一覧・欄の配線）、`./index.html`、`./js/main.js`、`./test/`。
*   **新しい論理クラス・規則**: `CharacterAnchorNameRules`・`CharacterAnchorHitRules`・`CharacterAnchorTransformRules`・`CharacterAnchorFieldRules`（規則）、`CharacterAnchorSelectTool`（選択のツールのアンカーの部品）、`CharacterAnchorFieldGroup`（欄の部品）、`CharacterAnchorFieldWiring`（欄の配線）。
*   **変える論理クラス**: `CharacterAnchorRules`・`CharacterPartListRules`・`CharacterPartSelection`・`CharacterPartEditor`・`HistoryManager`（コメント）・`CharacterAnchorRenderer`・`CharacterPartSelectRules`（`resolveCharacterSelectPressAction` を足す・`resolvePartMoveDelta` のコメント）・`CharacterAnchorEditRules`・`CharacterAnchorEditor`・`CharacterAnchorTool`・`CharacterMenuItemRules`・`KeyboardShortcuts`（コメント）・`CursorSceneRules`・`CursorShapeRules`・`CharacterInputTracker`・`CharacterViewWiring`・`CharacterPartListPanel`・`CharacterPartListWiring`・`CharacterPartFieldRules`・`CharacterPartFieldWiring`。

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：`core/`＝横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品／`edit/`＝手順。DOM・操作モードを知らず、状態を持つ依存は注入で受ける。`core/` から import してよいのは表の「出元だけ」のファイルだけ（`CharacterAnchorEditor`・`CharacterAnchorEditRules`・`CharacterPartEditor` は無い。`core/` の計算は `main.js` から注入）／`io/`＝形式・保存先／`palette/`＝自己完結するUI部品（何も import しない。注入された値とコールバックだけ）／`wiring/`＝DOMの取得・購読・同期の配線。判定・計算は規則へ渡すだけ（`wiring/ -> core/ edit/ palette/`。`wiring/ -> wiring/` は `ItemListWiring → ItemListRowDrag` だけ）／`main.js`＝生成・注入・つなぎ。
*   **import の向き**：表（`import-rules`）は変えない。新しい import は表で許される向きだけ：`core/ -> core/`（`CharacterPartListRules` → `CharacterAnchorRules`、`CharacterAnchorHitRules` → `CharacterAnchorRules`、`CharacterAnchorRenderer` → `CharacterAnchorHitRules`、`CharacterAnchorTransformRules` → `CharacterAnchorRules`・`CharacterPartSelectRules`・`CharacterPartRules`・`CharacterPartValueRules`・`RotationRules`・`UnitSnapRules`、`CharacterAnchorFieldRules` → `CharacterPartFieldRules`・`CharacterAnchorRules`・`CharacterPartValueRules`、`CharacterAnchorSelectTool` → `CharacterAnchorRules`・`CharacterAnchorHitRules`・`CharacterAnchorTransformRules`、`CursorShapeRules` → `ScaleHandleRules`（今の向き。`SCALE_HANDLE_NAMES` を足す））、`wiring/ -> core/ palette/`（`CharacterAnchorFieldWiring` → `CharacterAnchorFieldRules`・`CharacterPartFieldRules`・`CharacterAnchorFieldGroup`）、`main.js -> core/ wiring/`。表で照らせない向き：規則どうしは使われる側が使う側を import しない一方向（`CharacterAnchorRules` は新しい規則のファイルを import しない、`CharacterPartFieldRules` は `CharacterAnchorFieldRules` を import しない）。処理・レンダラー・小さな部品が規則を import する向き。`edit/` 内は手順がその規則を import する形（今のまま）。`js/` の実行時の import に循環を作らない。
*   **責務の持ち主（2章）から**：キャラクターエディタのパーツの選択（選択集合・一覧の `Shift` の起点・ホバー・範囲選択の矩形）→ `CharacterPartSelection` だけ（履歴のスナップショットへ写す・戻すのは `CharacterPartEditor` の `capture`・`restore` だけ。アンカーの選択もここへ広げる）／キャラクターのアンカーのキャラ全体の位置・角度の求め方と相対の値への戻し方・角度と向きの換算・置くときの親の決まり・親のパーツを消したときの付け替え → `CharacterAnchorRules` だけ（保存するのは親と相対の値だけ。親が無いアンカーの判定もここへ）／キャラクターの中身へアンカーの並びを書く所 → `CharacterPartEditor` の `commitCharacterAnchors`・`deleteSelected` だけ（置く手順・識別子の発行は `CharacterAnchorEditor`）／パーツの値からパーツの変換を求める式と点への当て方 → `CharacterPartRules` だけ（書き写さない）／パーツの角度・倍率の範囲とそろえ方 → `CharacterPartValueRules` だけ（アンカーの角度も同じそろえ方）／パーツの変形の操作の値・外枠 → `CharacterPartTransformRules` だけ（アンカーの操作の値は別のファイル。式を写さない）／パーツを引いている間の並び → `CharacterPartEditor` の動かす・変形の手順だけ／履歴の積み方 → `HistoryManager` の `beginEdit`・`commitEdit` だけ（呼ぶのは `CharacterPartEditor` だけ）／再描画・UI同期のきっかけ（キャラクターの側）→ `CharacterViewWiring` だけ（表示を同期する配線は担当の購読を持つ）／キャラクターエディタのオプションバーのまとまりの出す・隠す → `CharacterPartFieldRules` の `isPartFieldGroupVisible` だけ（`isCharacterAnchorFieldGroupVisible` を同じファイルに足す）／カーソルの場面 → `CursorSceneRules.resolveCursorScene` だけ／場面から形 → `CursorShapeRules.resolveSceneCursor` だけ／場面から絵 → `CursorSpriteRules` だけ（足さない）／画面の配色 → `index.html` の配色の定義だけ／キャラクターの中身の形式・アンカーの値の形（`createCharacterAnchor`）・記録の読み取り → `CharacterSerializer` だけ（変えない）／キャラクターの一覧・保存の手順 → `CharacterLibrary` だけ（変えない）。
*   **複数のファイルに書き足す手順（3章）から**：カーソルの場面の追加 → `CursorSceneRules` の `CURSOR_SCENE` の JSDoc／キャラクターエディタのオプションバーのまとまりの追加 → `index.html` の `#character-option-row` の直前の HTML のコメント／キャラクターエディタのメニューの項目 → `CharacterMenuItemRules` の `CHARACTER_MENU_DEFINITIONS` の直前（項目は足さない。状態の判定だけ）／画面の色の追加 → `index.html` の配色の定義の `:root` の直前の CSS のコメント／モードごとのキー → `KeyboardShortcuts` の `SHORTCUT_BINDINGS` の JSDoc（キーは足さない）。
*   **用語の使い分け（3章）**：キャラクターのアンカーを指す名前は `CharacterAnchor`・`characterAnchor`・`CHARACTER_ANCHOR`・`character-anchor` を含める（例外は中身のキー `anchors`）。パスの点（`isSmoothAnchor`・`retractAnchorAt` など）と一覧の `Shift` の起点（`ListSelectionRules` の `anchorId`、`CharacterPartSelection` の `getAnchorId`・`setAnchorId`）を、この意味で使わない。
*   **関係するファイルの先頭の責務定義（要約）**：`CharacterAnchorRules`＝相対の値とキャラ全体の値の行き来・角度と向き・置くときの親と値・描く印と親のリンクの先・親を消したときの付け替え（状態なし）／`CharacterAnchorEditor`＝アンカーを置く手順と並びの照会（import は `CharacterAnchorEditRules` だけ）／`CharacterAnchorEditRules`＝置く手順の名前の番号と並びへの足し方（import しない）／`CharacterAnchorTool`＝アンカーのツールの押下を規則と置く手順へつなぐ／`CharacterAnchorRenderer`＝アンカーを描く（状態なし。値は渡されたまま）／`CharacterPartSelection`＝パーツの選択の表示の状態（何も import しない）／`CharacterPartSelectRules`＝押下の結果・引く量・選べるパーツ／`CharacterPartRules`＝パーツの変換とそれを通した点・当たり・落とす位置／`CharacterPartEditor`＝パーツの照会と変更の手順（import は `CharacterCanvasRules`・`CharacterPartEditRules` だけ）／`CharacterInputTracker`＝キャンバスの入力を受け注入先へ伝える（計算は規則、更新・履歴は注入先）／`CharacterViewWiring`＝描画と表示の同期／`CharacterPartListRules`＝パーツの一覧の規則（状態なし）／`CharacterPartListPanel`＝一覧の行の表示（DOMと通知だけ）／`CharacterPartListWiring`＝一覧の配線／`ItemListRowDrag`＝一覧の行のドラッグの進行（変えない）／`CharacterPartFieldRules`＝パーツの欄の出す・内容・入力の規則／`CharacterPartTransformGroup`＝パーツの欄の部品（変えない）／`CharacterPartFieldWiring`＝パーツの欄の配線／`CharacterMenuItemRules`＝キャラクターエディタのメニューの定義と状態／`CursorSceneRules`＝場面の判定（import は `InputModes` だけ）／`CursorShapeRules`＝場面から cursor の値への表／`KeyboardShortcuts`＝キーの対応表と受理判定（操作の実体は注入）／`HistoryManager`＝履歴の積み方。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章：`import-rules` の表は変えない。表で照らせない向きの列挙も変えない（新しい import は「処理・レンダラー・小さな部品が規則を import する向き」「規則が別の規則を import する向き」の中）。
*   2章「責務の持ち主」：
    *   「キャラクターエディタのパーツの選択（…）」の行を、パーツとキャラクターのアンカーの選択（選択集合・選んでいるアンカー（1つ）・一覧の `Shift` の起点・パーツとアンカーのホバー・範囲選択の矩形と、パーツとアンカーを同時に選ばない決まり）→ `CharacterPartSelection.js` だけ（履歴のスナップショットの `selectedIds`・`selectedCharacterAnchorId` へ写す・戻すのは `CharacterPartEditor.js` の `capture`・`restore` だけ）に直す。
    *   `CharacterAnchorRules` の行に、親が今のパーツに無いアンカーは原点の子として扱う判定（`findCharacterAnchorParentPart`）を足す（一覧・選ぶ・付け直す・欄・複製・書き出しはそれを呼ぶ）。
    *   「キャラクターの中身へアンカーの並びを書く所」の行の括弧を「置く・直す・名前・付け直し・複製・消す手順と識別子の発行、アンカーを引いている間の並び（保存・履歴に出さない控え。`getCharacterAnchors` が返す）は `js/edit/CharacterAnchorEditor.js`」に直す。
    *   新しい行：キャラクターのアンカーの名前の決まり（使える文字・長さ・同じ名前の判定・名前の変更の受け付け・置いたばかりの名前・複製の名前）→ `js/core/CharacterAnchorNameRules.js` だけ（ファイルから読んだ名前の検査もこれを使う。`edit/` へは `main.js` が注入する）。
    *   新しい行：キャラクターのアンカーの操作（引いて動かす・矢印キー・複製のずらし・矢印の先で回す・親の付け直し）で前の値から後の値を求める計算 → `js/core/CharacterAnchorTransformRules.js` だけ（欄の値の当て方は `js/core/CharacterAnchorFieldRules.js`、当たり・掴む所の画面の上の大きさ・矢印の先の位置は `js/core/CharacterAnchorHitRules.js`）。
    *   「キャラクターエディタのオプションバーのまとまりの出す・隠す」の行を `isPartFieldGroupVisible`・`isCharacterAnchorFieldGroupVisible` だけに直す。
*   3章：変えない（「アンカー」の用語の使い分けはそのまま当てはまる）。
*   （タスク16で確認）実装の結果、上の予定に追加・変更はない。新しいファイルは `CharacterAnchorFieldGroup.js`（palette）・`CharacterAnchorFieldWiring.js`（wiring）・`CharacterAnchorSelectTool.js` を含め、責務と手順はソースの先頭・JSDoc に書いてあるので資料へ写さない。
*   （タスクの実行中に影響が見つかったら、ここへ追記する。）

## 3. タスクリスト
共通：どのタスクも、終わりに `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）を通し、画面が起動時にエラーにならない形で終える（注入を足すときは、受ける側と `main.js` を同じタスクで直す。新しい import は「参照する責務」の import の向きのとおり、表で許される向きだけにする）。作る・変える関数・クラス・typedef に JSDoc を書き（新しい `.js` の先頭行は「責務:」で始まる3行以内の責務定義）、置き場所の理由などは先頭の責務定義の後の別のブロックコメントに書く。決まりとその理由はソースのコメントに書き、REQ・RES・Phase の番号をソースに書かない。`core/`・`edit/` の引数のアンカー・パーツの型は `io/CharacterSerializer` を型参照せず、読む項目だけを書いて「形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（`CharacterPart`）。表の都合で型参照しない」と添える。キャラクターのアンカーを指す新しい名前（export・ファイル・CSS のクラス・`data-` の属性・HTML の `id`・カーソルの場面の値・メソッド・注入の名前・private のフィールドとメソッド・内部の関数・`main.js` の変数）は `CharacterAnchor`・`characterAnchor`・`CHARACTER_ANCHOR`・`character-anchor` を含む名前にする（計画に書いた名前はこの形にそろえてある。例外は中身のキー `anchors` と、並び・1件を受け渡す引数・局所の変数の `anchors`・`anchor`、`CharacterAnchor` 系の名前を持つクラス・関数・オブジェクトの中だけで閉じる、アンカーの語を含まない名前（`CharacterAnchorSelectTool.probe`・色の `{selected, hover}` など））。`getAnchor…`・`setAnchor…`・`anchorId` の形の新しい名前を作らない。テストのためにソースの `export` を足さない。開発資料に影響が出るときは2章の「更新予定」へ追記する（資料本体は直さない）。終わったら4章の自分の欄を書き、3章の自分のタスクを [x] にする。

*   [x] タスク1: 親が無いアンカーの判定を1か所にそろえる（`CharacterAnchorRules`・`CharacterPartListRules`）
    *   **監査** : あり（ファイルをまたぐ判定の持ち主の移動）
    *   **対象ファイル** :
        *   `./js/core/CharacterAnchorRules.js` :（更新）
        *   `./js/core/CharacterPartListRules.js` :（更新）
        *   `./js/edit/CharacterAnchorEditRules.js` :（更新。`appendCharacterAnchor` の JSDoc に1行だけ）
        *   `./test/core/CharacterAnchorRules.test.js` :（更新）
        *   `./test/core/CharacterPartListRules.test.js` :（更新）
    *   **作業内容** :
        *   設計3のとおり。`findCharacterAnchorParentPart` の export と JSDoc（判定の持ち主・使う所・記録の読み取りの直しとは別）、内部の呼び出しの直し、`CharacterPartListRules` の2か所をこの関数の呼び出しに直し、先頭の責務定義の import の列挙を直す。結果は変えない。
        *   テスト：`findCharacterAnchorParentPart` の3つの場合。一覧の行の並び・落とす場所・新しい並びを、親が見つからないアンカーを含む中身で、今の結果と同じであることを確かめる（今のテストに無い場合を足す）。

*   [x] タスク2: アンカーの選択の持ち主と、取り消しのスナップショットへの写し（`CharacterPartSelection`・`CharacterPartEditor`・`HistoryManager`）
    *   **監査** : あり（選択の持ち主を広げる・履歴のスナップショットの形の変更）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartSelection.js` :（更新）
        *   `./js/edit/CharacterPartEditor.js` :（更新）
        *   `./js/core/HistoryManager.js` :（更新。`commitEdit` の JSDoc だけ）
        *   `./test/core/CharacterPartSelection.test.js` :（更新）
        *   `./test/edit/CharacterPartEditor.characterAnchors.test.js` :（更新）
    *   **作業内容** :
        *   設計0・設計4のとおり。`CharacterPartSelection` の新しい口・同時に選ばない決まり（`setSelectedIds` もアンカーを外す）・`reset`・先頭の責務定義とクラスの JSDoc。
        *   `CharacterPartEditor`：`capture`・`restore` のアンカーの選択、`commitCharacterAnchors(compute, {select, groupKey})`、`#selection` の型・クラスの JSDoc の「履歴」の項を直す。今の呼び出し（`CharacterAnchorEditor.placeCharacterAnchor`）は引数1つのままで動く。
        *   `HistoryManager.commitEdit` の JSDoc の呼び出し元には「`CharacterPartEditor.commitCharacterAnchors`（受けた `groupKey` を渡す）」とだけ足す。「アンカーの矢印キー」の語はタスク6で足す（設計4）。
        *   テスト：設計16の該当の項。スナップショットを丸ごと比べている今のテストがあれば、`selectedCharacterAnchorId` が入ることに合わせて直す（`node --test` の失敗で見つける）。

*   [x] タスク3: 名前の決まり（`CharacterAnchorNameRules` 新規・置いたばかりの名前を `CharacterAnchorEditRules` から移す）
    *   **監査** : あり（新しい規則・関数の持ち主の移動と注入）
    *   **対象ファイル** :
        *   `./js/core/CharacterAnchorNameRules.js` :（新規）
        *   `./js/edit/CharacterAnchorEditRules.js` :（更新。`resolveNextCharacterAnchorName`・`CHARACTER_ANCHOR_NAME_PREFIX` を消し、先頭の責務定義と置き場所のコメントから名前の番号を外す）
        *   `./js/edit/CharacterAnchorEditor.js` :（更新。注入 `resolveNextCharacterAnchorName` を受けて使う。import から外す）
        *   `./js/main.js` :（更新。import と `CharacterAnchorEditor` の注入1行）
        *   `./test/core/CharacterAnchorNameRules.test.js` :（新規）
        *   `./test/edit/CharacterAnchorEditRules.test.js` :（更新。`resolveNextCharacterAnchorName` の場合を消す）
        *   `./test/edit/CharacterAnchorEditor.test.js` :（更新。組み立てに注入を足す）
    *   **作業内容** :
        *   設計5のとおり。先頭の責務定義（3行以内）と、置き場所の理由・`__proto__` を使えない理由・同じ名前は大文字と小文字を別にすることのコメント。
        *   `resolveNextCharacterAnchorName` と接頭辞 `anchor` を中身を変えずに移す（置いたばかりの名前は今と同じ `anchor1`・`anchor2`…）。複製の名前の予備の元も同じ接頭辞の定数を使う（`'anchor'` を2か所に書かない）。`CharacterAnchorEditor` は依存 `resolveNextCharacterAnchorName`（`main.js` が `core/CharacterAnchorNameRules` から注入。`edit/ → core/` は「出元だけ」に無いので import しない）で名前を付け、先頭の責務定義・クラスの JSDoc の「名前」の項を直す。
        *   テスト：設計16の該当の項（移した場合の結果が今と同じ）。

*   [x] タスク4: 当たりと掴む所（`CharacterAnchorHitRules` 新規・`CharacterAnchorRenderer`）
    *   **監査** : あり（新しい規則と、描く側との共有）
    *   **対象ファイル** :
        *   `./js/core/CharacterAnchorHitRules.js` :（新規）
        *   `./js/core/CharacterAnchorRenderer.js` :（更新。矢印の長さの定数を移し、先を規則で求める）
        *   `./test/core/CharacterAnchorHitRules.test.js` :（新規）
    *   **作業内容** :
        *   設計6のとおり。判定の順・画面の上の大きさ・選んでいるアンカーにだけ掴む所があること・親のリンクを隠すと端は掴めないことを JSDoc に書く。
        *   `CharacterAnchorRenderer` は見た目を変えない（`test/core/CharacterAnchorRenderer.test.js` が今のまま通る）。
        *   テスト：設計16の該当の項。

*   [x] タスク5: 操作の値の計算（`CharacterAnchorTransformRules` 新規・`CharacterAnchorRules`・`CharacterPartSelectRules`）
    *   **監査** : あり（新しい計算）
    *   **対象ファイル** :
        *   `./js/core/CharacterAnchorTransformRules.js` :（新規）
        *   `./js/core/CharacterAnchorRules.js` :（更新。`toCharacterAnchorAngle` の export）
        *   `./js/core/CharacterPartSelectRules.js` :（更新。`resolvePartMoveDelta` の JSDoc に1行だけ）
        *   `./test/core/CharacterAnchorTransformRules.test.js` :（新規）
        *   `./test/core/CharacterAnchorRules.test.js` :（更新）
    *   **作業内容** :
        *   設計1(3)・設計7のとおり。式の要点（親を変えない・向きは位置によらない・`Shift` の15°はキャラ全体の角度・付け直しで画面の位置と向きが保たれる）を JSDoc に書く。パーツの変換の式・`atan2` による向きから角度への換算をこのファイルに書かない（`CharacterAnchorRules` の口を呼ぶ）。
        *   テスト：設計16の該当の項（親が回転・反転・縦横で違う倍率のパーツを含める）。

*   [x] タスク6: アンカーの手順（`CharacterAnchorEditRules`・`CharacterAnchorEditor`・`main.js`）
    *   **監査** : あり（手順・履歴・選択・注入）
    *   **対象ファイル** :
        *   `./js/edit/CharacterAnchorEditRules.js` :（更新）
        *   `./js/edit/CharacterAnchorEditor.js` :（更新）
        *   `./js/main.js` :（更新。`CharacterAnchorEditor` の注入の数行と import）
        *   `./js/core/HistoryManager.js` :（更新。`commitEdit` の JSDoc だけ）
        *   `./test/edit/CharacterAnchorEditRules.test.js` :（更新）
        *   `./test/edit/CharacterAnchorEditor.test.js` :（更新）
    *   **作業内容** :
        *   設計8のとおり。`placeCharacterAnchor` は置いたアンカーを選ぶ形に変わる（今のテストの「選択を変えない」を直す）。
        *   `HistoryManager.commitEdit` の JSDoc の `CharacterPartEditor.commitCharacterAnchors` の項に「アンカーの矢印キー」（`CharacterAnchorEditor.nudgeSelectedCharacterAnchor`）の語を足す（設計4。コメントだけ）。
        *   `main.js`：`selection: characterPartSelection`・`duplicateOffset: PASTE_OFFSET_STEP`・`resolveCharacterAnchorRename`・`resolveCharacterAnchorDuplicateName`・`resolveCharacterAnchorOffset` の注入（import を足す）。まだどこからも呼ばない口があってよい。
        *   テスト：設計16の該当の項（実物の `CharacterLibrary`・`CharacterPartEditor`・`HistoryManager`・`CharacterPartSelection` と本物の規則で組む）。

*   [x] タスク7: アンカーのツールの親に「選んでいるアンカーの親」を足す（`CharacterAnchorRules`・`CharacterAnchorTool`・`main.js`）
    *   **監査** : あり（置くときの親の決まりの変更）
    *   **対象ファイル** :
        *   `./js/core/CharacterAnchorRules.js` :（更新）
        *   `./js/core/CharacterAnchorTool.js` :（更新）
        *   `./js/main.js` :（更新。`CharacterAnchorTool` の注入1行）
        *   `./test/core/CharacterAnchorRules.test.js` :（更新）
        *   `./test/core/CharacterAnchorTool.test.js` :（更新）
    *   **作業内容** :
        *   設計9のとおり。JSDoc の親の決まりの優先（選んでいるアンカー → 選んでいるパーツ → 原点）を直す。
        *   テスト：設計16の該当の項。

*   [x] タスク8: 複製・削除・矢印キー・メニューの押せる／押せない（`main.js`・`CharacterMenuItemRules`・`KeyboardShortcuts`）
    *   **監査** : あり（キーとメニューの振り分けの変更）
    *   **対象ファイル** :
        *   `./js/main.js` :（更新。`characterShortcutActions`・メニューのつなぎ）
        *   `./js/core/CharacterMenuItemRules.js` :（更新）
        *   `./js/core/KeyboardShortcuts.js` :（更新。`ShortcutActions` の typedef の `deleteSelection`・`duplicate`・`nudgeSelection` の説明だけ）
        *   `./test/core/CharacterMenuItemRules.test.js` :（更新）
    *   **作業内容** :
        *   設計10のとおり。`main.js` の `characterShortcutActions` の前のコメントを直す。`cancel` の説明・つなぎはここで足さない（タスク12）。
        *   テスト：設計16の該当の項。

*   [x] タスク9: カーソルの場面（`CursorSceneRules`・`CursorShapeRules`）
    *   **監査** : あり（場面の判定の順に分岐を足す。ベクターエディタと共用の規則）
    *   **対象ファイル** :
        *   `./js/core/CursorSceneRules.js` :（更新）
        *   `./js/core/CursorShapeRules.js` :（更新）
        *   `./test/core/CursorSceneRules.test.js` :（更新）
        *   `./test/core/CursorShapeRules.test.js` :（更新）
        *   `./test/core/CursorSpriteRules.test.js` :（更新。新しい場面を絵の無い場面の表に足す）
    *   **作業内容** :
        *   設計11のとおり。`CURSOR_SCENE` の JSDoc の手順3（絵を持たない場面は足さない）に従う。
        *   テスト：設計16の該当の項。

*   [x] タスク10: 選んでいる・ホバーのアンカーを強調して描く（`CharacterAnchorRenderer`・`CharacterViewWiring`・`index.html`・`main.js`）
    *   **監査** : あり（レンダラーに選んでいる・ホバーのアンカーを描き分ける分岐を足す。レンダラー・配線・`index.html`・`main.js`・テストにまたがる）
    *   **対象ファイル** :
        *   `./js/core/CharacterAnchorRenderer.js` :（更新）
        *   `./js/wiring/CharacterViewWiring.js` :（更新）
        *   `./index.html` :（更新。配色の定義の2行とコメント）
        *   `./js/main.js` :（更新。色の2行）
        *   `./test/core/CharacterAnchorRenderer.test.js` :（更新）
    *   **作業内容** :
        *   設計13のとおり。`CharacterViewWiring` の先頭の責務定義・クラスの JSDoc の描き直すきっかけに `characterAnchorEditor.onChange` を足す。
        *   テスト：設計16の該当の項。

*   [x] タスク11: 選択のツールのアンカーの部品と押下の順の規則（`CharacterAnchorSelectTool` 新規・`CharacterPartSelectRules`・`CharacterAnchorRules`）
    *   **監査** : あり（新しい部品・押下の順の規則）
    *   **対象ファイル** :
        *   `./js/core/CharacterAnchorSelectTool.js` :（新規）
        *   `./js/core/CharacterPartSelectRules.js` :（更新。`resolveCharacterSelectPressAction` を足し、先頭の責務定義を直す）
        *   `./js/core/CharacterAnchorRules.js` :（更新。`listCharacterAnchorMarks` の `characterAnchorLinkDrag`）
        *   `./test/core/CharacterAnchorSelectTool.test.js` :（新規）
        *   `./test/core/CharacterPartSelectRules.test.js` :（更新）
        *   `./test/core/CharacterAnchorRules.test.js` :（更新）
    *   **作業内容** :
        *   設計1(1)(2)・設計12の `CharacterAnchorSelectTool`・`resolveCharacterSelectPressAction`・`listCharacterAnchorMarks` の項のとおり。`resolveCharacterSelectPressAction` の JSDoc に、アンカーとパーツの間の順（アンカーの当たりが外枠のハンドル・回転の範囲・パーツの本体・空いている所より先）とその理由、アンカーの当たりは `CharacterAnchorHitRules.hitTestCharacterAnchors` の結果をそのまま受けること（import しない）を書く。`resolvePartPressAction` は変えない。
        *   入力・描画にはまだつながない（`CharacterInputTracker`・`CharacterViewWiring`・`main.js` は変えない。タスク12）。
        *   テスト：設計16の該当の項（`CharacterAnchorSelectTool`・`CharacterPartSelectRules`・`characterAnchorLinkDrag` の印）。

*   [x] タスク12: 選択のツールでアンカーを押す・引くのつなぎ（`CharacterInputTracker`・`CharacterViewWiring`・`main.js`・`KeyboardShortcuts`）
    *   **監査** : あり（入力の振り分け・大きいファイルへの追記・`Esc` の鎖）
    *   **対象ファイル** :
        *   `./js/core/CharacterInputTracker.js` :（更新。設計2に挙げた行だけ）
        *   `./js/wiring/CharacterViewWiring.js` :（更新。注入・購読・引く間の点）
        *   `./js/main.js` :（更新。生成・注入・`cancel` の鎖）
        *   `./js/core/KeyboardShortcuts.js` :（更新。`ShortcutActions` の typedef の `cancel` の説明だけ）
    *   **作業内容** :
        *   設計1(1)(2)・設計2の `CharacterInputTracker` の行・設計12の `CharacterInputTracker`・`CharacterViewWiring`・`main.js` の項のとおり。押下とホバーは、タスク11の `CharacterAnchorSelectTool.probe` の結果と外枠・パーツの当たりを `resolveCharacterSelectPressAction` へ渡し、結果の種類で振り分けるだけにする（アンカーとパーツの間の順をここに書かない）。押したとき（`#handlePartPress`）は外枠に当たっても `findPartAt` を呼ぶが、ホバー（`#updatePointer`）は今のまま外枠に当たったら `findPartAt` を呼ばずパーツの当たりを `null` にして規則へ渡す（外枠のハンドルの上でパーツのホバーを出さない今の振る舞いを変えない。設計1(1)・設計2）。`CharacterInputTracker` に足した行の数を4章に書く（100行を超えたら止めて懸念事項に書く）。
        *   `main.js` の `characterShortcutActions` の `cancel`・`isCancelableDrag`・`isDragging` の前のコメントに、アンカーを引くドラッグ（`Esc` で引き始めに戻す）を足す。
        *   `KeyboardShortcuts` の `ShortcutActions` の `cancel` の説明に「キャラクターエディタでは、引いているアンカーを引き始めに戻す／アンカーの選択も外す」の文を新しく足す（今の `cancel` の説明にキャラクターエディタの文は無い。設計10。コメントだけ。表は変えない）。
        *   テスト：足さない（`CharacterInputTracker`・`wiring/`・`main.js` は開発資料の「テストを置かないもの」。`node --test` が今のまま通ることを確かめる）。

*   [x] タスク13: 一覧でアンカーを選ぶ・名前を付ける（`CharacterPartListRules`・`CharacterPartListPanel`・`CharacterPartListWiring`・`index.html`・`main.js`）
    *   **監査** : あり（ファイルをまたぐ一覧の操作の追加）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartListRules.js` :（更新）
        *   `./js/palette/CharacterPartListPanel.js` :（更新）
        *   `./js/wiring/CharacterPartListWiring.js` :（更新）
        *   `./index.html` :（更新。知らせの欄と列のコメント）
        *   `./js/main.js` :（更新。注入1行）
        *   `./js/core/CharacterAnchorNameRules.js` :（更新。`CHARACTER_ANCHOR_NAME_PROBLEM`・`isValidCharacterAnchorName` の JSDoc だけ）
        *   `./test/core/CharacterPartListRules.test.js` :（更新）
    *   **作業内容** :
        *   設計14のとおり。行のドラッグの決まり（`ItemListRowDrag`・`resolvePartDropPlace`・`resolvePartDropOrder`）は変えない。
        *   二重定義の注記：`CharacterPartListPanel` の `CHARACTER_ANCHOR_NOTICE_MESSAGES` の JSDoc に「表のキー（知らせの種類）は `CharacterAnchorNameRules.CHARACTER_ANCHOR_NAME_PROBLEM` の値の写し。文言の中の決まりの説明は `CharacterAnchorNameRules.isValidCharacterAnchorName` の写し。変えるときは両方をそろえる」（手本は `js/palette/CharacterPalette.js` の `buildZipIncompleteMessage` の JSDoc）、`CharacterAnchorNameRules` の `CHARACTER_ANCHOR_NAME_PROBLEM` の JSDoc に「値を変えるときは一覧のパネルの知らせの表のキーもそろえる」、`isValidCharacterAnchorName` の JSDoc に「変えるときは一覧のパネルの知らせの文言もそろえる」を書く（設計5・設計14）。
        *   テスト：設計16の該当の項。

*   [x] タスク14: オプションバーのアンカーの欄の規則（`CharacterAnchorFieldRules` 新規・`CharacterPartFieldRules`）
    *   **監査** : あり（新しい規則・まとまりの出す・隠すの変更）
    *   **対象ファイル** :
        *   `./js/core/CharacterAnchorFieldRules.js` :（新規）
        *   `./js/core/CharacterPartFieldRules.js` :（更新）
        *   `./test/core/CharacterAnchorFieldRules.test.js` :（新規）
        *   `./test/core/CharacterPartFieldRules.test.js` :（更新）
    *   **作業内容** :
        *   設計1(3)の欄の項・設計15の `CharacterPartFieldRules`・`CharacterAnchorFieldRules` の項のとおり。`isPartFieldGroupVisible` の第2引数は省けて既定が偽（今の呼び出しはそのまま同じ結果）。
        *   部品・配線・`index.html`・`main.js` は変えない（タスク15）。
        *   テスト：設計16の該当の項。

*   [x] タスク15: オプションバーのアンカーの欄の部品と配線（`CharacterAnchorFieldGroup` 新規・`CharacterAnchorFieldWiring` 新規・`CharacterPartFieldWiring`・`index.html`・`main.js`）
    *   **監査** : あり（新しい部品・配線、まとまりの出す・隠すの当て方の変更）
    *   **対象ファイル** :
        *   `./js/palette/CharacterAnchorFieldGroup.js` :（新規）
        *   `./js/wiring/CharacterAnchorFieldWiring.js` :（新規）
        *   `./js/wiring/CharacterPartFieldWiring.js` :（更新）
        *   `./index.html` :（更新。まとまりと手順のコメント）
        *   `./js/main.js` :（更新。配線の生成）
    *   **作業内容** :
        *   設計15の `CharacterAnchorFieldGroup`・`CharacterAnchorFieldWiring`・`CharacterPartFieldWiring`・`index.html`・`main.js` の項のとおり（判定・値の計算はタスク14の規則を呼ぶだけ）。`CharacterPartTransformGroup` は変えない。
        *   テスト：足さない（`palette/`・`wiring/`・`main.js` の見た目と操作は発注者のテストプレイ。`node --test` が今のまま通ることを確かめる）。

*   [x] タスク16: JSDoc の記載漏れの確認と作業レポートの完成
    *   **監査** : なし（確認と記録だけ）
    *   **対象ファイル** :
        *   タスク1〜15で作成・変更した `.js`（記載漏れがあれば JSDoc だけを直す）
        *   `./_log/res/261221_1848_RES_Phase20-02_Edit_Anchors.md` :（更新）
    *   **作業内容** :
        *   作成・変更した関数・クラス・メソッド・typedef の JSDoc と、新しいファイルの先頭の責務定義を確かめる（`node tools/check-rules.js` の `jsdoc`・`header` と目視）。
        *   4章の各タスクの欄がそろっているかを確かめ、5章に気づいた点を足す。2章の「開発資料の更新予定」を実装の結果に合わせて直す。

*   [x] タスク17: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   2章の「開発資料の更新予定」を、資料冒頭の記載基準に従って反映する（今の形だけを書き、Phase の番号・経緯は書かない。ファイルの責務・決まり・手順はソースに書いてあるので写さない）。反映の後に `node tools/check-rules.js` を通す。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 親が無いアンカーの判定を1か所にそろえる（`CharacterAnchorRules`・`CharacterPartListRules`）
*   **作業内容** :
    *   `CharacterAnchorRules`：内部の `findParentPart` を `findCharacterAnchorParentPart(parts, parentId)` として export（中身は同じ。JSDoc に判定の持ち主・使う所・記録の読み取りの直しとは別、を記載）。内部の呼び出し（`resolveCharacterAnchorPose`・`listCharacterAnchorMarks`）を新しい名前に直した。
    *   `CharacterPartListRules`：`listPartRowEntries` の原点のアンカー判定と `resolvePartDropOrder` の親の判定を `findCharacterAnchorParentPart` の呼び出しに直し、先頭の責務定義の import の列挙と import に `CharacterAnchorRules` を足した（行の並び・見た目・落とす場所・新しい並びは変えない）。
    *   `CharacterAnchorEditRules.appendCharacterAnchor`：JSDoc に「新しく置く値の受け付けの検査で、原点の子として扱う判定ではない」を1行足した。
    *   テスト：`CharacterAnchorRules.test.js` に `findCharacterAnchorParentPart` の3つの場合（null・undefined／今のパーツに無い／ある）と親が見つからないアンカーのキャラ全体の値。`CharacterPartListRules.test.js` に `parentId` が `undefined` のアンカーの行を足した（親が見つからない場合は既存のテストが今の結果で確かめている）。
    *   `node --test`（fail 0）・`node tools/check-rules.js`（違反 0）を通した。

### タスク2: アンカーの選択の持ち主と、取り消しのスナップショットへの写し（`CharacterPartSelection`・`CharacterPartEditor`・`HistoryManager`）
*   **作業内容** :
    *   `CharacterPartSelection`：`#selectedCharacterAnchorId`・`#hoveredCharacterAnchorId` と口（`getSelectedCharacterAnchorId`・`isCharacterAnchorSelected`・`setSelectedCharacterAnchorId`・`getHoveredCharacterAnchorId`・`setHoveredCharacterAnchorId`）を足した。`setSelectedIds` はアンカーの選択も外す（比べにも含める）。`setSelectedCharacterAnchorId(文字列)` はパーツの選択を空にする。`reset` も新しい2つを空にする。先頭の責務定義・クラスの JSDoc（同時に選ばない決まりと守る所、`getAnchorId` は `Shift` の起点）を直した。
    *   `CharacterPartEditor`：`capture` が `selectedCharacterAnchorId` を写し、`restore` は中身の `anchors` にその識別子があればアンカーを選び、なければ今あるパーツだけを選ぶ。`commitCharacterAnchors(compute, {select, groupKey} = {})`（`beginEdit` → 更新 → `select?.()` → `commitEdit(groupKey)` → 通知）。`#selection` の型とクラスの JSDoc の「履歴」の項を直した。
    *   `HistoryManager.commitEdit` の JSDoc：呼び出し元に `CharacterPartEditor.commitCharacterAnchors`（受けた `groupKey` を渡す）を足した（コメントだけ）。
    *   テスト：`CharacterPartSelection.test.js`（両向きの排他・`setSelectedIds([])`・通知回数・ホバー・`reset`）、`CharacterPartEditor.characterAnchors.test.js`（`select` と取り消し・やり直し、`capture`・`restore`、`groupKey` でまとまる）。
    *   `node --test`（fail 0）・`node tools/check-rules.js`（違反 0）を通した。

### タスク3: 名前の決まり（`CharacterAnchorNameRules` 新規・置いたばかりの名前を `CharacterAnchorEditRules` から移す）
*   **作業内容** :
    *   `js/core/CharacterAnchorNameRules.js`（新規。何も import しない）：`CHARACTER_ANCHOR_NAME_MAX_LENGTH`（64）・`CHARACTER_ANCHOR_NAME_PROBLEM`・`isValidCharacterAnchorName`・`hasCharacterAnchorName`・`resolveNextCharacterAnchorName`（中身は同じ。同じ名前の判定は `hasCharacterAnchorName` を通す）・`resolveCharacterAnchorRename`・`resolveCharacterAnchorDuplicateName`。接頭辞 `anchor` は内部の定数1つ（置いたばかりの名前と複製の予備で共有）。先頭の責務定義の後のコメントに置き場所の理由・大文字小文字は別、`__proto__` の理由は `isValidCharacterAnchorName` の JSDoc。一覧のパネルの知らせの表への二重定義の注記は設計どおり書いていない（タスク13で足す）。
    *   `CharacterAnchorEditRules`：`resolveNextCharacterAnchorName`・接頭辞を消し、先頭の責務定義から名前の番号を外した。
    *   `CharacterAnchorEditor`：import から外し、注入 `resolveNextCharacterAnchorName` を受けて使う（フィールド・JSDoc・クラスの JSDoc に1行）。`main.js`：import と注入1行。
    *   テスト：`test/core/CharacterAnchorNameRules.test.js` 新規。`CharacterAnchorEditRules.test.js` から移した場合を消した。`CharacterAnchorEditor.test.js` は組み立て2か所に注入を足した（置いたばかりの名前は今と同じ）。
    *   `node --test`（fail 0）・`node tools/check-rules.js`（違反 0）を通した。

### タスク4: 当たりと掴む所（`CharacterAnchorHitRules` 新規・`CharacterAnchorRenderer`）
*   **作業内容** :
    *   `js/core/CharacterAnchorHitRules.js`（新規。import は `CharacterAnchorRules` の `toCharacterAnchorDirection` だけ）：`CHARACTER_ANCHOR_ARROW_LENGTH_PX`（28。レンダラーから移した）・`CHARACTER_ANCHOR_MARK_HIT_PX`（8）・`CHARACTER_ANCHOR_HANDLE_HIT_PX`（8）・`CHARACTER_ANCHOR_HIT_KIND`・`resolveCharacterAnchorArrowTip(mark, viewScale)`・`hitTestCharacterAnchors({marks, selectedCharacterAnchorId, showLinks, point, viewScale})`。判定の順（矢印の先 → 親のリンクの端 → 印（後ろから））・画面の上の大きさ・掴む所は選んでいるアンカーだけ・リンクを隠すと端は掴めないことを JSDoc に書いた。
    *   `CharacterAnchorRenderer`：矢印の長さの定数を消し、矢印の先を `resolveCharacterAnchorArrowTip` で求める（見た目は変えない）。先頭の責務定義に矢印の先は `CharacterAnchorHitRules` を足した。
    *   テスト：`test/core/CharacterAnchorHitRules.test.js` 新規（矢印の先・判定の順・選んでいないアンカーに掴む所が無い・リンクを隠す・重なりは後の物・倍率 0.5/1/4 で画面上8pxの内と外）。
    *   `node --test`（fail 0）・`node tools/check-rules.js`（違反 0）を通した。

### タスク5: 操作の値の計算（`CharacterAnchorTransformRules` 新規・`CharacterAnchorRules`・`CharacterPartSelectRules`）
*   **作業内容** :
    *   `js/core/CharacterAnchorTransformRules.js`（新規）：`resolveCharacterAnchorMoveDrag`・`resolveCharacterAnchorOffset`・`resolveCharacterAnchorRotationDrag`・`resolveCharacterAnchorRelink`（式は設計1(3)のとおり。パーツの変換の式・`atan2` は書かず `CharacterAnchorRules` の口と `resolvePartMoveDelta` を呼ぶ）。式の要点（親を変えない・向きは位置によらない・Shift の15°はキャラ全体の角度・付け直しで画面の位置と向きが保たれる・逆にできないときは `null`）は先頭の責務定義の後のコメントと各関数の JSDoc に書いた。typedef `CharacterAnchorValues`。
    *   `CharacterAnchorRules`：内部の `toAngleDegrees` を `toCharacterAnchorAngle` として export（内部の2か所の呼び出しを直し、JSDoc に使う側を足した）。
    *   `CharacterPartSelectRules.resolvePartMoveDelta` の JSDoc に1行だけ足した（コードは変えない）。
    *   テスト：`CharacterAnchorTransformRules.test.js` 新規（動かす・Shift・刻み・Ctrl・親が回転＋反転＋縦横違う倍率・矢印キー・回す（Shift の15°・重なると null）・付け直し（パーツ・隠したパーツ・原点の近く・倍率・今の親と同じ・逆にできない））。`CharacterAnchorRules.test.js` に `toCharacterAnchorAngle` を足した。
    *   `node --test`（fail 0）・`node tools/check-rules.js`（違反 0）を通した。

### タスク6: アンカーの手順（`CharacterAnchorEditRules`・`CharacterAnchorEditor`・`main.js`）
*   **作業内容** :
    *   `CharacterAnchorEditRules`：`replaceCharacterAnchorValues`・`applyCharacterAnchorRelink`（並びの最後へ移す）・`applyCharacterAnchorRename`・`removeCharacterAnchor`・`buildCharacterAnchorNudgeGroupKey` を足した。先頭の責務定義を広げた。
    *   `CharacterAnchorEditor`：注入（`selection`・`duplicateOffset`・`resolveCharacterAnchorRename`・`resolveCharacterAnchorDuplicateName`・`resolveCharacterAnchorOffset`）、`getSelectedCharacterAnchor`、`describeCharacterAnchorEditState`、`placeCharacterAnchor`（置いたアンカーを `select` で選ぶ）、引く手順（`begin`／`preview`／`end`／`cancel`。引く間の並びは控えに持ち `getCharacterAnchors` が返す）、`updateCharacterAnchor`・`relinkCharacterAnchor`・`renameCharacterAnchor`（知らせ）・`duplicateSelectedCharacterAnchor`・`deleteSelectedCharacterAnchor`・`nudgeSelectedCharacterAnchor`、`getCharacterAnchorNotice`、`onChange`。先頭の責務定義・クラスの JSDoc を直した。
    *   `HistoryManager.commitEdit` の JSDoc に「アンカーの矢印キー `CharacterAnchorEditor.nudgeSelectedCharacterAnchor`」を足した（コメントだけ）。
    *   `main.js`：import 2行（名前の規則2つ・`resolveCharacterAnchorOffset`）と `CharacterAnchorEditor` の注入6項目。
    *   テスト：`CharacterAnchorEditRules.test.js`（新しい5関数）、`CharacterAnchorEditor.test.js`（置くと選ばれ取り消しで選択も戻る・引く間の並びと1件の確定・中断・キャラクターが替わったら書かない・欄・付け直しの行が新しい親の一番下（`buildPartRows`）・名前の受け付けと知らせ・複製・消す・矢印キーがまとまる）。
    *   `node --test`（8070件 fail 0）・`node tools/check-rules.js`（違反 0）を通した。

### タスク7: アンカーのツールの親に「選んでいるアンカーの親」を足す（`CharacterAnchorRules`・`CharacterAnchorTool`・`main.js`）
*   **作業内容** :
    *   `CharacterAnchorRules`：`resolveCharacterAnchorParent`・`resolveCharacterAnchorPlacement` に省ける `selectedCharacterAnchor`（既定 `null`）を足した。あれば `findCharacterAnchorParentPart(parts, selectedCharacterAnchor.parentId)` を親にし（選んでいるパーツは見ない）、無ければ今までどおり。JSDoc に優先（選んでいるアンカー → 選んでいるパーツ → 原点）を書いた。
    *   `CharacterAnchorTool`：注入 `getSelectedCharacterAnchor`（省ける。既定は `() => null`）を `selectedCharacterAnchor` として規則へ渡す。`main.js`：その注入1行（`characterAnchorEditor.getSelectedCharacterAnchor()`）。
    *   テスト：`CharacterAnchorRules.test.js`（親がパーツ・原点・見つからない・`null`／省略、置く値）、`CharacterAnchorTool.test.js`（選んでいるアンカーの親に置く・原点・`null`）。
    *   `node --test`（8079件 fail 0）・`node tools/check-rules.js`（違反 0）を通した。

### タスク8: 複製・削除・矢印キー・メニューの押せる／押せない（`main.js`・`CharacterMenuItemRules`・`KeyboardShortcuts`）
*   **作業内容** :
    *   `main.js`：`characterShortcutActions` の `deleteSelection`・`duplicate`・`nudgeSelection` と、メニューの `deleteSelectionOrVertices` を、先に `characterAnchorEditor` の口（`deleteSelectedCharacterAnchor`・`duplicateSelectedCharacterAnchor`・`nudgeSelectedCharacterAnchor`）を呼び、偽のときだけパーツの口へ進む形にした（`duplicate` は常に `true`）。メニューの事実に `characterAnchors: characterAnchorEditor.describeCharacterAnchorEditState()` を足し、前のコメントを直した。
    *   `CharacterMenuItemRules`：`facts.characterAnchors.hasSelection`（省くと偽）を足し、真のとき複製・削除を押せ、重なり順の4つ（定数 `NO_REORDER`）と横・縦に反転を押せなくした。JSDoc を直した。
    *   `KeyboardShortcuts`：`ShortcutActions` の `deleteSelection`・`duplicate`・`nudgeSelection` の「キャラクターエディタでは…」にアンカーの動きを足した（コメントのみ）。
    *   `test/core/CharacterMenuItemRules.test.js`：アンカーを選んでいるときの複製・削除・反転・重なり順のテストを1件足した。
    *   `node --test`（8080件合格）・`node tools/check-rules.js`（違反0件）を実行した。

### タスク9: カーソルの場面（`CursorSceneRules`・`CursorShapeRules`）
*   **作業内容** :
    *   `CursorSceneRules`：`CURSOR_SCENE` に `CHARACTER_ANCHOR_MOVE`・`_ROTATE`・`_LINK`・`_LINKING` を足した（絵は持たない。`CursorSpriteRules`・`CURSORS.md` は変えていない）。`CursorSceneInput` に省ける `characterAnchorTarget`（`{kind, dragging, angle}|null`）を足し、`resolveCursorScene` の `heldScene` の後・モードの振り分けの前に、選択のモードで `characterAnchorTarget` があれば `resolveCharacterAnchorScene`（印→MOVE、矢印→ROTATE（`angle`を場面へ）、リンク→引いていればLINKING・そうでなければLINK、知らない種類は `null`＝今までの判定へ）を足した。JSDoc（`CursorScene.angle`・判定の順）を直した。
    *   `CursorShapeRules`：`SCENE_CURSORS` に MOVE=`move`・ROTATE=`resolveRotationCursor(SCALE_HANDLE_NAMES.NE, angle + π/4)`（JSDocに+45°の理由）・LINK=`grab`・LINKING=`grabbing`を足し、`SCALE_HANDLE_NAMES` を import に足した（先頭の import 列挙は既に `ScaleHandleRules.js` を含む）。
    *   テスト：`CursorSceneRules.test.js`（アンカーの当たりの場面・優先順・選択のモード以外・形の表）、`CursorShapeRules.test.js`（新しい4つの形）、`CursorSpriteRules.test.js`（絵の無い場面の表に4つ）を更新した。
    *   `node --test`（8087件合格）・`node tools/check-rules.js`（違反0件）を実行した。
    *   監査の修正：`resolveCursorScene` のローカル変数 `anchorScene` を、用語の決まり（アンカーを指す名前に `CharacterAnchor`/`characterAnchor` を含める）に合わせ `characterAnchorScene` に直した。ほかに合わない名前は無かった。

### タスク10: 選んでいる・ホバーのアンカーを強調して描く（`CharacterAnchorRenderer`・`CharacterViewWiring`・`index.html`・`main.js`）
*   **作業内容** :
    *   `CharacterAnchorRenderer.drawCharacterAnchors`：省ける `selectedCharacterAnchorId`・`hoveredCharacterAnchorId`・`colors.selected`・`colors.hover` を足した。ホバーのアンカーは縁取りより先に `colors.hover` の太い線（画面上7px）、選んでいるアンカーの印・矢印は `colors.selected` の線（画面上2.5px）で描く。省くと今の見た目。JSDoc・typedef を直した。
    *   `CharacterViewWiring`：`characterAnchorEditor.onChange` の購読で描き直し、`selection.getSelectedCharacterAnchorId()`・`getHoveredCharacterAnchorId()` を渡す。型・JSDoc（描き直すきっかけ）を直した。
    *   `index.html`：`--color-character-anchor-selected`（`#ffe14d`）・`--color-character-anchor-hover` と、配色の列挙のコメント。`main.js`：`characterAnchorColors` に2行。
    *   テスト：`CharacterAnchorRenderer.test.js` にホバー・選択・省略の3件を足した。
    *   `node --test`・`node tools/check-rules.js` を実行した。

### タスク11: 選択のツールのアンカーの部品と押下の順の規則（`CharacterAnchorSelectTool` 新規・`CharacterPartSelectRules`・`CharacterAnchorRules`）
*   **作業内容** :
    *   `js/core/CharacterAnchorSelectTool.js` を新規作成（import は `CharacterAnchorRules`・`CharacterAnchorHitRules`・`CharacterAnchorTransformRules` だけ）。`probe`・`describeCursorTarget`・`press`・`start`・`follow`・`finish`・`cancel`・`getCursorTarget`・`getCharacterAnchorLinkDragView`・`onChange`。印を押すと選び（矢印・リンクは選択そのまま）、押した時点のアンカーの写し・押した位置・引き始めのパーツの並びを控えに持つ。値の式は `CharacterAnchorTransformRules` の口を呼ぶだけ。親のリンクの端は離したとき `moved` で付け直しの結果が `null` でなければ `relinkCharacterAnchor` を1回。
    *   `CharacterPartSelectRules.resolveCharacterSelectPressAction({characterAnchorHit, hit, isSelected, additive, frameHit})` を足し、先頭の責務定義を直した（import は変えない。`resolvePartPressAction` は変えない）。JSDoc に順と理由・アンカーの当たりは import せず結果を受けることを書いた。
    *   `CharacterAnchorRules.listCharacterAnchorMarks` に省ける `characterAnchorLinkDrag` を足した（そのアンカーの `linkX`・`linkY` だけをその点にする）。
    *   テスト：`test/core/CharacterAnchorSelectTool.test.js`（新規）・`CharacterPartSelectRules.test.js`・`CharacterAnchorRules.test.js` に追記。`node --test` 8110件全合格、`node tools/check-rules.js` 合格。入力・描画にはつないでいない（タスク12）。

### タスク12: 選択のツールでアンカーを押す・引くのつなぎ（`CharacterInputTracker`・`CharacterViewWiring`・`main.js`・`KeyboardShortcuts`）
*   **作業内容** :
    *   `CharacterInputTracker`：注入 `characterAnchorSelectTool`（省くと `null`）。`#handlePartPress` を「アンカーの当たり（`#probeCharacterAnchor`）・外枠・`findPartAt` を集める → `resolveCharacterSelectPressAction` → 種類で振り分け」に直した（`'characterAnchor'`・`scaleSelection`・`rotateSelection` はダブルクリックの記録を捨てる。外枠に当たっても `findPartAt` を呼ぶ）。`#updatePointer` は同じ規則で振り分け、外枠に当たったら今のまま `findPartAt` を呼ばずパーツの当たりを `null` にして渡す。アンカーならアンカーのホバー・カーソルの材料（`#pointerCharacterAnchorTarget`）を持ちパーツのホバーと押したら起きることの控えは `null`。`#beginLeftDrag` の click 抑止を `'characterAnchor'` なら `'always'`、`#startLeftDrag`・`#followLeftDrag`・`#finishLeftDrag`・`#cancelLeftDrag` に `tool.start`・`follow`・`finish`・`cancel` の分岐、`isCancelableDrag()` に `'characterAnchor'`、`cancelCharacterAnchorDrag()`、`clearSelection()` がアンカーの選択も外して真を返す形、`refreshCursor` の入力に `characterAnchorTarget`（`#resolveCharacterAnchorCursorTarget`）、`#clearPointer` にアンカーのホバーの解除。クラス・メソッドの JSDoc・責務定義を直した。足した行は実コードの差分で追加125行・削除33行（正味+92行。JSDoc・コメントを含む。100行以内）。
    *   `CharacterViewWiring`：注入 `characterAnchorSelectTool`、その `onChange` で描き直し、`listCharacterAnchorMarks` に `characterAnchorLinkDrag`（`getCharacterAnchorLinkDragView()`）を渡す。型・JSDoc を直した。
    *   `main.js`：`CharacterAnchorSelectTool` の import・生成と `CharacterInputTracker`・`CharacterViewWiring` への注入、`cancel` の鎖に `characterInputTracker.cancelCharacterAnchorDrag()`（`cancelTransformDrag` の次）、前のコメントの直し。タスク8の指摘（`// 複製・削除・矢印キー…` の2行の字下げ）を前後に合わせた。
    *   `KeyboardShortcuts`：`ShortcutActions` の typedef の `cancel` の説明に、キャラクターエディタでの動き（引いているアンカーを引き始めに戻す／アンカーの選択も外す）を足した（コメントだけ）。
    *   `node --test` 8110件全合格、`node tools/check-rules.js` 合格。

### タスク13: 一覧でアンカーを選ぶ・名前を付ける（`CharacterPartListRules`・`CharacterPartListPanel`・`CharacterPartListWiring`・`index.html`・`main.js`）
*   **作業内容** :
    *   `CharacterPartListRules`：`resolvePartRowViews` に省ける `isCharacterAnchorSelected`（既定は常に偽）。アンカーの行の見た目に `selected` を足した（`resolvePartRowHighlight` がアンカーの行も拾う）。typedef・JSDoc を直した。
    *   `CharacterPartListPanel`：必須の注入 `onCharacterAnchorRowClick`・`onCharacterAnchorNameEditRequest`・`onCharacterAnchorNameCommit`。`click`・`dblclick` でパーツの行が無いとき `#findCharacterAnchorRowId` で引いて呼ぶ（`mousedown` は今のまま）。アンカーの行にも `selected` を書き、`getSelectedRowIds` はアンカーの行の識別子も返す。名前の欄の控えに行の種類を持ち、確定をアンカーの行なら `onCharacterAnchorNameCommit` へ。`#character-anchor-notice` を解決し `renderCharacterAnchorNotice(notice)`（変わったかを返す）、文言の表 `CHARACTER_ANCHOR_NOTICE_MESSAGES`（キー・決まりの説明の二重定義の注記を JSDoc に書いた）。クラスの JSDoc・責務定義を直した。
    *   `CharacterAnchorNameRules`：`CHARACTER_ANCHOR_NAME_PROBLEM`・`isValidCharacterAnchorName` の JSDoc に二重定義の注記（一覧のパネルの知らせの表のキー・文言もそろえる）を足した（コメントだけ）。
    *   `CharacterPartListWiring`：アンカーの行のクリック（行のドラッグ直後の click は捨てる → `resolveRowPressAction`（`toPartListRowMode`）で `NONE` なら何もしない・キャンバス移動なら選択のツールへ → `setSelectedCharacterAnchorId(id)` → `sync({allowScroll: false})`。修飾キーは見ない）、名前のダブルクリック（`canStartNameEdit` → 今の名前で欄）、確定（`renameCharacterAnchor`。`isDragging()`・ロック中を見ない）、`sync` で `isCharacterAnchorSelected` と知らせを渡し、知らせの表示が変わったら注入 `relayoutPanels` を呼ぶ、`characterAnchorEditor.onChange` の購読。クラスの JSDoc を直した。
    *   `index.html`：`#character-part-list` の後に `<p id="character-anchor-notice" class="canvas-notice" hidden></p>`、列のコメントを直した。`main.js`：`CharacterPartListWiring` の注入 `relayoutPanels: () => characterSidePanelWiring.relayout()`。
    *   テスト：`test/core/CharacterPartListRules.test.js` に、アンカーの行の `selected`（既存の2件の期待値に `selected: false` を足した）と選んだアンカーが `resolvePartRowHighlight` に入る場合を足した。
    *   `node --test` 8111件全合格、`node tools/check-rules.js` 合格。

### タスク14: オプションバーのアンカーの欄の規則（`CharacterAnchorFieldRules` 新規・`CharacterPartFieldRules`）
*   **作業内容** :
    *   `CharacterPartFieldRules`：`isPartFieldGroupVisible(mode, characterAnchorSelected = false)`（選択のツールでアンカー未選択のとき真）、`isCharacterAnchorFieldGroupVisible(mode, characterAnchorSelected)` を足し、JSDoc に「2つで出す・隠すの1か所」と書いた。内部の `parseFieldNumber` を `parsePartFieldNumber` として export。先頭の責務定義を直した。
    *   `CharacterAnchorFieldRules`（新規。import は `CharacterPartFieldRules`・`CharacterAnchorRules`・`CharacterPartValueRules`）：`CHARACTER_ANCHOR_FIELD`・`buildCharacterAnchorFieldView`・`resolveCharacterAnchorFieldInput`（設計1(3)のとおり。全体の欄は `findCharacterAnchorParentPart` で親を引き `toCharacterAnchorRelativePose` で戻す）。
    *   テスト：`CharacterAnchorFieldRules.test.js`（新規：表示・受け付け・同じ値・全体の欄の往復（回転・反転・縦横で違う倍率）・親が逆にできないとき）、`CharacterPartFieldRules.test.js`（まとまりの出す・隠す・`parsePartFieldNumber`）。`node --test` 全件合格、`check-rules` 合格。

### タスク15: オプションバーのアンカーの欄の部品と配線（`CharacterAnchorFieldGroup` 新規・`CharacterAnchorFieldWiring` 新規・`CharacterPartFieldWiring`・`index.html`・`main.js`）
*   **作業内容** :
    *   `js/palette/CharacterAnchorFieldGroup.js`（新規。何も import しない）：`#character-anchor-field-group` の6つの欄、`render(view)`・`setVisible(visible)`、欄の `change` で `onFieldChange(field, text)`（偽なら書き戻す）、フォーカス中の欄は書き換えない、`blur` で書き戻す。欄の名前は `CHARACTER_ANCHOR_FIELD` の写し（二重定義の注記を書いた）。
    *   `js/wiring/CharacterAnchorFieldWiring.js`（新規）：`characterAnchorEditor`・`partEditor`・`selection`・モードの購読。同期は `buildCharacterAnchorFieldView` と `isCharacterAnchorFieldGroupVisible(mode, 選んでいるアンカーがあるか)`、確定は `resolveCharacterAnchorFieldInput` → `updateCharacterAnchor`。
    *   `CharacterPartFieldWiring`：`isPartFieldGroupVisible(getMode(), selection.getSelectedCharacterAnchorId() !== null)`（`selection` の型と JSDoc に足した）。
    *   `index.html`：`#character-option-row` の `#character-part-transform-group` の後に `#character-anchor-field-group`（全体・相対のX・Y・角度の6欄、`type="number" step="any"`、`title` で意味）。手順のコメントの4を直した。`main.js`：import と `CharacterAnchorFieldWiring` の生成。
    *   テスト：足していない。`node --test` 全件合格、`node tools/check-rules.js` 合格。

### タスク16: JSDoc の記載漏れの確認と作業レポートの完成
*   **作業内容** :
    *   `node tools/check-rules.js`（`jsdoc`・`header` を含む）が違反0件で合格することを確かめた。タスク1〜15の4章の欄がそろっていることを確かめた。ソースは変えていない（JSDoc の直しは不要だった）。
    *   2章の「開発資料の更新予定」に、実装の結果に追加・変更が無いことを1行足した。5章に「識別子は衝突しない前提」を足した（タスク13の監査の観点外メモ）。

### タスク17: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` 2章「責務の持ち主」を、2章の更新予定のとおりに直した：パーツの選択の行をパーツとアンカーの選択（`selectedCharacterAnchorId` の写し・戻しを含む）に、`CharacterAnchorRules` の行に `findCharacterAnchorParentPart` の判定を足した、アンカーの並びを書く行の括弧を直した、新しい行2つ（`CharacterAnchorNameRules`・`CharacterAnchorTransformRules`）を足した、オプションバーのまとまりの行に `isCharacterAnchorFieldGroupVisible` を足した。1章・3章は変えていない。
    *   `node tools/check-rules.js` 合格（違反0件）。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの**（理由）：`js/core/RotationRules.js` の `ROTATION_SNAP_STEP`・`resolveRotationCursor` とその絵の基準の向き（`Shift` の15°と回転のカーソルを使い回すため）、`js/core/SelectionRules.js` の `resolveUserClickSelection`・`resolveMarqueeSelection`（空いている所のクリック・範囲選択の0件で `setSelectedIds` が呼ばれ、アンカーの選択も外れることの確かめ）、`js/wiring/SidePanelWiring.js` の先頭と `relayout` の JSDoc（一覧の下の知らせの欄でパネルの高さを測り直すかの確かめ）、`js/palette/CharacterPalette.js`・`js/palette/CharacterCanvasPalette.js`・`js/edit/CharacterFileOperations.js`・`js/edit/CharacterLibrary.js` の知らせの部分（`grep` だけ。キャラクターエディタの今の知らせの出し方（種類を手順が持ち、文言はパネルの部品の表、パネルの下の `.canvas-notice`）に合わせるため）、`js/core/CursorSpriteRules.js`・`test/core/CursorSpriteRules.test.js`（絵の無い場面の扱い）、`js/core/DragTracker.js`・`js/core/UnitSnapRules.js`・`js/core/KeyboardShortcuts.js` の該当の JSDoc（click の抑止・丸め・ドラッグ中のキーの受理）、`tools/check-rules.js` の先頭（検査の種類）、前の作業の RES（`_log/res/261221_1453_RES_Phase20-01_Place_Anchors.md` の設計の章。今の形の確かめ）。【前提】に書かれた前の作業の物は、着手の時点のソースで確かめ、違いは見つからなかった。
*   **親のリンクの端と印が重なるとき**：アンカーが親の置いた点（パーツの原点・キャラの原点）にちょうど重なっていると、選んだ後は判定の順（矢印の先 → 親のリンクの端 → 印）で親のリンクの端が先に当たり、親のリンクを出している間は印を引いて動かせない（付け直しになる。同じ親の上で離せば何も変わらない）。置くときは原点の近くで原点へ合わせるので起こりうる。REQ の順のとおりに作り、`L` で親のリンクを隠せば印を引ける。テストプレイで確かめてほしい（変えるなら、例：画面の上で端が印の当たりの中にあるときは端を掴めない、を足す）。
*   **カーソルの形**：親のリンクの端の `grab` は、キャンバス移動のツール・`Space` の形と同じ。矢印の先の回転の絵は、パーツの回転の範囲の絵（右上の角の向き）を矢印の向きに合わせて回したもの。見た目はテストプレイで確かめてほしい。
*   **付け直しの間の見た目**：離す所の候補（パーツ・原点）の強調は出さない（REQ に無いため）。
*   **親が見つからないアンカーを動かす・回すとき**：親の識別子（今のパーツに無い物）はそのまま残し、相対の値を原点の子として直す（判定は `findCharacterAnchorParentPart`）。前の作業のとおり、記録の読み取りで今のパーツに無い `parentId` は `null` に直るので、ふつうは起きない。
*   **名前の前後の空白**：一覧の名前の欄に入れた文字は前後の空白を除いてから確かめる（`resolveCharacterAnchorRename`）。中の空白は使えない名前として知らせる。
*   **名前の知らせが消えるとき**：アンカーの手順を次に始めたとき・開いているキャラクターが替わったときに消える（パーツの操作だけでは消えない）。
*   **アンカーを引いている途中のほかの操作**：キー・メニュー・一覧・取り消しは、今の `isDragging()` の受理判定で止まる（アンカーを引くドラッグも `CharacterInputTracker` の1つの `DragTracker` に乗せるため）。`CharacterPartEditor.canPlace()` はアンカーを引いている途中を知らないが、引いている間に中身へ書く口は呼ばれない。
*   **パーツを引く関数の使い回し**：アンカーを引く量は `CharacterPartSelectRules.resolvePartMoveDelta`（名前はパーツ）を呼ぶ。決まりを1か所に保つため（JSDoc に注記する）。
*   **複製の名前の元が使えない名前のとき**：末尾の数字を除いた部分が空・使えない名前なら `anchor` を元にする（前の作業で作った名前は `anchor1` の形なので、ふつうは起きない）。
*   **（タスク11）`CharacterAnchorSelectTool` の細部**：`press` は印のときだけ `setSelectedCharacterAnchorId` を呼ぶ。印を押すと、引き始める前でも（クリックだけでも）アンカーが選ばれる。`getCursorTarget` の `angle` は引いている間の今の値で求めたキャラ全体の角度（リンクを引く間は引き始めの角度）。`resolveArt` を注入しないと付け直しは何もしない。`resolveCharacterSelectPressAction` は引数をオブジェクトで受ける形（設計1のとおり）。
*   **（タスク12）入力の細部（目視確認を推奨）**：押したときは外枠に当たっても `findPartAt` を呼ぶが、ホバーは外枠に当たったら呼ばない（設計どおり）。アンカーを押して引き始める前はカーソルの材料にホバー時の当たりを使う（`getCursorTarget` が `null` の間）。アンカーの印・矢印・リンクの端を押して離すと click は `'always'` で抑止され、アンカーの選択は外れない。`Esc` は 変形のドラッグ → アンカーのドラッグ → 引いて置く進行 → 一覧の行のドラッグ → 選択の解除（パーツ・アンカー）の順。アンカーを引く間に `Alt` は見ない。ホバーしたアンカーの強調は引いている間も残る（`#startLeftDrag` はパーツのホバーだけ消す）。テストは置いていない（入力・配線は発注者のテストプレイで確かめる）。
*   **（タスク6）親が今のパーツに無いアンカーの複製**：`appendCharacterAnchor` の受け付けの検査（親は `null` か今のパーツ）に通らないため複製は `false`（ふつうは起きない。記録の読み取りで `null` に直る）。`updateCharacterAnchor`・`relinkCharacterAnchor`・`renameCharacterAnchor` は受け付けないとき（引いている途中など）`false` で、知らせは名前の検査（使えない・重なり）のときだけ出す。
*   **（タスク13）一覧のアンカーの行（目視確認を推奨）**：アンカーの行のクリックは修飾キーを見ず、1つ選ぶだけ（`Shift`・`Ctrl` で足さない）。アンカーの行からは行のドラッグは始まらない（`mousedown` はパーツの行だけ）。名前の編集中にほかの行を押すと欄の `blur` で確定する（パーツの行と同じ）。名前の知らせ（`#character-anchor-notice`）は一覧の下に出て、表示が変わったときに `relayoutPanels` を呼ぶ（高さの測り直し）。二重定義の注記は `CHARACTER_ANCHOR_NOTICE_MESSAGES` と `CharacterAnchorNameRules` の `CHARACTER_ANCHOR_NAME_PROBLEM`・`isValidCharacterAnchorName` の JSDoc に書いた。パネル・配線の動きはテストを置かず、発注者のテストプレイで確かめる。
*   **（タスク13）識別子は衝突しない前提**：一覧の `CharacterPartListPanel.getSelectedRowIds` は、パーツの識別子とアンカーの識別子を同じ配列に混ぜて返すので、両者の識別子が衝突しない前提になる（ソースは変えていない）。
*   **（タスク14）欄の規則の細部**：全体の欄に入れた値が今の全体の値と同じなら（往復の誤差を避けるため）`null` を返す。全体のX・Yを替えると後の値の相対のX・Yは両方とも親の相対へ戻した値になり（相対の角度は今のまま）、全体の角度を替えると相対の角度だけが変わる。親の倍率が0などで逆にできないときは `null`。部品・配線・`index.html`・`main.js` はタスク15。
*   **（タスク15）アンカーの欄（目視確認を推奨）**：アンカーを選ぶと、パーツの欄が隠れてアンカーの欄が出る（選択のツールのときだけ）。欄の数の入力・書き戻し・フォーカス中の欄の保持は `CharacterPartTransformGroup` と同じ作り。テストは置かず、発注者のテストプレイで確かめる。アンカーの欄には「混在」の表示・鍵・反転は無い。
*   **（通しの監査の指摘の直し）**：通しの監査の指摘を受けて直した。`CharacterPartEditor.restore` の局所変数 `anchorId` を `selectedCharacterAnchorId` に、名前の決まりに合わない `anchorSelected`・`#readDocumentAnchors`・`baseAnchors` を `characterAnchorSelected`・`#readDocumentCharacterAnchors`・`baseCharacterAnchors` に直した。古くなった `CharacterAnchorTool.placeAt`・`CharacterPartListWiring.#listSelectedRowIds`・`findCharacterAnchorParentPart` の JSDoc と、開発資料の `CharacterAnchorRules`・`CharacterAnchorNameRules` の行（まだ無い使い方・ソースにある説明）を直し、4章のタスク3の「タスク14以降の…」を「タスク13で足す」に直した。
