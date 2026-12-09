# RES: 作業計画・作業レポート (Phase 17-04) : 点の追加・削除・切り替えのツール
* 参照元REQ: `./_log/req/261208_1824_REQ_Phase17-04_Anchor_Tools.md`

## 1. 作業目的
点の追加・点の削除・点の切り替えの3つのツールを、Photoshopと同じ形で左のツールバー（曲線ツールの次）と`P`の仲間の順の表に出す（REQ 要件1〜8）。あわせて、頂点の選択（`A`）とペンに`Alt`の入口を作る。
点の追加・削除は、今の規則（`PathVertexRules.planVertexInsertion`・`planVertexRemoval`）と編集の手順（`PathVertexEditor`）をそのまま使う。点の切り替えの計算（ヒゲをしまう・引き出す）は、ヒゲの計算の持ち主`BezierHandle.js`に足す。ヒゲの先を引く計算（`resolveBezierHandleDragPoint`・`createWithBezierHandle`）と点の種類の判定（`isSmoothAnchor`）は、着手の時点のものを使い、2か所に書かない。作業データ・書き出しの形式と版は変えない。

*   **着手の時点の前提の確かめ（本書の作成時にソースで確かめた。相違なし）**：
    *   区間は`'line'`・`'bezier'`だけ（`Path.js`の`SEGMENT_KIND_LINE`・`SEGMENT_KIND_BEZIER`）。作業データの版は8（`DocumentSerializer.js`の`CURRENT_DOCUMENT_VERSION = 8`）。ヒゲの名前（`'bezier-in-<i>'`・`'bezier-out-<i>'`）の作り方・読み方は`BezierHandle.js`だけが持ち、長さ0のヒゲは`listBezierHandles`が出さない。`Path`のコンストラクタの引数は9個。
    *   点の種類の判定は`BezierHandle.isSmoothAnchor`だけ。
    *   頂点の選択では、ヒゲの先をつかめる（`PressActionRules.resolveVertexPressAction`の先頭の行。点より優先）。引いた先は`BezierHandleRules.resolveBezierHandleDragPoint`、引いた結果は`Path.createWithBezierHandle`（第4引数`breakSmooth`）が求め、`InputTracker`は`Alt`を第4引数へ渡す。
    *   点の削除は`PathVertexRules.connectRun`で前後のヒゲを残す。ダブルクリックの点の追加は`planVertexInsertion`（曲線の区間はde Casteljauで分ける、直線の区間は角）。
    *   オプションバーのまとまりは`style`・`position`・`size`・`transform`・`align`・`split`・`underlay`で、「角」のまとまりは無い。
    *   左のツールバーの図形のまとまりは`#tool-pen`・`#tool-curve`・`#tool-arc`・`#tool-rect`・`#tool-circle`。`KeyP`は`selectPenFamilyTool`で、`main.js`が`selectTool(resolvePenFamilyTool(resolveCurrentTool()))`を呼ぶ。`PEN_FAMILY_TOOL_IDS = [PEN_SHAPE_TYPE, CURVE_SHAPE_TYPE]`。
*   **発注者の回答の記録（計画の前に1点を質問し、回答を得た）**：
    *   質問：ペン（図形作成モード）の間は、選んでいる図形が必ず空になる（`InputTracker.setMode`が`clearSelection`を呼び、描いた図形も選ばれず、一覧の行を押しても描き込む先が変わるだけ）。そのため、要件6の「選んでいるパスの点」が起こりえない。
    *   回答：**(a) で進める**。ペンの`Alt`の入口は、線を引いていない間に、押した所にある変えられるパスの点に効かせる（選んでいなくてよい。当たりの取り方は点の3つのツールと同じ）。作成モードの決まりにより、操作した後もその図形は選ばれず、点とヒゲも画面に出ない（懸念事項に記載）。線を引いている途中の`Alt`の働きは変えない。

## 2. アーキテクチャ設計

### 3つのツールの持ち方（比べて決めた）
*   **案A（採用）：頂点の選択のモード（`OperationMode.VERTEX`）の仲間にする。** モードは`VERTEX`のままにして、`InputTracker`がモードの中の「点のツール」（`null`＝ふつうの頂点の選択、`'add-anchor'`・`'delete-anchor'`・`'convert-anchor'`）を持つ。
*   **案B（不採用）：新しい操作モードを3つ足す。**
*   **案Aにした理由**：
    *   要件2（選んでいる図形の点・ヒゲを出す、操作した図形を選ぶ）は、今の`VERTEX`のふるまいそのもの。案Aなら次がそのまま働く：点の表示（`VertexHandleRules.collectVertexHandles`）、ヒゲの表示（`BezierHandleRules.collectBezierHandles`）、選択の決まり（選択集合を持てるのは選択・頂点の選択・グラデーションのモードだけ）、取り消しで選択を戻すこと（`main.js`の`shouldRestoreSelection`）。
    *   案Bでは、`OperationMode.VERTEX`と比べている所をすべて「`VERTEX`か新しい3つのモードか」に書き換えることになる。該当するのは`VertexHandleRules`・`BezierHandleRules`・`CursorShapeRules`・`VertexTargetRules`・`NudgeTargetRules`・`GroupCommandRules`・`ItemListRules`・`VertexEditRules.resolveDeleteRoute`・`PointHitRules`の`includeHandles`・`main.js`・`InputTracker`の9か所以上で、散らばって壊れやすい。
*   **ツールの値の置き場**：`InputModes.js`に、凍結した`AnchorTool = { ADD: 'add-anchor', DELETE: 'delete-anchor', CONVERT: 'convert-anchor' }`を足す。値は、そのままツールの識別子として使う（`OperationMode`の値がツールの識別子になっているのと同じ約束）。
    *   `InputModes`に置く理由：使う側（`InputTracker`・`ToolRules`・`PressActionRules`・`OptionBarGroupRules`）が、DOMに依存する`InputTracker.js`をimportせずに値を読めるようにするため（`InputModes`の置き場所の理由と同じ）。
*   **3つのツールは図形種別ではない**：`ShapeFactory`の対応表・`SHAPE_TYPES`・`InputTracker.setShapeType`には入れない。

### 判定の表（押した所 × 引いたか → すること）
共通の約束：
*   隠れた図形・ロックされた図形には効かない（当たりは`model.getEditableShapes()`だけから取る）。
*   点のツールとペンの`Alt`の入口の「点」は、変えられる図形すべての頂点を対象にする。重なったときは、選んでいる図形の点を先に、その後に選んでいない図形の点を、それぞれ手前から探す。
*   「ヒゲの先」は、画面に出ているヒゲ（選んでいる図形の、選んでいる点のヒゲ。`collectBezierHandles`）だけ。
*   「区間」は図形の輪郭。選んでいる図形の輪郭を先に、その後は手前から探す。塗った内側は当たりに含めない。
*   どの操作も1回が取り消し1件で、何も変わらなければ記録しない。
*   図形の種類による「何もしない」の振り分けは、押下の判定の表（`PressActionRules`。図形の種類を見ない）ではなく、次の所で行う（判定の表の関数は、点・区間に当たれば種類を見ずに指示を返す）。
    *   点の追加：`PathVertexEditor.insertAnchorAt`の先頭の`isAnchorToolShape`（偽なら記録先・モデルに触れずに`false`）。
    *   点の削除：`PathVertexEditor.removeAnchorAt`の先頭の`isAnchorToolShape`（偽なら記録先・モデルに触れずに`false`）。`planVertexRemoval`は四角も受けて三角形を返すので、この段が無いと四角の点が消える。
    *   点の切り替え：`AnchorConvertRules.canConvertAnchor`（パスだけ真。`retractAnchorAt`・`beginAnchorPull`が見る）。
    *   ペンの`Alt`の入口：`resolvePenPressAction`の第4引数の照会`canConvert`（実体は`PathVertexEditor.canConvertAnchorAt`。中身は`canConvertAnchor`）。偽なら入口に入れず、今のペンの押下へ回す。

| 入口 | 押した所 | 引かずに離す | 引いて離す |
|---|---|---|---|
| 点の追加 | 区間（直線の図形・パス） | 押した時点で、その位置に形を変えずに点を足す（`planVertexInsertion`。直線の図形はパスになる）。その図形だけを選び、足した点だけを選ぶ | 押した時点で足した後、引いても何もしない |
| 点の追加 | 区間（四角・円・弧） | 何もしない | 何もしない |
| 点の追加 | 点・ヒゲの先 | 何もしない | 何もしない |
| 点の追加 | 空白 | 何もしない（範囲選択も始めない） | 同左 |
| 点の削除 | 点（直線の図形・パス） | 押した時点で、その点を消す（`planVertexRemoval`。前後のヒゲを残してつなぐ。残りが1点以下なら図形ごと消える）。残った図形だけを選び、頂点の選択は空にする | 押した時点で消した後、引いても何もしない |
| 点の削除 | 点（四角・円・弧） | 何もしない（`removeAnchorAt`が`isAnchorToolShape`で`false`を返し、記録先・モデルに触れない） | 何もしない |
| 点の削除 | ヒゲの先（点の上でない）・区間 | 何もしない | 何もしない |
| 点の削除 | 空白 | 何もしない（範囲選択も始めない） | 同左 |
| 点の切り替え | ヒゲの先（点と重なっていても優先） | 何もしない（記録しない） | その側だけを動かす（`createWithBezierHandle`の`breakSmooth`を真にして呼ぶ。その点は角になる）。`Shift`で45°刻み、スナップはヒゲの先に効く |
| 点の切り替え | 点（パス） | 両側のヒゲをしまう（長さ0）。両端のヒゲが長さ0になった区間は直線の区間にする。ヒゲの無い点なら何もしない。操作したときは、その図形だけを選び、その点だけを選ぶ | 一直線のヒゲを引き出す（出る側のヒゲの先＝今のカーソル（向きは点から今のカーソルへ）、入る側＝反対向きで同じ長さ。直線の区間だった側は曲線の区間になる。開いたパスの端の点は、ある側だけ）。`Shift`で45°刻み、スナップはヒゲの先に効く。その図形だけを選び、その点だけを選ぶ |
| 点の切り替え | 点（直線の図形・四角・円・弧） | 何もしない | 何もしない |
| 点の切り替え | 区間・空白 | 何もしない（範囲選択も始めない） | 同左 |
| 頂点の選択（`A`）＋`Alt` | ヒゲの先 | 今のまま（何もしない） | 今のまま（`Alt`で引いた側だけが動いて角） |
| 頂点の選択（`A`）＋`Alt` | 点（選んでいる図形の点。今の当たり） | 点の切り替えの「点・引かずに離す」と同じ | 点の切り替えの「点・引いて離す」と同じ |
| 頂点の選択（`A`）＋`Alt` | 区間・空白 | 今のまま（`Alt`は見ない） | 今のまま |
| ペン・線を引いていない間＋`Alt` | 点（変えられるパスの点。選んでいなくてよい） | 点の切り替えの「点・引かずに離す」と同じ。ただし図形も点も選ばない（作成モードの決まり） | 点の切り替えの「点・引いて離す」と同じ。ただし図形も点も選ばない |
| ペン・線を引いていない間＋`Alt` | パスでない点（直線の図形・四角・円・弧の点）・パスの点に当たらない所 | 入口に入れない。今のペンの押下（描き始め） | 入口に入れない。今のペンの押下（ヒゲを引き出して描き始め） |
| ペン・線を引いている途中 | どこでも | 今のまま（`Alt`の働きは変えない） | 今のまま |

*   点のツールでは、`click`（離した後のクリック）は何もしない。ダブルクリックの点の追加もしない。点の切り替えの押下（点を押したとき）のドラッグは、`click`をいつも1回抑止する（`DragTracker`の`suppressClick: 'always'`）。
*   この表の正本は`PressActionRules`の3つの関数（下記）のJSDocに書く（開発資料には書かない）。

### 要件1: ツールバー・キー
*   `ToolRules.js`：
    *   `TOOL_IDS`は`[…図形でないツール, ...SHAPE_TYPES, AnchorTool.ADD, AnchorTool.DELETE, AnchorTool.CONVERT]`にする（`SHAPE_TYPES`の後ろへ足す）。JSDocの「並びはツールパレットのボタンの並び」は、「並びは識別子の分類の順（図形でないツール → 図形のツール → 点のツール）。ボタンの並びは`index.html`に書いた順で決まる（点の3つのツールは図形のまとまりの曲線ツールの次）」に直す。
        *   こうする理由：`SHAPE_TYPES`を途中で切って間に挟むと、図形種別を足したときの並びが壊れやすい。並びに頼っているのは`ToolPalette`の押し込みの排他と`main.js`の`toolActions`だけで、どちらも並びで動きが変わらない。
    *   `resolveActiveTool(mode, shapeType, picking = false, anchorTool = null)`：第4引数を足す。`mode`が`VERTEX`のとき、`anchorTool`が`AnchorTool`の値ならそれを返し、そうでなければ`'vertex'`を返す。ほかは今のまま。
    *   `PEN_FAMILY_TOOL_IDS = [PEN_SHAPE_TYPE, CURVE_SHAPE_TYPE, AnchorTool.ADD, AnchorTool.DELETE, AnchorTool.CONVERT]`（`resolvePenFamilyTool`は変えない）。
*   `OptionBarGroupRules.js`の`GROUPS_BY_TOOL`に、3行（いずれも`['position', 'split']`。頂点の選択と同じ）を足す。理由：モードは`VERTEX`のままで、位置・分割のまとまりは頂点の選択に効くため。
*   `index.html`：図形のまとまりの`#tool-curve`の次に、次の3つのボタンを1段に足す（階層にしない）。
    *   `#tool-add-anchor`：`title="点の追加 (P)"`、アイコンは`＋`
    *   `#tool-delete-anchor`：`title="点の削除 (P)"`、アイコンは`－`
    *   `#tool-convert-anchor`：`title="点の切り替え (P)"`、アイコンは`∧`（Photoshopの切り替えのアイコンの形）
*   `main.js`：
    *   `resolveCurrentTool`が`inputTracker.getAnchorTool()`を第4引数として渡す。
    *   `applyAnchorTool(tool)`を足す（`inputTracker.setAnchorTool(tool)`の後に`syncToolPalette()`。`applyShapeType`と同じ形）。
    *   `selectAnchorTool(tool)`を足す。手順：`inputTracker.finishLineDrawing()` → `VERTEX`でなければ`applyMode(OperationMode.VERTEX)` → `applyAnchorTool(tool)`。`selectShapeTool`と同じ形で、`VERTEX`の中で点のツールを持ち替えても選択は外れない。
    *   `toolActions`へ、`AnchorTool`の3つの値の項を`SHAPE_TYPES`の後ろに足す。
*   `KeyboardShortcuts.js`は変えない（`KeyP`の`selectPenFamilyTool`は、表に足すだけで新しい順になる）。
*   `InputTracker`：
    *   `#anchorTool`（初期値`null`）と、`getAnchorTool()`・`setAnchorTool(tool)`を足す。
    *   `setAnchorTool`は`null`か`AnchorTool`の値だけを受理する。モードが`VERTEX`でなければ`console.warn`して無視する。受理したら`#abortOngoingOperation()`を呼び、値を入れて`#updateCursor()`する。選択には触れない。
    *   `setMode`は、切り替えのたびに`#anchorTool`を`null`に戻す（`A`・`V`ほかで点のツールが終わる）。

### 要件2〜5: 3つのツールの働き
*   **当たり（`PointHitRules.js`）**：`classifyAnchorToolPointHit(shapes, isSelected, x, y, tolerance, clipLayers = [])`を足す。
    *   `handle`は、選んでいる図形を対象にした`findHandleHit(shapes, isSelected, …)`を先に呼び、`null`なら全図形を対象にした`findHandleHit(shapes, () => true, …)`を呼ぶ。
    *   `bodyId`は`findBodyHit(shapes, isSelected, x, y, tolerance, false, new Map(), mapClipLayersByShape(clipLayers))`（輪郭だけ。選んでいる図形が先）。
    *   `InputTracker`は、この関数へ渡すだけの`#classifyAnchorToolPoint(point)`を持つ。
    *   先頭の責務定義（3行以内）を、「選択・頂点の選択のモードと、点のツール・ペンの`Alt`の入口の当たり分類（選択集合の図形の頂点、点のツールでは選んでいない図形の頂点も）」の形に直す（今は選択・頂点の選択のモードの、選択集合の図形の頂点だけ）。
*   **押下の判定（`PressActionRules.js`）**。上の表の正本で、`InputModes`の`AnchorTool`をimportする。
    *   `resolveAnchorToolPressAction(tool, hit, bezierHandle)`：
        *   点の切り替え：ヒゲの先 → `{type:'dragBezierHandle', target, breakSmooth:true}`／点 → `{type:'convertAnchor', target:hit.handle, selects:true}`／ほか → `null`
        *   点の追加：ヒゲの先・点 → `null`／区間 → `{type:'insertAnchor', shapeId:hit.bodyId}`／空白 → `null`
        *   点の削除：点 → `{type:'removeAnchor', target:hit.handle}`／ほか → `null`
        *   未知のツール → `null`
    *   `resolveVertexPressAction(hit, isVertexSelected, additive, bezierHandle = null, convert = false)`：第5引数（`Alt`）を足す。ヒゲの先の行の次に、「点があり、`convert`が真 → `{type:'convertAnchor', target:hit.handle, selects:true}`」の行を入れる。ほかの行は今のまま。
    *   `resolvePenPressAction(altKey, idle, hit, canConvert)`：`altKey`と`idle`がどちらも真で、`hit.handle`があり、`canConvert(hit.handle.shapeId, hit.handle.handle)`が真 → `{type:'convertAnchor', target:hit.handle, selects:false}`／それ以外（パスでない点・パスの点に当たらない所を含む） → `{type:'penPress'}`。
        *   `canConvert`は「その点が変えられるパスの点か」の照会（`PointHitRules`の`isSelected`と同じく関数で受ける。このファイルは図形の種類を知らない）。呼ぶのは`altKey`・`idle`が真で`hit.handle`があるときだけで1回。
    *   先頭の責務定義（3行以内）を、「選択・頂点の選択（点のツールを含む）・グラデーションのモードと、図形作成のモードのペンの押下で、何を始めるかの判定表。importは`InputModes`の値だけ」の形に直す（今は「importなし」で、点のツール・ペンの押下を含まない）。
*   **ダブルクリック（`VertexEditRules.js`）**：`resolveDoubleClickInsertTarget`の引数に`anchorTool`（省略時`null`）を足し、`null`でなければ`null`を返す。`null`かどうかだけを見るので、`AnchorTool`はimportしない。
*   **カーソル（`CursorShapeRules.js`）**：`VERTEX`の枝で、新しい状態`PULLING_ANCHOR_HANDLES`も`'move'`にする。作成モードはいつも`'crosshair'`のまま。ほかの形は今のまま（ツールごとに形を変えない）。
*   **入力の状態（`InputModes.js`）**：`InputState.PULLING_ANCHOR_HANDLES`（点の切り替えで点を押してから離すまで。閾値以前を含む）を足す。`CANCELABLE_DRAG_STATES`には入れない（ヒゲを引くドラッグと同じく、`Esc`・中断で戻さない）。
*   **ヒゲの計算（`shapes/BezierHandle.js`）**：次の2つを足す。
    *   `retractAnchorHandles(data, index, segmentKinds)` → 区間の並び｜`null`
        *   点`index`の入る側の`control2`・出る側の`control1`のうち、長さが`ZERO_HANDLE_LENGTH`より長いものを点の座標にする。
        *   1つも無ければ`null`（何も変わらない）。
        *   点につながる区間のうち、両端のヒゲがどちらも`ZERO_HANDLE_LENGTH`以下になったものは`{kind: segmentKinds.line}`にする。
    *   `pullAnchorHandles(data, index, point, segmentKinds)` → 区間の並び｜`null`
        *   出る側のヒゲの先を`point`、入る側のヒゲの先を`点×2−point`にする。
        *   直線の区間だった側は`{kind: segmentKinds.bezier, control1, control2}`にする。反対の端のヒゲは、その端の点の座標（長さ0）にする。
        *   開いたパスの端の点は、ある側だけを変える。
        *   引いた長さが`ZERO_HANDLE_LENGTH`以下なら、`retractAnchorHandles`と同じ結果にする（しまうものが無ければ、元の写し）。
    *   2つに共通の約束：番号が不正なら`null`。引数を書き換えず、結果は引数と何も共有しない。
    *   `segmentKinds`（`{line, bezier}`）を引数で受ける理由：区間の種類の語の定義は`Path.js`が持つ。このファイルは`Path.js`からimportされるので、`Path.js`をimportすると循環する。
*   **切り替えた図形の組み立て（新規`shapes/AnchorConvertRules.js`。図形をまたぐ規則。`shapes/`の外から使う）**：
    *   `canConvertAnchor(shape, vertexIndex)`：`shape.type === 'path'`で、番号が範囲内の整数なら真。
    *   `planAnchorRetraction(shape, vertexIndex)`・`planAnchorPull(shape, vertexIndex, point)`：`toJSON()`を`BezierHandle`の上の2つへ渡し、`segmentKinds`には`Path.js`の`SEGMENT_KIND_LINE`・`SEGMENT_KIND_BEZIER`を渡す。点・閉じているか・スタイル（`strokeCapJoinEntry`・線の位置・グラデーション）が同じ新しい`Path`（`id`は`null`）を返す。
    *   対象外（パスでない・番号が不正・しまうものが無い）は`null`。直線の図形・四角・円・弧には効かない（要件5）。
*   **点のツールが効く図形（`PathVertexRules.js`）**：`isAnchorToolShape(shape)`（`type`が`'line'`か`'path'`なら真）を足す。四角への点の追加・削除は、頂点の選択のダブルクリック・`Delete`では今のまま効き、点のツールでは効かない（要件3・4）。
*   **編集の手順（`edit/PathVertexEditor.js`。責務を「点の追加・削除・切り替え」に広げる）**：
    *   `insertAnchorAt(shapeId, point, tolerance)`：`isAnchorToolShape`が偽なら`false`。真なら`insertAt`と同じ手順（非公開の共通の手順に切り出して2か所に書かない）。
    *   `removeAnchorAt(shapeId, handle)`：
        *   変えられる図形を探す（無ければ`false`）。`isAnchorToolShape`が偽（四角・円・弧）なら、記録先・モデルに触れずに`false`（`planVertexRemoval`は四角も受けるため、この段で止める）。
        *   番号は`getVertexIndexForHandle`で求める。
        *   計画は`planVertexRemoval([{shape, vertexIndex}])`。
        *   計画を当てるのは、`removeSelectedVertices`と共通の非公開の手順`#applyRemovalPlan(plan, select)`（下記）。`removeAnchorAt`は`select: true`で呼ぶ。
    *   **削除の共通の手順`#applyRemovalPlan(plan, select)`（非公開。2か所に書かない）**：
        *   計画が空なら、記録先・モデルに触れずに`false`。
        *   `beginEdit` → `clearSelectedVertices` → 図形ごとの`replaceShape(targetId, 新しい図形, {keepId:true, select})` → 図形ごと消える組を`deleteShapes`（1つ以上のとき） → `commitEdit`、で`true`。
        *   `removeSelectedVertices`は今の手順をこれに置き換え、`select: false`で呼ぶ（ふるまいは変えない）。違いは`select`の引数だけ。
    *   `canConvertAnchorAt(shapeId, handle)`：変えられる図形を探し、`getVertexIndexForHandle`の番号で`canConvertAnchor`を返す（図形が無ければ偽）。純粋な照会（図形・選択・履歴を変えない）。ペンの`Alt`の入口の照会に使う。
    *   `retractAnchorAt(shapeId, handle, selects)`：
        *   `planAnchorRetraction`が`null`なら、記録先・モデルに触れずに`false`。
        *   手順：`beginEdit` → 差し替え → `commitEdit`。
        *   差し替えは、`selects`が真なら`replaceShape(…, {keepId:true, select:true})`の後に`setSelectedVertices([{shapeId, handle}])`、偽なら`replaceShapesKeepingIds`（選択・描き込む先に触れない）。
    *   `beginAnchorPull(shapeId, handle, selects)`：変えられる図形を探し、`canConvertAnchor`が真なら、元の図形・番号・ハンドル名・`selects`を控えて真を返す。偽なら何も控えない。
    *   `previewAnchorPull(point)`：控えの元の図形から`planAnchorPull`を求め、`retractAnchorAt`と同じ差し替えをする。記録しない（記録は`InputTracker`が挟む）。
    *   `endAnchorPull()`：控えを消す。
    *   新しく使う`model`のメソッドは`replaceShapesKeepingIds`。importに`shapes/PathVertexRules`の`isAnchorToolShape`と`shapes/AnchorConvertRules`を足す。どちらも`edit/ → shapes/`の表の「出元だけ」にある`PathVertexEditor`からなので、importの表は変えない。
*   **入力（`core/InputTracker.js`。規則を呼んで結果を反映するだけ）**：
    *   **入力の補助（`InputAssist`）**に7項目を足す。既定は何もしない、または`false`。
        *   `insertAnchorAt(shapeId, point, tolerance)`
        *   `removeAnchorAt(shapeId, handle)`
        *   `retractAnchorAt(shapeId, handle, selects)`
        *   `beginAnchorPull(shapeId, handle, selects)`
        *   `previewAnchorPull(point)`
        *   `endAnchorPull()`
        *   `canConvertAnchorAt(shapeId, handle)`（既定は`false`）
    *   **`handleMouseDown`の頂点の選択の枝**：
        *   `#anchorTool`が`null`でなければ、`#classifyAnchorToolPoint`・`#findBezierHandle`の結果を`resolveAnchorToolPressAction`へ渡して振り分ける。
            *   `insertAnchor` → `insertAnchorAt(id, point, #getWorldHitTolerance())`
            *   `removeAnchor` → `removeAnchorAt`
            *   `convertAnchor` → `#beginAnchorConvert`
            *   `dragBezierHandle` → `#beginBezierHandleDrag(…, breakSmooth)`
            *   `null` → 何もしない
        *   `#anchorTool`が`null`なら、今の`resolveVertexPressAction`に第5引数`event.altKey`を渡し、`convertAnchor`を`#beginAnchorConvert`へ振り分ける。
    *   **ペンの押下（今の(5-1)）**：
        *   (5-1)の条件が真のとき、`resolvePenPressAction(event.altKey, state === IDLE, #classifyAnchorToolPoint(point), 補助のcanConvertAnchorAt)`を呼ぶ。
        *   `convertAnchor`なら`#beginAnchorConvert`、`penPress`なら今の`#beginPenPress`。パスでない点・パスの点に当たらない所は`penPress`になる（`Alt`を押していても描き始める）。
        *   線を引いている途中は`idle`が偽なので、今のまま。
    *   **`#beginAnchorConvert(event, point, target, selects)`**：
        *   変えられる図形の`getHandlePosition(handle)`を点の位置として控える（`#anchorPull = {shapeId, handle, selects, anchor, active:false}`）。位置が無ければ何もしない。
        *   `#beginLeftDrag(event, InputState.PULLING_ANCHOR_HANDLES, point)`で始める。この状態のときだけ`suppressClick: 'always'`にする。
    *   **追従**（それぞれ`#onLeftDragStart`・`#applyLeftDragUpdate`・`#onLeftDragEnd`・`#onLeftDragCancel`・`#finishLeftDrag`）：
        *   閾値を超えたとき：`active = beginAnchorPull(…)`。真のときだけ`beginEdit`して`#isEditOpen`を立てる（グラデーションのドラッグと同じ形）。
        *   追従のたび（`active`のとき）：
            *   引いた先は`resolveBezierHandleDragPoint({anchor, tip:anchor, pressPoint:anchor, pointer, constrain:event.shiftKey, step:resolveUnitSnapStep(getUnitSnapStep(), Ctrl)})`。
                *   `pressPoint`に押した所ではなく点の座標`anchor`を渡す理由：この関数の目標は「押下時のヒゲの先＋（カーソル−押した所）」なので、`tip`・`pressPoint`をどちらも`anchor`にすると目標がカーソルそのものになり、出る側のヒゲの向きが「点から今のカーソルへ」（REQ 要件5）になる。押した所を渡すと、点の上の押した位置のずれだけ向きがずれる。`Shift`の45°刻みは点から目標への向きに効く。
            *   それを`previewAnchorPull(point)`へ渡す。ヒゲを引く計算を2か所に書かないため、ここでは計算しない。
        *   離したとき：動かさずに離したら`retractAnchorAt(shapeId, handle, selects)`。動かした・動かさないにかかわらず、`active`なら`endAnchorPull()`を呼んでから`#finishLeftDrag`（ここで`commitEdit`）。
        *   中断したとき：`active`なら`endAnchorPull()`。変化は戻さずに1件として残す（ヒゲを引くドラッグと同じ）。
        *   後始末：`#finishLeftDrag`が`#anchorPull`を`null`にする。
        *   `#isLeftDragState`に新しい状態を足す。
    *   **ヒゲの先のドラッグ**：`#bezierHandleDrag`に`breakSmooth`（点の切り替えの押下では真）を足し、追従では`drag.breakSmooth || event.altKey`を`createWithBezierHandle`の第4引数に渡す。
    *   **`handleClick`**：頂点の選択の枝の先頭で、`#anchorTool`が`null`でなければ何もしない。表の約束で、JSDocにも書く。
    *   **`handleDoubleClick`**：`resolveDoubleClickInsertTarget`に`anchorTool: #anchorTool`を渡す。
*   **`main.js`**：補助の7項目を、それぞれ`pathVertexEditor`の同じ名前のメソッドへ渡す（`insertVertexAt`と同じ前方参照の扱い）。`CanvasManager`は変えない（点・ヒゲは`VERTEX`のときのまま出る）。

### 要件6: `Alt`＋クリックの入口
上の表と、`resolveVertexPressAction`の第5引数・`resolvePenPressAction`で作る。

### 要件7: 持ち越し事項
【Phase09-02b】は解消（オプションバーの「角」のまとまりが無い）。【Phase09-02a】は懸念事項に書く。

### 要件8: 自動テスト
各タスクにテストを置く。テストのためにソースを変えない（`export`は、ほかのファイルが使うものだけ）。`InputTracker`・`main.js`・`index.html`・`CanvasManager`にはテストを置かない。

### 関連フォルダと論理クラス
*   **対象フォルダ**：
    *   `./js/shapes/`：ヒゲの計算・切り替えた図形の組み立て・点のツールが効く図形
    *   `./js/edit/`：1件の編集操作
    *   `./js/core/`：値・押下の判定の表・当たり・入力・ツールの規則
    *   `./js/main.js`・`./index.html`：配線・ボタン
    *   `./test/`
*   **関連する論理クラス**：
    *   `BezierHandle`（関数を追加）、`AnchorConvertRules`（新規）、`PathVertexRules`（関数を追加）
    *   `PathVertexEditor`（メソッドを追加・責務を広げる）
    *   `InputModes`（値を追加）、`PressActionRules`・`PointHitRules`・`VertexEditRules`・`CursorShapeRules`・`ToolRules`・`OptionBarGroupRules`（規則を追加・変更）
    *   `InputTracker`（状態・振り分け・ドラッグを追加）
    *   `main.js`・`index.html`

### 参照する責務
*   **層の地図**：
    *   本線は`main.js → edit/ → io/ → core/ → shapes/`。
    *   `core/`は、横断的な処理・状態を持たない規則・状態を持つクラス。`core/ → shapes/`は`ShapeFactory`（と`RotationRules → ShapeGeometry`）だけ。
    *   `edit/`は図形一式を扱う手順。DOM・図形種別の分岐・操作モードを知らず、`InputTracker`に依存しない。`VectorModel`・`HistoryManager`は注入で受け取る。
    *   `edit/ → shapes/`は、表の「出元だけ」にある`PathVertexEditor`ほかだけ。`shapes/`内は、規則のファイルが図形クラス・ほかの規則をimportする。
    *   規則どうしのimportは一方向で、規則がimportするのは`InputModes`の値・`ShapeFactory`・ほかの規則だけ。
*   **責務の持ち主**：
    *   履歴の積み方 → `HistoryManager`の`beginEdit`・`commitEdit`だけ。
    *   点の種類の判定 → `BezierHandle.isSmoothAnchor`だけ。
    *   `P`で切り替えるツールの仲間の順 → `ToolRules`の仲間の順の表だけ。
    *   オプションバーの出す・隠す → `OptionBarGroupRules.resolveOptionBarGroupVisibility`だけ。
    *   作業データの形式と版 → `DocumentSerializer`だけ（今回は触れない）。
    *   再描画・UI同期のきっかけ → `main.js`の`renderCurrentState`・各`sync*`・`applyMode`・`applyShapeType`だけ（今回`applyAnchorTool`を足す。開発資料の更新予定を参照）。
*   **ファイル先頭の責務定義（抜粋）**：
    *   `BezierHandle.js`：ヒゲを読み・引いた結果の区間の並びを求め、点の種類を判定する共通の関数。何もimportしない。
    *   `PathVertexRules.js`：輪郭の元への読み替えと、頂点の追加・削除の規則。
    *   `Path.js`：パスのデータ保持・描画・当たり・ヒゲの一覧・ヒゲを引いた新しい図形の生成。
    *   `PathVertexEditor.js`：点の追加・削除を1件の編集操作として行う手順（本計画で切り替えを足す）。
    *   `InputModes.js`：入力の状態と操作モードの値の定義だけ（本計画で点のツールの値を足す）。
    *   `PressActionRules.js`：選択・頂点の選択・グラデーションのモードの押下で何を始めるかの判定表。importなし・DOMなし（本計画で点のツール・ペンの押下を含め、importを`InputModes`の値に直す）。
    *   `PointHitRules.js`：選択・頂点の選択のモードの当たり分類（選択集合の図形の頂点・本体・空白）（本計画で点のツール・ペンの`Alt`の入口の当たり、選んでいない図形の頂点を含める）。
    *   `VertexEditRules.js`：ダブルクリックで点を足す相手と削除の入口の振り分け。
    *   `ToolRules.js`：ツールの識別子・押し込みのツール・`P`の仲間の順。
    *   `OptionBarGroupRules.js`：今のツールから出すまとまり。
    *   `CursorShapeRules.js`：カーソルの形の判定表。
    *   `InputTracker.js`：入力の解釈とModelへの反映（判定・計算は規則へ渡す）。
*   **`PROJECT_ARCHITECTURE.md`のソースの引き方**：判定の表・手順の正本は、その関数のJSDocにある。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   2章「責務の持ち主」の「再描画・UI同期のきっかけ」の行に`applyAnchorTool`を足す（`… applyMode・applyShapeType・applyAnchorTool だけ`）。
*   3章「ソースの引き方」の「細則の置き場」の行き先の例に、次を足す：点のツール・ペンの`Alt`の入口の押下の判定の表 → `js/core/PressActionRules.js`の`resolveAnchorToolPressAction`・`resolvePenPressAction`（頂点の選択の`Alt`は`resolveVertexPressAction`）。
*   importの表は変えない（`edit/ → shapes/`は既存の出元`PathVertexEditor`から、`core/`内は規則からの向きだけ）。

## 3. タスクリスト
*   [x] タスク1: ヒゲをしまう・引き出す区間の計算を`BezierHandle`に足す（要件5・8）
    *   **監査** : あり（ヒゲの新しい計算）
    *   **対象ファイル** :
        *   `./js/shapes/BezierHandle.js` : 更新
        *   `./test/shapes/BezierHandle.test.js` : 更新
    *   **作業内容** :
        *   `retractAnchorHandles(data, index, segmentKinds)`・`pullAnchorHandles(data, index, point, segmentKinds)`を2章の決まりで足す。点の番号から区間の番号を求めるのは、既存の非公開の`segmentIndexesOfAnchor`、長さ0の判定は`ZERO_HANDLE_LENGTH`を使う。区間の写し方は`moveBezierHandle`と同じ形にする。
        *   点の切り替えの決まり（しまう・直線の区間にそろえる・引き出す向きと長さ・端の点・長さ0）を各関数のJSDocに書く。ファイル先頭の責務定義に「点の切り替え（ヒゲをしまう・引き出す）の区間の並び」を足す（3行以内）。
        *   テスト：
            *   しまう：なめらかな点・片側だけヒゲのある角の点・ヒゲの無い点（`null`）・両端が長さ0の区間が直線になる・反対の端にヒゲのある区間は曲線のまま・閉じたパスの点0と最後の点の折り返し。
            *   引き出す：出る側のヒゲの先が`point`そのもの（向きは点から`point`へ）・直線の区間の両側・曲線の区間・同じ長さで反対向き・開いたパスの始点（出る側だけ）と終点（入る側だけ・引いた向きの反対）・長さ0の扱い。
            *   共通：不正な番号は`null`、引数を書き換えない。
            *   引き出した点は`isSmoothAnchor`が真、しまった点は偽になることも確かめる。
*   [x] タスク2: 切り替えた図形の組み立てと、点のツールが効く図形の規則を足す（要件3〜5・8）
    *   **監査** : あり（新しい規則のファイル）
    *   **対象ファイル** :
        *   `./js/shapes/AnchorConvertRules.js` : 新規
        *   `./js/shapes/PathVertexRules.js` : 更新
        *   `./test/shapes/AnchorConvertRules.test.js` : 新規
        *   `./test/shapes/PathVertexRules.anchorTool.test.js` : 新規
    *   **作業内容** :
        *   `AnchorConvertRules.js`に`canConvertAnchor`・`planAnchorRetraction`・`planAnchorPull`を2章の決まりで作る。先頭に責務定義（3行以内）と、置き場所の理由（`BezierHandle`は`Path`をimportできない、`edit/`は図形種別を知らない）を書く。各関数にJSDocを書く。
        *   `PathVertexRules.js`に`isAnchorToolShape(shape)`を足し、JSDocに「点のツールで足す・消す図形（直線の図形・パス。四角は頂点の選択のダブルクリック・`Delete`だけ）」と書く。`outlineSourceOf`の「点を足せる・消せる図形の種類を足すとき」の手順のコメントにも、この関数を足す。
        *   テスト：
            *   パスは新しい`Path`で、点・閉じているか・スタイル・線の位置・端と角・グラデーションが同じで、区間は`BezierHandle`の結果と同じ。元の図形は変わらない。
            *   直線の図形・四角・円・弧・不正な番号・しまうもの無しは`null`。
            *   `isAnchorToolShape`の真偽（直線・パスは真、四角・円・弧は偽）。
*   [x] タスク3: `PathVertexEditor`に点のツールの編集操作を足す（要件2〜5・8）
    *   **監査** : あり（編集の手順・履歴）
    *   **対象ファイル** :
        *   `./js/edit/PathVertexEditor.js` : 更新
        *   `./test/edit/PathVertexEditor.anchorTools.test.js` : 新規
    *   **作業内容** :
        *   `insertAnchorAt`・`removeAnchorAt`・`retractAnchorAt`・`beginAnchorPull`・`previewAnchorPull`・`endAnchorPull`・`canConvertAnchorAt`を2章の手順で足す。`insertAt`と`insertAnchorAt`の共通の手順は、非公開のメソッドに1か所で持つ。
        *   削除の計画を当てる手順は非公開の`#applyRemovalPlan(plan, select)`に1か所で持ち、`removeSelectedVertices`（`select: false`。ふるまいは変えない）と`removeAnchorAt`（`select: true`）の両方から呼ぶ。`removeAnchorAt`は先頭で`isAnchorToolShape`が偽なら記録先・モデルに触れずに`false`を返す。
        *   クラスのJSDoc（手順・依存の制約・使う`model`のメソッド）と、ファイル先頭の責務定義（「点の追加・削除・切り替え」、3行以内）を直す。
        *   テスト（実物の`VectorModel`と、`beginEdit`・`commitEdit`を数える偽の記録先。既存の`PathVertexEditor.test.js`の書き方に合わせる）：
            *   `insertAnchorAt`の結果（図形の`toJSON`・足した点の選択）が、同じ位置の`insertAt`と同じになる。四角・円は`false`で、触れない。
            *   `removeAnchorAt`の結果の形が、その点だけを選んで`removeSelectedVertices`したときと同じになる。図形が選ばれ、頂点の選択が空になる。残りが1点以下なら図形ごと消える。四角の点は`false`で、記録先・モデルに触れない（図形・選択・頂点の選択が変わらない）。
            *   `removeSelectedVertices`の既存のテスト（`PathVertexEditor.test.js`）が、共通の手順への置き換えの後も変えずに通る。
            *   `canConvertAnchorAt`：パスの点で真、直線の図形・四角・円・弧の点・無いidで偽。図形・選択・記録先に触れない。
            *   `retractAnchorAt`で`selects`が真なら、その図形だけが選ばれ、その点だけが選ばれる。偽なら選択・描き込む先が変わらない。何も変わらないときは記録先・モデルに触れない。
            *   `beginAnchorPull`はパスでない図形で偽になる。`previewAnchorPull`は記録先を呼ばない。
            *   記録の件数：追加・削除・しまうは`beginEdit`・`commitEdit`が1組。
*   [x] タスク4a: 点のツールの値・押下の判定の表・カーソルの規則を足す（要件2〜6・8）
    *   **監査** : あり（判定の表）
    *   **対象ファイル** :
        *   `./js/core/InputModes.js` : 更新
        *   `./js/core/PressActionRules.js` : 更新
        *   `./js/core/CursorShapeRules.js` : 更新
        *   `./test/core/InputModes.test.js` : 更新
        *   `./test/core/PressActionRules.test.js` : 更新
        *   `./test/core/CursorShapeRules.test.js` : 更新
    *   **作業内容** :
        *   `InputModes`に`AnchorTool`と`InputState.PULLING_ANCHOR_HANDLES`を足し、JSDocと先頭の責務定義を直す。
        *   `PressActionRules`に`resolveAnchorToolPressAction`・`resolvePenPressAction(altKey, idle, hit, canConvert)`を足し、`resolveVertexPressAction`に第5引数`convert`（省略時偽）を足す。typedef（`selects`・`breakSmooth`を含む）と、2章の判定の表（点のツールで`click`・ダブルクリックが何もしないこと、図形の種類による「何もしない」は編集の手順・照会`canConvert`の側で決まること、`Alt`の入口を含む）をJSDocに書く。
        *   `PressActionRules`の先頭の責務定義（3行以内）を、2章のとおり、点のツール・ペンの押下を含み、importは`InputModes`の値だけ、の形に直す。
        *   `CursorShapeRules`の`VERTEX`の枝に`PULLING_ANCHOR_HANDLES`を足す。
        *   どれも省略時は今のふるまいなので、`InputTracker`は変えずに起動できる。
        *   テスト：
            *   判定の表の各行（3つのツール×ヒゲの先・点・区間・空白、未知のツール）。点の削除・点の追加は、点・区間に当たれば図形の種類を見ずに指示を返すこと。
            *   `resolveVertexPressAction`の`convert`の行（ヒゲの先が優先、点＋`convert`、区間・空白は今のまま、`Ctrl`との組み合わせ）。
            *   `resolvePenPressAction`：`altKey`・`idle`の4通り、点に当たり`canConvert`が偽（パスでない点）なら`penPress`、点に当たらなければ`penPress`、`canConvert`は`altKey`・`idle`が真で点に当たったときだけ1回呼ばれ、引数は`hit.handle`の`shapeId`・`handle`。
            *   カーソル：新しい状態で`'move'`。
            *   `InputModes`の値の一覧。
*   [x] タスク4b: 点のツール・ペンの`Alt`の入口の当たりの規則を足す（要件2〜6・8）
    *   **監査** : あり（当たりの新しい規則）
    *   **対象ファイル** :
        *   `./js/core/PointHitRules.js` : 更新
        *   `./test/core/PointHitRules.anchorTool.test.js` : 新規
    *   **作業内容** :
        *   `PointHitRules`に`classifyAnchorToolPointHit`を2章の決まりで足す。`findHandleHit`・`findBodyHit`をそのまま使う。
        *   先頭の責務定義（3行以内）を、2章のとおり、点のツール・ペンの`Alt`の入口の当たりと、選んでいない図形の頂点を含む形に直す。
        *   `InputTracker`はまだ呼ばないので、起動に影響しない。
        *   テスト：選んでいない図形の点にも当たる、選んでいる図形の点が先、輪郭だけで塗りは当たらない、切り抜きで見えない所は素通り。
*   [x] タスク4c: 点のツールの間のダブルクリックの規則を足す（要件3・8）
    *   **監査** : あり（判定の変更）
    *   **対象ファイル** :
        *   `./js/core/VertexEditRules.js` : 更新
        *   `./test/core/VertexEditRules.test.js` : 更新
    *   **作業内容** :
        *   `VertexEditRules.resolveDoubleClickInsertTarget`の引数に`anchorTool`（省略時`null`）を足し、`null`でなければ`null`を返す。`AnchorTool`はimportしない（`null`かどうかだけを見る）。JSDocを直す。
        *   省略時は今のふるまいなので、`InputTracker`は変えずに起動できる。
        *   テスト：点のツール（`anchorTool`が`null`でない）で`null`、省略・`null`では今のまま。
*   [x] タスク5: `InputTracker`に点のツールの状態・押下の振り分け・切り替えのドラッグ・`Alt`の入口を足し、`main.js`で補助を渡す（要件2〜6）
    *   **監査** : あり（入力の新しい仕組み・ファイルをまたぐ）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` : 更新
        *   `./js/main.js` : 更新
        *   `./test/core/BezierHandleRules.test.js` : 更新
    *   **作業内容** :
        *   前提：タスク1〜4cが済んでいること。
        *   `#anchorTool`・`getAnchorTool`・`setAnchorTool`・`setMode`での戻し、補助の7項目（typedef・`NO_INPUT_ASSIST`・コンストラクタのJSDoc）、`#classifyAnchorToolPoint`、`#beginAnchorConvert`・`#anchorPull`、追従・離す・中断・後始末、`#isLeftDragState`、`#beginLeftDrag`の`suppressClick`、`#bezierHandleDrag.breakSmooth`、`handleMouseDown`（頂点の選択の枝・(5-1)）・`handleClick`・`handleDoubleClick`の振り分けを、2章のとおり作る。判定・計算は書かず、規則の結果を振り分けるだけにする。
        *   引き出すドラッグの引いた先は、`resolveBezierHandleDragPoint`に`tip`・`pressPoint`とも点の座標`anchor`を渡して求める（2章。目標がカーソルそのものになる）。`#anchorPull`に押した所は控えない。
        *   ペンの(5-1)では、`resolvePenPressAction`の第4引数に補助の`canConvertAnchorAt`を渡す（パスでない点・パスの点に当たらない所は今のペンの押下）。
        *   各メソッドのJSDocと、ファイル先頭・クラスのJSDocの判定順の記述を直す。点のツール・`Alt`の入口の表は`PressActionRules`を参照する形にする。
        *   `main.js`の`InputTracker`の第7引数に、補助の7項目（`pathVertexEditor`の同じ名前のメソッドへ渡すだけ）を足し、コメントを直す。
        *   テスト（`BezierHandleRules.test.js`。引き出すドラッグで使う呼び方の約束を確かめる。ソースは変えない）：`tip`・`pressPoint`がどちらも`anchor`のとき、結果は`pointer`（`step`が`null`ならそのまま、刻みがあれば丸めた値）。`constrain`が真なら、点から`pointer`への向きを45°刻みにした向きになる。
        *   この時点で`A`＋`Alt`・ペン＋`Alt`の入口が働く（点のツールのボタンは次のタスク）。
        *   `node --test`の全件合格と、起動できること（`main.js`の構文）を確かめる。
*   [x] タスク6: 3つのツールを左のツールバー・`P`の順・押し込み・オプションバーに出す（要件1・8）
    *   **監査** : あり（ファイルをまたぐ配線）
    *   **対象ファイル** :
        *   `./js/core/ToolRules.js` : 更新
        *   `./js/core/OptionBarGroupRules.js` : 更新
        *   `./js/main.js` : 更新
        *   `./index.html` : 更新
        *   `./test/core/ToolRules.test.js` : 更新
        *   `./test/core/OptionBarGroupRules.test.js` : 更新
    *   **作業内容** :
        *   `TOOL_IDS`・`resolveActiveTool`の第4引数・`PEN_FAMILY_TOOL_IDS`を2章のとおり直し、JSDoc（並びの約束・識別子の約束・ペンの仲間の順）と先頭の責務定義を直す。
        *   `GROUPS_BY_TOOL`に3行を足す。
        *   `index.html`に3つのボタンを足す（`id`・`title`・アイコンは2章のとおり）。
        *   `main.js`に`applyAnchorTool`・`selectAnchorTool`・`toolActions`の項・`resolveCurrentTool`の第4引数を足し、JSDoc（`applyMode`・`selectModeTool`ほかの呼ばれる経路の記述）を直す。
        *   テスト：
            *   `TOOL_IDS`の並びと重複なし。
            *   `resolveActiveTool`：`VERTEX`＋3つの値でその値、`VERTEX`＋`null`・未知の値で`'vertex'`、ほかのモードでは第4引数を見ない、`picking`が優先。
            *   `resolvePenFamilyTool`：ペン → 曲線ツール → 点の追加 → 点の削除 → 点の切り替え → ペン、表の外はペン。
            *   `resolveOptionBarGroupVisibility`：3つのツールで位置・分割が出る。
*   [x] タスク7: JSDocの記載漏れの確認と、作業レポートの完成
    *   **監査** : なし（確認とレポートの記入）
    *   **対象ファイル** :
        *   本RES : 更新
    *   **作業内容** :
        *   タスク1〜6で変えたファイルに、JSDocの記載漏れが無いことを確かめる（`node tools/check-rules.js`の`jsdoc`・`header`も通す）。
        *   「4. 詳細作業内容」を記入して完成させる。
        *   開発資料に影響があれば、資料本体は直さず、「開発資料の更新予定」欄に追記されていることを確かめる。
*   [x] タスク8: 開発資料への反映（固定タスク）
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新
    *   **作業内容** :
        *   「開発資料の更新予定」の2項目を、資料冒頭の記載基準に従って反映する（今の形だけを書く。Phaseの番号・経緯は書かない）。importの表は変えない。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: ヒゲをしまう・引き出す区間の計算を`BezierHandle`に足す
*   **作業内容** :
    *   `js/shapes/BezierHandle.js`に`retractAnchorHandles(data, index, segmentKinds)`・`pullAnchorHandles(data, index, point, segmentKinds)`を足した（決まりは各JSDocに記載）。非公開の補助`cloneSegments`・`isValidAnchorConvertInput`・`collapseZeroLengthSegment`も足した。先頭の責務定義に点の切り替えを追記した。
    *   引いた長さが`ZERO_HANDLE_LENGTH`以下の`pullAnchorHandles`は`retractAnchorHandles`の結果、`null`なら元の写し。
    *   `test/shapes/BezierHandle.test.js`にしまう6件・引き出す6件のテストを足した。`node --test`全件合格、`node tools/check-rules.js`合格。

### タスク2: 切り替えた図形の組み立てと、点のツールが効く図形の規則を足す
*   **作業内容** :
    *   新規`js/shapes/AnchorConvertRules.js`に`canConvertAnchor`・`planAnchorRetraction`・`planAnchorPull`を作った。先頭に責務定義（3行）と置き場所の理由を書いた。
    *   `null`の書き分け（JSDocに明記）：`planAnchorPull`が`null`を返すのは、パスでない・番号が不正のときだけ。引いた長さが短くしまうものも無いときは、`pullAnchorHandles`の「元の写し」で作った元と同じ中身の新しい`Path`を返す。`planAnchorRetraction`は、パスでない・番号が不正・しまうヒゲが無いときに`null`。
    *   `js/shapes/PathVertexRules.js`に`isAnchorToolShape`（`'line'`・`'path'`が真）を足し、`outlineSourceOf`の手順のコメントにも足した。
    *   テスト`test/shapes/AnchorConvertRules.test.js`・`PathVertexRules.anchorTool.test.js`を新規作成。`node --test`全件合格、`node tools/check-rules.js`合格。

### タスク3: `PathVertexEditor`に点のツールの編集操作を足す
*   **作業内容** :
    *   `js/edit/PathVertexEditor.js`に`insertAnchorAt`・`removeAnchorAt`・`canConvertAnchorAt`・`retractAnchorAt`・`beginAnchorPull`・`previewAnchorPull`・`endAnchorPull`を足した。非公開の共通手順`#insertInto`（`insertAt`と共有）・`#applyRemovalPlan(plan, select)`（`removeSelectedVertices`は`false`、`removeAnchorAt`は`true`）・`#findEditable`・`#replaceForConvert`（しまう・引き出しの差し替え）を持つ。ファイル先頭の責務・クラスのJSDocも直した。
    *   `beginAnchorPull`は元の図形・番号・ハンドル名・`selects`を`#anchorPull`に控え、`previewAnchorPull`は控えの元の図形から毎回`planAnchorPull`で求める（記録先に触れない）。
    *   テスト`test/edit/PathVertexEditor.anchorTools.test.js`を新規作成。`node --test`全件合格（5782件）、`node tools/check-rules.js`合格。既存の`PathVertexEditor.test.js`は変更なしで合格。

### タスク4a: 点のツールの値・押下の判定の表・カーソルの規則を足す
*   **作業内容** :
    *   `InputModes.js`に`AnchorTool`（凍結）と`InputState.PULLING_ANCHOR_HANDLES`を足し（`CANCELABLE_DRAG_STATES`には入れない）、先頭の責務定義とJSDoc、置き場所の理由の「値だけを使う側」の一覧に`AnchorTool`を使う側（`InputTracker`・`ToolRules`・`PressActionRules`・`OptionBarGroupRules`）を足した（監査の指摘(2)）。
    *   `PressActionRules.js`に`resolveAnchorToolPressAction`・`resolvePenPressAction`を足し、`resolveVertexPressAction`に第5引数`convert`を足した。typedef（`selects`・`breakSmooth`）と判定の表をJSDocに書いた。先頭の責務定義を直し、`InputModes`の`AnchorTool`だけをimportする。「押下時の分岐の表を変えるときは…」のコメントに新しい2関数を足した（監査の指摘(1)）。
    *   `CursorShapeRules.js`の`VERTEX`の枝に`PULLING_ANCHOR_HANDLES`を足した（`'move'`）。
    *   テストを3ファイルに足した。`node --test`全件合格（5801件）、`node tools/check-rules.js`合格。

### タスク4b: 点のツール・ペンの`Alt`の入口の当たりの規則を足す
*   **作業内容** :
    *   `js/core/PointHitRules.js`に`classifyAnchorToolPointHit(shapes, isSelected, x, y, tolerance, clipLayers = [])`を足した。`handle`は選んでいる図形の`findHandleHit`が先、`null`なら全図形の`findHandleHit`。`bodyId`は`findBodyHit`（輪郭だけ・選んでいる図形が先・切り抜き対応・複合パスなし）。既存の関数は変えていない。先頭の責務定義を、点のツール・ペンの`Alt`の入口と選んでいない図形の頂点を含む形に直した。
    *   テスト`test/core/PointHitRules.anchorTool.test.js`を新規作成（8件）。`node --test`全件合格（5809件）、`node tools/check-rules.js`合格。

### タスク4c: 点のツールの間のダブルクリックの規則を足す
*   **作業内容** :
    *   `js/core/VertexEditRules.js`の`resolveDoubleClickInsertTarget`の引数に`anchorTool`（省略時`null`）を足し、`null`でなければ`null`を返す（`AnchorTool`はimportしない）。JSDocを直した。
    *   `test/core/VertexEditRules.test.js`に、3つの値で`null`・省略／`null`では今のまま、の2件を足した。`node --test`・`node tools/check-rules.js`で確認する。

### タスク5: `InputTracker`に点のツールの状態・押下の振り分け・切り替えのドラッグ・`Alt`の入口を足し、`main.js`で補助を渡す
*   **作業内容** :
    *   `js/core/InputTracker.js`：`#anchorTool`・`getAnchorTool`・`setAnchorTool`（`null`か`AnchorTool`の値だけ・`VERTEX`以外は`console.warn`して無視・`#abortOngoingOperation`後に反映）・`setMode`での`null`への戻しを足した。補助の7項目（typedef・`NO_INPUT_ASSIST`・コンストラクタの包み・JSDoc）、`#classifyAnchorToolPoint`、`#beginAnchorConvert`・`#anchorPull`、`#applyAnchorPullUpdate`・`#endAnchorPullIfPulling`、`#onLeftDragStart`・`#onLeftDragCancel`・`#finishLeftDrag`の追従、`#isLeftDragState`、`#beginLeftDrag`の`suppressClick`（`PULLING_ANCHOR_HANDLES`のときだけ`'always'`）、`#bezierHandleDrag.breakSmooth`（追従で`drag.breakSmooth || altKey`）、`handleMouseDown`（頂点の選択の枝・(5-1)）・`handleClick`（点のツールでは何もしない）・`handleDoubleClick`（`anchorTool`を渡す）を2章のとおり作った。判定・計算は書かず規則の結果を振り分けるだけ。ファイル先頭・クラス・各メソッドのJSDocを直した。
    *   引き出すドラッグの引いた先は`resolveBezierHandleDragPoint`に`tip`・`pressPoint`とも`#anchorPull.anchor`を渡して求める（押した所は控えない）。
    *   ペンの(5-1)は`resolvePenPressAction(event.altKey, state===IDLE, #classifyAnchorToolPoint(point), 補助のcanConvertAnchorAt)`を呼び、`convertAnchor`なら`#beginAnchorConvert`（`selects`は規則が返す偽）、`penPress`なら今の`#beginPenPress`。
    *   `js/main.js`：`InputTracker`の第7引数に補助の7項目を足し（`pathVertexEditor`の同じ名前のメソッドへ渡すだけ）、コメントを直した。
    *   `test/core/BezierHandleRules.test.js`に、`tip`・`pressPoint`とも点の座標のときの結果（`step`が`null`でカーソルそのもの・刻みで丸め・`Shift`で45°刻み横・斜め）の4件を足した。`node --test`全件合格（5815件）、`node tools/check-rules.js`合格、`node --check`で`main.js`・`InputTracker.js`の構文確認済み。

### タスク6: 3つのツールを左のツールバー・`P`の順・押し込み・オプションバーに出す
*   **作業内容** :
    *   `js/core/ToolRules.js`：`TOOL_IDS`の末尾に`AnchorTool`の3値を足し、`resolveActiveTool`の第4引数`anchorTool`（`VERTEX`のときだけ見る）、`PEN_FAMILY_TOOL_IDS`（ペン → 曲線 → 点の追加 → 点の削除 → 点の切り替え）を直した。JSDoc・先頭の責務定義も直した。
    *   `js/core/OptionBarGroupRules.js`：`GROUPS_BY_TOOL`に3行（位置・分割）を足した。
    *   `index.html`：`#tool-curve`の次に`#tool-add-anchor`（＋）・`#tool-delete-anchor`（－）・`#tool-convert-anchor`（∧）を足した。
    *   `js/main.js`：`AnchorTool`のimport、`resolveCurrentTool`の第4引数、`applyAnchorTool`・`selectAnchorTool`、`toolActions`の3項を足し、JSDocを直した。
    *   テスト：`ToolRules.test.js`（並び・重複なし・第4引数・`P`の順）、`OptionBarGroupRules.test.js`（3つのツール）。既存の「並び」「曲線ツールからはペンを返す」「`TOOL_IDS.slice(6)`」のテストは新しい並びに合わせて直した。`node --test`全件合格（5821件）、`node tools/check-rules.js`合格、`node --check js/main.js`確認済み。

### タスク7: JSDocの記載漏れの確認と、作業レポートの完成
*   **作業内容** :
    *   `node tools/check-rules.js`（`jsdoc`・`header`を含む）が違反0件で合格することを確かめた。`node --test`も全件合格（5821件）。
    *   タスク2の監査の軽微な指摘を直した：`js/shapes/AnchorConvertRules.js`の`planAnchorPull`のJSDocに「`point`が無いときも`null`（`point`は必須）」を足し、`@param`に「必須」、`@returns`に「`point`が無い」を足した。コードのふるまいは変えていない。
    *   「開発資料の更新予定」欄（2章）が記載済みであることを確かめた。今回、新たな追記は不要。

### タスク8: 開発資料への反映（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`の2章「責務の持ち主」の「再描画・UI同期のきっかけ」の行に`applyAnchorTool`を足した。3章「細則の置き場」の行き先の例に、点のツール・ペンの`Alt`の入口の押下の判定の表（`resolveAnchorToolPressAction`・`resolvePenPressAction`、頂点の選択の`Alt`は`resolveVertexPressAction`）を足した。importの表は変えていない。
### 通しの監査の修正
*   `PROJECT_ARCHITECTURE.md`3章「細則の置き場」の行から重複する括弧書き（頂点の選択の`Alt`）を消した。`js/main.js`の`syncToolPalette`のJSDocに点のツールを加えた。`js/core/ToolRules.js`の「`P`で切り替えるツールの仲間」の注釈を今の表に合わせた。`js/core/InputModes.js`の置き場所の理由の一覧の`ToolRules`の重複を1つにまとめた。コードのふるまいは変えていない。


## 5. 懸念事項・要確認ポイント
*   **ペンの`Alt`の入口（発注者の回答 (a)）**：作成モードでは選択集合がいつも空という決まりがある。そのため、ペン＋`Alt`で点を切り替えても、その図形は選ばれず、点とヒゲも画面に出ない（引いている間も、曲線の形の変化だけが見える）。差し替えは`replaceShapesKeepingIds`で行い、選択・描き込む先は変えない。ペン＋`Alt`の入口に入るのは、変えられるパスの点に当たったときだけ（`resolvePenPressAction`の照会`canConvert`。実体は`PathVertexEditor.canConvertAnchorAt`）。四角・円・弧・直線の図形の点や、パスの点に当たらない所を`Alt`を押しながら押したときは、入口に入れず今のペンの押下（描き始め）になる。パスの点の手前にパスでない図形の点が重なっているときは、手前の点が当たりになるので描き始める。
*   **【Phase09-02a】**：点の切り替え・点の追加・点の削除を取り消す・やり直すと、図形の選択は戻るが、頂点の選択は外れる（今のふるまいのまま。取り消しで頂点の選択を戻すことは今回やらない）。【Phase09-02b】は、オプションバーの「角」のまとまりが無いので解消。
*   点のツールは、選んでいない図形の点にも効くが、その点は画面に描かれない（点を出すのは、今の頂点の選択と同じく選んでいる図形だけ）。
*   カーソルの形は、頂点の選択の形のまま（点の上で`'move'`、図形の上で`'pointer'`）で、ツールごとに変えない。
*   点のツールの間も、モードは頂点の選択なので、次は頂点の選択と同じに働く：矢印キーの微調整（選んでいる点を動かす）、`Delete`の点の削除、オプションバーの位置・分割。
*   点のツールから`A`・`V`などへ切り替えると、今の`setMode`の決まりで選択が外れる。点のツールどうしの持ち替えと、`A`から点のツールへの持ち替えでは外れない。
*   点の追加・削除は、押した時点で行い、押したまま引いても形は変えない（REQ「今回やらないこと」）。
*   **タスク3の注意**：`previewAnchorPull`は差し替えのたびに`beginAnchorPull`で控えた元の図形から計算するので、`InputTracker`は途中で図形を別の手順で変えないこと。`selects`が真の差し替えは毎回`replaceShape`＋`setSelectedVertices`で通知が増える（記録は呼び出し側の`beginEdit`で1件）。`retractAnchorAt`は、両側ともヒゲの無い点・長さ0だけの点は`false`（記録しない）。
*   **タスク5の注意**：点の切り替えの押下は、閾値以内で離すと`retractAnchorAt`が自分で`beginEdit`・`commitEdit`を挟む（`InputTracker`は挟まない）。閾値を超えて引くときは、`beginAnchorPull`が真のときだけ`InputTracker`が`beginEdit`し、離す・中断の`#finishLeftDrag`で`commitEdit`する。閾値を超えたが`beginAnchorPull`が偽（パスでない点）のときは何もしない。ペンの(5-1)は`Alt`なしでも毎回`#classifyAnchorToolPoint`で当たりを取る（`resolvePenPressAction`の引数が当たりを必要とするため。`canConvertAnchorAt`は`Alt`・待機・点ありのときだけ呼ばれる）。点のツールの`insertAnchorAt`・`removeAnchorAt`の後はカーソルを再評価しない（次のマウスの動きで更新）。
*   画面の見た目・操作（3つのボタンの並びとアイコン、押した時点の反応、引き出すヒゲの見え方、`Alt`の入口、`P`の順）は`node --test`で確かめられないので、発注者のテストプレイで確かめてほしい。
*   **【関係する範囲】の外で読んだソースと理由**：
    *   `js/core/ShapeFactory.js`の先頭、`js/shapes/Line.js`・`Rect.js`・`Ellipse.js`の契約の記述（検索で一部だけ）：共通メソッドの契約にメソッドを足す案と比べるため。採用しなかった。
    *   `js/core/ItemListRules.js`の一部：作成モードで一覧の行が選択を作らないことを確かめるため。
    *   `js/core/DragTracker.js`の`suppressClick`：クリックの抑止の`'always'`を確かめるため。
    *   `tools/check-rules.js`の先頭：検査の内容（importの表）を確かめるため。
    *   `js/palette/ToolPalette.js`・`js/wiring/ToolIconWiring.js`の先頭、`js/io/DocumentSerializer.js`の版の行、`_log/res/261209_1331_RES_Phase17-03_Curvature_Tool.md`の見出し：ボタンの照合・アイコン・版の確かめと、計画書の書式を合わせるため。
