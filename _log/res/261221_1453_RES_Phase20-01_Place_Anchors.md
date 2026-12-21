# RES: 作業計画・作業レポート (Phase 20-01) : アンカーを置く・親についていく
* 参照元REQ: `./_log/req/261221_1350_REQ_Phase20-01_Place_Anchors.md`

## 1. 作業目的
キャラクターエディタで、キャラに名前付きの点「アンカー」（位置と向き）を置けるようにする。アンカーは親（パーツか原点）と、親からの相対の位置・角度だけをキャラクターの中身に保存し、キャラ全体の位置・角度は親のパーツの今の値から求める（パーツの変換の式の持ち主 `computePartTransform` を通す）。左のツールバーのアンカーのツール（`A`）でクリックした所に置き、親のパーツを動かす・回す・拡大縮小する・反転すると、画面の上でついていく。エディタの画面だけに印・線だけの矢印・親への点線（`L`・表示メニューで出す／隠す）を描き、パーツの一覧に親のパーツの直下へ1段下げた行として出す。親のパーツを消すと、画面の上の位置と向きを保って原点の子に移る。保存・取り消し・やり直しはパーツの変更と同じ履歴で行う。書き出し（キャラクターファイル）には足さない（次の作業）。

## 2. アーキテクチャ設計

### 設計0：アンカーの値の形と計算（REQ 作業手順2の「最初に書くこと」）

#### (1) 中身に持つアンカーの値の形と既定の値
*   中身（`CharacterDocument`）に `anchors: Array<CharacterAnchor>` を足す。並びは置いた順（同じ親の中で、前ほど古い）。パーツの並び（`parts`）とは別の並びにする（パーツの並びは重なり順で、`CharacterPartEditRules` の並びの計算・一覧の行のドラッグ・書き出しが「`parts` の要素はすべてパーツ」を前提にしているため）。
*   `CharacterAnchor`（持ち主は `io/CharacterSerializer`）：
    *   `id`：空でない文字列。そのキャラのパーツ・ほかのアンカーの識別子と重ならない。形は `anchor-<Date.now()の36進>-<乱数8文字>`（発行は `edit/CharacterAnchorEditor` の内部だけ。形の知識はそのメソッドに閉じる）。
    *   `name`：空でない文字列（置いたときは `anchor1`・`anchor2`…。設計0(5)）。
    *   `parentId`：`string|null`。親のパーツの識別子。`null` は原点(0, 0)。
    *   `x`・`y`：親からの相対の位置（有限の数。既定0）。親がパーツならそのパーツの元のキャンバスの座標、親が原点ならキャラ全体の座標と同じ。
    *   `angle`：親からの相対の角度（度。既定0）。親のパーツの向き＝元のキャンバスの+x からの角度。画面で時計回りが正（y が下向きの座標なので、数学の回転のままで時計回り）。0度は右（+x）向き。-180より大きく180以下（そろえ方はパーツの角度と同じ `CharacterPartValueRules.normalizePartRotation`）。
    *   知らないキーはそのまま残す（パーツと同じ決まり）。キャラ全体の位置・角度は保存しない（いつも親から求める）。
*   作る所：`createCharacterAnchor({id, name, parentId, x, y, angle})`（`io/CharacterSerializer` の新しい export。値をそのまま並べた新しいオブジェクトを返す。`edit/` は `io/` を import できないので `createPart` と同じく注入で受ける）。既定の値の持ち主は `createCharacterAnchor` と記録の読み取り（`readCharacterAnchor`）だけ。
*   `createEmptyDocument()` は `anchors: []` を持つ。
*   記録の読み取り（`readRecord`）：
    *   `document.anchors` が無い → 空の並び（アンカーを持たない、前に保存したキャラクターは今までどおり開ける）。
    *   あって配列でない（または複製できない値を含む）→ 記録は `null`（`parts` と同じ扱い。読めない記録は一覧に出さず保存先から消さないので、書き戻して壊すことを防ぐ）。
    *   要素は複製の後に読む：プレーンなオブジェクトでない・`id` か `name` が空でない文字列でない・`id` がパーツの識別子か前の要素の識別子と重なる要素は捨てる。`parentId` は読んだパーツの識別子のどれかと同じ文字列ならそのまま、そうでなければ `null`（原点。相対の値はそのまま）。`x`・`y` は有限の数でなければ0、`angle` は有限の数なら `normalizePartRotation`、そうでなければ0。知らないキーは残す。
    *   返す中身は `{format, version, parts, anchors}`（ほかの `document` のキーは今までどおり捨てる）。
*   版（`CHARACTER_FORMAT_VERSION`）は1のまま。理由：その JSDoc の基準「古い記録が今までどおり開ける足し方なら上げない／古いエディタが無視すると正しく扱えなくなる（意味が変わる・必須になる）ときだけ上げる」に照らし、`anchors` は無い記録でも空の並びで読め、今あるキー（`parts`）の意味を変えず、古いエディタが無視してもパーツは正しく描けるため（古いエディタで書き戻すとアンカーが落ちる点は懸念事項に書く）。

#### (2) 親のパーツの値から、アンカーのキャラ全体の位置と角度を求める式
*   記号：親のパーツ `P` の変換は `computePartTransform(P)` の `M(q) = p + L·q`（`p = (P.x, P.y)`、`L = R(θp)·G`、`G = diag(gx, gy)`、`gx = scaleX·(flipX ? −1 : 1)`、`gy = scaleY·(flipY ? −1 : 1)`、`θp = P.rotation`）。この式はアンカーのために書き写さず、`CharacterPartRules` の口を通す。
*   角度から向き：`u(φ) = (cos φ, sin φ)`。求めるのは `rotatePointByDegrees({x: 1, y: 0}, φ)`（`CharacterPartRules`。90°の倍数でちょうど）。向きから角度：`deg(v) = normalizePartRotation(atan2(v.y, v.x)·180/π)`。この2つは `core/CharacterAnchorRules` の内部の1か所に置く（`toCharacterAnchorDirection(angle)` は描く側も使うので export）。
*   親がパーツ：
    *   位置 `w = toPartWorldPoint(P, (x, y)) = p + L·(x, y)`。
    *   向き `v = toPartWorldVector(P, u(angle)) = L·u(angle)`（新しい口。`CharacterPartRules` の中で `computePartTransform` の結果の線形の部分（`a`・`b`・`c`・`d`。`e`・`f` を0にした変換）を内部の `applyPartTransform` で当てる）、角度 `θ = deg(v)`。
    *   展開すると `L·u(φ) = R(θp)·(gx·cos φ, gy·sin φ)` なので `θ = norm(θp + atan2(gy·sin φ, gx·cos φ))`（確かめのための展開で、ソースには書き写さない）。
    *   左右反転（`gx < 0`。縦横の倍率が同じ）：`atan2(sin φ, −cos φ) = 180° − φ` なので `θ = norm(θp + 180 − φ)`。右向き（`φ = 0`・`θp = 0`）のアンカーは180（左向き）になり、向きも鏡写しになる。縦の反転（`gy < 0`）は `θ = norm(θp − φ)`。
    *   縦横で違う倍率：向きもパーツの絵と同じく傾く。例：`scaleX = 2`・`scaleY = 1`・`θp = 0`・`φ = 45` → `atan2(sin45, 2·cos45) = atan(1/2) ≈ 26.565°`（元のキャンバスの (1, 1) の向きの線が、絵では (2, 1) の向きになるのと同じ）。
*   親が原点（`parentId === null`、または親が今のパーツに無い）：`w = (x, y)`、`θ = norm(angle)`。
*   左右対称の翼（要件4）：機体の中心を原点にして描いた翼を `A = {x: 0, y: 0, 反転なし}`・`B = {x: 0, y: 0, flipX: true}` に置く。相対の値 `(100, 20, 0)` のアンカーは、`A` では `(100, 20)`・0度、`B` では `L = diag(−1, 1)` で `(−100, 20)`・180度。位置は原点の縦線 `X = 0` で鏡写し、向き（右＝(1, 0)）も鏡写し（左＝(−1, 0)）。`A`・`B` を同じだけ回した・動かしたときも、`B` の値は `A` の値を縦線で写したものになる（テストで確かめる）。
*   親のパーツを引いている・変形している途中も、`CharacterPartEditor.getParts()`（引く間の並び）の親で求めるので、画面の上でついていく（保存の値は変わらない）。

#### (3) その逆（キャラ全体の位置と角度から、親からの相対の値）と、親を消したときに保たれることの確かめ
*   親がパーツ：位置 `q = toPartLocalPoint(P, w) = L⁻¹·(w − p)`、向き `u' = toPartLocalVector(P, u(θ)) = L⁻¹·u(θ)`（新しい口。逆の変換の線形の部分を当てる）、角度 `φ = deg(u')`。親が原点：`q = w`、`φ = norm(θ)`。
*   往復の確かめ：`M(q) = p + L·L⁻¹·(w − p) = w`。向きは `L·u(φ)` が `L·(u'/|u'|) = u(θ)/|u'|`（正の数を掛けた同じ向き）なので `deg` で `θ` に戻る。
*   `L` は逆にできる（行列式 `gx·gy` の絶対値は `0.01²` 以上）。`toPartLocalPoint`・`toPartLocalVector` が `null`（有限でない値の場合だけ）なら、親を原点にして `w`・`θ` をそのまま相対の値にする（置く値が求まらないことを無くすため）。
*   親を消したとき：消す前のパーツの並びで `(w, θ)` を (2) で求め、`{...anchor, parentId: null, x: w.x, y: w.y, angle: θ}` にする（識別子・名前・知らないキーはそのまま）。原点の子は (2) で `(x, y, norm(angle))` を返すので、消した後の画面の位置と向きは消す前と同じ数になる（`θ` はすでに `norm` 済みで、`norm` はそろった値を変えない）。取り消すと消す前の中身（元の親）に戻る（スナップショットは中身の全体）。

#### (4) 置くときの親の決まりと、置く値
*   位置：`resolvePartDropPoint({world, viewScale, activeStep, ctrl})`（`CharacterPartRules`。パーツを置くときと同じ決まり：スナップの刻みへ丸める・`Ctrl` で丸めない・原点の近くでは原点に合わせる。式を写さない）。
*   親（`pickSelectedParts(parts, isSelected)` で選んでいるパーツを並びの順に取り出す。隠したもの・絵が無いものも含む）：
    *   0枚 → 原点（`null`）。1枚 → そのパーツ。
    *   2枚以上 → `findPartAt({parts: 選んでいるパーツ, resolveArt, point: クリックした所（丸める前の world）, viewScale, tolerancePx})` を `isSelected` を渡さずに呼ぶ（選んでいるパーツの中だけを、塗った内側を含めて手前から調べる＝「クリックした所に絵があるもののうち一番手前」。表示しているパーツだけが当たり、`empty`・`missing` は印の四角で当たる＝画面の選択の当たりの決まりのまま）。当たればそのパーツ、当たらなければ選んでいるパーツのうち一番手前（並びの最後）。
*   相対の値：(3) の逆の式で、位置 = 丸めた点、角度 = 0（キャラ全体で右向き）から求める。
*   結果は `{parentId, x, y, angle}`（`CharacterAnchorPlacement`）。名前・識別子は手順（`CharacterAnchorEditor`）が付ける。

#### (5) 置いたばかりの名前
*   そのキャラのアンカーの名前の集まりに無い `anchor<n>` のうち、`n = 1, 2, …` の一番小さいもの（例：`anchor1`・`anchor3` があれば `anchor2`）。名前の変更は次の作業。

### 設計1：大きいファイルに積み増さない分け方（REQ 作業手順2の「次に書くこと」）

| 中身 | 置き場所 | 理由 |
| --- | --- | --- |
| アンカーの値の形・既定の値・読み取り | `js/io/CharacterSerializer.js`（更新） | 中身の形式の持ち主（2章）。 |
| 向き（ベクトル）をパーツの変換の線形の部分で写す・逆へ戻す | `js/core/CharacterPartRules.js`（更新。`toPartWorldVector`・`toPartLocalVector`） | パーツの変換を点・外枠へ当てる計算の持ち主（2章）。アンカー側で `a`・`b`・`c`・`d` を読まない。 |
| キャラ全体の位置・角度、相対の値への戻し、角度と向き、置くときの親と置く値、描く印の位置と親のリンクの先、親を消したときの付け替え | `js/core/CharacterAnchorRules.js`（新規。状態を持たない関数） | `node --test` で確かめる計算を1か所に置く。`core/` なので `CharacterPartRules` を import できる。 |
| 名前の番号・並びへの足し方（親があるか・識別子の重なり） | `js/edit/CharacterAnchorEditRules.js`（新規。状態を持たない関数） | 手順（`edit/`）が使う規則。`edit/ → core/` は表の「出元だけ」に無いファイルでは import できないので `edit/` に置く。 |
| 置く手順（識別子の発行・名前・値を作る・1件の取り消し）とアンカーの並びの照会 | `js/edit/CharacterAnchorEditor.js`（新規） | `CharacterPartEditor`（764行）に積まない。中身へ書くのは `CharacterPartEditor.commitCharacterAnchors` を呼ぶだけ。 |
| アンカーのツールの押下（規則で置く値を求めて手順へ渡す） | `js/core/CharacterAnchorTool.js`（新規。状態を持たない処理の部品） | `CharacterInputTracker`（1058行）に計算と材料集めを書かない。入力はクリックの位置を渡すだけ。 |
| 印・矢印・親のリンクを描く | `js/core/CharacterAnchorRenderer.js`（新規。状態を持たないレンダラー） | `CharacterPartOverlayRenderer` はパーツの重ね描きの担当なので分ける。 |
| 一覧の行（アンカーの行・1段下げ）・落とす場所・行の押下のモード | `js/core/CharacterPartListRules.js`（更新。139行） | 今の一覧の規則の持ち主（小さいファイル）。 |
| 行の落とす場所の直し（まとまりの境目） | `js/wiring/ItemListRowDrag.js`（更新。注入の口を1つ足す） | 行のドラッグの進行は図形の一覧と共用。省けば今のまま（ベクターエディタは変わらない）。 |
| アンカーの行の表示 | `js/palette/CharacterPartListPanel.js`（更新） | パーツの一覧のUI部品。 |
| 親のリンクの表示の状態 | `js/core/DisplayState.js`（更新） | 表示の切り替えの状態の持ち主。 |
| アンカーのツールの操作モードの値 | `js/core/InputModes.js`（更新。`CharacterOperationMode` を新しく足す） | `OperationMode` に足すとベクターエディタの `InputTracker.setMode` が受け、`ToolRules` などのテスト（全部の `OperationMode` を回す）が変わるため、キャラクターエディタだけの値の組を別に置く。`CursorSceneRules`・`KeyboardShortcuts`・`CharacterToolRules`・`CharacterInputTracker` は `InputModes` だけを import すれば済む。 |

*   `js/main.js` に足す行（生成・注入・つなぎだけ）と理由：
    *   import 3行（`CharacterAnchorEditor`・`CharacterAnchorTool`・`releaseCharacterAnchors`）。
    *   `CharacterPartEditor` の注入に `releaseCharacterAnchors`（import した関数をそのまま渡す）の1行（パーツを消すときの付け替えの計算は `core/` の規則で、`edit/` は import できないので注入で渡す）。
    *   `CharacterAnchorEditor` の生成（数行。変数名は `characterAnchorEditor`。`characterLibrary`・`partEditor`・`createCharacterAnchor: CharacterSerializer.createCharacterAnchor`）。
    *   `CharacterAnchorTool` の生成（数行。変数名は `characterAnchorTool`。`getParts`・`selection`・`resolveArt`・`getUnitSnapStep`・`hitTolerancePx`・`placeCharacterAnchor`）と、`CharacterInputTracker` の注入 `placeCharacterAnchorAt` の1行。
    *   アンカーの色の読み取り（`rootStyle.getPropertyValue` の3行。`partOverlayColors` と同じ形）と、`CharacterViewWiring` の注入 `characterAnchorEditor`・`characterAnchorColors` の2行、`CharacterPartListWiring` の注入 `characterAnchorEditor` の1行。
    *   `characterShortcutActions` の `toggleCharacterAnchorLinks`（`displayState.toggleCharacterAnchorLinks()` を呼んで `true`）の数行と、その前のコメントの直し（キーの表に足すと注入の抜けで `KeyboardShortcuts` の生成が例外になるため同じタスクで足す）。
*   `js/core/CharacterInputTracker.js` に足す行と理由：受けるモードの一覧に `CharacterOperationMode.CHARACTER_ANCHOR` の1行、注入 `placeCharacterAnchorAt` の受け取り（フィールド・引数・既定の数行）、`#handleMouseDown` の画面の移動の判定の後に「左ボタンでアンカーのツールなら、キャラクターの座標・表示倍率・`Ctrl` を `placeCharacterAnchorAt` へ渡して終わる」の数行（押下の振り分け。今の `#handleMouseDown` はモードを見ずに左ボタンを `#handlePartPress` へ渡すので、この振り分けが無いとアンカーのツールの間もパーツを選ぶ・引く）、JSDoc の直し。判定・計算は持たない。振り分けの数行はタスク5で「何もせずに返す」形で足し、タスク6でその中を `placeCharacterAnchorAt` の呼び出しにする。
*   `js/edit/CharacterLibrary.js` は変えない（中身を解釈せず持つ。`anchors` は `CharacterSerializer` の読み取りと `CharacterPartEditor` の書き込みで扱う）。
*   `js/edit/CharacterPartEditor.js` に足す行と理由：注入 `releaseCharacterAnchors`（フィールド・引数）、アンカーの並びを1件の取り消しで中身へ書く口 `commitCharacterAnchors(compute)`（`beginEdit` → 中身の更新 → `commitEdit` → 通知の手順はこのクラスだけが持つので、ほかで書き写さない）、`deleteSelected` で消すパーツを親に持つアンカーを付け替える（消すのと同じ1件にするため）。`#commitParts` に省ける引数を1つ足す。アンカーの手順（置く・名前・識別子）は書かない。

### 設計2：アンカーの値と読み取り（`js/io/CharacterSerializer.js` 更新）
*   `CharacterAnchor` の typedef（設計0(1)。角度の向き・単位・親が原点のときの意味・保存しないキャラ全体の値を JSDoc に書く）、`CharacterDocument.anchors` を足す。
*   `createCharacterAnchor({id, name, parentId, x, y, angle})`：新しいオブジェクト（JSDoc に「アンカーを新しく作る所はここだけ（複製は次の作業）。既定の値の持ち主はここと `readCharacterAnchor`」）。
*   内部の `readCharacterAnchor(anchor, partIds)`・`readCharacterAnchors(anchors, partIds)`（設計0(1)の読み取り）。`readRecord` の決まりの箇条書きに `anchors` を足す。`createEmptyDocument` に `anchors: []`。
*   `CHARACTER_FORMAT_VERSION` の JSDoc に、アンカーの値のキーを足す手順（`CharacterAnchor`・`readCharacterAnchor`・`createCharacterAnchor`。キャラクターファイルに書くかは `io/CharacterModuleExporter` で決める）と、`anchors` を足しても版を上げない理由を書く。
*   先頭の責務定義は今のまま（形・読み取りの担当のまま）。

### 設計3：向きの写し方（`js/core/CharacterPartRules.js` 更新）
*   `toPartWorldVector(part, vector)`：元のキャンバスの座標の向き（ベクトル）を、パーツの変換の線形の部分（反転と拡大縮小 → 回転。位置は足さない）でキャラクターの座標の向きへ写す。
*   `toPartLocalVector(part, vector)`：その逆（逆の変換の線形の部分）。逆にできなければ `null`。
*   どちらも `computePartTransform`・内部の `applyPartTransform`・`invertPartTransform` を通す（式を写さない）。`computePartTransform` の JSDoc の「すべてこの関数の結果を通す」の並びに、向き（アンカーの向き）を足す。先頭の責務定義（5行目までに閉じる形）に「向きを写すこと」を足す。

### 設計4：アンカーの計算の規則（`js/core/CharacterAnchorRules.js` 新規）
*   責務：アンカーの親からの相対の値とキャラ全体の位置・角度の行き来、角度と向き、置くときの親と置く値、描く印の位置と親のリンクの先、親のパーツを消したときの付け替えを、状態を持たない関数として求める。DOM・保存先・履歴を知らない。
*   import：`CharacterPartRules`（`toPartWorldPoint`・`toPartLocalPoint`・`toPartWorldVector`・`toPartLocalVector`・`rotatePointByDegrees`・`findPartAt`・`resolvePartDropPoint`）・`CharacterPartValueRules`（`normalizePartRotation`）・`CharacterPartSelectRules`（`pickSelectedParts`）。
*   型：`CharacterAnchorPose = {x, y, angle}`（位置と角度。角度は度・時計回りが正・-180より大きく180以下）、`CharacterAnchorPlacement = {parentId: string|null, x, y, angle}`（相対の値）、`CharacterAnchorMark = {id, x, y, angle, linkX, linkY}`（描く印。キャラ全体の値と親のリンクの先）。アンカー・パーツの形の持ち主は `io/CharacterSerializer`（表の都合で型参照せず、読む項目だけを書く）。
*   関数（export）：
    *   `toCharacterAnchorDirection(angle)`：設計0(2)の `u(φ)`。
    *   `toCharacterAnchorWorldPose(parent, relative)`：`parent` はパーツか `null`（原点）。設計0(2)。
    *   `toCharacterAnchorRelativePose(parent, world)`：設計0(3)。逆にできなければ `null`。
    *   `resolveCharacterAnchorPose(anchor, parts)`：`parentId` のパーツを `parts` から引いて `toCharacterAnchorWorldPose`（見つからなければ原点）。
    *   `listCharacterAnchorMarks({anchors, parts})`：アンカーの並びの順の `CharacterAnchorMark`。親のリンクの先は、親がパーツなら `toPartWorldPoint(親, {x: 0, y: 0})`（置いた点）、原点なら (0, 0)。隠したパーツに付けたアンカーも入れる。
    *   `resolveCharacterAnchorParent({parts, isSelected, resolveArt, point, viewScale, tolerancePx})`：設計0(4)の親（パーツか `null`）。
    *   `resolveCharacterAnchorPlacement({parts, isSelected, resolveArt, world, viewScale, activeStep, ctrl, tolerancePx})`：設計0(4)の `CharacterAnchorPlacement`（位置を丸め、親を決め、相対の値を求める。逆にできなければ原点の子）。
    *   `releaseCharacterAnchors({parts, anchors, removedIds})`：設計0(3)。`removedIds` のパーツを親に持つアンカーを原点の子にした並び（付け替えないアンカーは元の順のまま前に、付け替えたアンカーは元の順のまま後ろ＝一覧の原点のアンカーの行の一番下）。該当が無ければ `null`。引数を書き換えない。
*   置き場所の理由・設計0の式の要点（角度の向き・反転・縦横で違う倍率・往復）を、先頭の責務定義とは別のブロックコメントと各関数の JSDoc に書く（次の作業の選ぶ・動かす・数値の欄・書き出しが使う口であることも）。

### 設計5：置く手順（`js/edit/CharacterAnchorEditRules.js`・`js/edit/CharacterAnchorEditor.js` 新規、`js/edit/CharacterPartEditor.js` 更新）
*   `CharacterAnchorEditRules`（import しない）：
    *   `resolveNextCharacterAnchorName(anchors)`：設計0(5)。
    *   `appendCharacterAnchor({parts, anchors, anchor})`：`anchor.id` がパーツ・アンカーの識別子と重なる、`anchor.parentId` が `null` でも今のパーツの識別子でもないときは `null`。そうでなければ最後に足した新しい並び。
*   `CharacterAnchorEditor`（import は `CharacterAnchorEditRules` だけ。`core/`・`io/`・DOM を知らない）：
    *   依存（注入）：`characterLibrary`（`getOpenDocument`）・`partEditor`（`commitCharacterAnchors`）・`createCharacterAnchor`（`CharacterSerializer.createCharacterAnchor`）。
    *   `getCharacterAnchors()`：開いている中身のアンカーの並び（読み取り用。無ければ空の配列）。
    *   `placeCharacterAnchor(placement)`：`partEditor.commitCharacterAnchors((document) => …)` の中で、識別子を発行し（今のパーツとアンカーの識別子と重ならない。内部の `#issueCharacterAnchorId`）、名前を `resolveNextCharacterAnchorName`、値を `createCharacterAnchor` で作り、`appendCharacterAnchor` の結果を返す。置いたか（真偽）を返す。選択は変えない。
    *   クラスの JSDoc に、中身へ書くのは `commitCharacterAnchors` だけ（履歴の積み方を持たない）・次の作業で選ぶ・動かす・消す・複製をここに足すことを書く。
    *   `#issueCharacterAnchorId` の JSDoc に、識別子の重なりの前提を書く：発行のときは今のパーツとアンカーの識別子を避けるが、パーツの採番（`CharacterPartEditor` の `#issuePartId`）はアンカーの識別子を見ないので、後から作るパーツの識別子と重ならないのは、新しく作るパーツの識別子が `part-` で始まり、アンカーの識別子が `anchor-` で始まることに頼っている（パーツの識別子の形を変えるときは、この前提を見直す）。
*   `CharacterPartEditor`：
    *   注入 `releaseCharacterAnchors`（`core/CharacterAnchorRules.releaseCharacterAnchors`。`{parts, anchors, removedIds} → anchors|null`）。
    *   `commitCharacterAnchors(compute)`：受け付けない（`canPlace()` が `null`）・開いている中身が無い・`compute(document)` が `null` なら何もせず `false`。そうでなければ `beginEdit` → `updateOpenDocument({...document, anchors: 結果})` → `commitEdit` → 通知して `true`（選択は変えない）。JSDoc に「アンカーの並びを中身へ書く口。並びの求め方は呼ぶ側（`CharacterAnchorEditor`）」。
    *   `deleteSelected`：`#commitParts` に省ける3つめの引数 `reviseCharacterAnchors(document)` を足し、`releaseCharacterAnchors({parts: document.parts, anchors: document.anchors（配列でなければ空）, removedIds: ids})` が `null` でなければ `anchors` も同じ1件で書く。
    *   複製（`duplicateSelected`・`Alt` を押しながら引く）は変えない（`insertPartDuplicates` はパーツの並びだけを写すので、アンカーは複製されず元のパーツに残る）ことを JSDoc に書く。
    *   先頭の責務定義・クラスの JSDoc（「履歴」「パーツの値」）にアンカーの並びの書き込み口を足す（3行以内・5行目までに閉じる形のまま）。

### 設計6：ツールの値・カーソルの場面・ボタン（`InputModes`・`CharacterToolRules`・`CursorSceneRules`・`CursorShapeRules`・`CharacterInputTracker`・`CharacterViewWiring`（コメントだけ）・`index.html`・`ICONS.md`）
*   `InputModes.CharacterOperationMode = Object.freeze({CHARACTER_ANCHOR: 'characterAnchor'})`（キャラクターエディタだけの操作モードの値。JSDoc に `OperationMode` に入れない理由（設計1の表））。先頭の責務定義（今は「入力の状態（InputState）・操作モード（OperationMode）の値の定義だけを持つ」）に、キャラクターエディタだけの操作モード（CharacterOperationMode）の値を足す（3行以内のまま）。責務定義の後の置き場所の理由のコメントに、`CharacterOperationMode` を使う側（タスク5の時点では `CharacterToolRules`・`CursorSceneRules`・`CharacterInputTracker`）と、`OperationMode` とは別の組にした理由（設計1の表）を書く。タスク6で `KeyboardShortcuts`、タスク10で `CharacterPartListRules`（値だけを使う側の一覧にも）を、そのタスクでこのコメントへ足す（そのとき使う側だけを書く）。
*   `CharacterToolRules`：`CHARACTER_TOOL_IDS` に `'character-anchor'`（並びは選択・キャンバス移動・アンカー）、表に `'character-anchor' → CharacterOperationMode.CHARACTER_ANCHOR`。先頭の責務定義・置き場所のコメントを3つのツールに直す。
*   `CursorSceneRules`：`CURSOR_SCENE.CHARACTER_ANCHOR = 'characterAnchor'`、`resolveCursorScene` の `switch` に `CharacterOperationMode.CHARACTER_ANCHOR → characterAnchor`（画面の移動・`Space` は今の順で先に効く）。JSDoc の判定の順を直す。
*   `CursorShapeRules`：`[CURSOR_SCENE.CHARACTER_ANCHOR]: 'crosshair'`。絵は持たない（`CursorSpriteRules` の表へは足さない。`CURSOR_SCENE` の JSDoc の手順3の「絵を持たない場面は足さない」）。
*   `CharacterInputTracker`：受けるモードに `CHARACTER_ANCHOR`、`getMode`・`setMode` の JSDoc の値の一覧を直す。今の `#handleMouseDown` は、中ボタンと `isPanPress` の判定の後、モードを見ずに左ボタンを `#handlePartPress` へ渡すので、その手前に「左ボタンかつ `CharacterOperationMode.CHARACTER_ANCHOR` なら何もせずに返す」の数行を足す（この時点では押しても何もしない。タスク6でその中を `placeCharacterAnchorAt` の呼び出しにする）。`#handleMouseDown` の JSDoc・押下の振り分けのコメントにアンカーのツールの分岐を足す。ホバー・押したら起きること（`#updatePointer`・`#resolveCursorPress`）と click の選択（`#handleClick`）は今の形のまま `OperationMode.SELECT` のときだけ働くので、アンカーのツールの間は出ない。左の押下だけは上の分岐で止める。ツールの一覧を書いた次のコメントも、3つのツールに直す：`CHARACTER_OPERATION_MODES` の JSDoc の「選択・キャンバス移動だけ」（選択・キャンバス移動・アンカー）、`#mode` の型の説明（`OperationMode`（選択・キャンバス移動）か `CharacterOperationMode`（アンカー）の値）、`onModeChange` の `@param` の「`OperationMode`の値」（同じ形）。
*   `CharacterViewWiring`（コメントだけ。コードは変えない）：左のツールバーの生成の前のコメントの「（`tool-character-select`・`tool-character-pan`）」に `tool-character-anchor` を足す。`selectTool` の JSDoc の `@param` の「`OperationMode`の値（選択・キャンバス移動）」を、`OperationMode`（選択・キャンバス移動）か `CharacterOperationMode`（アンカー）の値に直す。
*   `index.html`：`#character-toolbar` のキャンバス移動の下に `<button type="button" id="tool-character-anchor" data-sprite-icon="tool-character-anchor" class="tool-btn icon-btn" title="アンカー (A)">⚓</button>`。直前の HTML のコメントに、アンカーのツールを足したことに合う形の説明を直す。
*   `asset/sprite/ICONS.md`：ボタンの一覧に `tool-character-anchor`（左のツールバー（キャラクターエディタ）・⚓・アンカー (A)）の行（`test/core/SpriteIconRules.list.test.js` が突き合わせる）。

### 設計7：アンカーのツールの押下とキー（`js/core/CharacterAnchorTool.js` 新規、`CharacterInputTracker`・`KeyboardShortcuts`・`main.js` 更新）
*   `CharacterAnchorTool`（`core/`。import は `CharacterAnchorRules` だけ。状態は注入の依存だけ）：
    *   依存：`getParts`（`CharacterPartEditor.getParts`）・`selection`（`isSelected`）・`resolveArt`・`getUnitSnapStep`・`hitTolerancePx`・`placeCharacterAnchor`（`CharacterAnchorEditor.placeCharacterAnchor`）。
    *   `placeAt({world, viewScale, ctrl})`：`resolveCharacterAnchorPlacement` の結果を `placeCharacterAnchor` へ渡し、置いたか（真偽）を返す。`resolveArt` が無いときは何もしない。
*   `CharacterInputTracker`：注入 `placeCharacterAnchorAt`（既定は何もしない関数）。`#handleMouseDown` の画面の移動の押下（`isPanPress`）の判定の後の、タスク5で足した「左ボタンかつ `CharacterOperationMode.CHARACTER_ANCHOR` なら何もせずに返す」分岐の中で、`placeCharacterAnchorAt({world: #toWorld(event), viewScale, ctrl: #readCtrlModifier(event)})` を呼んで終わる（ダブルクリックの記録・選択・ドラッグは扱わない）。先頭の責務定義・クラスと `#handleMouseDown` の JSDoc に足す。
*   `KeyboardShortcuts`：`{codes: ['KeyA'], ctrl: false, shift: FORBIDDEN, repeatable: false, modes: [EDITOR_MODE.CHARACTER], action: 'setMode', arg: CharacterOperationMode.CHARACTER_ANCHOR}`（ベクターエディタの `A` のエントリは今のまま）。`SHORTCUT_BINDINGS` の JSDoc の KeyA の説明を直す。注入は今の `characterShortcutActions.setMode` で足りる。
*   `main.js`：設計1の `CharacterAnchorTool` の生成と `placeCharacterAnchorAt` の注入。

### 設計8：画面の表示（`js/core/CharacterAnchorRenderer.js` 新規、`DisplayState`・`MenuItemRules`（typedef の説明だけ）・`CharacterViewWiring`・`index.html`・`main.js` 更新）
*   `CharacterAnchorRenderer`（import は `CharacterAnchorRules` だけ）：`drawCharacterAnchors(ctx, marks, {viewScale, colors: {mark, outline, link}, showLinks})`。
    *   `showLinks` なら先に、各印から `linkX`・`linkY` へ細い点線（画面上1px・破線の刻みも画面上一定・`colors.link`）。
    *   各印：中心の小さな円（半径は画面上約4px）と、その点から `toCharacterAnchorDirection(angle)` の向きへ画面上約28pxの線と、先の2本の線（返し）だけの塗らない矢印。先に `colors.outline` の太い線（縁取り）、上に `colors.mark` の細い線で同じ形を描く（絵と重なっても見える）。大きさ・太さは定数（画面上のpx）を `÷ viewScale` する。
    *   呼ぶ前後で `ctx` の変換・線の設定は変わらない（`save`・`restore`）。
*   `DisplayState`：`characterAnchorLinksVisible`（初めは `true`。保存しない）と `isCharacterAnchorLinksVisible`・`setCharacterAnchorLinksVisible`・`toggleCharacterAnchorLinks`、スナップショットのキー。ステータスバーのボタンは無いので `ViewToggleGroup` の写しは足さない（責務定義の後のコメントの「ボタンの無い項目」の列挙に `characterAnchorLinksVisible` を足す）。先頭の責務定義は持つ表示の状態を並べているので、その並びにキャラクターのアンカーの親のリンクの表示を足す（3行以内のまま）。
*   `MenuItemRules`（JSDoc の typedef だけ）：`MenuItemFacts.display` の「`displayState.getState()`の6つ」を、「`displayState.getState()` のうちベクターエディタのメニューが読む6つ（キャラクターエディタだけの `characterAnchorLinksVisible` は読まない。渡されても見ない）」に直す。6つのキーの列挙は変えない（ベクターエディタのメニューの判定は変えない）。
*   `CharacterViewWiring`：注入 `characterAnchorEditor`（`getCharacterAnchors`）・`characterAnchorColors`。`#renderCanvas` の `drawContent` の最後（選択の枠・中心の印の後）に `drawCharacterAnchors(ctx, listCharacterAnchorMarks({anchors: characterAnchorEditor.getCharacterAnchors(), parts: partEditor.getParts()}), …)`（`showLinks` は `displayState.isCharacterAnchorLinksVisible()`）。描き直すきっかけは今のまま（置く・付け替え・取り消しは `partEditor.onChange`、表示の切り替えは `displayState.onChange` → `resize` → 描き直し）。先頭の責務定義・クラスの JSDoc の描く順にアンカーを足す。
*   `index.html` の配色の定義：`--color-character-anchor`（印・矢印。パーツの色・選択の青と見分けられる色）・`--color-character-anchor-outline`（縁取り。白・黒どちらの背景でも見える濃い色）・`--color-character-anchor-link`（親のリンク）。それぞれの行のコメントに「main.jsが読む」、配色の定義の前のコメントの「main.jsが起動時に1回読む色」の一覧に足す。
*   `main.js`：色の3行の読み取りと `CharacterViewWiring` への注入（設計1）。

### 設計9：親のリンクの切り替え（`KeyboardShortcuts`・`CharacterMenuItemRules`・`main.js` 更新）
*   `KeyboardShortcuts`：`{codes: ['KeyL'], ctrl: false, shift: FORBIDDEN, repeatable: false, modes: [EDITOR_MODE.CHARACTER], action: 'toggleCharacterAnchorLinks'}`、`ShortcutActions` の typedef に `toggleCharacterAnchorLinks`（キャラクターエディタだけ。表示の状態を切り替えるだけで常に true）。JSDoc に KeyL の説明。
*   `CharacterMenuItemRules`：キャラクターエディタだけの項目 `CHARACTER_ANCHOR_LINKS_ITEM`（`id: 'characterAnchorLinks'`・`label: '親のリンク'`・`keyLabel: 'L'`・`keyAction: 'toggleCharacterAnchorLinks'`・`checkable: true`・`title`：アンカーから親（パーツの置いた点・原点）への点線を出す／隠す）を表示のメニューのグリッドの後に置く。`resolveCharacterMenuItemStates` で常に押せる・✓は `facts.display.characterAnchorLinksVisible === true`。`facts.display` の型は `CharacterMenuItemRules` の側だけで広げる：`resolveCharacterMenuItemStates` の `@param` の `display` を `import('./MenuItemRules.js').MenuItemFacts['display'] & {characterAnchorLinksVisible: boolean}` にし、説明の「`displayState.getState()`の6つ」を「`displayState.getState()`の7つ（6つは共通の項目、`characterAnchorLinksVisible` は親のリンクの✓）」に直す（`MenuItemRules` の typedef はタスク7で説明だけを直し、キーは足さない）。メニューの定義の並びの JSDoc・先頭の責務定義の「キャラクターエディタだけの項目」を直す。
*   `main.js`：`characterShortcutActions.toggleCharacterAnchorLinks`（設計1）。メニューの状態は開いたとき・押したときに集めるので、購読は足さない。

### 設計10：パーツの一覧の規則（`js/core/CharacterPartListRules.js` 更新）
*   行の並び：一番上に原点が親のアンカーの行（字下げなし。`parentId` が `null`、または親が今のパーツに無いもの。アンカーの並びの順）、続いてパーツの行（手前が上）と、その直下にそのパーツのアンカーの行（1段下げ。アンカーの並びの順＝置いた順で新しい物が下）。並びを作る内部の関数を1つにし、行・見た目・行の識別子がそれを使う。
*   `buildPartRows({parts, anchors})`：パーツの行は今の形。アンカーの行は `{id, kind: 'characterAnchor', depth: 0|1, ancestorIds: []|[親の識別子], collapsed: false, isEmpty: false}`（`ancestorIds` に親を入れると、`ListDragRules.resolveDraggedRowIds` がパーツを引く間にその下のアンカーの行も薄く出す。`kind` はフォルダでないので `resolveDropPlace` は「その行の上・下」だけを返す）。
*   `resolvePartRowViews({parts, anchors, isSelected, resolveArt})`：パーツの見た目に `kind: 'part'`・`indent: 0` を足し、アンカーの見た目は `{id, kind: 'characterAnchor', name, indent: resolveRowIndent(depth)}`（`ItemRowRules`。表示・非表示の目は無い）。
*   `listPartRowIds(parts)`：パーツの行の識別子だけを行の順で（一覧の `Shift`・`Ctrl` の選び方と、選んでいる行の並びに使う。アンカーの行を飛ばす）。
*   `resolvePartDropPlace({rows, place, draggedIds})`：落とす場所をまとまり（パーツの行とその直下のアンカーの行）の境目へ直す（線の出る所を落とす所と合わせるため）。
    *   場所の行のまとまりのパーツが動かすものの中なら（そのパーツの行の上・下と、そのパーツのアンカーの行の上・下）、場所を直さずそのまま返す。`resolvePartDropOrder` が `null` を返すので、今と同じく動かす行の上では線が出ず、並びは変わらない（まとまりの全部の行で同じ扱いになる）。
    *   パーツの行の `above` はそのまま。アンカーの行を持たないパーツの行の `below` もそのまま（今の線のまま）。
    *   まとまりのパーツが動かすもの以外のとき、アンカーの行を持つパーツの行の `below` と、親がパーツのアンカーの行（上・下とも）は、そのまとまりの後ろの境目にする。表し方は、まとまりの後の行のうち動かすもの以外で一番上のパーツの行の `above`、そのような行が無ければ `{kind: 'bottom', id: null}`。まとまりの最後の行（1段下げたアンカーの行）の `below` で表すと、`ListDragRules.resolvePlaceMark` が行の depth で線を字下げし、まとまりの境目なのに1段下げた線になるため（パーツの行（depth 0）の `above` と一番下（`bottom`・`id` が `null`）は字下げ0の線になる）。並びは、まとまりの最後の行の `below` と同じになる（動かすもの以外では、そのパーツと、そのパーツのすぐ後ろのパーツが並びで隣り合うため）。間に動かすものの行があるときは線がその行の下に出るが、そこへ落としても並びは変わらない。
    *   原点のアンカーの行（上・下とも）は、動かすもの以外で一番上のパーツの行の `above`（無ければ `null`＝全部のパーツを動かしているときは線が出ず、並びは変わらない）。`bottom`・知らない行はそのまま。
    *   `ListDragRules`（図形の一覧と共用）は変えない（ベクターエディタの一覧の見た目は変わらない）。JSDoc に、字下げ0の線にするためにこの表し方にしたことを書く。
*   `resolvePartDropOrder({parts, anchors, draggedIds, place})`：場所の行がアンカーなら、親がパーツのときはその親の `below`（親が動かすものの中なら、パーツの行と同じく `null`）、原点のときは一番手前（並びの最後）へ動かすとして求める。ただし原点のアンカーの行で、動かすもの以外のパーツが1枚も無い（全部のパーツを動かしている）ときは `null`（`resolvePartDropPlace` が `null` にするのと合わせ、線と並びを食い違わせない）。パーツの行は今の決まりのまま。`resolvePartDropPlace` で直す前・直した後のどちらの場所を渡しても同じ結果（同じ並び、またはどちらも `null`＝線が出ず並びは変わらない）になる（落とした所の決まりの持ち主はここ）。
*   `toPartListRowMode(mode)`：`CharacterOperationMode.CHARACTER_ANCHOR` なら `OperationMode.SELECT`、ほかは同じ値（アンカーのツールの間も一覧の行で選べるようにする。`ItemListRules` の `resolveRowPressAction`・`shouldSelectPressedRow` は図形の一覧と共用なので変えない）。
*   先頭の責務定義の import（`ItemRowRules`・`InputModes` を足す）と並べた規則にアンカーの行を足す。

### 設計11：パーツの一覧の表示と配線（`CharacterPartListPanel`・`CharacterPartListWiring`・`ItemListRowDrag`・`index.html`・`main.js` 更新）
*   `CharacterPartListPanel`：行の見た目の typedef（`kind`・`indent` を足す。`CharacterPartListRules` の見た目の写し）。アンカーの行は `<div class="item-row character-anchor-row" data-character-anchor-id>` に、頭のアイコン `<span class="character-anchor-row-icon">` と名前だけ（目・印・名前の欄なし）。字下げは `--row-indent`（`ItemListPanel` と同じ）。`data-part-id` を持たないので、押す・クリック・ダブルクリックは今の `#findRowId` で行として扱われず何も起きない（`getSelectedRowIds` にも入らない）。線（`showDropMark`）・薄く出す（`setDraggedRows`）はアンカーの行にも出る。クラスの JSDoc の構成を直す。
*   `index.html` の CSS：`.character-anchor-row-icon`（CSS で描く小さな丸と矢印。色は `--color-character-anchor`。新しい一覧のアイコンのスプライトは足さない＝`ListIconRules.LIST_ICON_NAMES` は変えない）。
*   `ItemListRowDrag`：注入に省ける `resolvePlace(draggedIds, place, rows)`（既定はそのまま返す）。`#updateDropMark`・`#handleEnd` で `resolveDropPlace` の直後に通す。図形の一覧（`ItemListWiring`）は渡さないので今のまま。
*   `CharacterPartListWiring`：注入 `characterAnchorEditor`（`getCharacterAnchors`）。行・見た目・落とす場所・並びに `anchors` を渡し、`resolvePlace` に `resolvePartDropPlace`、選択の行の識別子（`#listSelectedRowIds`・`#handleRowClick` の `rowIds`）に `listPartRowIds`、`resolveRowPressAction`・`shouldSelectPressedRow` の `mode` に `toPartListRowMode(getMode())` を使う。
*   `main.js`：`CharacterPartListWiring` の注入 `characterAnchorEditor` の1行。

### 要件ごとの対応
*   要件1：設計0(1)(5)・設計2・設計5。
*   要件2：設計0(4)・設計4・設計5・設計6・設計7（取り消しの1件は `commitCharacterAnchors`）。
*   要件3：設計8・設計9。
*   要件4：設計0(2)・設計3・設計4・設計8（引く間の並びで求める）。
*   要件5：設計10・設計11。
*   要件6：設計0(3)・設計4（`releaseCharacterAnchors`）・設計5（`deleteSelected`・複製は変えない）。
*   要件7：設計2（読み取り）・設計5（履歴）。`CharacterLibrary` は中身をそのまま保存する。
*   要件8：各タスクのテスト（設計12）。

### 設計12：自動テスト
*   `test/io/CharacterSerializer.characterAnchors.test.js`（新規）：アンカーの無い記録・`anchors` が配列でない・壊れた要素（識別子・名前の無い物・パーツと重なる識別子・重なる識別子）・`parentId` の無いパーツ・範囲の外の角度・有限でない値・知らないキー、`createCharacterAnchor`・`createEmptyDocument` の `anchors`、読み直してもアンカーが残る（`readRecord` の結果を `readRecord` に通して同じ）。`test/io/CharacterSerializer.test.js`（更新）：中身のキーに `anchors`。
*   `test/core/CharacterPartRules.test.js`（更新）：`toPartWorldVector`・`toPartLocalVector`（回転・反転・縦横で違う倍率・往復・位置を足さない）。
*   `test/core/CharacterAnchorRules.test.js`（新規）：キャラ全体の位置と角度（親が原点・動かした・回した・拡大縮小した・横と縦に反転した・縦横で違う倍率）、左右対称の翼の鏡写し、相対の値への戻しの往復、親を消したときの位置と向き（付け替えの前後で `resolveCharacterAnchorPose` が同じ）・並び（付け替えたものが後ろ・元の順）、親の決まり（選んでいない・1つ・2つ以上で当たる／当たらない・隠したパーツ・絵が無いパーツ）、置く位置の丸め（刻み・`Ctrl`・原点の近く）、印とリンクの先。
*   `test/edit/CharacterAnchorEditRules.test.js`（新規）：名前の番号（空・抜けた番号・ほかの名前）、足し方（重なる識別子・無い親）。
*   `test/edit/CharacterAnchorEditor.test.js`（新規）：置く（名前・識別子がパーツと重ならない・1件の取り消しで消え、やり直しで戻る・選択を変えない・受け付けないときは置かない）。
*   `test/edit/CharacterPartEditor.characterAnchors.test.js`（新規）：`commitCharacterAnchors`、パーツを消すと付け替えが同じ1件（取り消すと元の親）、複製してもアンカーが増えない・元に残る。今の `CharacterPartEditor*.test.js` は `deleteSelected` を呼ぶものに `releaseCharacterAnchors` を渡す（本物の `releaseCharacterAnchors` を import してよい）。
*   `test/core/CharacterAnchorTool.test.js`（新規）：押下の値が規則の結果のまま `placeCharacterAnchor` へ渡る。
*   `test/core/CharacterAnchorRenderer.test.js`（新規）：偽の `ctx` で、印・矢印の向きと画面上一定の長さ・`showLinks` の有無・`save`/`restore`。
*   `test/core/CharacterToolRules.test.js`・`CursorSceneRules.test.js`・`CursorShapeRules.test.js`・`CursorSpriteRules.test.js`・`DisplayState.test.js`・`KeyboardShortcuts*.test.js`・`MenuItemRules.test.js`・`CharacterMenuItemRules.test.js`・`CharacterPartListRules.test.js`（更新）：各タスクの変更に合わせる（一覧の行の並び・字下げ・置いた順・原点のアンカーが一番上、落とす場所（まとまりを分けない・アンカーの行に重ねたとき・原点のアンカーの行・まとまりの境目の場所を `ListDragRules.resolvePlaceMark` に通すと字下げ0・一番下のまとまりの境目は `bottom`・直す前と直した後の場所で `resolvePartDropOrder` が同じ結果（同じ並び、またはどちらも `null`）・まとまりのパーツを動かしているときは場所を直さず `resolvePartDropOrder` が `null`（例：一覧が上から P1・a1（P1 のアンカー）・P2 で P1 を引き、P1 の上半分・下半分・a1 の上・下のどれに重ねても `null`）・全部のパーツを引いて原点のアンカーの行に重ねると、直す前・直した後の場所のどちらでも `null`）、`listPartRowIds`、`toPartListRowMode`）。
*   中身を丸ごと比べている今のテスト（`test/edit/CharacterLibrary*.test.js`・`CharacterImporter*.test.js`・`CharacterPartEditor*.test.js` など）は、`createEmptyDocument`・`readRecord` の結果に `anchors` が入ることに合わせて直す（`node --test` の失敗で見つける）。
*   入力（`CharacterInputTracker`）・配線（`wiring/`）・UI部品（`palette/CharacterPartListPanel`）の見た目と操作は、開発資料の「テストを置かないもの」・前例のとおり発注者のテストプレイで確かめる。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/io/`（アンカーの値と読み取り）、`./js/core/`（向きの写し・アンカーの規則・ツールの押下・レンダラー・ツールとカーソルの表・キー・メニュー・表示の状態・一覧の規則・入力）、`./js/edit/`（置く手順・規則・パーツの手順）、`./js/palette/`（一覧の行）、`./js/wiring/`（描画・一覧の配線・行のドラッグ）、`./index.html`、`./asset/sprite/ICONS.md`、`./js/main.js`、`./test/`。
*   **新しい論理クラス・規則**: `CharacterAnchorRules`（計算）、`CharacterAnchorTool`（ツールの押下）、`CharacterAnchorRenderer`（描く）、`CharacterAnchorEditRules`（名前・足し方）、`CharacterAnchorEditor`（置く手順・照会）。
*   **変える論理クラス**: `CharacterSerializer`・`CharacterPartRules`・`CharacterPartEditor`・`InputModes`・`CharacterToolRules`・`CursorSceneRules`・`CursorShapeRules`・`CharacterInputTracker`・`KeyboardShortcuts`・`DisplayState`・`MenuItemRules`（typedef の説明だけ）・`CharacterViewWiring`・`CharacterMenuItemRules`・`CharacterPartListRules`・`CharacterPartListPanel`・`CharacterPartListWiring`・`ItemListRowDrag`。

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：`core/`＝横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品／`edit/`＝手順。DOM・操作モードを知らず、状態を持つ依存は注入で受ける。`edit/ → core/` は表の「出元だけ」のファイルだけ（`CharacterPartEditor`・`CharacterAnchorEditor`・`CharacterAnchorEditRules` は無い）／`io/`＝形式・保存先（`io/ -> io/ core/`）／`palette/`＝自己完結するUI部品（何も import しない）／`wiring/`＝DOMの取得・購読・同期の配線。判定・計算は規則へ渡すだけ（`wiring/ -> core/ edit/ palette/`。`wiring/ -> wiring/` は `ItemListWiring → ItemListRowDrag` だけ）。
*   **import の向き**：表（`import-rules`）は変えない。新しい import は表で許される向きだけ：`core/ -> core/`（`CharacterAnchorRules` → `CharacterPartRules`・`CharacterPartValueRules`・`CharacterPartSelectRules`、`CharacterAnchorTool`・`CharacterAnchorRenderer` → `CharacterAnchorRules`、`CharacterPartListRules` → `ItemRowRules`・`InputModes`、`KeyboardShortcuts`・`CursorSceneRules`・`CharacterToolRules`・`CharacterInputTracker` → `InputModes`）、`edit/ -> edit/`（`CharacterAnchorEditor` → `CharacterAnchorEditRules`）、`wiring/ -> core/`（`CharacterViewWiring` → `CharacterAnchorRules`・`CharacterAnchorRenderer`）、`main.js -> core/ edit/`。表で照らせない向き：規則どうしは使われる側が使う側を import しない一方向（`CharacterPartRules`・`CharacterPartValueRules`・`CharacterPartSelectRules` は `CharacterAnchorRules` を import しない）。処理・レンダラーが規則を import する向き。`edit/` 内は手順がその規則を import する形。
*   **責務の持ち主（2章）から**：キャラクターの中身の形式とその版・記録の読み取り・パーツの値の形と既定の値（`createPart`）→ `CharacterSerializer` だけ（アンカーの値の形と既定の値もここ）／パーツの値からパーツの変換を求める式と、その変換を点・外枠へ当てる計算 → `CharacterPartRules.computePartTransform` と同じファイルの内部の関数だけ（向きを写す口もここに足す）／パーツの選択 → `CharacterPartSelection` だけ（アンカーは選ばない。履歴の `selectedIds` は `capture`・`restore` だけ）／パーツを引いている間の並び → `CharacterPartEditor` の動かす手順・変形の手順だけ（アンカーはそれを読んで求めるだけ）／パーツの角度・倍率の範囲とそろえ方 → `CharacterPartValueRules` だけ（アンカーの角度も同じ関数を呼ぶ）／履歴の積み方 → `HistoryManager` の `beginEdit`・`commitEdit` だけ（呼ぶのは `CharacterPartEditor` だけ）／再描画・UI同期のきっかけ（キャラクターの側）→ `CharacterViewWiring` だけ（表示を同期する配線は担当の購読を持つ）／画面の配色 → `index.html` の配色の定義だけ／ボタンとアイコンのスプライトJSのファイル名の対応 → `index.html` の `data-sprite-icon` だけ（`ICONS.md` はその写し）／一覧のアイコンのファイル名 → `ListIconRules.LIST_ICON_NAMES` だけ（足さない）／キャンバスの上のカーソルの場面 → `CursorSceneRules.resolveCursorScene` だけ／場面から形 → `CursorShapeRules.resolveSceneCursor` だけ／場面から絵 → `CursorSpriteRules` だけ（足さない）／キャラクターエディタのオプションバーのまとまりの出す・隠す → `CharacterPartFieldRules.isPartFieldGroupVisible` だけ（変えない。アンカーのツールでは出ない）／キャラクターの一覧・保存の手順 → `CharacterLibrary` だけ（変えない）／キャラクターの書き出していない変更の印 → `CharacterExportMarks`・`CharacterMarkRules`（変えない。`parts` だけを比べる）／キャラクターファイルの形 → `CharacterModuleExporter`（変えない）。
*   **複数のファイルに書き足す手順（3章）から**：キャラクターの中身のパーツの値のキーの追加 → `CharacterSerializer` の `CHARACTER_FORMAT_VERSION` の JSDoc（アンカーの値のキーの手順もここに足す）／パーツの変換の値の種類の追加 → `CharacterPartRules.computePartTransform` の JSDoc（値の種類は足さない）／キャラクターエディタのメニューの項目 → `CharacterMenuItemRules` の `CHARACTER_MENU_DEFINITIONS` の直前／モードごとのキー → `KeyboardShortcuts` の `SHORTCUT_BINDINGS` の JSDoc（`modes`）／カーソルの場面・絵の追加 → `CursorSceneRules` の `CURSOR_SCENE` の JSDoc／画面の色の追加 → `index.html` の配色の定義の `:root` の直前の CSS のコメント／ツールの足し方 → `CharacterToolRules.js` の先頭のコメント。
*   **関係するファイルの先頭の責務定義（要約）**：`CharacterSerializer`＝キャラクターの記録と中身の形・版と読み取り（import は `CharacterPartValueRules` だけ）／`CharacterPartRules`＝パーツの値から変換を求め、それを通した点・外枠・落とす位置・当たり・選択の枠・印の範囲・点を回す・向きの座標の外枠・線形の倍率／`CharacterPartSelectRules`＝押下の結果・引く量・選べるパーツ・選んでいるパーツの取り出し／`CharacterPartEditor`＝パーツの照会と変更の手順（import は `CharacterCanvasRules`・`CharacterPartEditRules` だけ）／`CharacterInputTracker`＝キャンバスの入力を受け注入先へ伝える（計算は規則、更新・履歴は注入先）／`CharacterToolRules`＝ツールの識別子と操作モードの行き来／`CursorSceneRules`＝場面の判定（import は `InputModes` だけ）／`CursorShapeRules`＝場面から cursor の値への表／`KeyboardShortcuts`＝キーの対応表と受理判定／`DisplayState`＝表示の状態の保持・切り替え・通知／`CharacterViewWiring`＝キャラクターエディタの描画と表示の同期（判定・計算は規則へ）／`CharacterPartOverlayRenderer`＝パーツの上に重ねる表示（変えない）／`CharacterMenuItemRules`＝キャラクターエディタのメニューの定義と状態／`CharacterPartListRules`＝パーツの一覧の規則／`CharacterPartListPanel`＝パーツの一覧の行の表示（DOMと通知だけ）／`CharacterPartListWiring`＝パーツの一覧の配線／`ItemListRowDrag`＝一覧の行のドラッグの進行（計算は `ListDragRules`）／`ListDragRules`＝行のドラッグの規則（変えない）／`InputModes`＝入力の状態・操作モードの値の定義だけ。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章：`import-rules` の表は変えない。表で照らせない向きの `edit/` 内の import の列挙に「キャラクターのアンカーの置く手順 `CharacterAnchorEditor` が規則 `CharacterAnchorEditRules` を import する形」を足す。
*   2章「責務の持ち主」：
    *   「キャラクターの中身の形式…」の行に、アンカーの値の形と既定の値（`createCharacterAnchor`）を足す。
    *   「パーツの値からパーツの変換を求める式と、その変換を点・外枠へ当てる計算」の行に、向き（`toPartWorldVector`・`toPartLocalVector`）を足し、アンカーのキャラ全体の位置・角度もその結果を使うことを足す。
    *   新しい行：キャラクターのアンカーのキャラ全体の位置・角度の求め方と相対の値への戻し方・角度と向きの換算・置くときの親の決まり・親のパーツを消したときの付け替え → `js/core/CharacterAnchorRules.js` だけ（保存するのは親と相対の値だけ。描く・一覧・置く手順・パーツの手順はその結果を使う）。
    *   新しい行：キャラクターの中身へアンカーの並びを書く所 → `js/edit/CharacterPartEditor.js` の `commitCharacterAnchors`・`deleteSelected` だけ（置く手順・識別子の発行は `js/edit/CharacterAnchorEditor.js`）。
    *   「パーツの角度・倍率の範囲とそろえ方」の行に、アンカーの角度も同じそろえ方を使うことを足す。
*   3章「複数のファイルに書き足す手順」：キャラクターの中身のアンカーの値のキーの追加 → `js/io/CharacterSerializer.js` の `CHARACTER_FORMAT_VERSION` の JSDoc、を足す。
*   3章「用語の使い分け」：キャラクターのアンカー（アンカーを指す名前は `CharacterAnchor`・`characterAnchor`・`CHARACTER_ANCHOR`・`character-anchor` を含む。例外は中身のキー `anchors` と、アンカーの並び・1件を受け渡す引数・プロパティの `anchors`・`anchor`）と、次の2つを混ぜない、を足す（最終タスクで決める。今の計画では足す）。(a) パスの点（`isSmoothAnchor`・`PULLING_ANCHOR_HANDLES`・`convertAnchor`・注入の `retractAnchorAt`・`toggleAnchorAt` など、ベクターエディタの頂点）。(b) 一覧の `Shift` の起点（`CharacterPartSelection` の `getAnchorId`・`setAnchorId`、`ListSelectionRules` の `anchorId`。アンカーの行は起点にならない）。

## 3. タスクリスト
共通：どのタスクも、終わりに `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）を通し、画面が起動時にエラーにならない形で終える（新しい import は「参照する責務」の import の向きのとおり、表で許される向きだけにする）。作る・変える関数・クラス・typedef に JSDoc を書き（新しい `.js` の先頭行は「責務:」で始まる3行以内の責務定義）、置き場所の理由などは先頭の責務定義の後の別のブロックコメント（`tools/check-rules.js` の「概要」の塊と同じ形）に書く。REQ・RES・Phase の番号をソースに書かない。`core/`・`edit/` の引数のアンカー・パーツの型は `io/CharacterSerializer` を型参照せず、読む項目だけを書いて「形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（`CharacterPart`）。表の都合で型参照しない」と添える（`edit/CharacterPartEditRules` の今の typedef はそのまま）。ベクターエディタのパスの点（`retractAnchorAt`・`toggleAnchorAt`・`PULLING_ANCHOR_HANDLES` など）と、一覧の `Shift` の起点（`CharacterPartSelection.getAnchorId`・`setAnchorId`、`ListSelectionRules` の `anchorId`）と紛れないよう、キャラクターのアンカーを指す新しい名前（export・ファイル（テストのファイルを含む）・CSS のクラス・`data-` の属性・値の識別子・列挙のキー・メソッド・注入の名前・private のフィールドとメソッド・内部の関数・`main.js` の変数）は `CharacterAnchor`・`characterAnchor`・`CHARACTER_ANCHOR`・`character-anchor` を含む名前にする（計画に書いた名前はこの形にそろえてある）。例外は、中身のキー `anchors` と、アンカーの並び・1件を受け渡す引数・プロパティ・局所の変数の `anchors`・`anchor`、`CharacterAnchor` 系の名前を持つクラス・関数・オブジェクトの中だけで閉じる、アンカーの語を含まない名前（`CharacterAnchorTool.placeAt`・色の `{mark, outline, link}`・`CharacterAnchorMark` の項目など）だけ。テストのためにソースの `export` を足さない。開発資料に影響が出るときは2章の「更新予定」へ追記する（資料本体は直さない）。終わったら4章の自分の欄を書き、3章の自分のタスクを [x] にする。

*   [x] タスク1: アンカーの値の形と読み取り（`CharacterSerializer`）
    *   **監査** : あり（保存の形の変更）
    *   **対象ファイル** :
        *   `./js/io/CharacterSerializer.js` : 更新
        *   `./test/io/CharacterSerializer.characterAnchors.test.js` : 新規
        *   `./test/io/CharacterSerializer.test.js` : 更新
        *   `./test/edit/CharacterLibrary*.test.js`・`./test/edit/CharacterImporter*.test.js`・`./test/edit/CharacterPartEditor*.test.js` : 更新（中身を丸ごと比べていて `anchors` で落ちるものだけ。落ちなければ変えない）
    *   **作業内容** :
        *   設計0(1)・設計2のとおり、`CharacterAnchor`・`CharacterDocument.anchors`・`createCharacterAnchor`・内部の `readCharacterAnchor`・`readCharacterAnchors`・`readRecord`・`createEmptyDocument` を作る・直す。`CHARACTER_FORMAT_VERSION` の JSDoc にアンカーの値のキーの足し方と版を上げない理由を書く（版は1のまま）。
        *   テスト：設計12の該当の項。

*   [x] タスク2: 向きの写し方（`CharacterPartRules`）
    *   **監査** : あり（変換の口の追加）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartRules.js` : 更新
        *   `./test/core/CharacterPartRules.test.js` : 更新
    *   **作業内容** :
        *   設計3のとおり `toPartWorldVector`・`toPartLocalVector` を足し（`computePartTransform`・内部の `applyPartTransform`・`invertPartTransform` を通す）、`computePartTransform` の JSDoc の並びと先頭の責務定義（5行目までに閉じる形のまま）を直す。
        *   テスト：設計12の該当の項。

*   [x] タスク3: アンカーの計算の規則（`CharacterAnchorRules`）
    *   **監査** : あり（新しい計算の規則）
    *   **対象ファイル** :
        *   `./js/core/CharacterAnchorRules.js` : 新規
        *   `./test/core/CharacterAnchorRules.test.js` : 新規
    *   **作業内容** :
        *   設計0(2)〜(4)・設計4のとおり作る。式の要点（角度の向き・単位・反転で鏡写し・縦横で違う倍率・往復・親を消したときに保たれる理由）を JSDoc に書き、`computePartTransform` の式を書き写さない（`a`〜`f` を読まない）。
        *   テスト：設計12の該当の項（左右対称の翼を含む。角度の比べは誤差 `1e-9` 程度を許す）。

*   [x] タスク4: 置く手順と、パーツを消したときの付け替え（`CharacterAnchorEditRules`・`CharacterAnchorEditor`・`CharacterPartEditor`・`main.js`）
    *   **監査** : あり（履歴・中身の書き方の変更・ファイルをまたぐ注入）
    *   **対象ファイル** :
        *   `./js/edit/CharacterAnchorEditRules.js` : 新規
        *   `./js/edit/CharacterAnchorEditor.js` : 新規
        *   `./js/edit/CharacterPartEditor.js` : 更新
        *   `./js/main.js` : 更新（`releaseCharacterAnchors`・`CharacterAnchorEditor` の import、`CharacterPartEditor` の注入 `releaseCharacterAnchors` の1行、`CharacterAnchorEditor` の生成）
        *   `./test/edit/CharacterAnchorEditRules.test.js` : 新規
        *   `./test/edit/CharacterAnchorEditor.test.js` : 新規
        *   `./test/edit/CharacterPartEditor.characterAnchors.test.js` : 新規
        *   `./test/edit/CharacterPartEditor.commands.test.js`・`./test/edit/CharacterPartEditor.move.test.js` : 更新（`deleteSelected` を呼ぶものの生成に `releaseCharacterAnchors` を渡す）
    *   **作業内容** :
        *   設計5のとおり作る・直す。`CharacterPartEditor` には設計1の「足す行と理由」の分（注入・`commitCharacterAnchors`・`deleteSelected` と `#commitParts` の省ける引数）だけを足し、先頭の責務定義とクラスの JSDoc を直す。
        *   `CharacterAnchorEditor` の `#issueCharacterAnchorId` の JSDoc に、パーツの識別子と重ならないのは新しく作るパーツの識別子が `part-` で始まる（`CharacterPartEditor` の `#issuePartId`）ことに頼っている前提を書く（設計5。パーツの採番はアンカーの識別子を見ない）。`CharacterPartEditor` の採番は変えない。
        *   この時点では置く入口が無い（起動時にエラーにならない。パーツを消すと付け替えが働く）。
        *   テスト：設計12の該当の項。

*   [x] タスク5: アンカーのツールの値・カーソル・ボタン（`InputModes`・`CharacterToolRules`・`CursorSceneRules`・`CursorShapeRules`・`CharacterInputTracker`・`index.html`・`ICONS.md`）
    *   **監査** : あり（ツール・カーソルの表の変更）
    *   **対象ファイル** :
        *   `./js/core/InputModes.js` : 更新
        *   `./js/core/CharacterToolRules.js` : 更新
        *   `./js/core/CursorSceneRules.js` : 更新
        *   `./js/core/CursorShapeRules.js` : 更新
        *   `./js/core/CharacterInputTracker.js` : 更新（受けるモードの1行、`#handleMouseDown` の「左ボタンかつアンカーのツールなら何もせずに返す」数行、JSDoc・コメント）
        *   `./js/wiring/CharacterViewWiring.js` : 更新（コメントだけ。左のツールバーの生成の前のコメントと `selectTool` の `@param`）
        *   `./index.html` : 更新（`#character-toolbar` のボタンとその直前のコメント）
        *   `./asset/sprite/ICONS.md` : 更新（ボタンの一覧の行）
        *   `./test/core/CharacterToolRules.test.js`・`./test/core/CursorSceneRules.test.js`・`./test/core/CursorSpriteRules.test.js` : 更新（`CursorShapeRules` の十字は `CursorSceneRules.test.js` で確かめるので、`CursorShapeRules.test.js` は変えない）
    *   **作業内容** :
        *   設計6のとおり。ツールのボタンを押すとアンカーのツールになり、カーソルは十字になる（この時点ではクリックしても何もしない。パーツを選ぶ・引くこともしない）。`CharacterToolRules` の先頭のツールの足し方のコメントに沿って直す。
        *   `InputModes`：`CharacterOperationMode` を足し、先頭の責務定義（今は `InputState`・`OperationMode` の値の定義だけ）に `CharacterOperationMode` の値を足す（3行以内のまま）。責務定義の後の置き場所の理由のコメントに、`CharacterOperationMode` を使う側（この時点の `CharacterToolRules`・`CursorSceneRules`・`CharacterInputTracker`）と、`OperationMode` に入れない理由を書く。
        *   `CharacterInputTracker`：`#handleMouseDown` の `isPanPress` の判定の後、`#handlePartPress` へ渡す前に、左ボタンかつ `CharacterOperationMode.CHARACTER_ANCHOR` なら何もせずに返す数行を足す（今はモードを見ずに左ボタンを `#handlePartPress` へ渡すので、これが無いとアンカーのツールの間も画面のクリックでパーツを選ぶ・引く。タスク6でこの分岐の中を `placeCharacterAnchorAt` の呼び出しにする）。
        *   ツールの一覧を書いたコメントを3つのツールに直す（設計6）：`CharacterInputTracker` の `CHARACTER_OPERATION_MODES` の JSDoc（「選択・キャンバス移動だけ」）・`#mode` の型の説明・`onModeChange` の `@param`（`getMode`・`setMode` の JSDoc も）、`CharacterViewWiring` の左のツールバーの生成の前のコメント（「`tool-character-select`・`tool-character-pan`」に `tool-character-anchor` を足す）と `selectTool` の `@param`（`OperationMode`（選択・キャンバス移動）か `CharacterOperationMode`（アンカー）の値）。`CharacterViewWiring` のコードは変えない。
        *   テスト：ツールの行き来、場面（`Space`・画面の移動が先）、形が `crosshair`、絵の候補が無い。

*   [x] タスク6: アンカーのツールで置く（`CharacterAnchorTool`・`CharacterInputTracker`・`KeyboardShortcuts`・`main.js`）
    *   **監査** : あり（入力の流れ・ファイルをまたぐ注入・キーの表）
    *   **対象ファイル** :
        *   `./js/core/CharacterAnchorTool.js` : 新規
        *   `./js/core/CharacterInputTracker.js` : 更新（注入 `placeCharacterAnchorAt` と押下の振り分けの数行・JSDoc）
        *   `./js/core/KeyboardShortcuts.js` : 更新（キャラクターエディタの `A`）
        *   `./js/core/InputModes.js` : 更新（置き場所の理由のコメントの `CharacterOperationMode` を使う側に `KeyboardShortcuts` を足すだけ）
        *   `./js/main.js` : 更新（`CharacterAnchorTool` の import と生成、`CharacterInputTracker` の注入 `placeCharacterAnchorAt` の1行）
        *   `./test/core/CharacterAnchorTool.test.js` : 新規
        *   `./test/core/KeyboardShortcuts*.test.js`・`./test/core/MenuItemRules.test.js` : 更新（キャラクターエディタで働くキーの一覧を比べているものを直し、`A` を確かめる）
    *   **作業内容** :
        *   設計7のとおり。`CharacterInputTracker` には設計1の「足す行と理由」の分だけを足す（タスク5で足した「何もせずに返す」分岐の中を `placeCharacterAnchorAt` の呼び出しにする）。
        *   この時点では置いたアンカーは画面に描かれないが、中身に入り、取り消し・やり直しが効く（起動時にエラーにならない）。
        *   テスト：設計12の該当の項。入力の操作は発注者のテストプレイ。

*   [x] タスク7: アンカーと親のリンクを描く（`CharacterAnchorRenderer`・`DisplayState`・`CharacterViewWiring`・`index.html`・`main.js`）
    *   **監査** : あり（描画の配線・新しいレンダラー・表示の状態）
    *   **対象ファイル** :
        *   `./js/core/CharacterAnchorRenderer.js` : 新規
        *   `./js/core/DisplayState.js` : 更新
        *   `./js/core/MenuItemRules.js` : 更新（`MenuItemFacts.display` の typedef の説明だけ。キーとメニューの判定は変えない）
        *   `./js/wiring/CharacterViewWiring.js` : 更新
        *   `./index.html` : 更新（配色の定義の3色とコメント）
        *   `./js/main.js` : 更新（色の読み取りと `CharacterViewWiring` の注入 `characterAnchorEditor`・`characterAnchorColors`）
        *   `./test/core/CharacterAnchorRenderer.test.js` : 新規
        *   `./test/core/DisplayState.test.js` : 更新
    *   **作業内容** :
        *   設計8のとおり。描く順（パーツ → 薄い絵 → ホバー → 選択の枠 → 中心の印 → アンカー）を `CharacterViewWiring` のクラスの JSDoc と先頭の責務定義（3行以内・5行目までに閉じる形のまま）に書く。
        *   `DisplayState`：先頭の責務定義の持つ表示の状態の並びに、キャラクターのアンカーの親のリンクの表示を足す（3行以内のまま）。責務定義の後のコメントの「ボタンの無い項目」に `characterAnchorLinksVisible` を足す。
        *   `MenuItemRules`：`MenuItemFacts.display` の説明を、ベクターエディタのメニューが読む6つ（`characterAnchorLinksVisible` は読まない）に直す（設計8）。
        *   テスト：設計12の該当の項。見た目は発注者のテストプレイ。

*   [x] タスク8: 親のリンクの切り替え（`KeyboardShortcuts`・`CharacterMenuItemRules`・`main.js`）
    *   **監査** : あり（キーの表・メニューの定義の変更）
    *   **対象ファイル** :
        *   `./js/core/KeyboardShortcuts.js` : 更新
        *   `./js/core/CharacterMenuItemRules.js` : 更新
        *   `./js/main.js` : 更新（`characterShortcutActions.toggleCharacterAnchorLinks` とその前のコメント）
        *   `./test/core/KeyboardShortcuts*.test.js`・`./test/core/MenuItemRules.test.js`・`./test/core/CharacterMenuItemRules.test.js` : 更新
    *   **作業内容** :
        *   設計9のとおり。キーの表と `main.js` の注入は同じタスクで行う（片方だけでは生成が例外になる）。`facts.display` の型は `CharacterMenuItemRules` の側だけで広げる（`MenuItemRules` の typedef は変えない。設計9）。
        *   テスト：キャラクターエディタの `L`（ベクターエディタでは働かない）、メニューの項目・✓。

*   [x] タスク9: パーツの一覧のアンカーの行の表示（`CharacterPartListPanel`・`index.html`）
    *   **監査** : あり（UI部品の行の種類の追加）
    *   **対象ファイル** :
        *   `./js/palette/CharacterPartListPanel.js` : 更新
        *   `./index.html` : 更新（アンカーの行と頭のアイコンの CSS）
    *   **作業内容** :
        *   設計11の `CharacterPartListPanel`・`index.html` の分。`kind` の無い見た目は今のパーツの行として出す（この時点の配線は今のまま動く）。
        *   テストは置かない（UI部品。前例どおり）。起動時にエラーにならないこと。

*   [x] タスク10: パーツの一覧の規則と配線（`CharacterPartListRules`・`CharacterPartListWiring`・`ItemListRowDrag`・`main.js`）
    *   **監査** : あり（一覧の規則・行のドラッグの進行・ファイルをまたぐ注入）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartListRules.js` : 更新
        *   `./js/wiring/CharacterPartListWiring.js` : 更新
        *   `./js/wiring/ItemListRowDrag.js` : 更新（省ける注入 `resolvePlace` と JSDoc）
        *   `./js/core/InputModes.js` : 更新（置き場所の理由のコメントの、値だけを使う側と `CharacterOperationMode` を使う側に `CharacterPartListRules` を足すだけ）
        *   `./js/main.js` : 更新（`CharacterPartListWiring` の注入 `characterAnchorEditor` の1行）
        *   `./test/core/CharacterPartListRules.test.js` : 更新
    *   **作業内容** :
        *   設計10・設計11の配線の分。規則の関数の引数を変えるので、呼ぶ所（`CharacterPartListWiring`）を同じタスクで直す。`ItemListRowDrag` は `resolvePlace` を省くと今と同じ動きになることを JSDoc に書く（図形の一覧は変えない）。
        *   まとまりの境目の線は字下げ0で出す：`resolvePartDropPlace` は、まとまりの後ろの境目を、まとまりの後の動かすもの以外で一番上のパーツの行の `above`（無ければ `{kind: 'bottom', id: null}`）で表す（設計10）。まとまりのパーツが動かすものの中なら場所を直さずに返し、全部のパーツを動かしているときの原点のアンカーの行は `null`（`resolvePartDropOrder` も `null`。線と並びを食い違わせない。設計10）。`ListDragRules` は変えない（ベクターエディタの一覧の見た目を変えない）。
        *   `CharacterPartListWiring` の注入の名前は `characterAnchorEditor`（同じファイルの `CharacterPartSelection.getAnchorId`・`setAnchorId` は一覧の `Shift` の起点で、キャラクターのアンカーではない。JSDoc でも混ぜない）。
        *   テスト：設計12の一覧の項。行のドラッグ・押下の操作は発注者のテストプレイ。

*   [x] タスク11: JSDoc の記載漏れの確認と作業レポートの完成
    *   **監査** : なし（確認と記録のみ）
    *   **対象ファイル** :
        *   タスク1〜10で作った・変えた `.js`（直すのは漏れがあったときの JSDoc だけ）
        *   `./_log/res/261221_1453_RES_Phase20-01_Place_Anchors.md` : 更新
    *   **作業内容** :
        *   作った・変えた関数・クラス・メソッド・typedef の JSDoc の漏れと、先頭の責務定義が中身に合っているかを確かめる（`node tools/check-rules.js` の `jsdoc`・`header` も通す）。
        *   4章の各タスクの欄がそろっているかを確かめ、5章の懸念事項を整える。開発資料に影響が出る変更が「開発資料の更新予定」にそろっているかを確かめる（資料本体は直さない）。

*   [x] タスク12: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新
    *   **作業内容** :
        *   2章「開発資料の更新予定」（各タスクで足した分を含む）を、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方だけ。ファイルの責務・決まり・手順・Phase の番号・経緯は書かない）。`import-rules` の表は変えない。キャラクターのアンカーとパスの点の「アンカー」の言葉の使い分けを、「ソースの引き方」の用語の使い分けに足すかを決め、足すなら今の形で書く。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: アンカーの値の形と読み取り（`CharacterSerializer`）
*   **作業内容** :
    *   `js/io/CharacterSerializer.js`：`CharacterAnchor` typedef・`CharacterDocument.anchors`・`createCharacterAnchor`（export）・内部の `cloneAnchors`・`readCharacterAnchor`・`readCharacterAnchors` を足し、`readRecord`（`anchors` の無い記録は空の並び、配列でないか複製できなければ `null`、返す中身は `{format, version, parts, anchors}`）と `createEmptyDocument`（`anchors: []`）を直した。`CHARACTER_FORMAT_VERSION` の JSDoc にアンカーのキーの足し方と版を上げない理由を足した（版は1のまま）。
    *   テスト：`test/io/CharacterSerializer.characterAnchors.test.js` を新規、`test/io/CharacterSerializer.test.js`・`test/edit/CharacterLibrary.test.js` の中身の比べ方に `anchors` を足した。`node --test` は fail 0、`node tools/check-rules.js` は違反0。

### タスク2: 向きの写し方（`CharacterPartRules`）
*   **作業内容** :
    *   `js/core/CharacterPartRules.js`：`toPartWorldVector`・`toPartLocalVector` を足した（どちらも `computePartTransform` の結果の `e`・`f` を0にした線形の部分を内部の `applyPartTransform`・`invertPartTransform` で当てる。逆にできなければ後者は `null`）。`computePartTransform` の JSDoc の「すべてこの関数の結果を通す」の並びに向きの写しを足し、先頭の責務定義（5行目までに閉じる形のまま）に向きを写すことを足した。
    *   テスト：`test/core/CharacterPartRules.test.js` に `toPartWorldVector・toPartLocalVector` の describe を足した（位置を足さない・回転・反転・縦横で違う倍率（26.565°）・往復・逆にできないとき null・点の変換との整合）。`node --test` は fail 0、`node tools/check-rules.js` は違反0。

### タスク3: アンカーの計算の規則（`CharacterAnchorRules`）
*   **作業内容** :
    *   `js/core/CharacterAnchorRules.js`（新規）：設計4のとおり `toCharacterAnchorDirection`・`toCharacterAnchorWorldPose`・`toCharacterAnchorRelativePose`・`resolveCharacterAnchorPose`・`listCharacterAnchorMarks`・`resolveCharacterAnchorParent`・`resolveCharacterAnchorPlacement`・`releaseCharacterAnchors` と typedef 3つ（`CharacterAnchorPose`・`CharacterAnchorPlacement`・`CharacterAnchorMark`）を作った。式の要点は先頭の責務定義の後のブロックコメントと各 JSDoc に書き、`a`〜`f` は読まず `CharacterPartRules` の口だけを通す。
    *   テスト：`test/core/CharacterAnchorRules.test.js`（新規）。移動・回転・拡大縮小・横縦反転・縦横で違う倍率・左右対称の翼・往復・親の決まり・置く位置の丸め・印・付け替え（位置と向きが同じ数・並び・引数を書き換えない）。`node --test` は fail 0、`node tools/check-rules.js` は違反0。

### タスク4: 置く手順と、パーツを消したときの付け替え（`CharacterAnchorEditRules`・`CharacterAnchorEditor`・`CharacterPartEditor`・`main.js`）
*   **作業内容** :
    *   `js/edit/CharacterAnchorEditRules.js`（新規）：`resolveNextCharacterAnchorName`・`appendCharacterAnchor`。`js/edit/CharacterAnchorEditor.js`（新規）：`getCharacterAnchors`・`placeCharacterAnchor`・内部の `#issueCharacterAnchorId`（JSDoc に `part-`／`anchor-` の接頭辞に頼る前提を書いた）。中身へは `partEditor.commitCharacterAnchors` だけで書く。
    *   `js/edit/CharacterPartEditor.js`：注入 `releaseCharacterAnchors`、`commitCharacterAnchors(compute)`、`deleteSelected` の付け替え（`#commitParts` に省ける3つめの引数 `reviseCharacterAnchors`。更新前の中身から求め、同じ1件で `anchors` も書く）。先頭の責務定義とクラスの JSDoc（「アンカーの並び」の節。複製はアンカーを写さないことも）を直した。採番は変えていない。
    *   `js/main.js`：`CharacterAnchorEditor`・`releaseCharacterAnchors` の import、`CharacterPartEditor` の注入、`characterAnchorEditor` の生成。この時点では置く入口が無い（変数は後のタスクで使う）。
    *   テスト：`test/edit/CharacterAnchorEditRules.test.js`・`CharacterAnchorEditor.test.js`・`CharacterPartEditor.characterAnchors.test.js` を新規、`CharacterPartEditor.commands.test.js`・`move.test.js` の生成に `releaseCharacterAnchors` を渡した。`node --test` は fail 0、`node tools/check-rules.js` は違反0。

### タスク5: アンカーのツールの値・カーソル・ボタン（`InputModes`・`CharacterToolRules`・`CursorSceneRules`・`CursorShapeRules`・`CharacterInputTracker`・`index.html`・`ICONS.md`）
*   **作業内容** :
    *   `InputModes`：`CharacterOperationMode`（`CHARACTER_ANCHOR: 'characterAnchor'`）を足し、先頭の責務定義と置き場所の理由のコメント（使う側・`OperationMode` に入れない理由）を直した。`CharacterToolRules`：`'character-anchor'` をツールの一覧・表に足し、責務定義・コメント・JSDoc を3つのツールに直した。`CursorSceneRules`：`CURSOR_SCENE.CHARACTER_ANCHOR`、`resolveCursorScene` の `switch` の分岐（`Space`・画面の移動は先に効く）、JSDoc の判定の順。`CursorShapeRules`：`'crosshair'`（`CursorSpriteRules` の表へは足さない）。
    *   `CharacterInputTracker`：受けるモードにアンカーを足し、`#handleMouseDown` の `isPanPress` の後に「左ボタンかつアンカーのツールなら何もせずに返す」分岐を足した。`getMode`・`setMode`・`onModeChange`・`#mode`・`#handleMouseDown` の JSDoc・コメントを直した。`CharacterViewWiring` はコメントと `@param` だけ。`index.html` に `#tool-character-anchor`（⚓・`data-sprite-icon="tool-character-anchor"`）を足し、直前のコメントを直した。`ICONS.md` のボタンの一覧に1行足した。
    *   テスト：`CharacterToolRules`・`CursorSceneRules`（アンカーの describe を新規。表の `characterAnchor: 'crosshair'`）・`CursorSpriteRules`（期待の表に `characterAnchor: []`＝絵の候補なし）を更新。`CursorShapeRules` の十字は `CursorSceneRules.test.js` の表で確かめ、`test/core/CursorShapeRules.test.js` は変えていない。`node --test` は fail 0、`node tools/check-rules.js` は違反0。

### タスク6: アンカーのツールで置く（`CharacterAnchorTool`・`CharacterInputTracker`・`KeyboardShortcuts`・`main.js`）
*   **作業内容** :
    *   `js/core/CharacterAnchorTool.js`（新規）：`placeAt({world, viewScale, ctrl})`が`resolveCharacterAnchorPlacement`の結果をそのまま`placeCharacterAnchor`へ渡し、置いたかを返す（`resolveArt`が無ければ何もしない）。
    *   `CharacterInputTracker`：注入`placeCharacterAnchorAt`（既定は何もしない）を足し、タスク5の「アンカーのツールの左の押下」の分岐の中で押した所・表示倍率・`Ctrl`を渡して終わる形にした。先頭の責務定義の次のクラスJSDoc・`#handleMouseDown`のJSDoc・`@param`を直した。
    *   `KeyboardShortcuts`：キャラクターエディタだけの`A`（`modes: [EDITOR_MODE.CHARACTER]`・`setMode`・`CharacterOperationMode.CHARACTER_ANCHOR`）と、`SHORTCUT_BINDINGS`のJSDocのKeyAの説明を直した。`InputModes`：使う側に`KeyboardShortcuts`を足した。
    *   `main.js`：`CharacterAnchorTool`のimportと生成（`characterAnchorEditor.placeCharacterAnchor`へつなぐ）、`CharacterInputTracker`の注入`placeCharacterAnchorAt`。
    *   テスト：`test/core/CharacterAnchorTool.test.js`を新規、`KeyboardShortcuts.keydown.test.js`のキャラクターのキーの表に`A`を足した（`MenuItemRules.test.js`は`A`をメニューの項目に持たないので変更なし）。`node --test` は fail 0、`node tools/check-rules.js` は違反0。

### タスク7: アンカーと親のリンクを描く（`CharacterAnchorRenderer`・`DisplayState`・`CharacterViewWiring`・`index.html`・`main.js`）
*   **作業内容** :
    *   `js/core/CharacterAnchorRenderer.js`（新規）：`drawCharacterAnchors(ctx, marks, {viewScale, colors, showLinks})`。`showLinks`なら先に親への点線（画面上1px・刻み4/4px）、各印は円（半径4px）・向きの線（28px）・先の返し2本の線だけの矢印を、縁取り（太い）→印（細い）の順に描く。大きさ・太さ・刻みは`÷ viewScale`、`save`/`restore`。
    *   `DisplayState`：`characterAnchorLinksVisible`（初めは`true`）・`isCharacterAnchorLinksVisible`・`setCharacterAnchorLinksVisible`・`toggleCharacterAnchorLinks`・スナップショットのキー。責務定義・typedef・「ボタンの無い項目」を直した。`MenuItemRules`：`MenuItemFacts.display`の説明だけ直した。
    *   `CharacterViewWiring`：注入`characterAnchorEditor`・`characterAnchorColors`、`drawContent`の最後で`listCharacterAnchorMarks`（引く間の`partEditor.getParts()`）→`drawCharacterAnchors`。責務定義・クラスのJSDocの描く順を直した。`index.html`：配色3色（`--color-character-anchor`・`-outline`・`-link`）とコメント。`main.js`：色の読み取りと注入。
    *   テスト：`test/core/CharacterAnchorRenderer.test.js`を新規、`DisplayState.test.js`に新しいキーを足した。`node --test` は fail 0、`node tools/check-rules.js` は違反0。

### タスク8: 親のリンクの切り替え（`KeyboardShortcuts`・`CharacterMenuItemRules`・`main.js`）
*   **作業内容** :
    *   `KeyboardShortcuts`：キャラクターエディタだけの`L`（`modes: [EDITOR_MODE.CHARACTER]`・`toggleCharacterAnchorLinks`）を足し、`ShortcutActions`の typedef と`SHORTCUT_BINDINGS`のJSDocにKeyLの説明を足した。
    *   `CharacterMenuItemRules`：`CHARACTER_ANCHOR_LINKS_ITEM`（`characterAnchorLinks`・親のリンク・`L`・`checkable`）を表示のメニューのグリッドの後に置き、`resolveCharacterMenuItemStates`で常に押せる・✓は`facts.display.characterAnchorLinksVisible === true`にした。`display`の型はこの側だけで広げ（`MenuItemRules`は変えない）、先頭の責務定義・メニュー定義のJSDocを直した。
    *   `main.js`：`characterShortcutActions.toggleCharacterAnchorLinks`（`displayState.toggleCharacterAnchorLinks()`を呼んでtrue）と前のコメントの1行。メニューの状態は`displayState.getState()`をそのまま渡しており、購読は足していない。
    *   テスト：`KeyboardShortcuts.keydown.test.js`（キャラクターの表に`L`・ベクター・modeなし・Ctrl/Shift付きでは働かない）、`CharacterMenuItemRules.test.js`（項目・順・✓・押せる）、`MenuItemRules.test.js`（キャラクターのキー付き項目の数を19）を更新。`node --test` は fail 0、`node tools/check-rules.js` は違反0。

### タスク9: パーツの一覧のアンカーの行の表示（`CharacterPartListPanel`・`index.html`）
*   **作業内容** :
    *   `js/palette/CharacterPartListPanel.js`：`CharacterPartRowView` に `kind`・`indent`（省くとパーツの行・字下げ0）を足し（`selected`・`visible`・`missing` は省ける型に）、行の控えに `kind`・`indent` を足した。`render` は `kind: 'characterAnchor'` の見た目なら `#createAnchorRow`（`<div class="item-row character-anchor-row" data-character-anchor-id>`・頭のアイコン `.character-anchor-row-icon`・名前だけ。`data-part-id` なし）で行を作り、名前と字下げ（`--row-indent`）だけ書く。同じ識別子で種類が変わったときは行を作り直す。クラスの JSDoc の構成を直した。
    *   `index.html`：`.character-anchor-row-icon`（CSS で描く丸と矢印。色は `--color-character-anchor`）を `.part-row-missing-mark` の CSS の後に足した。
    *   テストは置かない（UI部品）。`node --test` と `node tools/check-rules.js` は下の実行で確認。

### タスク10: パーツの一覧の規則と配線（`CharacterPartListRules`・`CharacterPartListWiring`・`ItemListRowDrag`・`main.js`）
*   **作業内容** :
    *   `js/core/CharacterPartListRules.js`：行の並びを作る内部の関数 `listPartRowEntries` を1つにし、`buildPartRows({parts, anchors})`・`resolvePartRowViews({parts, anchors, ...})`（パーツの見た目に `kind: 'part'`・`indent: 0`）がそれを使う。原点のアンカー（`parentId` が `null`・親が今のパーツに無いもの）が一番上、パーツの直下に1段下げたアンカーの行。`listPartRowIds`・`resolvePartDropPlace`（`null` は `null`。まとまりの境目を次のパーツの `above`／`bottom` で表す）・`toPartListRowMode` を足し、`resolvePartDropOrder` に `anchors` を足した（アンカーの行は親の `below`、原点は一番手前、全部動かすなら `null`）。親が見つからないアンカーは原点扱いと3つの JSDoc に明記。責務定義の import を直した。
    *   `js/wiring/ItemListRowDrag.js`：省ける注入 `resolvePlace`（既定はそのまま返す。`resolveDropPlace` の直後に `#updateDropMark`・`#handleEnd` で通し、`null` も渡る）。省くと今と同じ動き（図形の一覧は渡さない）を JSDoc に書いた。
    *   `js/wiring/CharacterPartListWiring.js`：注入 `characterAnchorEditor`。行・見た目・落とす場所・並びに `anchors` を渡し、`resolvePlace` に `resolvePartDropPlace`、選択の行の識別子（`#listSelectedRowIds`・`#handleRowClick`）に `listPartRowIds`、`resolveRowPressAction`・`shouldSelectPressedRow` の `mode` に `toPartListRowMode(getMode())`。`js/main.js`：注入の1行。`js/core/InputModes.js`：置き場所の理由のコメントに `CharacterPartListRules` を足した。
    *   テスト：`test/core/CharacterPartListRules.test.js` を更新（行の並び・字下げ・原点のアンカーが一番上・親が見つからないアンカー・落とす場所・字下げ0の線・直す前後で並びが同じ・`null`・全部動かして原点のアンカーの行で `null`・`toPartListRowMode`）。`node --test` は fail 0、`node tools/check-rules.js` は違反0。

### タスク11: JSDoc の記載漏れの確認と作業レポートの完成
*   **作業内容** :
    *   `node tools/check-rules.js` は違反0（`jsdoc`・`header` を含む）。`js/core/CharacterMenuItemRules.js` の `resolveCharacterMenuItemStates` の `@param` の型の `},characterState:` に空白を1つ足した（JSDoc だけ）。ほかに JSDoc の漏れは見つけていない。
    *   RES の整え：3章タスク5の対象ファイルと4章タスク5の欄から `CursorShapeRules.test.js`（変えていない）を実態に合わせて直した。5章「タスク4の注意」の `characterAnchorEditor` の未使用のメモを、タスク6・7・10で使われる今の状態に直した。
    *   「開発資料の更新予定」は、この RES の2章にまとまった分から変えていない（このタスクでは新しい項目なし）。

### タスク12: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` に「開発資料の更新予定」を反映した（`import-rules` の表は変えていない）。1章：表で照らせない向きの `edit/` 内の import に `CharacterAnchorEditor` → `CharacterAnchorEditRules` を足した。2章：キャラクターの中身の形式の行にアンカーの値の形と既定の値（`createCharacterAnchor`）、パーツの変換の行に向きを写す口とアンカーのキャラ全体の位置・角度、角度のそろえ方の行にアンカーの角度、新しい2行（`CharacterAnchorRules`・`commitCharacterAnchors`／`deleteSelected`）。3章：書き足す手順の「パーツの値のキー」を「パーツ・アンカーの値のキー」に、用語の使い分けに「アンカー」（パスの点とキャラクターのアンカーを混ぜない。`ListSelectionRules` の `anchorId` はどちらでもない）を足した。
    *   テストは置かない（資料の反映）。

### 通しの監査の指摘の修正
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` の用語の使い分け「アンカー」の行を直した（パスの点の例を `BezierHandle` の `isSmoothAnchor`・`PathVertexEditor`/`InputTracker` の `retractAnchorAt` に、`anchors` は中身のキーとしてキャラクターのアンカーの側へ、識別子を4つの形で並べ、`Shift` の起点に `CharacterPartSelection` の `getAnchorId`・`setAnchorId` を追加）。
    *   名前を命名の決まりへ直した：`CharacterPartListPanel.js` の `#createCharacterAnchorRow`、`CharacterPartListRules.js` の `CHARACTER_ANCHOR_ROW_KIND`、`CharacterAnchorEditRules.js` の `CHARACTER_ANCHOR_NAME_PREFIX`、`CharacterAnchorEditor.js` の `CHARACTER_ANCHOR_ID_RANDOM_LENGTH`、`CharacterViewWiring.js` の `characterAnchorMarks`。
    *   `CharacterSerializer.js`：`cloneParts`・`cloneAnchors` を `cloneList` に統合（JSDoc も両方に使うと分かる形に）。`CHARACTER_FORMAT_VERSION` の JSDoc の `anchors` の文を今の形に直した。
    *   動きは変えていない。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだ範囲と理由**（REQ 作業手順1）：
    *   `js/core/InputModes.js`（アンカーのツールの操作モードの値の置き場を決めるため）・`js/core/CanvasInputRules.js` の `isPanPress`（新しいモードで画面の移動が今のまま働くかの確かめ）・`js/core/ModeSwapRules.js` の `isReadoutSnapSuppressed`（新しいモードでステータスバーの座標の丸めが `Ctrl` で止まるかの確かめ）・`js/core/CursorSpriteRules.js` と `test/core/CursorSpriteRules.test.js`・`test/core/CursorShapeRules.test.js`（場面を足したときのテストの形）。
    *   `js/core/ItemListRules.js` の `resolveRowPressAction`・`shouldSelectPressedRow`（アンカーのツールの間に一覧の行で選べるかの確かめ。共用なので変えず、モードを直して渡す）・`js/core/ItemRowRules.js` の `resolveRowIndent`・`js/palette/ItemListPanel.js` の字下げの書き方（`--row-indent`）・`js/palette/ToolPalette.js`（ボタンが無いときの扱い）・`js/wiring/MenuBarWiring.js`（メニューの状態を集める時）・`js/core/MenuItemRules.js` の表示のメニューの項目（✓の項目の形）。
    *   `js/edit/CharacterMarkRules.js`（書き出していない変更の印が `parts` だけを比べ、アンカーで変わらないことの確かめ）・`js/edit/CharacterImporter.js` の `createEmptyDocument` の使い方・`test/edit/CharacterImporter*.test.js` の中身の比べ方（`anchors` を足したときの影響の確かめ）。
    *   `js/core/SpriteIconRules.js`・`test/core/SpriteIconRules.list.test.js`・`asset/sprite/ICONS.md`（ボタンを足すときの突き合わせ）、`tools/check-rules.js` の先頭（検査の内容）、`_log/res/closed/261217_1851_RES_Phase19-04_Part_Transform.md`（計画書の書き方の前例）。
    *   計画の見直しで読んだ範囲：`js/core/ListSelectionRules.js` の `anchorId`（一覧の `Shift` の起点。用語の使い分けのため）・`js/main.js` のパスの点の注入（`retractAnchorAt`・`toggleAnchorAt`）・`js/core/MenuItemRules.js` の `MenuItemFacts`（表示の状態のキーを足したときの typedef）。
*   **版を上げないことの影響**：今の読み取りは `document` の知らないキーを捨てるので、この変更より古いエディタで開いて書き戻すと `anchors` が落ちる（パーツは正しく開ける）。同じページを新しい版へ置き換えて使う前提なので、版を上げず古い記録の開けることを優先した（設計0(1)）。
*   **書き出し・読み込みとの関係（次の作業まで）**：アンカーを置いても、書き出していない変更の印（`*`）は付かない（印は `parts` だけを比べ、書き出したキャラクターファイルの中身も変わらないため。REQ のとおり比べ方は変えない）。キャラクターファイルの読み込みで既存のキャラクターを上書きすると、中身が `createEmptyDocument` から作り直されるので、そのキャラのアンカーは消える（読み込みは次の次の作業で直す）。
*   **2枚以上選んでいるときの当たり**：「クリックした所に絵があるもののうち一番手前」を、選んでいるパーツの中だけで塗った内側を含めて手前から調べる形にした（画面の選択の当たりの1段め（選んでいるパーツの輪郭が先）は、全部が選んでいるパーツなので使わない）。当たりの幅・印の四角・隠したパーツの扱いは `findPartAt` のまま。発注者のテストプレイで、重なったパーツで思った親になるかを確かめてほしい。
*   **置くきっかけ**：押した時点（`mousedown`）で置く（パーツのツールと同じく、少し動かして離しても1つ置く）。ダブルクリックでは2つ置かれる。
*   **目視で確かめてほしい所**：印・矢印・縁取りの色が、白・黒の背景とパーツの絵の上で見えること。親のリンクの点線の見え方。パーツを引く・回す・拡大縮小する途中にアンカーがついてくること。左右反転・縦横で違う倍率のパーツで向きが絵と合うこと。一覧のアンカーの行の字下げ・アイコン・行のドラッグの線がまとまりの境目に字下げなしで出ること（間に動かす行があるときは線がその行の下に出る。設計10）。
*   **タスク4の注意**：`CharacterPartEditor` の注入 `releaseCharacterAnchors` は必須（省くと `deleteSelected` が例外になる）。今の `CharacterPartEditor*.test.js` のうち `deleteSelected` を呼ぶ `commands`・`move` だけ渡した（ほかの生成は `deleteSelected` を呼ばない）。`main.js` の `characterAnchorEditor` はタスク4の時点では未使用だったが、タスク6（置く入口 `CharacterAnchorTool`）・7（描く）・10（一覧）で使われるようになった。付け替えは `deleteSelected` で消すときだけで、パーツを消すほかの経路は今のところ無い。
*   **タスク5の注意**：アンカーのツールのボタンの絵は `data-sprite-icon="tool-character-anchor"` のスプライトが無ければ文字（⚓）のまま。目視で、ボタンを押すとカーソルが十字になり、キャンバスのクリックでパーツを選ぶ・引くが起きないこと（`Space`・中ボタンの画面の移動は効く）を確かめてほしい。`A` のキーはタスク6で足すので、この時点ではボタンでしか切り替わらない。アンカーのツールの間はホバー・クリックの選択は `OperationMode.SELECT` 限定のため働かない。`CursorSceneRules` の先頭の責務定義（import は `InputModes` のみ）は変わらない。
*   **タスク6の注意**：置いたアンカーはタスク7まで画面に描かれない（中身に入り、取り消し・やり直しは効く）。`A`のキーはキャラクターエディタのときだけ働き、ベクターエディタの`A`（頂点の選択）は今のまま。ツールの切り替え後も選択は変わらないので、親にしたいパーツを選んでからアンカーのツールでクリックする。目視で、パーツを選んでクリックするとそのパーツが親になること（取り消し・やり直しで1件ずつ）を確かめてほしい。
*   **タスク7の注意**：アンカーの色は橙（`#ff8c00`）・縁取りは濃い茶（`#2b1700`）・リンクは橙の75%の透明で決めた（目視で見え方を確かめ、変えるなら`index.html`の3行だけ）。点線のリンクは`displayState.isCharacterAnchorLinksVisible()`が真の間だけ出る（切り替えのキー`L`・メニューはタスク8で足すので、この時点では切り替える入口が無く常に出る）。`MenuItemRules`は`getState()`に増えた`characterAnchorLinksVisible`を読まないので判定は変えていない。
*   **タスク8の注意**：`L`とメニュー「親のリンク」（表示のメニュー、グリッドの下）で点線を出す／隠す。✓は表示の状態から求めるので、メニューを開くたびに合う。目視で、`L`で点線が消える・出ること、ベクターエディタで`L`が何も起こさないことを確かめてほしい。親のリンクのメニューの項目はベクターエディタには出ない（`CHARACTER_MENU_DEFINITIONS`だけ）。`index.html`のボタン・title側の変更は無い。
*   **タスク9の注意**：`CharacterPartListPanel` はアンカーの行を出せるが、配線（`CharacterPartListWiring`）が `kind: 'characterAnchor'` の見た目を渡すのはタスク10なので、この時点の画面にはアンカーの行は出ない。目視はタスク10の後で、アンカーの行の字下げ・頭のアイコン（丸と矢印）の見え方を確かめてほしい。アンカーの行は `data-part-id` を持たず、押す・クリック・ダブルクリックは何も起きない。
*   **タスク10の注意**：目視で、一覧にアンカーの行（原点のものが一番上、パーツの直下に1段下げて）が出ること、パーツを引いたとき線がまとまりの境目で字下げ0になること、アンカーのツールの間も一覧の行で選べることを確かめてほしい。`ItemListRowDrag` の `resolvePlace` は `null` も受ける前提（既定は `place` をそのまま返す）。`resolvePartDropPlace` と `resolvePartDropOrder` の決まり（まとまり・境目）は対で、片方を変えるときはもう片方と「直す前後で同じ並び」のテストを見直す。アンカーの行は `data-part-id` を持たないので押す・名前の編集は何も起きない。開発資料への影響：「更新予定」のとおりで追加なし。
*   **タスク12の注意**：用語の使い分けの「アンカー」は更新予定に無かったが、REQ のとおり足すと決めた（パスの点の `isSmoothAnchor`・`retractAnchorAt` などと混ざって読まれるのを防ぐため）。
*   **「親が今のパーツに無ければ原点として扱う」の判定が2か所**：`js/core/CharacterAnchorRules.js`（`findParentPart`）と `js/core/CharacterPartListRules.js`（`listPartRowEntries`・`resolvePartDropOrder`）に別々にある。今は食い違わないが、次の作業（アンカーを選ぶ・親の付け直しなど）で、どちらを持ち主にするかを決め、片方から呼ぶ形にそろえるとよい。
