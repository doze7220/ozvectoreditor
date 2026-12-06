# RES: 作業計画・作業レポート (Phase 15-02) : 線の位置（内側・中央・外側）
* 参照元REQ: `./_log/req/261204_2152_REQ_Phase15-02_Stroke_Position.md`

## 1. 作業目的
閉じた図形（四角・円・閉じたパス）の線を、輪郭の内側・中央・外側のどこに引くか選べるようにする。オプションバーのスタイルのまとまりの太さの欄の右に「線の設定」のボタンを置き、押すとすぐ下に開く小パネルの「線の位置」の3つのボタンで、選んでいる閉じた図形（選んでいなければ直前に使った値）の線の位置を変える。

線は画像にせずベクターで描く（内側＝輪郭の内側だけに描く`clip`をして倍の太さの線、外側＝輪郭の外側だけに描く`clip`をして倍の太さの線）。エディタの図形の`draw`・複合パスの描画（`core/CompoundPathRenderer.js`）・書き出したJSの`draw`（`io/CodeExporter.js`の`DRAW_SOURCE`）の命令をそろえ、一致テストで確かめる。線を含む外枠は、内側なら形の範囲のまま、中央なら太さの半分、外側なら太さの全部だけ広げる（求め方は今の`SpriteSerializer`の1か所のまま）。

線の位置は図形の公開プロパティ`strokePosition`（`'inside'`・`'center'`・`'outside'`。線の位置を選べない開いた線は`null`）で持つ。「線の位置を選べるか（閉じた図形か）」を値に表すのは`shapes/StrokePosition.js`の`resolveStrokePosition`の1か所だけにし、ほかは図形の`strokePosition`が文字列かを読む。作業データの版と書き出し形式の版を5から6へ上げ、版5以前は開くとすべて中央（今と同じ見た目）になる。直前に使った値の初期は内側（保存しない）。

## 2. アーキテクチャ設計

### 線の位置の値が通る道筋の表（最初に決める表）
「受け継ぐ」＝元の図形の値のまま／「中央」＝中央（開いた線は`null`＝選べない＝中央に描く）／「直前に使った値」＝`VectorModel`の`NewShapeStyle.strokePosition`（線の位置を選べる図形だけに当たる）。3つのどれにも当てはまらない行（値を変えない・発注者が選んだ値にする・表示するだけ）は、「扱い」の欄にその理由を書く。

| 道筋 | ファイル | 扱い | 中身 |
|---|---|---|---|
| 図形の値の決め方 | `shapes/StrokePosition.js`（新規）`resolveStrokePosition(fillable, value)` | 受け継ぐ（渡された値のまま。開いた線は中央） | 塗れる形（`isFillable()`が真）なら受理する値（3つのどれか。それ以外は`'center'`）、塗れない形なら`null`。全5クラスのコンストラクタがこれで`this.strokePosition`を決める（唯一の箇所） |
| 図形データ`toJSON` | `Rect`・`Ellipse`・`Path`（`Line`・`Curve`は書かない） | 受け継ぐ | `'inside'`・`'outside'`のときだけ`strokeWidth`の直後・`fillColor`の前に`strokePosition`を書く（中央・開いた線は書かない） |
| 図形データ`fromJSON`・検証 | 5クラス・`ShapeDataValidation` | 受け継ぐ（開いた線は中央） | キーが無ければ`'center'`。`'inside'`・`'center'`・`'outside'`以外（`null`を含む）はエラー。値はコンストラクタへ渡し、開いた線では`null`になる |
| 図形の`draw` | `Rect`・`Ellipse`・`Path`（`Line`・`Curve`は今のまま中央） | 受け継ぐ | 線の部分を`StrokePosition.strokeCurrentPath`で描く（中央は今と同じ命令） |
| `toDrawElement` | `Rect`・`Ellipse`・`Path` | 受け継ぐ | `toJSON`と同じ規則でキーを書く |
| 変形`createTransformed`（移動・拡大縮小・回転・反転・位置と大きさの欄・整列） | 5クラス | 受け継ぐ | 自身の`strokePosition`をコンストラクタへ渡す |
| 平行移動`translate`・頂点の移動`setVertex` | 5クラス | 受け継ぐ | 同じインスタンス（変えない） |
| 複製・コピーと貼り付け・取り消しとやり直し・キャンバスの切り替え | `toJSON`・`fromJSON`を通る | 受け継ぐ | 変更なし（往復で保たれる） |
| 結合（2本）`buildJoinedPath`・`buildJoinedPathAt`・`assembleOpenPath` | `PathJoinRules` | 中央 | 結果は開いた線。`strokePosition`を渡さない（今のまま） |
| 閉じる（開いたパス1本・弧1本）`buildClosedPath` | `PathJoinRules` | 中央 | 元は開いた線。渡さない（今のまま。既定の`'center'`）。見た目が変わらない |
| 描き足し・つながり・既存の線を閉じること（`plan*`・`extendWithPoints`・`buildLineOrPath`） | `PathJoinRules` | 中央 | 基準の線Aは開いた線。渡さない（今のまま） |
| 作成途中の線の点を打つ・消す（`addDrawnPoint`・`removeLastDrawnPoint`） | `PathJoinRules` | 中央（作成途中は開いた線） | 今のまま。置き換えは`replaceDraft`が直前に使った値を当てる（開いた線には当たらない） |
| 始点に戻って閉じた線（`buildFinishedDrawnLine(…, true)`→`replaceDraft`） | `PathJoinRules`→`VectorModel.replaceDraft` | 直前に使った値 | 組み立ては中央、`replaceDraft`が直前に使った値を当てる |
| 分割・区間の削除（`pieceToPath`） | `PathSplitRules` | 中央 | 結果は開いた線。渡さない（今のまま） |
| 頂点の追加（`planVertexInsertion`の組み立て） | `PathVertexRules` | 受け継ぐ | `source.strokePosition`を渡す。矩形は`outlineSourceOf`で閉じたパスの元になるので、`'rect'`の読み替えに`strokePosition`を写す |
| 頂点の削除（`build`） | `PathVertexRules` | 閉じたまま＝受け継ぐ／開いた線になる＝中央 | `source.strokePosition`を渡す（開いた線はコンストラクタが`null`にする）。曲線の点の削除の直線は中央 |
| 角の切り替え | `PathCornerRules` | 受け継ぐ | `data.strokePosition`を渡す |
| 区間の種類の切り替え | `PathSegmentKindRules` | 受け継ぐ（今の曲線→直線は中央） | `buildCurvedPath`・`buildStraightenedPath`は`data.strokePosition`を渡す。`buildLineFromCurve`は渡さない |
| 新しく描く図形（`startDraft`）・作成途中の置き換え（`replaceDraft`）・直前に使った値の変更中の作成途中の図形 | `VectorModel.#assignShapeStyle` | 直前に使った値 | `strokePosition`は図形の今の値が文字列（選べる図形）のときだけ代入する |
| 複合パスの描画 | `CompoundPathRules`（`style.strokePosition`）・`CompoundPathRenderer` | 一番下の図形の値 | 一番下の図形が開いた線なら`null`＝中央。`clip('evenodd')`で描く |
| 作業データの変換 | `DocumentSerializer` | 受け継ぐ | 図形の要素は`toJSON()`のまま。版6 |
| 版の移行（5→6） | `DocumentSerializer.MIGRATIONS[5]` | 中央 | 図形の要素（フォルダの`children`の中も）から`strokePosition`のキーを除く |
| 書き出しの描画要素 | `SpriteSerializer` | 受け継ぐ／`compoundPath`は一番下の図形の値 | 版6。`compoundPath`の`outlines`からは`strokePosition`も除き、要素に`style.strokePosition`を書く（内側・外側のときだけ） |
| 書き出しの`bounds`（線を含む外枠） | `SpriteSerializer.#computeBounds` | 受け継ぐ（要素の値で広げる） | 線を描く要素は内側0・中央は太さの半分・外側は太さの全部だけ広げる（`computeShapesBounds`経由のステータスバーの大きさ・整列と分布も同じ） |
| 書き出したJSの`draw` | `CodeExporter.DRAW_SOURCE` | 受け継ぐ | 要素の`strokePosition`で描き分ける（`'inside'`・`'outside'`以外は中央） |
| 描画要素からの組み立て | `DrawElementReader` | 受け継ぐ | `'inside'`・`'outside'`なら図形データへ写す（開いた要素はコンストラクタが`null`にする）。`compoundPath`は全輪郭へ要素の値を写す |
| 直前に使った値 | `VectorModel`（持ち主）・`ShapeStyleEditor`（更新はここだけ） | 直前に使った値にする（値の持ち主。初期は内側） | 初期は`'inside'`。保存しない |
| スタイルの反映（オプションバー） | `ShapeStyleEditor.setStrokePosition` | 選んだ値にする（直前に使った値も同じ値にする） | 反映先のうち線の位置を選べる図形と直前に使った値へ。1件の取り消し |
| スポイト | `StylePanelRules.sampleStyleFromShape`・`StyleEyedropper`・`ShapeStyleEditor.applyStyle` | 手本が閉じた図形なら取り込む | 手本の`strokePosition`が文字列のときだけ取り込み、当てる側は選べる図形と直前に使った値。複合パスは`compound.style.strokePosition`（`null`なら当てない） |
| `D`（線を黒・塗りを白） | `RESET_COLORS_STYLE` | 変えない | キーを持たない（今のまま） |
| オプションバーの表示 | `StylePanelRules.buildStylePanelView`→`palette/StrokeSettingsPanel` | 表示だけ（値を変えない） | `strokeOptions.position = {value, disabled}` |
| 当たり判定・ホバー・アウトライン・線を含まない外枠・PNG出力の範囲 | 各図形・`computeShapesGeometryBounds` | 変えない | 輪郭で働く（今のまま） |

### 線の位置の描き方（要件2。3か所でそろえる）
図形1つ（`shapes/StrokePosition.js`の`strokeCurrentPath`。塗りの後、今のパス＝輪郭が組み立て済みの状態で呼ぶ）：
*   中央（`'center'`・`null`・それ以外）：`ctx.strokeStyle = 色` → `ctx.lineWidth = 太さ` → `ctx.stroke()`（今と同じ）。
*   内側：`ctx.save()` → `ctx.clip()`（引数なし＝nonzero。塗りと同じ規則） → `ctx.strokeStyle = 色` → `ctx.lineWidth = 太さ * 2` → `ctx.stroke()` → `ctx.restore()`。
*   外側：`ctx.save()` → `ctx.rect(-E, -E, E * 2, E * 2)`（今のパスに大きな四角のサブパスを足す） → `ctx.clip('evenodd')`（四角の中で輪郭の外側） → `ctx.beginPath()` → 輪郭をもう一度組み立てる（`draw`の最初のパスの命令と同じ。`beginPath`を除く） → `ctx.strokeStyle = 色` → `ctx.lineWidth = 太さ * 2` → `ctx.stroke()` → `ctx.restore()`。`E`は`1e6`（ワールド座標。四角は線で描かないので見えない）。
*   線は`stroke()`1回なので、半透明の線でも重なって濃くならない。`save`・`restore`は`clip`を外すため（`draw`の後のctxの`clip`は元に戻る）。

複合パス（`CompoundPathRenderer.drawCompoundPath`と`DRAW_SOURCE`の`drawCompoundPath`）：上と同じ並びで、内側の`clip`が`ctx.clip('evenodd')`（塗りと同じ規則）、外側の輪郭の組み立て直しは中の図形の`appendOutline`を描画順にもう一度（`DRAW_SOURCE`は輪郭ごとの`moveTo`＋`traceElement`をもう一度）。

`E`の定義は`shapes/StrokePosition.js`（非公開の定数）と`core/CompoundPathRenderer.js`（`export`。`CodeExporter`が書き出すJSへ埋め込む）の2つ（`shapes/`と`core/`は互いをimportできないため）。どちらがずれても一致テスト（図形の`draw`と書き出しの`draw`、`drawCompoundPath`と書き出しの`draw`の`rect`の引数）が落ちる。

### データでの持ち方（要件4。`DocumentSerializer`・`SpriteSerializer`のJSDocに書く）
*   キーの名前は`strokePosition`、値は`'inside'`・`'outside'`。中央と開いた線ではキーを書かない（今までの絵のデータ・テストの期待値がそのまま）。読むときキーが無ければ中央。
*   作業データ（図形の要素）：`{ type, id, points, …, strokeColor, strokeWidth, (strokePosition), fillColor, name, visible, locked }`。`fromJSON`は`'center'`も受け、3つ以外はその図形をエラー（読み飛ばし）にする。開いた線（直線・曲線・弧・開いたパス）では値を読んでも`null`（中央）。
*   描画要素：共通のキーの並びを`kind, …, strokeColor, strokeWidth, (strokePosition), fillColor`にする（`fillColor`は最後のまま）。持つのは閉じた要素（`closed`が`true`の`polyline`・`bezierPath`・`ellipse`）と`compoundPath`で線の位置が中央でないものだけ。読む側（外枠・書き出したJSの`draw`・`DrawElementReader`）は`'inside'`・`'outside'`以外を中央として扱い、`kind`・`closed`は見ない。
*   版：作業データ6（`MIGRATIONS[5]`で版5以前の図形の要素から`strokePosition`を除く＝中央）、書き出し形式6（`checkFormat`は1〜6を受理）。

### 「線の位置を選べるか」の置き場（自己監査の項目）
*   決めるのは`shapes/StrokePosition.js`の`resolveStrokePosition`だけ（`isFillable()`＝閉じた図形か、を読む）。結果は図形の`strokePosition`（選べなければ`null`）に表れる。
*   `shapes/`の外では、図形の`strokePosition`が文字列か（`typeof === 'string'`）を読むだけで、`isFillable()`・種別から決め直さない。読む所：`VectorModel.#assignShapeStyle`（core。edit/をimportできない）、`StylePanelRules.selectStrokePositionShapes`・`sampleStyleFromShape`（edit/。`ShapeStyleEditor`はこれを使う）。
*   `Path.closed`・`Ellipse.type`は生成後に書き換えられない（コンストラクタ以外で代入する箇所が無いことを計画時に確かめた）ので、生成時に決めた`null`／文字列は図形の一生のあいだ正しい。

### 要件1: 線の設定の小パネル
*   **UI部品（新規`js/palette/StrokeSettingsPanel.js`）**：「線の設定」のボタン・小パネル・覆いの開閉、選択の欄のボタンの表示（`aria-pressed`・`disabled`）と押下の通知、開いている間の`Esc`。importを持たず、`VectorModel`・図形・`ShapeStyleEditor`を参照しない。開閉の状態は部品が持つ（`ColorPickerDialog`・`PngExportDialog`と同じ扱い。開閉の規則が単純で、判定の規則のファイルは要らない）。
*   **選択の欄は表で足せる形**：小パネルの中の`[data-stroke-option="<名前>"]`の要素1つが欄1つで、その中の`button[data-value]`が選択肢。部品は欄の名前ごとに、`render(options)`の`options[名前] = {value, disabled}`を当て（`aria-pressed`＝`value`と`data-value`が同じなら`"true"`、`disabled`＝`disabled`）、押下で`actions.onOptionSelect[名前](data-value)`を呼ぶ。線の端・角などの欄を足すときは、`index.html`の欄・`StylePanelRules`の`strokeOptions`の項目とtypedef`StrokeOptionsView`（`OptionBarStyleGroup`・`StrokeSettingsPanel`の型は欄の名前を問わない汎用の型なので直さない）・`ShapeStyleEditor`の変更メソッド・`main.js`の`onOptionSelect`の1行を足し、部品は変えない。手順の本体は、欄の一覧を持つ`index.html`の小パネルの欄の直前のHTMLコメントに書く（憲法の「その種類の一覧・表を持つファイルの、一覧・表の直前のコメント」。前例は`.toolbar-group`の直前のCSSコメント）。部品の先頭のJSDocには、手順がそこにあることだけを書く。
*   **押せる/押し込みの判定**は`StylePanelRules.buildStylePanelView`が`strokeOptions.position = {value, disabled}`で返す：選んでいない→`{value: 直前に使った値, disabled: false}`／反映先に線の位置を選べる図形がある→そろっていればその値・そろっていなければ`null`（どれも押し込まない）、`disabled: false`／反映先が開いた線だけ→`{value: null, disabled: true}`。「線の設定」のボタンは常に押せる。
*   **開閉**：「線の設定」のボタンの`click`で開く／閉じる。開いている間は覆い（`#stroke-settings-backdrop`。画面全体・透明）を出し、覆いの`mousedown`で`preventDefault()`して閉じる（押下はキャンバスへ届かない。開いている間は「線の設定」のボタンも覆いの下になるので、もう一度押すと覆いの押下として閉じる）。`Esc`は部品が`document`のcaptureの`keydown`で受け、開いているときだけ`preventDefault()`・`stopPropagation()`して閉じる（`KeyboardShortcuts`の`cancel`へ届かないので、選択の解除・作成途中の取りやめは起きない。テキストの欄にフォーカスがあっても閉じる）。ほかのキーは触らない（取り消し・やり直しなどは今までどおり。表示は`model.onChange`の同期で追従）。選択肢を押しても閉じない。スタイルのまとまりが隠れるとき（`setVisible(false)`）は閉じる。閉じるとき、小パネルの中にフォーカスがあれば`blur()`する。
*   **キー（`FocusKeyYieldRules`は変えない）**：選択肢のボタンは`aria-pressed`を持つので、フォーカス中の`Space`はボタンの押下（Spaceのパンにならない）・ショートカットは働く（オプションバーのON/OFFのボタンと同じ）。「線の設定」のボタンは`aria-pressed`を持たない普通のボタン（`aria-expanded`で開閉を表す）で、`Enter`＝開閉・`Space`＝パン（色の欄と同じ）。部品のクラスのJSDocに書く。
*   **画面（`index.html`）**：
    *   `#option-style-group`の`<span class="option-unit">px</span>`の後に`<span class="stroke-settings">`（「線の設定」のボタン`#option-stroke-settings`（`class="tool-btn icon-btn"`・`title="線の設定"`・`aria-expanded="false"`・`aria-haspopup="true"`・中身は仮のアイコン`≡`）と小パネル`<div id="stroke-settings-panel" class="stroke-settings-panel" hidden>`）を置く。小パネルの中は欄`<div class="stroke-settings-section" data-stroke-option="position">`に見出し`<div class="stroke-settings-heading">線の位置</div>`と、`<div class="stroke-settings-buttons">`の中の3つの`<button type="button" class="tool-btn icon-btn" data-value="inside|center|outside" title="内側|中央|外側" aria-pressed="false">`（中身は仮の`内`・`中`・`外`）。
    *   覆い`<div id="stroke-settings-backdrop" class="stroke-settings-backdrop" hidden></div>`を`header#toolbar`の中の`#menu-backdrop`の直後に置く。
    *   CSS（`.menu-backdrop`・`.menu-dropdown`の前例に合わせる）：`.stroke-settings { flex: none; }`（flexの項目。中の小パネルの静的な位置がボタンの左端になる）、`.stroke-settings-panel { position: fixed; top: var(--toolbar-height); z-index: 4; display: flex; flex-direction: column; gap: 6px; padding: 8px; background-color: var(--color-frame-background); color: var(--color-text); border: 1px solid var(--color-divider); box-shadow: 0 2px 8px var(--color-shadow); font-size: 12px; }`（`left`は書かない＝ボタンの左端に静的に出る。上端の2行の`overflow: hidden`に切られないよう`fixed`）・`[hidden]`の`display: none`、`.stroke-settings-buttons { display: flex; gap: 4px; }`、`.stroke-settings-backdrop { position: fixed; inset: 0; z-index: 3; }`（メニューバー（2）より手前で、開いている間にメニューの名前を押しても覆いで閉じるだけにする）・`[hidden]`の`display: none`、`.toolbar.is-stroke-settings-open { z-index: 1000000; }`（`.toolbar.is-menu-open`と同じ理由）、`#option-stroke-settings[aria-expanded="true"]`は押し込みと同じ地（`--color-hover-background`）。色は既存の名前だけを使い、使う所を書いた配色の定義のコメント（`--color-frame-background`・`--color-divider`・`--color-shadow`など）に「線の設定の小パネル」を書き足す。
    *   幅の見積もりのコメント（「ツールバーの各行の幅の見積もり」）：スタイルを約218→約254（＋「線の設定」のボタン32px＋gap4px）にし、選択＝約1174px、図形を描くツール・スポイト＝約270pxに直す（1280pxに収まる）。
*   **配線（`main.js`の7.7.）**：`StrokeSettingsPanel`を生成し（`hostElement`＝`document.getElementById('toolbar')`、`onOptionSelect: { position: (value) => shapeStyleEditor.setStrokePosition(value) }`）、`syncOptionBarStyleGroup`で`getPanelView()`を1回だけ呼んで`optionBarStyleGroup.render(view)`と`strokeSettingsPanel.render(view.strokeOptions)`へ渡す。7.17.1.の`syncOptionBarGroupVisibility`に`strokeSettingsPanel.setVisible(visibility.style)`を足す。`KeyboardShortcuts`へ渡す`cancel`は変えない。

### 要件2: 描き方
*   上の「線の位置の描き方」のとおり。図形の`draw`・`drawCompoundPath`・`DRAW_SOURCE`の描き方の決まり（内側・外側の`clip`、塗り→線の順、`save`・`restore`）は、それぞれのJSDocに書く（`StrokePosition.strokeCurrentPath`のJSDocを正本にし、ほかの2か所は「そろえる」と参照を書く）。
*   サムネイル（`ThumbnailRenderer`は図形の写しの`draw`）・PNG出力（書き出したJSの`draw`）・開き直し（`DrawElementReader`）は、上の表のとおり同じに見える。
*   自己交差する閉じた図形の見え方は5章。

### 要件3: 選べる図形と作り直し
*   上の「道筋の表」のとおり。図形を作り直す規則（`shapes/Path*Rules.js`）は、閉じたまま作り直す所だけ元の値を渡し、開いた線を作る所・開いた線から閉じた図形を作る所は渡さない（既定の`'center'`。開いた線はコンストラクタが`null`にする）。この決まりを`StrokePosition.js`の先頭のJSDocに書き、各規則の関数のJSDocにもその関数での扱いを1行書く。

### 要件4: 今までの絵
*   上の「データでの持ち方」のとおり。版5以前の作業データ（`source`あり・なしの書き出したJSを含む）は線の位置を持たないので中央。

### 要件5: 外枠・当たり判定
*   `SpriteSerializer.#computeBounds`の広げ方だけを変える（求め方は1つのまま）。線を含まない外枠・当たり判定・ホバー・アウトラインは変えない。角のとがった先は今のまま外枠に入れない（内側では`clip`で起きない）。

### 要件6: スポイトとスタイルの反映
*   `ShapeStyleEditor.setStrokePosition(position)`：冒頭で`#finishColorEdit()`。`isStrokePosition(position)`が偽なら`false`。反映先（`#styleTargets().shapes`。ロック・非表示は除かれ、複合パスの中は一番下の図形）があれば、そのうち`selectStrokePositionShapes`の図形が0なら`false`（何も変えない）、あれば`#recordEdit`で1件。続けて`updateNewShapeStyle({ strokePosition: position })`して`true`。
*   `applyStyle(style)`：`isStrokePosition(style.strokePosition)`のときだけ線の位置を当てる（反映先のうち選べる図形・直前に使った値）。`null`（手本が開いた線・一番下が開いた線の複合パス）・キーなしは当てない。色・太さとまとめて1件。
*   `sampleStyleFromShape`：手本の`strokePosition`が文字列のときだけ`strokePosition`を入れる。`StyleEyedropper`は今のまま（複合パスは`{ ...compound.style }`で`strokePosition`も入る）。
*   `D`は`RESET_COLORS_STYLE`に`strokePosition`が無いので変えない。

### 要件7: 今までどおり
*   ON/OFF・色の欄・太さ・スポイト・取り消し／やり直し・まとまりの出す・隠すの経路は変えない。`createTransformed`は線の太さを変えない（今のまま）。

### 要件8: 自動テスト
*   各タスクの4章に書く。DOMの部品・配線（`StrokeSettingsPanel`・`OptionBarStyleGroup`・`main.js`）と見た目にはテストを置かない。

### タスクの分け方（各タスクの終わりで`node --test`が全件合格し、画面が起動時にエラーにならない）
*   タスク1：線の位置の共通の関数（新規ファイル。どこからも使わない）。
*   タスク2〜5：図形クラスが値を持ち、描き、データへ出し入れする（既定は中央なので、アプリの中で中央以外の図形はまだ生まれない）。クラスごとに分ける。`ShapeDataValidation`がタスク2で戻り値に`strokePosition`を足しても、まだ直していないクラスはそれを読まないだけなので、各タスクの終わりで`node --test`は全件合格する。
    *   タスク2：`ShapeDataValidation`・`Rect`（とそのテスト）・`ShapeFactory`のコメント。
    *   タスク3：`Ellipse`。
    *   タスク4：`Path`。
    *   タスク5：`Line`・`Curve`。
*   タスク6：図形を作り直す規則（タスク2〜5の後。元の図形が線の位置を持っている必要がある）。
*   タスク7：作業データの版6と移行。
*   タスク8〜10：書き出しの側。
    *   タスク8：複合パスのスタイル（`CompoundPathRules`。`style`に`strokePosition`が加わり、`style`を丸ごと比べる期待値を直す）。
    *   タスク9：書き出し形式の版6・描画要素・線を含む外枠（`SpriteSerializer`。`resolveElementStrokePosition`を作る）。
    *   タスク10：描画要素からの組み立て（`DrawElementReader`。タスク9の`resolveElementStrokePosition`をimportするのでタスク9の後）と、書き出しの往復のテスト。
*   タスク11：複合パスの描画と書き出したJSの`draw`（ここで3か所の描き方がそろう）。
*   タスク12：直前に使った値（初期が内側になり、新しく描く四角・円が内側になる。保存・書き出し・描画はタスク7〜11でそろっている）。
*   タスク13：スタイルの反映・スポイト・表示内容（`getPanelView`に`strokeOptions`が加わるが、まだ画面には出ない）。
*   タスク14：画面（`index.html`・UI部品・`main.js`を同じタスクで変える）。
*   タスク15：開発資料の反映。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/shapes/` - 線の位置の共通の関数（`StrokePosition`。新規）、図形クラス5つ、`ShapeDataValidation`、図形を作り直す規則（`PathCornerRules`・`PathSegmentKindRules`・`PathVertexRules`・`PathJoinRules`・`PathSplitRules`）
    *   `./js/core/` - `VectorModel`（直前に使った値）、`CompoundPathRules`（複合パスのスタイル）、`CompoundPathRenderer`（複合パスの描画）、`ShapeFactory`（追加手順のコメント）
    *   `./js/io/` - `DocumentSerializer`（版6・移行）、`SpriteSerializer`（版6・描画要素・外枠）、`CodeExporter`（`DRAW_SOURCE`）、`DrawElementReader`
    *   `./js/edit/` - `StylePanelRules`・`ShapeStyleEditor`・`StyleEyedropper`（コメント）
    *   `./js/palette/` - `StrokeSettingsPanel`（新規）、`OptionBarStyleGroup`（typedef）
    *   `./js/main.js`・`./index.html`
    *   `./test/shapes/`・`./test/core/`・`./test/io/`・`./test/edit/`
*   **関連する論理クラス**: `StrokePosition`（新規。関数群）、`Rect`・`Ellipse`・`Path`・`Line`・`Curve`、`ShapeDataValidation`（関数群）、`PathCornerRules`・`PathSegmentKindRules`・`PathVertexRules`・`PathJoinRules`・`PathSplitRules`（関数群）、`VectorModel`、`CompoundPathRules`（関数群）、`CompoundPathRenderer`（関数）、`DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`DrawElementReader`、`StylePanelRules`（関数群）・`ShapeStyleEditor`・`StyleEyedropper`、`StrokeSettingsPanel`（新規）・`OptionBarStyleGroup`、`HistoryManager`（`beginEdit`・`commitEdit`を注入で使うだけ）

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `shapes/`：図形種別ごとのデータ保持・描画・当たり判定・図形データとの相互変換。図形クラス／図形クラスなどが使う共通の関数（今は`ShapeGeometry`・`ShapeDataValidation`。本計画で`StrokePosition`が加わる）／図形をまたぐ規則の3種類。基底クラスは無く、共通部分は関数の切り出しで共有する。import表`js/shapes/ -> js/shapes/`。規則のファイルが図形クラス・ほかの規則のファイルを import する。
    *   `core/`：状態を持たない規則の関数・状態を持つ設定のクラス・状態を持たないレンダラーなど。import表`js/core/ -> js/core/`、`js/core/ -> js/shapes/`は`ShapeFactory`（と`RotationRules`→`ShapeGeometry`）だけ。`CanvasManager`が`CompoundPathRenderer`を import する向きがある。逆向き（規則が状態を持つクラスを import する）は無い。
    *   `io/`：作業データ形式の変換・スプライトの組み立て・書き出したJSのPNG用の描き出し・ファイルの判別と読み書き。import表`js/io/ -> js/io/ js/core/`。
    *   `edit/`：DOM・図形種別の分岐・図形固有のプロパティ名（例外は`StylePanelRules`・`ShapeStyleEditor`。共通プロパティのスタイルを読む）・操作モードを知らない。状態を持つ依存は注入。import表`js/edit/ -> js/edit/`、`js/edit/ -> js/core/`は列挙のファイルだけ（`ShapeStyleEditor`・`StyleEyedropper`を含み、`StylePanelRules`は含まない）。`edit/`内のimportは手順がその規則をimportする形と`StylePanelRules`→`ColorRules`の形だけ。
    *   `palette/`：自己完結するUI部品（DOM操作専任）。受け取るのは注入された値とコールバックのみ。import表`js/palette/ -> なし`。
    *   `main.js`：`js/edit/ js/io/ js/core/ js/palette/ js/wiring/`をimportしてよい。
    *   **import表は変えない**：本計画の新しいimportは`shapes/`内（図形クラス・`ShapeDataValidation`→`StrokePosition`）、`io/CodeExporter`→`core/CompoundPathRenderer`（`js/io/ -> js/core/`）、`main.js`→`palette/StrokeSettingsPanel`だけで、すべて表に収まる。
*   **責務の持ち主（同 2章）**：
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js`だけ。スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js`だけ。
    *   履歴の積み方 → `js/core/HistoryManager.js`の`beginEdit`・`commitEdit`だけ（`ShapeStyleEditor.#recordEdit`が挟む）。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`関数・`applyMode`・`applyShapeType`（本計画は`syncOptionBarStyleGroup`の中で小パネルも描く。新しい同期経路は足さない）。
    *   オプションバーのまとまりの出す・隠す → `js/core/OptionBarGroupRules.js`の`resolveOptionBarGroupVisibility`だけ（変えない。小パネルは結果を受けて閉じるだけ）。
    *   画面の配置の値 → `index.html`の`:root`・`body`、画面の配色 → `index.html`の配色の定義だけ（CSSの色は`var()`で使う）。
*   **関連ファイルの先頭の責務定義（今）**：
    *   `shapes/Rect.js`ほか図形クラス：その図形のデータ保持・Canvasへの描画・当たり判定・図形データとの相互変換・描画要素への変換・変形を当てた新しい図形の生成。
    *   `shapes/ShapeDataValidation.js`：図形クラスの`fromJSON`が共通に使う、図形データの共通項目の検証と、キーが無い項目の既定値の解決。
    *   `shapes/PathJoinRules.js`・`PathSplitRules.js`・`PathVertexRules.js`・`PathCornerRules.js`・`PathSegmentKindRules.js`：結合・分割・頂点の追加と削除・角・区間の種類の切り替えの規則（状態を持たない関数）。
    *   `core/VectorModel.js`：アイテムの入れ子・選択集合などの単一の真実。新しく描く図形のスタイル（直前に使った値）も保持。図形のスタイルは共通プロパティだけを書く。
    *   `core/CompoundPathRules.js`：複合パスのフォルダの規則（効いている複合パスの中身と一番下の図形・描く単位・スタイルの反映先への読み替えなど）。図形は`isInsideOutline`・`isFillable`と共通プロパティのスタイルだけを読む。
    *   `core/CompoundPathRenderer.js`：複合パスのCanvas描画のみ。命令の順は書き出したJSの`compoundPath`と同じ。状態を持たない。
    *   `core/ShapeFactory.js`：図形種別一覧の正本と生成・復元の振り分け（先頭に図形種別の追加手順）。
    *   `io/DocumentSerializer.js`：作業データ形式のシリアライズ・デシリアライズと旧版からのマイグレーション。
    *   `io/SpriteSerializer.js`：スプライトデータ形式の定義と判別（識別子・版）、描画要素・外枠・`source`の組み立て、外枠（線を含む・含まない）の照会。
    *   `io/CodeExporter.js`：スプライトJSのテキストの組み立てと取り出し。書き出したJSは`draw(ctx)`で描ける。
    *   `io/DrawElementReader.js`：描画要素1つを図形データへ変換する規則（描画要素→図形データの知識はここだけ）。
    *   `edit/StylePanelRules.js`：オプションバーのスタイルのまとまりに出す値の算出・入力の受理・スタイルをまとめて当てるときの値の規則。状態を持たずDOMに触れない。importは`./ColorRules.js`だけ。
    *   `edit/ShapeStyleEditor.js`：オプションバーでの変更とまとめて当てる入口（`D`・スポイト）を、選択中で変えられる図形と直前に使った値へ反映する編集操作。直前に使った値を更新するのは本クラスだけ。
    *   `edit/StyleEyedropper.js`：スポイトの待ち受けと、手本の図形（複合パスなら複合パスのスタイル）からスタイルを取り込んで反映する手順。
    *   `palette/OptionBarStyleGroup.js`：スタイルのまとまりの表示と操作の通知。DOM操作専任。
    *   新規`shapes/StrokePosition.js`（予定の責務定義）：線の位置（内側・中央・外側）の値と、図形が線の位置を選べるか（閉じた図形か）による値の決め方（選べない形は`null`）、図形データ・描画要素での持ち方（中央は書かない）、線の位置に従って今のパスに線を描く命令を、図形クラスが共通に使う状態を持たない関数と定数として提供する。
    *   新規`palette/StrokeSettingsPanel.js`（予定）：「線の設定」のボタン・小パネル・覆いの開閉と、選択の欄のボタンの表示（押し込み・押せない）と押下のコールバックへの通知、開いている間の`Esc`。DOM操作専任でimportを持たない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **1章 層の地図**の`shapes/`の行：「図形クラスなどが使う共通の関数（ShapeGeometry・ShapeDataValidation）」を「（ShapeGeometry・ShapeDataValidation・StrokePosition）」にする。
*   **1章 層の地図**の`edit/`の行：「共通プロパティのスタイル3つを読む」を「共通プロパティのスタイル4つ（線の色・太さ・線の位置・塗りの色）を読む」にする。
*   **2章 責務の持ち主**に1行足す：「線の位置を選べるか（閉じた図形か）を図形の線の位置の値（選べない形は`null`）に表すこと → `js/shapes/StrokePosition.js`の`resolveStrokePosition`だけ（`shapes/`の外は図形の`strokePosition`が文字列かを読み、`isFillable()`・種別から決め直さない）」。
*   **3章 複数のファイルに書き足す手順**に足す：「線の設定の小パネルへ選択の欄を足す → `index.html`の小パネル（`#stroke-settings-panel`）の欄の直前のHTMLコメント」。
*   **3章 無い機能・やらないこと**の「線の位置（内側・外側）の選択（線は輪郭の中央に引く）。」を「開いた線の線の位置の選択（開いた線は輪郭の中央に引く）。」にする。
*   `import-rules`の表は変えない。
*   （各タスクの実行時に影響が判明した場合は、この欄へ追記する）

## 3. タスクリスト
*   [x] タスク1: 線の位置の共通の関数`shapes/StrokePosition.js`とそのテストを作る
    *   **監査** : あり（新しい規則・描き方の正本）
    *   **対象ファイル** :
        *   `./js/shapes/StrokePosition.js` :（新規）
        *   `./test/shapes/StrokePosition.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、値の定数・`isStrokePosition`・`resolveStrokePosition`・`strokePositionEntry`・`strokeCurrentPath`を作る。先頭の責務定義（3行以内）と、線の位置の決まり（選べる図形・作り直しでの扱い・外枠の広げ方の置き場・データの持ち方の置き場・選べるかの唯一の箇所）を先頭のJSDocに、各関数にJSDocを書く。まだどこからも使わない。
        *   テストを書く（4章）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク2: 検証と四角（`Rect`）に線の位置を持たせる（値・描画・図形データ・描画要素・変形）と、図形種別の追加手順のコメント
    *   **監査** : あり（図形データの形の変更・描画の変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/shapes/ShapeDataValidation.js` :（更新）
        *   `./js/shapes/Rect.js` :（更新）
        *   `./js/core/ShapeFactory.js` :（更新：先頭の図形種別の追加手順と`fromJSON`のJSDocだけ）
        *   `./test/shapes/Rect.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。`Rect`のJSDoc（プロパティ・コンストラクタ・`draw`・`toJSON`・`fromJSON`・`toDrawElement`・`createTransformed`・クラスのJSDocの「スタイルの共通プロパティ」）を直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク3: 円・弧（`Ellipse`）に線の位置を持たせる
    *   **監査** : あり（図形データの形の変更・描画の変更）
    *   **対象ファイル** :
        *   `./js/shapes/Ellipse.js` :（更新）
        *   `./test/shapes/Ellipse.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。`Ellipse`のJSDoc（タスク2の`Rect`と同じ箇所）を直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク4: パス（`Path`）に線の位置を持たせる
    *   **監査** : あり（図形データの形の変更・描画の変更）
    *   **対象ファイル** :
        *   `./js/shapes/Path.js` :（更新）
        *   `./test/shapes/Path.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。`Path`のJSDoc（タスク2の`Rect`と同じ箇所）を直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク5: 直線・曲線（`Line`・`Curve`）に線の位置（常に`null`）を持たせる
    *   **監査** : あり（コンストラクタの変更。図形データの読み方の決まりをJSDocに書く）
    *   **対象ファイル** :
        *   `./js/shapes/Line.js`・`./js/shapes/Curve.js` :（更新：プロパティとJSDoc）
        *   `./test/shapes/Line.test.js`・`Curve.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク6: 図形を作り直す規則で線の位置を受け継ぐ・中央にする
    *   **監査** : あり（作り直しの規則の変更）
    *   **対象ファイル** :
        *   `./js/shapes/PathCornerRules.js`・`./js/shapes/PathSegmentKindRules.js`・`./js/shapes/PathVertexRules.js` :（更新）
        *   `./js/shapes/PathJoinRules.js`・`./js/shapes/PathSplitRules.js` :（更新：JSDocだけ）
        *   `./test/shapes/PathCornerRules.test.js`・`PathSegmentKindRules.test.js`・`PathVertexRules.insert.test.js`・`PathVertexRules.remove.test.js`・`PathSplitRules.split.test.js`・`PathSplitRules.segments.test.js`・`PathJoinRules.test.js`・`PathJoinRules.close.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   2章の「道筋の表」のとおり（4章）。各関数のJSDocに線の位置の扱いを1行書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク7: 作業データの版を6に上げ、版5→6の移行を足す
    *   **監査** : あり（作業データの形と版の変更）
    *   **対象ファイル** :
        *   `./js/io/DocumentSerializer.js` :（更新）
        *   `./test/io/DocumentSerializer.migration.test.js`・`DocumentSerializer.roundtrip.test.js` :（更新：ケースを足す）
        *   このタスクの変更で落ちる`./test/`のファイル（出力の版5を6にする期待値の直しだけ。直したファイルを詳細作業内容に列挙する）
    *   **作業内容** :
        *   4章のとおり。`CURRENT_DOCUMENT_VERSION`・`MIGRATIONS`・typedef`DocumentData`のJSDocに、線の位置のデータでの持ち方を書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク8: 複合パスのスタイルに線の位置を足す（`CompoundPathRules`）
    *   **監査** : あり（複合パスのスタイルの形の変更・ファイルをまたぐ期待値の直し）
    *   **対象ファイル** :
        *   `./js/core/CompoundPathRules.js` :（更新：複合パスのスタイルに線の位置）
        *   `./test/core/CompoundPathRules.test.js` :（更新）
        *   このタスクの変更で落ちる`./test/`のファイル（複合パスの`style`を丸ごと比べる期待値に`strokePosition`を足す直しだけ。直したファイルを詳細作業内容に列挙する）
    *   **作業内容** :
        *   4章のとおり。typedef`CompoundStyle`・先頭の責務定義を直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク9: 書き出し形式の版6・描画要素の線の位置・線を含む外枠（`SpriteSerializer`）
    *   **監査** : あり（書き出し形式の形と版・外枠の計算の変更）
    *   **対象ファイル** :
        *   `./js/io/SpriteSerializer.js` :（更新）
        *   `./test/io/SpriteSerializer.test.js`・`SpriteSerializer.compound.test.js` :（更新）
        *   このタスクの変更で落ちる`./test/`のファイル（出力の書き出し形式の版5を6にする期待値の直しだけ。直したファイルを詳細作業内容に列挙する）
    *   **作業内容** :
        *   4章のとおり。`SPRITE_FORMAT_VERSION`・typedef`DrawElement`・`SpriteData`・`resolveElementStrokePosition`・`#computeBounds`・`computeShapesBounds`・`computeShapesGeometryBounds`・`buildCompoundPathElement`のJSDocに線の位置の持ち方・外枠の広げ方を書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク10: 描画要素からの組み立てで線の位置を読む（`DrawElementReader`）と書き出しの往復のテスト
    *   **監査** : あり（描画要素→図形データの規則の変更・ファイルをまたぐimport）
    *   **対象ファイル** :
        *   `./js/io/DrawElementReader.js` :（更新）
        *   `./test/io/DrawElementReader.test.js`・`DrawElementReader.compound.test.js`・`SpriteRoundTrip.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。タスク9で作った`SpriteSerializer.resolveElementStrokePosition`をimportして使う。`readStyle`・`toCompoundPathShapeData`のJSDocを直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク11: 複合パスの描画と書き出したJSの`draw`を線の位置で描き分ける（図形の`draw`とそろえる）
    *   **監査** : あり（描き方を3か所でそろえる）
    *   **対象ファイル** :
        *   `./js/core/CompoundPathRenderer.js` :（更新）
        *   `./js/io/CodeExporter.js` :（更新）
        *   `./test/core/CompoundPathRenderer.test.js`・`./test/io/CodeExporter.test.js`・`./test/io/CodeExporter.compound.test.js` :（更新）
    *   **作業内容** :
        *   2章「線の位置の描き方」と4章のとおり。`drawCompoundPath`・`DRAW_SOURCE`のJSDoc（と`DRAW_SOURCE`の中のコメント）に描き方を書き、`StrokePosition.strokeCurrentPath`とそろえることを書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク12: 直前に使った値に線の位置（初期は内側）を足し、新しく描く図形へ当てる
    *   **監査** : あり（モデルの状態とスタイルを当てる規則の変更）
    *   **対象ファイル** :
        *   `./js/core/VectorModel.js` :（更新）
        *   `./test/core/VectorModel.style.test.js`・`./test/core/VectorModel.replaceDraft.test.js` :（更新：ケースを足す・期待値を直す）
        *   このタスクの変更で落ちる`./test/`のファイル（直前に使った値の全体や、`startDraft`で描いた四角・円の図形データを丸ごと比べる期待値に`strokePosition`を足す直しだけ。テストの観点は変えない。例：`test/edit/ShapeStyleEditor.test.js`の`getNewShapeStyle()`の期待値。直したファイルを詳細作業内容に列挙する）
    *   **作業内容** :
        *   4章のとおり。`NewShapeStyle`・`DEFAULT_NEW_SHAPE_STYLE`・`ShapeStyleChange`・`startDraft`・`updateShapeStyles`・`#assignShapeStyle`・クラスのJSDocを直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク13: スタイルの反映・スポイト・オプションバーの表示内容に線の位置を足す
    *   **監査** : あり（編集操作と表示内容の規則の追加）
    *   **対象ファイル** :
        *   `./js/edit/StylePanelRules.js`・`./js/edit/ShapeStyleEditor.js` :（更新）
        *   `./js/edit/StyleEyedropper.js` :（更新：JSDocだけ）
        *   `./test/edit/StylePanelRules.test.js`・`ShapeStyleEditor.test.js`・`StyleEyedropper.test.js`・`CompoundStyle.test.js`・`EditableTargets.style.test.js` :（更新）
        *   このタスクの変更で落ちる`./test/`のファイル（表示内容を丸ごと比べる期待値に`strokeOptions`を足す直しだけ。直したファイルを詳細作業内容に列挙する）
    *   **作業内容** :
        *   2章「要件1」「要件6」と4章のとおり。各関数・typedef・クラスのJSDocを書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク14: 線の設定の小パネル（画面・UI部品`palette/StrokeSettingsPanel.js`・配線）
    *   **監査** : あり（新しいUIの仕組み・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./index.html` :（更新：スタイルのまとまりのHTML・選択の欄を足す手順のコメント・覆い・CSS・配色の定義のコメント・幅の見積もりのコメント）
        *   `./js/palette/StrokeSettingsPanel.js` :（新規）
        *   `./js/palette/OptionBarStyleGroup.js` :（更新：typedefだけ）
        *   `./js/main.js` :（更新：7.7.のスタイルのまとまりの配線ブロックと7.17.1.の`syncOptionBarGroupVisibility`）
    *   **作業内容** :
        *   2章「要件1」と4章のとおり。選択の欄を足す手順は`index.html`の小パネルの欄の直前のHTMLコメントに書き、`StrokeSettingsPanel`の先頭のJSDocからはそこを参照する。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク15: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わる所だけ、今の形を書く。ファイルの責務・決まり・手順・Phaseの番号・経緯は書かない）。「無い機能・やらないこと」の「線の位置（内側・外側）の選択（線は輪郭の中央に引く）」の行を今の事実に合わせて直す。`import-rules`の表は変えない。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする。
        *   作業レポート（本RES）の詳細作業内容を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。各見出しの「指示」は計画時の詳細な指示で、「作業内容」は実行時に記入する。

### タスク1: 線の位置の共通の関数`shapes/StrokePosition.js`とそのテストを作る
*   **指示** :
    *   先頭の責務定義（「責務:」で始まる3行以内）：2章「参照する責務」の予定の責務定義のとおり。続く先頭のJSDocに次を書く：
        *   値：`'inside'`（輪郭の内側だけに線の太さの分）・`'center'`（輪郭の中央。今までの描き方）・`'outside'`（輪郭の外側だけに線の太さの分）。
        *   選べる図形：塗れる形（`isFillable()`が真＝四角・円・閉じたパス）だけ。開いた線（直線・曲線・弧・開いたパス）は`null`で、常に中央に描く。「線の位置を選べるか」を値に表すのは`resolveStrokePosition`だけで、`shapes/`の外は図形の`strokePosition`が文字列かを読み、`isFillable()`・種別から決め直さない。全図形クラスのコンストラクタがこれで`strokePosition`を決める（図形種別を足すときも同じ）。
        *   作り直しでの扱い：閉じたまま作り直す所（変形・頂点の追加と削除・角や区間の種類の切り替え）は元の値をコンストラクタへ渡す。開いた線を作る所（分割・区間の削除・結合）と、開いた線から閉じた図形を作る所（結合・閉じる・描き足し・既存の線を閉じること）は渡さない（中央）。新しく描く図形と作成途中の置き換えは`VectorModel`が直前に使った値を当てる。
        *   データの持ち方は`io/DocumentSerializer.js`・`io/SpriteSerializer.js`、線を含む外枠の広げ方は`SpriteSerializer`の外枠の計算、複合パスの描き方は`core/CompoundPathRenderer.js`、書き出したJSの描き方は`io/CodeExporter.js`の`DRAW_SOURCE`（`strokeCurrentPath`と命令をそろえる）。
    *   定数・関数（importなし）：
        *   `export const STROKE_POSITION = Object.freeze({ INSIDE: 'inside', CENTER: 'center', OUTSIDE: 'outside' })`。
        *   非公開`const STROKE_POSITION_VALUES = Object.freeze([...])`（3つ）。
        *   非公開`const OUTSIDE_STROKE_CLIP_EXTENT = 1e6`：外側の線の`clip`に足す四角の半分の幅（ワールド座標）。JSDocに「四角は線で描かないので見えない。図形と線がこの範囲の外へ出ると外側の線が欠ける。`core/CompoundPathRenderer.js`の`OUTSIDE_STROKE_CLIP_EXTENT`（書き出したJSへ埋め込む値）と同じ値であるべき別の定義（`shapes/`と`core/`は互いをimportできない）。ずれると`test/io/CodeExporter.test.js`の一致テストが落ちる」。
        *   `export function isStrokePosition(value)` → `boolean`：3つの文字列のどれかなら真。
        *   `export function resolveStrokePosition(fillable, strokePosition)` → `string|null`：`fillable !== true`なら`null`、`isStrokePosition(strokePosition)`なら`strokePosition`、それ以外は`'center'`。
        *   `export function strokePositionEntry(strokePosition)` → `Object`：`'inside'`・`'outside'`なら`{ strokePosition }`、それ以外（`'center'`・`null`）は`{}`（呼ぶたびに新しいオブジェクト。`toJSON`・`toDrawElement`が展開して使う）。
        *   `export function strokeCurrentPath(ctx, strokeColor, strokeWidth, strokePosition, retrace)` → `void`：2章「線の位置の描き方」の図形1つの命令をそのまま呼ぶ（内側の`clip`は引数なしの`ctx.clip()`、外側は`ctx.rect(-E, -E, E * 2, E * 2)`→`ctx.clip('evenodd')`→`ctx.beginPath()`→`retrace()`→…）。`retrace`は外側のときだけ1回呼ぶ（今のパスの輪郭を`beginPath`なしで足し直す関数）。JSDocに、呼ぶ前提（`beginPath`と輪郭の組み立てと塗りが済み、今のパスが輪郭）、内側の`clip`がnonzeroで塗りと同じ規則、外側は`evenodd`（自己交差のずれは本RESの5章の範囲。`clip`の規則の理由を書く）、`save`・`restore`で`clip`を残さないこと、線は`stroke()`1回で半透明でも重ならないこと、命令の並びを`CompoundPathRenderer.drawCompoundPath`と`DRAW_SOURCE`とそろえることを書く。
    *   テスト`test/shapes/StrokePosition.test.js`（`node:test`・`node:assert/strict`。命令を記録する偽のctx（`save`・`restore`・`clip`・`rect`・`beginPath`・`moveTo`・`lineTo`・`closePath`・`stroke`のメソッドと、`strokeStyle`・`lineWidth`の代入）をファイル内に書く）：
        *   `isStrokePosition`：3つは真、`'Inside'`・`''`・`null`・`undefined`・数値は偽。
        *   `resolveStrokePosition`：塗れる形で3つはそのまま、不正な値・`undefined`は`'center'`、塗れない形はどれも`null`。
        *   `strokePositionEntry`：内側・外側はキーあり、中央・`null`・不正な値は`{}`。
        *   `strokeCurrentPath`：中央の命令（`strokeStyle`→`lineWidth`＝太さ→`stroke`）、内側の命令（`save`→`clip`（引数なし）→`strokeStyle`→`lineWidth`＝太さ×2→`stroke`→`restore`）、外側の命令（`save`→`rect(-1e6, -1e6, 2e6, 2e6)`→`clip('evenodd')`→`beginPath`→（`retrace`が足した命令）→`strokeStyle`→`lineWidth`＝太さ×2→`stroke`→`restore`）、`retrace`は外側のときだけ1回呼ばれる、`null`・不正な値は中央。
*   **作業内容** :
    *   `js/shapes/StrokePosition.js`を新規作成（責務定義3行・先頭の決まりのJSDoc・`STROKE_POSITION`・`isStrokePosition`・`resolveStrokePosition`・`strokePositionEntry`・`strokeCurrentPath`。自己交差の範囲はRES参照なしでJSDocに直接記載）。どこからもまだ使っていない。
    *   `test/shapes/StrokePosition.test.js`を新規作成（8件。偽のctxで3位置の命令列を確認）。`node --test`全件合格（4546）、`node tools/check-rules.js`合格。

### タスク2: 検証と四角（`Rect`）に線の位置を持たせる（値・描画・図形データ・描画要素・変形）と、図形種別の追加手順のコメント
*   **指示** :
    *   `ShapeDataValidation.js`：`import { isStrokePosition, STROKE_POSITION } from './StrokePosition.js';`。`validateShapeData`の`fillColor`の検査の後に`strokePosition`の検査を足す（`undefined`なら`STROKE_POSITION.CENTER`、それ以外は`isStrokePosition`でなければ`fail(\`strokePositionが'inside'・'center'・'outside'のいずれでもありません\`)`）。戻り値`ShapeStyle`に`strokePosition`を足す。typedef・検査の順序・`@throws`・先頭の責務定義（共通項目に線の位置が加わる）を直す。
    *   `Rect`：コンストラクタの第8引数`strokePosition = STROKE_POSITION.CENTER`、`fillColor`の代入の後に`this.strokePosition = resolveStrokePosition(this.isFillable(), strokePosition)`（JSDoc：`'inside'|'center'|'outside'`。選べない形は`null`。決め方は`StrokePosition.resolveStrokePosition`）。`draw`の線の部分を`strokeCurrentPath(ctx, this.strokeColor, this.strokeWidth, this.strokePosition, () => this.appendOutline(ctx))`にする（`appendOutline`の命令は`draw`のパスの部分と同じ）。`toJSON`・`toDrawElement`は`strokeWidth`の直後に`...strokePositionEntry(this.strokePosition)`（キー順のJSDocを直す）。`fromJSON`は`style.strokePosition`をコンストラクタへ渡す。`createTransformed`は`this.strokePosition`を渡す。
    *   `Rect`のクラスJSDocの「スタイルは共通プロパティ`strokeColor`・`strokeWidth`・`fillColor`として読まれ…」に`strokePosition`を足す。`draw`のJSDocに線の位置の描き分け（`strokeCurrentPath`）を書く。
    *   `ShapeFactory.js`：先頭の「図形種別の追加手順」の1.に「線の位置：コンストラクタで`StrokePosition.resolveStrokePosition(this.isFillable(), …)`を`strokePosition`へ入れる。塗れる形は`toJSON`・`toDrawElement`で`strokePositionEntry`を展開し、`draw`の線を`strokeCurrentPath`で描き、`fromJSON`・`createTransformed`で値を渡す」を足す。`fromJSON`の`@param data`の説明に`strokePosition`（閉じた図形で内側・外側のときだけ）を足す。
    *   `Ellipse`・`Path`・`Line`・`Curve`はこのタスクでは変えない（`validateShapeData`の戻り値の`strokePosition`を読まないだけなので、テストはそのまま通る）。
    *   テスト（`test/shapes/Rect.test.js`に足す）：既定は`'center'`でtoJSON・toDrawElementにキーが無い／内側・外側でキーが`strokeWidth`の直後に出る（`Object.keys`の並び）／往復（`fromJSON(toJSON())`）で保つ／`createTransformed`で保つ／`fromJSON`で`'center'`を受ける・キーなしは`'center'`・`'middle'`・`null`・`1`はエラー文`Rect.fromJSON: strokePositionが'inside'・'center'・'outside'のいずれでもありません`／`draw`の命令（記録する偽のctx。中央は今と同じ、内側・外側は2章の並び。外側の`retrace`が`draw`の最初のパスと同じ命令）。
*   **作業内容** :
    *   `ShapeDataValidation.js`：`strokePosition`の検査（キーなし＝`'center'`、3つ以外は`null`含めエラー）を`fillColor`の後に足し、戻り値・typedef・検査順・`@throws`・責務定義を直した。
    *   `Rect.js`：第8引数`strokePosition`・`resolveStrokePosition`で決める`this.strokePosition`、`draw`の線を`strokeCurrentPath`（外側の輪郭の組み立て直しは`appendOutline`）、`toJSON`・`toDrawElement`は`strokePositionEntry`、`fromJSON`・`createTransformed`で値を渡す。JSDocを直した。
    *   `ShapeFactory.js`：先頭の追加手順に線の位置の1項目と`fromJSON`の`@param data`を追記（コメントのみ）。
    *   `test/shapes/Rect.test.js`：線の位置のケース9件を末尾に追加（偽ctxは`makeStrokePositionCtx`）。`node --test`全件合格（4556）、`node tools/check-rules.js`合格。

### タスク3: 円・弧（`Ellipse`）に線の位置を持たせる
*   **指示** :
    *   `Ellipse`：第9引数`strokePosition = STROKE_POSITION.CENTER`、`fillColor`の代入の後に同じ式（`type`の代入より後）。`draw`は`g`を読んだ後、線の部分を`strokeCurrentPath(…, () => { ctx.ellipse(g.x, g.y, g.radiusX, g.radiusY, g.rotation, g.startAngle, g.endAngle); if (this.type === 'circle') { ctx.closePath(); } })`にする（`draw`の最初のパスの命令と同じ。`appendOutline`は先頭に`moveTo`があるので使わない）。`toJSON`・`toDrawElement`・`fromJSON`・`createTransformed`は`Rect`と同じ。
    *   クラスJSDoc・`draw`のJSDocはタスク2の`Rect`と同じに直す。
    *   テスト（`test/shapes/Ellipse.test.js`に足す）：
        *   円：タスク2の`Rect`のテストと同じ観点（エラー文は`Ellipse.fromJSON: …`）。外側の`retrace`が`draw`の最初のパスと同じ命令（`ellipse`→`closePath`）。
        *   弧：`strokePosition`が`null`／`'inside'`を持つ図形データを読んでも`null`・toJSONにキーが無い／不正な値は（共通の検証で）エラー／コンストラクタに`'inside'`を渡しても`null`。
*   **作業内容** :
    *   `Ellipse.js`：第9引数`strokePosition`・`resolveStrokePosition(this.isFillable(), …)`で決める`this.strokePosition`（円は値、弧は`null`）、`draw`の線を`strokeCurrentPath`（外側の組み立て直しは最初のパスと同じ`ctx.ellipse`＋円のみ`closePath`）、`toJSON`・`toDrawElement`は`strokePositionEntry`、`fromJSON`・`createTransformed`で値を渡す。クラス・コンストラクタ・`draw`・`toJSON`・`fromJSON`・`toDrawElement`・`createTransformed`のJSDocを直した。
    *   `test/shapes/Ellipse.test.js`：円9件・弧4件を末尾に追加（偽ctxは`makeStrokePositionCtx`）。`node --test`全件合格（4570）、`node tools/check-rules.js`合格。

### タスク4: パス（`Path`）に線の位置を持たせる
*   **指示** :
    *   `Path`：第8引数`strokePosition = STROKE_POSITION.CENTER`（`corners`の後）、`fillColor`の代入の後に同じ式（`closed`の代入より後）。`draw`の線の部分は`strokeCurrentPath(…, () => this.#traceSubpath(ctx))`。`toJSON`は`strokeWidth`の直後（`corners`は今のまま`segments`の直後）、`toDrawElement`の`polyline`・`bezierPath`の両方に同じ。`fromJSON`は`new Path(data.points, data.closed, …, SEGMENT_KIND_LINE, readCornerFlags(data), style.strokePosition)`。`createTransformed`は`this.strokePosition`を渡す。
    *   クラスJSDoc・`draw`のJSDocはタスク2の`Rect`と同じに直す。
    *   テスト（`test/shapes/Path.test.js`に足す）：
        *   閉じたパス：タスク2の`Rect`のテストと同じ観点（エラー文は`Path.fromJSON: …`。`toDrawElement`は`polyline`・`bezierPath`の両方）。
        *   開いたパス：`strokePosition`が`null`／`'inside'`を持つ図形データを読んでも`null`・toJSONにキーが無い／不正な値は（共通の検証で）エラー／コンストラクタに`'inside'`を渡しても`null`。
*   **作業内容** :
    *   `Path.js`：第8引数`strokePosition`・`resolveStrokePosition(this.isFillable(), …)`で決める`this.strokePosition`（閉じたパスは値、開いたパスは`null`）、`draw`の線を`strokeCurrentPath`（外側の組み立て直しは`#traceSubpath`）、`toJSON`・`toDrawElement`（`polyline`・`bezierPath`の両方）は`strokePositionEntry`、`fromJSON`・`createTransformed`で値を渡す。クラス・コンストラクタ・`draw`・`toDrawElement`・`toJSON`・`fromJSON`・`createTransformed`のJSDocを直した。
    *   `test/shapes/Path.test.js`：閉じたパス10件・開いたパス4件を末尾に追加（偽ctxは`makeStrokePositionCtx`）。`node --test`全件合格（4584）、`node tools/check-rules.js`合格。

### タスク5: 直線・曲線（`Line`・`Curve`）に線の位置（常に`null`）を持たせる
*   **指示** :
    *   `Line`・`Curve`：コンストラクタの最後に`this.strokePosition = resolveStrokePosition(this.isFillable(), STROKE_POSITION.CENTER)`（常に`null`。JSDoc：開いた線は線の位置を選べず、常に中央に描く）。`draw`・`toJSON`・`toDrawElement`・`createTransformed`は変えない（キーを書かない）。`fromJSON`は`style.strokePosition`を読まない（受理した値も捨てる）ことをJSDocに書く。
    *   クラスJSDocの「スタイルは共通プロパティ`strokeColor`・`strokeWidth`・`fillColor`として読まれ…」に`strokePosition`（常に`null`）を足す。
    *   テスト（`test/shapes/Line.test.js`・`Curve.test.js`に足す）：`strokePosition`が`null`／`'inside'`を持つ図形データを読んでも`null`・toJSONにキーが無い／不正な値は（共通の検証で）エラー。
*   **作業内容** :
    *   `Line.js`・`Curve.js`：`StrokePosition.js`をimportし、コンストラクタの最後で`this.strokePosition = resolveStrokePosition(this.isFillable(), STROKE_POSITION.CENTER)`（常に`null`）。クラスJSDocに`strokePosition`（常に`null`・キーを扱わない）を足し、`fromJSON`のJSDocに「受理した`strokePosition`は読まずに捨てる」を書いた。`draw`・`toJSON`・`toDrawElement`・`createTransformed`は変えていない。
    *   `test/shapes/Line.test.js`・`Curve.test.js`：各4件を末尾に追加（`null`・キー無し／`'inside'`を読んでも`null`／キーなし・`createTransformed`で`null`／不正な値のエラー）。`node --test`全件合格（4592）、`node tools/check-rules.js`合格。

### タスク6: 図形を作り直す規則で線の位置を受け継ぐ・中央にする
*   **指示** :
    *   `PathCornerRules`（`new Path(…, data.segments, newCorners)`の箇所）：第8引数に`data.strokePosition`を渡す（角の切り替えは閉じているかを変えないので受け継ぐ）。
    *   `PathSegmentKindRules`：`buildCurvedPath`の`make`と`buildStraightenedPath`の`new Path`に第8引数`data.strokePosition`。`buildLineFromCurve`は変えない（直線＝中央）。JSDocに1行ずつ。
    *   `PathVertexRules`：`outlineSourceOf`の`'rect'`に`...(data.strokePosition !== undefined ? { strokePosition: data.strokePosition } : {})`（キーが無いときは足さない）を足し、typedef`OutlineSource`に`@property {string} [strokePosition]`（閉じた輪郭の線の位置。`toJSON()`が書いたときだけ）を足す。`'path'`は今の展開で写る。点を足す組み立て（`new Path(points, source.closed, …, segments, corners)`）と点を消す`build`の`new Path`に第8引数`source.strokePosition`（開いた線になる場合はコンストラクタが`null`にする）。`buildRemovedCurve`は変えない。
    *   `PathJoinRules`：コードは変えない。`buildClosedPath`・`assembleOpenPath`・`buildLineOrPath`・`buildDrawnDraft`のJSDocに「線の位置は渡さない（結果は中央。開いた線を閉じても見た目を変えない／開いた線は線の位置を選べない。始点に戻って閉じた線は`VectorModel.replaceDraft`が直前に使った値を当てる）」を、それぞれに合う形で1行書く。
    *   `PathSplitRules`：コードは変えない。`pieceToPath`のJSDocに「線の位置は渡さない（開いた線は線の位置を選べず中央。閉じた図形を分割・区間の削除で開いた線にすると中央になる）」を書く。
    *   テスト（各ファイルに足す。内側か外側の閉じた図形を元にする）：
        *   角の切り替え：閉じたパス（外側）の計画の`path.strokePosition`が外側。
        *   区間の種類の切り替え：閉じたパス（内側）を曲線に・直線にした結果が内側。開いたパスは`null`。
        *   頂点の追加：矩形（内側）に点を足した閉じたパスが内側、閉じたパス（外側）が外側。
        *   頂点の削除：閉じたまま（4点の閉じたパスから1点。残り3点で`buildRemovedPath`は閉じたまま）が受け継ぐ。3点の閉じたパスから1点、または4点の閉じたパスから隣り合う2点を消すと（どちらも残り2点で、`buildRemovedPath`は開いた線を返す）開いた線になり、`strokePosition`が`null`。（3点の閉じたパスから2点を消すと残り1点で図形ごと`null`になるので、このテストには使わない。）
        *   分割・区間の削除：閉じたパス・矩形（内側）の結果がすべて`null`。
        *   閉じる：開いたパス・弧1本を閉じた結果が`'center'`。結合（2本）の結果が`null`。
*   **作業内容** :
    *   `PathCornerRules.planCornerToggle`・`PathSegmentKindRules`（`buildCurvedPath`・`buildStraightenedPath`。`buildLineFromCurve`は渡さない）・`PathVertexRules`（`outlineSourceOf`の`'rect'`にキーがあるときだけ`strokePosition`を写す・typedef`OutlineSource`に`strokePosition`・点の追加と`buildRemovedPath`の`new Path`に`source.strokePosition`。`buildRemovedCurve`は渡さない）で第8引数に元の値を渡した。`PathJoinRules`（`buildClosedPath`・`assembleOpenPath`・`buildLineOrPath`・`buildDrawnDraft`）・`PathSplitRules.pieceToPath`はコード変更なしでJSDocに「線の位置は渡さない」を書いた。
    *   テスト15件を各ファイルの末尾に追加（`PathCornerRules.test.js`2・`PathSegmentKindRules.test.js`3・`PathVertexRules.insert.test.js`3・`PathVertexRules.remove.test.js`3・`PathSplitRules.split.test.js`1・`PathSplitRules.segments.test.js`1・`PathJoinRules.close.test.js`2）。`node --test`全件合格（4607）、`node tools/check-rules.js`合格。

### タスク7: 作業データの版を6に上げ、版5→6の移行を足す
*   **指示** :
    *   `CURRENT_DOCUMENT_VERSION = 6`。
    *   `migrateVersion5To6(doc)`を足す（`migrateVersion4To5`と同じ形の再帰）：`shapes`の要素を再帰でたどり、`type: 'group'`のプレーンオブジェクトは`children`が配列ならその中を同じく写し（配列でなければそのまま）、ほかのプレーンオブジェクト（図形の要素）は`strokePosition`のキーを除いた新しいオブジェクトにする（キーが無ければそのまま返してよい）。プレーンオブジェクトでない要素・配列でない`shapes`はそのまま。`{ ...doc, version: 6, shapes }`を返す。引数を書き換えない。JSDocに、版5以前に線の位置の意味は無いこと、版を上げた理由（古いエディタ（版5まで）が線の位置を未知のキーとして黙って捨てると中央で開いて見た目が変わるため。版を上げれば全体が断られる）を書く。
    *   `MIGRATIONS`へ`5: migrateVersion5To6`、「現時点の登録」に1行足す。
    *   typedef`DocumentData`のJSDoc：「現行版6」、図形の要素を`{ type, id, points, strokeColor, strokeWidth, (strokePosition), fillColor, name, visible, locked }`にし、線の位置の持ち方（2章「データでの持ち方」の作業データの項。`'inside'`・`'outside'`のときだけ書く・キーが無ければ中央・`'center'`も受理・ほかは図形のエラー（読み飛ばし）・開いた線では中央）を書く。`@property version`の「現行版の5」を6に。
    *   テスト：
        *   `DocumentSerializer.migration.test.js`：版5の作業データ（図形の要素とフォルダの`children`の中の図形の要素に`strokePosition: 'inside'`を持たせたもの・持たないもの）を読むと、閉じた図形は`'center'`・開いた線は`null`／移行が引数を書き換えない／版6の上限（版7は断る）。
        *   `DocumentSerializer.roundtrip.test.js`：内側・外側の四角・円・閉じたパスの往復（`serialize`の出力に`strokePosition`があり、`deserialize`で保つ）。中央の図形の要素にキーが無い。
        *   出力の版（`version: 5`の期待値）を6へ直す（入力として版5を読ませているテストは直さない）。
*   **作業内容** :
    *   `DocumentSerializer.js`：`CURRENT_DOCUMENT_VERSION = 6`、`migrateVersion5To6`（フォルダの`children`の中も再帰で、図形の要素から`strokePosition`のキーを除く。引数は書き換えない）、`MIGRATIONS[5]`と「現時点の登録」、typedef`DocumentData`（現行版6・図形の要素のキー列と線の位置の持ち方）を直した。
    *   版の期待値を5から6へ直したテスト（出力の版だけ。入力として版5を読ませる箇所は直していない）：`test/check/SpriteCheckInspector.test.js`・`test/edit/ItemStateEditor.test.js`・`PathSplitEditor.items.test.js`・`PathVertexEditor.items.test.js`・`TransformInputEditor.test.js`・`test/io/DocumentSerializer.collapsed.test.js`・`DocumentSerializer.compound.test.js`・`DocumentSerializer.items.test.js`・`DocumentSerializer.roundtrip.test.js`・`SpriteSerializer.items.test.js`・`SpriteSerializer.source.test.js`・`SpriteSerializer.test.js`・`SpriteSerializer.visibility.test.js`。「版6以上は全体失敗」の2件（`compound`・`items`）は「版7以上」（入力を`doc(7, [])`）に直した。
    *   テスト9件を追加：`DocumentSerializer.migration.test.js`に5件（版5の図形が持つ`strokePosition`は捨てられ閉じた図形は中央・開いた線は`null`（フォルダの中も）／キーなしでも同じ／引数を書き換えない／`children`が配列でないフォルダは1件の読み飛ばし／版6は読め版7は断る）、`DocumentSerializer.roundtrip.test.js`に4件（内側・外側の四角・円・閉じたパスの往復2件・中央はキーなし・キー順）。`node --test`全件合格（4616）、`node tools/check-rules.js`合格。

### タスク8: 複合パスのスタイルに線の位置を足す（`CompoundPathRules`）
*   **指示** :
    *   `CompoundPathRules`：typedef`CompoundStyle`に`@property {*} strokePosition - 線の位置（一番下の図形の値をそのまま。開いた線なら`null`＝中央）`、`listCompoundPaths`の`style`に`strokePosition: base.strokePosition`を足す。先頭の責務定義の「共通プロパティのスタイル3つ」を「共通プロパティのスタイル（線の色・太さ・線の位置・塗りの色）」にする。
    *   ほかのファイルのコードは変えない（`SpriteSerializer.buildCompoundPathElement`・`CompoundPathRenderer`・`ShapeStyleEditor.applyStyle`は`style`の項目を名前で読むので、`strokePosition`が加わっても動きは変わらない）。
    *   テスト：
        *   `CompoundPathRules.test.js`：`style`に`strokePosition`が入る（一番下の図形の値・開いた線は`null`）。`style`を丸ごと比べる期待値を直す。
        *   ほかのテストで複合パスの`style`を丸ごと比べて落ちる期待値に`strokePosition`を足す（`node --test`で落ちたものだけ。観点は変えない）。
*   **作業内容** :
    *   `CompoundPathRules.js`：typedef`CompoundStyle`に`strokePosition`、`listCompoundPaths`の`style`に`strokePosition: base.strokePosition`を足し、先頭の責務定義を「共通プロパティのスタイル（線の色・太さ・線の位置・塗りの色）」にした。
    *   テスト：`CompoundPathRules.test.js`の`style`を丸ごと比べる期待値1件に`strokePosition: 'center'`を足し、2件を追加（一番下が内側の四角なら`'inside'`／一番下が開いた線なら`null`）。ほかのファイルで落ちたテストは無く、直したのは`CompoundPathRules.test.js`だけ。`node --test`全件合格（4618）、`node tools/check-rules.js`合格。

### タスク9: 書き出し形式の版6・描画要素の線の位置・線を含む外枠（`SpriteSerializer`）
*   **指示** :
    *   `SpriteSerializer`：
        *   `SPRITE_FORMAT_VERSION = 6`、JSDocに「版6以降は、閉じた要素と`compoundPath`に線の位置`strokePosition`（`'inside'`・`'outside'`）を持つ（古い読み手は未知のキーとして無視すると線を中央に描き、見た目と外枠が変わるため、版を分けている。`checkFormat`は版1〜6を受理する）」を足し、版5の行の「`checkFormat`は版1〜5を受理する」を外す（受理範囲は版6の行に書く）。
        *   typedef`DrawElement`：共通のキーに`strokePosition`（任意）を足し、キー列を`…, strokeColor, strokeWidth, (strokePosition), fillColor`にする（`compoundPath`も）。2章「データでの持ち方」の描画要素の項（持つ要素・中央は書かない・読む側は`'inside'`・`'outside'`以外を中央・`kind`・`closed`を見ない）を書く。`@property {string} [strokePosition]`を足す。`SpriteData`の「版5」「現行は5」を6に。
        *   `export function resolveElementStrokePosition(strokePosition)` → `'inside'|'center'|'outside'`：`'inside'`・`'outside'`ならそのまま、ほかは`'center'`（JSDoc：描画要素の線の位置の読み方の唯一の箇所。使う側は外枠の計算と`DrawElementReader`。書き出したJSの`draw`の読み方と同じ）。
        *   非公開`strokeOutset(element)` → `number`：`resolveStrokeWidth(element.strokeWidth)`を`w`として、内側0・外側`w`・中央`w / 2`。
        *   `#computeBounds`：`half`を`includeStroke && typeof element.strokeColor === 'string' ? strokeOutset(element) : 0`にする。JSDoc（広げ方・`miter`の尖りは今のまま含めない（内側では`clip`で起きない）・線の端と長さ0の線の保守的な値）を直す。`computeShapesBounds`のJSDocに「複合パスの中の図形は図形ごとの線の位置で求める（`serialize`は複合パスのスタイル＝一番下の図形の値）ため、わずかに違い得る」を今の線の太さの文に足す。`computeShapesGeometryBounds`のJSDocの「線の太さの半分ずつ内側」を「線の位置に応じた分だけ内側（内側の線では同じ）」に直す。
        *   `buildCompoundPathElement`：輪郭から`strokePosition`も除き（`const { strokeColor, strokeWidth, strokePosition, fillColor, ...outline }`）、要素を`{ kind, outlines, strokeColor, strokeWidth, ...(内側・外側なら { strokePosition: unit.style.strokePosition }), fillColor }`にする（判定は`resolveElementStrokePosition(unit.style.strokePosition) !== 'center'`）。`@param unit`の`style`の型に`strokePosition`を足す。
        *   クラスのJSDocの「知っているのは描画要素の`kind`の語彙と形の項目名（外枠の計算で`strokeColor`が文字列かを見る）」に「線の位置」を足す。
    *   テスト：
        *   `SpriteSerializer.test.js`：内側・外側の四角・円・閉じたパスの要素に`strokePosition`があり、キーが`strokeWidth`の直後／中央・開いた線にキーが無い／`formatVersion`が6／`checkFormat`で6は`'supported'`・7は`'unsupportedVersion'`／`bounds`（太さ4の四角で、内側＝形の範囲そのもの・中央＝2ずつ広い・外側＝4ずつ広い。線なしは広げない）／`computeShapesBounds`が同じ値／`computeShapesGeometryBounds`は線の位置で変わらない／`resolveElementStrokePosition`（`'inside'`・`'outside'`はそのまま、`'center'`・未知の値・`undefined`は`'center'`）。
        *   `SpriteSerializer.compound.test.js`：一番下が内側の閉じた図形の複合パスの要素に`strokePosition`、輪郭に`strokePosition`が無い、一番下が開いた線ならキーなし、`bounds`が線の位置で広がる。
        *   出力の`formatVersion: 5`の期待値を6へ直す（`node --test`で落ちたものだけ）。
*   **作業内容** :
    *   `SpriteSerializer.js`：`SPRITE_FORMAT_VERSION`を6にし、JSDocに版6の行（`checkFormat`は版1〜6を受理）を足して版5の行から受理範囲の文を外した。typedef`DrawElement`にキー列（`(strokePosition)`）・`strokePosition`の持ち方の段落・`@property`を、`SpriteData`の版を6に。`export function resolveElementStrokePosition`と非公開`strokeOutset`を足し、`#computeBounds`の`half`を`strokeOutset(element)`にした（内側0・中央は太さの半分・外側は太さの全部）。`buildCompoundPathElement`は輪郭から`strokePosition`も除き、複合パスのスタイルが内側・外側のときだけ`strokeWidth`の直後に`strokePosition`を書く。`computeShapesBounds`・`computeShapesGeometryBounds`・`#computeBounds`・クラスのJSDocを直した。
    *   テスト：`SpriteSerializer.test.js`に`describe`1件・6件を追加（キーの有無と並び・`bounds`の広がり・線なし・`computeShapes*Bounds`・`resolveElementStrokePosition`）、`SpriteSerializer.compound.test.js`に`describe`1件・4件を追加。先頭の責務の記述に線の位置を足した。版5を6にした期待値の直し：`test/io/SpriteSerializer.test.js`・`SpriteSerializer.compound.test.js`・`SpriteSerializer.items.test.js`・`SpriteSerializer.visibility.test.js`・`FileContentReader.test.js`・`test/edit/CompoundPath.flow.test.js`・`TransformInputEditor.test.js`（`checkFormat`の「6がunsupportedVersion」の期待は7へ）。`node --test`全件合格（4628。追加10件）、`node tools/check-rules.js`合格。

### タスク10: 描画要素からの組み立てで線の位置を読む（`DrawElementReader`）と書き出しの往復のテスト
*   **指示** :
    *   `DrawElementReader`：`import { resolveStrokeWidth, resolveElementStrokePosition } from './SpriteSerializer.js';`。`readStyle`の戻り値に、`resolveElementStrokePosition(element.strokePosition)`が`'center'`でなければ`strokePosition`を足す（`strokeWidth`の直後。`fillable`に関わらず写し、開いた要素は図形のコンストラクタが`null`にする、とJSDocに書く。戻り値の型を直す）。`toCompoundPathShapeData`の変換関数へ渡すオブジェクトに`strokePosition: element.strokePosition`を足す（全輪郭へ写す。効くのは閉じた輪郭だけ）。JSDocを直す。
    *   テスト：
        *   `DrawElementReader.test.js`・`DrawElementReader.compound.test.js`：`strokePosition`が`'inside'`・`'outside'`の閉じた要素の図形データにキー、`'center'`・未知の値・キーなしはキーなし、`compoundPath`の各輪郭の図形データへ写る。
        *   `SpriteRoundTrip.test.js`：内側・外側の閉じた図形が、要素→図形データ→図形（`ShapeFactory.fromJSON`）で同じ線の位置に戻る（開いた要素に`strokePosition`があっても図形は`null`）。
*   **作業内容** :
    *   `DrawElementReader.js`：`resolveElementStrokePosition`をimportし、`readStyle`が`'inside'`・`'outside'`のときだけ`strokeWidth`の直後に`strokePosition`を足す（`fillable`に関わらず写し、開いた要素は図形のコンストラクタが`null`にする）。`toCompoundPathShapeData`の変換関数へ渡すオブジェクトに`strokePosition: element.strokePosition`を足した。JSDocを直した。
    *   テスト7件を追加：`DrawElementReader.test.js`に3件（閉じた要素の内側・外側がキーとして写りキー順・中央／未知／キーなしはキーなし・開いた要素は図形で`null`）、`DrawElementReader.compound.test.js`に2件（全輪郭へ写る・中央等はキーなし）、`SpriteRoundTrip.test.js`に2件（内側・外側の四角・円・閉じたパスが要素→図形データ→図形で戻る・開いた要素に値があっても`null`）。3ファイルの先頭の責務の記述に線の位置を足した。`node --test`全件合格（4635。追加7件）、`node tools/check-rules.js`合格。

### タスク11: 複合パスの描画と書き出したJSの`draw`を線の位置で描き分ける（図形の`draw`とそろえる）
*   **指示** :
    *   `CompoundPathRenderer`：
        *   `export const OUTSIDE_STROKE_CLIP_EXTENT = 1e6;`（JSDoc：外側の線の`clip`に足す四角の半分の幅。`shapes/StrokePosition.js`の同名の非公開の定数と同じ値であるべき別の定義。`io/CodeExporter.js`が書き出すJSへ埋め込む。ずれると一致テストが落ちる）。
        *   `drawCompoundPath`の線の部分を、`style.strokePosition`が`'inside'`なら`ctx.save()`→`ctx.clip('evenodd')`→`strokeStyle`→`lineWidth = style.strokeWidth * 2`→`stroke()`→`ctx.restore()`、`'outside'`なら`ctx.save()`→`ctx.rect(-E, -E, E * 2, E * 2)`→`ctx.clip('evenodd')`→`ctx.beginPath()`→中の図形ごとに`appendOutline(ctx)`→`strokeStyle`→`lineWidth = style.strokeWidth * 2`→`stroke()`→`ctx.restore()`、それ以外（`'center'`・`null`・`undefined`）は今のまま。JSDocに描き分け（内側も外側も`evenodd`で塗りと同じ規則。一番下の図形が開いた線なら中央）と、`StrokePosition.strokeCurrentPath`・`DRAW_SOURCE`の`drawCompoundPath`と並びをそろえることを書く。`@param compound`の`style`の型に`strokePosition`を足す。
    *   `CodeExporter`：
        *   `import { OUTSIDE_STROKE_CLIP_EXTENT } from '../core/CompoundPathRenderer.js';`。`toModuleText`で`DEFAULT_STROKE_WIDTH`の行の直後に`` `const STROKE_CLIP_EXTENT = ${JSON.stringify(OUTSIDE_STROKE_CLIP_EXTENT)};` ``の行を足す（この行のテンプレート文字列は`toModuleText`の中で、`DRAW_SOURCE`の中ではない）。`DRAW_SOURCE`のJSDocの「スプライトデータ（`spriteData`）と`DEFAULT_STROKE_WIDTH`は…前に別途埋め込まれる」に`STROKE_CLIP_EXTENT`を足す。
        *   `DRAW_SOURCE`に関数`traceOutlines(ctx, outlines)`（今の`drawCompoundPath`の輪郭ごとの`ellipse`の`moveTo`＋`traceElement`のループをそのまま移す）と、`strokeOutline(ctx, element, evenOdd, retrace)`（太さを今の式で`width`に求め、`element.strokePosition === 'inside'`なら`save`→`evenOdd ? ctx.clip('evenodd') : ctx.clip()`→`strokeStyle`→`lineWidth = width * 2`→`stroke`→`restore`、`=== 'outside'`なら`save`→`ctx.rect(-STROKE_CLIP_EXTENT, -STROKE_CLIP_EXTENT, STROKE_CLIP_EXTENT * 2, STROKE_CLIP_EXTENT * 2)`→`ctx.clip('evenodd')`→`ctx.beginPath()`→`retrace()`→`strokeStyle`→`lineWidth = width * 2`→`stroke`→`restore`、それ以外は今の中央の命令）を足し、各関数のコメント（JSDoc形式）を書く。`drawElement`の線は`strokeOutline(ctx, element, false, () => traceElement(ctx, element))`、`drawCompoundPath`は輪郭を`traceOutlines(ctx, outlines)`で組み立て、線は`strokeOutline(ctx, element, true, () => traceOutlines(ctx, outlines))`。`drawElement`・`drawCompoundPath`のコメントに線の位置の描き分けを書く。テキストの中で`import`・テンプレート文字列・外部の名前を使わない（今の決まり）。
    *   テスト：
        *   3つのテストの記録する偽のctxに`clip`・`rect`のメソッドを足す（`CodeExporter.test.js`の`createRecordingCtx`、`CodeExporter.compound.test.js`の同等の関数、`CompoundPathRenderer.test.js`の`makeCtx`に`save`・`restore`も）。
        *   `CodeExporter.test.js`の見た目の一致：内側・外側の四角・円・閉じたパス・閉じた曲線のパス（塗りあり・なし、半透明の線の色）と、中央・開いた線との混在。手で組み立てた要素：`strokePosition`が`'center'`・未知の値・キーなしは中央の命令、`'inside'`は`clip()`（引数なし）、`'outside'`は`rect`の引数が`-1e6, -1e6, 2e6, 2e6`。
        *   `CodeExporter.compound.test.js`：一番下が内側・外側の閉じた図形の複合パスで、`drawCompoundPath`（エディタ）と書き出しの`draw`の命令が一致。
        *   `CompoundPathRenderer.test.js`：内側・外側・`null`の命令の並び。
*   **作業内容** :
    *   `CompoundPathRenderer.js`：`export const OUTSIDE_STROKE_CLIP_EXTENT = 1e6`を足し、`drawCompoundPath`の線を`style.strokePosition`で描き分けた（`'inside'`＝`save`→`clip('evenodd')`→太さ×2→`stroke`→`restore`／`'outside'`＝`save`→`rect`→`clip('evenodd')`→`beginPath`→各図形の`appendOutline`→太さ×2→`stroke`→`restore`／それ以外は今のまま）。先頭の責務の記述・JSDoc（描き分け・`strokeCurrentPath`・`DRAW_SOURCE`と並びをそろえること・`compound`の`style`の型）を直した。
    *   `CodeExporter.js`：`OUTSIDE_STROKE_CLIP_EXTENT`をimportし、`toModuleText`で`DEFAULT_STROKE_WIDTH`の行の直後に`const STROKE_CLIP_EXTENT = …;`の行を足した。`DRAW_SOURCE`に`traceOutlines`・`strokeOutline`を足し、`drawElement`は`strokeOutline(ctx, element, false, …traceElement…)`、`drawCompoundPath`は`traceOutlines`で組み立てて`strokeOutline(ctx, element, true, …traceOutlines…)`で線を描く（内側の`clip`は図形が引数なし・複合パスが`'evenodd'`）。`DRAW_SOURCE`・`drawElement`・`drawCompoundPath`のコメントを直した。
    *   `StrokePosition.js`のJSDocとの整合：同ファイルの「`test/io/CodeExporter.test.js`の一致テストが落ちる」「`core/CompoundPathRenderer.js`の`OUTSIDE_STROKE_CLIP_EXTENT`」の記述は、そのとおりの実装・テストになったので変更していない（`StrokePosition.js`は変えていない）。
    *   テスト17件を追加：`CodeExporter.test.js`に8件（内側・外側それぞれの図形一式・半透明の線の一致で4件、中央・開いた線との混在1件、手で組み立てた要素3件）、`CodeExporter.compound.test.js`に5件、`CompoundPathRenderer.test.js`に4件。3ファイルの偽のctxに`clip`・`rect`（`CompoundPathRenderer.test.js`は`save`・`restore`も）を足し、`CodeExporter.compound.test.js`の`outlineOf`は輪郭から`strokePosition`も除くように直した。`CompoundPathRenderer.test.js`・`CodeExporter.test.js`・`CodeExporter.compound.test.js`の先頭の責務の記述に線の位置を足した。`node --test`全件合格（4652。追加17件）、`node tools/check-rules.js`合格。

### タスク12: 直前に使った値に線の位置（初期は内側）を足し、新しく描く図形へ当てる
*   **指示** :
    *   typedef`NewShapeStyle`に`@property {string} strokePosition 線の位置（'inside'|'center'|'outside'。線の位置を選べる図形にだけ当たる）`。`DEFAULT_NEW_SHAPE_STYLE`に`strokePosition: 'inside'`（JSDocに「線の位置の初期は内側（保存しない。ページを開き直すと内側）」）。`NEW_SHAPE_STYLE_KEYS`・`SHAPE_STYLE_KEYS`に`'strokePosition'`を足す。`#toShapeStyle`の戻り値に`strokePosition: s.strokePosition`。
    *   `#assignShapeStyle`：`strokePosition`のキーは、図形の今の`strokePosition`が文字列（線の位置を選べる図形。決めるのは`shapes/StrokePosition.js`の`resolveStrokePosition`）のときだけ代入する（開いた線の`null`に値を入れない）。JSDocに理由（作成途中の直線・曲線・弧・開いたパスに直前に使った値の線の位置を入れないため。選べるかを`isFillable()`・種別から決め直さない）を書く。
    *   typedef`ShapeStyleChange`の`style`の型、`updateShapeStyles`・`startDraft`・`replaceDraft`・`updateNewShapeStyle`（受理するキーが6つ）・クラスのJSDoc（「共通プロパティの`strokeColor`・`strokeWidth`・`fillColor`の3つだけを書く」→`strokePosition`を加えた4つ、`strokePosition`は選べる図形だけ）を直す。値は検証しない（今のまま）。`updateShapeStyles`の戻り値は今のまま「見つかった図形の数」（線の位置を代入しなかった図形も数える）とJSDocに書く。
    *   テスト（`VectorModel.style.test.js`・`VectorModel.replaceDraft.test.js`に足す）：既定の直前に使った値に`strokePosition: 'inside'`／`updateNewShapeStyle({ strokePosition })`で変わり、作成途中の四角へも当たる／`startDraft('rect')`・`('circle')`の作成途中の図形が内側、`('line')`・`('arc')`・`('curve')`は`null`／`replaceDraft`に閉じたパスを渡すと内側、開いたパスは`null`／`updateShapeStyles`で四角へ`strokePosition`が入り、直線は`null`のまま。
    *   直前に使った値の全体（`getNewShapeStyle()`の期待値の文字通りのオブジェクト）・`startDraft`で描いた四角・円の図形データを丸ごと比べる期待値に`strokePosition`を足す（`node --test`で落ちたものだけ。観点は変えない）。
*   **作業内容** :
    *   `VectorModel.js`：`NewShapeStyle`に`strokePosition`、`DEFAULT_NEW_SHAPE_STYLE`に`strokePosition: 'inside'`（JSDocに初期は内側・保存しない）、`NEW_SHAPE_STYLE_KEYS`・`SHAPE_STYLE_KEYS`に`'strokePosition'`、`#toShapeStyle`の戻り値に`strokePosition`を足した。`#assignShapeStyle`は`strokePosition`のキーを、図形の今の`strokePosition`が文字列のときだけ代入する（開いた線の`null`には入れない。理由と「`isFillable()`・種別から決め直さない」をJSDocに書いた）。`ShapeStyleChange`の型・`startDraft`・`replaceDraft`・`updateNewShapeStyle`（6つのキー）・`updateShapeStyles`（戻り値は見つかった図形の数のまま。開いた線も数えるとJSDocに書いた）・クラスのJSDoc（共通プロパティ4つ）を直した。
    *   テスト4件を追加：`VectorModel.style.test.js`に3件（`updateNewShapeStyle`で線の位置が変わり作成途中の四角へ当たる／`startDraft`の四角・円は内側・直線・弧・曲線は`null`・直前に使った値を変えた後の値・確定後／`updateShapeStyles`で四角へ入り直線は`null`のまま）、`VectorModel.replaceDraft.test.js`に1件（閉じたパスは内側・開いたパスは`null`・値を変えた後の閉じたパスはその値）。既定の直前に使った値の期待値に`strokePosition: 'inside'`を足した。直したファイル：`test/core/VectorModel.style.test.js`・`test/edit/ShapeStyleEditor.test.js`（`getNewShapeStyle()`の期待値10行）。2つのテストの先頭の責務の記述に線の位置を足した（`VectorModel.replaceDraft.test.js`は直前に使った値の当て込みに線の位置を含める形）。`node --test`全件合格（4656。追加4件）、`node tools/check-rules.js`合格。
    *   diff監査の指摘（軽微）を直した：`VectorModel.js`の`DEFAULT_NEW_SHAPE_STYLE`のJSDocで、番号付きの太さ2pxの定義の一覧に混ざっていた`strokePosition`の行（番号「4.」の重複）を、番号なしの文にして一覧の外に出した。
    *   REQ要件3の確認（直線・曲線のツールで始点に戻って閉じたパスが、新しく描いた図形として直前に使った値の線の位置になること）：`EndpointSnapper`は閉じるとき`replaceDraft`と`commitDraft`を呼び（`EndpointSnapper.js`のJSDocと実装）、`PathJoinRules.buildDrawnDraft`は線の位置を渡さない（既定`'center'`）。`replaceDraft`が`#assignShapeStyle(shape, #toShapeStyle())`で、閉じたパス（`strokePosition`が文字列）には直前に使った値（初期は内側）を当てるので、そのとおりになる。`VectorModel.replaceDraft.test.js`の追加テスト（閉じたパス→内側、値を`'outside'`に変えた後の閉じたパス→外側、開いたパスは`null`のまま）で確かめた。`PathJoinRules.buildDrawnDraft`のJSDocの記述は変えていない（実装と合っている）。

### タスク13: スタイルの反映・スポイト・オプションバーの表示内容に線の位置を足す
*   **指示** :
    *   `StylePanelRules`：
        *   非公開`STROKE_POSITION_VALUES = Object.freeze(['inside', 'center', 'outside'])`（JSDoc：`shapes/StrokePosition.js`の値と同じ並びであるべき別の定義。`edit/`は`shapes/`をimportできない）。`export function isStrokePosition(value)`（3つのどれかなら真）。
        *   `export function selectStrokePositionShapes(shapes)` → 新しい配列：`typeof shape.strokePosition === 'string'`の図形だけ（JSDoc：`edit/`で「線の位置を選べる図形」を読む唯一の箇所。選べるかは`shapes/StrokePosition.js`の`resolveStrokePosition`が図形の値に表した結果を読み、`isFillable()`から決め直さない）。
        *   typedef：`StrokeOptionView`（`{value: string|null, disabled: boolean}`。`value`の`null`はどれも押し込みにしない）、`StrokeOptionsView`（`{position: StrokeOptionView}`。線の設定の小パネルの選択の欄ごとの表示。`palette/StrokeSettingsPanel.js`の`StrokeSettingsView`（欄の名前→表示内容の汎用の型`Object<string, StrokeSettingsOptionView>`）の各欄の形が`StrokeOptionView`と同じ内容。欄の中身の形を変えるときは両方をそろえる）。`StylePanelView`に`@property {StrokeOptionsView} strokeOptions`。`PanelNewShapeStyle`に`strokePosition`。`StyleApplication`に`@property {(string|null)} [strokePosition]`（`isStrokePosition`が真のときだけ当てる。`null`＝手本が線の位置を選べない形）。
        *   `buildStylePanelView`の戻り値に`strokeOptions: { position: … }`（2章「要件1」の押せる/押し込みの判定。選んでいないときの`value`は`isStrokePosition(newShapeStyle.strokePosition) ? その値 : null`）。非公開の関数に切り出してよい。JSDocに判定を書く。
        *   `sampleStyleFromShape`：`typeof shape.strokePosition === 'string'`なら`style.strokePosition = shape.strokePosition`（判定は`selectStrokePositionShapes`と同じ読み方。非公開の述語を共有してよい）。JSDocの「読むのは…」を直す。
    *   `ShapeStyleEditor`：`isStrokePosition`・`selectStrokePositionShapes`をimportに足す。
        *   `setStrokePosition(position)` → `boolean`：2章「要件6」のとおり。
        *   `applyStyle`：`hasPosition = isStrokePosition(style.strokePosition)`。3項目＋線の位置のどれも無ければ`false`。反映先があれば`selectStrokePositionShapes(targets.shapes)`の図形の`styleById`へ`strokePosition`を足す（色・太さと同じ1件）。直前に使った値へ`newShapeStyle.strokePosition = style.strokePosition`。JSDocを直す。
        *   先頭の責務定義・クラスのJSDoc（「図形の共通プロパティのスタイル3つ」→線の位置を加えた4つ、線の位置の反映先は線の位置を選べる図形だけ）を直す。`getPanelView`は今のまま（表示内容に`strokeOptions`が加わる）。
    *   `StyleEyedropper`：コードは変えない。クラスのJSDocに、手本が閉じた図形なら線の位置も取り込むこと（開いた線は取り込まない＝`sampleStyleFromShape`）、複合パスは`compound.style`の`strokePosition`（`null`なら`applyStyle`が当てない）を書く。
    *   テスト：
        *   `StylePanelRules.test.js`：`isStrokePosition`、`selectStrokePositionShapes`、`buildStylePanelView`の`strokeOptions.position`（選んでいない＝直前に使った値／閉じた図形がそろう／そろわない＝`null`／開いた線だけ＝`{null, true}`／開いた線と閉じた図形の混在＝閉じた図形だけで決める）、`sampleStyleFromShape`（閉じた図形は`strokePosition`あり、開いた線はキーなし）。表示内容を丸ごと比べる期待値に`strokeOptions`を足す。
        *   `ShapeStyleEditor.test.js`：`setStrokePosition`（閉じた図形を選んで1件の取り消しで戻る・直前に使った値も変わる／開いた線との混在は閉じた図形だけ変わる／開いた線だけは`false`で何も変えない／選んでいないと直前に使った値だけ（記録しない）／不正な値は`false`）、`applyStyle`の`strokePosition`（キーなし・`null`は変えない）、`resetColors`（`D`）で線の位置が変わらない。
        *   `StyleEyedropper.test.js`：閉じた図形の手本で、選んでいる閉じた図形と直前に使った値へ当たり開いた線は変わらない／開いた線の手本で線の位置が変わらない／複合パスの手本（一番下が閉じた図形・開いた線）。
        *   `CompoundStyle.test.js`・`EditableTargets.style.test.js`：複合パスの中の図形を選んで`setStrokePosition`すると一番下の図形へ入る（一番下が開いた線なら`false`）、ロック・非表示の図形は変わらない。
*   **作業内容** :
    *   `StylePanelRules.js`：非公開`STROKE_POSITION_VALUES`、`isStrokePosition`、`selectStrokePositionShapes`（非公開の述語`canSelectStrokePosition`を`sampleStyleFromShape`と共有）、typedef`StrokeOptionView`・`StrokeOptionsView`、`StylePanelView.strokeOptions`、`PanelNewShapeStyle.strokePosition`、`StyleApplication.strokePosition`を足した。`buildStylePanelView`は非公開`buildPositionOptionView`で`strokeOptions.position`を求める（選んでいない＝直前に使った値／選べる図形がそろえばその値・そろわなければ`null`／開いた線だけ＝`{null, true}`）。`sampleStyleFromShape`は`strokePosition`が文字列のときだけ取り込む。先頭の責務の記述・各JSDocを直した。
    *   `ShapeStyleEditor.js`：`setStrokePosition`を足し、`applyStyle`が`isStrokePosition`のときだけ選べる図形と直前に使った値へ線の位置を当てるようにした。先頭のクラスのJSDocを共通プロパティのスタイル4つに直した（先頭の責務定義の文は変えていない）。`getPanelView`は変えていない。
    *   `StyleEyedropper.js`：JSDocに「取り込む項目」の段落を足しただけ（コードは変えていない）。
    *   テスト28件を追加（`node --test`は4656→4684、全件合格。`node tools/check-rules.js`合格）：`StylePanelRules.test.js`に12件、`ShapeStyleEditor.test.js`に9件、`StyleEyedropper.test.js`に2件、`CompoundStyle.test.js`に3件、`EditableTargets.style.test.js`に2件。表示内容を丸ごと比べる期待値の直し（`strokeOptions`の追加と、`NEW_STYLE`・直前に使った値の例への`strokePosition`の追加、`sampleStyleFromShape`の期待値への`strokePosition: 'center'`）は`test/edit/StylePanelRules.test.js`だけ（ほかに落ちたテストは無い）。追加したテストのファイルの先頭の責務の記述に線の位置を足した。

### タスク14: 線の設定の小パネル（画面・UI部品`palette/StrokeSettingsPanel.js`・配線）
*   **指示** :
    *   `index.html`：2章「要件1」の画面のとおり（HTML・覆い・CSS・配色の定義のコメント・幅の見積もりのコメント）。小パネルの中の欄（`data-stroke-option="position"`の`div`）の直前のHTMLコメントに、開閉する部品（`palette/StrokeSettingsPanel`）・選択の欄の書き方（`data-stroke-option`・`data-value`）と、**選択の欄を足す手順**（手順の本体はここだけに書く）：①この小パネルに`data-stroke-option="<名前>"`の欄（見出しと`data-value`のボタン）を足す②`edit/StylePanelRules.js`の`strokeOptions`の項目とtypedef`StrokeOptionsView`（`palette/StrokeSettingsPanel.js`・`palette/OptionBarStyleGroup.js`の型は欄の名前を問わない汎用の型なので、欄を足しても直さない）③`edit/ShapeStyleEditor.js`の変更メソッド④`main.js`の`onOptionSelect`へ`<名前>: (value) => …`の1行⑤テスト（`StylePanelRules`・`ShapeStyleEditor`）。`palette/StrokeSettingsPanel.js`のコードは変えない。CSSは`.menu-backdrop`のルールの後に置き、z-indexの理由（覆い3＝メニューバー2より手前、小パネル4、開いている間の上端の2行の重なり）をコメントに書く。
    *   `palette/StrokeSettingsPanel.js`（新規。importなし）：
        *   typedef `StrokeSettingsOptionView`（`{value: string|null, disabled: boolean}`）・`StrokeSettingsView`（`Object<string, StrokeSettingsOptionView>`。各欄の形（`StrokeSettingsOptionView`）が`edit/StylePanelRules.js`の`StrokeOptionView`と同じ内容の二重定義。欄の中身の形を変えるときは両方をそろえる。欄の名前の一覧は持たない汎用の型）・`StrokeSettingsPanelActions`（`onOptionSelect: Object<string, (value: string) => *>`。欄の名前ごとの関数）。
        *   `constructor(hostElement, actions)`：`actions.onOptionSelect`がオブジェクトでなければ`Error`。`hostElement`（`header#toolbar`）の中の`#option-stroke-settings`・`#stroke-settings-panel`・`#stroke-settings-backdrop`を`querySelector`で解決し、小パネルの中の`[data-stroke-option]`の欄ごとに`button[data-value]`を集める。要素が欠ける・欄が0個・欄の名前の関数が無い場合は`console.warn`して配線しない（公開メソッドは何もしない。`isOpen()`・`close()`は`false`）。購読：ボタンの`click`で開閉、選択肢の`click`で`onOptionSelect[名前](data-value)`（閉じない）、覆いの`mousedown`で`preventDefault()`して閉じる、`document`のcaptureの`keydown`（開いていなければ何もしない／`event.key === 'Escape'`かつ`!event.isComposing`なら`preventDefault()`・`stopPropagation()`して閉じる／ほかのキーは触らない）。
        *   `render(options)`：配線されていなければ何もしない。欄ごとに`options?.[名前]`を当てる（無ければその欄のボタンを押せない・押し込みなし）。
        *   `close()` → `boolean`（開いていたか）：小パネルの中にフォーカスがあれば`blur()`、小パネルと覆いを`hidden`、`hostElement`の`is-stroke-settings-open`を外し、ボタンの`aria-expanded="false"`。`#open()`はその逆（実装では、開く処理は`#openPanel()`。private のフィールド`#open`と区別するため。計画の記述は`#open()`）。`isOpen()`。`setVisible(visible)`：`visible !== true`なら`close()`（出すときは何もしない。出す・隠すの判定は持たない）。
        *   クラスと先頭のJSDoc：DOM操作専任・import無し・開閉の状態の持ち方・押下と覆い・`Esc`の判定順と理由（`KeyboardShortcuts`の`cancel`へ届かせない・テキストの欄にフォーカスがあっても閉じる）・キーの扱い（2章「要件1」のキー）・位置はCSSが決める・知らないこと（`VectorModel`・図形・`ShapeStyleEditor`・押せる/押し込みの判定は`StylePanelRules`）。選択の欄を足す手順は書かず、「選択の欄を足す手順は`index.html`の小パネルの欄の直前のHTMLコメントにある（欄を足しても本ファイルは変えない）」と参照だけを書く。
    *   `OptionBarStyleGroup.js`：typedef`StylePanelView`に`@property {Object} strokeOptions`（本部品は読まない。線の設定の小パネル`StrokeSettingsPanel`が読む）を足す（二重定義をそろえる）。
    *   `main.js`：2章「要件1」の配線のとおり。7.7.のコメントに小パネルの生成とつなぎを1行書く。`syncOptionBarStyleGroup`のJSDocに小パネルも描くことを書く。`syncOptionBarGroupVisibility`のJSDocに、小パネルはスタイルのまとまりが隠れるとき閉じるだけ（まとまりではない）ことを書く。`KeyboardShortcuts`へ渡す`cancel`は変えない。
    *   テストは置かない（DOMの部品・配線）。`node --test`・`node tools/check-rules.js`が通ること。
*   **作業内容** :
    *   `palette/StrokeSettingsPanel.js`を新規作成（importなし。typedef 3つ・開閉・覆いの`mousedown`・captureの`Esc`・`render`・`close`・`isOpen`・`setVisible`）。`OptionBarStyleGroup.js`のtypedef`StylePanelView`に`strokeOptions`を足した。
    *   `index.html`：覆い・「線の設定」のボタン・小パネル（欄の直前に手順のHTMLコメント）・CSS（`.menu-backdrop`の後。z-indexの理由をコメントに書いた）・配色の定義のコメント4か所・幅の見積もり（スタイル約254・選択約1174px・描くツール／スポイト約270px）。オプションバーの初期値を書かない例外のコメントを、`aria-pressed="false"`（選択肢のボタンも）・`disabled`・`aria-expanded="false"`・小パネルと覆いの`hidden`に直した。
    *   `main.js`：import・7.7.の生成とつなぎ・`syncOptionBarStyleGroup`（`getPanelView()`1回で両方を描く）・`syncOptionBarGroupVisibility`（`strokeSettingsPanel.setVisible(visibility.style)`）とそのJSDoc。
    *   `node --test`は4684件全件合格、`node tools/check-rules.js`は違反0件。

### タスク15: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **指示** :
    *   2章「開発資料の更新予定」の各項目（と各タスクで追記された項目）を、資料冒頭の記載基準に従って反映する。`import-rules`の表は変えない。
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`：1章`shapes/`の行に`StrokePosition`、`edit/`の行を「スタイル4つ（線の色・太さ・線の位置・塗りの色）」、2章に`resolveStrokePosition`の持ち主の1行、3章の手順に小パネルの欄の追加、「無い機能」の行を「開いた線の線の位置の選択（開いた線は輪郭の中央に引く）」に直した。`import-rules`の表は変えていない。

## 5. 懸念事項・要確認ポイント
*   **自己交差する閉じた図形（五芒星の閉じたパスなど）の内側・外側の見え方（要件2）**：
    *   外側の線の`clip`は、大きな四角と輪郭の`evenodd`（輪郭の外側を表す指定が`evenodd`でしか作れないため）。塗り（nonzero）で内側になる所のうち、巻き数が偶数（2・−2など。五芒星の中央の五角形）の所は「外側」とみなされ、そこを通る輪郭に沿って外側の線（太さの値の分）が塗りの上に見える。巻き数が奇数の所と、自己交差しない図形（四角・円・ふつうの閉じたパス）はずれない。
    *   内側の線の`clip`は塗りと同じnonzeroなので、塗りの外へははみ出さない。ただし塗りの内側を通る輪郭の部分（五芒星の中央の五角形の辺）は、両側に線の太さずつ（合わせて線の太さの2倍の幅）の線になる（中央の今の描き方では太さ1倍で見えている部分）。
    *   複合パスは塗りも`clip`も`evenodd`なので、塗りとずれない。
*   **外側の線の`clip`の四角の大きさ**：`±1e6`（ワールド座標）。図形と線がこの範囲の外へ出ると外側の線が欠ける。大きな座標の`clip`の描画は自動テストで確かめられないので、テストプレイで見る。
*   **アンチエイリアスの継ぎ目**：内側の線の内縁は`clip`、外縁は塗りの縁と同じ輪郭の上で、どちらもアンチエイリアスされるため、拡大すると塗りと線の境目にわずかに背景が透けることがある（目視の確認をお願いしたい）。
*   **外側の線の角のとがった先（`miter`）**：倍の太さで描くので、とがった先は輪郭から最大で線の太さの10倍まで伸びる（`miterLimit`10）。線を含む外枠には入れない（発注者の決定、2026-12-04）。PNG出力の範囲（線を含まない外枠）では外側の線が太さの分だけ切れることがある（発注者の決定、2026-11-25）。
*   **図形の一覧のサムネイル**は図形ごとに図形の`draw`で描くため、複合パスの中の図形は自分の線の位置で描かれる（複合パスの見え方とは違い得る。色・太さの今の扱いと同じ）。
*   **`computeShapesBounds`（ステータスバーの大きさ・整列と分布）**は図形ごとの描画要素から求めるため、複合パスの中で線の位置が一番下の図形と違う図形があると、書き出しの`bounds`とわずかに違い得る（線の太さの今の扱いと同じ）。
*   **手で作った描画要素**で開いた要素に`strokePosition`があると、書き出したJSの`draw`はその値で描き（輪郭を閉じた形で`clip`する）、エディタで開き直すと中央になる。エディタは開いた要素に書かないので起きない。
*   **版を上げた影響**：版6の作業データ・書き出したJSは、版5までの古いエディタでは「対応していない版」として開けない（意図どおり）。OZ Engineへの連絡票は後のサブフェイズでまとめて出す（本計画では出さない）。確認用ページ（`js/check/`）は`SpriteSerializer.checkFormat`を呼ぶので版6を受け付け、描くのは書き出したJSの`draw`（変更なし）。
*   **`updateShapeStyles`の戻り値**は今のまま「見つかった図形の数」で、線の位置を代入しなかった開いた線も数える。
*   **計画時に【関係する範囲】の外で読んだもの**：`js/shapes/ShapeGeometry.js`の先頭（共通の関数の置き場を決めるため）、`js/core/ViewTransform.js`の`MIN_SCALE`・`MAX_SCALE`（`clip`の四角の大きさを決めるため。grepのみ）、`js/core/CanvasManager.js`の`drawCompoundPath`・`draw`の呼び出し箇所（複合パス・作成途中の図形の描き方の確認。grepのみ）、`tools/check-rules.js`の先頭（import表で照らす範囲の確認）、`test/`の該当ファイルの記録する偽のctxと期待値の書き方（grep）。
*   **（タスク14）画面の目視確認の推奨**：小パネルの位置（`left`を書かずボタンの左端に静的に出る想定）・見出し`.stroke-settings-heading`はCSSの指定なし（既定の見た目）・仮のアイコン（`≡`・`内`・`中`・`外`）・開いている間のメニューバー／キャンバスの押下が覆いで閉じるだけになること・`Esc`で選択の解除が起きないことは、テストプレイで見る。DOMの部品なので自動テストは無い。
*   **テストプレイ**：発注者が確認し OK（2026-12-05）。

## 通しの監査の指摘の修正
挙動は変えず、コメント・資料・RESの記述だけを直した。
*   `test/io/DocumentSerializer.migration.test.js`：先頭の責務に版5→版6を足した。
*   `js/edit/StylePanelRules.js`の`StrokeOptionsView`のJSDoc：相手を`StrokeSettingsView`（汎用の型）と書き直した。`index.html`の小パネルの手順②：`StrokeSettingsPanel.js`・`OptionBarStyleGroup.js`は汎用の型なので欄を足しても直さない、と直した。
*   本RESのタスク14の作業内容：開く処理は`#openPanel()`と書き足した。
*   `PROJECT_ARCHITECTURE.md`2章の持ち主の行：括弧を「（`shapes/` の外は図形の `strokePosition` の値を読むだけ）」に縮めた。
*   `js/io/SpriteSerializer.js`：変数`half`を`outset`に改名した。
*   `js/palette/StrokeSettingsPanel.js`：キーの扱いの見出しのコメントを、`FocusKeyYieldRules.js`の判定に従う、という今の関係の言い方に直した。
*   `js/palette/StrokeSettingsPanel.js`の`StrokeSettingsView`のJSDocと本RESのタスク14（`StrokeSettingsView`の記述）：「`StrokeOptionsView`と同じ内容の二重定義」を、各欄の形（`StrokeSettingsOptionView`）が`StrokeOptionView`と同じ内容の二重定義（欄の名前の一覧は持たない汎用の型）に直した。
*   本RESの2章「要件1」・タスク13（`StrokeOptionsView`の記述）・タスク14（`index.html`の手順②）：「同名の二重定義」「`StrokeSettingsPanel`・`OptionBarStyleGroup`の二重定義も足す」の趣旨の記述を、`StrokeSettingsPanel.js`・`OptionBarStyleGroup.js`の型は欄の名前を問わない汎用の型なので欄を足しても直さない（各欄の形だけが`StrokeOptionView`と同じ内容）、という実態と`index.html`の今の手順②の文言に合わせて直した。
