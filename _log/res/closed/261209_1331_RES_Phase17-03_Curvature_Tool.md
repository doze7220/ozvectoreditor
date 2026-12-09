# RES: 作業計画・作業レポート (Phase 17-03) : 曲線ツール
* 参照元REQ: `./_log/req/261208_1823_REQ_Phase17-03_Curvature_Tool.md`

## 1. 作業目的
点を打つだけで、その点を通るなめらかな曲線を描ける曲線ツールを、ペンの仲間として左のツールバー（ペンの次のボタン）・数字キー`2`・`P`の順の表（ペン → 曲線ツール → ペン …）に出す（REQ 要件1〜4）。描き方は着手の時点の曲線のツールの仕組み（`PathJoinRules`のツールの種類の表の`'curve'`の行と、点を通る曲線の式`drawnCurveSegments`）をそのまま使い、変えるのは「開いたまま点2つで終えると`Line`になる」所だけ（ペンと同じく、点2つでもいつもパス）。終え方・閉じる・描き足し・つながる・最後の点の取り消し・吸い付き・`Shift`の45°・スナップ・履歴・スタイルは、ペンと同じ続けて引く線の仕組みのまま（2か所に書かない）。

*   **着手の時点の前提の確かめ（本書の作成時にソースで確かめた。相違なし）**：
    *   区間は`'line'`・`'bezier'`だけ（`Path.js`の`SEGMENT_KIND_LINE`・`SEGMENT_KIND_BEZIER`、作業データの版8＝`DocumentSerializer.js`の`CURRENT_DOCUMENT_VERSION = 8`）。点の種類の判定は`BezierHandle.isSmoothAnchor`だけ。
    *   `ShapeFactory.js`の`SHAPE_REGISTRY`は`pen`（`toolbar: true`・`digit: 1`・`createPenDraft`）・`curve`（`toolbar: false`・`digit: null`・`createDrawnCurve`・`fromJSON: null`）・`arc`（3）・`rect`（4）・`circle`（5）・`line`・`path`（読み込み専用）。`SHAPE_TYPES`は`create !== null && toolbar`から導出（今は`pen`・`arc`・`rect`・`circle`）。`PEN_SHAPE_TYPE = DRAWN_LINE_TOOL.PEN`。対応表・`SHAPE_TYPES`・`create`のJSDocに「`'curve'`はツールに出さない」旨がある。
    *   `ToolRules.js`の非公開の`PEN_FAMILY_TOOL_IDS = Object.freeze([PEN_SHAPE_TYPE])`と`resolvePenFamilyTool`（表にあれば次・無ければ先頭）。`TOOL_IDS`・`resolveActiveTool`は`SHAPE_TYPES`から決まる。`KeyboardShortcuts`の数字キーは`SHAPE_TYPES`×`getToolDigit`、`KeyP`は`selectPenFamilyTool`（`main.js`が`selectTool(resolvePenFamilyTool(resolveCurrentTool()))`）。`InputTracker.setShapeType`は`SHAPE_TYPES`外を`console.warn`で無視。`OptionBarGroupRules`は`SHAPE_TYPES`の図形のツールにスタイルを出す。`main.js`の`toolActions`も`SHAPE_TYPES`から作る。
    *   `PathJoinRules.js`の非公開の`resolveDrawnToolMode`：`'pen'`＝`{ keepSpecs: true, line: false, handleDrag: true }`、`'curve'`＝`{ keepSpecs: false, line: true, handleDrag: false }`。`line`を読むのは`buildFinishedDrawnLine`→非公開の`buildLineOrPath`の`allowLine`だけ。点を通る曲線の式は非公開の`drawnCurveSegments`だけ（`ShapeGeometry.js`には無い）。`acceptsDrawnHandleDrag`はペンだけ真。
    *   `InputTracker.handleMouseDown`の(5-1)は`acceptsDrawnLinePress(図形種別)`が真のときだけ押したまま引く操作を始め、曲線ツールは今のクリックの道筋（押して引いても何も始めず、離した後の`click`で直前の`mousemove`の付いてくる線の先に点を打つ）。
    *   吸い付き：`EndpointSnapRules.isSnapDrawShapeType`・`VertexSnapRules.isVertexSnapDrawStartShapeType`は`isDrawnLineTool`で、`'curve'`でも真。
    *   `index.html`の左のツールバーの図形のまとまりは`#tool-pen`（`title`「ペン (P / 1)」・✒）・`#tool-arc`（3）・`#tool-rect`（4）・`#tool-circle`（5）。
    *   本書の作成時に、リポジトリの写しで「`'curve'`の行の`line`を偽にする」「`curve`の項を`toolbar: true`・`digit: 2`にする」をそれぞれ試し、`node --test`で落ちるテストを確かめた（3章の各タスクの対象ファイルに挙げたものだけ）。
*   **本書の完了の時点でできていること**：左のツールバーのペンの次に曲線ツールのボタン（`title`「曲線ツール (P / 2)」）があり、`2`で曲線ツール、ペンの仲間を選んでいる間の`P`でペン ⇄ 曲線ツールが切り替わる。曲線ツールはクリックで点を打つと点を通るなめらかな曲線になり、押して引いてもヒゲを出さず、引き終えるとふつうのヒゲの曲線（`'bezier'`の区間のパス）になる。点2つでもパス。ペンの挙動は変わらない。

## 2. アーキテクチャ設計

### 要件1: ツールバー・キー
*   **対応表の項**（`js/core/ShapeFactory.js`）：`curve`の項を`toolbar: true`・`digit: 2`にする。項の位置はペンの次のまま（`SHAPE_TYPES`＝`pen`・`curve`・`arc`・`rect`・`circle`。ボタンの並び・`TOOL_IDS`の並びもこの順）。`label: '曲線'`・`create`・`fromJSON: null`は変えない（`fromJSON: null`は作業データの`'curve'`のエラー文「作業データでは読めない図形種別です」を保つため）。これだけで次が曲線ツールにも働く（コードは変えない）：`ToolRules`の`TOOL_IDS`・`resolveActiveTool`（押し込みの表示）、`KeyboardShortcuts`の数字キー`Digit2`・`Numpad2`（`getToolDigit`）、`InputTracker.setShapeType`の受理、`OptionBarGroupRules`（スタイルのまとまり）、`main.js`の`toolActions`（`selectShapeTool('curve')`。線を引いている途中なら`finishLineDrawing`で終えてから切り替える＝要件3の「ツールの切り替えで終える」）。
*   **仲間の順の表のための値**：`ShapeFactory`に`export const CURVE_SHAPE_TYPE = DRAWN_LINE_TOOL.CURVE;`を足す（`PEN_SHAPE_TYPE`と同じ形。JSDocに「曲線ツールの図形種別。`ToolRules`の`P`で切り替えるツールの仲間の順の表のために出す。ほかの場所に`'curve'`の文字列を書かず、この値を使う」を書く）。`core/`で`'curve'`の文字列を書くのは`ShapeFactory`だけのまま（`ShapeFactory`自身も文字列ではなく`DRAWN_LINE_TOOL.CURVE`を使う）。
*   **仲間の順の表**（`js/core/ToolRules.js`）：`PEN_FAMILY_TOOL_IDS = Object.freeze([PEN_SHAPE_TYPE, CURVE_SHAPE_TYPE])`。`resolvePenFamilyTool`の本体は変えない（表にあれば次・末尾なら先頭、表の外なら先頭）。結果：ペン → 曲線ツール、曲線ツール → ペン、ほかのツール・`null`・表の外の値 → ペン。
*   **左のツールバー**（`index.html`）：`#tool-pen`の直後に`<button type="button" id="tool-curve" class="tool-btn icon-btn" title="曲線ツール (P / 2)">∿</button>`（アイコンは文字`∿`＝U+223F。ボタンは同じまとまり`.tool-palette-group`に1段で並べる。階層は作らない）。ペンの`title`「ペン (P / 1)」は変えない。CSS は変えない（左のツールバーの高さに対しボタン1つ分の余裕は十分ある）。
*   **キー**（`js/core/KeyboardShortcuts.js`）：コードは変えない。`SHORTCUT_BINDINGS`のJSDocの「1＝ペン・3＝弧・4＝矩形・5＝円。2はどの項にも当たらない」を「1＝ペン・2＝曲線ツール・3＝弧・4＝矩形・5＝円」に直すだけ。
*   **変えないことを確かめたファイル**：`main.js`（`toolActions`・`selectPenFamilyTool`は`SHAPE_TYPES`・`resolvePenFamilyTool`から決まる）、`OptionBarGroupRules.js`、`MenuItemRules.js`（ツールの項もキーの表示も無い）、`CursorShapeRules.js`（図形種別を見ない）、`VectorModel.js`（`startDraft`は`ShapeFactory.create`へ渡すだけ、`replaceDraft`は種別を見ない）、`CanvasManager.js`（作成途中の図形はパスとして描くだけ）、`InputTracker.js`（下の要件2）、`EndpointSnapper.js`（下の要件3）。

### 要件2: 描き方
*   **作成途中の線**：着手の時点の`'curve'`の行（`keepSpecs: false`）のまま。点を打つ（`addDrawnPoint`）・付いてくる線の先を動かす（`moveDrawnTip`）・最後の点を消す（`removeLastDrawnPoint`）たびに、打った点＋付いてくる線の先の並びから`drawnCurveSegments`で全区間の引っ張る点を求め直す（前の区間の曲がりも描き直す。最後の点からカーソルまでの区間も同じ式）。作成途中の線の区間の種類は`'bezier'`だけ（`'smooth'`は無い）。
*   **押して引いてもヒゲを出さない**：`handleDrag: false`のまま（`acceptsDrawnHandleDrag('curve')`が偽 → `InputTracker`の(5-1)に入らない → 今のクリックの道筋。押して引いて離すと、離した後の`click`で直前の`mousemove`で決めた付いてくる線の先（離した位置。吸い付き・丸め・`Shift`の45°を当てた位置）に点が打たれる。待機からは離した位置から描き始める）。`InputTracker`は変えない。
*   **引き終えた形**：`buildFinishedDrawnLine`は打った点だけ（付いてくる線の先を除く）から`drawnCurveSegments`で求めた`'bezier'`の区間のパスを返す（着手の時点のまま）。打った点`P0..Pn`の開いた線の区間は、最後の点を打つ直前（付いてくる線の先が`Pn`の位置にあったとき）の作成途中の線の区間と同じ値になる（同じ点の並びを同じ式で求めるため）。打った点の中ほどの点はなめらか（`isSmoothAnchor`が真）。区間の値はデータとして持つだけなので、引き終えた後に点を動かしても前後の曲がりは求め直されない（求め直すのは作成途中の線だけ）。頂点の選択でヒゲを引いて直せる（変えない）。
*   **点を角にする操作は入れない**（変えない）。

### 要件3: 終え方・つなぎ方・取り消し・修飾キー（ペンと同じ）
*   **点2つでもパス**（変える所はここだけ）：`PathJoinRules`のツールの種類の表の`'curve'`の行を`{ keepSpecs: false, line: false, handleDrag: false }`にする。これで`buildFinishedDrawnLine(…, false, 'curve')`は打った点2つでも`Line`ではなく、`drawnCurveSegments`の区間1つ（引っ張る点が2点を結ぶ線分を3等分する点＝直線と同じ形）の開いたパスを返す（ペンの点2つは`'line'`の区間のパスで、区間の種類は違うが形は同じ直線）。`buildLineOrPath`・`DrawnToolMode`の`line`の列は残す（表の列として、ツールの種類ごとに選べる形を保つ。今はどの行も偽になる）。自動の名前はパスなので「パス n」（`ItemAttributeRules`が`type`の`'path'`から付ける。変えない）。
*   **終え方・閉じる・描き足し・つながる・最後の点の取り消し**：`EndpointSnapper`の`clickDrawnLine`・`finishDrawnLine`・`commitDrawnLine`・`removeDrawnLinePoint`と`PathJoinRules`の`planDrawnLineJoin`・`buildFinishedDrawnLine`・`canCloseDrawnLine`・`isOnLastDrawnPoint`をペンと共有する（変えない）。閉じたときは1周をひとつの連なりとして求め、始点もなめらか（`closedSegmentSpecs`→`drawnCurveSegments(points, true)`）。描き足し・つながるの描いた区間は描いた線の点だけから`drawnCurveSegments`で求め、相手の線の区間は変えない（`planDrawnLineJoin`。曲線ツールでは`handles`を当てない）。
*   **`Shift`の45°・スナップ・頂点への吸い付き・結合する吸い付き**：`InputTracker`・`EndpointSnapper`・`EndpointSnapRules`・`VertexSnapRules`のまま（`'curve'`で働く）。
*   **履歴・スタイル**：線を引き終えるまでが1件（`#commitDrawnShape`・`#reflectDrawnJoin`）、色・スタイルは直前に使った値（`VectorModel.startDraft`・`replaceDraft`）。変えない。
*   **ペンへの影響が無いこと**：変えるのは表の`'curve'`の行の`line`だけで、`'pen'`の行・`keepSpecs`の分岐・`applyDrawnLinePress`は変えない。ペンで引き出したヒゲの値はどの操作の後も変わらない（テストで確かめる）。

### 要件4: 自動テスト
*   新しいテストファイル2つ（命名は開発資料の「自動テスト」の項）：
    *   `test/shapes/PathJoinRules.curve.test.js`：曲線ツールの描き方の規則のうち、今のテストに無いものだけ。作成途中の線どうし・作成途中の線と終えた線を公開関数の結果どうしで比べるもの（開いたまま・閉じるで引き終えた形が引いている途中の形と同じこと・頂点4つ以上での最後の点の取り消し）だけ。期待値は、なるべく同じ規則の公開関数どうしの結果を突き合わせて書く（式を写さない）。点2つでもパスで作成途中の区間と同じ形になること（タスク1で期待値を直す`test/shapes/PathJoinRules.test.js`のテストで保つ）・閉じた線の全部の点がなめらかなこと・描き足し・つながる（作成途中の線をそのまま渡し、描いた部分が描いた点だけから求めた値になる・相手の線の区間は変わらない）・頂点3つ→2つの最後の点の取り消し・ペンのヒゲがクリックで点を打つ・先を動かす・最後の点を消す・終える（開いた・閉じた）の後も変わらないこと（REQ要件4の「ペンで引き出したヒゲが今までどおり変わらないこと」）は、`test/shapes/PathJoinRules.test.js`・`test/shapes/PathJoinRules.pen.test.js`に既にあるので書かない（どのテストが保つかはタスク1に書く）。
    *   `test/edit/EndpointSnapper.curve.test.js`：実物の`VectorModel`・`HistoryManager`を組み合わせた曲線ツールの最後の点の取り消し（点が減っても履歴・図形一式が変わらない・始点だけならやめて履歴が増えない）だけ。押下の判定は`test/edit/EndpointSnapper.pen.test.js`に、点2つ・点3つで終える・閉じる（履歴1件）と偽物の依存での最後の点の取り消しは`test/edit/EndpointSnapper.test.js`に既にあるので書かない（点2つで終える形はタスク1で既存のテストの期待値を直して確かめる）。
*   既存のテストの期待値を直すもの（本書の作成時に写しで確かめた）：`test/shapes/PathJoinRules.test.js`（打った点2つで`Line`）・`test/edit/EndpointSnapper.test.js`（実物の組み合わせ・点2つで`line`）・`test/core/ShapeFactory.test.js`（`SHAPE_TYPES`の並び・`create`の種別の一致・`getToolDigit`）・`test/core/ToolRules.test.js`（`TOOL_IDS.slice(6)`・`resolvePenFamilyTool`）・`test/core/KeyboardShortcuts.keydown.test.js`（`Digit2`・`Numpad2`）。
*   DOMの部品・配線（`main.js`・`index.html`）・`InputTracker`・画面の描画の見た目にはテストを置かない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（図形種別の対応表・ツールの規則・キーのJSDoc）、`./js/shapes/`（続けて引く線の規則）、`./index.html`、`./test/core/`・`./test/shapes/`・`./test/edit/`
*   **関連する論理クラス**:
    *   変更：`ShapeFactory`（`curve`の項・`CURVE_SHAPE_TYPE`・JSDoc）、`ToolRules`（仲間の順の表・JSDoc）、`KeyboardShortcuts`（JSDocだけ）、`PathJoinRules`（ツールの種類の表の`'curve'`の行・JSDoc）、`index.html`（ボタン1つ）
    *   変えない（確かめた）：`InputTracker`、`EndpointSnapper`、`EndpointSnapRules`、`VertexSnapRules`、`VectorModel`、`CanvasManager`、`OptionBarGroupRules`、`MenuItemRules`、`CursorShapeRules`、`main.js`
    *   新規のファイル：テスト2つだけ（ソースの新しいファイルは無い）

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `core/`：横断的な処理・状態を持たない規則の関数など。`shapes/`：図形クラス／共通の関数／図形をまたぐ規則（`shapes/`の外から使う。`PathJoinRules`・`EndpointSnapRules`・`VertexSnapRules`）。`edit/`：io/・core/の機能を組み合わせた手順（`EndpointSnapper`）。
    *   importの表（変えない）：`js/core/ -> js/core/`、`js/core/ -> js/shapes/ 出元だけ: ShapeFactory`、`js/shapes/ -> js/shapes/`、`js/edit/ -> js/shapes/ 出元だけ: … EndpointSnapper …`、`test/ -> js/ node:`。`shapes/`は`core/`をimportしない（`DRAWN_LINE_TOOL`は`PathJoinRules`が正本で、`ShapeFactory`がそれを使う）。
    *   判断の要る向き：`ShapeFactory`をimportする規則は`ToolRules`（今は`SHAPE_TYPES`・`PEN_SHAPE_TYPE`。タスク3で`CURVE_SHAPE_TYPE`も）・`OptionBarGroupRules`・`ItemAttributeRules`。規則どうしのimportは一方向。
*   **責務の持ち主（同 2章）**：
    *   続けて引く線のツールの種類（ペン・曲線のツール）の見分けと、曲線のツールの引っ張る点の求め直し → `js/shapes/PathJoinRules.js`のツールの種類の表だけ（`InputTracker`・`EndpointSnapper`は図形種別を不透明に渡すだけ）。
    *   `P`で切り替えるツールの仲間の順 → `js/core/ToolRules.js`の仲間の順の表だけ。
    *   パスの頂点が「なめらか」か「角」かの判定 → `js/shapes/BezierHandle.js`の`isSmoothAnchor`だけ（テストで呼ぶだけ）。
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js`だけ（変えない）。
    *   履歴の積み方 → `js/core/HistoryManager.js`の`beginEdit`・`commitEdit`だけ（変えない）。
    *   オプションバーのまとまり → `js/core/OptionBarGroupRules.js`の`resolveOptionBarGroupVisibility`だけ（変えない。図形のツールは自動でスタイル）。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`関数・`applyMode`・`applyShapeType`だけ（変えない）。
*   **各ファイルの先頭の責務定義（抜粋）**：
    *   `ShapeFactory.js`：図形種別一覧の正本（対応表）と、種別に応じた生成・復元の振り分け。`core/`層で図形種別の対応づけを許容する唯一の例外。`shapes/`だけをimportする。先頭に「図形種別の追加手順」（2：`SHAPE_REGISTRY`へ項、`toolbar`・`digit`、3：`toolbar`が真なら`index.html`へ`id="tool-<type>"`のボタンと`title`の数字キー、`TOOL_IDS`・数字キーは導出なので変えない）。
    *   `ToolRules.js`：ツールの識別子と、押し込みの表示にするツールと、`P`で切り替えるツールの仲間の順を求める規則（状態を持たない関数）。DOMに触れない。仲間を足すときは`TOOL_IDS`に識別子があることを確かめて`PEN_FAMILY_TOOL_IDS`へ足すだけ。
    *   `KeyboardShortcuts.js`：キー→操作の対応はここ1か所（`SHORTCUT_BINDINGS`）。数字は`ShapeFactory`の`digit`が決め、`index.html`のボタンの`title`と手で揃える。
    *   `PathJoinRules.js`：線の結合の規則と、ペン・曲線のツールで続けて引く作成途中の線の点の並びの規則（ツールの種類の表で見分ける）と、ペンのヒゲの組み立てと、ツールの種類の値（`DRAWN_LINE_TOOL`）の定義。状態を持たない関数と定数。表示倍率・モデル・履歴・DOM・操作モードを知らない。
    *   `EndpointSnapper.js`：吸い付きの照会と、描き足し・結合・閉じる、続けて引く線の付いてくる先を動かす・点を打つ・最後の点を消す・終える操作のモデルへの反映を、規則に従って行う手順。図形種別の分岐を持たない。
    *   `InputTracker.js`：ユーザー入力の解釈とModel・ビュー変換への反映。線を引いている途中は補助の手順を呼ぶだけで、打った点の並び・終える／閉じるの判定を持たない。
    *   `index.html`：左のツールバーのボタン（`id="tool-<識別子>"`、`title`にキー）。
*   **自動テスト（開発資料の「自動テスト」の項）**：`node --test`（`node:test`・`node:assert/strict`だけ）。補助関数は各テストファイルの中に書き、JSDoc（`@param`・`@returns`）と先頭行の単一責務のJSDoc（3行以内）を書く。対象は相対パスで公開APIだけを通す。`test/edit/`は実物の`VectorModel`などを組み合わせてよい。`console.warn`の抑止は`t.mock.method`。`main.js`・`index.html`・`InputTracker`・描画の見た目にはテストを置かない。テストのためにソースを変えない（`export`の追加・privateの公開・処理の切り出しをしない）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章の「表で照らせない、判断の要る向き」の`ShapeFactory`をimportする規則の項（今の95行）の`ToolRules`の括弧書きを直す（タスク3で`ToolRules`が`ShapeFactory`から`CURVE_SHAPE_TYPE`もimportするため）：「`ShapeFactory` を import する規則は `ToolRules`（`SHAPE_TYPES`・`PEN_SHAPE_TYPE`・`CURVE_SHAPE_TYPE`）・`OptionBarGroupRules`（…）・`ItemAttributeRules` で、…」（ほかの部分は今のまま）。
*   importの表（`tools/check-rules.js`が読む表）・責務の持ち主（2章）は変わらない（ツールの種類の表・仲間の順の表の持ち主は今のまま）。

## 3. タスクリスト
各タスクの作業内容の最後の3項目（JSDocの確認・詳細作業内容の記入・開発資料の更新予定の追記）は、REQの「計画書に必ず含めるべきタスクごとの作業」で、どのタスクでも行う。どのタスクも終わりで`node --test`が全件合格し、`node tools/check-rules.js`が終了コード0で、画面が開ける（起動時にエラーにならない）こと。

*   [x] タスク1: 曲線ツールの線を点2つでもパスにし、描き方をテストで固める（要件2〜4）
    *   **監査** : あり（続けて引く線の規則の変更・新しいテスト）
    *   **対象ファイル** :
        *   `./js/shapes/PathJoinRules.js` :（更新。ツールの種類の表の`'curve'`の行とJSDocだけ）
        *   `./test/shapes/PathJoinRules.test.js` :（更新。「buildFinishedDrawnLineは打った点2つでLine・3つで…」のテストだけ）
        *   `./test/edit/EndpointSnapper.test.js` :（更新。「実物の組み合わせ（曲線のツール）: 点2つで終える → line1件・履歴1件」のテストだけ）
        *   `./test/shapes/PathJoinRules.curve.test.js` :（新規）
        *   `./test/edit/EndpointSnapper.curve.test.js` :（新規。実物の組み合わせでの最後の点の取り消しのテストだけ）
    *   **作業内容** :
        *   `PathJoinRules`の`resolveDrawnToolMode`の`'curve'`の行を`{ keepSpecs: false, line: false, handleDrag: false }`にする。ほかのコード（`'pen'`の行・`buildLineOrPath`・`DrawnToolMode`の`line`の列）は変えない。
        *   JSDocを直す（ソースのコメントに曲線ツールの描き方とペンとの違いを書く）：
            *   `resolveDrawnToolMode`の表の`'curve'`の行：「開いたまま点2つなら`Line`」を「開いたまま点2つでもパス（区間は`drawnCurveSegments`の1区間で、直線と同じ形）」へ。曲線ツールの描き方（点を打つだけで点を通る曲線。押して引いてもヒゲを出さない。作成途中の線の引っ張る点だけを求め直し、引き終えた線はふつうの`'bezier'`の区間のパスで、その後に点を動かしても求め直さない。点を角にする操作は無い）と、ペンとの違いはこの表の行の値（`keepSpecs`・`handleDrag`）だけで、終え方・閉じる・描き足し・つながる・最後の点の取り消し・吸い付きは同じ関数を通ることを書く。
            *   `DrawnToolMode`の`line`：今はどの行も偽であること（列は表の選べる値として残す）。
            *   `buildFinishedDrawnLine`：「点2つで開いたまま終えた線は`Line`になる（データ上は直線）」を消し、曲線ツールも点2つでパスになることと、開いたまま終えた線の区間は最後の点を打つ直前（付いてくる線の先が最後の点の位置にあったとき）の作成途中の線の区間と同じ値になること（同じ点の並びを同じ式で求めるため）を書く。`@returns`の「2つで`Line`（ペンは`Path`）」を「2つ以上で開いた`Path`」に直す。
            *   `buildLineOrPath`の`allowLine`の説明は今のまま（表の`line`から受ける）でよいかを確かめ、表の値の説明と食い違う所だけ直す。
            *   `moveDrawnTip`の`@returns`など、曲線ツールが`Line`を返す旨の記述がほかに残っていないかを`grep`で確かめ、あれば直す（`PathJoinRules.js`の中だけ）。
        *   既存のテストの期待値を直す：`test/shapes/PathJoinRules.test.js`の上記のテストは、打った点2つの入力を引っ張る点が割り切れる座標（例：`[[0, 0], [30, 0], [30, 0]]`）にして、`type`が`'path'`・開いた線・`'bezier'`の区間1つ（2点を結ぶ線分を3等分する点）を確かめる形にし、テスト名も直す。このテストで、点2つでもパス（`Line`でない）で、区間が作成途中に見えていた区間と同じ形であること（作成途中の`createDrawnCurve`の区間も3等分する点であることは同ファイル1432-1437行「createDrawnCurveは頂点2つ・'bezier'の区間1つの開いたパス…」にある）を保つ（新しいテストファイルには書かない）。`test/edit/EndpointSnapper.test.js`の上記のテストは`type`が`'path'`（区間1つの`'bezier'`）・履歴1件・取り消しで消えることを確かめる形にし、テスト名も直す。
        *   `test/shapes/PathJoinRules.curve.test.js`（新規。先頭行に単一責務のJSDoc。補助関数にJSDoc）。作成途中の線は`createDrawnCurve`・`addDrawnPoint`・`moveDrawnTip`（`'curve'`）で組み立てる。
            *   開いたまま終えた形：打った点`P0..Pn`（n≧2）を、付いてくる線の先を`Pn`へ動かした時点の作成途中の線（最後の点を打つ直前）の`segments`・`points`と、その後に点を打って（`addDrawnPoint`）`buildFinishedDrawnLine(…, false, 'curve')`で終えた線の`segments`・`points`が同じ。区間の種類はすべて`'bezier'`、中ほどの点はすべて`isSmoothAnchor`が真。
            *   閉じる：打った点3つ以上で、付いてくる線の先を始点へ動かした作成途中の線と、`buildFinishedDrawnLine(…, true, 'curve')`の閉じた線を比べ、最初の区間と閉じる区間を除く区間（`P1→P2`〜`Pn-1→Pn`）が同じ。始点まわりの2区間は1周の式で変わる（着手の時点の決まり。同じでないことは確かめない）。
            *   最後の点の取り消し（頂点4つ以上）：`[P0, P1, P2, T]`の作成途中の線に点を打って付いてくる線の先を`T2`へ動かしてから`removeLastDrawnPoint(…, 'curve')`で消すと、元の線の付いてくる線の先を`T2`へ動かした線（`moveDrawnTip`）と同じ（作成途中の線どうしの比べ。消した後も区間が2つ以上残り、前の区間の曲がりも描き直す）。
            *   次は既存のテストにあるので書かない（`test/shapes/PathJoinRules.pen.test.js:164-174`、`test/shapes/PathJoinRules.test.js:1465・1473・1484・1939・1963・2046・3135・3146`。行番号は本書の作成時のもので、テスト名で探す）：
                *   点2つで終えるとパス（`Line`でない）・区間1つで、作成途中に見えていた区間と同じ形（上で期待値を直す`PathJoinRules.test.js:1473`のテストと、同ファイル1432-1437行「createDrawnCurveは頂点2つ・'bezier'の区間1つの開いたパス（引っ張る点は2点を結ぶ線分を3等分する点）」）。
                *   閉じて終えた線の全部の点がなめらか（始点も）（`PathJoinRules.test.js:1484-1496`「buildFinishedDrawnLineは閉じて3つで全区間'bezier'（区間3つ）の閉じたパス（全部の点がなめらか）」の1496行の`isSmoothAnchor`が`[true, true, true]`）。
                *   ペンのヒゲを持つ作成途中の線にクリックで点を打つ（`addDrawnPoint(…, 'pen')`）と区間の値が保たれる（`PathJoinRules.test.js:3135-3144`「addDrawnPoint(pen, 'pen')は区間の値を保ち、新しい付いてくる線の区間は'line'（クリックだけなら'line'の区間だけ）」）。その後に先を動かしても`control1`が保たれる（同ファイル3146-3150行「moveDrawnTip(pen)はTを動かし、tが'bezier'ならcontrol2をTにする（control1は保つ）。2点でもパス」）。
                *   ペンのヒゲが、先を動かす（`moveDrawnTip`）・最後の点を消す（`removeLastDrawnPoint`）・開いたまま終える（`buildFinishedDrawnLine`）の後も同じ値で残る（`PathJoinRules.pen.test.js:164-174`「点を打った後に先を動かす・最後の点を消す・終えるでもヒゲが同じ値で残る」）。閉じて終えたときのヒゲ（同ファイル204行「閉じて終えると始点がなめらか…」・219-238行の「buildFinishedDrawnLine: 閉じる区間のstartHandle」）。REQ要件4の「ペンで引き出したヒゲが今までどおり変わらないこと」は、これらのテストと上の`addDrawnPoint`（`PathJoinRules.test.js:3135-3144`）・`moveDrawnTip`（同3146-3150行）のテストで保つ（タスク1の変更は表の`'curve'`の行だけで、これらのテストは期待値を直さずに合格し続けること）。
                *   曲線ツールの最後の点の取り消しで頂点3つ→2つの曲線のパスになり引っ張る点を求め直す・頂点2つ→`null`（`PathJoinRules.test.js:1465-1472`「removeLastDrawnPointは頂点3つ→頂点2つの曲線のパス…」）。
                *   描き足し：作成途中の線（`makeCurveDrawn`＝`createDrawnCurve`・`addDrawnPoint`・`moveDrawnTip`で組み立てたもの）をそのまま`planDrawnLineJoin`へ渡し、描いた部分の区間が描いた点だけから求めた値になる（`PathJoinRules.test.js:1939-1945`「描き始めだけ吸い付く（終点側）…」と、向きの違う続くテスト）。相手の線の曲線の区間が変わらない（同ファイル2046-2052「相手の線の曲線の区間（引っ張る点）は変わらず、ペンの結果も変わらない」）。
                *   つながる：同じ形の入力・向き（相手の線の始点側・描いた向きのまま並ぶ）で描いた部分の区間を確かめている（`PathJoinRules.test.js:1963-1969`「描き終えだけ吸い付く（始点側）…」）。
                *   REQ要件4の「描き足し・つながるが引いている途中の形と同じこと」は、上の2つのテストが作成途中の線そのものを`planDrawnLineJoin`へ渡して描いた部分の区間を確かめていることで保つ。
        *   `test/edit/EndpointSnapper.curve.test.js`（新規。先頭行に単一責務のJSDoc。補助関数にJSDoc。組み立ては`test/edit/EndpointSnapper.test.js`の`setupReal`（`model`・`history`・`snapper`を返す）と同じ形を、このファイルの中に書く）：
            *   実物の組み合わせでの最後の点の取り消し：`startDraft(…, 'curve')`から`clickDrawnLine`・`moveDrawnLineTip`（`'curve'`）で点を打った作成途中の線に、`removeDrawnLinePoint('curve')`を繰り返す。消すたびに作成途中の線の点が1つ減り、区間はすべて`'bezier'`のまま（曲線のパスのまま）・`history.canUndo()`が偽のまま・図形一式（`getShapes()`）が空のまま。打った点が始点だけになったら偽を返して作成途中の線が無くなり、そのときも`history.canUndo()`が偽・図形一式が空（ペンの同じ手順は`test/edit/EndpointSnapper.test.js`の「実物の組み合わせ: 点を打つ・最後の点を消すの間は履歴・図形一式が変わらない」にあり、曲線ツールの実物の組み合わせは無い）。区間の求め直しの値は確かめない（偽物の依存で`test/edit/EndpointSnapper.test.js`の「removeDrawnLinePoint（曲線のツール）」に既にある）。
            *   次は既存のテストにあるので書かない：押下の判定（`acceptsDrawnLinePress('curve')`が偽・`beginDrawnLinePress('curve', …)`が`null`＝`test/edit/EndpointSnapper.pen.test.js`）、点2つで終える（タスク1で期待値を直す`test/edit/EndpointSnapper.test.js`の実物の組み合わせのテスト）、点3つで開いたまま終える・始点に吸い付いて閉じる（履歴1件。同ファイルの実物の組み合わせのテスト）、偽物の依存での最後の点の取り消し（同ファイル）、点を打つ・付いてくる線の先・描き足し・つながるの手順（同ファイル）。
        *   `node --test`で、上に挙げた2つのほかに、曲線ツールの点2つの線が`Line`であることに頼るテストが落ちたときだけ、その期待値を同じ方針で直す（本書の作成時の写しでは2つだけ）。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク1を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する。

*   [x] タスク2: 曲線ツールをツールの対応表で出し、左のツールバーと`2`で選べるようにする（要件1・4）
    *   **監査** : あり（図形種別の一覧の形の変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/core/ShapeFactory.js` :（更新）
        *   `./js/core/KeyboardShortcuts.js` :（更新。`SHORTCUT_BINDINGS`のJSDocの数字キーの記述だけ）
        *   `./index.html` :（更新。左のツールバーのボタン1つだけ）
        *   `./test/core/ShapeFactory.test.js` :（更新）
        *   `./test/core/ToolRules.test.js` :（更新。`TOOL_IDS`・`resolveActiveTool`の確かめだけ。`resolvePenFamilyTool`はタスク3）
        *   `./test/core/KeyboardShortcuts.keydown.test.js` :（更新。数字キーのテストだけ）
    *   **作業内容** :
        *   `ShapeFactory`：`SHAPE_REGISTRY`の`curve`の項を`toolbar: true`・`digit: 2`にする（位置・`label`・`create`・`fromJSON: null`は変えない）。`export const CURVE_SHAPE_TYPE = DRAWN_LINE_TOOL.CURVE;`を`PEN_SHAPE_TYPE`の後に足す（JSDocは2章「要件1」のとおり）。
        *   `ShapeFactory`のJSDocを直す：`ShapeRegistryEntry`の`toolbar`（偽は読み込み専用の種別だけ）、`SHAPE_REGISTRY`（「`'curve'`は仕組みだけを残してツールに出さない項」を、曲線ツールの項（ペンの仲間。`create`は曲線のパスを作る・作業データでは読めないので`fromJSON: null`）へ）、`SHAPE_TYPES`（「ツールに出さない種別（curve）は含まない」を消し、curveを含むことへ）、`create`の`@param type`（「またはツールに出さない'curve'」を消す）、`PEN_SHAPE_TYPE`のJSDocに曲線ツールの値は`CURVE_SHAPE_TYPE`であることを足すかを判断する。先頭の「図形種別の追加手順」は一般の手順なので、今の内容と食い違う所があるときだけ直す。
        *   `index.html`：2章「左のツールバー」のとおり`#tool-curve`のボタンを`#tool-pen`の直後に足す（`title`「曲線ツール (P / 2)」・中身`∿`）。
        *   `KeyboardShortcuts`：`SHORTCUT_BINDINGS`のJSDocの数字キーの記述を「1＝ペン・2＝曲線ツール・3＝弧・4＝矩形・5＝円」に直す（コードは変えない）。
        *   テストを直す・足す：
            *   `ShapeFactory.test.js`：`SHAPE_TYPES`の並びが`['pen', 'curve', 'arc', 'rect', 'circle']`で`line`・`path`を含まない。`create`で`type`が一致するのはペン・曲線ツールを除く種別（両方ともパスを作る）。`getToolDigit`はペン1・曲線ツール2・弧3・矩形4・円5、`line`・`path`・未知は`null`。`CURVE_SHAPE_TYPE`が`'curve'`でペンの値と違うこと。テスト名も合わせる。
            *   `ToolRules.test.js`：`TOOL_IDS.slice(6)`が`['pen', 'curve', 'arc', 'rect', 'circle']`、図形作成モードで`'curve'`なら曲線ツールが押し込みになること（テスト名も合わせる）。
            *   `KeyboardShortcuts.keydown.test.js`：「Digit2・Numpad2 は何も呼ばない」を「Digit2・Numpad2 で setShapeType が曲線ツールの種別で呼ばれる」に替える（種別の値は`ShapeFactory`から得る）。
        *   `node --test`で、`SHAPE_TYPES`の繰り返しのテスト（`VectorModel.style.test.js`・`OptionBarGroupRules.test.js`など）が曲線ツールでも合格することを確かめる（本書の作成時の写しでは、上の5件のほかは落ちない）。落ちるものがあれば、曲線ツールが`SHAPE_TYPES`に入ったことによる期待値だけを直す。
        *   起動時に`ToolPalette`の警告が出ない（`#tool-curve`と`TOOL_IDS`の`'curve'`がそろう）ことを、ソースの突き合わせで確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク2を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する。

*   [x] タスク3: `P`の仲間の順の表に曲線ツールを足す（要件1・4）
    *   **監査** : あり（`ToolRules`が`ShapeFactory`から新しい名前`CURVE_SHAPE_TYPE`をimportする＝開発資料の「表で照らせない、判断の要る向き」に当たる変更。責務の持ち主の表（`P`の仲間の順）の中身と`P`キーの動きも変わる）
    *   **対象ファイル** :
        *   `./js/core/ToolRules.js` :（更新）
        *   `./test/core/ToolRules.test.js` :（更新。`resolvePenFamilyTool`のテストだけ）
    *   **作業内容** :
        *   `ToolRules`：`ShapeFactory`からのimportに`CURVE_SHAPE_TYPE`を足し、`PEN_FAMILY_TOOL_IDS = Object.freeze([PEN_SHAPE_TYPE, CURVE_SHAPE_TYPE])`にする（`TOOL_IDS`に`'curve'`があることはタスク2で確かめ済み）。
        *   JSDocを直す：`PEN_FAMILY_TOOL_IDS`（「今はペンだけ」を「ペン → 曲線ツールの順」へ。足す仲間の例から曲線ツールを除く）、`resolvePenFamilyTool`（「今は表がペンだけなので、いつもペンの識別子を返す」を消し、ペン → 曲線ツール → ペン、表の外のツール・`null`ならペンと書く）、先頭のコメントの「新しいツールの足し方」の仲間の例（曲線ツールを除き、点の追加・点の削除・点の切り替えなど）。
        *   テスト（`resolvePenFamilyTool`）：ペン → 曲線ツール、曲線ツール → ペン、ペンの仲間でない`TOOL_IDS`の各ツール → ペン、`null`・表の外の値 → ペン、結果はいつも`TOOL_IDS`にある。値は`PEN_SHAPE_TYPE`・`CURVE_SHAPE_TYPE`をimportして使う。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク3を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（2章の95行の案を確かめる）。

*   [x] タスク4: 開発資料への反映（固定タスク）
    *   **監査** : なし（資料の反映だけ）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新。『開発資料の更新予定』が「特になし」なら変えない）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確かめ、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わるときだけ今の形を書く。ファイルの責務・決まり・手順・Phaseの番号・経緯は書かない）。今の予定は1章の`ShapeFactory`をimportする規則の項の`ToolRules`の括弧書きだけ。
        *   `node tools/check-rules.js`が終了コード0、`node --test`が全件合格であることを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク4を記入する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 曲線ツールの線を点2つでもパスにし、描き方をテストで固める
*   **作業内容** :
    *   `PathJoinRules.js`：`resolveDrawnToolMode`の`'curve'`の行を`line: false`にした。JSDoc（表の`'curve'`の行・ペンとの違い、`DrawnToolMode.line`、`buildFinishedDrawnLine`の説明と`@returns`）を直した。`buildLineOrPath`のJSDocは表の値と食い違わないので変更なし。曲線ツールが`Line`を返す旨の記述はほかに残っていない（grep確認）。
    *   `PathJoinRules.test.js`：「buildFinishedDrawnLineは打った点2つでも'bezier'の区間1つの開いたパス…」に直し、入力`[[0,0],[30,0],[30,0]]`で`path`・開いた線・`bezierSeg(10,0,20,0)`を確かめる形にした。
    *   `EndpointSnapper.test.js`：点2つで終えるテストを`'path'`・区間1つ`'bezier'`・履歴1件・undoで消えるに直し、テスト名も直した。
    *   新規：`test/shapes/PathJoinRules.curve.test.js`（開いたまま終えた形＝直前の作成途中の線と同じ・全区間bezier・中ほどの点がなめらか／閉じて終えた形の始点まわり以外の区間が同じ／頂点4つ以上の最後の点の取り消し）、`test/edit/EndpointSnapper.curve.test.js`（実物の組み合わせでの最後の点の取り消し）。
    *   `node --test`全件合格（5739件）、`node tools/check-rules.js`終了コード0。ほかに落ちたテストは無かった。

### タスク2: 曲線ツールをツールの対応表で出し、左のツールバーと`2`で選べるようにする
*   **作業内容** :
    *   `ShapeFactory.js`：`curve`の項を`toolbar: true`・`digit: 2`にし、`CURVE_SHAPE_TYPE`を`PEN_SHAPE_TYPE`の後に足した。JSDoc（`toolbar`、`SHAPE_REGISTRY`の`'curve'`の説明、`SHAPE_TYPES`、`create`の`@param type`、先頭の追加手順の括弧書き）を直した。`PEN_SHAPE_TYPE`のJSDocは変えていない。
    *   `KeyboardShortcuts.js`：`SHORTCUT_BINDINGS`のJSDocの数字キーの記述だけ直した（コード変更なし）。
    *   `index.html`：`#tool-pen`の直後に`#tool-curve`（`title`「曲線ツール (P / 2)」・`∿`）を足した。`ToolPalette`は`tool-`のidと`TOOL_IDS`を照合するので、`'curve'`と`#tool-curve`がそろい警告は出ない（ソースの突き合わせ）。
    *   テスト：`ShapeFactory.test.js`（`SHAPE_TYPES`の並び・`create`の一致対象からcurveも除く・`getToolDigit`・`CURVE_SHAPE_TYPE`のテスト追加）、`ToolRules.test.js`（`TOOL_IDS.slice(6)`・curveの押し込み）、`KeyboardShortcuts.keydown.test.js`（`Digit2`・`Numpad2`で曲線ツールの種別）。
    *   `node --test`全件合格（5742件）、`node tools/check-rules.js`終了コード0。上の以外に落ちたテストは無かった。
    *   diff監査の指摘で、`ShapeFactory.test.js`の`getToolDigit`のテスト名を「ペン1・曲線2・弧3・矩形4・円5で、ほかは null」に直した（名前のみ、中身は不変）。

### タスク3: `P`の仲間の順の表に曲線ツールを足す
*   **作業内容** :
    *   `ToolRules.js`：`CURVE_SHAPE_TYPE`をimportし、`PEN_FAMILY_TOOL_IDS = [PEN_SHAPE_TYPE, CURVE_SHAPE_TYPE]`にした。JSDoc（先頭の仲間の例、`PEN_FAMILY_TOOL_IDS`、`resolvePenFamilyTool`）を直した。
    *   `ToolRules.test.js`：`resolvePenFamilyTool`のテストを、ペン→曲線、曲線→ペン、仲間でないツール→ペン、`null`・表の外→ペン、結果が常に`TOOL_IDS`にある、に直した（値は`PEN_SHAPE_TYPE`・`CURVE_SHAPE_TYPE`）。
    *   `node --test`全件合格（5744件）、`node tools/check-rules.js`終了コード0。
    *   開発資料：2章の更新予定（`ToolRules`の括弧書きに`CURVE_SHAPE_TYPE`を足す）のとおりで追記なし。

### タスク4: 開発資料への反映（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`の1章（94行目の次の項）の`ShapeFactory`をimportする規則の項の`ToolRules`の括弧書きを「`SHAPE_TYPES`・`PEN_SHAPE_TYPE`・`CURVE_SHAPE_TYPE`」に直した（予定どおり。ほかは変更なし）。
    *   `node tools/check-rules.js`終了コード0（違反0件）、`node --test`全件合格（5744件）。

## 5. 懸念事項・要確認ポイント
*   **【要確認】点2つの線の区間**：曲線ツールで点2つのまま終えた線は、`drawnCurveSegments`の区間1つ（引っ張る点が2点を結ぶ線分を3等分する点の`'bezier'`）のパスにする（式を1か所に保つため。形は直線と同じ）。ペンの点2つは`'line'`の区間のパスなので、区間の種類が違う。そのため頂点の選択で片方の端を動かすと、曲線ツールの線は（動かした側の引っ張る点だけが一緒に動くので）少し曲がり、ペンの線は直線のまま。REQ要件3の「点2つなら直線の区間と同じ形のパス」を「形が直線と同じ」と読んだ。`'line'`の区間にしたい場合は、点2つのときだけ区間を`'line'`にする決まりを`PathJoinRules`に足す（計画の変更）。
*   **引き終えた形と引いている途中の形**：「同じ」は、最後の点を打つ直前（付いてくる線の先が最後の点の位置にあったとき）の作成途中の線と、終えた線が同じ値になることとして確かめる。`Esc`・ツールの切り替えで終えるときは、付いてくる線の区間が消え、最後の区間は付いてくる線の先を含めずに求め直すので、終える直前の見た目から最後の区間が少し変わる。始点で閉じるときは始点まわりの2区間が1周の式で変わる。どちらも着手の時点の曲線のツールの決まりのまま（REQの「今の曲線のツールの描き方を引き継ぐ」）。
*   **`line`の列**：表の`'curve'`の行の`line`を偽にすると、どの行も偽になり、`buildLineOrPath`の`Line`を作る枝は使われなくなる。表の列（ツールの種類ごとに選べる値）として残し、消さない（REQの範囲外の削除をしないため）。
*   **アイコン**：曲線ツールのボタンの中身は文字`∿`（U+223F）。環境のフォントによって見え方が変わるので、テストプレイで見え方を確かめてほしい（ほかのボタンも文字・絵文字）。
*   **押して引いたとき**：曲線ツールで押して引いて離すと、離した位置に点が打たれる（離した後の`click`。ブラウザの`click`は押した要素と離した要素が同じときだけ起きるので、キャンバスの外で離すと点は打たれない）。着手の時点の続けて引く線と同じで、`InputTracker`は変えない。画面での確かめはテストプレイで。
*   **REQの【関係する範囲】の外で読んだもの**：`js/wiring/ToolIconWiring.js`・`js/palette/ToolPalette.js`の先頭と`tool-`の照合（ボタンを足したときに起動時の警告が出ない条件を確かめるため）、`js/core/ItemAttributeRules.js`の`getTypeLabel`の呼び出し1行（終えた線の自動の名前が「パス n」のままかを確かめるため）、`js/io/DocumentSerializer.js`・`js/io/SpriteSerializer.js`・`js/shapes/Path.js`の`Catmull`・`'smooth'`の`grep`の結果（点を通る曲線の式がほかに無いかを確かめるため。`DocumentSerializer`の版7→8の移行に旧版の`'smooth'`を直す式があるが、作業データの移行のもので今回は触らない）、`tools/check-rules.js`の先頭（検査の対象を確かめるため）、`test/`の関係するテストファイル（落ちるテストを確かめるため）。
