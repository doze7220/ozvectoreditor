# カーソルの絵のスプライトJS（ファイル名の一覧）

この表のファイル名で `asset/sprite/<ファイル名>.js` を置くと、ページを読み込み直すだけで、そのツール・その場面のキャンバスの上のカーソルがその絵になります（コードは直さなくてよい）。

## 描き方
*   キャンバス名を表のファイル名にして「出力（JS）」し、`asset/sprite/` に置いてページを読み込み直す（出ないときは、ブラウザの再読み込みを強くする）。
*   押す点（クリックした位置になる点）は、描いたキャンバスの原点 (0, 0)。目印の図形は描かなくてよい。エディタのキャンバスには原点に十字と円の印がいつも出ている。矢印の先を (0, 0) に描けば押す点は矢印の先、十字を (0, 0) を中心に描けば押す点は十字の中心になる。
*   座標の 1 は画面の 1px。拡大・縮小はされず、32×32 で出る。
*   絵の左上の端（外枠の左上を切り下げた所）から 32×32 が出る。原点は必ずその中に入る（外枠が原点より左・上へ 31 を超えて伸びていても、原点が入る範囲に収まる）。32×32 からはみ出した所は出ない。
*   `cursor-scale`・`cursor-rotate` は、原点を中心に半径16の円の中に、1枚だけ描く（エディタが向きに合わせて回して使う。押す点は絵の中心）。外枠では決めない。円の外（四隅）に描くと、向きによって欠ける。ある向きで何も残らないときは、その向きだけ今の形になる。
    *   `cursor-scale`：横向きの矢印（右の辺のハンドルの上で出る向き）に描く。ハンドルごとに時計回りに回る（`e` 0°・`se` 45°・`s` 90°・`sw` 135°・`w` 180°・`nw` 225°・`n` 270°・`ne` 315°）。選択の外枠と下絵の角の両方に使う。傾いた外枠には合わせない。
    *   `cursor-rotate`：右上の角で出る向き（今の回転の絵の右上の角と同じ。右上へふくらむ弧）に描く。角ごとの向き・回している間の角度・3°刻みは今の絵と同じ決まりで、回している間は外枠と一緒に回る。
*   色は描いたまま。白い背景にも黒い背景にも図形の上にも出るので、縁取りを付けると見やすい。
*   隠した図形は絵に出ないので、32×32 の下書きの枠に使える。
*   同じプロジェクトにまとめて描けば、「開いているプロジェクトをzipで保存する」で一度に出せる。
*   置いていない絵は、場面の絵 → ツールの絵 → 今の形 の順に落ちる（下の表の「無いとき」）。1つも置いていなければ、どの場面も今のカーソルのまま。
*   使えないファイル（`draw` が無い・`bounds` が読めない（`cursor-scale`・`cursor-rotate` は見ない）・描く途中で失敗する・32×32 の中に何も描かれない）は、置いていないのと同じに扱う。開発者ツールのコンソールに警告（ファイル名）が1行出る。カーソルが見えなくなることはない。
*   次の場面は、複数のツールにまたがる・向きや別のツールの意味を持つので、そのツールの絵へは落とさず、今の形のままになる：拡大縮小（`cursor-scale`）・回転（`cursor-rotate`）・パン（`cursor-pan`・`cursor-panning`）・スポイトの待ち受け中（`cursor-eyedropper`）。塗りつぶしの `Alt` は `cursor-eyedropper` へ落ちる。
*   ペン・曲線ツールの「終える」の絵は、点を打った直後には出ず、最後の点から一度離れてまたその点の上へ来たときだけ出る（それまでは「描く」の絵）。
*   場面やファイル名を足すときに直す所：`js/common/core/CursorSceneRules.js` の `CURSOR_SCENE` の JSDoc に手順がある（場面の一覧・`CursorShapeRules` の表・`CursorSpriteRules` の表・この表）。

## ファイル名の一覧
「無いとき」は、その絵が無いときに次に探す絵。「今の形」は今のカーソルのまま。

### ツールの絵（13個。無いときは今の形）
| ファイル名 | 出る所 | 場面（`CURSOR_SCENE` の値） |
| --- | --- | --- |
| `cursor-select` | 選択 (V)。何も無い所と、下の場面の絵が無い所 | `selectEmpty` |
| `cursor-vertex` | 頂点の選択 (A)。同上 | `vertexEmpty` |
| `cursor-pan` | キャンバス移動 (H) と、どのツールでも `Space` を押している間 | `pannable` |
| `cursor-eyedropper` | スポイト (I) の待ち受け中 | `selectPick` |
| `cursor-fill` | 塗りつぶし (F)。塗る所と、`cursor-fill-stroke` が無い所 | `fillPaint` |
| `cursor-gradient` | グラデーション (G)。引いて置く所と、下の場面の絵が無い所 | `gradientPlace` |
| `cursor-underlay` | 下絵 (U)。何も無い所と、`cursor-underlay-move` が無い所 | `underlayEmpty` |
| `cursor-pen` | ペン (P / 1)。描く所と、下の場面の絵が無い所 | `draw`（`tool` がペン） |
| `cursor-freehand` | フリーハンド (P)。同上 | `draw`（フリーハンド） |
| `cursor-curve` | 曲線ツール (P / 2)。同上 | `draw`（曲線） |
| `cursor-arc` | 弧 (3) | `draw`（弧） |
| `cursor-rect` | 矩形 (4) | `draw`（矩形） |
| `cursor-circle` | 円 (5) | `draw`（円） |

### 複数のツールで使う場面の絵（3個）
| ファイル名 | 出る所 | 無いとき | 場面 |
| --- | --- | --- | --- |
| `cursor-scale` | 選択の外枠の8つのハンドルと、下絵の4つの角の上・引いている間（向きに合わせて回る） | 今の形 | `selectScale`・`underlayScale` |
| `cursor-rotate` | 選択の外枠の角の外側と、回している間（向きに合わせて回る） | 今の形 | `selectRotate`・`selectRotating` |
| `cursor-panning` | パンしている間（中ボタン・`Space`・キャンバス移動） | `cursor-pan` → 今の形 | `panning` |

### ツールごとの場面の絵（26個。「無いとき」を書いていないものは、そのツールの絵 → 今の形）
| ファイル名 | 出る所 | 場面 |
| --- | --- | --- |
| `cursor-select-move` | 選択：選んでいる図形の上・移動している間 | `selectMove` |
| `cursor-select-duplicate` | 選択：選んでいる図形の上で `Alt`・複製して動かしている間 | `selectDuplicate` |
| `cursor-select-selectable` | 選択：選んでいない図形の上（クリックで選べる） | `selectSelectable` |
| `cursor-vertex-bezier` | 頂点の選択：ヒゲの先の上・引いている間 | `vertexBezierTip` |
| `cursor-vertex-convert` | 頂点の選択：`Alt` で点の角となめらかを切り替える所 | `vertexConvert` |
| `cursor-vertex-join` | 頂点の選択：端点を引いていて、離すとほかの端点とつながる所 | `vertexJoin` |
| `cursor-vertex-point` | 頂点の選択：点の上・点を引いている間 | `vertexPoint` |
| `cursor-vertex-insert` | 頂点の選択：押すと点が入る所 | `vertexInsert` |
| `cursor-vertex-body` | 頂点の選択：図形の本体の上 | `vertexBody` |
| `cursor-pen-convert` | ペン：`Alt` で点の角となめらかを切り替える所 | `drawConvert`（ペン） |
| `cursor-pen-extend` | ペン：今ある線の端点から描き足す所 | `drawExtend`（ペン） |
| `cursor-pen-close` | ペン：クリックすると閉じる所 | `drawClose`（ペン） |
| `cursor-pen-join` | ペン：クリックするとほかの線とつながって終わる所 | `drawJoin`（ペン） |
| `cursor-pen-finish` | ペン：クリックすると開いたまま終わる所（最後の点に戻ってきたとき） | `drawFinish`（ペン） |
| `cursor-curve-extend` | 曲線ツール：描き足す所 | `drawExtend`（曲線） |
| `cursor-curve-close` | 曲線ツール：閉じる所 | `drawClose`（曲線） |
| `cursor-curve-join` | 曲線ツール：つながって終わる所 | `drawJoin`（曲線） |
| `cursor-curve-finish` | 曲線ツール：開いたまま終わる所（最後の点に戻ってきたとき） | `drawFinish`（曲線） |
| `cursor-freehand-extend` | フリーハンド：描き足す所 | `drawExtend`（フリーハンド） |
| `cursor-freehand-close` | フリーハンド：離すと閉じる所 | `drawClose`（フリーハンド） |
| `cursor-freehand-join` | フリーハンド：離すとほかの線とつながる所 | `drawJoin`（フリーハンド） |
| `cursor-fill-stroke` | 塗りつぶし：`Shift`（線を変える） | `fillPaintStroke` |
| `cursor-fill-pick-fill` | 塗りつぶし：`Alt`（塗りを拾う）。無いとき `cursor-eyedropper` → 今の形 | `fillPickFill` |
| `cursor-fill-pick-stroke` | 塗りつぶし：`Shift`＋`Alt`（線を拾う）。無いとき `cursor-eyedropper` → 今の形 | `fillPickStroke` |
| `cursor-gradient-handle` | グラデーション：ハンドルの上・引いている間 | `gradientHandle` |
| `cursor-underlay-move` | 下絵：下絵の本体の上・引いている間 | `underlayMove` |

`unknown` と、一覧に無い組は今の形のまま。

この表のファイル名とコードの中の対応（`js/common/core/CursorSpriteRules.js`）がずれると、自動テスト（`test/common/core/CursorSpriteRules.list.test.js`）が失敗する。ファイル名を足す・名前を変えるときは、`CursorSpriteRules` の表とこの表の両方を直す。
