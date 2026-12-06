# RES: 作業計画・作業レポート (Phase 16-01) : まとめて薄くする仕組みと図形の不透明度
* 参照元REQ: `./_log/req/261206_1829_REQ_Phase16-01_Shape_Opacity.md`

## 1. 作業目的
図形ごとに不透明度（0〜100%の整数）を持たせ、線と塗りの重なりを含めて図形全体を1枚の絵としてまとめて薄く描けるようにする。描き方の決まり（画面外のキャンバスに100%で描き、`globalAlpha`に不透明度を掛けて`drawImage`で重ねる。落とし方を含む）の正本をエディタ側の1か所に置き、キャンバスの描画と図形の一覧のサムネイルが同じものを使い、書き出したJSの`draw`（`DRAW_SOURCE`）は同じ決まりの写しを持って一致テストで確かめる。右のパネルの「図形」のパネルの一番上に不透明度の欄（見出し・スライダー・数字の欄・%）を置く。作業データ・書き出し形式とも版を7に上げ、100%の図形ではキーを書かず、版6以前の絵はすべて100%で開く。

## 2. アーキテクチャ設計

### 不透明度の値の置き場（最初に決める）
**アイテムの属性**（名前・表示・ロックと同じく、図形の行`ShapeItem`が持つ`opacity`）に置く。

| 比べる点 | 図形のプロパティ（線・塗りと同じ） | アイテムの属性（名前・表示・ロックと同じ） |
| --- | --- | --- |
| 作り直し・変形での受け継ぎ | 図形クラス5つのコンストラクタ・`toJSON`・`fromJSON`・`toDrawElement`・`createTransformed`と、作り直しの規則（`PathJoinRules`・`PathSplitRules`・`PathVertexRules`・`PathCornerRules`・`PathSegmentKindRules`）の呼び出しすべて（十数か所）に足す必要があり、漏れると100%に戻る | `VectorModel.replaceShape`（`{...item, shape}`）・`replaceShapesKeepingIds`がアイテムを保ったまま図形だけを差し替えるので、変形・頂点の編集・作り直しは**変更なしで受け継ぐ**。結合の`targetId`は線・塗りを受け継ぐ図形（土台の図形）なので、その行の値が残る（要件4の「線・塗りの値を受け継ぐ図形の値」と一致）。新しい行を作るのは分割（`PathSplitEditor.#apply`の`pieces[1..]`）だけで、ここに写しを1か所足す |
| 複製・貼り付け・取り消し | `toJSON`経由で受け継ぐ | `DocumentSerializer.serialize/deserialize`経由（クリップボード・スナップショット）で受け継ぐ。作業データの図形の要素に書けばよい |
| 新しく描く図形・直前に使った値・スポイト・`D` | `NewShapeStyle`・`SHAPE_STYLE_KEYS`・`StylePanelRules`・スポイトの取り込みから除外する手当てが要る | 作成途中の図形・`commitDraft`の新しい行は属性を持たない＝100%。スタイルの経路に一切入らないので**触れない**だけで要件4を満たす |
| 複合パス | 複合パスのスタイル（一番下の図形の値）の経路と区別が要る | 中の図形の行に値が残り、効かせるかを「複合パスのフォルダの中か」で決める（1か所の規則） |
| 後でフォルダに持たせるとき | 図形とは別の形でフォルダに足すことになり、2通りになる | 同じキー`opacity`をフォルダの行（`GroupItem`）に足すだけで同じ形になる |
| 図形クラス | 5クラスすべてを変える | 変えない（図形クラスは不透明度を知らない） |

理由のまとめ：作り直しで値が消える危険が最も小さく（新しい行を作る1か所だけ）、新しい図形・スポイト・`D`は経路に入らないことで自然に100%・不変になり、フォルダへの拡張も同じ形でできる。不透明度は色ではなく「行の重ね方の設定」として扱う（Photoshopのレイヤーの不透明度と同じ）。

### 値が通る道筋の表（各行：値を受け継ぐ／100%にする／触れない）

| 道筋 | 扱い | どこで・どうなるか |
| --- | --- | --- |
| アイテムの値の検証（`ItemAttributeRules.resolveItems`） | 値を受け継ぐ | 図形の行の`opacity`は0〜99の整数だけ残す。100・受理しない値（範囲外・整数でない・数でない）はキーを消す（100%に補う。名前・表示・ロックの不備の補いと同じ）。フォルダの行の`opacity`は消す（今回は持たない） |
| 作業データの変換・検証（`DocumentSerializer`） | 値を受け継ぐ | 図形の要素の`locked`の後に`opacity`（0〜99のときだけ）を書く。読むときは図形の要素の`opacity`をそのまま行へ写し、`resolveItems`が補う。版7。版6以前は`MIGRATIONS[6]`で`opacity`キーを取り除く（値を足さない＝100%） |
| 変形（拡大縮小・回転・数値の変形・移動・整列） | 値を受け継ぐ | `replaceShapesKeepingIds`・`replaceShape`・`moveShapesBy`などがアイテムを保つ。変更なし（テストで確認） |
| 頂点の編集（頂点の移動） | 値を受け継ぐ | `updateVertices`等がアイテムを保つ。変更なし |
| 結合 | 値を受け継ぐ | `targetId`（線・塗りを受け継ぐ土台の図形）の行に結果を`replaceShape`で入れ、もう一方を除く。変更なし |
| 閉じる | 値を受け継ぐ | `replaceShape`。変更なし |
| 分割・区間の削除 | 値を受け継ぐ | `PathSplitEditor.#apply`：`pieces[0]`は元の行（`replaceShape`）、`pieces[1..]`の新しい行へ元の行の`opacity`を写す（名前と同じ。**ここだけ変更**） |
| 頂点の追加と削除 | 値を受け継ぐ | `PathVertexEditor`の`replaceShape`。変更なし |
| 角や区間の種類の切り替え | 値を受け継ぐ | `PathCornerEditor`等の`replaceShape`。変更なし |
| 四角からパスへの作り直し | 値を受け継ぐ | `replaceShape`（`keepId`）。変更なし |
| 描き足し | 値を受け継ぐ | 確定時に元の線の行へ`replaceShape`。変更なし |
| 作成途中の置き換え（`replaceDraft`） | 100%にする | 作成途中の図形は行を持たず値を持たない（100%で描く）。確定の`commitDraft`で作る新しい行も属性なし＝100%。描き足しの確定は上の行のとおり元の行を保つ |
| 新しく描く図形 | 100%にする | `commitDraft`の新しい行は`opacity`を持たない |
| 複製・コピーと貼り付け（`ClipboardController`・`ShapeInserter`） | 値を受け継ぐ | `DocumentSerializer`経由。作業データに書けば変更なしで受け継ぐ |
| 取り消しとやり直し（`SnapshotAdapter`） | 値を受け継ぐ | `DocumentSerializer`経由。変更なし |
| 複合パスに入れる・出す（`setCompound`・フォルダの役割の切り替え） | 値を受け継ぐ | 行の値は保つ。複合パスのフォルダの中の図形は効かない（`ShapeOpacityRules.collectShapeOpacities`が除く）。出すとまた効く |
| フォルダに入れる・出す・並べ替え（`rearrangeItems`ほか） | 値を受け継ぐ | アイテムを写して並べ替えるので保つ。変更なし |
| エディタのキャンバスの描画（`CanvasManager.render`） | 値を受け継ぐ | 図形1つの描く単位（アウトライン表示でないとき）だけ、効く値で`OpacityLayerRenderer.drawWithOpacity`。複合パス・ホバー・アウトライン・ハンドル・外枠・作成途中の図形は今のまま |
| 図形の一覧のサムネイル（`ThumbnailRenderer`） | 値を受け継ぐ | 効く値で`drawWithOpacity`（複合パスの中の図形は100%。キャンバスと同じ）。描き直しの判定のキーに不透明度を入れる |
| 書き出しの描画要素（`SpriteSerializer`） | 値を受け継ぐ | 図形1つの要素だけ、効く値が100未満のとき`opacity`・`layerBounds`を足す。`compoundPath`には書かない |
| 書き出したJSの`draw`（`CodeExporter`の`DRAW_SOURCE`） | 値を受け継ぐ | 要素ごとに`drawWithOpacity`の写しで描く。`compoundPath`は100% |
| 描画要素からの組み立て（`DrawElementReader`・`FileContentReader`） | 値を受け継ぐ | `DrawElementReader.toOpacity(element)`で読み、`deserializeShapeElements`の新しい第4引数で行に入れる。`source`があるときは作業データから |
| PNG出力（`SpriteRasterizer`） | 値を受け継ぐ | 書き出したJSの`draw`で描くので変更なし（確認のみ） |
| 直前に使った値（`NewShapeStyle`・`SHAPE_STYLE_KEYS`） | 触れない | 不透明度を足さない |
| スポイト・`D`（`StyleEyedropper`・`ShapeStyleEditor.applyStyle`/`resetColors`） | 触れない | スタイルの経路に不透明度が無いので取らず・変えない |
| 線を含む外枠（書き出しの`bounds`）・PNGの範囲・当たり判定・表示（目） | 触れない | 0%の図形も今までどおり範囲に入り、選べる |

### データでの持ち方（`DocumentSerializer`・`SpriteSerializer`のJSDocに書く）
*   **値**：0〜100の整数（%）。キー名は`opacity`。0〜1の割合にしないのは、欄の表示（整数の%）と一致させ、丸めの誤差で「100%なのにキーが出る」ことを避けるため。
*   **作業データ（版7）**：図形の要素の`locked`の直後に`opacity`（0〜99のときだけ。100はキーを書かない）。フォルダの要素は持たない（書かない。読んだら`resolveItems`が消す）。受理しない値は100%に補う（名前・表示・ロックの前例。図形データの検証エラーにはしない）。版6→7の変換は図形・フォルダの要素の`opacity`キーを入れ子をたどって取り除くだけ（版4→5・5→6の前例と同じ「新しい版で意味を持つキーを古い版の中では無視する」形）。
*   **書き出し形式（版7）**：図形1つの描画要素（`compoundPath`以外）だけ、効く値が100未満のとき、最後（`fillColor`・`fillGradient`の後）に`opacity`（0〜99の整数）と`layerBounds`（その要素の線を含む外枠`{minX, minY, maxX, maxY}`。`#computeBounds([要素])`で求めた値。まとめて薄く描くときの画面外のキャンバスの範囲に使う）を、この順で足す。`compoundPath`は持たない（読む側も無視して100%）。読む側は受理しない`opacity`（0〜100の整数でない）を100%として扱う。`layerBounds`が読めないとき（四つの有限の数でない・min>max）は落とし方（`globalAlpha`だけ）で描く。
*   **版を上げる理由**：古い読み手は未知のキー`opacity`を無視して濃く描くため（要件6）。`checkFormat`は版1〜7を受理する。最上位の`bounds`・PNGの範囲は変えない（`opacity`・`layerBounds`は`#computeBounds`が読まない）。

### 描き方の決まり（要件2・3。正本は新しい`js/core/OpacityLayerRenderer.js`の`drawWithOpacity`、写しは`DRAW_SOURCE`）
`drawWithOpacity(ctx, opacity, getBounds, drawContent)`（`getBounds()`はいまの`ctx`の座標系での描く物の外枠`{minX,minY,maxX,maxY}|null`、`drawContent(target)`は`target`へ100%で描く関数）：
1.  `opacity`が数で`opacity < 100`でなければ（100・`undefined`・受理しない値）→ `drawContent(ctx)`だけ（今と同じ命令の並び。`save`・`globalAlpha`を足さない）。
2.  `opacity <= 0` → 何も描かない（0%は見た目が空。命令なし）。
3.  `typeof ctx.getTransform !== 'function'`、または`getBounds()`が読めない（`null`・四つの有限の数でない・min>max）→ 落とし方。
4.  `m = ctx.getTransform()`。外枠の4隅を`m`で写し（回転・縦横の倍率が違う変換もそのまま）、`x0 = floor(最小x) - 余白`、`y0 = floor(最小y) - 余白`、`x1 = ceil(最大x) + 余白`、`y1 = ceil(最大y) + 余白`（余白は`OPACITY_LAYER_MARGIN_PX = 4`画面の画素。サムネイルの線の太さの下限の広がり0.5CSSピクセル×倍率と、アンチエイリアスのにじみを覆う）。写した値が有限でなければ落とし方。
5.  描き先と重なる範囲だけにする：`ctx.canvas`の`width`・`height`が正の有限の数なら`x0 = max(x0, 0)`・`y0 = max(y0, 0)`・`x1 = min(x1, width)`・`y1 = min(y1, height)`。幅か高さが0以下なら何も描かない（描き先の外）。
6.  画面外のキャンバスを作る（毎回新しく作る）：`ctx.canvas.ownerDocument.createElement('canvas')`（あれば。大きさを`w×h`に設定）→ 無ければ`typeof OffscreenCanvas === 'function'`なら`new OffscreenCanvas(w, h)` → どちらも無い・例外 → 落とし方。`getContext('2d')`が`null`・例外 → 落とし方。`document`のグローバルでなく`ctx.canvas.ownerDocument`を使うのは、描き先のキャンバスと同じ文書で作るためと、テストで`globalThis`に代入せず偽の`ctx.canvas`で道筋を確かめられるため。
7.  `layer.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0)` → `drawContent(layer)`（画面外のキャンバスは作ったばかりの既定値（`butt`・`miter`・`miterLimit` 10・破線なし・`globalAlpha` 1）なので、線の設定は足さない）。
8.  `base = ctx.globalAlpha`（数でなければ1）→ `ctx.save()` → `ctx.setTransform(1, 0, 0, 1, 0, 0)` → `ctx.globalAlpha = base * opacity / 100` → `ctx.drawImage(layerCanvas, x0, y0)` → `ctx.restore()`。`clip`・`globalCompositeOperation`・`filter`などは触らない。
9.  落とし方：`base`を読み、`ctx.save()` → `ctx.globalAlpha = base * opacity / 100` → `drawContent(ctx)` → `ctx.restore()`（重なりは濃くなるが例外を出さない）。

線だけ・塗りだけの図形も1〜99%は常に画面外のキャンバスを使う（描き分けない。エディタと書き出したJSで道筋が1つになり一致テストが単純になるため）。0%は描かない（エディタ・書き出したJSとも）。

### 要件1: 不透明度の欄
*   **部品**：新しい`js/palette/ShapeOpacityField.js`（`ItemListPanel`に足さない。一覧の行の描画と欄は関心が別で、`ItemListPanel`はすでに大きいため）。importなし。DOM要素は`index.html`の`#item-list-panel`の`.side-panel-body`の先頭（`#item-list`の前）に置く1行`div#shape-opacity-field.shape-opacity-field`（`span`の見出し「不透明度」・`input#shape-opacity-slider[type=range min=0 max=100 step=1]`・`input#shape-opacity-number[type=number min=0 max=100 step=1]`・`span`の「%」）。パネルを畳むと中身ごと隠れる（`.side-panel-body`の中なので今の仕組みのまま）。240pxに収める（スライダーは`flex: 1 1 auto; min-width: 0`、数字の欄は固定の幅）。
*   **判定の規則**：新しい`js/edit/OpacityFieldRules.js`（importなし）の`buildOpacityFieldView({ targetOpacities, hasSelectedGroup })` → `{ enabled, value, mixed, sliderValue }`。対象0またはフォルダを選んでいる→`enabled: false, value: null, mixed: false, sliderValue: 100`。対象の値がそろう→`enabled: true, value: その値, mixed: false, sliderValue: その値`。そろわない→`enabled: true, value: null, mixed: true, sliderValue: 100`。**混在・押せないときのスライダーのつまみは右端（100）**（新しい図形の値で、最も多い状態のため）。`parseOpacityInput(text)` → 前後の空白を除き空なら`null`、`Number`で読めなければ（`NaN`・有限でない）`null`、それ以外は四捨五入して0〜100に収めた整数。
*   **対象の値の照会**：`VectorModel.getOpacityTargets()`（選択中で変えられる図形`getEditableSelectedShapes()`から、複合パスのフォルダの中の図形を除き、`[{ shape, opacity }]`）。除外の判定は`ShapeOpacityRules.selectOpacityTargets`だけ。
*   **編集の手順**：新しい`js/edit/ShapeOpacityEditor.js`（`OpacityFieldRules`だけimport）。`getView()`／`previewOpacity(text)`（スライダーを引く間。初回に対象の元の値を控えたセッションを作り、編集操作を開かず`model.setShapeOpacities`で映す）／`commitPreview()`（離したとき。元の値へ戻してから、変わる図形があれば`beginEdit` → 値 → `commitEdit`の1件。変わらなければ記録しない。セッションが壊れていれば（対象の図形のインスタンスがモデルに無い）記録せず捨てる）／`setOpacity(text)`（数字の欄の確定。読めなければ`false`、変わる図形が無ければ記録せず`true`、あれば1件）。履歴は`HistoryManager`の`beginEdit`・`commitEdit`だけで積む（`ShapeStyleEditor`の色の編集と同じ形）。
*   **キー**（要件1「欄にフォーカスがある間、文字の入力・`Backspace`などのキーはキャンバスのショートカットに取られない」）：
    *   **今の配線（実コードで確認）**：キーは`core/KeyboardShortcuts.js`の`#handleKeyDown`（`document`の`keydown`）が受け、手順2で`isTextInputElement(document.activeElement)`なら何もしない、手順4で`ctrl: false`のエントリを`isSpaceOperatedInputElement`（checkbox・color）なら働かせない。`Space`のパンは`core/InputTracker.js`が`isTextInputElement`・`isSpaceYieldedElement`で、`Alt`単独の抑止は`core/AltKeyGuard.js`が`isTextInputElement`で決める。3つとも判定は`core/FocusKeyYieldRules.js`（責務：フォーカスしている要素がキーをその部品に譲るべきものかの判定）の関数を呼ぶだけ。
    *   **数字の欄**（`type=number`）：`TEXT_INPUT_TYPES`に`number`があり手順2に当たる。キーはキャンバスに取られない（変更なし）。
    *   **スライダー**（`type=range`）：`TEXT_INPUT_TYPES`は`range`を「含めない」としており（`js/core/FocusKeyYieldRules.js`の10行）、手順2にも手順4にも当たらない。フォーカスが残ると`Backspace`・`Delete`（`deleteSelection`）・ツールの文字キー（`V`・`A`など）・`D`（色を戻す）・矢印キー（微調整）・`Esc`がキャンバスのショートカットに取られ、選択中の図形が消えうる。フォーカスが残るのは、`change`が起きない操作（今と同じ値の所をクリックして離したとき）と、`Tab`でフォーカスしたとき。手当ては次の2つを両方行う。
        1.  **キーの扱いの規則で決める（正）**：`FocusKeyYieldRules`の`TEXT_INPUT_TYPES`に`'range'`を足し、スライダーを「キーをすべて部品自身の操作に譲る欄」として数字の欄と同じに扱う（`KeyboardShortcuts`の手順2に当たる）。理由：フォーカス中のキーを譲るかの判定の持ち主はこのファイル（責務定義）で、ここだけを変えれば`KeyboardShortcuts`・`InputTracker`・`AltKeyGuard`の3つがそろって従う。要件1の「今の数字の欄と同じ」にそのまま一致する。`FocusKeyYieldRules.js`は【関係する範囲】に入り、`KeyboardShortcuts.js`ほか範囲の外のファイルを変えずに済む。
        2.  **ポインタで操作した後はフォーカスを外す**（キーをキャンバスへ返す）：`pointerup`・`pointercancel`で`blur()`する（今と同じ値の所をクリックして離したときは`change`が起きないため、`change`だけでは外れない）。`change`でも、ポインタで操作中（`pointerdown`から`pointerup`・`pointercancel`まで。スライダーの外で離して`pointerup`がスライダーに来ないときを含む）なら`blur()`する。キーボード（`Tab`でフォーカスして矢印キー）で値を変えたときの`change`では`blur()`しない（外すと2回目の矢印キーが図形の微調整に取られるため。キーは1.で守られる）。
    *   **比べて採らなかった案**：①`SPACE_OPERATED_INPUT_TYPES`に`'range'`を足す（`Ctrl`付きのショートカットは働く）→ 名前・説明（`Space`で操作する部品）と食い違い、範囲の外の`KeyboardShortcuts.js`のJSDoc・コメント（「今当たるのは角のまとまりのチェックボックス」）が誤りになる。②部品（`ShapeOpacityField`）で`keydown`の`stopPropagation`をする → フォーカス中のキーの扱いの決まりを持ち主（`FocusKeyYieldRules`）の外の`palette/`に書くことになり、UI部品がキャンバスのショートカットの存在を知ることになる。
    *   **矢印キーの扱い**：スライダーにフォーカスがある間は、矢印キー・`Home`・`End`・`PageUp`・`PageDown`はスライダーの標準の操作だけになり、図形の微調整は起きない。1回押すごとに`input`（`onPreview`）→`change`（`onPreviewEnd`）で取り消し1件になる（1回の確定が1件）。
    *   **数字の欄と同じになること（スライダーにフォーカスがある間の副作用）**：`Ctrl`付きのショートカット（`Ctrl+Z`など）・`Esc`も働かない（ブラウザの標準の動作になる）、`Space`でパンしない、`Alt`単独の抑止（`AltKeyGuard`）も働かない。`Tab`はブラウザのフォーカスの移動。ポインタで操作した後はフォーカスが外れるので、これが起きるのは`Tab`でフォーカスしたときだけ。
    *   **テスト**：`FocusKeyYieldRules`の関数はDOMの型（`HTMLInputElement`）を参照するため、新しい`test/core/KeyboardShortcuts.focus.test.js`で、既存の`test/core/KeyboardShortcuts.keydown.test.js`と同じく`globalThis`に仮の`document`・DOMの型を置いて（afterで元に戻す）`keydown`ハンドラ経由で確かめる。`globalThis`の例外の一覧（開発資料3章）に1ファイル足す（T10）。

### 要件2・3: まとめて薄く描くこと
*   正本`core/OpacityLayerRenderer.js`（importなし。状態を持たないレンダラー）。`CanvasManager`・`ThumbnailRenderer`がimportして使う（`core/`内。import表に収まる）。
*   `CanvasManager.render`は`state.shapeOpacities`（`Map<図形, 効く値>`。100%の図形は入らない）と`state.measureShapeBounds`（図形→線を含む外枠）を受け取るだけ（`VectorModel`を持たない）。`main.js`の`renderCurrentState`が`model.getShapeOpacities()`と`(shape) => shapeExtentReader.getShapeBounds(shape)`を渡す。
*   `ThumbnailRenderer.drawThumbnail(canvas, shape, bounds, pixelRatio, opacity = 100)`。`ItemListWiring`が`model.getShapeOpacities()`から渡す。
*   `DRAW_SOURCE`の写しは、余白の値を`CodeExporter.toModuleText`で`core/OpacityLayerRenderer.js`の`OPACITY_LAYER_MARGIN_PX`から埋め込む（今の`DEFAULT_STROKE_WIDTH`・`OUTSIDE_STROKE_CLIP_EXTENT`と同じ形。`io/ → core/`はimport表に収まる）。コメントに「`core/OpacityLayerRenderer.js`の`drawWithOpacity`に合わせる（正本はエディタ側）」と書く。
*   `DRAW_SOURCE`の今の決まり「このテキストの中で`import`・テンプレート文字列・外部の名前（`window`等）を使わない」（`js/io/CodeExporter.js`の43行）に対し、写しが参照する実行環境の外部の名前は`OffscreenCanvas`の1つだけ（画面外のキャンバスは引数の`ctx`からたどる`ctx.canvas.ownerDocument.createElement`で作り、グローバルの`document`は使わない。`Math`・`Number`はECMAScriptの組み込みで、今のテキストも`Math.cos`・`Number.isFinite`・`Array.isArray`・`Object`を使っている）。T7でこの決まりを「`OffscreenCanvas`だけは`typeof OffscreenCanvas === 'function'`で有無を確かめてから使う」という例外の形に直す。
*   図形を描いた後に`ctx`の変換・`globalAlpha`を残さない（2.の直接描く道筋は今と同じ、ほかの道筋は`save`・`restore`で戻る）ので、ホバーの強調・外枠・ハンドルの見た目は変わらない。

### 要件4: 複合パス・新しく描く図形・スポイト
*   効く値の正本：新しい`core/ShapeOpacityRules.js`の`collectShapeOpacities(items)`（複合パスのフォルダ（`isCompoundGroup`）を祖先に持つ図形は除く。効いているかに依らない）。キャンバス・サムネイル・書き出しが同じ関数を使う。
*   新しい図形・作成途中・スポイト・`D`は道筋の表のとおり触れない。当たり判定は変えない。

### 要件5: 見え方がそろうこと
*   キャンバス・サムネイル・書き出したJSの`draw`（PNG出力を含む）が同じ決まり・同じ効く値を使う。開き直し（作業データ・`source`・描画要素から）で値が戻る。

### 要件6: データの持ち方と版
*   上の「データでの持ち方」のとおり。`CURRENT_DOCUMENT_VERSION = 7`・`SPRITE_FORMAT_VERSION = 7`。

### 要件7: 今までどおり
*   100%の図形は命令の並びが今と同じ（直接描く・キーを書かない）。既存の一致テスト・往復テストは版の数字の更新だけで通る。

### 要件8: 自動テスト
*   各タスクの4章の「テスト」の項。描き方のテストでは`globalThis`への代入は不要（キャンバスを作る手段を`ctx.canvas.ownerDocument`から得るため。Nodeには`OffscreenCanvas`も無いので落とし方の道筋も代入なしで通る）。
*   スライダーにフォーカスがある間のキーの扱い（T9）は、`FocusKeyYieldRules`の関数がDOMの型を参照するため、既存の例外のファイルと同じく`globalThis`に仮の値を置く新しいテスト`test/core/KeyboardShortcuts.focus.test.js`で確かめる。開発資料の`globalThis`の例外の一覧にこの1ファイルを足す（T10。『開発資料の更新予定』）。

### タスクの分け方（各タスクの終わりで`node --test`が全件合格し、画面が起動時にエラーにならない）
1.  T1：`core/`の値の規則とモデル（まだどこからも描かない・保存しない）。
2.  T2：作業データ版7（版の数字を書くテストを同じタスクで直す）。
3.  T3：分割での写しと、受け継ぎの通しのテスト（T2の後でないと貼り付け・取り消しで値が消える）。
4.  T4：書き出し形式版7と描画要素からの組み立て（描画要素のキーだけ。描き方はまだ）。
5.  T5：描き方の正本`OpacityLayerRenderer`とテスト（まだどこからも使わない）。
6.  T6：キャンバス・サムネイルで使う（`main.js`の`renderCurrentState`の2つの値を同時に足す）。
7.  T7：`DRAW_SOURCE`の写しと一致テスト。
8.  T8：欄の判定の規則と編集の手順（まだ配線しない）。
9.  T9：欄の部品・HTML/CSS・`main.js`の配線（部品・配線にはテストなし）と、スライダーにフォーカスがある間のキーの扱い（`FocusKeyYieldRules`とそのテスト）。
10. T10：開発資料の反映。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/core/` - `FocusKeyYieldRules`（スライダー`range`をキーを譲る欄に加える）、`ItemAttributeRules`（不透明度の値と不備の補い）、`ItemTreeRules`（typedefのコメントだけ）、`ShapeOpacityRules`（新規。効く値・欄の対象・値の反映）、`VectorModel`（照会と変更）、`OpacityLayerRenderer`（新規。まとめて薄くする描き方の正本）、`CanvasManager`、`ThumbnailRenderer`、`ThumbnailRules`（描き直しのキー）
    *   `./js/io/` - `DocumentSerializer`（版7）、`SpriteSerializer`（版7・描画要素のキー）、`DrawElementReader`（`toOpacity`）、`FileContentReader`（第4引数を渡す）、`CodeExporter`（`DRAW_SOURCE`の写し）
    *   `./js/edit/` - `PathSplitEditor`（新しい行へ写す）、`OpacityFieldRules`（新規。欄の判定と入力の受理）、`ShapeOpacityEditor`（新規。欄の編集操作）
    *   `./js/palette/` - `ShapeOpacityField`（新規。欄のDOM）
    *   `./js/wiring/` - `ItemListWiring`（サムネイルへ不透明度を渡す）
    *   `./js/main.js`・`./index.html`
    *   `./test/core/`・`./test/io/`・`./test/edit/`・`./test/check/`（版の数字だけ）
*   **関連する論理クラス**: `FocusKeyYieldRules`（関数群）、`KeyboardShortcuts`（キーの受理判定。変えずにテストで呼ぶだけ）、`ItemAttributeRules`（関数群）、`ItemTreeRules`（typedef）、`ShapeOpacityRules`（新規。関数群）、`VectorModel`、`OpacityLayerRenderer`（新規。関数）、`CanvasManager`、`ThumbnailRenderer`（関数）、`ThumbnailRules`（関数群）、`CompoundPathRules`（`isCompoundGroup`・`buildDrawUnits`を使うだけ）、`DocumentSerializer`、`SpriteSerializer`、`DrawElementReader`、`FileContentReader`、`CodeExporter`、`PathSplitEditor`、`OpacityFieldRules`（新規。関数群）、`ShapeOpacityEditor`（新規）、`ShapeOpacityField`（新規）、`ItemListWiring`、`ShapeExtentReader`（`getShapeBounds`を使うだけ）、`HistoryManager`（`beginEdit`・`commitEdit`を注入で使うだけ）
*   **変えないもの（確認のみ）**: `js/shapes/`全部、`ShapeFactory`、`HistoryManager`、`CompoundPathRenderer`、`KeyboardShortcuts`・`InputTracker`・`AltKeyGuard`（`FocusKeyYieldRules`の判定に従うだけ）、`StyleEyedropper`、`ShapeStyleEditor`、`StylePanelRules`、`ClipboardController`、`ShapeInserter`、`SnapshotAdapter`、`SpriteRasterizer`、`SidePanelWiring`、`SidePanelColumn`、`ItemListPanel`

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・小さな部品。import表`js/core/ -> js/core/`。`core/`内の向きは「処理・レンダラー・小さな部品・状態を持つクラスが状態を持たない規則の関数を import する向き」「規則の関数が別の規則の関数を import する向き」「`CanvasManager`が`CompoundPathRenderer`を import する向き」など（本計画で`CanvasManager`・`ThumbnailRenderer`が`OpacityLayerRenderer`を import する向きが加わる。T10で資料に足す）。規則どうしは使われる側が使う側をimportしない一方向。フォルダ・一覧の規則は段に分かれ、自分より前の段だけをimportする。
    *   `io/`：作業データ形式の変換・スプライトの組み立て・書き出したJSのPNG用の描き出し・ファイルの判別と読み書き。import表`js/io/ -> js/io/ js/core/`。
    *   `edit/`：io/・core/ の機能を組み合わせて図形一式を扱う手順。DOM・図形種別の分岐・図形固有のプロパティ名・操作モードを知らない。状態を持つ依存（`VectorModel`・`HistoryManager`）は注入で受け取る。import表`js/edit/ -> js/edit/`、`js/edit/ -> js/core/`は列挙のファイルだけ（`PathSplitEditor`を含む。新しい`OpacityFieldRules`・`ShapeOpacityEditor`は`core/`をimportしない）。`edit/`内は手順がその規則をimportする形（`ShapeOpacityEditor`→`OpacityFieldRules`）。
    *   `palette/`：自己完結するUI部品（DOM操作専任）。`VectorModel`・図形データ・選択状態に関与せず、受け取るのは注入された値とコールバックのみ。import表`js/palette/ -> なし`。
    *   `wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たない。import表`js/wiring/ -> js/core/ js/edit/ js/palette/`。
    *   `main.js`：`js/edit/ js/io/ js/core/ js/palette/ js/wiring/`をimportしてよい。
    *   **import表は変えない**：新しいimportは`core/`内（`ShapeOpacityRules`→`ItemTreeRules`・`CompoundPathRules`・`ItemAttributeRules`、`VectorModel`→`ShapeOpacityRules`、`CanvasManager`・`ThumbnailRenderer`→`OpacityLayerRenderer`）、`io/ → core/`（`DocumentSerializer`→`ItemAttributeRules`は既存、`SpriteSerializer`→`ShapeOpacityRules`、`CodeExporter`→`OpacityLayerRenderer`）、`edit/`内（`ShapeOpacityEditor`→`OpacityFieldRules`）、`main.js`→新しい`edit/`・`palette/`のファイルで、すべて表に収まる。`PathSplitEditor`は新しいimportを足さない。
*   **責務の持ち主（同 2章）**：
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js`だけ。スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js`だけ（描画要素のキー列も）。
    *   履歴の積み方 → `js/core/HistoryManager.js`の`beginEdit`・`commitEdit`だけ。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`関数（本計画で`syncShapeOpacityField`を足す。`wiring/`の表示を同期する購読の例外は`ItemListWiring`の今の購読をそのまま使う）。
    *   線を含む外枠の求め方 → `js/io/SpriteSerializer.js`の`#computeBounds`だけ（`layerBounds`もこれで求め、エディタ側は`ShapeExtentReader.getShapeBounds`＝`computeShapesBounds([shape])`を使う。別の式を書かない）。
    *   画面の配置の値 → `index.html`の`:root`・`body`、配色 → `index.html`の配色の定義だけ（欄のCSSは既存のカスタムプロパティを使い、新しい色・寸法の値を書くときは`:root`に足す）。
*   **関連ファイルの先頭の責務定義（今）**：
    *   `core/FocusKeyYieldRules.js`：フォーカスしている要素が、キー（Space・ショートカット）をその部品に譲るべきものかを判定する（`InputTracker`・`KeyboardShortcuts`・`AltKeyGuard`が共有する判定）。本計画で`range`を譲る欄に加えるが、責務定義は変わらない。
    *   `core/ItemAttributeRules.js`：アイテムの名前・表示・ロック・フォルダの折りたたみ・複合パスの値の規則（名前の整え方・自動の名前の番号・不備の補い・名前の変更）。本計画で「不透明度」を加える。
    *   `core/ItemTreeRules.js`：図形とフォルダのアイテム（入れ子の並び）を扱う計算の規則。状態を持たず、DOMにも触れず、importもしない（属性の値は読まず写して保つだけ）。
    *   `core/VectorModel.js`：図形とフォルダのアイテムの入れ子の並び・選択集合・ホバー・作成中図形…・新しく描く図形のスタイル（直前に使った値）の単一の真実。
    *   `core/CompoundPathRules.js`：複合パスのフォルダの規則（属性の読み書き・効いている複合パスの中身と一番下の図形・描く単位・塗られた所の判定・スタイルの反映先への読み替え）。
    *   `core/CanvasManager.js`：Canvas要素への純粋な描画処理のみ。shapes/Modelへの参照は持たない（純粋なレンダラー）。
    *   `core/ThumbnailRenderer.js`：1つの`<canvas>`へ図形1つをサムネイルとして描く（引数だけから描き、状態を持たない）。
    *   `core/ThumbnailRules.js`：図形の一覧のサムネイルの収め方・線の太さの下限・描き直すかどうかの判定の規則。
    *   `io/DocumentSerializer.js`：作業データ形式（キャンバス全体の版番号付きJSON表現。図形の名前・表示・ロックとフォルダの入れ子・折りたたみ・複合パスの値を含む）のシリアライズ・デシリアライズと旧版からのマイグレーション。
    *   `io/SpriteSerializer.js`：スプライトデータ形式の定義と判別（識別子・版）、描画要素・外枠・`source`の組み立て、外枠の照会。
    *   `io/CodeExporter.js`：スプライトJSのテキストの形（組み立てと取り出し）。書き出したJSは`draw(ctx)`で描ける。
    *   `io/DrawElementReader.js`：描画要素1つを図形データへ変換する規則（描画要素→図形データの知識はここだけ）。本計画で「描画要素の不透明度の読み取り」を加える。
    *   `io/FileContentReader.js`：開く・インポートで選ばれたファイルのテキストを中身で判別し読む。
    *   `edit/PathSplitEditor.js`：頂点の選択で選んだ点・区間を対象に、線・パスの分割と区間の削除を1件の編集操作として行う手順と押せるかの照会。
    *   `edit/ShapeStyleEditor.js`：オプションバーでの変更とまとめて当てる入口を反映する編集操作（色の編集の「開かずに映す→戻してから1件」の前例）。
    *   `palette/OptionBarStyleGroup.js`：オプションバーの「スタイル」のまとまりの表示と操作の通知（太さの欄の「混在」・確定・書き戻しの前例）。
    *   `wiring/ItemListWiring.js`：右端の図形の一覧の配線（購読・生成・注入と、規則の結果をモデル・パネルへ渡す橋渡し）。
    *   新規`core/ShapeOpacityRules.js`（予定の責務定義）：図形の不透明度の効く値（複合パスのフォルダの中は効かない）・欄の対象の選び方・値をアイテムへ当てる計算の規則。状態を持たずDOMに触れない。
    *   新規`core/OpacityLayerRenderer.js`（予定の責務定義）：描く物をまとめて薄く描く描き方（画面外のキャンバスの大きさ・位置の求め方・`globalAlpha`の掛け方・落とし方）の正本。状態を持たず、importもしない。書き出したJSの`draw`の写しはこれに合わせる。
    *   新規`edit/OpacityFieldRules.js`（予定の責務定義）：不透明度の欄の押せる/押せない・混在・出す値の判定と、数字の欄の入力の受理の規則。状態を持たずDOMに触れず、importしない。
    *   新規`edit/ShapeOpacityEditor.js`（予定の責務定義）：不透明度の欄の操作（スライダーの途中の見た目・確定、数字の欄の確定）を、欄の対象の図形の行へ反映する編集操作（1回の確定を1件として記録）。
    *   新規`palette/ShapeOpacityField.js`（予定の責務定義）：図形のパネルの不透明度の欄（`#shape-opacity-field`）の表示と、スライダー・数字の欄の操作のコールバックへの通知。DOM操作専任でimportを持たない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **1章 表で照らせない向き**の`core/`内のimportの向きの項：「`CanvasManager` が `CompoundPathRenderer` を import する向き」の後に「`CanvasManager`・`ThumbnailRenderer` が `OpacityLayerRenderer` を import する向き」を足す。
*   **1章**の規則どうしのimportの項（フォルダ・一覧の規則の段）：`ShapeOpacityRules`（`ItemTreeRules`・`CompoundPathRules`・`ItemAttributeRules`をimport）が段の最後に加わることが資料の記述と食い違わないかT10で確かめ、食い違うときだけ直す。
*   **2章 責務の持ち主**に1行足すかを記載基準で判断する（案）：「まとめて薄くする描き方（画面外のキャンバスの大きさ・位置の求め方・`globalAlpha`の掛け方・落とし方） → `js/core/OpacityLayerRenderer.js` の `drawWithOpacity` だけ（書き出したJSの `draw` は `js/io/CodeExporter.js` の `DRAW_SOURCE` に写し、一致テストで確かめる）」。どのレンダラーにも書けてしまい、2か所に書くと見た目がずれるため、足す方向で判断する。
*   **2章**（案）：「図形の不透明度の効く値（複合パスのフォルダの中は効かない）と欄の対象 → `js/core/ShapeOpacityRules.js` の `collectShapeOpacities`・`selectOpacityTargets` だけ」。キャンバス・サムネイル・書き出し・欄の4か所が使うため、足す方向で判断する。
*   **3章「自動テスト」の`globalThis`・`window`の例外の一覧**：`test/core/KeyboardShortcuts.focus.test.js`を足す（5ファイル→6ファイル。T9で作る、スライダー・数字の欄・チェックボックスにフォーカスがあるときのキーの受理判定のテスト）。
*   `import-rules`の表は変えない。
*   （各タスクの実行時に影響が判明した場合は、この欄へ追記する）

## 3. タスクリスト
*   [x] タスク1: 不透明度の値の規則・効く値と欄の対象の規則・モデルの照会と変更（`core/`）
    *   **監査** : あり（アイテムの値の新しい規則・モデルの新しい変更口・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/core/ItemAttributeRules.js` :（更新）
        *   `./js/core/ItemTreeRules.js` :（更新。typedefと先頭のコメントだけ）
        *   `./js/core/ShapeOpacityRules.js` :（新規）
        *   `./js/core/VectorModel.js` :（更新）
        *   `./test/core/ItemAttributeRules.opacity.test.js` :（新規）
        *   `./test/core/ShapeOpacityRules.test.js` :（新規）
        *   `./test/core/VectorModel.opacity.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`OPACITY_FULL`・`isItemOpacity`と`resolveItems`の補い、`ShapeOpacityRules`の4関数、`VectorModel`の`getShapeOpacities`・`getOpacityTargets`・`setShapeOpacities`を作る。不透明度の決まり（持つもの・効く所・作り直しと複合パスでの扱い・データと描き方の置き場）をソースのコメントに書く。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`が通ること、画面が開けること（まだどこからも呼ばない）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク2: 作業データを版7にし、図形の要素に不透明度を読み書きする（`DocumentSerializer`）
    *   **監査** : あり（作業データの形と版の変更・マイグレーション）
    *   **対象ファイル** :
        *   `./js/io/DocumentSerializer.js` :（更新）
        *   `./test/io/DocumentSerializer.opacity.test.js` :（新規）
        *   版の数字（6→7）を書いている既存のテスト（4章の一覧）:（更新）
    *   **作業内容** :
        *   4章のとおり、版7・`MIGRATIONS[6]`・図形の要素の`opacity`の読み書き・`deserializeShapeElements`の第4引数`toOpacity`を足し、版7の説明をJSDocに書く。
        *   テストを書き、版の数字を書いている既存のテストを7に直す（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク3: 分割で新しい行へ不透明度を写し、作り直し・複製・貼り付け・取り消し・複合パス・フォルダでの受け継ぎを通しで確かめる
    *   **監査** : あり（作り直しでの受け継ぎ。要件4の表どおりかの確認）
    *   **対象ファイル** :
        *   `./js/edit/PathSplitEditor.js` :（更新）
        *   `./test/edit/ShapeOpacity.rebuild.flow.test.js` :（新規）
        *   `./test/edit/ShapeOpacity.items.flow.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`PathSplitEditor.#apply`で`pieces[1..]`の新しい行へ元の行の`opacity`を写し、クラスのJSDocに書く。
        *   受け継ぎの通しのテストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク4: 書き出し形式を版7にし、描画要素の不透明度を書き・読む（`SpriteSerializer`・`DrawElementReader`・`FileContentReader`）
    *   **監査** : あり（書き出し形式の形と版の変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/io/SpriteSerializer.js` :（更新）
        *   `./js/io/DrawElementReader.js` :（更新）
        *   `./js/io/FileContentReader.js` :（更新）
        *   `./test/io/SpriteSerializer.opacity.test.js` :（新規）
        *   `./test/io/DrawElementReader.opacity.test.js` :（新規）
        *   `./test/io/SpriteRoundTrip.opacity.test.js` :（新規）
        *   書き出し形式の版（6→7、受理しない版7→8）を書いている既存のテスト（4章の一覧）:（更新）
    *   **作業内容** :
        *   4章のとおり、版7・`resolveElementOpacity`・図形1つの要素の`opacity`・`layerBounds`・`DrawElementReader.toOpacity`・`FileContentReader`からの第4引数を足し、版7の説明とキー列をJSDocに書く。描き方（`DRAW_SOURCE`）はまだ変えない。
        *   テストを書き、版の数字を書いている既存のテストを直す（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク5: まとめて薄くする描き方の正本（`core/OpacityLayerRenderer.js`）を作る
    *   **監査** : あり（新しい仕組み。描き方の決まりの唯一の箇所）
    *   **対象ファイル** :
        *   `./js/core/OpacityLayerRenderer.js` :（新規）
        *   `./test/core/OpacityLayerRenderer.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`OPACITY_LAYER_MARGIN_PX`・`drawWithOpacity`を作り、描き方の決まり（大きさ・位置の求め方、描き先と重なる範囲、`globalAlpha`の掛け方、落とし方、0%・100%の扱い、写しの置き場）を先頭のJSDocに書く。まだどこからも使わない。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク6: エディタのキャンバスとサムネイルを不透明度で描く（`CanvasManager`・`ThumbnailRenderer`・`ThumbnailRules`・`ItemListWiring`・`main.js`）
    *   **監査** : あり（描画の変更・ファイルをまたぐ変更・ctxの状態の扱い）
    *   **対象ファイル** :
        *   `./js/core/CanvasManager.js` :（更新）
        *   `./js/core/ThumbnailRenderer.js` :（更新）
        *   `./js/core/ThumbnailRules.js` :（更新）
        *   `./js/wiring/ItemListWiring.js` :（更新）
        *   `./js/main.js` :（更新。`renderCurrentState`だけ）
        *   `./test/core/ThumbnailRenderer.test.js` :（更新。テストの追加）
        *   `./test/core/ThumbnailRules.test.js` :（更新。テストの追加）
    *   **作業内容** :
        *   4章のとおり、`render`の`shapeOpacities`・`measureShapeBounds`、`drawThumbnail`の`opacity`、`buildThumbnailKey`の`opacity`、`ItemListWiring`・`renderCurrentState`からの受け渡しを足す。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク7: 書き出したJSの`draw`（`DRAW_SOURCE`）に同じ決まりの写しを入れ、エディタの描き方との一致を確かめる
    *   **監査** : あり（書き出したJSの命令の変更・正本との一致）
    *   **対象ファイル** :
        *   `./js/io/CodeExporter.js` :（更新）
        *   `./test/io/CodeExporter.opacity.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`DRAW_SOURCE`に`resolveOpacity`・`readLayerBounds`・`createLayerCanvas`・`drawWithOpacity`の写しを足し、要素の描画を`drawWithOpacity`で包む。余白の値は`toModuleText`で埋め込む。JSDoc（`globalAlpha`・変換の扱いと、外部の名前の決まりに`OffscreenCanvas`の例外を足すこと）を直す。
        *   一致テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク8: 欄の判定の規則と編集の手順（`edit/OpacityFieldRules.js`・`edit/ShapeOpacityEditor.js`）
    *   **監査** : あり（新しい判定の規則・履歴の積み方）
    *   **対象ファイル** :
        *   `./js/edit/OpacityFieldRules.js` :（新規）
        *   `./js/edit/ShapeOpacityEditor.js` :（新規）
        *   `./test/edit/OpacityFieldRules.test.js` :（新規）
        *   `./test/edit/ShapeOpacityEditor.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`buildOpacityFieldView`・`parseOpacityInput`と、`ShapeOpacityEditor`の`getView`・`previewOpacity`・`commitPreview`・`setOpacity`を作る。まだ配線しない。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク9: 不透明度の欄の部品・HTML/CSS・配線と、スライダーにフォーカスがある間のキーの扱い（`palette/ShapeOpacityField.js`・`index.html`・`main.js`・`core/FocusKeyYieldRules.js`）
    *   **監査** : あり（新しいUI部品と配線・キーの扱いの規則の変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/palette/ShapeOpacityField.js` :（新規）
        *   `./index.html` :（更新）
        *   `./js/main.js` :（更新）
        *   `./js/core/FocusKeyYieldRules.js` :（更新。`TEXT_INPUT_TYPES`に`'range'`を足すことと、そのJSDoc）
        *   `./test/core/KeyboardShortcuts.focus.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、欄の部品・`#shape-opacity-field`のHTMLとCSS・右のパネルの列のコメント・`main.js`の生成と`syncShapeOpacityField`を足す。DOM部品・配線にはテストを置かない。
        *   4章のとおり、`FocusKeyYieldRules`の`TEXT_INPUT_TYPES`に`'range'`を足し、キーの受理判定のテストを書く。
        *   `node --test`全件合格・`node tools/check-rules.js`・画面が開けること（起動時にエラーが出ないこと）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク10: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、資料冒頭の記載基準に従って、層の地図・責務の持ち主・ソースの引き方が変わる所だけ今の形で書く（ファイルの責務・決まり・手順・Phaseの番号・経緯は書かない）。まとめて薄くする描き方の持ち主の1行を足すかを記載基準に照らして判断し、結果を4章に書く。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする。
        *   `node tools/check-rules.js`が通ること（importの表を変えないので結果は変わらない）。
        *   作業レポート（本RES）の詳細作業内容を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。各見出しの「指示」は計画時の詳細な指示で、「作業内容」は実行時に記入する。

### タスク1: 不透明度の値の規則・効く値と欄の対象の規則・モデルの照会と変更（`core/`）
*   **指示** :
    *   `core/ItemAttributeRules.js`：
        *   `export const OPACITY_FULL = 100`（不透明度の最大で既定の値。この値ではキーを持たない）と`export function isItemOpacity(value)`（0〜100の整数なら真。`Number.isInteger`で判定）を足す。
        *   `resolveItems`の補いに、図形の行の`opacity`が`isItemOpacity`でない、または`OPACITY_FULL`なら`delete item.opacity`、フォルダの行は常に`delete item.opacity`（今回フォルダは持たない。後で持たせるときはこの行を変える）を足す（`collapsed`・`compound`の補いと同じ箇所）。
        *   先頭の責務定義に「不透明度」を加え（3行以内を保つ）、先頭のJSDocに不透明度の値の決まり（0〜100の整数・%、100はキーなし、受理しない値は100%に補う、図形の行だけが持つ、効く値と欄の対象は`ShapeOpacityRules`、データの持ち方は`DocumentSerializer`・`SpriteSerializer`、描き方は`OpacityLayerRenderer`）を書く。`resolveItems`のJSDocも直す。
    *   `core/ItemTreeRules.js`：typedef `ShapeItem`に`@property {number} [opacity]`（不透明度。0〜99の整数のときだけ持つ。値の規則は`ItemAttributeRules`）を足し、先頭の「visible・locked は値を読まず写して保つだけ」に`opacity`を加える。コード（importを持たないことを含む）は変えない。
    *   新規`core/ShapeOpacityRules.js`（import：`ItemTreeRules`の`ITEM_KIND`ほか必要なもの、`CompoundPathRules`の`isCompoundGroup`、`ItemAttributeRules`の`OPACITY_FULL`・`isItemOpacity`）。先頭の責務定義は2章の予定のとおり。先頭のJSDocに：不透明度はアイテムの属性で図形クラスは知らないこと／効く所（図形1つの描く単位のキャンバス・サムネイル・書き出し）と効かない所（複合パスのフォルダの中＝`isCompoundGroup`の祖先を持つ図形。値は保つ）／作り直し・変形は行を保つので受け継ぐ（新しい行を作る分割は`PathSplitEditor`が写す）／新しく描く図形・スポイト・`D`は触れない。
        *   `export function readItemOpacity(item)` → 図形の行の`opacity`が`isItemOpacity`ならその値、それ以外は`OPACITY_FULL`。
        *   `export function collectShapeOpacities(items)` → `Map<図形, number>`：入れ子を深さ優先でたどり、複合パスのフォルダの中に入ったら（その下すべて）値を入れず、それ以外の図形の行で`readItemOpacity`が100未満のものだけ入れる（表示・ロックに依らない）。
        *   `export function selectOpacityTargets(items, shapes)` → `Array<{shape, opacity}>`：`shapes`（選択中で変えられる図形）の並びの順に、複合パスのフォルダの中でない図形だけを`{shape, opacity: readItemOpacity(その行)}`で返す。`items`に無い図形は除く。
        *   `export function applyShapeOpacities(items, changes)` → `changes`（`Array<{id, opacity}>`。`opacity`は0〜100の整数）を図形の`id`の行へ当てた新しい入れ子（当てる行は`{...item}`の写しで、100なら`opacity`を消し、0〜99なら置く。変わる行が1つも無ければ`items`と同じ参照を返す。受理しない値・無いidは無視）。
        *   各関数にJSDoc。
    *   `core/VectorModel.js`（import：`ShapeOpacityRules`の`collectShapeOpacities`・`selectOpacityTargets`・`applyShapeOpacities`）：
        *   `getShapeOpacities()` → `collectShapeOpacities(#items)`。
        *   `getOpacityTargets()` → `selectOpacityTargets(#items, this.getEditableSelectedShapes())`。
        *   `setShapeOpacities(changes)` → `applyShapeOpacities`の結果が同じ参照なら`false`（通知しない）、変われば`#items`を差し替え（`setItemStates`と同じ`#applyState`の形。選択は保つ）、1回通知して`true`。履歴は記録しない（呼び出し側の責務）。
        *   先頭の責務定義（3行以内）・クラスのJSDocに、アイテムの属性として不透明度を持つこと（照会と変更の口だけで、値の規則は`ItemAttributeRules`・`ShapeOpacityRules`）を加える。
    *   テスト（各ファイルの先頭行に単一責務のJSDoc。`node:test`・`node:assert/strict`）：
        *   `test/core/ItemAttributeRules.opacity.test.js`：`isItemOpacity`（0・50・100は真、-1・101・50.5・`'50'`・`NaN`・`null`・`undefined`は偽）。`resolveItems`：図形の行の0・99は残る、100・-1・101・50.5・`'50'`・`null`は消える、キーなしはキーなしのまま、フォルダの行の`opacity`は消える（入れ子の中も）、名前・表示・ロックの補いは今までどおり。
        *   `test/core/ShapeOpacityRules.test.js`：`readItemOpacity`（キーなし→100、50→50、受理しない値→100）。`collectShapeOpacities`（100の図形は入らない、0・50は入る、隠した・ロックした図形も入る、普通のフォルダの中は入る、複合パスのフォルダの中（入れ子の奥も）は入らない）。`selectOpacityTargets`（並びの順、複合パスの中を除く、`items`に無い図形を除く）。`applyShapeOpacities`（値を当てる・100で消える・変わらなければ同じ参照・無いidを無視・元の入れ子を書き換えない・フォルダの中の行にも当たる）。
        *   `test/core/VectorModel.opacity.test.js`：`setShapeOpacities`で`getShapeOpacities`が変わり1回通知、同じ値なら`false`で通知なし、選択は保つ、`getOpacityTargets`が選択中で変えられる図形（隠した・ロックした図形を除く）から複合パスの中を除く、`replaceShape`・`replaceShapesKeepingIds`の後も値が残る、`commitDraft`の新しい図形は100（`getShapeOpacities`に入らない）。
*   **作業内容** :
    *   `ItemAttributeRules`：`OPACITY_FULL`・`isItemOpacity`を追加。`resolveItems`でフォルダの行の`opacity`・図形の行の100と受理しない値のキーを消す。責務定義（3行）・値の決まりのコメント・`resolveItems`のJSDocを更新。
    *   `ItemTreeRules`：`ShapeItem`のtypedefに`opacity`、先頭の記述に`opacity`を追加（コードは変更なし）。
    *   `ShapeOpacityRules`（新規）：`readItemOpacity`・`collectShapeOpacities`・`selectOpacityTargets`・`applyShapeOpacities`。
    *   `VectorModel`：`getShapeOpacities`・`getOpacityTargets`・`setShapeOpacities`と、責務定義（3行を保つ）・クラスJSDocの追記。
    *   テスト3ファイルを新規作成。`node --test` 5188件全件合格、`node tools/check-rules.js` 合格。まだどこからも呼んでいない。

### タスク2: 作業データを版7にし、図形の要素に不透明度を読み書きする（`DocumentSerializer`）
*   **指示** :
    *   `CURRENT_DOCUMENT_VERSION = 7`。`MIGRATIONS[6]`を足す：`shapes`の要素を入れ子（フォルダの`children`）までたどり、図形・フォルダの要素の`opacity`キーを取り除いた写しを返す（値を足さない。引数を書き換えない。版4→5・5→6の前例の書き方に合わせる）。`MIGRATIONS`のJSDocに版7の行を足す。
    *   書き出し（図形のアイテム→図形の要素）：`locked`の直後に、行の`opacity`が`isItemOpacity`かつ`OPACITY_FULL`未満のときだけ`opacity`を書く（`ItemAttributeRules`から`OPACITY_FULL`・`isItemOpacity`をimport。importは既存の`resolveItems`の行に足す）。フォルダの要素には書かない。
    *   読み込み（図形の要素→アイテム）：図形の要素に`opacity`キーがあれば、その値をそのままアイテムの`opacity`へ写す（`name`・`visible`・`locked`と同じ。補いは`resolveItems`）。フォルダの要素の`opacity`は読まない。
    *   `deserializeShapeElements(elements, toShapeData, toCompoundShapeData = null, toOpacity = null)`：`toOpacity`が関数なら、図形1つの要素から作るアイテムに`opacity: toOpacity(element)`を足す（複合パスのフォルダにまとめた要素には使わない）。`toOpacity`が投げた例外は`toShapeData`と同じ図形単位の捕捉の中で扱う。JSDocに第4引数を書く。
    *   先頭の責務定義・作業データ形式のtypedef・版の説明に、版7：図形の要素の`opacity`（0〜99の整数。100はキーなし。`locked`の後。受理しない値は100%に補う。フォルダの要素は持たない。古い版の中の`opacity`は版6→7の変換で除く）を書く。
    *   既存のテストの版の数字を7に直す（作業データの版。意味は変えない）：`test/check/SpriteCheckInspector.test.js`（122行付近の`sourceVersion`）、`test/edit/ItemStateEditor.test.js`（231行付近）、`test/edit/PathSplitEditor.items.test.js`（214行付近）、`test/edit/PathVertexEditor.items.test.js`（226行付近）、`test/edit/TransformInputEditor.test.js`（382行付近）、`test/io/DocumentSerializer.collapsed.test.js`（81・156行付近）、`test/io/DocumentSerializer.compound.test.js`（63行付近）、`test/io/DocumentSerializer.items.test.js`（99行付近）、`test/io/DocumentSerializer.migration.test.js`（386〜389行付近：「版6は受理・版7は受理しない」を「版7は受理・版8は受理しない」に）、`test/io/DocumentSerializer.roundtrip.test.js`（544・545・651・721・722・790・907・974・1095行付近）、`test/io/SpriteSerializer.items.test.js`（144・147行付近）、`test/io/SpriteSerializer.source.test.js`（99・134行付近）、`test/io/SpriteSerializer.test.js`（63・139・140・1009行付近）、`test/io/SpriteSerializer.visibility.test.js`（119・120行付近）。`version: 6`を入力に使うテスト（例：`DocumentSerializer.fillGradient.test.js`）は版6の読み込みとして有効なので変えない。実行して落ちたものだけを、版の数字の更新として直す（一覧は`grep`で確かめる）。
    *   テスト`test/io/DocumentSerializer.opacity.test.js`：往復（0・50・99の図形で`opacity`が戻る、100の図形はキーを書かない＝要素の`Object.keys`に`opacity`が無い、キーの位置が`locked`の直後）、フォルダの行の`opacity`は書かない、版6以前（版1・版5・版6）の入力の`opacity`キーは取り除かれて100%になる、版7の受理しない値（101・-1・50.5・`'50'`・`null`）は100%に補う（読み飛ばしにしない）、版7のフォルダの要素の`opacity`は無視、`deserializeShapeElements`の第4引数で行に値が入る・省けば100%・複合パスにまとめた要素には使わない。
*   **作業内容** :
    *   `DocumentSerializer`：`CURRENT_DOCUMENT_VERSION = 7`、`migrateVersion6To7`（図形・フォルダの要素の`opacity`を入れ子までたどって除く。値は足さない）を`MIGRATIONS[6]`に登録。`#itemToElement`で図形の行の`opacity`が0〜99のときだけ`locked`の直後に書く。`#readElement`で図形の要素の`opacity`をそのまま行へ写す（補いは`resolveItems`。フォルダは読まない）。`deserializeShapeElements`に第4引数`toOpacity`を追加（図形1つの要素だけ。複合パスにまとめた要素には使わず、例外は図形単位の読み飛ばし）。先頭の責務定義・版の説明・typedef・MIGRATIONSのJSDocに版7を記述。
    *   既存テストの版の数字を7に更新（作業データの版のみ。スプライトの`formatVersion`は6のまま）。版8以上を拒否するテストは版8へ。新規`test/io/DocumentSerializer.opacity.test.js`を作成。`node --test` 5196件全件合格、`node tools/check-rules.js` 合格。

### タスク3: 分割で新しい行へ不透明度を写し、作り直し・複製・貼り付け・取り消し・複合パス・フォルダでの受け継ぎを通しで確かめる
*   **指示** :
    *   `edit/PathSplitEditor.js`の`#apply`：`pieces[1..]`の新しい行の値に、元の行（`original`）が`opacity`キーを持てばその値を写す（`name`と同じ。`{ kind, shape, name, ...(original && 'opacity' in original ? { opacity: original.opacity } : {}) }`の形でよい。表示・ロックは今までどおり写さない）。新しいimportは足さない。クラスのJSDoc（手順）に「新しくできた線は元の行の名前と不透明度を受け継ぐ」を書く。
    *   テスト（実物の`VectorModel`・`HistoryManager`・各Editorを組み合わせる。既存の`test/edit/*.flow.test.js`・`PathSplitEditor.items.test.js`の組み立て方に合わせる）：
        *   `test/edit/ShapeOpacity.rebuild.flow.test.js`：不透明度40の図形について、結合（土台の図形の値が残る。もう一方が別の値でも）・閉じる・分割（元の行と新しい行の両方が40）・区間の削除（残る線がすべて40）・頂点の追加と削除・角の切り替え・区間の種類の切り替え・四角からパスへの作り直し・描き足し・変形（数値の変形・拡大縮小・回転・移動のうちモデルの公開操作で行えるもの）の後に`model.getShapeOpacities()`が40を返す。作成途中の置き換え・新しく描いた図形は100。
        *   `test/edit/ShapeOpacity.items.flow.test.js`：複製・コピーと貼り付けで新しい図形が元の値を持つ、取り消し・やり直しで値が戻る（`setShapeOpacities`を`beginEdit`・`commitEdit`で挟んだ変更も）、複合パスに入れると`getShapeOpacities`から消え（行の値は保つ）、出すとまた効く、フォルダに入れる・出す・並べ替えで保つ、スポイト（`StyleEyedropper`）・`D`（`ShapeStyleEditor.resetColors`）・スタイルの反映で値が変わらない、直前に使った値に不透明度が入らない。
    *   受け継がない道筋が見つかったときは、その道筋を直さず中断して報告する（本計画の対象外のファイルの変更になるため）。
*   **作業内容** :
    *   `PathSplitEditor.#apply`：`pieces[1..]`の新しい行へ、元の行が`opacity`キーを持てばその値を写す（名前と同じ。表示・ロックは今までどおり写さない）。クラスのJSDocに「名前・不透明度の引き継ぎ」の節を足した。importは増やしていない。
    *   `test/edit/ShapeOpacity.rebuild.flow.test.js`（新規10件）：結合（土台＝奥の図形の値が残る。もう一方が別の値の2通り）・閉じる・分割（元の行・新しい行とも。取り消し/やり直し。100%はキーなしのまま）・区間の削除・頂点の追加と削除・角の切り替え・区間の種類の切り替え（直線・曲線）・四角からパスへ（`replaceShape`・keepId）・移動・頂点の移動・`replaceShapesKeepingIds`・新しく描いた図形（作成途中の置き換えは表に入らず、確定後も100%でキーなし）。
    *   `test/edit/ShapeOpacity.items.flow.test.js`（新規5件）：コピー・貼り付け・複製、取り消し/やり直し、複合パスの出し入れ（表から消えて行の値は保つ・出すとまた効く・取り消しでも保つ）、フォルダのまとめ・解除・並べ替え、スポイト・スタイルの反映・`D`・直前に使った値（不透明度が入らない・変わらない）。
    *   受け継がない道筋は見つからなかった。`node --test` 5211件全件合格、`node tools/check-rules.js` 合格。

### タスク4: 書き出し形式を版7にし、描画要素の不透明度を書き・読む（`SpriteSerializer`・`DrawElementReader`・`FileContentReader`）
*   **指示** :
    *   `io/SpriteSerializer.js`：
        *   `SPRITE_FORMAT_VERSION = 7`。`checkFormat`の説明を版1〜7に。
        *   `export function resolveElementOpacity(value)` → 0〜100の整数ならその値、それ以外は100（読む側の受理。`resolveElementStrokeCap`と同じ並び）。
        *   `serialize`：`collectShapeOpacities(items)`（`core/ShapeOpacityRules.js`からimport）で効く値を得て、描く単位が図形1つ（`DRAW_UNIT_KIND.SHAPE`）の要素だけ、値が100未満なら`toDrawElement()`の結果の最後に`opacity`、続けて`layerBounds: SpriteSerializer.#computeBounds([要素])`（`opacity`を足す前の要素で求める）を足す。`compoundPath`には足さない。最上位の`bounds`の求め方は変えない。
        *   typedef `DrawElement`に`opacity`・`layerBounds`を足し（`fillGradient`の「最後のキー」の記述を直す）、スプライトデータの最上位のtypedef・版の説明に版7（不透明度。古い読み手が無視すると濃く描くため版を分けた）を書く。
    *   `io/DrawElementReader.js`：`static toOpacity(element)` → 要素がプレーンなオブジェクトでない・`kind`が`compoundPath`なら100、それ以外は`resolveElementOpacity(element.opacity)`。例外を投げない。先頭の責務定義に「不透明度の読み取り」を加える（3行以内）。
    *   `io/FileContentReader.js`：描画要素から読む`deserializeShapeElements`の呼び出しに第4引数`(element) => DrawElementReader.toOpacity(element)`を渡す。JSDocを直す。
    *   既存のテストの書き出し形式の版を直す（`formatVersion` 6→7、「版7は受理しない」→「版8は受理しない」）：`test/edit/CompoundPath.flow.test.js`（296行付近）、`test/edit/TransformInputEditor.test.js`（379行付近）、`test/io/FileContentReader.test.js`（436行付近）、`test/io/SpriteSerializer.compound.test.js`（180〜186行付近）、`test/io/SpriteSerializer.items.test.js`（139〜142行付近）、`test/io/SpriteSerializer.test.js`（59・583〜589・688・700・763・1060〜1066行付近）、`test/io/SpriteSerializer.visibility.test.js`（118行付近）。実行して落ちたものだけを版の更新として直す。
    *   テスト：
        *   `test/io/SpriteSerializer.opacity.test.js`：100の図形の要素は`opacity`・`layerBounds`を持たない（キー列が今と同じ）、50の図形は最後に`opacity: 50`・`layerBounds`（`SpriteSerializer.computeShapesBounds([図形])`と同じ値）をこの順で持つ、0も書く、複合パスの中の図形の値は`compoundPath`に出ない、最上位の`bounds`は値が変わらない、隠した図形は要素にならない、`checkFormat`が版7を受理し版8を受理しない、`resolveElementOpacity`（0・50・100・受理しない値）。
        *   `test/io/DrawElementReader.opacity.test.js`：`toOpacity`（キーなし→100、50→50、受理しない値→100、`compoundPath`→100、オブジェクトでない→100）。
        *   `test/io/SpriteRoundTrip.opacity.test.js`：書き出し→`source`から読む・`source`の無いデータの`elements`から読む（`FileContentReader`経由）の両方で値が戻る、版6のスプライトデータ（`opacity`なし）は100%。
*   **作業内容** :
    *   `SpriteSerializer`：`SPRITE_FORMAT_VERSION = 7`、`resolveElementOpacity`（0〜100の整数以外は100）を追加、`serialize`で`collectShapeOpacities(items)`を使い図形1つの要素だけ、100未満のとき`opacity`・`layerBounds`（`opacity`を足す前の要素から`#computeBounds([要素])`）を最後に足す（`compoundPath`には足さない・最上位`bounds`は不変）。typedef・キー列・版の説明のJSDocを版7に更新。`DrawElementReader.toOpacity`を追加し責務定義に「不透明度の読み取り」を加えた。`FileContentReader`は第4引数`toOpacity`を渡し、JSDocを更新。
    *   既存テストの書き出し形式の版を6→7・「版7は受理しない」→「版8」に更新（CompoundPath.flow・TransformInputEditor・FileContentReader・SpriteSerializer.compound/items/visibility/本体）。新規テスト3ファイル（`SpriteSerializer.opacity`・`DrawElementReader.opacity`・`SpriteRoundTrip.opacity`）。`node --test` 5230件全件合格、`node tools/check-rules.js` 合格。描き方（`DRAW_SOURCE`）は未変更。

### タスク5: まとめて薄くする描き方の正本（`core/OpacityLayerRenderer.js`）を作る
*   **指示** :
    *   新規`core/OpacityLayerRenderer.js`（importなし）。先頭の責務定義は2章の予定のとおり。先頭のJSDocに2章「描き方の決まり」の1〜9の全部と、写し（`io/CodeExporter.js`の`DRAW_SOURCE`）がこれに合わせること、使う所（`CanvasManager`・`ThumbnailRenderer`）、画面外のキャンバスを使い回さないこと、描き先と重なる範囲だけにする理由（大きく拡大しても画面外のキャンバスが描き先より大きくならない）を書く。
    *   `export const OPACITY_LAYER_MARGIN_PX = 4`。
    *   `export function drawWithOpacity(ctx, opacity, getBounds, drawContent)` → `void`。2章の手順1〜9のとおり。非公開の補助（外枠の読み取り、画面の画素の範囲の計算、キャンバスの作成）は同じファイルの関数にしてよい（テストのためにexportしない）。キャンバスの作成は`ctx.canvas && ctx.canvas.ownerDocument && typeof ctx.canvas.ownerDocument.createElement === 'function'`なら`createElement('canvas')`に`width`・`height`を設定、そうでなく`typeof OffscreenCanvas === 'function'`なら`new OffscreenCanvas(w, h)`、例外は捕まえて落とし方へ。
    *   テスト`test/core/OpacityLayerRenderer.test.js`（`globalThis`に代入しない。偽の`ctx`は呼ばれた命令と`globalAlpha`への代入を記録する素のオブジェクト、`ctx.canvas`は`{ width, height, ownerDocument: { createElement } }`、作られる偽のキャンバスは`getContext('2d')`で同じ記録先へ「layer」と分かる形で記録する偽の`ctx`を返す）：
        *   100・`undefined`・受理しない値：`drawContent`が元の`ctx`で1回呼ばれ、`save`・`globalAlpha`の代入・`getTransform`が無い。
        *   0：`drawContent`が呼ばれず命令なし。
        *   50・恒等変換：画面外のキャンバスの大きさと`drawImage`の位置が外枠の`floor`/`ceil`±4、画面外の`ctx`の`setTransform`が`(1,0,0,1,-x0,-y0)`、元の`ctx`は`save → setTransform(1,0,0,1,0,0) → globalAlpha=0.5 → drawImage(layer, x0, y0) → restore`。
        *   呼ばれた時点の`globalAlpha`が0.8なら0.4を掛ける。描いた後の`ctx`の`globalAlpha`・変換が呼ぶ前と同じ（偽の`ctx`の`save`/`restore`で状態を戻す形）。
        *   倍率2（`devicePixelRatio` 2相当）・縦横の倍率が違う変換（例：`a=2, d=2.0001`）・回転（30°）の変換：写した4隅から求めた範囲と、画面外の`setTransform`の値。
        *   描き先と重なる範囲：外枠が描き先より大きいとき大きさが描き先に収まる、描き先の外なら何も描かない。
        *   落とし方：`getTransform`が無い／`ctx.canvas`が無く`OffscreenCanvas`も無い（Node）／`createElement`が投げる／`getContext`が`null`／外枠が`null`・有限でない、のどれも`save → globalAlpha=0.5 → drawContent(ctx) → restore`で例外を出さない。
*   **作業内容** :
    *   新規`js/core/OpacityLayerRenderer.js`：`OPACITY_LAYER_MARGIN_PX = 4`・`drawWithOpacity`（手順1〜9）。先頭のJSDocに決まりの全部・写しの置き場・使う所・使い回さないこと・描き先と重なる範囲にする理由を書いた。非公開の補助は`drawWithAlphaOnly`・`readBaseAlpha`・`readBounds`・`computeLayerRange`・`clipToTarget`・`createLayerCanvas`・`getLayerContext`。importなし・どこからも未使用。
    *   新規`test/core/OpacityLayerRenderer.test.js`（16件。`globalThis`に代入しない）：100等・0・50恒等・`globalAlpha`0.8・倍率2・縦横違い・回転30度・描き先に収まる・描き先の外・幅0・落とし方（getTransformなし／canvasなし／createElementが投げる／getContextがnull／外枠不正／変換が有限でない）。`node --test`全件合格、`node tools/check-rules.js`合格（先頭に「責務:」の語が要る）。

### タスク6: エディタのキャンバスとサムネイルを不透明度で描く（`CanvasManager`・`ThumbnailRenderer`・`ThumbnailRules`・`ItemListWiring`・`main.js`）
*   **指示** :
    *   `core/CanvasManager.js`：`render`の`state`に`shapeOpacities = new Map()`（`Map<図形, 0〜99の整数>`。入らない図形は100%）と`measureShapeBounds = () => null`（図形→線を含む外枠）を足す。描く単位のループで、アウトライン表示でない図形1つの描画`shape.draw(this.ctx)`を`drawWithOpacity(this.ctx, shapeOpacities.get(shape), () => measureShapeBounds(shape), (target) => shape.draw(target))`に替える（`OpacityLayerRenderer`からimport）。複合パス・アウトライン表示・ホバーの強調・頂点のハンドル・外枠・作成途中の図形は変えない。`render`のJSDocに2つの`state`を書き、先頭のJSDoc（または描く単位の項）に「図形1つの描く単位だけ不透明度をかける。値は引数で受け取り、モデルを持たない」を書く。
    *   `core/ThumbnailRenderer.js`：`drawThumbnail(canvas, shape, bounds, pixelRatio, opacity = 100)`。最後の`copy.draw(ctx)`を`drawWithOpacity(ctx, opacity, () => bounds, (target) => copy.draw(target))`に替える（`setTransform`の後なので`bounds`は今の座標系の外枠）。JSDocに`opacity`と「0%は空に見える・複合パスの中の図形は呼び出し側が100を渡す」を書く。
    *   `core/ThumbnailRules.js`：`buildThumbnailKey(shapeData, pixelRatio, opacity = 100)`のキーに不透明度を含め、不透明度だけが変わっても描き直すようにする。JSDocを直す。
    *   `wiring/ItemListWiring.js`の`#drawVisibleThumbnails`：ループの前に`const opacities = this.#model.getShapeOpacities()`、行ごとに`const opacity = opacities.get(row.shape)`を`buildThumbnailKey`・`drawThumbnail`へ渡す（`Map`に入らない図形は`undefined`になり、`buildThumbnailKey`・`drawThumbnail`の既定の引数（100）と`drawWithOpacity`の「`undefined`は100扱い」で100%になる。`?? 100`のような`100`の直書きは`OPACITY_FULL`と重複するので書かない）。
    *   `main.js`の`renderCurrentState`：`canvasManager.render`の`state`に`shapeOpacities: model.getShapeOpacities()`と`measureShapeBounds: (shape) => shapeExtentReader.getShapeBounds(shape)`を足す（`shapeExtentReader`は同じ関数より前で生成済み）。関数のJSDocを直す。新しい同期経路は足さない。
    *   テスト：`test/core/ThumbnailRenderer.test.js`に、`opacity`を省いた・100のとき今までと同じ命令、50のとき偽の`ctx.canvas.ownerDocument`で画面外のキャンバスに描いて`drawImage`する、0のとき何も描かない、を足す。`test/core/ThumbnailRules.test.js`に、不透明度が違えばキーが違う・同じなら同じ、を足す。`CanvasManager`・`ItemListWiring`・`main.js`にはテストを置かない（`CanvasManager`の図形の描画の一致は`OpacityLayerRenderer`のテストとT7の一致テストで確かめる）。
*   **作業内容** :
    *   `CanvasManager.render`：`state`に`shapeOpacities = new Map()`・`measureShapeBounds = () => null`を足し、アウトライン表示でない図形1つの描画を`drawWithOpacity(this.ctx, shapeOpacities.get(shape), () => measureShapeBounds(shape), (target) => shape.draw(target))`に替えた（`OpacityLayerRenderer`をimport）。複合パス・アウトライン・ホバー・ハンドル・外枠・作成途中は変更なし。`render`のJSDocに2つの`state`を追記。
    *   `ThumbnailRenderer.drawThumbnail(..., opacity = OPACITY_FULL)`：最後の描画を`drawWithOpacity(ctx, opacity, () => bounds, (target) => copy.draw(target))`に替えた。JSDocに`opacity`を追記。
    *   `ThumbnailRules.buildThumbnailKey(shapeData, pixelRatio, opacity = OPACITY_FULL)`：鍵を`${pixelRatio}|${opacity}|${JSON}`にした。JSDoc更新。
    *   `ItemListWiring.#drawVisibleThumbnails`：`model.getShapeOpacities()`から行ごとの`opacity`を鍵・描画へ渡す（`100`の直書きなし）。
    *   `main.js`の`renderCurrentState`：`shapeOpacities`・`measureShapeBounds`を足し、JSDocを直した。
    *   テスト：`ThumbnailRenderer.test.js`に不透明度の3件（省略・100は直接描く／50は画面外のキャンバスへ描き`globalAlpha`0.5で`drawImage`／0は何も描かない）、`ThumbnailRules.test.js`に鍵の1件を追加。`node --test`全5250件合格・`node tools/check-rules.js`合格。

### タスク7: 書き出したJSの`draw`（`DRAW_SOURCE`）に同じ決まりの写しを入れ、エディタの描き方との一致を確かめる
*   **指示** :
    *   `io/CodeExporter.js`の`DRAW_SOURCE`に、`core/OpacityLayerRenderer.js`の`drawWithOpacity`と同じ手順・同じ命令の並びの写しを足す：`resolveOpacity(element)`（`compoundPath`・受理しない値は100。`SpriteSerializer.resolveElementOpacity`と同じ受理）、`readLayerBounds(value)`、`createLayerCanvas(ctx, width, height)`、`drawWithOpacity(ctx, opacity, getBounds, drawContent)`。余白は`const LAYER_MARGIN = …;`として`toModuleText`で`OPACITY_LAYER_MARGIN_PX`（`core/OpacityLayerRenderer.js`からimport）を埋め込む（`DEFAULT_STROKE_WIDTH`・`OUTSIDE_STROKE_CLIP_EXTENT`と同じ形）。写しのコメントに「`js/core/OpacityLayerRenderer.js`の`drawWithOpacity`に合わせる（正本はエディタ側）」と、決まりの要約を書く。
    *   `draw`の要素のループを`drawWithOpacity(ctx, resolveOpacity(element), () => readLayerBounds(element.layerBounds), (target) => drawElement(target, element))`の形にする（今の要素1つを描く関数の名前に合わせる）。100%の要素は今と同じ命令の並び（`save`・`globalAlpha`を足さない）。
    *   `DRAW_SOURCE`・`toModuleText`の説明の「`globalAlpha`は明示しない」を「不透明度を持つ要素だけ、呼ばれた時点の`globalAlpha`に掛け合わせて描き、`restore`で戻す。ほかの要素では明示しない」に直す。同じ段落の「変換はグラデーションの塗りの間だけ`save`→`transform`→`restore`で掛け」にも、「不透明度を持つ要素の`drawImage`の間だけ`save`→`setTransform`→`restore`で画面の画素に合わせる（描いた後に残さない）」を加える。
    *   `DRAW_SOURCE`のJSDocの「このテキストの中で`import`・テンプレート文字列・外部の名前（`window`等）を使わない。」（`js/io/CodeExporter.js`の43行）を、例外の形に直す：「このテキストの中で`import`・テンプレート文字列・実行環境の外部の名前（`window`・`document`等）を使わない。例外は`OffscreenCanvas`だけで、`typeof OffscreenCanvas === 'function'`で有無を確かめてから使う（不透明度の画面外のキャンバスを、描き先のキャンバスから文書をたどれない環境（Worker・`OffscreenCanvas`の描き先など）でも作るため。無い環境で参照しても`ReferenceError`にならず落とし方へ進むよう`typeof`で確かめる）。画面外のキャンバスは引数の`ctx`からたどる`ctx.canvas.ownerDocument.createElement`で作り、グローバルの`document`は使わない。ECMAScriptの組み込み（`Math`・`Number`・`Array`・`Object`）は外部の名前に当たらない。」。写しが参照する実行環境の外部の名前は`OffscreenCanvas`の1つだけにすること（`createLayerCanvas`の中の`typeof`の確認と`new OffscreenCanvas(w, h)`の2か所。ほかに外部の名前を足したら、この例外に挙げてから使う）。`createLayerCanvas`の写しのコメントにも、`OffscreenCanvas`を`typeof`で確かめる理由を1行書く。
    *   テスト`test/io/CodeExporter.opacity.test.js`（既存の`test/io/CodeExporter.test.js`の、書き出したJSをdata URLで動的importして記録する偽の`ctx`で比べる形に合わせ、補助関数はこのファイルの中に書く。`globalThis`に代入しない）：エディタ側`drawWithOpacity(ctx, 不透明度, () => SpriteSerializer.computeShapesBounds([図形]), (t) => 図形.draw(t))`と、書き出したJSの`draw(ctx)`（外側の`save`・線の設定・`restore`を除いた部分）の記録（元の`ctx`と画面外の`ctx`の両方）が一致すること。組み合わせ：不透明度100・50・0／線と塗り・線だけ・塗りだけ・グラデーションの塗り・内側と外側の線の図形／恒等・倍率2・回転・縦横の倍率が違う変換／落とし方（`getTransform`なし・`ctx.canvas`なし・`getContext`が`null`）／描き先の外。100%の書き出しの命令が今までと同じこと（既存の一致テストが通ること）も確かめる。書き出したJSのテキストが`OffscreenCanvas`を`typeof OffscreenCanvas === 'function'`の確認の後でだけ参照することも確かめる（Nodeには`OffscreenCanvas`が無いので、`ctx.canvas`の無い偽の`ctx`で50%の要素を描いて例外が出ず落とし方の命令になること）。
*   **作業内容** :
    *   `js/io/CodeExporter.js`：`OPACITY_LAYER_MARGIN_PX`を`core/OpacityLayerRenderer.js`からimportし、`toModuleText`で`const LAYER_MARGIN = 4;`を`STROKE_CLIP_EXTENT`の次の行に埋め込む。`DRAW_SOURCE`に`resolveOpacity`・`readLayerBounds`・`createLayerCanvas`・`drawWithOpacity`の写し（コメントに「正本はエディタ側」と決まりの要約）を足し、`draw`の要素のループを`drawWithOpacity(ctx, resolveOpacity(element), () => readLayerBounds(element.layerBounds), (target) => drawElement(target, element))`にした。落とし方の`save`・`globalAlpha`・`restore`は正本の`drawWithAlphaOnly`と同じ命令の並び（写しでは`fallback`の1つの関数にまとめた）。`DRAW_SOURCE`のJSDocの`globalAlpha`・変換の扱いと、外部の名前の決まり（`OffscreenCanvas`だけ`typeof`で確かめてから使う例外）を指示どおり直し、`toModuleText`前の説明に`LAYER_MARGIN`を足した。写しが参照する外部の名前は`OffscreenCanvas`（`createLayerCanvas`の`typeof`と`new`の2か所）だけ。
    *   写しと正本の違い（命令の並びは同じ）：正本は`readBounds`で外枠を検証するが、写しは呼び出し側の`readLayerBounds`が検証し、`drawWithOpacity`の中では`null`だけを見る。`globalAlpha`の読み取りは、正本が描いた後、写しが先頭（`drawContent(layer)`は`ctx`の`globalAlpha`を変えないので結果は同じ）。
    *   `OpacityLayerRenderer.js`のJSDoc「`CodeExporter.toModuleText`が余白を埋め込む」は実装と一致した（変更なし）。
    *   テスト`test/io/CodeExporter.opacity.test.js`（新規、60件）：不透明度50・0×6種の図形（線と塗り・線だけ・塗りだけ・グラデーションの塗り・内側・外側）×4種の変換（恒等・倍率2・回転・縦横の倍率が違う）で、エディタ側`drawWithOpacity`と書き出したJSの`draw`の記録（元の`ctx`と画面外の`ctx`）が`deepStrictEqual`で一致／呼ばれた時点の`globalAlpha`への掛け合わせ／描き先の外／落とし方3種（`getTransform`なし・`ctx.canvas`なし・`getContext`が`null`）／`layerBounds`が読めない要素は落とし方／100%（キーなし・100・受理しない値・`compoundPath`）は直接描く／`OffscreenCanvas`を`typeof`の後でだけ参照／余白の埋め込み。`globalThis`への代入なし。`node --test`全5310件合格・`node tools/check-rules.js`合格。
    *   diff監査の修正（テストだけ、ソースは不変）：(1) 偽の`getTransform`も記録に残すようにし、100%の要素の記録に`save`・`restore`・`set:globalAlpha`・`drawImage`・`createElement`・`getTransform`・`setTransform`・画面外の命令が無いことと、100%の図形の記録が不透明度の処理を通らない`shape.draw(ctx)`の記録と一致する（`getTransform`の有無どちらでも）ことを足した。(2) 図形×変換の総当たりに不透明度100を加え、正本`recordEditor`と突き合わせた。(3) 落とし方3種に不透明度0・100でも正本と一致するテストを足した。描き先の外のテストの期待は`getTransform`の記録1件になった。`node --test`・`node tools/check-rules.js`合格。

### タスク8: 欄の判定の規則と編集の手順（`edit/OpacityFieldRules.js`・`edit/ShapeOpacityEditor.js`）
*   **指示** :
    *   新規`edit/OpacityFieldRules.js`（importなし）。先頭の責務定義は2章の予定のとおり。0・100は`core/ItemAttributeRules.js`の値に合わせて写す旨をコメントに書く（`edit/`の規則は`core/`の import 先に列挙されていないため）。
        *   typedef `OpacityFieldView`（`enabled: boolean`・`value: number|null`・`mixed: boolean`・`sliderValue: number`）。
        *   `export function buildOpacityFieldView({ targetOpacities, hasSelectedGroup })` → 2章「要件1」の判定のとおり。
        *   `export function parseOpacityInput(text)` → 2章「要件1」のとおり（`'50.5'`→51、`'-3'`→0、`'120'`→100、`'abc'`・`''`・`'  '`→`null`）。
    *   新規`edit/ShapeOpacityEditor.js`（import：`./OpacityFieldRules.js`だけ）。注入：`model`（`getOpacityTargets()`・`getSelectedGroupIds()`・`getShapes()`・`setShapeOpacities(changes)`）、`editRecorder`（`beginEdit()`・`commitEdit()`）。先頭の責務定義は2章の予定のとおり。クラスのJSDocに手順（開かずに映す→戻してから1件、変わらない確定は記録しない、セッションが壊れたら捨てる、履歴は`beginEdit`・`commitEdit`だけ）と、知らないこと（DOM・図形種別・操作モード）を書く。
        *   `getView()` → `buildOpacityFieldView({ targetOpacities: model.getOpacityTargets().map(t => t.opacity), hasSelectedGroup: model.getSelectedGroupIds().length > 0 })`（`getSelectedGroupIds`の戻り値の形に合わせる）。
        *   `previewOpacity(text)` → 欄が押せないなら`false`。`parseOpacityInput`が`null`なら`false`。セッションが無ければ対象の`{shape, id, opacity}`を控えて作る。対象すべてへ値を`setShapeOpacities`で当てる（記録しない）。`true`。
        *   `commitPreview()` → セッションが無ければ`false`。セッションを外し、壊れていれば（控えた図形のインスタンスが`model.getShapes()`に無い）`false`。最後の値を読み、控えの元の値へ戻し（記録しない）、元の値と違う図形が無ければ`false`、あれば`beginEdit` → 値 → `commitEdit`で1件、`true`。
        *   `setOpacity(text)` → 未確定のセッションがあれば先に`commitPreview()`。欄が押せない・読めなければ`false`。対象の値がすべて同じなら記録せず`true`、違えば`beginEdit` → `setShapeOpacities` → `commitEdit`、`true`。
    *   テスト：
        *   `test/edit/OpacityFieldRules.test.js`：対象0→押せない、フォルダを選んでいる→押せない（対象があっても）、そろう→値、そろわない→混在・空・つまみ100、押せない→つまみ100、`parseOpacityInput`の各入力。
        *   `test/edit/ShapeOpacityEditor.test.js`（実物の`VectorModel`・`HistoryManager`を組み合わせる。既存の`ShapeStyleEditor.test.js`の組み立てに合わせる）：スライダーの途中の値を何度映しても履歴0件、確定で1件、取り消しで引く前の値に戻る、元と同じ値で確定すると0件、数字の欄の確定で1件、同じ値は0件、読めない入力は`false`で値が変わらない、複合パスの中の図形だけ選ぶと押せない、フォルダを選ぶと押せない、ロック・隠した図形は対象外、確定の前に図形が消えたら記録しない、値を変えると対象すべてがその値になる。
*   **作業内容** :
    *   新規`js/edit/OpacityFieldRules.js`（importなし）：`OpacityFieldView`のtypedef・`buildOpacityFieldView`・`parseOpacityInput`。0・100は`core/ItemAttributeRules.js`に合わせて写す旨をコメントに書いた。
    *   新規`js/edit/ShapeOpacityEditor.js`（`OpacityFieldRules`だけimport）：`getView`・`previewOpacity`・`commitPreview`・`setOpacity`。セッションは`{targets: [{shape, id, opacity}], value}`。壊れ（控えた図形が`model.getShapes()`に無い）のときは戻さず捨てる。履歴は`beginEdit`・`commitEdit`だけ。まだ配線しない。
    *   新規テスト`test/edit/OpacityFieldRules.test.js`・`test/edit/ShapeOpacityEditor.test.js`（実物の`VectorModel`・`SnapshotAdapter`・`HistoryManager`）。`node --test`全5362件合格、`node tools/check-rules.js`合格。

### タスク9: 不透明度の欄の部品・HTML/CSS・配線（`palette/ShapeOpacityField.js`・`index.html`・`main.js`）
*   **指示** :
    *   新規`palette/ShapeOpacityField.js`（importなし）。先頭の責務定義は2章の予定のとおり。`constructor({ rootElement, onPreview, onPreviewEnd, onCommit })`（要素は`rootElement`の中から`#shape-opacity-slider`・`#shape-opacity-number`を引く。引けなければ`console.warn`して何もしない部品にする。既存の部品の流儀に合わせる）。
        *   スライダー（2章「要件1」の「キー」のとおり）：
            *   `input` → `onPreview(slider.value)`。
            *   `pointerdown` → ポインタで操作中の印（private のフィールド）を立てる。
            *   `pointerup`・`pointercancel` → `onPreviewEnd()`（途中の値が無ければ何も記録しない。`ShapeOpacityEditor.commitPreview`はセッションが無ければ`false`）→ 印を下ろす → `slider.blur()`（今と同じ値の所をクリックして離したときは`change`が起きないので、ここでフォーカスを外してキーをキャンバスへ返す）。
            *   `change` → `onPreviewEnd()` → ポインタで操作中の印が立っていれば、印を下ろして`slider.blur()`（スライダーの外で離して`pointerup`がスライダーに来ないとき）。印が無い`change`（`Tab`でフォーカスして矢印キー・`Home`・`End`などで変えたとき）では`blur()`しない（続けて矢印キーでスライダーを動かせるように。フォーカス中のキーは`FocusKeyYieldRules`で守られる）。
            *   `pointerup`と`change`の起きる順はブラウザに依らず、`onPreviewEnd()`が2回呼ばれても2回目はセッションが無く記録しない（1回引いて離すまでが1件）。
            *   クラスのJSDocに、キーの扱い（フォーカス中のキーは`core/FocusKeyYieldRules.js`の判定で数字の欄と同じくキャンバスに取られないこと、ポインタで操作した後は`blur()`すること、キーボードの操作では外さない理由）を書く（既存の`OptionBarCornerGroup`のキーの扱いの書き方に合わせる）。
        *   数字の欄：`change`（`Enter`・離れたとき）→ `onCommit(number.value)`の後、常に最後に受けた表示を書き戻す。`blur` → 書き戻す。
        *   `render(view)`：最後の表示を控え、`disabled`をスライダー・数字の欄の両方へ、スライダーの`value`へ`sliderValue`、数字の欄はフォーカス中でなければ`value`（`null`なら空）、`placeholder`は`mixed`なら`'混在'`、そうでなければ空。判定はしない（照会の結果を当てるだけ）。
        *   各メソッドにJSDoc。
    *   `index.html`：`#item-list-panel`の`.side-panel-body`の先頭（`#item-list`の前）に`<div id="shape-opacity-field" class="shape-opacity-field">`（`<span class="shape-opacity-label">不透明度</span>`・`<input type="range" id="shape-opacity-slider" min="0" max="100" step="1" value="100" disabled>`・`<input type="number" id="shape-opacity-number" min="0" max="100" step="1" disabled>`・`<span class="shape-opacity-unit">%</span>`）を足す。CSSは既存の欄（オプションバーの数字の欄・`.item-list-footer`）の値・カスタムプロパティを使い、1行の`display: flex`・`flex: 0 0 auto`で240pxに収める（新しい寸法・色の値が要るなら`:root`に足す）。押せない見た目は既存の`disabled`の見た目に合わせる。右のパネルの列へパネルを足す手順のコメントに「中身にはスクロールする部分の外に、高さの変わらない行（欄・ボタンの行）を置いてよい」を加える（`SidePanelColumn`・`SidePanelWiring`・`SidePanelLayoutRules`は変えない）。
    *   `main.js`：`ShapeOpacityEditor`（`model`・`editRecorder: historyManager`）と`ShapeOpacityField`（`rootElement: document.getElementById('shape-opacity-field')`、`onPreview: (text) => shapeOpacityEditor.previewOpacity(text)`、`onPreviewEnd: () => shapeOpacityEditor.commitPreview()`、`onCommit: (text) => shapeOpacityEditor.setOpacity(text)`）を生成し、`function syncShapeOpacityField() { shapeOpacityField.render(shapeOpacityEditor.getView()); }`を`model.onChange(syncShapeOpacityField)`で購読し、起動時に1回呼ぶ（`syncOptionBarCornerGroup`などの並びに合わせる）。生成の位置は`historyManager`の生成後。コメント・JSDocを書く。
    *   `core/FocusKeyYieldRules.js`（2章「要件1」の「キー」の1.）：
        *   `TEXT_INPUT_TYPES`に`'range'`を足す。直前のJSDocの「含めないtypeの例」から`range`を除き、「`range`（スライダー）は文字の欄ではないが、矢印キー・`Home`・`End`で値を動かし、フォーカス中に`Backspace`・`Delete`・文字キー・矢印キーがキャンバスのショートカット（削除・ツールの切り替え・微調整）に取られないよう、数字の欄と同じく含める（今当たるのは図形のパネルの不透明度のスライダー）」を書く。
        *   `isTextInputElement`のJSDocに、判定する要素は「キーをすべて部品自身の入力・操作に譲る欄」（文字の欄と`range`）であることと、`range`を含める理由を1行で加える。関数の名前・引数・ほかの関数（`isSpaceOperatedInputElement`・`isSpaceYieldedElement`）・ほかのtypeの一覧は変えない（呼び出し側の`KeyboardShortcuts`・`InputTracker`・`AltKeyGuard`は【関係する範囲】の外で、変えない）。先頭の責務定義は変えない。
    *   テスト`test/core/KeyboardShortcuts.focus.test.js`（新規。先頭行に単一責務のJSDoc「KeyboardShortcutsのkeydownハンドラ経由で、フォーカスしている入力部品（スライダー・数字の欄・チェックボックス）ごとのキーの受理判定を検証する。documentとDOMの型の仮の値をglobalThisへ置き、置いた値はafterで元に戻す」。仮の値の置き方・戻し方・`press`の補助は`test/core/KeyboardShortcuts.keydown.test.js`の形に合わせ、補助関数はこのファイルの中に書く）：
        *   `document.activeElement`が`type: 'range'`の仮の`HTMLInputElement`のとき：`Backspace`・`Delete`・ツールの文字キー（`KeyV`・`KeyA`）・`KeyD`（線と塗りの色を戻す）・`ArrowLeft`・`Shift+ArrowLeft`・`Escape`・`Ctrl+Z`のどれも注入の操作を呼ばず、`preventDefault`もしない。
        *   `type: 'number'`のとき：同じく何も呼ばない（今までどおり）。
        *   `type: 'checkbox'`のとき：`Backspace`・`Delete`は呼ばず、`Ctrl+Z`は`undo`を呼ぶ（今までどおり。手順4）。
        *   フォーカスなし（`null`）のとき：`Delete`が`deleteSelection`を、`ArrowLeft`が`nudgeSelection`を呼ぶ（対照）。
    *   DOM部品・配線にはテストを置かない。`node --test`・`node tools/check-rules.js`が通り、画面が起動時にエラーにならないこと。
*   **作業内容** :
    *   新規`js/palette/ShapeOpacityField.js`（importなし）：`input`→`onPreview`、`pointerdown`で印、`pointerup`・`pointercancel`→`onPreviewEnd`・印を下ろす・`blur()`、`change`→`onPreviewEnd`・印があれば下ろして`blur()`。数字の欄は`change`→`onCommit`→書き戻し、`blur`→書き戻し。`render(view)`は`disabled`・つまみ・数字の値（フォーカス中は書かない）・`placeholder`（混在）を当てるだけ。キーの扱いをクラスのJSDocに書いた。
    *   `index.html`：`#item-list-panel`の`.side-panel-body`の先頭に`div#shape-opacity-field`（見出し・スライダー・数字の欄・%）を足し、`.shape-opacity-*`のCSS（1行flex・`flex: 0 0 auto`・スライダーは`flex: 1 1 auto; min-width: 0`・数字の欄は幅48px・押せない見た目は既存のボタンと同じ`opacity: 0.4`）を足した。新しい色・寸法のカスタムプロパティは足していない。右のパネルの列のコメントに「高さの変わらない行を置いてよい」を加えた。
    *   `main.js`：`historyManager`の後（角のまとまりの配線の直後）に`ShapeOpacityEditor`・`ShapeOpacityField`を生成し、`syncShapeOpacityField`を`model.onChange`で購読、起動時に1回呼ぶ。
    *   `core/FocusKeyYieldRules.js`：`TEXT_INPUT_TYPES`に`'range'`を足し、`TEXT_INPUT_TYPES`と`isTextInputElement`のJSDocを直した（先頭の責務定義・ほかの関数は変えていない）。
    *   新規テスト`test/core/KeyboardShortcuts.focus.test.js`：`range`・`number`にフォーカスがあるとき9種のキーが何も呼ばず`preventDefault`もしない、`checkbox`で`Backspace`・`Delete`は呼ばず`Ctrl+Z`は`undo`、フォーカスなしで`Delete`→`deleteSelection`・`ArrowLeft`→`nudgeSelection`。`node --test`全5384件合格、`node tools/check-rules.js`合格（違反0件）。画面の起動は未確認（ブラウザ操作はしていない）。

### タスク10: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
*   **指示** :
    *   2章『開発資料の更新予定』の各項（各タスクで追記されたものを含む）を、資料冒頭の記載基準に従って反映する。`core/`内のimportの向きの項に`CanvasManager`・`ThumbnailRenderer`→`OpacityLayerRenderer`を足す。2章「責務の持ち主」の2行（まとめて薄くする描き方、効く値と欄の対象）は記載基準（どのファイルにも書けてしまい、1か所に置かないと壊れる概念か）に照らして足すかを判断し、判断と理由をこの欄に書く。Phaseの番号・経緯・ファイルの責務の説明は書かない。3章「自動テスト」の`globalThis`・`window`の例外の一覧に`test/core/KeyboardShortcuts.focus.test.js`を足す（ファイルの数の記述も直す）。`import-rules`の表は変えない。
    *   `node tools/check-rules.js`が通ること。
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`を更新：①1章`core/`内のimportの向きに「`CanvasManager`・`ThumbnailRenderer`が`OpacityLayerRenderer`をimportする向き」を足した。②2章「責務の持ち主」に2行足した（まとめて薄くする描き方→`OpacityLayerRenderer.js`の`drawWithOpacity`だけ／図形の不透明度の効く値と欄の対象→`ShapeOpacityRules.js`の`collectShapeOpacities`・`selectOpacityTargets`だけ）。判断と理由：前者はどのレンダラーにも書けてしまい、キャンバス・サムネイルと書き出したJSで2か所に書くと見た目がずれる。後者はキャンバス・サムネイル・書き出し・欄の4か所が使い、1か所に置かないと効く値がずれる。どちらも記載基準に合うので足した。③3章の`globalThis`・`window`の例外の一覧に`test/core/KeyboardShortcuts.focus.test.js`を足し、5ファイルを6ファイルに直した。④規則どうしのimportの項は、`ShapeOpacityRules`がフォルダ・一覧の規則以外の規則として「ほかの規則のファイルだけ」をimportする形に収まり、食い違わないので変えなかった。`import-rules`の表は変えていない。`node tools/check-rules.js`の実行結果はオーケストレータに委ねる（実行していない）。

### 通しの監査の指摘によるコメントの修正
*   `js/io/SpriteSerializer.js`23行（版6の段落）の「`checkFormat`は版1〜6を受理する」を消した（版7の段落の記述と矛盾していたため。ほかの版の段落も受理する版には触れていない）。コメントのみの変更。`node --test`全5384件合格、`node tools/check-rules.js`合格（違反0件）。

## 5. 懸念事項・要確認ポイント
* **画面外のキャンバスの大きさ（大きく拡大したとき）**：描き先のキャンバスと重なる範囲だけにする（2章の手順5）。画面外のキャンバスは描き先より大きくならず、描き先の外にある図形は何も描かない。書き出したJSの`draw`も同じ（ゲーム側の描き先の`ctx.canvas`の大きさで切る。`ctx.canvas`の大きさが読めないときは切らない）。ゲーム側が`clip`で狭めていても、その範囲より広めに作るだけで見た目は同じ。
* **性能**：1〜99%の図形は再描画のたびに図形ごとに画面外のキャンバスを作り、線を含む外枠（`computeShapesBounds([図形])`）を求める。半透明の図形が多い・大きく写るときに重くなりうる（使い回し・性能の改善は今回やらない）。テストプレイで確かめてほしい。
* **0%の図形**：エディタ・書き出したJSとも何も描かない。`globalCompositeOperation`が特殊なとき（`copy`など）だけ`globalAlpha`0の`drawImage`と違いうるが、エディタ・エンジンの通常の描き方では見た目は同じ。
* **描画要素に`layerBounds`を足すこと**：書き出したJSの`draw`が線を含む外枠を自分で計算しないよう（とがった角の先・四角の端の計算を`DRAW_SOURCE`へ写さないよう）、1〜99%の要素にだけ書き出し時に求めた外枠を持たせる。最上位の`bounds`とは別のキー名にした。OZ Engineへの連絡（版7の通知）は今回出さない。
* **サムネイルの複合パスの中の図形**：キャンバスと同じく100%で描く（効かない値をサムネイルにも出さない）。
* **スライダーのキー**：今の`FocusKeyYieldRules`は`range`を文字の欄に含めない（10行）ため、何も手当てしないとスライダーにフォーカスが残ったとき（今と同じ値の所をクリックして離したとき・`Tab`でフォーカスしたとき）に、`Backspace`・`Delete`（選択中の図形の削除）・ツールの文字キー（`V`・`A`など）・`D`（色を戻す）・矢印キー（微調整）・`Esc`がキャンバスのショートカットに取られる。本計画はT9で、①`FocusKeyYieldRules`の`TEXT_INPUT_TYPES`に`range`を足して、フォーカス中のキーを数字の欄と同じくすべてスライダーに譲り（`Backspace`・`Delete`・文字キー・矢印キーとも取られない。矢印キーはスライダーの値を動かし、1回押すごとに1件記録）、②ポインタで操作した後は`pointerup`・`pointercancel`・（ポインタで操作中の）`change`で`blur()`してキーをキャンバスへ返す。どちらも【関係する範囲】の中で済み、範囲の外のファイル（`KeyboardShortcuts.js`・`InputTracker.js`・`AltKeyGuard.js`）は変えない。
    *   副作用（数字の欄と同じ）：`Tab`でスライダーにフォーカスしている間は、`Ctrl+Z`などの`Ctrl`付きのショートカット・`Esc`も働かず、`Space`でパンせず、`Alt`単独の抑止も働かない。テストプレイで気になれば別の作業にする。
    *   範囲の外の`KeyboardShortcuts.js`・`InputTracker.js`・`AltKeyGuard.js`のJSDoc・コメントは「テキスト入力中（`isTextInputElement`）」と書いており、`range`を含むことは`FocusKeyYieldRules.js`のJSDocにだけ書く（関数の名前は変えない。呼び出し側のコメントは関数の名前どおりの言い回しのままで誤りにはならず、範囲の外なので変えない）。手当ては範囲の中で済むので、発注者の判断事項は無い。
* **スライダーを引く途中に取り消し（`Ctrl+Z`）などが起きたとき**：`commitPreview`がセッションの壊れを見て記録しないが、控えた値と途中の値の組み合わせによっては見た目が途中の値のまま残りうる（`ShapeStyleEditor`の色の編集と同じ扱い）。
* **`test/check/SpriteCheckInspector.test.js`**：確認用ページは変えないが、作業データの版を書いているテストなので数字だけ直す。
* **アイコンの絵（`asset/sprite/`）**：版6のままで、`checkFormat`が受理するので差し替えない。
* **目視での確認（テストプレイ）**：線と塗りの図形を50%にしたとき重なりが濃くならないこと、拡大・回転・`devicePixelRatio` 2でぼけ・ずれが無いこと、サムネイル・書き出したJS・PNGの見た目が同じこと、欄が240pxに収まること、ホバー・外枠・ハンドル・アウトライン表示が変わらないこと。
* **【関係する範囲】の外で読んだソースと理由**：
    *   `js/shapes/PathJoinRules.js`（結合の`targetId`が線・塗りを受け継ぐ図形かの確認）、`js/edit/PathJoiner.js`・`js/edit/PathSplitEditor.js`（作り直しで行を保つか・新しい行を作るかの確認）。
    *   `js/io/FileContentReader.js`（描画要素から組み立てる呼び出しの確認）、`js/edit/ShapeExtentReader.js`（線を含む外枠の照会の確認）、`js/core/ThumbnailRules.js`（線の太さの下限・余白・描き直しのキーの確認）。
    *   `js/core/ItemRowRules.js`・`js/palette/SidePanelColumn.js`（`grep`で、行の作り方と中身の高さの測り方が固定の行を許すかの確認）、`js/core/GroupCollapseRules.js`の`withoutCollapsed`（アイテムの写し方の確認）、`js/core/VectorModel.js`の`addShapesWithNewIds`・`replaceShape`（行の値の写し方）。
    *   `js/main.js`の`renderCurrentState`・各`sync*`の並び、`js/wiring/ItemListWiring.js`の`#drawVisibleThumbnails`（配線の位置の確認）。
    *   `tools/check-rules.js`の先頭（検査の対象の確認）、`test/`の`grep`（版の数字を書くテストの一覧）と`test/io/CodeExporter.test.js`の偽の`ctx`の補助関数（一致テストの形の確認）、`_log/res/closed/261205_1338_RES_Phase15-03_Stroke_Cap_Join.md`（計画書の書き方の前例）。
    *   `js/core/KeyboardShortcuts.js`の受理判定（`#handleKeyDown`の手順2・4と対応表）・`js/core/InputTracker.js`の`Space`の扱い（`handleKeyUp`・`#handleSpaceKeyDown`）・`js/core/AltKeyGuard.js`（`FocusKeyYieldRules`の判定がどこで使われ、`range`を足すと何が変わるかの確認。`InputTracker`は【関係しない】に挙がるが、変えずに読むだけ）、`test/core/KeyboardShortcuts.keydown.test.js`（`globalThis`に仮の値を置くテストの形の確認）、`js/palette/OptionBarCornerGroup.js`の`blur()`の前例。
* **開発資料の判断の要る向き**：T6で`ThumbnailRenderer`がレンダラー`OpacityLayerRenderer`をimportする向きは、資料の今の記述（`core/`内の向きの列挙）に無いため、T10まで資料と食い違う。T6の監査ではこの計画書の更新予定を根拠として扱ってほしい。
* **`globalThis`の例外の一覧**：T9で作る`test/core/KeyboardShortcuts.focus.test.js`は`globalThis`に仮の値を置くため、開発資料3章の例外の一覧（今は5ファイル）にT10で足すまで資料と食い違う。T9の監査ではこの計画書の更新予定を根拠として扱ってほしい。
* **T2で気づいた点**：版6→7の変換は`opacity`を図形・フォルダの両方から除く（版6以前に意味が無いため）。版1〜3の入力にはフォルダが無く、版3→4で`type: 'group'`は`children: null`の読み飛ばしになる（既存の挙動）。`DocumentSerializer.js`の`DOCUMENT_FORMAT`周りの文言以外の挙動は変えていない。図形の行の`opacity`は`ShapeFactory.fromJSON`には渡らず（図形データに入らない）、行の属性として`#readElement`で別に写す。
* **T8で気づいた点**：`previewOpacity`は欄が押せるかを`getView()`で毎回見る（途中の値を映した後も対象は同じ図形なので押せるまま）。確定の戻し（元の値へ戻す）は通知を1回出すため、`commitPreview`は戻し・値の反映で`model.onChange`が続けて通知する（履歴には影響しない）。開発資料への影響は新しく無し（`edit/`内の`ShapeOpacityEditor`→`OpacityFieldRules`は表に収まる）。
* **T7で気づいた点**：`toModuleText`の出力に`const LAYER_MARGIN = 4;`の行が増え、書き出したJSのテキストが変わる（`spriteData`の形・`export default`は不変）。100%の要素の命令の並びは今までと同じ（既存の`CodeExporter.test.js`は無変更で合格）。目視確認：書き出したJSをゲーム側で読み込んで50%の図形が重なり無しで薄く出ること、PNG出力がエディタと同じ見た目であること。開発資料への影響は新しく無し（`io/ → core/`のimportは表に収まる）。
* **T6で気づいた点**：計画の既定の引数の`100`は、`OPACITY_FULL`（`core/ItemAttributeRules.js`）を`ThumbnailRenderer`・`ThumbnailRules`からimportして使った（`core/`内の「レンダラー→規則」「規則→規則」の向きで表に収まり、`check-rules`も合格）。直書きは使っていない。`ThumbnailRules`が`ItemAttributeRules`（`ItemTreeRules`・`ShapeFactory`をimport）をimportするため、サムネイルの規則の依存が少し広がる（循環なし）。サムネイルの鍵に不透明度を入れたので、`toJSON`に入らない行の属性の変更でも描き直される。目視確認：50%の図形で、キャンバス・サムネイルの薄さが同じこと、不透明度の変更でサムネイルが更新されること（欄はT9）。
* **T3で気づいた点**：結合で値が残るのは「土台（`planJoin`の`targetId`＝奥の図形）」の行（結合後の図形は新しいidだが、`replaceShape`が`targetId`の行を保つ）。テストは奥の図形の値で確かめている。分割の`#apply`は元の行に`opacity`キーがあるときだけ写す（100%＝キーなしは新しい行もキーなし）。`rearrangeItems`は並びが同じだと`false`を返す（テストの作り方の注意）。目視確認：分割・結合の後に一覧のサムネイル・キャンバスの薄さが保たれること（T6以降）。
* **T4で気づいた点**：`SpriteSerializer.js`は`core/ShapeOpacityRules.js`をimportした（`io/ → core/`の表に収まる）。`resolveElementOpacity`の受理範囲は`ItemAttributeRules.isItemOpacity`と同じ0〜100の整数だが、`io/`内の読み取りの集約のため`core/`のものは使わず写している。`layerBounds`は`serialize`のたびに図形ごとに求める（1〜99%の図形だけ）。書き出したJS（`DRAW_SOURCE`）はまだ`opacity`を使わない（T7）ため、この時点では50%の図形も濃く描かれる。
* **T9で気づいた点（T8の監査の指摘「引く途中に選択が変わると、`previewOpacity`は最初に控えた対象に映し続ける」への確認）**：スライダーを引いている間に選択が変わりうる道筋を調べた。①キー：スライダーにフォーカスがある間のキーは`FocusKeyYieldRules`で欄に譲られ、削除・ツール切り替え・矢印の微調整・`Ctrl+Z`などは働かない（テストで確認）。②マウス：ボタンを押している間は、キャンバスのクリック・一覧の行・メニューの操作は起きない。③`input`ごとの`setShapeOpacities`が出す`model.onChange`は`syncShapeOpacityField`を呼ぶが、対象は同じ図形で値もそろっているので欄の表示は引いている値のままで、引く操作を邪魔しない。④残る道筋は、タッチなど複数のポインタで別の指がキャンバス・一覧を触るとき、または他の配線が`model.onChange`で選択を変えるときだが、今のコードに該当する物は見つけていない。変えずに残した：この場合`commitPreview`は最初に控えた対象へ映して確定し、選択が変わった後の図形は変えない（控えた図形が消えたときは記録せず捨てる）。目視確認：引いている途中に別の指で図形を選んだときの挙動。
* **T9：スライダーの`blur()`と`ShapeOpacityField`**：`pointerup`・`pointercancel`は`onPreviewEnd`の後に必ず`blur()`する（`change`が来ないクリックでもフォーカスを外す）。数字の欄の`render`はフォーカス中は値を書かず、`change`・`blur`の書き戻しだけがフォーカス中でも書く。目視確認：スライダーを引いて離した後に`Delete`が図形の削除として働くこと、数字の欄が240pxに収まること、押せないときの見た目。開発資料への影響は新しく無し（更新予定の`globalThis`の例外の一覧の1ファイルは今回のテストで該当）。
* **T5で気づいた点**：描き先の幅・高さが有限の数なら切る（0以下は何も描かない）。数でないときは切らず、切った後に面積が無ければ何も描かない（`clipToTarget`）。`drawContent`の中の例外は捕まえない（画面外のキャンバスの作成・`getContext`の例外だけを落とし方へ回す）。T7の`DRAW_SOURCE`の写しはこの手順・命令の並び（`layer.setTransform`→`drawContent`→`save`→`setTransform`→`globalAlpha`→`drawImage`→`restore`）に合わせること。
