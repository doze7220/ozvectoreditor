# RES: 作業計画・作業レポート (Interrupt) : マウスカーソルの整備（その2：自前の絵。`asset/sprite/` に置いたスプライトJSを、ツールと場面ごとのカーソルの絵にする）
* 参照元REQ: `./_log/req/261215_2038_REQ_Interrupt_Cursor_Sprites.md`

## 1. 作業目的
カーソルの形を見れば「ここで押したら何が起きるか」が分かるようにする。前の作業で、キャンバスの上のカーソルは「場面」ごとに決まるようになったが、形はブラウザの標準の形なので、ペンの「閉じる」「描き足し」などは十字のままで見分けられない。発注者がこのエディタで描いて「出力（JS）」したスプライトJSを、`asset/sprite/` に決まった名前（42個）で置いてページを読み込み直すだけで、置いた分から順にカーソルの絵にする。置いていない分は「場面の絵 → ツールの絵 → 今の形」の順に落ちる。あわせて、ペン・曲線ツールの「終える」の場面を、点を打った直後には出さず、最後の点から一度離れて戻ったときだけ出す。

クリック・ドラッグ・キーで起きること、当たり、吸い付き、選択、取り消しの件数、作業データ、書き出し、ボタンのアイコンは変えない。カーソルの絵のスプライトJSは作らない（発注者が描く）。

## 2. アーキテクチャ設計

### 全体の形（決めたこと）
| 役目 | 置く所 |
| --- | --- |
| 場面 → ファイル名・落ちる順・向き（度） | `js/core/CursorSpriteRules.js`（新規。状態を持たない規則） |
| 32×32 の切り取り・描くときの変換・空の絵の判定・`cursor` の値の文字列 | `js/core/CursorSpriteImageRules.js`（新規。状態を持たない規則） |
| 角と回した角度 → 回転の絵の向き（度。3°刻み） | `js/core/RotationRules.js` の `resolveRotationCursorDegrees`（足す口） |
| `<canvas>` の画素数と倍率 | `js/core/SpriteIconRules.js` の `computeSpriteCanvasLayout`（足す口。アイコンと共用） |
| 置き場のフォルダ・動的 `import()`・`devicePixelRatio` の変化の購読 | `js/wiring/SpriteModuleWiring.js`（新規。`ToolIconWiring` から移し、アイコンとカーソルで共用） |
| カーソルの絵の読み込み・`<canvas>` への描画・控え | `js/wiring/CursorSpriteWiring.js`（新規） |
| `canvas.style.cursor` へ当てる | `InputTracker.#updateCursor` だけ（今のまま） |

流れ：`InputTracker.#updateCursor` が、場面（`resolveCursorScene`）→ 今の形（`resolveSceneCursor`）を求めた後、注入された `resolveCursorValue(場面, 今の形)` の戻り値を当てる。実体は `CursorSpriteWiring.resolveCursor`。注入が無いときの既定は、今の形をそのまま返す。`InputTracker` はスプライト・ファイル名を知らない。

`wiring/` どうしの import は開発資料の表で許されていないので、`SpriteModuleWiring` の2つの関数は `main.js` が import して、`drawToolIcons` と `CursorSpriteWiring` へ注入する。新しい import の向きは `core/ → core/`・`wiring/ → core/`・`main.js → wiring/`・`test/ → js/`・`test/ → node:` だけで、どれも今の表にある。

### 要件1: 置いたファイルがカーソルになる
*   **読み方**：`CursorSpriteWiring.load()`（起動時に1回）が、`listCursorSpriteNames()` の42個を並行して読みにいく。無いファイルは知らせない（404 はブラウザが出す）。1つ読めて使えると分かるたびに `requestCursorRefresh()`（実体は `pointerRefreshScheduler.request()`）を呼ぶので、マウスを動かさなくても次の描画フレームで今の場面の絵になる。
*   **切り取り**（`resolveCursorSpriteFrame(bounds, turned)`）：
    *   ふつうの絵：`left = min(0, max(-31, floor(bounds.minX)))`、`top` は `minY` で同じ。押す点は `(-left, -top)`（0〜31 の整数。`-0` は 0 にする）。
    *   向きを回す2枚：`bounds` を見ず、`left = top = -16`、押す点は (16, 16)。
*   **画素数**：`computeSpriteCanvasLayout(32, devicePixelRatio)` の `pixelSize`・`scale`（アイコンと同じ丸め方）。
*   **`cursor` の値**（`toCursorImageValue`）：`scale` が1なら `url("<PNG の data URL>") x y`。1以外なら `image-set(url("…") <scale>x) x y`。倍率には `devicePixelRatio` でなく丸めた後の `scale` を書く（例：dpr 1.1 は 35px で `1.09375x`。見た目がちょうど 32 になる）。押す点は CSS ピクセルのまま。
*   **書き方の受け付け**：`CSS.supports('cursor', …)` で `image-set`、次に `-webkit-image-set` を調べ、先に通った名前を使う。確かめ用の値は `image-set(url("…") 2x) 0 0, auto` のように、予備のキーワードまで付けた `cursor` の値全体にする（キーワードが無いと文法に合わず、対応しているブラウザでも通らない）。どちらも通らない・`CSS.supports` が無いときは、等倍（`devicePixelRatio` を1とみなす）の `url(…)` に落とす（今の形には落とさない）。
*   **予備の形**：絵の値の後ろに `, <今の形>` をつなぐ。回転の今の形（`url("data:image/svg+xml,…") 12 12, auto`）も、`cursor` の並びとしてそのままつながる。
*   **`devicePixelRatio` が変わったとき**：`watchDevicePixelRatio` の知らせで `requestCursorRefresh()` を呼ぶだけにする。控えた絵は作ったときの `scale` を持ち、使うときに今の `scale` と違えば作り直す。作り直しに失敗したら前の絵を使い、その `scale` では試し直さない。

### 要件2: 絵の無い場面
*   候補の並びは `CursorSpriteRules` の表だけが持ち、REQ の42行の写しを作らない（`CURSORS.md` は発注者が見るための写しで、テストが突き合わせる）。
*   `resolveSceneSpriteCursor(scene, baseCursor, findImage)` が、候補を前から `findImage(ファイル名, 度)` へ渡し、最初に `null` でなかった値を使う。全部 `null`・候補なし・向きが決まらないときは `baseCursor` をそのまま返す（＝1つも置いていないときは今と同じ文字列）。
*   使わない絵：`draw` が無い／`bounds` が読めない（回す2枚は見ない）／描く途中で例外／32×32 の画素の不透明度がすべて0。どれも控えに入れず、ファイル名を1行 `console.warn` に出す（1つのファイルにつき1回）。
*   回す絵は、0° で描けても別の向きで何も描かれないことがありうる（原点から半径16の円の外、四隅だけに描いたとき）。向きごとに作るたびに空の判定をし、空ならその向きは使わず次の候補・今の形へ落とす（カーソルを消さない）。

### 要件3: 向きに合わせて回る絵
*   `resolveCursorSpriteDegrees(scene)`：拡大縮小の場面はハンドル名ごとの度（`e` 0・`se` 45・`s` 90・`sw` 135・`w` 180・`nw` 225・`n` 270・`ne` 315）、回転の場面は `resolveRotationCursorDegrees(corner, angle)`、ほかは 0。知らないハンドル・角は `null`。
*   `RotationRules` の角ごとの向きの表は非公開のまま、`resolveRotationCursorDegrees(corner, angle = 0)`（0〜357 の3の倍数か `null`）を足し、今の `resolveRotationCursor` もこれを使う。`resolveRotationCursor` の戻り値の文字列は変えない。
*   描くときの回転の式は写さず、`RotationRules.toRotationTransform`（回転の変換を組み立てる唯一の箇所）を使う。
*   **いつ作るか**：向きごとに、要るときに作って控える（度 → 絵）。起動時に回転の120枚と拡大縮小の8枚を作らない。回している間に新しく作るのは3°進むごとに多くて1枚で、同じ向きは控えを使う。

### 要件4: 「終える」を出す時
*   `InputTracker` に控え `#hasLeftLastPoint`（最後に点を打った後、クリックすると終える所から一度外れたか）を1つ足す。
*   外れたかの判断と場面への反映は `CursorSceneRules` が持つ：
    *   `resolveHasLeftLastPoint(hasLeftLastPoint, lineClick)`：`lineClick` が `null` なら前の値のまま、`'finish'` 以外なら `true`、`'finish'` なら前の値のまま。
    *   `resolveCreateScene`：`lineClick === 'finish'` のとき、`hasLeftLastPoint` が `true` なら `drawFinish`、そうでなければ `draw`。
*   控えの値の動き：
    | 出来事 | 値 |
    | --- | --- |
    | 描き始めた（`#beginDrawing`。クリックと、押したまま引く操作の両方が通る） | `false` |
    | クリックで点を打って引き続ける（`handleClick` の線の枝で `clickDrawnLine` が真） | `false` |
    | 押したまま引いて点を打った（`#onPenPressEnd` の `result.drawing` が真） | `false` |
    | 押したまま引くのをやめて前の線へ戻った（`#onPenPressCancel` の最後の道筋） | `false` |
    | 最後の点を消して引き続ける（`removeLastLinePoint` の `removeDrawnLinePoint` が真） | `true` |
    | 線を終えた・捨てた（`#resetSnapState`） | `false` |
    | 線を引いている途中に場面を決めるとき（`#resolveCursorScene`） | `resolveHasLeftLastPoint` の結果 |
*   クリックの処理（`clickDrawnLine` へ渡す値）はこの控えを見ない。打った直後のもう1回のクリックは今と同じに終わる。
*   `drawFinish`・`draw` の今の形はどちらも `crosshair` なので、絵を置いていないときの見た目は変わらない。
*   フリーハンドの「閉じる」はコードを変えない（`resolveFreehandEndAction` は `'finish'` を返さないので、控えの影響も受けない）。

### 要件5: ファイル名の一覧
*   `asset/sprite/CURSORS.md` に、描き方の説明と REQ の3つの表（13・3・26行）を載せる。表の1列目は `` `ファイル名` `` の形。
*   `test/core/CursorSpriteRules.list.test.js` が、1列目のファイル名の集まりと `listCursorSpriteNames()` の集まりが同じで、どちらにも重複が無いことを確かめる。

### 要件6: 変えないこと（確認）
*   `CursorShapeRules` の表の値、押下・クリック・ドラッグの処理、`VectorModel`・`HistoryManager`・`js/io/`・`js/edit/`・`js/shapes/` は変えない。`asset/sprite/` の今あるファイルは変えない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（規則の新規2本と、今ある規則・`InputTracker` の変更）、`./js/wiring/`（新規2本と `ToolIconWiring`）、`./js/main.js`（生成・注入）、`./asset/sprite/`（`CURSORS.md`）、`./test/core/`、`./PROJECT_ARCHITECTURE.md`（最終タスクだけ）
*   **関連する論理クラス**: `CursorSpriteRules`・`CursorSpriteImageRules`・`SpriteModuleWiring`・`CursorSpriteWiring`（新規）、`CursorSceneRules`・`RotationRules`・`SpriteIconRules`・`ToolIconWiring`・`InputTracker`（変更）、`CursorShapeRules`・`ToolRules`（コメントだけ変更）。読むだけ：`ScaleHandleRules`・`PointerRefreshScheduler`・`EndpointSnapper`

### 参照する責務
*   **層の地図**：
    *   `core/`：横断的な処理・状態を持たない規則の関数など。規則が import するのは `InputModes` の値・`ShapeFactory` か、ほかの規則のファイルだけ。規則どうしは一方向（使われる側が使う側を import しない）。`ShapeFactory` を import してよい規則は `ToolRules`・`OptionBarGroupRules`・`ItemAttributeRules` だけなので、新しい規則からは import しない。
    *   `wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たず、`core/` の規則・`asset/sprite/` のスプライトの描画・注入された関数へ渡すだけ。`wiring/` どうしの import は不可（許された1組を除く）。
    *   `asset/sprite/`：スプライトJSの置き場。書き出しが作った生成物で、手で書き換えない。JS からは `.md` を読まない。
    *   `main.js`：生成・注入だけ。判定を持たない。
*   **責務の持ち主**：
    *   カーソルの場面の判定 → `CursorSceneRules.resolveCursorScene` だけ。
    *   場面からカーソルの形への表 → `CursorShapeRules.resolveSceneCursor` だけ（ハンドルの向きの矢印は `ScaleHandleRules`、回転の絵は `RotationRules`）。
    *   ボタンとアイコンのファイル名の対応 → `index.html` の `data-sprite-icon` だけ。
*   **ファイルの先頭の責務定義**：
    *   `CursorSceneRules`：場面を、渡された照会の結果から1つ決める規則。形を持たない。import は `InputModes.js` のみ。
    *   `RotationRules`：回転の範囲の当たり・回転のカーソルの絵と向き・回した角度・回転の変換の規則。
    *   `SpriteIconRules`：アイコンのスプライトJSのファイル名の形・描ける形か・`<canvas>` の大きさと倍率・`devicePixelRatio` の変化を知る問い合わせ（状態・DOMを持たない）。
    *   `ToolIconWiring`：`data-sprite-icon` を持つボタンへスプライトを描いた `<canvas>` を入れ、`devicePixelRatio` が変わったら描き直す配線。
    *   `InputTracker`：入力の解釈と Model への反映、入力状態に応じたカーソルのキャンバスへの適用（形の判定は規則へ渡すだけ）。
    *   `PointerRefreshScheduler`：判定し直しの要求を、次の描画フレームの1回にまとめる。
*   **テスト**：`node:test`・`node:assert/strict` だけを使う（`node:fs` は一覧の突き合わせのテストだけ）。先頭に責務の JSDoc、補助関数にも JSDoc。`js/wiring/`・`InputTracker`・`main.js` にはテストを置かない。テストのためにソースを変えない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章の構成図の `asset/sprite/`：「ボタンのアイコンとカーソルの絵のスプライトJSの置き場（対応は2章の責務の持ち主の行）」にする。
*   1章の動的 import の項（今は「`wiring/ToolIconWiring` は…」）：読みにいくのは `wiring/SpriteModuleWiring` で、名前はボタンの `data-sprite-icon` の値と `CursorSpriteRules` のファイル名、と直す。
*   2章に1行足す：場面からカーソルの絵のファイル名・落ちる順・絵の向き → `js/core/CursorSpriteRules.js` だけ（`asset/sprite/CURSORS.md` はその写しで、`test/core/CursorSpriteRules.list.test.js` が突き合わせる。回転の絵の向きは `RotationRules` が求める）。
*   2章の「場面からカーソルの形への表」の行：絵が無いときの形と、絵の後ろに付ける予備の形であることが分かるように直す。
*   3章の「複数のファイルに書き足す手順」に行き先を足す：カーソルの場面・絵の追加 → `js/core/CursorSceneRules.js` の `CURSOR_SCENE` の JSDoc。
*   3章の自動テストの `node:fs` の例外に `test/core/CursorSpriteRules.list.test.js` を足す。
*   3章の「アイコンの絵」の項：同じ置き場にカーソルの絵も置くこと、描き方と一覧は `CURSORS.md`、配線は `CursorSpriteWiring`、読み込みは `SpriteModuleWiring` であることを足し、「2本」がアイコンの話だと分かるように直す。

## 3. タスクリスト
共通：どのタスクも、終わりに `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）を通し、JSDoc の記載漏れが無いことを確かめ、4章の自分の欄を書き、開発資料に影響が出るときは2章の「更新予定」へ追記する（資料本体は直さない）。

*   [x] タスク1: 「終える」の場面を、最後の点から離れて戻ったときだけにする
    *   **監査** : あり（場面の判定の変更と、`InputTracker` の新しい控え）
    *   **対象ファイル** :
        *   `./js/core/CursorSceneRules.js` : 更新
        *   `./js/core/InputTracker.js` : 更新
        *   `./test/core/CursorSceneRules.test.js` : 更新
    *   **作業内容** :
        *   `CursorSceneInput` に `hasLeftLastPoint`（boolean）を足し、`resolveHasLeftLastPoint` を export し、`resolveCreateScene` の `'finish'` の枝を変える（2章の要件4）。
        *   `InputTracker` に `#hasLeftLastPoint` を足し、2章の表のとおりに書く。`#resolveCursorScene` は線を引いている途中の枝で `lineClick` を求めた直後に `resolveHasLeftLastPoint` で更新し、規則へ渡す。`'finish'` の文字列は `InputTracker` に書かない。
        *   JSDoc：場面を押したら起きることと一致させる決まりの、ただ1つの例外であることと理由を `resolveCursorScene` と `resolveCreateScene` に書く。`#hasLeftLastPoint`（意味・書く所・クリックの処理は見ないこと）・`#resolveCursorScene`（この控えを更新すること）・`#resetSnapState`・`removeLastLinePoint`・`#beginDrawing`・`#onPenPressEnd`・`#onPenPressCancel`・`handleClick` の JSDoc も今の動きに合わせる。
        *   テスト：`makeInput` に `hasLeftLastPoint: false` を足し、`'finish'` は `true` で `drawFinish`・`false` で `draw`、`'close'`・`'join'`・`'addPoint'` はどちらの値でも変わらないこと、`resolveHasLeftLastPoint` の全部の組を確かめる。
*   [x] タスク2: 今ある規則に、カーソルの絵と共用する口を足す
    *   **監査** : あり（今ある関数の中身の組み替え。戻り値が変わらないことを見る）
    *   **対象ファイル** :
        *   `./js/core/RotationRules.js` : 更新
        *   `./js/core/SpriteIconRules.js` : 更新
        *   `./test/core/RotationRules.test.js` : 更新
        *   `./test/core/SpriteIconRules.test.js` : 更新
    *   **作業内容** :
        *   `RotationRules`：`resolveRotationCursorDegrees(corner, angle = 0)` を export する。3°刻みの丸め・有限でない `angle` は0・負や1周を超える角度のそろえ方は今の `resolveRotationCursor` のまま移す。`resolveRotationCursor` はその度から値を引く形にし、`ROTATION_CURSORS` は度の刻み番号（0〜119）で引く1本の配列にしてよい（角ごとの表と同じ文字列になる）。
        *   `SpriteIconRules`：`computeSpriteCanvasLayout(cssSize, devicePixelRatio)`（`{ cssSize, pixelSize, scale }`）を export し、`computeSpriteIconCanvasLayout` はそれに `SPRITE_ICON_SIZE` を渡すだけにする。先頭の責務定義を、アイコンとカーソルの絵のスプライトJSに共通の規則であることに合わせて直す（3行以内）。
        *   テスト：今あるテストは変えずに通す。足すのは、度の値（4つの角・角度の足し算・丸め・負・1周超え・知らない名前は `null`）と、`resolveRotationCursor` の絵の `rotate(…)` の度が `resolveRotationCursorDegrees` と同じこと、一辺32の画素数と倍率（dpr 1・1.1・1.25・2・不正な値）。
*   [x] タスク3: スプライトの読み込みと解像度の購読を、共用のファイルへ移す
    *   **監査** : あり（ファイルをまたぐ移動。アイコンのふるまいが変わらないことを見る）
    *   **対象ファイル** :
        *   `./js/wiring/SpriteModuleWiring.js` : 新規
        *   `./js/wiring/ToolIconWiring.js` : 更新
        *   `./js/main.js` : 更新（import と `drawToolIcons` の呼び出し、その近くのコメントだけ）
    *   **作業内容** :
        *   `SpriteModuleWiring`：置き場のフォルダの定数・動的 `import()`・購読を `ToolIconWiring` から移す。export は2つ。
            *   `loadSpriteModule(name)`：`asset/sprite/<name>.js` を動的 `import()` し、モジュールの名前空間を返す。読めなければ `null`（知らせない）。`name` は `isSpriteIconFileName` を満たす値であることを呼ぶ側の約束として JSDoc に書く。
            *   `watchDevicePixelRatio(onChange)`：今の `watchDevicePixelRatio` と同じ手順（変わったら `onChange()` を呼び、新しい値で購読し直す。`matchMedia` が無ければ購読しない）。呼ぶたびに独立した購読になる。
        *   `ToolIconWiring`：`drawToolIcons({ loadSpriteModule, watchDevicePixelRatio })` にし、読み込みと購読は受け取った関数を使う。描ける形かの判定（`pickDrawableSprite`）・警告の文・描き方・描き直しの失敗の扱いは変えない。
        *   `main.js`：2つの関数を import して渡す。
*   [x] タスク4: 場面からカーソルの絵への規則と、ファイル名の一覧 `CURSORS.md` を作る
    *   **監査** : あり（新しい規則。落ちる順の全部の組）
    *   **対象ファイル** :
        *   `./js/core/CursorSpriteRules.js` : 新規
        *   `./asset/sprite/CURSORS.md` : 新規
        *   `./test/core/CursorSpriteRules.test.js` : 新規
        *   `./test/core/CursorSpriteRules.list.test.js` : 新規
        *   `./js/core/CursorSceneRules.js` : 更新（`CURSOR_SCENE` の JSDoc だけ）
        *   `./js/core/CursorShapeRules.js` : 更新（`SCENE_CURSORS` の JSDoc だけ）
        *   `./js/core/ToolRules.js` : 更新（先頭の「新しいツールの足し方」のコメントだけ）
    *   **作業内容** :
        *   `CursorSpriteRules`（import は `CursorSceneRules` の `CURSOR_SCENE`・`ScaleHandleRules` の `SCALE_HANDLE_NAMES`・`RotationRules` の `resolveRotationCursorDegrees` だけ）：
            *   表A：`draw*` と `unknown` を除く場面 → 候補のファイル名の並び（REQ の表と「無いとき」の欄のとおり。ツールの絵へ落とさない場面は REQ の【前提】のとおり）。
            *   表B：作るツールの識別子（`pen`・`freehand`・`curve`・`arc`・`rect`・`circle`）→ `draw*` の場面 → 候補の並び。REQ の表にある組だけを持つ。識別子はファイル名の一部として書き、図形種別の意味は解釈しない。
            *   `listSceneCursorSprites(scene)`：候補の並び（凍結した配列）。一覧に無い組・`unknown`・`null`・知らない名前は空の配列。`Object.hasOwn` で引き、`toString` などを拾わない。
            *   `listCursorSpriteNames()`：2つの表に出てくるファイル名を重複なく集めた一覧。
            *   `isTurnedCursorSprite(name)`：`cursor-scale`・`cursor-rotate` か。
            *   `resolveCursorSpriteDegrees(scene)`（2章の要件3）。
            *   `resolveSceneSpriteCursor(scene, baseCursor, findImage)`（2章の要件2）。絵の値の後ろに `, ${baseCursor}` を付ける。
        *   `CURSORS.md`：REQ の「`CURSORS.md` の描き方に書くこと」の全部と3つの表。足すときに直す所の説明も書く。文体・表の形は `ICONS.md` に合わせる。
        *   手順のコメント：`CURSOR_SCENE` の JSDoc に、場面を足すときに直す所の全部（本一覧・`CursorShapeRules` の表・`CursorSpriteRules` の表・絵を足すなら `CURSORS.md`）を書く。`SCENE_CURSORS` の JSDoc はそこを指す。`ToolRules` の足し方には、`CursorSpriteRules` の表と `CURSORS.md` へ足すことを加える。
        *   テスト（規則）：すべての `CURSOR_SCENE` の値（作るツールは `TOOL_IDS` の図形のツールごと）の候補の並びを、テストに書いた期待の表と比べる。表Bのツールが `TOOL_IDS` の図形のツールと過不足なく同じこと。`findImage` がいつも `null` なら、全部の場面で `resolveSceneCursor(scene)` の値がそのまま返ること。ツールの絵だけ・場面の絵もあるときの選ばれ方。8つのハンドルと4つの角・回している角度の度。知らないハンドル・角は `baseCursor`。
        *   テスト（一覧）：`SpriteIconRules.list.test.js` を手本に、2章の要件5の突き合わせと、どの名前も `isSpriteIconFileName` を満たすこと。
*   [x] タスク5: カーソルの絵の切り取りと `cursor` の値の規則を作る
    *   **監査** : あり（新しい計算）
    *   **対象ファイル** :
        *   `./js/core/CursorSpriteImageRules.js` : 新規
        *   `./test/core/CursorSpriteImageRules.test.js` : 新規
    *   **作業内容** :
        *   import は `RotationRules` の `toRotationTransform` だけ。export：
            *   `CURSOR_SPRITE_SIZE = 32`。
            *   `resolveCursorSpriteFrame(bounds, turned)`：`{ left, top, hotspot: { x, y } }`。`turned` が偽で、`bounds` が4つの有限の数を持ち `min <= max` の形でなければ `null`。
            *   `computeCursorSpriteTransform(frame, degrees, scale)`：`ctx.setTransform` へ渡す6つの値 `{ a, b, c, d, e, f }`。原点の周りに `degrees` だけ時計回りに回し、`(left, top)` を引き、`scale` を掛ける。
            *   `hasVisiblePixel(data)`：RGBA の並びに、不透明度が0でない画素が1つでもあるか。
            *   `toCursorImageValue({ dataUrl, hotspot, scale, imageSetName })`（2章の要件1）。
            *   `resolveImageSetName(supportsCursor)`：`(値) => boolean` の照会へ、確かめ用の値を `image-set`・`-webkit-image-set` の順に渡し、先に通った名前を返す。どちらも通らなければ `null`。確かめ用の値は `…, auto` のように予備のキーワードまで付けた `cursor` の値全体にし、その理由を JSDoc に書く（2章の要件1）。
        *   テスト：REQ の例（矢印の先を原点・十字の中心を原点）、小数・-31 より左・原点より右から始まる外枠、`bounds` が `null`・数でない、回す絵は `bounds` によらないこと。変換で原点が押す点×倍率に写ること（0°・45°・90°・315° と倍率1・2）、90° で右が下へ向くこと。空・1画素だけの判定。等倍・2倍・小数の倍率の文字列。`image-set` の名前の3通りと、照会へ渡る値がどれも予備のキーワード（`, auto`）で終わること。
*   [x] タスク6: カーソルの絵を読み込んで描き、控える配線を作る
    *   **監査** : あり（新しい仕組み）
    *   **対象ファイル** :
        *   `./js/wiring/CursorSpriteWiring.js` : 新規
    *   **作業内容** :
        *   `class CursorSpriteWiring`。import は `core/` の `CursorSpriteRules`・`CursorSpriteImageRules`・`SpriteIconRules` だけ。
            *   コンストラクタ `({ loadSpriteModule, watchDevicePixelRatio, requestCursorRefresh })`：受け取った関数を控え、`CSS.supports` があれば `resolveImageSetName` で書き方を決める。読み込みは始めない。
            *   `load()`：起動時に1回だけ呼ぶ。42個を並行して読みにいき、`watchDevicePixelRatio(() => requestCursorRefresh())` を1回呼ぶ。
            *   `resolveCursor(scene, baseCursor)`：`resolveSceneSpriteCursor` へ、控えから絵を引く関数を渡すだけ。読み込みの前・途中でも呼んでよい（控えが無ければ `baseCursor`）。
            *   控え：ファイル名 → `{ sprite, frame, images }`。`images` は 度 → `{ scale, value }`。
            *   1つの読み込み：`loadSpriteModule` → `pickDrawableSprite` → `resolveCursorSpriteFrame(sprite.bounds, isTurnedCursorSprite(name))` → 0° の絵を1枚作れたら控えに入れて `requestCursorRefresh()`。途中で使えないと分かったら `console.warn` を1行出して控えに入れない。
            *   絵を引く：今の `scale` の控えがあればそれ。無ければ作る。作れない（例外・空）ときは `console.warn`（そのファイルでまだ出していないときだけ）を出し、前の `scale` の絵があればそれ、無ければ `null` を、今の `scale` の結果として控える。
            *   絵を作る：DOM に入れない `<canvas>`（`pixelSize` の正方形）→ `setTransform` → `sprite.draw(ctx)` → `getImageData` で空の判定 → `toDataURL('image/png')` → `toCursorImageValue`。空の判定の前に `draw` が変えた変換に左右されないこと（`getImageData` は画素の座標なので影響を受けない）。
        *   この時点ではどこからも使われない（タスク7でつなぐ）。
*   [x] タスク7: `InputTracker` と `main.js` につなぐ
    *   **監査** : あり（ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` : 更新
        *   `./js/main.js` : 更新
    *   **作業内容** :
        *   `InputTracker`：`InputAssist` に `resolveCursorValue(scene, baseCursor) => string` を足す（既定は `baseCursor` をそのまま返す）。直す所は、`InputAssist` の typedef・`NO_INPUT_ASSIST` とその JSDoc・コンストラクタの `@param inputAssist` の項目の列挙と省略時の説明・`this.#inputAssist` の組み立て。typedef には、コンストラクタの中の `#updateCursor()` からも呼ばれることを書く。
        *   `#updateCursor`：`resolveSceneCursor(scene)` の値を `resolveCursorValue` へ渡し、戻り値を今と同じく `#appliedCursor` と比べて当てる。`#updateCursor`・クラスの JSDoc のカーソルの説明を合わせる。
        *   `main.js`：`pointerRefreshScheduler` の後・`InputTracker` の前で `CursorSpriteWiring` を生成し（コンストラクタから呼ばれるため）、`resolveCursorValue: (scene, baseCursor) => cursorSpriteWiring.resolveCursor(scene, baseCursor)` を注入する。`drawToolIcons(…)` の次の行で `cursorSpriteWiring.load()` を呼ぶ。順番の理由をコメントに書く。
*   [x] タスク8: 開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する（固定タスク）
    *   **監査** : なし（資料の反映だけ）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新
    *   **作業内容** :
        *   2章の「更新予定」と、各タスクで追記した分を確かめ、資料の記載基準（今の形だけを書く・経緯を書かない・ソースにあることを書かない）に従って反映する。`import-rules` の表は変えない見込み。
        *   反映の後も `node tools/check-rules.js` が終了コード0であることを確かめる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 「終える」の場面を、最後の点から離れて戻ったときだけにする
*   **作業内容** :
    *   `CursorSceneRules.js`：`CursorSceneInput` に `hasLeftLastPoint` を足し、`resolveHasLeftLastPoint` を export、`resolveCreateScene` の `'finish'` は `hasLeftLastPoint` が真のときだけ `drawFinish`（偽は `draw`）。例外であることと理由を `resolveCreateScene`・`resolveCursorScene` の JSDoc に記載。
    *   `InputTracker.js`：`#hasLeftLastPoint` を足し、要件4の表のとおり `#beginDrawing`・`handleClick`（線の枝で点を打った）・`#onPenPressEnd`（`drawing` 真）・`#onPenPressCancel`（前の線へ戻る道筋）・`#resetSnapState` で false、`removeLastLinePoint`（引き続ける）で true。`#resolveCursorScene` は線を引いている途中の枝で `resolveHasLeftLastPoint` で更新して規則へ渡す。関連メソッドの JSDoc も更新。`'finish'` の文字列は `InputTracker` に書いていない。
    *   `CursorSceneRules.test.js`：`makeInput` に `hasLeftLastPoint: false`、`finish` の真偽、`close`・`join`・`addPoint` の不変、`resolveHasLeftLastPoint` の全組を追加。
    *   `node --test` は 6872 件 `fail 0`、`node tools/check-rules.js` は違反0件。

### タスク2: 今ある規則に、カーソルの絵と共用する口を足す
*   **作業内容** :
    *   `RotationRules.js`：`resolveRotationCursorDegrees(corner, angle = 0)` を export（3°刻みの丸め・有限でない angle は0・負/1周超えのそろえ方は従来のまま）。`ROTATION_CURSORS` を度の刻み番号（0〜119）で引く1本の配列にし、`resolveRotationCursor` は度から値を引く形にした（戻り値の文字列は同じ）。
    *   `SpriteIconRules.js`：`computeSpriteCanvasLayout(cssSize, devicePixelRatio)` を export。`computeSpriteIconCanvasLayout` は `SPRITE_ICON_SIZE` を渡すだけ。先頭の責務定義をアイコンとカーソルの絵の共通の規則に直した。
    *   テスト：`RotationRules.test.js` に度の値・`rotate(…)` の度との一致、`SpriteIconRules.test.js` に一辺32の画素数と倍率・不正値・アイコン用との一致を追加（既存テストは無変更で通過）。
    *   `node --test` は 6881 件 `fail 0`、`node tools/check-rules.js` は違反0件。

### タスク3: スプライトの読み込みと解像度の購読を、共用のファイルへ移す
*   **作業内容** :
    *   `SpriteModuleWiring.js`（新規）：置き場のフォルダ定数・動的 `import()`・購読を移した。export は `loadSpriteModule(name)`（読めなければ `null`）と `watchDevicePixelRatio(onChange)`（呼ぶたびに独立した購読）。
    *   `ToolIconWiring.js`：`drawToolIcons({ loadSpriteModule, watchDevicePixelRatio })` にし、読み込みと購読は受け取った関数を使う。描ける形の判定・警告の文・描き方・描き直しの失敗の扱いは無変更。
    *   `main.js`：2つの関数を import して渡し、近くのコメントを直した。
    *   `node --test` は 6881 件 `fail 0`、`node tools/check-rules.js` は違反0件。

### タスク4: 場面からカーソルの絵への規則と、ファイル名の一覧 `CURSORS.md` を作る
*   **作業内容** :
    *   `CursorSpriteRules.js`（新規）：表A（作る場面以外）・表B（図形のツール → 作る場面 → 候補）を凍結して持ち、`listSceneCursorSprites`・`listCursorSpriteNames`（42個）・`isTurnedCursorSprite`・`resolveCursorSpriteDegrees`・`resolveSceneSpriteCursor` を export。`Object.hasOwn` で引く。向きを回す絵で度が決まらないときは候補を引かず `baseCursor`。
    *   `CURSORS.md`（新規）：描き方と3つの表（13・3・26行）。表の1列目は `` `ファイル名` ``。
    *   `CursorSceneRules.js`（`CURSOR_SCENE` の JSDoc）・`CursorShapeRules.js`（`SCENE_CURSORS` の JSDoc）・`ToolRules.js`（先頭の足し方）に、足す所の手順をコメントで追記。
    *   テスト：`CursorSpriteRules.test.js`（全場面×図形のツールの候補、度、選ばれ方、全部 `null` で今の形のまま）と `CursorSpriteRules.list.test.js`（`CURSORS.md` との突き合わせ・重複・`isSpriteIconFileName`）を追加。
    *   `node --test` は 6912 件 `fail 0`、`node tools/check-rules.js` は違反0件。

### タスク5: カーソルの絵の切り取りと `cursor` の値の規則を作る
*   **作業内容** :
    *   `CursorSpriteImageRules.js`（新規。import は `RotationRules` の `toRotationTransform` だけ）：`CURSOR_SPRITE_SIZE`・`resolveCursorSpriteFrame`・`computeCursorSpriteTransform`（`toRotationTransform` で回し、`(left, top)` を引いて `scale` を掛ける。`-0` は0）・`hasVisiblePixel`・`toCursorImageValue`・`resolveImageSetName`（確かめ用の値は `…, auto` つき。理由は JSDoc）を export。
    *   `toCursorImageValue` は、`scale` が1のほか `imageSetName` が `null` のときも `url(…) x y` を返す（名前が無いときに `null(` を書かないため）。
    *   `CursorSpriteImageRules.test.js`（新規）：計画のとおりの項目を確認。
    *   `node --test` は 6935 件 `fail 0`、`node tools/check-rules.js` は違反0件。

### タスク6: カーソルの絵を読み込んで描き、控える配線を作る
*   **作業内容** :
    *   `js/wiring/CursorSpriteWiring.js`（新規。import は `core/` の `CursorSpriteRules`・`CursorSpriteImageRules`・`SpriteIconRules` だけ）：`class CursorSpriteWiring`。コンストラクタ・`load()`・`resolveCursor(scene, baseCursor)`、控え（ファイル名 → `{ sprite, frame, images }`、`images` は 度 → `{ scale, value }`）を計画どおりに実装。読み込みは `loadSpriteModule` → `pickDrawableSprite` → `resolveCursorSpriteFrame` → 0° を1枚作れたら控えて `requestCursorRefresh()`。使えないときは `console.warn` を1ファイル1回。作れない向きは前の `scale` の絵か `null` を今の `scale` の結果として控える。この時点ではどこからも使われない。
    *   `node --test`・`node tools/check-rules.js` は、`node --test` 6935 件 `fail 0`、`node tools/check-rules.js` 違反0件。開発資料への影響は2章の更新予定のとおりで、追記なし。回す絵の空判定は向きごとの作成時に行い、`image-set` が使えない書き方のときは `devicePixelRatio` を1とみなして等倍で作る。`computeSpriteCanvasLayout` の戻り値を返す `#currentLayout()` を1つ置き、呼び出し側が1回求めた `layout` を `#createImageValue(entry, degrees, layout)` へ渡す（`scale` と `pixelSize` が同じ1回の計算から来る）。使っていない import（`resolveCursorSpriteDegrees`）は外した。

### タスク7: `InputTracker` と `main.js` につなぐ
*   **作業内容** :
    *   `InputTracker.js`：`InputAssist` に `resolveCursorValue(scene, baseCursor)` を足した（typedef に、コンストラクタ内の `#updateCursor()` からも呼ばれることを記載）。`NO_INPUT_ASSIST` の既定は `baseCursor` をそのまま返す。コンストラクタの `@param inputAssist` の列挙・省略時の説明、`NO_INPUT_ASSIST` の JSDoc、`this.#inputAssist` の組み立てを直した。`#updateCursor` は `resolveCursorValue(scene, resolveSceneCursor(scene))` の戻り値を `#appliedCursor` と比べて当てる。`#updateCursor`・クラスの JSDoc のカーソルの説明も合わせた。
    *   `main.js`：`CursorSpriteWiring` を import。`pointerRefreshScheduler` の後・`InputTracker` の前で生成し（`requestCursorRefresh` は `pointerRefreshScheduler.request()`）、`resolveCursorValue` を注入。`drawToolIcons(…)` の次の行で `cursorSpriteWiring.load()` を呼ぶ。順番の理由をコメントに書いた。
    *   `node --test` は 6935 件 `fail 0`、`node tools/check-rules.js` は違反0件。開発資料への影響は2章の更新予定のとおりで、追記なし。

### タスク8: 開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` を、2章の更新予定の7項目のとおり反映した：1章の `asset/sprite/` の説明、1章の動的 import の項（`SpriteModuleWiring`・ボタンの `data-sprite-icon` の値と `CursorSpriteRules` のファイル名）、2章の「場面からカーソルの形への表」の行（絵が無いときの形・予備の形）と新しい行（場面からカーソルの絵のファイル名・落ちる順・絵の向き）、3章の書き足す手順にカーソルの場面・絵の追加（`CURSOR_SCENE` の JSDoc）、3章の `node:fs` の例外に `CursorSpriteRules.list.test.js`、3章「アイコンとカーソルの絵」の項（`CURSORS.md` への1文。「2本」はアイコンの話と分かるようにした）。`import-rules` の表は変えていない。
    *   `node tools/check-rules.js` は終了コード0。
    *   通しの監査の後の修正：3章「アイコンとカーソルの絵」の項から、1章と重複する文・各ファイル先頭の責務と同じ内容（`CursorSpriteWiring`・`CursorSpriteImageRules`・`SpriteModuleWiring` の句）を消した。`CursorSpriteRules.js` の表Bの JSDoc を「`asset/sprite/CURSORS.md` の表にある組だけを持ち、」に直した（動きは変えていない）。

### テストプレイ
*   2026-12-15、発注者がテストプレイを行い、OKの回答（テストプレイ後の修正なし）。

## 5. 懸念事項・要確認ポイント
*   **計画の時点の検査**：コードを変える前の `node --test` は 6868 件すべて合格、`node tools/check-rules.js` は違反0件。
*   **【関係する範囲】の外で読んだもの**：
    *   `js/edit/EndpointSnapper.js` の `findDrawSnap`・`findDrawStartSnap`・`#toExtendingSnap`・`#toUsableSnap`・`finishDrawnLinePress`・`cancelDrawnLinePress`：一覧に無い組が実際に出るかと、点を打った直後の線の状態を確かめるため。
    *   `js/core/PointerRefreshScheduler.js`：読めた直後の判定し直しに使えるかを確かめるため。
    *   `js/core/SpriteFitRules.js` の先頭と、`asset/sprite/tool-select.js` の `drawWithOpacity`：前者は共用の候補か、後者は回した変換の下でも不透明度つきの絵が正しく描けるかを見るため（今の変換を読んで範囲を求めるので描ける）。
*   **一覧に無い組**：弧・矩形・円の「描き足し」、曲線ツール・フリーハンドの「点の切り替え」は、ソースを読んだ範囲では起きない（弧・矩形・円は結合する吸い付きを返さず、点の切り替えはペンの `Alt` だけ）。REQ のとおり、もし起きても今の形のままにする。
*   **`image-set` の見え方は自動テストで確かめられない**：`cursor` での `image-set` の受け付けと大きさはブラウザによる。テストプレイの 11・12 で、高解像度のディスプレイで大きさが 32×32 のままか、ぼやけないかを見てほしい。ブラウザの表示の拡大（`Ctrl`＋ホイールなど）でカーソルの大きさがどう変わるかはブラウザの決まりに任せる。
*   **回している間のちらつき**：初めて使う向きの絵は、その時に作って当てる。ブラウザが絵を用意する間に予備（今の回転の絵）が一瞬見える可能性がある。テストプレイの 7 で見てほしい。見えるときは、回し始めに全部の向きを作る形へ変えられる（直すのは `CursorSpriteWiring` だけ）。
*   **回す2枚を円の外に描いたとき**：原点から半径16の円の外は、向きによって欠ける。ある向きで何も残らないときは、その向きだけ今の形になる（カーソルは消えない）。`CURSORS.md` に描く範囲を書く。
*   **タスク1の注意点**：`#hasLeftLastPoint` の更新は `#resolveCursorScene` の線を引いている枝（`#isDrawingLine`）だけで、フリーハンドの枝では更新しない。`#beginPenPress` も `#resolveCursorScene` を通るので、押下のたびに更新が1回走る（値は変わらない扱いで問題なし）。開発資料への影響は無し（更新予定の追記なし）。
*   **タスク4の注意点**：`resolveSceneSpriteCursor` は `findImage` が `null` 以外を返せばその値を使う（`undefined` は使えない値として扱わない。呼ぶ側は `null` を返す約束）。`CURSORS.md` の描き方の「原点は必ず 32×32 の中に入る」の説明は、切り取りの式（タスク5）と合わせて見直してよい。開発資料への影響は2章の更新予定のとおりで、追記なし。
*   **「終える」のテストプレイ**：REQ の 4 のほか、点を押したまま引いてヒゲを出した直後と、`Shift`・スナップの刻みで付いてくる線の先が最後の点に重なったままの間も、ペンの絵のままかを見てほしい。
*   **タスク5の注意点**：`CURSORS.md` の描き方「原点は必ず 32×32 の中に入る」は切り取りの式（`floor(min)` を -31〜0 に収める）と合っているので直さなくてよい。開発資料への影響は2章の更新予定のとおりで、追記なし。
