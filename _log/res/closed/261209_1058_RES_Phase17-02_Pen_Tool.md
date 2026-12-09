# RES: 作業計画・作業レポート (Phase 17-02) : ペン
* 参照元REQ: `./_log/req/261208_1822_REQ_Phase17-02_Pen_Tool.md`

## 1. 作業目的
左のツールバーの直線のツールと曲線のツールを、Photoshopと同じペンのツールに置き換える（REQ 要件1〜6）。ペンはクリックで角の点、押したまま引くとなめらかな点とヒゲ（`Alt`で角、`Shift`で45°刻み）を打ち、終え方・閉じる・描き足し・つながる・最後の点の取り消し・吸い付きは今の続けて引く線の仕組みをそのまま使う。終えた線は点2つでもいつもパス。曲線のツールの仕組み（点を通る曲線の求め直し）はボタンとキーを外すだけで残し、描き方を変えない。

*   **着手の時点の前提の確かめ（本書の作成時にソースで確かめた。相違なし）**：
    *   区間は`'line'`・`'bezier'`だけ（`Path.js`の`SEGMENT_KIND_LINE`・`SEGMENT_KIND_BEZIER`。作業データの版8＝`DocumentSerializer.js`の`CURRENT_DOCUMENT_VERSION = 8`）。点`i`のヒゲは前の区間の`control2`・後の区間の`control1`、名前は`'bezier-in-<i>'`・`'bezier-out-<i>'`（`BezierHandle.js`）。`'smooth'`は作業データで受理しない。曲線の図形クラス・`corners`は無い。`Path`のコンストラクタは9引数。
    *   点の種類の判定は`BezierHandle.isSmoothAnchor`だけ（ほかは呼ぶかコメントで参照するだけ）。
    *   頂点の選択でヒゲを出す・引ける（`BezierHandleRules.collectBezierHandles`・`hitTestBezierHandle`・`resolveBezierHandleDragPoint`、`CanvasManager`の`bezierHandles`・`bezierHandleColor`、`index.html`の`--color-bezier-handle`）。
    *   オプションバーの「角」のまとまりは無い。
    *   左のツールバーは 選択・頂点の選択・キャンバス移動・スポイト・グラデーション・下絵／直線(1)・曲線(2)・弧(3)・矩形(4)・円(5)。`P`は`setMode(OperationMode.CREATE)`。直線・曲線のツールは点2つで終えると`Line`（`PathJoinRules`の非公開の`buildLineOrPath`）。ツールの種類は作成途中の線の最後の区間の種類（非公開の`drawnSegmentKind`）で読み、`InputTracker`・`EndpointSnapper`へは渡していない。
*   **本書の完了の時点でできていること**：左のツールバーにペン（`P`・`1`）があり、直線・曲線のボタンと`2`のキーは無い。ペンで要件2〜4の操作ができ、ヒゲの値はどの操作の後も変わらない。曲線のツールの作成途中の線・終えた形は今と同じ（規則の関数と`ShapeFactory.create('curve')`で確かめる。画面からは選べない）。

## 2. アーキテクチャ設計

### 要件1: ツールバー・キー

#### ペンの組み込み方（比べた結果：図形種別の一覧の項として足す）
| 比べる材料 | 図形種別の一覧（`SHAPE_TYPES`）の項にする | 図形種別でない新しいツールの識別子にする |
| --- | --- | --- |
| ツールの識別子・押し込み（`ToolRules`） | `TOOL_IDS`に自動で入り、`resolveActiveTool`は図形作成のモードで`shapeType`をそのまま返す（変更なし） | `TOOL_IDS`への追加と、`resolveActiveTool`にペンを返す分岐（操作モードを新設するか、図形作成のモードの中で見分ける）が要る |
| 数字キー・`P`（`KeyboardShortcuts`） | 数字キーは図形種別の項から作る今の形のまま（割り当ての値だけ表に持たせる）。`P`は新しい操作 | 数字キーの表に図形種別でない項を混ぜる形が要る |
| 作成途中の図形の作り方（`ShapeFactory.create`・`VectorModel.startDraft`） | `'curve'`の項と同じ形（`create`がパスを作る。`fromJSON: null`）。`VectorModel`・`InputTracker`は変えない | `startDraft`は図形種別を受けるので、ペンの作成途中を作る別の入口が`VectorModel`に要る |
| オプションバー（`OptionBarGroupRules`） | 図形のツールは自動で「スタイル」（変更なし） | `GROUPS_BY_TOOL`へ行を足す |
| 直線の図形・曲線のツール（要件1） | 対応表に「ツールに出すか」と「数字キー」を足せば、`'line'`は読み込み専用（`create: null`）、`'curve'`は仕組みを残してツールに出さない項にできる | 直線・曲線の項は別に外す必要があり、同じ変更が要る |

*   **決定**：ペンを`ShapeFactory`の対応表`SHAPE_REGISTRY`の項（種別`'pen'`、呼び名`'ペン'`、`fromJSON: null`）として足す。理由：図形作成のモード・`VectorModel.startDraft`・`InputTracker.currentShapeType`・`ToolRules.TOOL_IDS`・オプションバーの「スタイル」・吸い付きの照会（図形種別を不透明に渡す今の形）がそのまま働き、`InputTracker`・`VectorModel`・`OptionBarGroupRules`に分岐を足さずに済む。新しい識別子にすると、操作モードの新設か図形作成のモードの中の見分けが`InputTracker`・`ToolRules`・`OptionBarGroupRules`・`VectorModel`にまたがる。
*   **対応表の項の形**（`ShapeRegistryEntry`に2つ足す）：
    *   `toolbar: boolean`：ツールの識別子・左のツールバーのボタン・数字キーに出すか。
    *   `digit: number|null`：数字キー（`Digit<n>`・`Numpad<n>`）。`toolbar`が偽なら`null`。
    *   `SHAPE_TYPES` ＝ `create !== null && toolbar` の項の`type`（並び＝ボタンの並び）。
    *   並び：`pen`（`toolbar: true`, `digit: 1`）、`curve`（`create`は今のまま`createDrawnCurve`、`toolbar: false`, `digit: null`, `fromJSON: null`。版8の作業データの`'curve'`のエラー文「作業データでは読めない図形種別です: curve」を保つため項を残す）、`arc`（3）、`rect`（4）、`circle`（5）、`line`（`create: null`、`toolbar: false`。読み込み専用。呼び名`'直線'`はそのまま）、`path`（`create: null`）。
    *   結果：`SHAPE_TYPES = ['pen', 'arc', 'rect', 'circle']`、`TOOL_IDS = [..., 'underlay', 'pen', 'arc', 'rect', 'circle']`。
    *   `ShapeFactory`に静的メソッド`getToolDigit(type)`（その種別の`digit`。無い・`toolbar`が偽なら`null`）を足す。数字キーの値を`KeyboardShortcuts`に種別の文字列で書かない理由：`core/`で図形種別の対応づけを許されるのは`ShapeFactory`だけ（`ShapeFactory.js`先頭の責務）。
    *   ペンの`create`：タスク2では`(x1, y1, x2, y2) => new Line(x1, y1, x2, y2)`（今の直線のツールと同じ。仮）、タスク5で`PathJoinRules.createPenDraft`（頂点2つ・`'line'`の区間1つの開いた`Path`）に替える。
*   **ツールの種類の値の置き場**：`'pen'`・`'curve'`の文字列は`js/shapes/PathJoinRules.js`に`export const DRAWN_LINE_TOOL = Object.freeze({ PEN: 'pen', CURVE: 'curve' })`と`export function isDrawnLineTool(tool)`（どちらかの値なら真）として置く（`shapes/`は`core/`をimportできないため、`shapes/`の側を正本にする。タスク2）。`ShapeFactory`の対応表の`type`はこの値を使い（タスク2）、`ToolRules`のために`export const PEN_SHAPE_TYPE = DRAWN_LINE_TOOL.PEN`を`ShapeFactory`から出す（タスク3）。

#### `P`とツールの仲間の順の表（タスク3）
*   `js/core/ToolRules.js`に、非公開の凍結した配列`PEN_FAMILY_TOOL_IDS = Object.freeze([PEN_SHAPE_TYPE])`（仲間の順の表。唯一の置き場）と、`export function resolvePenFamilyTool(activeTool)`を足す：`activeTool`が表にあれば表の次（末尾なら先頭）、無ければ表の先頭を返す。今は表がペンだけなので、いつも`'pen'`。
*   ソースのコメントに足し方を書く：仲間（曲線ツール・点の追加・点の削除・点の切り替え）を足すときは、`TOOL_IDS`に識別子があることを確かめて表へ足すだけ。表の外のツールはこの関数を変えない。
*   `KeyboardShortcuts`：`KeyP`の項を`action: 'selectPenFamilyTool'`（引数なし）にし、`ShortcutActions`の型に足す（`setMode`の`OperationMode.CREATE`の項は無くなる。「直前の図形のツールへ戻る」も無くなる）。
*   `main.js`：今のツールを求める1か所の局所関数（`resolveActiveTool(inputTracker.getMode(), inputTracker.getShapeType(), styleEyedropper.isPicking())`）を`syncToolPalette`と共用にし、`shortcutActions.selectPenFamilyTool`は`selectTool(resolvePenFamilyTool(今のツール))`を呼ぶだけにする（判定は`ToolRules`）。

#### 数字キー（タスク2）
*   `KeyboardShortcuts`の数字キーの項は`SHAPE_TYPES`の各種別について`ShapeFactory.getToolDigit(type)`の値で`Digit<n>`・`Numpad<n>`を作る（`1`＝ペン、`3`＝弧、`4`＝矩形、`5`＝円。`2`はどの項にも当たらない）。表のJSDocの「Digit{n} → SHAPE_TYPES[n-1]」を直す。
*   テストで、`SHAPE_TYPES`の各種別に数字が1つずつあり重ならないこと、`Digit2`が何も呼ばないことを確かめる。keydownで確かめるテスト（数字キー・`P`）は`test/core/KeyboardShortcuts.keydown.test.js`に置く（`test/core/KeyboardShortcuts.test.js`は先頭で「document非依存」と決めているため）。

#### 左のツールバー（タスク2）
*   `index.html`の図形のまとまりの`#tool-line`・`#tool-curve`を消し、先頭に`<button type="button" id="tool-pen" class="tool-btn icon-btn" title="ペン (P / 1)">✒</button>`を置く（1段。アイコンは絵文字の✒）。弧・矩形・円の`title`は今のまま。
*   `js/wiring/ToolIconWiring.js`は選択・頂点の選択だけにスプライトを入れるので変えない（確かめ済み）。

#### 直線の図形・曲線のツール
*   `'line'`の図形は`create: null`で作れなくなるが、`fromJSON`・描き足し・つながる・結合の相手（`PathJoinRules`の`isJoinableLine`など）は今のまま。
*   `'curve'`は`InputTracker.setShapeType`が`SHAPE_TYPES`以外を受け付けないため画面からは選べなくなる。仕組み（`createDrawnCurve`・`drawnCurveSegments`）と`ShapeFactory.create('curve')`は残し、規則の関数とテストで今の描き方を保つ。

### 要件2〜4: ペンで押してから離すまでの判定の表
本表をそのまま`js/shapes/DrawnLinePressRules.js`（新規）の、先頭の責務定義の後のブロックコメントに書く。「押した所」の照会は今の続けて引く線の仕組みのまま（待機は`findDrawStartSnap`、線を引いている途中は直前の`mousemove`の`findDrawnLinePointSnap`の結果`#drawEndSnap`）。「引いた」＝押した所から`DRAG_START_THRESHOLD`（3スクリーンpx。今の左ドラッグの閾値にそろえる）を超えて動かした。超えなければクリックとして今の`handleClick`の道筋のまま。

| # | 状態 | 押した所 | 引いたか | 何をするか（行う操作） | ヒゲ（出る側＝引いた向き・入る側＝その反対） |
| --- | --- | --- | --- | --- | --- |
| 1 | 待機 | 吸い付きなし（吸い付くだけの頂点を含む） | クリック | 描き始め（始点P0を打つ。今と同じ） | なし |
| 2 | 待機 | 吸い付きなし | 引いた | 描き始め＋始点のヒゲ（`start`） | 出る側→最初の区間の`control1`。入る側→始点の外側のヒゲとして控え、閉じたときの閉じる区間の始点の側に使う |
| 3 | 待機 | 開いた線（直線・開いたパス）の端点 | クリック | 描き始め（描き足しの始まり。今と同じ） | なし |
| 4 | 待機 | 開いた線の端点 | 引いた | 描き始め＋その端点のヒゲ（`start`） | 出る側→描き進む側（最初の区間の`control1`）。入る側→始点の外側のヒゲとして控え、終えたときに相手の線のその端点の区間の、端点の側の引っ張る点にする（相手の区間は曲線になる） |
| 5 | 待機 | 弧の端点 | クリック／引いた | 3・4と同じ（描き足し） | 出る側は4と同じ。入る側は弧に当てない（弧の形を変えない） |
| 6 | 線を引いている途中 | 始点（閉じられる＝打った点3つ以上） | クリック | 閉じて終える（`close`） | 閉じる区間：最後の点の出る側のヒゲ（あれば）と、始点の外側のヒゲ（あれば）で曲線。どちらも無ければ直線 |
| 7 | 線を引いている途中 | 始点（閉じられる） | 引いた | 閉じて終える＋始点のヒゲ（`close`） | 出る側→最初の区間の`control1`（今の値を置き換える）。入る側→閉じる区間の`control2` |
| 8 | 線を引いている途中 | 最後の点の上（`isOnLastDrawnPoint`） | クリック／引いた | 開いたまま終える（`finish`。描き始めが端点なら描き足し）。終えた線はいつもパス。打った点が1つだけなら何も残さない | 引いてもヒゲは引かない。描き始めの線の側には、始点の外側のヒゲ（4の行で控えたもの）を当てる |
| 9 | 線を引いている途中 | ほかの線の端点・描き始めの線のもう一方の端点（結合する吸い付き） | クリック | つながって終える（`join`。今と同じ） | 押した端点の側はなし。描き始めの線の側には、始点の外側のヒゲ（4の行で控えたもの）を当てる（`handles = { start: 始点の外側のヒゲ, end: null }`） |
| 10 | 線を引いている途中 | ほかの線の端点など | 引いた | つながって終える＋その端点のヒゲ（`join`） | 出る側→相手の線のその端点の区間の、端点の側の引っ張る点。入る側→今引いてきた区間（付いてくる線の区間）の`control2`。描き始めの線の側は9と同じ（`handles = { start: 始点の外側のヒゲ, end: 出る側 }`） |
| 11 | 線を引いている途中 | 弧の端点 | クリック／引いた | 9・10と同じ | 出る側は弧に当てない。入る側は10と同じ |
| 12 | 線を引いている途中 | それ以外（吸い付くだけの頂点・閉じられない始点を含む） | クリック | 角の点を打つ（`addPoint`。前の区間は今の付いてくる線の区間のまま＝最後の点の出る側のヒゲが無ければ直線） | なし |
| 13 | 線を引いている途中 | それ以外 | 引いた | なめらかな点を打つ（`addPoint`） | 出る側→次の区間（付いてくる線の区間）の`control1`。入る側→前の区間の`control2`（前の区間は`control1`＝前の点の出る側のヒゲ、無ければ前の点＝長さ0、で曲線） |
| 14 | 引いている途中 | — | `Alt`を押した | それ以降、入る側はその時点の位置のまま、出る側だけがカーソルに付いてくる（角の点になる）。`Alt`を離しても角のまま。最初の移動から`Alt`なら入る側は点と同じ位置（長さ0） | — |
| 15 | 引いている途中 | — | `Shift` | 出る側のヒゲの向きを点からの45°刻みにする（入る側はその反対） | — |
| 16 | 引いている途中 | — | スナップ | ヒゲの先を丸める（`Ctrl`で丸めない）。頂点への吸い付き・結合する吸い付きはヒゲの先に効かない（照会しない） | — |
| 17 | 線を引いている途中（押す前） | — | `Shift`・吸い付き | 点を打つ位置は今と同じ（前の点から45°刻み・丸め・吸い付き。`#resolveDrawnLineEnd`・`findDrawnLinePointSnap`） | — |
| 18 | どれでも | — | `Alt`＋クリック | 普通のクリックと同じ（点の切り替えは入れない） | — |
| 19 | 線を引いている途中 | — | `Esc`・ツールの切り替え／`Backspace`・`Delete`・`Ctrl`+`Z` | 開いたまま終える／最後の点（とそのヒゲ）を消す（今と同じ道筋）。引いている間はキーを受けない（`KeyboardShortcuts`の`isDragging`） | — |

*   判定の順は今の`clickDrawnLine`の順のまま（6・7＞8＞9〜11＞12・13）。待機の押下はいつも`start`（描き足しかどうかは今と同じく終えるときに`startSnap`で決まる）。
*   始点の外側のヒゲ（2・4・5の行で控えた入る側。`#drawStartHandle`）は、終え方によらず（6〜11の行・`Esc`・ツールの切り替え）次のように当てる：閉じる（6）なら閉じる区間の`control2`（7は始点で引いた入る側で置き換える）。閉じない終え方（8〜11・`Esc`・ツールの切り替え）は`planDrawnLineJoin`の`handles.start`として渡し、描き始めの相手が結合できる線（弧でない）ならその端点の区間へ当て、相手が無い（2の行）・弧（5の行）なら当てない。
*   描き始めが端点（`startSnap`が`null`でない。3〜5の行）のときは6・7の行に当たらない（始点への吸い付きは`startSnap`が`null`のときだけ出る。`js/shapes/EndpointSnapRules.js`の`findDrawnLineSnapTarget`の`if (startSnap === null && canCloseDrawnLine(drawn))`）。描き始めの線のもう一方の端点で閉じる操作は9・10の行（つながる）の道筋を通り、始点の外側のヒゲは`handles.start`として描き始めの相手の線の端点の区間へ当たる。
*   規則：`js/shapes/DrawnLinePressRules.js`の`export function resolveDrawnLinePress({ starting, closeTarget, onLastPoint, joinTarget, dragged })` → `{ action, withHandles }`（`action`は`DRAWN_LINE_PRESS_ACTION`＝`START`・`CLOSE`・`FINISH`・`JOIN`・`ADD_POINT`の値。`withHandles = dragged && action !== FINISH`）。importなし・DOMなし。真偽値は`EndpointSnapper`が今の関数（`isDrawnStartSnap`・`canCloseDrawnLine`・`isOnLastDrawnPoint`。`#toUsableSnap`の後）で先にすべて求めて渡す（判定の順は規則の側だけに置き、`onLastPoint: !closeTarget && …`のように`EndpointSnapper`の側に順を書かない。そのため閉じる場合にも`isOnLastDrawnPoint`の許容距離の換算（`screenLengthToWorld`）が1回走るが、結果は変わらない）。`clickDrawnLine`もこの規則で分岐し、同じ決まりを2か所に書かない。`withHandles`は、`EndpointSnapper.beginDrawnLinePress`が`DrawnLinePress`の`withHandles`として持たせ、偽（8の行＝`FINISH`）なら`InputTracker.getDrawnLineHandleView`が空配列を返す（当たらないヒゲを見せない）。

#### ヒゲの向き・長さ（`js/core/PenHandleRules.js`、新規）
*   `resolvePenHandles({ anchor, pressPoint, pointer, constrain, step, breakSmooth, previous })` → `PenHandles = { out, in, broken }`（新しいオブジェクト）：
    *   `out` ＝ `resolveBezierHandleDragPoint({ anchor, tip: anchor, pressPoint, pointer, constrain, step })`（引いた向き＝押した所から今のカーソルへ。`Shift`は点からの45°、`step`で丸め。頂点の選択のヒゲと同じ関数を使い、45°・丸めを写さない）。
    *   `broken` ＝ `breakSmooth || previous?.broken === true`（一度`Alt`を押したら戻らない）。
    *   `in` ＝ `broken`なら`previous`の`in`（`previous`が無ければ`anchor`＝長さ0）、そうでなければ`anchor`について`out`の点対称（`2 * anchor - out`。同じ長さの一直線）。
*   `penHandleViewOf(anchor, handles)` → 描くヒゲの一覧`[{ anchor, tip: out }, { anchor, tip: in }]`（先が点と同じ座標のものは出さない。`handles`が`null`なら空配列）。
*   点の種類の判定は持たない（なめらか・角はヒゲの値の結果。テストで`BezierHandle.isSmoothAnchor`で確かめる）。

### 要件2〜4: ペンと曲線のツールの見分け方（比べた結果：ツールの種類を呼び出し側から渡す）
| 案 | 内容 | 判断 |
| --- | --- | --- |
| A. 作成途中の線のデータから読む（今の形を広げる） | 最後の区間の種類・全区間の種類などで読む | ペンの線は`'line'`・`'bezier'`が混ざり、曲線のツールの線（全部`'bezier'`）と見分けられない（ペンで全部の点を引くと同じ形になる）。不採用 |
| B. 作成途中の図形に印を持たせる | `Path`にツールの種類の印を足す | 図形クラスに入力の状態（どのツールで描いているか）を混ぜ、作業データ・`replaceDraft`・`toJSON`に影響する。不採用 |
| C. `InputTracker`の`currentShapeType`を`EndpointSnapper`経由で`PathJoinRules`へ渡す | `InputTracker`・`EndpointSnapper`は値を解釈せず渡すだけ。`PathJoinRules`がツールの種類の表を1か所に持つ | 採用 |

*   理由（C）：`currentShapeType`は作成途中の線と常に合っている（`setShapeType`は線を引いている途中なら作成途中を捨てる。ツールの切り替えは先に`finishLineDrawing`で終える）。`InputTracker`は今も`findDrawSnap`・`findDrawStartSnap`へ図形種別を不透明な値として渡しており、同じ形。終えた線が`Line`（曲線のツールの点2つ）でもツールの種類が分かるので、今の`drawnKindSource`の回り道が要らなくなる。
*   `PathJoinRules`のツールの種類の表（非公開。唯一の見分けの箇所）：
    *   `pen`：作成途中の線の区間の値をそのまま使う（求め直さない）。開いたまま点2つでもパス。押したまま引いてヒゲを出せる。
    *   `curve`：区間の引っ張る点を打った点の並びから`drawnCurveSegments`で毎回求め直す（今のまま）。開いたまま点2つなら`Line`（今のまま）。押したまま引く操作は受けない。
    *   どちらでもない値：続けて引く線の操作は`null`（計画なし）。
    *   表の「押したまま引いてヒゲを出せるか」は`export function acceptsDrawnHandleDrag(tool)`で外へ出す（タスク7。`EndpointSnapper.acceptsDrawnLinePress`がこれを呼ぶ）。
*   ツールの種類を受ける関数（末尾の引数`tool`）：`moveDrawnTip(drawn, point, tool)`・`addDrawnPoint(drawn, tool)`・`removeLastDrawnPoint(drawn, tool)`・`buildFinishedDrawnLine(drawn, closed, tool, startHandle = null)`・`planDrawnLineJoin(shapes, drawn, startSnap, endSnap, tolerance, tool, handles = { start: null, end: null })`（`tool`はタスク4・5、`startHandle`・`handles`はタスク7で足す）。非公開の`drawnSegmentKind`と`planDrawnLineJoin`の`drawnKindSource`は消す（タスク5）。`buildLineOrPath`（直線とパスの作り分けの唯一の箇所）は`Line`にしてよいかをツールの種類の表から受ける。
*   `EndpointSnapper`の続けて引く線のメソッドも末尾に`tool`を受け、`PathJoinRules`へ渡すだけ（`moveDrawnLineTip(point, tool)`・`removeDrawnLinePoint(tool)`。タスク4）。`InputTracker`は`this.currentShapeType`を渡す。終える・つなぐメソッドの引数の形は次の1つに決める（タスク4で`tool`まで足し、タスク5で`#reflectDrawnJoin`の今の`drawnKindSource`を消し、タスク8で`startHandle`・`handles`を足す）：
    *   `clickDrawnLine(startSnap, endSnap, tool, startHandle = null)`：閉じる（6の行）は`buildFinishedDrawnLine(drawn, true, tool, startHandle)`、開いたまま終える（8の行）は`finishDrawnLine(startSnap, tool, startHandle)`、つながる（9の行）は`commitDrawnLine(startSnap, endSnap, tool, { start: startHandle, end: null })`。
    *   `finishDrawnLine(startSnap, tool, startHandle = null)`：描き足しは`#reflectDrawnJoin(終えた線, startSnap, null, tool, { start: startHandle, end: null })`。
    *   `commitDrawnLine(startSnap, endSnap, tool, handles = { start: null, end: null })` → `#reflectDrawnJoin(作成途中の図形, startSnap, endSnap, tool, handles)`。
    *   `#reflectDrawnJoin(drawn, startSnap, endSnap, tool, handles = { start: null, end: null })` → `planDrawnLineJoin(…, tool, handles)`。
*   吸い付きの種別の判定：`EndpointSnapRules.isSnapDrawShapeType`は`isDrawnLineTool`を呼ぶ（`'line'`・`'curve'` → `'pen'`・`'curve'`）。`VertexSnapRules.isVertexSnapDrawStartShapeType`は`isDrawnLineTool(t)`か`'rect'`・`'arc'`・`'circle'`。

#### ペンの作成途中の線の形（`PathJoinRules`の中の約束。ソースのコメントに書く）
*   点：`[P0, …, Pn, T]`（`P0..Pn`＝打った点、`T`＝付いてくる線の先）。区間：`[s1, …, sn, t]`（`t`＝`Pn→T`の付いてくる線の区間）。
*   `Pn`の出る側のヒゲは`t`の`control1`（`t`が`'bezier'`のとき）。`Pn`の入る側は`sn`の`control2`。始点の外側のヒゲ（閉じる区間・描き足しの相手の区間の側）は作成途中の線に置けないので、`InputTracker`の作業用フィールド`#drawStartHandle`に控えて渡す（値は解釈しない。下の「押したまま引く手順」）。
*   `moveDrawnTip(pen)`：`T`を動かし、`t`が`'bezier'`ならその`control2`を`T`にする（`control1`は保つ）。ほかの区間は変えない。
*   `addDrawnPoint(pen)`（クリック）：`T`の写しを打った点に足す。今の`t`がそのまま新しい`sn+1`になり、新しい`t`は`'line'`。
*   `removeLastDrawnPoint(pen)`：`Pn`・`sn`・`t`を除き、新しい`t`は`sn`が`'bezier'`なら`{ bezier, control1: sn.control1, control2: T }`（前の点の出る側のヒゲを戻す）、そうでなければ`'line'`。打った点が始点だけなら`null`（今と同じ）。
*   `buildFinishedDrawnLine(pen, false)`：`T`と`t`を除いた開いた`Path`（点2つでもパス）。打った点が2つ未満は`null`。
*   `buildFinishedDrawnLine(pen, true, 'pen', startHandle)`：`T`を除き、閉じる区間（`Pn→P0`）は`t`が`'bezier'`か`startHandle`があれば`{ bezier, control1: t.control1 ?? Pn, control2: startHandle ?? P0 }`、そうでなければ`'line'`。打った点が`CLOSED_MIN_POINTS`未満は`null`。
*   `planDrawnLineJoin(…, 'pen', handles)`：描いた区間の指定＝作成途中の線（または終えた線）の区間の値そのまま（`segmentSpecsOf`）。`handles.start`・`handles.end`は、吸い付いた相手が結合できる線（弧でない）のとき、計画の前に相手の線の写し（同じid・同じ位置）のその端点の区間の、端点の側の引っ張る点にする（`'line'`の区間は曲線になる。相手の`Line`はパスの写しになる）。値が`null`か端点と同じ座標なら当てない。相手のほかの区間は変えない。`startSnap`と`endSnap`が同じ`shapeId`のとき（描き始めの線のもう一方の端点で閉じる。判定の表の9・10の行）は、1つの写しに両方を当てる（先に当てた結果に続けて当てる。写しを元の図形から1本ずつ作ると、相手が`Line`のとき区間が1つなので後から当てたヒゲが先に当てたヒゲを上書きするため）。
*   `createPenDraft(x1, y1, x2, y2)`：頂点2つ・`'line'`の区間1つの開いた`Path`。

#### 押したまま引く手順（ファイルの分担）
*   `PathJoinRules.applyDrawnLinePress(drawn, action, handles, tool)`（タスク7。ペンのときだけ働く。`handles`が`null`ならクリックと同じ形）：
    *   `start`：`t`を`{ bezier, control1: out, control2: out }`、`T`を`out`へ。
    *   `addPoint`：`T`の位置`A`を打った点にし、`A`への区間を`{ bezier, control1: Pnの出る側 ?? Pn, control2: in }`、新しい`t`を`{ bezier, control1: out, control2: out }`、`T`を`out`へ。
    *   `close`：`s1`の`control1`を`out`（`s1`が`'line'`なら`control2`は`P1`）、`t`を`{ bezier, control1: Pnの出る側 ?? Pn, control2: in }`（`T`は`P0`のまま）。
    *   `join`：`t`の`control2`を`in`（`t`が`'line'`なら`control1`は`Pn`）。
    *   `finish`：変えない。
    *   引いている間の見た目も離したときの確定も同じ関数を使う（見た目と結果が食い違わない）。
*   `PathJoinRules.getDrawnTip(drawn)`（タスク7）：作成途中の線の付いてくる線の先`T`（末尾の頂点）の新しい座標を返す（続けて引く線の形でない・頂点が2つ未満なら`null`。`drawn`を書き換えない）。今の`getLastDrawnPoint`は打った最後の点`Pn`を返すので別に足す。`EndpointSnapper`は図形固有のプロパティ名を読まない（読むのは`id`だけ）ため、`beginDrawnLinePress`の`anchor`はこの関数で求める。
*   `EndpointSnapper`に足すメソッド（タスク8。`edit/`。モデルの置き換え・確定・記録の順は今の`#commitDrawnShape`・`#reflectDrawnJoin`を使う）：
    *   `acceptsDrawnLinePress(tool)`：押したまま引く操作を受けるツールか（`PathJoinRules`の表）。
    *   `beginDrawnLinePress(tool, startSnap, endSnap, starting)` → `DrawnLinePress = { action, withHandles, anchor, joinTarget, tool, draft }`か`null`（作成途中が無いとき）。`action`・`withHandles`＝`resolveDrawnLinePress({ starting, closeTarget, onLastPoint, joinTarget, dragged: true })`の結果（`FINISH`なら`withHandles`は偽）、`anchor`＝`getDrawnTip(draft)`（作成途中の線の`T`＝押した所。吸い付き・丸め済み）、`draft`＝押した時点の作成途中の線。`InputTracker`は`anchor`・`withHandles`だけを読み、ほかは不透明に渡し返す。
    *   `previewDrawnLinePress(press, handles)`：`model.replaceDraft(applyDrawnLinePress(press.draft, …))`（記録しない）。
    *   `finishDrawnLinePress(press, handles, startSnap, startHandle)` → `{ drawing, startHandle }`：`start`・`addPoint`は置き換えて`drawing: true`（`start`なら`startHandle`を`handles.in`に、ほかは渡された値のまま返す）。`close`は`#commitDrawnShape(buildFinishedDrawnLine(当てた線, true, tool, handles.in))`。`join`は`#reflectDrawnJoin(当てた線, startSnap, press.joinTarget, tool, { start: startHandle, end: handles.out })`。`finish`は`finishDrawnLine(startSnap, tool, startHandle)`。
    *   `cancelDrawnLinePress(press)`：`model.replaceDraft(press.draft)`（押した時点の作成途中の線へ戻す。線を引いている途中から引き始めた押下の中断で使う。待機から引き始めた押下の中断は`InputTracker`が`cancelDraft`で待機へ戻す。下の`onCancel`）。
    *   クリックの道筋（`clickDrawnLine`）でつながるとき（9の行）も、`startHandle`を`commitDrawnLine(startSnap, endSnap, tool, { start: startHandle, end: null })`→`#reflectDrawnJoin`へ渡す（引数の形は上の「ペンと曲線のツールの見分け方」の`EndpointSnapper`の項のとおり1つに決めたもの）。
*   `InputTracker`（タスク9。判定・計算を持たない。規則と補助を呼んで結果を反映するだけ）：
    *   `handleMouseDown`：左ボタン・図形作成のモード・`snapAssist.acceptsDrawnLinePress(currentShapeType)`が真で、待機か「線を引いている途中」（`#isDrawingLine()`）なら、`DragTracker`のセッション（`threshold: DRAG_START_THRESHOLD`・`suppressClick: 'whenMoved'`）を始める。押した所のワールド座標と`Ctrl`を控える。状態は変えない（新しい入力の状態は足さない）。
    *   この枝の置き場：今の`handleMouseDown`は`if (this.state !== InputState.IDLE) return;`（`js/core/InputTracker.js` 1315行付近）で、待機でないと早く戻る。線を引いている途中（`DRAWING`）の押下を受けるため、この枝はその早い`return`より前に置く。置く順は、`#drag.isActive()`の`return`・スペース押下／キャンバス移動のモードのパンの開始・`event.button !== 0`の`return`の後（パンが先に勝つ今の順を変えない）で、`state !== IDLE`の`return`の前。
    *   動かさずに離した：何もしない（続く`click`で今の`handleClick`の道筋）。
    *   `onStart`：待機からなら、`handleClick`の描き始めの処理（`findDrawStartSnap`・丸め・`startDraft`・`DRAWING`）を非公開の共通メソッドに切り出したものを呼ぶ。続けて`snapAssist.beginDrawnLinePress(currentShapeType, #drawStartSnap, 待機からなら null／そうでなければ #drawEndSnap, 待機からか)`を控える。
    *   `onMove`：`resolvePenHandles`（`constrain = event.shiftKey`、`step = resolveUnitSnapStep(getUnitSnapStep(), hasCtrlModifier(event))`、`breakSmooth = event.altKey`、`previous` ＝前回の結果）の結果を控え、`snapAssist.previewDrawnLinePress`へ渡す。
    *   `onEnd(moved=true)`：`snapAssist.finishDrawnLinePress(press, handles, #drawStartSnap, #drawStartHandle)`の`startHandle`を`#drawStartHandle`へ入れ、`drawing`が偽なら待機へ戻して`#resetSnapState()`、真なら`#drawEndSnap`と表示を消す。
    *   `onCancel`：`DragTracker`の中断で呼ばれる。中断は window の blur（`DragTracker`自身の購読）と、`setMode`・`abortOngoingOperation`が共用する`#abortOngoingOperation`の`DragTracker.cancel()`（`js/core/InputTracker.js` 727〜729行・1078行付近。左ドラッグの中断の列挙は`#beginLeftDrag`のJSDoc 1747行付近）から起きる。引いている間の`Esc`は`cancelDraftOrClearSelection`の(1)が拡大縮小などのドラッグのほかは偽を返し、キーも`KeyboardShortcuts`が`isDragging()`の間受けないので来ない。戻し先は次のとおり（どれも記録しない）：
        *   `onStart`の前（閾値以内）の中断：作成途中を作っていないので何もしない。
        *   待機から引き始めた（`onStart`で描き始めの共通メソッドが作成途中を作った）後の中断：`this.model.cancelDraft()`・`state = IDLE`・`#resetSnapState()`（押す前の待機へ戻す。描き始めの点も残さない）。
        *   線を引いている途中から引き始めた後の中断：`snapAssist.cancelDrawnLinePress(press)`で押した時点の作成途中の線へ戻し、状態は`DRAWING`のまま、`#drawEndSnap`を`null`・表示を消す。`#drawStartHandle`は押す前の値のまま（変えるのは`start`＝待機からの押下だけで、確定の`onEnd`まで変えない）。
        *   どの場合も押下・ヒゲの控えを`null`にする。`setMode`・`abortOngoingOperation`の経路では、`onCancel`の後に`#abortOngoingOperation`の(2)が作成途中の線を捨てて待機へ戻す（今の、線を引いている途中に`setMode`したときと同じ）。blur の経路では、線を引いている途中からの押下なら押した時点の線のまま引き続けられる。
        *   ツールのボタンの経路（`finishLineDrawing`）は、左ボタンを押している間はボタンを押せず、キーも受けないので、引いている間には来ない。
    *   `getDrawnLineHandleView()`：押したまま引いている間で`press.withHandles`が真なら`penHandleViewOf(press.anchor, handles)`、`press.withHandles`が偽（8の行＝最後の点の上で押して引く`FINISH`）・ほかは空配列（判定はせず、規則の結果の`withHandles`を読むだけ）。
    *   `#drawStartHandle`は描き始め（クリック・押下）で`null`、`#resetSnapState()`で`null`。`clickDrawnLine`（閉じる・開いたまま終える・つながる）・`finishDrawnLine`（`Esc`・ツールの切り替え）へ渡す。
*   `main.js`：`renderCurrentState`の`bezierHandles`に`inputTracker.getDrawnLineHandleView()`の要素を続けて渡すだけ。`CanvasManager`は`anchor`・`tip`だけを読むので、`bezierHandles`の要素の型の`shapeId`・`name`を省略可とJSDocを直すだけ。

### 要件3: 履歴・スタイル（要件5）
*   履歴：引いている間（`previewDrawnLinePress`・点を打つ・先を動かす・最後の点を消す）は`replaceDraft`だけで記録しない。確定は今の`#commitDrawnShape`・`#reflectDrawnJoin`の`beginEdit`・`commitEdit`で1件。
*   スタイル：`replaceDraft`・`startDraft`が直前に使った値を当てる今の形のまま（ペンの作成途中の線もパスなので同じ）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（規則・入力・キー・描画のJSDoc）、`./js/shapes/`（続けて引く線の規則・押下の判定の表・吸い付きの規則）、`./js/edit/`（吸い付きの照会と反映）、`./js/main.js`、`./index.html`、`./test/`
*   **関連する論理クラス**:
    *   新規：`PenHandleRules`（`core/`。ペンのヒゲの向き・長さ・描くヒゲの一覧）、`DrawnLinePressRules`（`shapes/`。押してから離すまでの判定の表）
    *   変更：`ShapeFactory`（対応表の項・`toolbar`・`digit`・`getToolDigit`・`PEN_SHAPE_TYPE`）、`ToolRules`（仲間の順の表・`resolvePenFamilyTool`）、`KeyboardShortcuts`（`P`・数字キー）、`PathJoinRules`（ツールの種類の表・ペンの区間を保つ組み立て・`createPenDraft`・`applyDrawnLinePress`・`getDrawnTip`・相手の線へのヒゲ）、`EndpointSnapRules`・`VertexSnapRules`（ペンの種別）、`EndpointSnapper`（ツールの種類を渡す・押したまま引くメソッド）、`InputTracker`（押したまま引く手順・ツールの種類と始点の外側のヒゲを渡す）、`CanvasManager`（JSDocだけ）、`main.js`、`index.html`

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持たないレンダラー。`shapes/`：図形クラス／共通の関数（`BezierHandle`を含む）／図形をまたぐ規則（`shapes/`の外から使う。`PathJoinRules`・`EndpointSnapRules`・`VertexSnapRules`）。`edit/`：編集の手順（モデルの置き換えと記録）。
    *   importの表（変えない）：`js/main.js -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/`、`js/core/ -> js/core/`、`js/core/ -> js/shapes/ 出元だけ: ShapeFactory`（ほか`RotationRules`の行）、`js/edit/ -> js/shapes/ 出元だけ: PathJoiner EndpointSnapper PathVertexEditor PathSplitEditor`、`js/shapes/ -> js/shapes/`。`EndpointSnapper`は`core/`をimportできない（`edit/ -> core/`の出元に無い）。`InputTracker`は`edit/`をimportしない（補助を注入で受ける）。
    *   `ShapeFactory`をimportする規則は`ToolRules`（今は`SHAPE_TYPES`。タスク3で`PEN_SHAPE_TYPE`も）・`OptionBarGroupRules`・`ItemAttributeRules`（規則の数は増やさない。`KeyboardShortcuts`は処理として今もimportしている）。
*   **責務の持ち主（同 2章）**：
    *   点の種類（なめらか・角）の判定 → `js/shapes/BezierHandle.js`の`isSmoothAnchor`だけ（ペンは判定せず、ヒゲの値で決まる）。
    *   作業データの形式と版 → `js/io/DocumentSerializer.js`だけ（変えない。ペンは`'line'`・`'bezier'`の区間のパスを作る）。
    *   履歴の積み方 → `js/core/HistoryManager.js`の`beginEdit`・`commitEdit`だけ。
    *   オプションバーのまとまり → `js/core/OptionBarGroupRules.js`の`resolveOptionBarGroupVisibility`だけ（図形のツールは自動で「スタイル」）。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`関数・`applyMode`・`applyShapeType`だけ（例外：`js/wiring/`の配線のうち表示を同期するものは、担当の表示を同期する購読を持つ）。
*   **各ファイルの先頭の責務定義（抜粋）**：
    *   `ShapeFactory.js`：図形種別一覧の正本と、種別に応じた生成・復元の振り分け。`core/`で図形種別の対応づけを許容する唯一の例外。`shapes/`だけをimportする。
    *   `ToolRules.js`：ツールの識別子と押し込みの表示にするツールを求める規則。DOMに触れない。
    *   `KeyboardShortcuts.js`：キー→操作の対応はここ1か所（`SHORTCUT_BINDINGS`）。`index.html`の`title`は手で合わせる。
    *   `PathJoinRules.js`：結合・閉じる・描き足し・続けて引く線の作成途中の組み立て・直線とパスの作り分け（`buildLineOrPath`だけ）。図形クラスの内部を読まず`toJSON()`を読む。
    *   `EndpointSnapRules.js`・`VertexSnapRules.js`：結合する吸い付き・吸い付くだけの規則。
    *   `EndpointSnapper.js`：吸い付きの照会と、描き足し・結合・閉じるのモデルへの反映と記録（`#commitDrawnShape`・`#reflectDrawnJoin`）。
    *   `BezierHandleRules.js`：出すヒゲの集め方・当たり・引いた先の求め方（`resolveBezierHandleDragPoint`。`Shift`の45°・丸め）。
    *   `InputTracker.js`：ユーザー入力のModel・ビュー変換への反映。修飾キーの読み取りは規則の関数へ渡すこと等にだけ使う。`edit/`をimportしない。
    *   `DragTracker.js`：押下から解放までのドラッグのライフサイクル（閾値・click抑止）。意味は知らない。`onStart`は`begin()`の中で同期的に呼ばない。
    *   `CanvasManager.js`：Canvasへの純粋な描画。状態・図形・モデルを持たない。
    *   `main.js`：インスタンス化・注入・イベントバインドと決められた順の呼び出し。判定を持たない。
    *   `UnitSnapRules.js`・`MoveDirectionRules.js`：丸め・45°の規則。importなし。
*   **自動テスト（同 開発資料の「自動テスト」の項）**：`node --test`（`node:test`・`node:assert`だけ）。`main.js`・配線・`InputTracker`・DOMの部品・画面の描画の見た目にはテストを置かない。テストのために`export`・privateの公開・処理の切り出しをしない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   責務の持ち主（2章）に2行足す案（1か所に置く概念の持ち主の追加）：
    *   「続けて引く線のツールの種類（ペン・曲線のツール）の見分けと、曲線のツールの引っ張る点の求め直し → `js/shapes/PathJoinRules.js`のツールの種類の表だけ（`InputTracker`・`EndpointSnapper`は図形種別を不透明に渡すだけ）」
    *   「`P`で切り替えるツールの仲間の順 → `js/core/ToolRules.js`の仲間の順の表だけ」
*   importの表（`tools/check-rules.js`が読む表）の行は変わらない（`PenHandleRules`は`core/`内、`DrawnLinePressRules`は`shapes/`内、`EndpointSnapper`→`shapes/`は今の表にある）。
*   1章の「表で照らせない、判断の要る向き」の`ShapeFactory`を import する規則の項（`PROJECT_ARCHITECTURE.md` 95行）の`ToolRules`の括弧書きを直す案（タスク3で`ToolRules`が`ShapeFactory`から`PEN_SHAPE_TYPE`もimportするため）：「`ShapeFactory` を import する規則は `ToolRules`（`SHAPE_TYPES`・`PEN_SHAPE_TYPE`）・`OptionBarGroupRules`（`SHAPE_TYPES`。`ToolRules` も import する）・`ItemAttributeRules` で、…」（ほかの部分は今のまま）。
    *   （タスク3で確認済み）上の案のとおり、`ToolRules`は`ShapeFactory`から`SHAPE_TYPES`・`PEN_SHAPE_TYPE`をimportした。

## 3. タスクリスト
各タスクの作業内容の最後の3項目（JSDocの確認・詳細作業内容の記入・開発資料の更新予定の追記）は、REQの「計画書に必ず含めるべきタスクごとの作業」で、どのタスクでも行う。どのタスクも終わりで`node --test`が全件合格し、`node tools/check-rules.js`が終了コード0で、画面が開ける（起動時にエラーにならない）こと。

*   [x] タスク1: ペンのヒゲの向き・長さの規則（要件2・4・6）
    *   **監査** : あり（新しい規則の計算）
    *   **対象ファイル** :
        *   `./js/core/PenHandleRules.js` :（新規）
        *   `./test/core/PenHandleRules.test.js` :（新規）
    *   **作業内容** :
        *   2章「ヒゲの向き・長さ」のとおり`resolvePenHandles`・`penHandleViewOf`と型`PenHandles`を作る。importは`BezierHandleRules`の`resolveBezierHandleDragPoint`だけ（45°・丸めを写さない）。
        *   先頭の責務（3行以内）と、関数のJSDocに、出る側＝押した所から今のカーソルへの向き、入る側＝点対称（同じ長さの一直線）、`Alt`を一度押したら入る側をその時点の位置で止めて戻さないこと、最初の移動から`Alt`なら入る側は長さ0、`Shift`は点からの45°、`step`で丸め・`null`で丸めない、点の種類は判定しない（`BezierHandle.isSmoothAnchor`だけが判定する）ことを書く。
        *   テスト：なめらか（入る側が点対称・長さが同じ）、`Alt`で角（以降は出る側だけが動く・`Alt`を離しても角・最初から`Alt`で入る側は点と同じ）、`Shift`の45°、丸め（`step`あり・`null`）、`Shift`と丸め、`penHandleViewOf`（2本・先が点と同じものは出さない・`null`で空）。引数を書き換えないこと。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク1を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する。

*   [x] タスク2: 図形種別の対応表をペンに切り替える（ツールバー・数字キー・吸い付きの種別）（要件1・6）
    *   **監査** : あり（図形種別の一覧の形の変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/shapes/PathJoinRules.js` :（更新。`DRAWN_LINE_TOOL`・`isDrawnLineTool`と先頭の責務定義だけ）
        *   `./js/core/ShapeFactory.js` :（更新。`PEN_SHAPE_TYPE`はタスク3）
        *   `./js/core/KeyboardShortcuts.js` :（更新。数字キーの項だけ。`KeyP`はタスク3）
        *   `./js/shapes/EndpointSnapRules.js`・`./js/shapes/VertexSnapRules.js` :（更新）
        *   `./index.html` :（更新。左のツールバーのボタンだけ）
        *   `./test/core/ShapeFactory.test.js`・`./test/core/ToolRules.test.js`（`TOOL_IDS`・`resolveActiveTool`のペンの確かめだけ）・`./test/core/KeyboardShortcuts.keydown.test.js`（数字キー）:（更新）
        *   `./test/shapes/EndpointSnapRules.test.js`・`./test/shapes/VertexSnapRules.test.js` :（更新）
        *   図形種別`'line'`をツールの種別として渡しているテスト（条件：`startDraft`・`ShapeFactory.create`・`makeShape`・`draw`・`drawAndCommit`の引数、`for (const type of [...])`の並び、`findDrawSnap`・`findDrawStartSnap`の第1引数に`'line'`を渡すもの。図形クラスの`type`の値・区間の種類`'line'`・`ItemAttributeRules`の名前の確かめは当たらない）。本書の作成時に`grep`で挙げたもの：
            *   `./test/core/VectorModel.style.test.js`（223・241・252・288行）・`VectorModel.replaceDraft.test.js`・`VectorModel.items.test.js`（75・79・91・109・218・278・292・293・312行）・`VectorModel.insertTarget.test.js`・`VectorModel.rearrangeItems.test.js`
            *   `./test/edit/EndpointSnapper.test.js`（`startDraft`のほか`findDrawSnap('line', …)`の160・163・170・171・1248・1295行）・`EndpointSnapper.insertTarget.test.js`・`EndpointSnapper.items.test.js`・`EndpointSnapper.itemStates.test.js`（`findDrawSnap('line', …)`の74〜78行を含む）・`EndpointSnapper.vertexSnap.flow.test.js`（`findDrawStartSnap('line', …)`の112・143・182行を含む）・`EndpointSnapper.vertexSnap.test.js`（122・132・140・141・142・177・420行）・`VisibilityAndLock.flow.test.js`（497〜499行）・`GroupEditor.test.js`・`PathJoiner.close.test.js`・`CanvasFileOperations.test.js`（158行）・`CanvasFileOperations.export.test.js`（140行）・`CanvasFileOperations.png.test.js`（48行）
            *   `./test/io/DocumentSerializer.errors.test.js`（71行の`ShapeFactory.create('line', …)`だけ）・`./test/io/DocumentSerializer.roundtrip.test.js`（162行の`SHAPE_TYPES`の繰り返しと、195・442・976行の`ShapeFactory.create('line', …)`だけ）
            :（更新）
        *   `SHAPE_TYPES[0]`・`SHAPE_TYPES`の繰り返しで作成途中を作るテストと、`startDraft`を図形種別を省いて（既定の`SHAPE_TYPES[0]`で）呼ぶテスト（このタスクで`SHAPE_TYPES[0]`が`'line'`からペンに変わる。ペンの作成途中はこのタスクでは`Line`）：`./test/core/VectorModel.fillGradient.test.js`（40・50・59・65・74行）・`VectorModel.style.test.js`（94〜123・129・141・193・270・277行）・`VectorModel.compound.test.js`（112行）・`VectorModel.itemStates.test.js`（174行）・`VectorModel.replaceShapesKeepingIds.test.js`（190行）・`VectorModel.snapPoint.test.js`（90行）、`./test/edit/VisibilityAndLock.flow.test.js`（317行）:（確かめる。落ちる所があるときだけ更新。本書の作成時の目視では、作成途中の図形の種別名・`Line`であることに頼る所は見つからない）
    *   **作業内容** :
        *   `PathJoinRules`に`DRAWN_LINE_TOOL`・`isDrawnLineTool`を足す（JSDocに、続けて引く線のツールの種類の値の唯一の定義であること、`ShapeFactory`の対応表の種別と同じ値であることを書く）。先頭の責務定義（3行以内）に、続けて引く線のツールの種類の値（ペン・曲線のツール）の定義を持つことを足す。
        *   `ShapeFactory`：2章「対応表の項の形」のとおり`toolbar`・`digit`を足し、項の並びを`pen`・`curve`・`arc`・`rect`・`circle`・`line`・`path`にする。ペンの`create`はこのタスクでは`new Line(…)`（仮。今の直線のツールと同じ動き。替える予定をコメントに書く）。`SHAPE_TYPES`の導出、`getToolDigit`を足す。`ShapeRegistryEntry`・`SHAPE_REGISTRY`・`SHAPE_TYPES`のJSDocと先頭の「図形種別の追加手順」の2・3（`toolbar`・`digit`、ボタンの`title`）を直し、`'line'`が読み込み専用・`'curve'`がツールに出さない仕組みだけの項であることを書く。
        *   `KeyboardShortcuts`：数字キーの項を`getToolDigit`の値で作る形に替え、`SHORTCUT_BINDINGS`のJSDoc（`Digit{n} → SHAPE_TYPES[n-1]`の記述・`2`は割り当てない・`title`との突き合わせ）を直す。`KeyP`の項はこのタスクでは今のまま（`setMode(OperationMode.CREATE)`＝図形作成のモードへ戻る。図形のツールはペンだけになるので、ペンが選ばれる）。
        *   `EndpointSnapRules.isSnapDrawShapeType`・`VertexSnapRules.isVertexSnapDrawStartShapeType`を2章のとおり替え、JSDocを直す。
        *   `index.html`：2章「左のツールバー」のとおり（`title`は「ペン (P / 1)」）。
        *   テストの書き換え：上の条件のテストで、直線のツールの作成途中を作る所・吸い付きを照会する所の`'line'`は`'pen'`へ（このタスクの時点のペンは今の直線のツールと同じ動き。`findDrawSnap('line', …)`・`findDrawStartSnap('line', …)`は`'line'`のままだと`null`になり落ちる、または確かめる意味が変わるので、どれも`'pen'`へ）、直線の図形を作る所は`new Line(…)`へ、`'line'`を含む種別の並びの決め打ちは今の`SHAPE_TYPES`か`'pen'`へ（往復のテストは読める種別の決め打ちの並びにする。ペンはパスを作るのでパスの往復で確かめられる）。`'curve'`の作成途中・エラー文のテストは今のまま。テストの名前の「直線のツール」は、`'pen'`に替えた所だけ「ペン」に直す。
        *   テストの追加：`SHAPE_TYPES`の並び、`create('pen')`、`create('line')`が投げること、`fromJSON`の`'line'`が今のまま・`'pen'`が「作業データでは読めない」、`getToolDigit`（ペン1・弧3・矩形4・円5・ほかは`null`・数字が重ならない）、`TOOL_IDS`、`resolveActiveTool`でペンが押し込みになること、`Digit1`/`Numpad1`でペン・`Digit2`で何も呼ばれない・`3`〜`5`（`KeyboardShortcuts.keydown.test.js`）、吸い付きの種別（`'pen'`・`'curve'`が真、`'line'`が偽）。
        *   `test/core/KeyboardShortcuts.keydown.test.js`の先頭の責務定義（今は反転のキー（Shift+H・Shift+V）と行のドラッグ中のキーの受理判定だけ。3行以内を保つ）に、図形のツールの数字キーの割り当てを確かめることを足す（`P`はタスク3で足す）。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク2を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する。

*   [x] タスク3: `P`でペンの仲間を選ぶ（要件1・6）
    *   **監査** : あり（ファイルをまたぐ変更・キーの意味の変更）
    *   **対象ファイル** :
        *   `./js/core/ShapeFactory.js` :（更新。`PEN_SHAPE_TYPE`だけ）
        *   `./js/core/ToolRules.js` :（更新）
        *   `./js/core/KeyboardShortcuts.js` :（更新。`KeyP`の項と`ShortcutActions`の型だけ）
        *   `./js/main.js` :（更新。`P`の操作と今のツールを求める局所関数）
        *   `./test/core/ToolRules.test.js`・`./test/core/KeyboardShortcuts.keydown.test.js`（`P`）:（更新）
    *   **作業内容** :
        *   `ShapeFactory`：`export const PEN_SHAPE_TYPE = DRAWN_LINE_TOOL.PEN`を足す（JSDocに`ToolRules`の仲間の順の表のための値であることを書く）。
        *   `ToolRules`：2章「`P`とツールの仲間の順の表」のとおり、仲間の順の表と`resolvePenFamilyTool`を足し、表の足し方（仲間を足すときは表に足すだけ）を表のJSDocに書く。先頭の「新しいツールの足し方」に仲間の表を足す。先頭の責務定義（3行以内）に、`P`で切り替えるツールの仲間の順を求めることを足す。
        *   `KeyboardShortcuts`：`KeyP`の項を`selectPenFamilyTool`（引数なし）にし、`ShortcutActions`の型と`SHORTCUT_BINDINGS`のJSDoc（`P`の意味。「直前の図形のツールへ戻る」が無くなる）を直す。
        *   `main.js`：今のツールを求める局所関数を`syncToolPalette`と共用にし、`shortcutActions.selectPenFamilyTool`を足す（JSDocに判定は`ToolRules`であることを書く）。
        *   テストの追加：`resolvePenFamilyTool`（どのツールからでもペン・表の外の値でもペン）、`P`で`selectPenFamilyTool`が呼ばれる（`KeyboardShortcuts.keydown.test.js`）。`KeyboardShortcuts.test.js`の起動時の配線漏れのテストは、action名をProxyで受けるので書き換えない。
        *   `test/core/KeyboardShortcuts.keydown.test.js`の先頭の責務定義（3行以内を保つ）の、タスク2で足した図形のツールの数字キーの割り当てに`P`の割り当てを足す（「図形のツールの数字キー・`P`の割り当て」）。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク3を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（2章の95行の案を確かめる）。

*   [x] タスク4: 続けて引く線の規則にツールの種類の表を足し、ペンの区間を保つ（要件2〜4・6）
    *   **監査** : あり（続けて引く線の組み立ての変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/shapes/PathJoinRules.js` :（更新）
        *   `./js/edit/EndpointSnapper.js` :（更新。ツールの種類を受けて渡すだけ）
        *   `./js/core/InputTracker.js` :（更新。`currentShapeType`を渡すだけと、`EndpointSnapAssist`の型）
        *   `./test/shapes/PathJoinRules.test.js`・`./test/shapes/PathJoinRules.close.test.js` :（更新）
        *   `./test/edit/EndpointSnapper.test.js` :（更新。曲線のツールの作成途中を使うテストに`'curve'`を渡す所だけ）
    *   **作業内容** :
        *   2章「ペンと曲線のツールの見分け方」「ペンの作成途中の線の形」のとおり、`PathJoinRules`に非公開のツールの種類の表を足し、`moveDrawnTip`・`addDrawnPoint`・`removeLastDrawnPoint`・`buildFinishedDrawnLine`・`planDrawnLineJoin`・`buildLineOrPath`がその表で分岐する形にする。`createPenDraft`を足す（このタスクでは対応表にはまだつながない）。
        *   `PathJoinRules`の先頭の責務定義（3行以内）を直す：今の「直線・曲線のツールで続けて引く作成途中の線の点の並びの規則（足す区間は…直線のツールなら直線、曲線のツールなら…。点2つの開いた線は直線）」を、ツールの種類の表（ペンは区間の値を保ち点2つでもパス、曲線のツールは打った点から求め直し点2つなら直線）で見分ける形に書き替える。
        *   **このタスクだけの移り変わり**：末尾の引数`tool`を省いた（`undefined`の）ときは今の読み方（`drawnSegmentKind`・`drawnKindSource`）のまま働かせ、今の直線のツールのテストを書き換えずに合格させる。`planDrawnLineJoin`はこのタスクでは`(shapes, drawn, startSnap, endSnap, tolerance, drawnKindSource = drawn, tool)`とし、タスク5で`drawnKindSource`を消して`tool`を6番目にする。この移り変わりをJSDocに「タスク5で消す」と書かず、今の働き（省いたときは区間の種類から読む）として書く（Phaseの番号を書かない）。
        *   `EndpointSnapper`の`moveDrawnLineTip`・`clickDrawnLine`・`finishDrawnLine`・`removeDrawnLinePoint`・`commitDrawnLine`に末尾の引数`tool`を足し（形は2章の`EndpointSnapper`の項。`startHandle`・`handles`はタスク8）、`PathJoinRules`へ渡すだけにする（解釈しない）。`InputTracker`はこれらを呼ぶ所で`this.currentShapeType`を渡し、`EndpointSnapAssist`の型・`NO_SNAP_ASSIST`のJSDocを直す。この時点で画面のペン（作成途中は`Line`）はペンの決まり（点2つでもパス・区間の値を保つ）で働く。
        *   `PathJoinRules`のコメントに、ツールの種類の表、ペンの作成途中の線の形（点・区間・`Pn`のヒゲの置き場・`t`の扱い）、曲線のツールの求め直しは表の結果が曲線のツールのときだけ当てることを書く。
        *   テスト：`'pen'`を渡した`moveDrawnTip`・`addDrawnPoint`・`removeLastDrawnPoint`・`buildFinishedDrawnLine`（開いた・閉じた）・`planDrawnLineJoin`（描き足し・つながる・閉じる・弧）で、`'bezier'`の区間を混ぜた作成途中の線の区間の値が変わらないこと（ヒゲの値と`isSmoothAnchor`の結果）、点2つでもパス、クリックだけなら`'line'`の区間だけ、最後の点を消すと前の点の出る側のヒゲが`t`に戻ること、`createPenDraft`。曲線のツールの今のテスト（`drawnKindSource`を使うもの・作成途中の値・終えた形・閉じたときの始点のなめらかさ）は`'curve'`を渡す形に書き換えて同じ値で合格すること。`EndpointSnapper`の曲線のツールのテストは`'curve'`を渡す。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク4を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する。

*   [x] タスク5: 今の読み方を消し、ペンの作成途中をパスにする（要件1〜3・6）
    *   **監査** : あり（引数の約束の変更・テストの期待値の変更が多い）
    *   **対象ファイル** :
        *   `./js/shapes/PathJoinRules.js` :（更新）
        *   `./js/core/ShapeFactory.js` :（更新。ペンの`create`だけ）
        *   `./js/edit/EndpointSnapper.js` :（更新）
        *   `./test/shapes/PathJoinRules.test.js`・`./test/shapes/PathJoinRules.close.test.js`・`./test/shapes/FillGradient.inheritance.test.js` :（更新）
        *   `./test/edit/EndpointSnapper.test.js`・`EndpointSnapper.insertTarget.test.js`・`EndpointSnapper.items.test.js`・`EndpointSnapper.itemStates.test.js`・`EndpointSnapper.vertexSnap.test.js`・`EndpointSnapper.vertexSnap.flow.test.js`・`./test/edit/PathJoiner.close.test.js`・`./test/edit/GroupEditor.test.js` :（更新）
        *   `./test/core/ShapeFactory.test.js` :（更新。`create('pen')`がパスを返す）
        *   ペンの作成途中が`Line`であることに頼るかを確かめるテスト（条件：タスク2の後に`startDraft(…, 'pen')`・`startDraft(x, y)`（既定）・`SHAPE_TYPES[0]`・`for (const type of SHAPE_TYPES)`で作成途中を作るテストのファイルのうち、上に挙げていないもの）：`./test/core/VectorModel.style.test.js`・`VectorModel.replaceDraft.test.js`・`VectorModel.items.test.js`・`VectorModel.insertTarget.test.js`・`VectorModel.rearrangeItems.test.js`・`VectorModel.fillGradient.test.js`・`VectorModel.compound.test.js`・`VectorModel.itemStates.test.js`・`VectorModel.replaceShapesKeepingIds.test.js`・`VectorModel.snapPoint.test.js`、`./test/edit/VisibilityAndLock.flow.test.js` :（確かめる。作成途中・確定した図形が`Line`であること（`x1`などの値・`type`が`'line'`・`replaceDraft`に`Line`を渡して種別が同じこと）に頼る所があるときだけ更新）
    *   **作業内容** :
        *   `PathJoinRules`：`tool`を省いたときの今の読み方（非公開の`drawnSegmentKind`）と`planDrawnLineJoin`の`drawnKindSource`を消し、`tool`を必須にする（続けて引く線のツールでない値なら`null`）。`planDrawnLineJoin`の引数を`(shapes, drawn, startSnap, endSnap, tolerance, tool)`にする。関係するJSDoc（`buildFinishedDrawnLine`の「曲線のツールかどうかは`drawnKindSource`で読む」など）を直す。
        *   `ShapeFactory`：ペンの`create`を`createPenDraft`にし、仮のコメントを消す。
        *   `EndpointSnapper`：`#reflectDrawnJoin`の`drawnKindSource`を消して`tool`を渡す形にし、`finishDrawnLine`のJSDocの「描いた区間の種類は作成途中の線から読む」を直す。
        *   テストの書き換え：今の直線のツールのテストは`'pen'`を渡す形にし、期待値をペンの決まり（点2つでもパス・作成途中もパス）に直す。テストの名前の「直線のツール」は「ペン」に直す。曲線のツールのテストは`'curve'`を渡したまま値を変えない。
        *   テスト：`tool`を省く・不明な値で`null`になること、ペンで点2つで終える→パス（`EndpointSnapper`の実物の組み合わせで履歴1件）。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク5を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する。

*   [x] タスク6: 押してから離すまでの判定の表（要件2〜4・6）
    *   **監査** : あり（新しい判定の表）
    *   **対象ファイル** :
        *   `./js/shapes/DrawnLinePressRules.js` :（新規）
        *   `./test/shapes/DrawnLinePressRules.test.js` :（新規）
    *   **作業内容** :
        *   `DrawnLinePressRules.js`を作る：`DRAWN_LINE_PRESS_ACTION`・`resolveDrawnLinePress`（2章）。先頭の責務定義（3行以内）の後の別のブロックコメント（`ShapeFactory.js`の「依存の制約」と同じ置き方）に、2章の判定の表（全行）・判定の順・始点の外側のヒゲの当て方を書く。importなし。
        *   このタスクではどこからも呼ばない（`EndpointSnapper`からつなぐのはタスク8）。
        *   テスト：判定の表の各行（`resolveDrawnLinePress`の全組み合わせ・順。`starting`・`closeTarget`・`onLastPoint`・`joinTarget`・`dragged`の真偽の全32通りで`action`・`withHandles`を確かめる）、`DRAWN_LINE_PRESS_ACTION`が凍結されていること、引数を書き換えないこと。
        *   `node --test`の全件合格・画面が開けることを確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク6を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する。

*   [x] タスク7: 押したまま引いたヒゲを線に当てる組み立て（要件2〜4・6）
    *   **監査** : あり（新しい組み立て・相手の線の区間を変える）
    *   **対象ファイル** :
        *   `./js/shapes/PathJoinRules.js` :（更新）
        *   `./test/shapes/PathJoinRules.pen.test.js` :（新規。ペンの押下の組み立てとヒゲを当てる組み立て）
    *   **作業内容** :
        *   `PathJoinRules`に足す（2章「ツールの種類の表」「ペンの作成途中の線の形」「押したまま引く手順」）：
            *   `acceptsDrawnHandleDrag(tool)`（表の「押したまま引いてヒゲを出せるか」。ペンだけ真）。
            *   `applyDrawnLinePress(drawn, action, handles, tool)`（`start`・`addPoint`・`close`・`join`・`finish`。`action`の値はタスク6の`DRAWN_LINE_PRESS_ACTION`をimportして使う（`shapes/`内のimport）。`handles`が`null`ならクリックと同じ形。ペン以外は`null`）。
            *   `getDrawnTip(drawn)`（2章「押したまま引く手順」。付いてくる線の先`T`＝末尾の頂点の新しい座標。続けて引く線の形でない・頂点が2つ未満なら`null`。`drawn`を書き換えない。JSDocに、打った最後の点を返す`getLastDrawnPoint`との違いと、`EndpointSnapper.beginDrawnLinePress`の`anchor`のための口であることを書く）。
            *   `buildFinishedDrawnLine`の末尾の`startHandle`（閉じる区間の`control2`。省略時`null`）。
            *   `planDrawnLineJoin`の末尾の`handles = { start: null, end: null }`：計画の前に、吸い付いた相手の線の写し（同じid・同じ位置）のその端点の区間の、端点の側の引っ張る点に当てる（相手の端点が始点なら最初の区間の`control1`、終点なら最後の区間の`control2`。当てた後の向きの反転・つなぎ方は今の`planDrawnLineJoin`の手順に任せる）。相手の`'line'`の区間は`'bezier'`になり（もう一方の引っ張る点はその区間のもう一方の端点）、相手の`Line`はパスの写しにする。弧には当てない。値が`null`か端点と同じ座標なら当てない。相手のほかの区間は変えない。`handles.start`は描き始めの相手（`startSnap`）、`handles.end`はつながる相手（`endSnap`）に当てる。`startSnap`と`endSnap`が同じ`shapeId`のときは、1つの写しに両方を当てる（先に当てた結果に続けて当てる。2章「ペンの作成途中の線の形」の`planDrawnLineJoin`の項）。
        *   先頭の責務定義（3行以内）を直す：押したまま引いたヒゲを作成途中の線・閉じる区間・描き足し／つながる相手の線の端点の区間へ当てる組み立てを持つことを足す。
        *   コメントに、どのヒゲがどの区間のどの引っ張る点になるかの対応（2章の表の6〜13の行と、始点の外側のヒゲの当て方）を書く。
        *   テスト（`PathJoinRules.pen.test.js`）：`applyDrawnLinePress`の`start`・`addPoint`・`close`・`join`・`finish`の区間とヒゲの値、`handles`が`null`でクリックと同じ形、`Alt`で角（`isSmoothAnchor`が偽）・なめらか（真）、`'curve'`では`null`・`acceptsDrawnHandleDrag`が偽。`getDrawnTip`（`T`を返し`getLastDrawnPoint`の`Pn`と違うこと・続けて引く線の形でない・頂点2つ未満で`null`）。閉じる（始点を押す：閉じる区間に最後の点の出る側と始点の外側のヒゲ／始点で引く：最初の区間の`control1`と閉じる区間の`control2`）、描き足し（相手の端点の区間だけ曲線になり、ほかの区間は同じ値。相手の始点・終点の両方、相手が`Line`のときパスになる）、つながる（相手の端点の区間と今引いてきた区間。`handles.start`と`handles.end`の両方）、同じ線の両端で閉じる（相手が`Line`・開いたパスのそれぞれで、両端に`handles.start`と`handles.end`を当てて閉じ、どちらのヒゲも当たったまま残ること。`Line`はパスになる）、弧の端点（弧の形が変わらない）。引いた後に点を打つ・先を動かす・最後の点を消す・終える・閉じる・描き足す・つなぐの後もヒゲが同じ値で残ること。引数を書き換えないこと。
        *   `node --test`の全件合格・画面が開けることを確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク7を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する。

*   [x] タスク8: 押下の手順を`EndpointSnapper`に足し、クリックの道筋を判定の表で分ける（要件2〜4・6。タスク6・7に依存）
    *   **監査** : あり（手順の追加・既存の分岐の書き換え・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/edit/EndpointSnapper.js` :（更新）
        *   `./test/edit/EndpointSnapper.pen.test.js` :（新規。ペンの押下の流れ）
        *   `./test/edit/EndpointSnapper.test.js` :（更新。`clickDrawnLine`（閉じる）のテスト（527〜536行付近）の`lengths`の期待値だけ。535行の`assert.deepEqual(lengths, []);`を`[5]`へ直してよい。換算が1回増えるだけで結果は変わらない）
    *   **作業内容** :
        *   `EndpointSnapper`：2章「押したまま引く手順」のとおり、`acceptsDrawnLinePress`・`beginDrawnLinePress`・`previewDrawnLinePress`・`finishDrawnLinePress`・`cancelDrawnLinePress`と型`DrawnLinePress`（`{ action, withHandles, anchor, joinTarget, tool, draft }`）を足す。`beginDrawnLinePress`は`action`・`withHandles`を`resolveDrawnLinePress`（`dragged: true`）の結果から持たせ（`FINISH`なら`withHandles`は偽）、`anchor`はタスク7の`PathJoinRules.getDrawnTip(draft)`で求める（図形固有のプロパティ名を読まない）。型のJSDocに、`InputTracker`は`anchor`・`withHandles`だけを読み、`withHandles`が偽ならヒゲを見せないことを書く。
        *   `clickDrawnLine`を`resolveDrawnLinePress`（`dragged: false`）で分岐する形に直す（結果は今のまま）。真偽値（`starting`・`closeTarget`・`onLastPoint`・`joinTarget`）は先にすべて求めて渡し、判定の順を`EndpointSnapper`の側に書かない（`onLastPoint: !closeTarget && …`の形にしない）。そのため閉じる場合にも`isOnLastDrawnPoint`の許容距離の換算（`screenLengthToWorld`）が1回走る（上の`EndpointSnapper.test.js`の`lengths`の期待値の直し）。`clickDrawnLine`のJSDocの処理順をこの形（真偽値を先に求め、判定の表で分ける）に直す。
        *   `EndpointSnapper`が`DrawnLinePressRules`を新たにimportするので、クラスのJSDocの依存の制約（40行付近の「importは`../shapes/EndpointSnapRules.js`・`../shapes/PathJoinRules.js`・`../shapes/VertexSnapRules.js`のみ」）に`../shapes/DrawnLinePressRules.js`を足し、先頭の責務定義（3行目の規則の列挙「`shapes/EndpointSnapRules`・`shapes/PathJoinRules`・`shapes/VertexSnapRules`」）に`shapes/DrawnLinePressRules`を足す（下の先頭の責務定義の書き替えと一緒に行い、3行以内を保つ）。
        *   引数の形を2章の`EndpointSnapper`の項のとおりにする：`clickDrawnLine`・`finishDrawnLine`に末尾の`startHandle`（省略時`null`）を足し、閉じる（`buildFinishedDrawnLine`の`startHandle`）・開いたまま終える／描き足し（`#reflectDrawnJoin`の`{ start: startHandle, end: null }`）・つながる（`commitDrawnLine(startSnap, endSnap, tool, { start: startHandle, end: null })`）へ渡す。`commitDrawnLine`に末尾の`handles = { start: null, end: null }`を足して`#reflectDrawnJoin`へ通し、`#reflectDrawnJoin`は`planDrawnLineJoin`へ`handles`を渡す。
        *   先頭の責務定義（3行以内）を直す：今の「直線・曲線のツールで続けて引く線の…点を打つ・最後の点を消す・終える操作」を、ペン・曲線のツールで続けて引く線の操作と、ペンの押したまま引く押下の手順（始める・見せる・確定する・取りやめる）を含む形に書き替える。先頭の呼ぶ順・通知の回数のコメントに押下のメソッドを足す。
        *   テスト（`EndpointSnapper.pen.test.js`）：押下の流れ（偽物のモデルで呼ぶ順、`previewDrawnLinePress`は`replaceDraft`だけで記録しないこと、確定で履歴1件、`cancelDrawnLinePress`で押した時点の作成途中の線へ戻る、曲線のツールは`acceptsDrawnLinePress`が偽・`beginDrawnLinePress`が`null`）。`finishDrawnLinePress`の`start`・`addPoint`・`close`・`join`・`finish`の結果（`drawing`・`startHandle`）。端点から引いて描き始めた線を、描き始めの線のもう一方の端点でつながって閉じる（9の行）・開いたまま終える・ほかの線の端点でつながる（9の行）とき、始点の外側のヒゲが描き始めの相手の線の端点の区間へ当たること（描き始めが端点のときは始点への吸い付きが出ないので6の行に当たらない）。端点から引いて描き始めた線を、描き始めの線のもう一方の端点で押したまま引いて閉じる（10の行。`finishDrawnLinePress`の`join`）とき、相手が`Line`・開いたパスのどちらでも、始点の外側のヒゲと押した端点の出る側のヒゲの両方が閉じた結果に当たったまま残ること。`beginDrawnLinePress`の`anchor`が`T`であること、最後の点の上で押して引く（`FINISH`）と`withHandles`が偽でほかの`action`は真であること。`clickDrawnLine`の今の結果が変わらないこと（閉じる場合の`lengths`の期待値のほか、今のテストが合格すること）。
        *   `node --test`の全件合格・画面が開けることを確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク8を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する。

*   [x] タスク9: 押したまま引く操作とヒゲの表示をつなぐ（要件2〜4）
    *   **監査** : あり（入力の手順・状態の作業用フィールド・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
        *   `./js/main.js` :（更新。`renderCurrentState`の`bezierHandles`だけ）
        *   `./js/core/CanvasManager.js` :（更新。JSDocだけ）
    *   **作業内容** :
        *   2章「押したまま引く手順」の`InputTracker`のとおり、`handleMouseDown`の押下、`DragTracker`のセッション、`onStart`（描き始めの共通メソッドの切り出し・`beginDrawnLinePress`）、`onMove`（`resolvePenHandles`・`previewDrawnLinePress`）、`onEnd`（`finishDrawnLinePress`）、`onCancel`、`getDrawnLineHandleView`（`press.withHandles`が偽なら空配列。8の行＝`FINISH`で当たらないヒゲを見せない）、作業用フィールド（押下の控え・ヒゲの控え・押した所・待機から引き始めたか・`#drawStartHandle`）と寿命を足す。`clickDrawnLine`・`finishDrawnLine`へ`#drawStartHandle`を渡し、`#resetSnapState`で消す。
        *   `handleMouseDown`の押下の枝は、今の`if (this.state !== InputState.IDLE) return;`（1315行付近）より前に置く（線を引いている途中＝`DRAWING`の押下を受けるため）。`#drag.isActive()`の`return`・パンの開始・`event.button !== 0`の`return`の後に置き、パンが先に勝つ今の順を変えない。
        *   `onCancel`は2章のとおり、`onStart`の前なら何もしない、待機から引き始めた後なら`model.cancelDraft()`・`IDLE`・`#resetSnapState()`、線を引いている途中から引き始めた後なら`cancelDrawnLinePress`で押した時点の線へ戻して`DRAWING`のまま`#drawEndSnap`と表示を消す。どれも押下・ヒゲの控えを`null`にする。中断が blur・`setMode`・`abortOngoingOperation`（`#abortOngoingOperation`の`DragTracker.cancel()`）のどれからでも同じ処理にし、`setMode`・`abortOngoingOperation`のときは続く`#abortOngoingOperation`の(2)が作成途中を捨てることを、`onCancel`・`#abortOngoingOperation`・`setMode`・`abortOngoingOperation`のJSDocの中断の列挙に書く。
        *   `EndpointSnapAssist`の型と`NO_SNAP_ASSIST`に押下のメソッドを足す（無いときは`acceptsDrawnLinePress`が偽）。
        *   判定・計算（判定の表・ヒゲの向き・長さ・点と区間の並び）を`InputTracker`に書かない（規則と補助を呼ぶだけ）。`Alt`・`Shift`・`Ctrl`は規則へ渡すだけ。先頭の責務定義（3行以内を保つ）を直す：図形作成の「直線・曲線のツールでは点を打って続けて引く」をペンの形（点を打って続けて引く・押したまま引いてヒゲを出す）に直し、修飾キーの並びに「ペンのヒゲのドラッグでShift・Alt・Ctrlを規則の関数（`resolvePenHandles`・`resolveUnitSnapStep`）へ渡すこと」を足す。クラスのJSDoc（図形作成のモードの説明）、`handleMouseDown`・`handleClick`のJSDocに、押したまま引く操作（閾値・動かさなければクリック・引いている間はキーを受けない）を書く。
        *   `main.js`：`renderCurrentState`で`bezierHandles`に`inputTracker.getDrawnLineHandleView()`の要素を続け、JSDocに書く。
        *   `CanvasManager`：`render`の`bezierHandles`の要素の`shapeId`・`name`を省略可とし、ペンのヒゲも同じ色・描き方で描くことをJSDocに書く（描画の処理は変えない）。
        *   `InputTracker`・`main.js`・`CanvasManager`の描画にはテストを置かない（開発資料の「自動テスト」の項）。`node --test`の全件合格を確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク9を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する。

*   [x] タスク10: 直線・曲線のツールの古い記述を直す（要件1）
    *   **監査** : あり（コメントの文言だけだが、決まりの記述を今の形に合わせる判断を含む。例：`UnitSnapRules.js` 63行の「曲線の作成時の制御点も丸めない」を、ペンのヒゲの先は丸める形へ直す）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js`・`./js/shapes/PathJoinRules.js`・`./js/edit/EndpointSnapper.js`・`./js/core/KeyboardShortcuts.js`・`./js/core/VectorModel.js`・`./js/shapes/Path.js`・`./js/main.js`・`./js/shapes/EndpointSnapRules.js`・`./js/shapes/VertexSnapRules.js`・`./js/core/ShapeFactory.js`・`./js/core/UnitSnapRules.js`・`./js/core/MoveDirectionRules.js`・`./js/core/ItemAttributeRules.js` :（更新。コメントだけ）
    *   **作業内容** :
        *   `grep`で「直線のツール」「曲線のツール」「直線・曲線のツール」「`P`で」などを探し、今の形（左のツールバーはペン。曲線のツールは仕組みだけで画面から選べない。直線の図形は読み込み専用）に合わない記述を直す。`UnitSnapRules`の「曲線の作成時の制御点も丸めない」はペンのヒゲの先を丸めることに合わせ、`MoveDirectionRules`の呼ぶ所の列挙にペンのヒゲ（`BezierHandleRules`経由）を足し、`ItemAttributeRules`の自動の名前の例はペンの点2つがパスになることに合わせる。処理は変えない。
        *   先頭の責務定義は、処理を足したタスクで直したもの（`PathJoinRules`：タスク2・4・7、`ToolRules`：タスク3、`EndpointSnapper`：タスク8、`InputTracker`：タスク9）を変えない。このタスクで直すのは、それらのファイルの先頭の責務定義の外のコメントと、上のほかのファイルのコメント。
        *   `node --test`・`node tools/check-rules.js`を確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク10を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する。

*   [x] タスク11: 開発資料への反映（固定タスク）
    *   **監査** : なし（資料の反映だけ）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新。『開発資料の更新予定』が「特になし」なら変えない）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確かめ、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わるときだけ今の形を書く。ファイルの責務・決まり・手順・Phaseの番号・経緯は書かない）。影響が無ければ資料を変えず、その旨を詳細作業内容に書く。
        *   `node tools/check-rules.js`が終了コード0、`node --test`が全件合格であることを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク11を記入する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: ペンのヒゲの向き・長さの規則
*   **作業内容** :
    *   `js/core/PenHandleRules.js`（新規）：`resolvePenHandles`・`penHandleViewOf`・型`PenHandles`。importは`BezierHandleRules`の`resolveBezierHandleDragPoint`だけ。出る側はその関数（`tip: anchor`）、入る側は点対称、`broken`は`breakSmooth || previous.broken`で、`broken`のとき入る側は`previous.in`（無ければ`anchor`）。`penHandleViewOf`は先が点と同じ座標のものを除き、`handles`が`null`なら空配列。返す点はすべて新しいオブジェクト。
    *   `test/core/PenHandleRules.test.js`（新規）：なめらか・`isSmoothAnchor`での確認（なめらか／`Alt`後は角）・`Alt`で角（離しても戻らない・最初から`Alt`は長さ0）・`Shift`の45°・丸め（`step`あり・`null`）・`Shift`と丸め・引数を書き換えない・`penHandleViewOf`。
    *   `node --test`全件合格（5644件）、`node tools/check-rules.js`違反0件。

### タスク2: 図形種別の対応表をペンに切り替える（ツールバー・数字キー・吸い付きの種別）
*   **作業内容** :
    *   `PathJoinRules`：`DRAWN_LINE_TOOL`・`isDrawnLineTool`を足し、先頭の責務定義に値の定義を足した。
    *   `ShapeFactory`：`ShapeRegistryEntry`に`toolbar`・`digit`を足し、並びを`pen`・`curve`・`arc`・`rect`・`circle`・`line`・`path`に。ペンの`create`は`new Line(…)`（仮。コメントに替える予定を記載）・`fromJSON: null`。`curve`は`toolbar: false`。`line`は`create: null`（読み込み専用）。`SHAPE_TYPES`は`create !== null && toolbar`から導出（`['pen','arc','rect','circle']`）。`getToolDigit`を追加。先頭の追加手順2・3と各JSDocを直した。
    *   `KeyboardShortcuts`：数字キーの項を`getToolDigit`の値で作る形にし、JSDocを直した（`KeyP`は今のまま）。
    *   `EndpointSnapRules.isSnapDrawShapeType`・`VertexSnapRules.isVertexSnapDrawStartShapeType`を`isDrawnLineTool`を使う形に（`'line'`は偽）。`index.html`：`#tool-line`・`#tool-curve`を消し`#tool-pen`（`title`「ペン (P / 1)」）を先頭に置いた。
    *   テスト：`startDraft`・`findDrawSnap`・`findDrawStartSnap`・`draw`・`drawAndCommit`・種別の並びの`'line'`を`'pen'`へ。直線の図形を作る所は`new Line(…)`へ（`makeShape('line')`の補助関数は`'line'`のとき`new Line`を作る形にして呼び出し側を保った。`DocumentSerializer.roundtrip`の`mk`も同様）。往復のテストの種別は`['line','arc','rect','circle']`の決め打ち。`ShapeFactory`・`ToolRules`・`KeyboardShortcuts.keydown`（数字キー。呼び出しの引数の記録を足した）・`EndpointSnapRules`・`VertexSnapRules`のテストを追加・更新した。
    *   `node --test`全件合格（5650件）、`node tools/check-rules.js`違反0件。

### タスク3: `P`でペンの仲間を選ぶ
*   **作業内容** :
    *   `ShapeFactory`：`export const PEN_SHAPE_TYPE = DRAWN_LINE_TOOL.PEN`を足した（JSDoc付き）。
    *   `ToolRules`：非公開の`PEN_FAMILY_TOOL_IDS`（凍結配列）と`resolvePenFamilyTool(activeTool)`を足した。先頭の責務定義と「新しいツールの足し方」に仲間の表を足し、表のJSDocに足し方を書いた。
    *   `KeyboardShortcuts`：`KeyP`の項を`action: 'selectPenFamilyTool'`（引数なし）にし、`ShortcutActions`の型と`SHORTCUT_BINDINGS`のJSDoc（`P`の意味）を足した。
    *   `main.js`：局所関数`resolveCurrentTool`を足して`syncToolPalette`と共用にし、`shortcutActions.selectPenFamilyTool`（`selectTool(resolvePenFamilyTool(resolveCurrentTool()))`）を足した。`applyMode`のJSDocから`P`を除いた。
    *   テスト：`ToolRules.test.js`に`resolvePenFamilyTool`、`KeyboardShortcuts.keydown.test.js`に`P`（Shift・Ctrlで呼ばれない確認を含む）を追加し、後者の先頭の責務定義に`P`を足した。
    *   `node --test`全件合格（5654件）、`node tools/check-rules.js`違反0件。
    *   監査の指摘で、`ToolRules.test.js`の先頭の責務定義に`resolvePenFamilyTool`の検証を足した（3行以内を保った）。

### タスク4: 続けて引く線の規則にツールの種類の表を足し、ペンの区間を保つ
*   **作業内容** :
    *   `PathJoinRules`：非公開の`resolveDrawnToolMode(data, tool)`（ツールの種類の表。`pen`＝区間の値を保つ・点2つでもパス、`curve`＝打った点から求め直し・点2つなら`Line`、`undefined`＝今の読み方（区間の種類）、それ以外＝`null`）を足し、`moveDrawnTip`・`addDrawnPoint`・`removeLastDrawnPoint`・`buildFinishedDrawnLine`・`planDrawnLineJoin`がこの表で分岐する形にした（末尾の引数`tool`。`planDrawnLineJoin`は`(…, tolerance, drawnKindSource = drawn, tool)`）。`buildLineOrPath`は`allowLine`を表から受ける。`createPenDraft`を足した（対応表にはまだつながない）。非公開の`closedSegmentSpecs`・`copySegmentSpec`を足した。先頭の責務定義と各JSDocを直した。ペンの作成途中の線の形・曲線のツールの求め直しは表のJSDocに書いた。
    *   `EndpointSnapper`：`moveDrawnLineTip(point, tool)`・`clickDrawnLine(start, end, tool)`・`finishDrawnLine(start, tool)`・`removeDrawnLinePoint(tool)`・`commitDrawnLine(start, end, tool)`・`#reflectDrawnJoin(…, drawnKindSource, tool)`に`tool`を足し、解釈せず渡すだけにした。`InputTracker`は`this.currentShapeType`を渡し、`EndpointSnapAssist`の型を直した。
    *   テスト：`PathJoinRules.test.js`・`PathJoinRules.close.test.js`・`EndpointSnapper.test.js`の曲線のツールのテストに`'curve'`を渡した（値は変えず合格）。ペンのテスト（区間の値・ヒゲ・`isSmoothAnchor`・点2つでもパス・最後の点を消すと前の点のヒゲが戻る・閉じる区間・不明な値で`null`・描き足し・弧・`createPenDraft`・`EndpointSnapper`の実物の組み合わせ）を追加した。
    *   `node --test`全件合格（5666件）、`node tools/check-rules.js`違反0件。

### タスク5: 今の読み方を消し、ペンの作成途中をパスにする
*   **作業内容** :
    *   `PathJoinRules`：非公開の`drawnSegmentKind`と、`resolveDrawnToolMode`の`undefined`の行を消し、`resolveDrawnToolMode(tool)`（引数から`data`を除いた）にした。`tool`を省いた・不明な値は`null`。`planDrawnLineJoin`は`(shapes, drawn, startSnap, endSnap, tolerance, tool)`（`drawnKindSource`を消した）。`moveDrawnTip`・`addDrawnPoint`・`removeLastDrawnPoint`・`buildFinishedDrawnLine`の`tool`の既定値（`undefined`）を外し必須にした。関係するJSDoc（「省くと区間の種類から読む」など）を直した。`createPenDraft`のJSDocの「まだつながない」を直した。
    *   `ShapeFactory`：ペンの`create`を`createPenDraft`にし、仮のコメントを消した（`Line`のimportは`'line'`の項が使うので残る）。
    *   `EndpointSnapper`：`#reflectDrawnJoin(drawn, startSnap, endSnap, tool)`（`drawnKindSource`を消した）。`commitDrawnLine`・`finishDrawnLine`の呼び出しとJSDoc（`tool`を必須に、処理順の説明）を直した。
    *   テストの書き換え：`tool`が無い呼び出しに`'pen'`を足す機械的な書き換え（`PathJoinRules.test.js`・`PathJoinRules.close.test.js`・`FillGradient.inheritance.test.js`・`EndpointSnapper*.test.js`・`PathJoiner.close.test.js`）、`planDrawnLineJoin`の`undefined, 'curve'`の引数を削除。期待値の変更：ペンで点2つで終える・最後の点を消して頂点2つ・先を動かす・`Line`から始める作成途中は`Line`でなく`'path'`、自動の名前は「パス n」（`VectorModel.items.test.js`・`EndpointSnapper.items.test.js`）、`ShapeFactory.create('pen')`は`Path`（`ShapeFactory.test.js`）。作成途中の線から区間の種類を読む前提だった曲線のツールの`EndpointSnapper`の実物の組み合わせテスト3件は`'curve'`を渡す形に直した（値は変えない）。`drawnKindSource`の働きだけを確かめていた`PathJoinRules.test.js`の2件は削除した。`tool`を省く・不明な値で`null`になるテストを足した。ペンで点2つで終える→パス・履歴1件の確認は`EndpointSnapper.test.js`の実物の組み合わせで行う（`'line'`を期待していた所を`'path'`へ）。
    *   「確かめる」対象のうち`VectorModel.*`の他のテスト・`VisibilityAndLock.flow.test.js`・`GroupEditor.test.js`は変更不要（合格のまま）。
    *   `node --test`全件合格（5664件）、`node tools/check-rules.js`違反0件。

### タスク6: 押してから離すまでの判定の表
*   **作業内容** :
    *   `js/shapes/DrawnLinePressRules.js`（新規）：`DRAWN_LINE_PRESS_ACTION`（凍結。`START`・`CLOSE`・`FINISH`・`JOIN`・`ADD_POINT`）と`resolveDrawnLinePress`（順は`starting`＞`closeTarget`＞`onLastPoint`＞`joinTarget`＞それ以外。`withHandles = dragged && action !== FINISH`）。先頭の責務定義（3行）の後の別のブロックコメントに、判定の表の1〜13の行・判定の順・始点の外側のヒゲの当て方を書いた（14〜19の行は他ファイルの決まりなので外と注記）。importなし。どこからも呼んでいない。
    *   `test/shapes/DrawnLinePressRules.test.js`（新規）：表の行（1〜13）、真偽の全32通り、優先順、凍結、引数を書き換えない。
    *   `node --test`全件合格（5673件）、`node tools/check-rules.js`違反0件。

### タスク7: 押したまま引いたヒゲを線に当てる組み立て
*   **作業内容** :
    *   `js/shapes/PathJoinRules.js`（更新）：先頭の責務定義（3行）を、押したまま引いたヒゲを当てる組み立てを含む形に直した。`DrawnLinePressRules.js`から`DRAWN_LINE_PRESS_ACTION`をimport（`shapes/`内）。
        *   ツールの種類の表（`resolveDrawnToolMode`）に`handleDrag`（ペンだけ真）を足し、`acceptsDrawnHandleDrag(tool)`で外へ出した。
        *   `applyDrawnLinePress(drawn, action, handles, tool)`：`handles = { out, in }`（`PenHandleRules`の結果をそのまま受ける形。`PressHandles`のtypedef）。`START`・`ADD_POINT`・`CLOSE`・`JOIN`・`FINISH`を2章のとおり。`handles`が`null`のときは`ADD_POINT`が`addDrawnPoint`と同じ形、ほかは変えない。ペン以外・続けて引く線の形でないときは`null`。
        *   `getDrawnTip(drawn)`：末尾の頂点`T`の新しい座標（`getLastDrawnPoint`は`Pn`）。
        *   `buildFinishedDrawnLine(drawn, closed, tool, startHandle = null)`：ペンで閉じるとき、`startHandle`があれば閉じる区間を`{ bezier, control1: t.control1 ?? Pn, control2: startHandle }`にする（非公開の`closedSegmentSpecs`に引数を足した）。
        *   `planDrawnLineJoin(…, tool, handles = { start: null, end: null })`：非公開の`withSnapHandles`・`applyEndpointHandle`で、計画の前に相手の線の写し（同じid）の端点の区間へ当てる。弧・`null`・端点と同じ座標は当てない。同じ`shapeId`の両端は先に当てた写しに続けて当てる。
        *   非公開の`bezierSpec`・`outHandleOf`を足した。どのヒゲがどの区間のどの引っ張る点になるかの対応は、`applyDrawnLinePress`のJSDocと、その後ろの早見のコメントに書いた。
    *   `test/shapes/PathJoinRules.pen.test.js`（新規）：2章の各行（`START`・`ADD_POINT`・`CLOSE`・`JOIN`・`FINISH`、`handles`が`null`、`Alt`で角・なめらか、`'curve'`で`null`・`acceptsDrawnHandleDrag`が偽、`getDrawnTip`）、閉じる区間の`startHandle`、描き足し（相手の始点・終点・曲線の区間・`Line`）、つながる（`start`・`end`）、同じ線の両端で閉じる（`Line`・開いたパス）、弧の端点（形が変わらない）、後続操作（先を動かす・最後の点を消す・終える）でヒゲが残ること、引数を書き換えないこと。
    *   `node --test`全件合格（5716件）、`node tools/check-rules.js`違反0件。

### タスク8: 押下の手順を`EndpointSnapper`に足し、クリックの道筋を判定の表で分ける
*   **作業内容** :
    *   `js/edit/EndpointSnapper.js`（更新）：
        *   `acceptsDrawnLinePress`・`beginDrawnLinePress`・`previewDrawnLinePress`・`finishDrawnLinePress`・`cancelDrawnLinePress`と型`DrawnLinePress`を足した。`beginDrawnLinePress`は`resolveDrawnLinePress`（`dragged: true`）の`action`・`withHandles`を持たせ、`anchor`は`getDrawnTip(draft)`。`previewDrawnLinePress`・`finishDrawnLinePress`は`press.withHandles`が偽ならヒゲを当てない（`null`で`applyDrawnLinePress`へ渡す）。
        *   `clickDrawnLine`は真偽値（`closeTarget`・`onLastPoint`・`joinTarget`）を先にすべて求め、`resolveDrawnLinePress`（`dragged: false`）の`action`で分ける形に直した（結果は同じ。閉じる場合にも`screenLengthToWorld`が1回走る）。`startHandle`（末尾・省略時`null`）を足し、閉じる・開いたまま終える・つながるへ渡す。
        *   `finishDrawnLine`に`startHandle`、`commitDrawnLine`に`handles = { start: null, end: null }`を足し、`#reflectDrawnJoin`が`planDrawnLineJoin`へ渡す。
        *   曲線のツールの形を保つため、非公開の`#handlesFor`・`#startHandleFor`を足した：ペン（`acceptsDrawnHandleDrag`が真）以外は、ヒゲを渡されても`planDrawnLineJoin`・`buildFinishedDrawnLine`へ`{ start: null, end: null }`・`null`で渡す（`planDrawnLineJoin`は曲線のツールでも非`null`の`handles`を当ててしまうため。タスク7の監査の指摘）。
        *   先頭の責務定義・クラスのJSDocの依存の制約・前提・通知の回数のコメントに、`DrawnLinePressRules`と押下のメソッドを足した。
    *   `test/edit/EndpointSnapper.pen.test.js`（新規）：押下の判定（`anchor`・`action`・`withHandles`・曲線のツールで`null`）、`previewDrawnLinePress`は`replaceDraft`だけ・毎回押した時点から組み立て直す、`cancelDrawnLinePress`で戻る、`finishDrawnLinePress`の5つの`action`の結果（`drawing`・`startHandle`・履歴の回数）、描き始めが端点のときの始点の外側のヒゲ（クリックで閉じる9の行・開いたまま終える・ほかの線へつながる）、10の行（相手が`Line`・開いたパスで両方のヒゲが残る）、曲線のツールに`startHandle`を渡しても形が変わらないこと。
    *   `test/edit/EndpointSnapper.test.js`（更新）：`clickDrawnLine`（閉じる）の`lengths`の期待値を`[]`から`[5]`へ。
    *   `node --test`全件合格（5733件）、`node tools/check-rules.js`違反0件。

### タスク9: 押したまま引く操作とヒゲの表示をつなぐ
*   **作業内容** :
    *   `js/core/InputTracker.js`（更新）：
        *   `handleMouseDown`：`event.button !== 0`の`return`の後・`state !== IDLE`の`return`の前に、図形作成のモードで`snapAssist.acceptsDrawnLinePress(currentShapeType)`が真かつ待機か`#isDrawingLine()`なら`#beginPenPress(event)`の枝を置いた（パンの開始・`#drag.isActive()`の`return`は今の順のまま先）。
        *   非公開メソッドを足した：`#beginDrawing(point, suppressed)`（`handleClick`の描き始めを切り出し。`#drawStartHandle`を`null`にする。`handleClick`も呼ぶ）、`#beginPenPress`（`DragTracker`のセッション。閾値`DRAG_START_THRESHOLD`・`'whenMoved'`。押した所・Ctrl・待機からかを`#penPress`へ控える。状態は変えない）、`#onPenPressStart`（待機からなら`#beginDrawing`、続けて`beginDrawnLinePress`）、`#onPenPressMove`（`resolvePenHandles`→`previewDrawnLinePress`）、`#onPenPressEnd`（動かさなければ何もしない。動かせば`finishDrawnLinePress(press, handles, #drawStartSnap, #drawStartHandle)`の`startHandle`を`#drawStartHandle`へ入れ、`drawing`が偽なら待機・`#resetSnapState()`、真なら`#drawEndSnap`と表示を消す）、`#onPenPressCancel`（閾値以前は何もしない／待機から引き始めた後は`cancelDraft`・待機・`#resetSnapState()`／線を引いている途中から引き始めた後は`cancelDrawnLinePress`・`DRAWING`のまま`#drawEndSnap`と表示を消す）。公開メソッド`getDrawnLineHandleView()`（`press.withHandles`が偽・押下なしは空配列、そうでなければ`penHandleViewOf`）。
        *   作業用フィールド`#drawStartHandle`・`#penPress`を足した（`#drawStartHandle`は描き始め・`#resetSnapState()`で`null`）。`handleClick`の`clickDrawnLine`・`#finishDrawnLine`の`finishDrawnLine`へ`#drawStartHandle`を渡した（タスク8の実施メモの`startSnap`は`#drawStartSnap`を`finishDrawnLinePress`へ渡し直した）。
        *   `EndpointSnapAssist`の型と`NO_SNAP_ASSIST`に`acceptsDrawnLinePress`（偽）・`beginDrawnLinePress`（`null`）・`previewDrawnLinePress`・`finishDrawnLinePress`（`{ drawing: false, startHandle: null }`）・`cancelDrawnLinePress`を足し、`clickDrawnLine`・`finishDrawnLine`の型に`startHandle`を足した。
        *   先頭の責務定義（3行）・クラスのJSDoc・`handleMouseDown`の(5-1)・`handleClick`・`setMode`・`#abortOngoingOperation`・`abortOngoingOperation`・`#resetSnapState`・`#finishDrawnLine`のJSDocを直した。
    *   `js/main.js`（更新）：`renderCurrentState`の`bezierHandles`を`collectBezierHandles(…)`の後ろに`inputTracker.getDrawnLineHandleView()`を続けた配列にし、JSDocに書いた。
    *   `js/core/CanvasManager.js`（更新。JSDocだけ）：`render`の`bezierHandles`の`shapeId`・`name`を省略可にし、ペンのヒゲも同じ色・描き方で描くことを書いた。
    *   `InputTracker`・`main.js`・`CanvasManager`の描画にはテストを置いていない。`node --test`全件合格（5733件）、`node tools/check-rules.js`違反0件。

### タスク10: 直線・曲線のツールの古い記述を直す
*   **作業内容** :
    *   対象13ファイル（`InputTracker`・`PathJoinRules`・`EndpointSnapper`・`KeyboardShortcuts`・`VectorModel`・`Path`・`main.js`・`EndpointSnapRules`・`VertexSnapRules`・`ShapeFactory`・`UnitSnapRules`・`MoveDirectionRules`・`ItemAttributeRules`）のコメントだけ直した。処理・先頭の責務定義は変えていない。
    *   「直線・曲線のツール」を「ペン・曲線のツール」へ置き換えた（先頭の責務定義の外のコメント）。`InputTracker`の「直線・曲線・矩形・円・弧のツール」は「ペン・曲線・…」へ、`EndpointSnapper`の「直線のツールの作成途中の線」はペンの説明へ直した。
    *   `UnitSnapRules`：ペンのヒゲの先は丸める（`BezierHandleRules`経由）、曲線のツールの制御点は求め直す値なので丸めない、へ直した。`MoveDirectionRules`：呼ぶ所の列挙に「ペン」のヒゲ（`BezierHandleRules`経由）を足した。`ItemAttributeRules`：自動の名前の例を「ペンで点を2つ打った線は`path`で『パス n』」へ直した。
    *   追加仕様：(1)`EndpointSnapRules`のimport行のカンマの後の空白、(2)`EndpointSnapper.vertexSnap.test.js`のテスト名に「ペン」、(4)`PathJoinRules`の`buildFinishedDrawnLine`のJSDocで`startHandle`の説明段落を`@param`より前へ移した。(3)`DrawnLinePressRules`の判定の表は、行9・10の`handles`・行12・13の補足がすでにRES2章の表と一致していたため変更なし。
    *   `node --test`全件合格（5733件）、`node tools/check-rules.js`違反0件。
    *   修正：`DrawnLinePressRules.js`先頭コメントの判定の表の9・10・12・13の行が実際にはRES2章の表より短かったため、RESの表の字句（`handles = {…}`・直線／長さ0で曲線の補足）を足して一致させた（コメントのみ）。
    *   開発資料への影響：なし。

### タスク11: 開発資料への反映（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`を更新した（記載基準に従い今の形だけ）：(1) 2章「責務の持ち主」に2行足した（続けて引く線のツールの種類の見分けと曲線のツールの引っ張る点の求め直し → `PathJoinRules`のツールの種類の表だけ／`P`で切り替えるツールの仲間の順 → `ToolRules`の仲間の順の表だけ）。(2) 1章の「`ShapeFactory`を import する規則」の項の`ToolRules`の括弧書きを`SHAPE_TYPES`・`PEN_SHAPE_TYPE`に直した。importの表は変えていない。
    *   `node tools/check-rules.js`違反0件（終了コード0）、`node --test`全件合格（5733件）。

### 通しの監査の修正
*   **作業内容** :
    *   `ShapeFactory.js`：対応表のコメントの「区間が持つ・求め直す」の1文を、ツールの種類を呼び出し側から渡し、見分けと曲線のツールの求め直しは`PathJoinRules`のツールの種類の表が持つ形へ直した。
    *   `PathJoinRules.js`：`planDrawnLineJoin`は表の`handleDrag`が真（ペン）のときだけ`withSnapHandles`でヒゲを当てる（JSDocにも記載）。`EndpointSnapper.js`の`#handlesFor`・`#startHandleFor`と、クラスのJSDocの該当記述を消し、値をそのまま渡す形に戻した。
    *   `PathJoinRules.js`：使われない`SEGMENT_KIND_LINE`の分岐を整理した（`buildDrawnDraft`の分岐、`drawnSegmentSpecs`は`drawnCurveSegments`の直接呼びに置き換えて削除、表の`kind`は両行とも他で読まないため削除）。`DrawnToolMode`・`buildDrawnDraft`・`removeLastDrawnPoint`の@returnsなどのJSDocを今の形に直した。
    *   `test/shapes/PathJoinRules.test.js`：消えていた「点2つで終えた線（drawnがLine）でも曲線のツールなら描いた2点から求めた値で足す」を`'curve'`を渡す形で戻した。`test/shapes/PathJoinRules.pen.test.js`：曲線のツールに非nullの`handles`を渡しても相手の線が変わらないテストを足した。
    *   `InputTracker.js`：`isDragging`・`handleMouseMove`のJSDocのドラッグの列挙に「ペンの押したまま引く操作」を足した。`DrawnLinePressRules.js`：判定の表の10の行の空白を直した。
    *   `node --test`全件合格（5735件）、`node tools/check-rules.js`違反0件。開発資料は変えていない。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの（作業手順1）**：
    *   `js/core/DragTracker.js`（先頭とコールバックの型）・`js/core/InputModes.js`：押したまま引く操作を今のドラッグの仕組みで作れるか（閾値・click抑止・`onStart`の時点）と、新しい入力の状態が要らないかを確かめるため。
    *   `js/core/ItemAttributeRules.js`（90行付近）・`js/core/MoveDirectionRules.js`（21行付近）：`grep`で「曲線のツール」の古い記述を探したときに見つかったため（タスク10でコメントだけ直す）。
    *   `js/io/DocumentSerializer.js`（版の定数の1行）と`test/io/DocumentSerializer.errors.test.js`・`DocumentSerializer.roundtrip.test.js`：対応表の`'curve'`・`'line'`の項を変えたときにエラー文・往復のテストが変わらないかを確かめるため。`DocumentSerializer.js`本体は変えない。テストは`errors`の`ShapeFactory.create('line', …)`の1か所（71行）と、`roundtrip`の`SHAPE_TYPES`の繰り返し（162行）・`ShapeFactory.create('line', …)`の3か所（195・442・976行）だけ直す（タスク2）。
    *   `js/edit/CanvasFileOperations`のテスト（`test/edit/CanvasFileOperations*.test.js`）・`test/core/VectorModel*.test.js`など：`'line'`を`create`で作っている所を探すため（タスク2で直す）。
*   **曲線のツールは画面から選べなくなる**：`InputTracker.setShapeType`は`SHAPE_TYPES`以外を受け付けないため、要件1の「仕組みは消さない」は規則の関数（`'curve'`を渡した`PathJoinRules`）と`ShapeFactory.create('curve')`・`EndpointSnapper`のテストで保つ形になる。後で曲線ツールを仲間に足すときは、対応表の`toolbar`の扱い（仲間はボタンに出さず`P`で選ぶ）を決める必要がある。
*   **始点の外側のヒゲを閉じるクリックにも使う**：待機から押したまま引いて描き始めたとき、入る側のヒゲを控え、後で始点をクリックして閉じたときの閉じる区間の始点の側に使う（Photoshopと同じで、始点がなめらかなまま閉じる）。REQは「始点を押すと閉じる」とだけ書くので、この形でよいかを発注者に確かめてほしい。使わない形にするときは、タスク8の`finishDrawnLinePress`の`start`で控えを`null`にするだけ。描き足しの始まり（判定の表の4の行）で控えた入る側は、描き始めの線のもう一方の端点でつながって閉じる（9の行）・開いたまま終える（8の行）・ほかの線の端点でつながる（9の行）のどれでも描き始めの相手の線の端点の区間へ当てる（2章の判定の表の後の項）。描き始めが端点のときは始点への吸い付きが出ないので6の行に当たらない。
*   **弧の端点では弧の側にヒゲを当てない**：要件3の「弧の端点との描き足し・つながる・吸い付きは今の直線のツールと同じ」を、弧の形を変えない意味に読んだ。描いた線の側のヒゲは当てる。
*   **相手の線の側のヒゲは確定の瞬間に当たる**：引いている間は相手の線を変えず（今の`planDrawnLineJoin`のJSDocの「確定した瞬間につなぎ目の近くの形が少し変わるのは許容」と同じ）、ヒゲの表示（出る側・入る側の2本）で向きを見せる。目視で確かめてほしい。
*   **離した後の最後の点のヒゲは出ない**：ヒゲの表示は押したまま引いている間だけ（要件2は「引いている途中は…見える」）。離した後は付いてくる線の区間の曲がりで出る側のヒゲが分かる。
*   **引いている間の`Esc`・キー・ホイール**：`KeyboardShortcuts`は`isDragging()`の間キーを受けないので、引いている間の`Esc`・`Backspace`は効かない（離してから効く）。`Space`を押すとカーソルがつかむ形になるが、引く操作はそのまま続く。ホイールのズームの後はカーソルを動かすまでヒゲが追従し直さない。`Alt`だけを押してマウスを動かさないと、次に動かすまで角にならない。テストプレイで確かめてほしい。
*   **長さ0のヒゲ**：最初の移動から`Alt`を押していると入る側は長さ0になり、前の点の出る側も無ければ前の区間は両端のヒゲが長さ0の`'bezier'`になる（見た目は直線）。`'line'`へ戻す決まりは入れない。
*   **テストの書き換えが多い**：タスク2（`'line'`をツールの種別として渡すテスト）とタスク5（今の直線のツールのテストの期待値）で、多くのテストファイルを機械的に直す。対象はタスクの欄に`grep`で決まる条件と本書の作成時に挙げたファイルを書いた。条件に当たるのに挙げていないファイルが見つかったときは、同じ形で直し、詳細作業内容に書く。タスク4の移り変わり（`tool`を省いたときの今の読み方）は、各タスクの終わりで`node --test`を合格させるためだけに置き、タスク5で消す。
*   **押したまま引く操作の中断**：2章の`onCancel`のとおり、待機から引き始めた後の中断は描き始めの点も残さず待機へ戻し、線を引いている途中から引き始めた後の中断は押した時点の線へ戻す。`setMode`・`abortOngoingOperation`の経路では続けて作成途中の線が捨てられる（今の、線を引いている途中の`setMode`と同じ）。blur の後に線を引き続けられる形でよいかは、テストプレイで確かめてほしい。
*   **`guide/OZVE_GUIDE.md`**：REQで関係しない範囲のため直さない。直線・曲線のツール・`P`の記述が残るので、別の作業で直す必要がある。
*   **画面の見た目**：ペンのボタンのアイコン（✒）、ヒゲと前の区間の追従、付いてくる線の曲がり、閉じる・描き足し・つながるでの形は、テストを置かない範囲なのでテストプレイで確かめてほしい。
*   **タスク2の実施メモ**：`ToolIconWiring`は変えていない。ペンの自動の名前の呼び名は`'ペン'`だが、タスク2の時点ではペンが`Line`を作るため、確定した図形の名前は`Line`の種類の呼び名（直線）のまま（タスク5で変わる）。`index.html`のボタン（`#tool-pen`・✒）の見た目と、`1`・`3`〜`5`のキー、`P`（今は図形作成のモードへ戻る＝ペン）は目視で確認したい。`makeShape`の補助関数（`VectorModel.items`・`CanvasFileOperations.export/png`）と`roundtrip`の`mk`には`'line'`のとき`new Line`を作る分岐を足した（タスク5以降も直線の図形を作るのに使える）。
*   **タスク4の実施メモ**：画面のペンは作成途中が`Line`（タスク5まで）だが、`tool`が`'pen'`なので最初の`mousemove`（`moveDrawnTip`）から`Path`（`'line'`の区間1つ）になる。終えた線はいつもパスで、自動の名前は「パス n」になる。`startHandle`・`handles`は引数に足していない（タスク7・8）。ペンの閉じる区間の`control2`は`startHandle`が無いので`P0`にしている（`t`が`'line'`なら直線）。
*   **タスク7の実施メモ**：`applyDrawnLinePress`の`handles`は`{ out, in }`の2つだけを読む（`PenHandleRules`の`broken`は読まない）。`planDrawnLineJoin`は`drawn`の頂点のうち描き始め以外をすべて足す（付いてくる線の先`T`を含む。終えた線を渡す前提）。`CLOSE`の`s1`が`'line'`のときの`control2`は`P1`（点が3つ未満でこの行に当たるときは`s1`を変えない）。`planDrawnLineJoin`は引数`shapes`を直接書き換えず、当てた写しで置き換えた新しい配列を使う。目視で確かめたいのは、描き足し・つながる確定の瞬間に相手の線の端点の近くの形が変わること。
*   **タスク8の実施メモ**：`finishDrawnLinePress`の`close`は、当てた線（`t`の`control2`＝`handles.in`）から`buildFinishedDrawnLine(当てた線, true, tool, handles.in)`で閉じる区間を作る（7の行で始点の外側のヒゲの控えを入る側で置き換える）。`finishDrawnLinePress`の`join`は`startSnap`・`press.joinTarget`を`#toUsableSnap`に通してから使う（押している間にロックされた図形への結合を避ける）。`DrawnLinePress.draft`は押した時点の作成途中の線の参照をそのまま持つ（`replaceDraft`が元の線を書き換えない前提）。`beginDrawnLinePress`は待機からの押下（`starting`）でも`isOnLastDrawnPoint`の換算が1回走る。`InputTracker`（タスク9）は`startSnap`を`finishDrawnLinePress`へ渡し直す必要がある。
*   **タスク9の実施メモ**：画面の操作は目視確認が必要（`InputTracker`にテストを置かないため）。確かめたい点：待機・線を引いている途中のどちらからも押したまま引いてヒゲが出る・離すと点が打たれる、`Alt`・`Shift`・`Ctrl`の効き、動かさずに離すとクリックの道筋、blur・ツールの切り替えでの中断、最後の点の上で押して引いても（8の行）ヒゲが出ず終わる。`beginDrawnLinePress`は`onStart`で呼ぶため、待機からの押下は閾値を超えるまで作成途中の線を作らない（押した所・押した時点のCtrlで描き始める）。`#penPress`は`#resetSnapState()`で消さない（寿命は押下から終了・中断まで）。`ShortcutActions`・`KeyboardShortcuts`は変えていない。`InputTracker`の`snapAssist`に部分的な補助を渡すと`acceptsDrawnLinePress`が無く`handleMouseDown`の図形作成モードで落ちるが、本番は`EndpointSnapper`・既定は`NO_SNAP_ASSIST`で、`InputTracker`のテストは無い。`#isLeftDragState`には足していない（ペンの押下は`state`を変えず、ズーム直後の追従のし直しは行わない）。
*   **タスク5の実施メモ**：この時点で画面のペンは作成途中も終えた線もパス（自動の名前は「パス n」、点2つでもパス）。曲線のツールは画面から選べないため、`'curve'`の挙動はテストだけで保つ。使われなくなった`SEGMENT_KIND_LINE`の分岐と、ツールの種類の表の`kind`・`drawnSegmentSpecs`は、通しの監査の修正で整理した（4章）。
