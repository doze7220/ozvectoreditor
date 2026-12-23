# PROJECT_ARCHITECTURE.md
## OZ Vector Editor 入口の地図

**読者**：このリポジトリのコードを読めるAI。

**記載基準**
本資料は、ソースを読み始めるための入口の地図である。どのファイルが何を担うか・関数の中身・ファイルをまたぐ決まり・複数のファイルに書き足す手順は、ソースに書いてあり、ソースを直接読む。
*   第一の目的はハルシネーションの防止、第二がコンテキストの削減。第二のために第一を犠牲にしない。
*   書くのは次の3つだけ：層の地図（フォルダごとの責務と、import・呼び出ししてよい向き）、責務の持ち主（どのファイルにも書けてしまいそうで、1か所に置かないと壊れる概念と、その持ち主のファイル）、ソースの引き方（ソースのどこに何が書いてあるかの約束と、ソースに置き場のないプロジェクト全体の約束）。大きさは文字数で縛らず、中身で判断する。
*   ソースに書くもの（本資料には書かない）：ファイルの責務（各ファイルの先頭の責務定義）、関数・型の中身と使い方（JSDoc）、「ここだけで求める」「ほかで数え直さない」「この順に呼ぶ」のようなファイルをまたぐ決まりの中身と理由（その決まりを守る側の関数・型のJSDoc）、複数のファイルに書き足す手順（その種類の一覧・表を持つファイルの、先頭のコメントか一覧・表の直前のコメント。JSDoc・HTML・CSS のコメント）。
*   経緯は書かない：どのPhaseで足した・変えたか、まだ変えていないこと、旧称、予定（〜で作る・〜で直す）、DIR・REQ・RES への参照は書かない。今の形だけを書く。いつ・なぜ変えたかは DIR・REQ・RES と git の履歴で辿れる。
*   重複させない：同じ事実は1か所にだけ書き、ほかからは参照する。ソースに書いてあることは、本資料に書かない。
*   誤った記述は、長さに関係なく直すか消す。
*   書き足す・書き換える行は、この基準で書く。

---

### 1. 層の地図
AIは新規にファイルを作成、あるいはログを記録する際、必ずこの構造に準拠すること。ファイル単位の責務は各ファイルの先頭の責務定義を正とし、ここには書かない。

```text
/oz-vector-editor/
├── index.html     # エディタ本体の入口
├── sprite-check.html  # スプライト確認用ページの入口
├── js/
│   ├── main.js    # エディタ本体の入口スクリプト（共通の部品の生成・エディタをまたぐつなぎ（注入で行う）・起動の順）
│   ├── common/    # 2つ以上のエディタが実際に使うものだけを置く。どのエディタも import しない（型参照も）
│   ├── vector/    # ベクターエディタだけが使うもの（直下の VectorEditorSetup.js はこのエディタの組み立て）。使ってよいのは自分の中と common/ だけで、ほかのエディタは import しない（型参照も）
│   ├── character/ # キャラクターエディタだけが使うもの（直下の CharacterEditorSetup.js はこのエディタの組み立て。shapes/ は無い）。使ってよいのは自分の中と common/ だけで、ほかのエディタは import しない（型参照も）
│   ├── sound/     # サウンドだけが使うもの（直下の SoundEditorSetup.js はこのエディタの組み立て。shapes/・wiring/ は無い）。使ってよいのは自分の中と common/ と音のエンジン（oz/sound.js）だけで、ほかのエディタは import しない（型参照も）
│   └── check/     # スプライト確認用ページの起動・ファイルの判定・描画
├── oz/            # 音のエンジン（OZ Engine の音の部分の写し）。編集しない。js/ から使うのは oz/sound.js だけ
├── asset/
│   ├── icon/      # WEBアイコン（ブラウザのタブなどに出る4つのPNG）。HTMLの<link>だけが使う。JSからはimportしない
│   └── sprite/    # ボタンのアイコン・一覧のアイコン・カーソルの絵のスプライトJSの置き場（対応は2章の責務の持ち主の行）。本アプリの書き出しが作った生成物で、手で書き換えない。何もimportしない
├── test/          # 自動テスト（node --test でのみ実行。js/ を import し、index.html・js/からは参照しない）。中はjs/の構成に合わせる
├── tools/         # 開発用の検査のスクリプト（node で実行し、node: と js/common/io/ を import する（細部は下の表）。index.html・js/・test/ からは参照しない）
│
├── PROJECT_CONSTITUTION.md
├── PROJECT_ARCHITECTURE.md
│
├── _doc/
│
└── _log/
    ├── req/
    │   └── closed/    # アーカイブ済みREQの退避先
    └── res/
        └── closed/    # アーカイブ済みRESの退避先
```

js/common/・js/vector/・js/character/・js/sound/ の中の役割のフォルダ：

```text
├── core/      # 横断的な処理（入力→状態→描画の複数層にまたがるもの）・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品
├── shapes/    # 図形種別ごとのデータ保持・描画・当たり判定・図形データとの相互変換。図形クラス（種別ごとに1ファイル）／図形クラスなどが使う共通の関数（ShapeGeometry・ShapeDataValidation・StrokePosition・StrokeCapJoin・FillGradient・BezierHandle・EllipseBezier）／図形をまたぐ規則（shapes/ の外から使う）の3種類を置く。図形クラスが扱う座標はすべてワールド座標で、オフセットは渡されない。図形クラスに基底クラスは無く、共通部分は関数の切り出しで共有する
├── palette/   # 自己完結するUI部品（DOM操作専任）。VectorModel・図形データ・選択状態に関与せず、受け取るのは注入された値とコールバックのみ。オプションバーのまとまりごとに1ファイル。自己完結するUI部品はここに追加する
├── wiring/    # DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たず、core/ の規則と部品・palette/ のUI部品・edit/ の照会・asset/sprite/ のスプライトの描画・注入された関数・core/ の状態を持つクラスのメソッドへ渡すだけ
├── edit/      # io/・core/ の機能を組み合わせて図形一式・音の一覧を扱う手順と、音を鳴らす手順。DOM・図形種別の分岐・図形固有のプロパティ名（例外は StylePanelRules・ShapeStyleEditor。共通プロパティのスタイル7つ（線の色・太さ・線の位置・線の端・線の角・塗りの色・塗りのグラデーション）を読む）・図形のid形式・操作モードを知らず、InputTracker に依存しない。状態を持つ依存（VectorModel・HistoryManager・CanvasStorage など）と操作モードに依存する判定・処理は注入で受け取る（実体は各エディタの組み立てのファイルの `VectorEditorSetup`・`CharacterEditorSetup`・`SoundEditorSetup` と `main.js` が与える）。core/ から使うのは規則のファイルだけ
└── io/        # 作業データ形式の変換・スプライト・キャラクターファイル（書き出し形式）の組み立てとテキストからの読み取り・書き出したスプライトJSのPNG用の<canvas>への描き出し・開く／インポートで選ばれたファイルの中身の判別・保存先（IndexedDB のキャンバスの記録・キャラクターの記録・キャラクターの書き出したときの中身の控え・キャンバスの一覧の構成（プロジェクト・フォルダ・置き場所・開閉）・書き出していない変更の印と下絵の記録・音の記録（軽い値と中身）・localStorage）の読み書きとすべて消す口とファイルの読み書き（読み取り（画像のデコード・音のファイルの中身の読み切りを含む）・ダウンロード）と、ドラッグ＆ドロップで落とした物（ファイル・フォルダ）の取り出しと中身の読み取りと、複数のファイルをまとめる zip のバイト列の組み立てと、音のエンジンの呼び出しのみ
```

import・呼び出ししてよい向き：
*   本線は `main.js → 各エディタの組み立て（VectorEditorSetup・CharacterEditorSetup・SoundEditorSetup） → edit/ → io/ → core/ → shapes/` の一方向（隣どうしの向き）。`edit/` より下は、各エディタと `common/` の中の役割のフォルダの間の向き。`js/` の実行時の import に循環は無い。
*   import してよい向きは次の表だけ。`tools/check-rules.js` がこの表を読んで照らす（書式・照らし方の細部はそのファイルにある）。

```import-rules
# <出元> -> <先> …  : 出元（フォルダは / で終わる。中のファイルすべて）が import してよい先
# 出元だけ: <名> …  : その向きを使ってよい出元のファイル（.js を除いた名前）
# 先だけ: <名> …    : その向きで import してよい先のファイル
# (型参照)          : JSDoc の import('…') 型参照だけの行。この行のあるフォルダの組の型参照は、この行で照らす
#                     （ほかの型参照はフォルダの向きだけを照らし、出元だけ・先だけを当てない）
# なし              : 何も import しない
# node:             : Node の組み込みモジュール
js/main.js             -> js/common/core/ js/common/edit/ js/common/io/ js/common/palette/ js/common/wiring/
js/main.js             -> js/vector/         先だけ: VectorEditorSetup
js/main.js             -> js/character/      先だけ: CharacterEditorSetup
js/main.js             -> js/sound/          先だけ: SoundEditorSetup
js/common/edit/        -> js/common/edit/
js/common/edit/        -> js/common/io/      出元だけ: CanvasFileOperations CanvasLibrary ShapeExtentReader
js/common/edit/        -> js/common/core/    (型参照)  出元だけ: CanvasLibrary
js/common/io/          -> js/common/io/ js/common/core/
js/common/core/        -> js/common/core/
js/common/core/        -> js/common/shapes/  出元だけ: ShapeFactory
js/common/core/        -> js/common/shapes/  出元だけ: RotationRules  先だけ: ShapeGeometry
js/common/core/        -> js/common/shapes/  (型参照)  出元だけ: ScaleHandleRules RotationRules  先だけ: ShapeGeometry
js/common/shapes/      -> js/common/shapes/
js/common/wiring/      -> js/common/core/ js/common/palette/
js/common/palette/     -> なし
js/vector/VectorEditorSetup.js -> js/vector/core/ js/vector/edit/ js/vector/io/ js/vector/palette/ js/vector/wiring/
js/vector/VectorEditorSetup.js -> js/common/core/ js/common/edit/ js/common/io/ js/common/palette/ js/common/wiring/
js/vector/edit/        -> js/vector/edit/
js/vector/edit/        -> js/vector/core/    出元だけ: GroupEditor ItemStateEditor NudgeEditor PathSplitEditor PathVertexEditor PositionInputEditor TransformInputEditor
js/vector/edit/        -> js/vector/shapes/  出元だけ: EndpointSnapper PathConvertEditor PathSplitEditor PathVertexEditor
js/vector/edit/        -> js/common/edit/    出元だけ: ShapeOrderEditor
js/vector/edit/        -> js/common/io/      出元だけ: ClipboardController ShapeInserter SnapshotAdapter
js/vector/edit/        -> js/common/core/    出元だけ: ClipboardController CompoundPathEditor GroupEditor ItemRenameEditor ItemStateEditor PathSplitEditor PositionInputEditor PositionInputRules ShapeOrderEditor ShapeStyleEditor SnapshotAdapter StyleEyedropper TransformInputEditor TransformInputRules
js/vector/edit/        -> js/common/shapes/  出元だけ: PathJoiner EndpointSnapper
js/vector/edit/        -> js/vector/io/      (型参照)  出元だけ: UnderlayRules
js/vector/io/          -> js/vector/core/
js/vector/core/        -> js/vector/core/ js/common/core/
js/vector/shapes/      -> js/vector/shapes/ js/common/shapes/
js/vector/wiring/      -> js/vector/core/ js/vector/edit/ js/vector/palette/ js/common/core/ js/common/edit/
js/vector/wiring/      -> js/common/wiring/  出元だけ: ItemListWiring  先だけ: ItemListRowDrag
js/vector/palette/     -> なし
js/character/CharacterEditorSetup.js -> js/character/core/ js/character/edit/ js/character/io/ js/character/palette/ js/character/wiring/
js/character/CharacterEditorSetup.js -> js/common/core/ js/common/edit/ js/common/io/ js/common/wiring/
js/character/edit/     -> js/character/edit/ js/common/edit/
js/character/edit/     -> js/character/io/   (型参照)  出元だけ: CharacterPartEditRules
js/character/io/       -> js/character/core/
js/character/core/     -> js/character/core/ js/common/core/
js/character/wiring/   -> js/character/core/ js/character/palette/ js/common/core/ js/common/palette/
js/character/wiring/   -> js/character/edit/ (型参照)  出元だけ: CharacterPartListWiring CharacterViewWiring
js/character/wiring/   -> js/common/wiring/  (型参照)  出元だけ: CharacterPartListWiring  先だけ: ItemListRowDrag
js/character/palette/  -> なし
js/sound/SoundEditorSetup.js -> js/sound/core/ js/sound/edit/ js/sound/io/ js/sound/palette/
js/sound/SoundEditorSetup.js -> js/common/core/ js/common/edit/ js/common/io/ js/common/wiring/
js/sound/edit/         -> js/sound/edit/ js/common/edit/
js/sound/edit/         -> js/common/core/    出元だけ: SoundImportRules  先だけ: SoundFileRules
js/sound/io/SoundEngine.js -> oz/sound.js
js/sound/io/           -> js/sound/core/      出元だけ: SoundVolumeStorage  先だけ: SoundVolumeRules
js/sound/core/         -> js/sound/core/ js/common/core/
js/sound/palette/      -> なし
js/check/              -> js/check/
js/check/              -> js/common/io/      先だけ: SpriteSerializer
asset/sprite/          -> なし
test/                  -> js/ node:
tools/                 -> node:
tools/                 -> js/common/io/      出元だけ: check-ozve  先だけ: FileContentReader
```

*   表で照らせない、判断の要る向き（監査で見る）：
    *   役割のフォルダの間の決まり（次の行からの `core/`・`shapes/`・`edit/`・`wiring/` の決まり）は、`common/`・`vector/`・`character/`・`sound/` のどれの中の向きにも、`js/vector/`・`js/character/`・`js/sound/` から `js/common/` へまたぐ向き（例：`js/vector/edit/ → js/common/core/`）にも当たる。
    *   `edit/ → core/` で import するのは `core/` の状態を持たない規則のファイルのみ（`VectorModel` と、履歴の `beginEdit`・`commitEdit` の口（`HistoryManager`）は注入で受け取る）。
    *   `edit/` 内の import は、1件の編集操作の手順・UIの手順がその規則を import する形と、規則の `StylePanelRules`・`FillGradientRules` が色の規則 `ColorRules` を、`StylePanelRules` がグラデーションの規則 `FillGradientRules` を import する形と、下絵の規則 `UnderlayRules` が位置の欄・不透明度の欄の規則 `PositionInputRules`・`OpacityFieldRules` を import する形と、キャンバスの一覧の管理 `CanvasLibrary` が木の規則 `CanvasTreeRules`・名前の規則 `CanvasNameRules`・印の規則 `UnexportedMarkRules` を、`CanvasNameRules`・`UnexportedMarkRules` が `CanvasTreeRules` を import する形と、zip の手順 `CanvasZipExporter` が zip の中身の一覧の規則 `CanvasZipRules` を import する形と、キャラクターの書き出しの手順 `CharacterExporter` が規則 `CharacterExportRules` と `CanvasZipRules` を、キャラクターの印の持ち主 `CharacterExportMarks` が規則 `CharacterMarkRules` を import する形と、ドロップの手順 `CanvasDropImporter` がドロップの計画の規則 `CanvasDropRules` を、`CanvasDropRules` が木の規則 `CanvasTreeRules` を import する形と、キャラクターの一覧の管理 `CharacterLibrary` が `CharacterListRules`・`CanvasNameRules` を、`CharacterListRules` が `CanvasTreeRules`・`CanvasNameRules` を import する形と、キャラクターの中身の手順 `CharacterPartEditor` が規則 `CharacterPartEditRules` を、`CharacterPartEditRules` が `ShapeOrderRules` を import する形と、キャラクターのアンカーの置く手順 `CharacterAnchorEditor` が規則 `CharacterAnchorEditRules` を import する形と、`CharacterPartEditor` と一覧とのつなぎ `CharacterCanvasLink` が規則 `CharacterCanvasRules` を、`CharacterCanvasRules` が `CanvasTreeRules` を import する形と、キャラクターファイルの読み込みの手順 `CharacterImporter` が規則 `CharacterCanvasRules` を import する形と、音の一覧の規則 `SoundListRules` が `CanvasTreeRules` を、音の一覧の管理 `SoundLibrary` が `SoundListRules` を、音を読む順の規則 `SoundImportRules` が `SoundListRules`・`CanvasTreeRules` を、読み込みの手順 `SoundImporter` が `SoundImportRules` を、選んでいる音の覚え書きを持つ `SoundDetail` が規則 `SoundMemoRules` を import する形と、鳴らす手順 `SoundPlayer` が規則 `SoundPlayRules` と `SoundLoader`（定数 `SOUND_NAME`）を、ロードする `SoundLoader` が `SoundPlayRules`（`isSameSoundKey`）を import する形だけ。
    *   `shapes/` 内は、規則のファイルが図形クラス・ほかの規則のファイルを import する。
    *   `wiring/` が `core/` の状態を持つ部品を生成して持つのは、`ItemListRowDrag`・`CanvasListRowDrag`・`SidePanelWiring`・`CharacterPartDrag` の `DragTracker` の4つだけ（ほかは注入された部品のメソッドを呼ぶだけ）。パーツの一覧の配線 `CharacterPartListWiring` は、`CharacterEditorSetup` が注入する生成の関数で `ItemListRowDrag` を持つ。
    *   表の `js/common/core/ -> js/common/shapes/` の行の細部：`RotationRules` が `ShapeGeometry` から import するのは `applyAffineTransformToPoint` のみ。`(型参照)` の行の型参照が指すのは `ShapeGeometry` の `AffineTransform`。
    *   `core/` 内の import の向きは次だけ。処理・レンダラー・小さな部品・状態を持つクラスが状態を持たない規則の関数を import する向き／`ShapeFactory` を import する向き／`InputTracker`・`CharacterInputTracker` が生成して持つ `DragTracker` を import する向き／規則の関数が別の規則の関数を import する向き／`CanvasManager` が `DrawUnitRenderer`・`OpacityLayerRenderer` を import する向き／`DrawUnitRenderer` が `CompoundPathRenderer`・`OpacityLayerRenderer` を import する向き／`ThumbnailRenderer` が `OpacityLayerRenderer` を import する向き／`CharacterPartRenderer` が `DrawUnitRenderer`・`OpacityLayerRenderer` を import する向き／`InputModes` を import する向き（規則からの向きは次の項）。逆向き（規則が状態を持つクラスを import する）は無い。
    *   規則どうしの import は、使われる側が使う側を import しない一方向に限る。フォルダ・一覧の規則は段に分かれ、自分より前の段だけを import する（最前段は何も import しない `ItemTreeRules`）。フォルダ・一覧の規則以外の規則が import するのは、`InputModes` の値・`ShapeFactory` か、ほかの規則のファイルだけ。`ShapeFactory` を import する規則は `ToolRules`（`SHAPE_TYPES`・`PEN_SHAPE_TYPE`・`FREEHAND_SHAPE_TYPE`・`CURVE_SHAPE_TYPE`）・`OptionBarGroupRules`（`SHAPE_TYPES`・`FREEHAND_SHAPE_TYPE`。`ToolRules` も import する）・`ItemAttributeRules` で、`ItemAttributeRules` は `ItemTreeRules`・`FolderRoleRules` も import する。
*   `check/` は確認用ページ専用で、エディタ本体の依存の列とは独立。`index.html` は `check/` を読み込まない。利用者が選んだ JS を実行時に動的 import する（表の外）。
*   `wiring/SpriteModuleWiring` は `asset/sprite/` のスプライトJSを、ボタンの `data-sprite-icon` の値と `CursorSpriteRules` のファイル名と `ListIconRules` のファイル名で実行時に動的 import する（表の外）。

---

### 2. 責務の持ち主
どのファイルにも書けてしまいそうで、かつ1か所に置かないと壊れる概念だけを、1行ずつ挙げる（例：作業データの版・スプライトデータ形式の版・履歴の積み方・再描画のきっかけ・画面の配置の値・キャンバス要素の大きさを使う計算）。置き場が1つしか考えられないもの（スクリーン座標とワールド座標の変換式、アフィン変換の式など）は挙げない。迷ったら挙げず、散らばりが実際に起きたら挙げる。
ここに挙げた概念を、持ち主の外で書いてはならない（監査で責務違反として扱う）。理由と細かい決まりは、持ち主のファイルの先頭とJSDocに書く。

*   画面の配置の値（領域の寸法・幅・高さ） → `index.html` の `:root`・`body` のカスタムプロパティだけ
*   画面の配色（色の値） → `index.html` の配色の定義（色だけを持つ `:root` のカスタムプロパティ）だけ
*   ボタンとアイコンのスプライトJSのファイル名の対応 → `index.html` の各ボタンの `data-sprite-icon` だけ（同じ絵を使う別のボタンは `data-sprite-icon-from` で元のボタンの名前を指す。`asset/sprite/ICONS.md` はその写しで、`test/common/core/SpriteIconRules.list.test.js` が突き合わせる）
*   一覧のアイコン（16×16）のスプライトJSのファイル名 → `js/common/core/ListIconRules.js` の `LIST_ICON_NAMES` だけ。ファイル名と出る所の対応 → `index.html` の CSS の塊「一覧のアイコンの絵」だけ（`asset/sprite/ICONS.md` はその写しで、`test/common/core/ListIconRules.list.test.js` が突き合わせる）
*   作業データの形式とその版 → `js/common/io/DocumentSerializer.js` だけ
*   キャラクターの中身の形式とその版・記録の読み取り・パーツの値の形と既定の値（`createPart`）・アンカーの値の形と既定の値（`createCharacterAnchor`）・ファイルから読んだパーツ・アンカーの値の読み取り（`readFilePart`・`readFileCharacterAnchor`） → `js/character/io/CharacterSerializer.js` だけ
*   キャラクターファイル（書き出し形式）の形（識別子・版・データのキー・JS の形・`import` の文字列の書き方）と、テキストからの取り出しと読み取り（`extractCharacterDataText`・`readModuleText`） → `js/character/io/CharacterModuleExporter.js` だけ
*   パーツの値からパーツの変換を求める式と、その変換を点・外枠へ当てる計算 → `js/character/core/CharacterPartRules.js` の `computePartTransform` と同じファイルの内部の関数だけ（向きを写す口 `toPartWorldVector`・`toPartLocalVector` もここ。描く・当たり・範囲の当たり・外枠・選択の枠・印の位置・アンカーのキャラ全体の位置と角度はその結果を使う。書き出したキャラクターファイルの `draw`・外枠の式は `js/character/io/CharacterModuleExporter.js` に写し、一致テストで確かめる）
*   キャラクターエディタのパーツとキャラクターのアンカーの選択（選択集合・選んでいるアンカー（1つ）・一覧の `Shift` の起点・パーツとアンカーのホバー・範囲選択の矩形と、パーツとアンカーを同時に選ばない決まり。保存・キャラクターの中身に入れない） → `js/character/core/CharacterPartSelection.js` だけ（履歴のスナップショットの `selectedIds`・`selectedCharacterAnchorId` へ写す・戻すのは `js/character/edit/CharacterPartEditor.js` の `capture`・`restore` だけ）
*   パーツを引いている間の並び（保存・履歴に出さない控え。`getParts` が返す） → `js/character/edit/CharacterPartEditor.js` の動かす手順・変形の手順だけ
*   キャラクターのアンカーのキャラ全体の位置・角度の求め方と相対の値への戻し方・角度と向きの換算・置くときの親の決まり・親のパーツを消したときの付け替え・親が今のパーツに無いアンカーは原点の子として扱う判定（`findCharacterAnchorParentPart`） → `js/character/core/CharacterAnchorRules.js` だけ（保存するのは親と相対の値だけ。描く・一覧・選ぶ・付け直す・欄・複製・置く手順・パーツの手順・書き出しはその結果を使う）
*   キャラクターの中身へアンカーの並びを書く所 → `js/character/edit/CharacterPartEditor.js` の `commitCharacterAnchors`・`deleteSelected` だけ（置く・直す・名前・付け直し・複製・消す手順と識別子の発行（ファイルから読んだアンカーに振る口 `createCharacterAnchorIdIssuer` も）、アンカーを引いている間の並び（保存・履歴に出さない控え。`getCharacterAnchors` が返す）は `js/character/edit/CharacterAnchorEditor.js`）
*   キャラクターのアンカーの名前の決まり（使える文字・長さ・同じ名前の判定・名前の変更の受け付け・置いたばかりの名前・複製の名前） → `js/character/core/CharacterAnchorNameRules.js` だけ
*   キャラクターのアンカーの操作（引いて動かす・矢印キー・複製のずらし・矢印の先で回す・親の付け直し）で前の値から後の値を求める計算 → `js/character/core/CharacterAnchorTransformRules.js` だけ（欄の値の当て方は `js/character/core/CharacterAnchorFieldRules.js`、当たり・掴む所の画面の上の大きさ・矢印の先の位置は `js/character/core/CharacterAnchorHitRules.js`）
*   パーツの角度・倍率の範囲とそろえ方 → `js/character/core/CharacterPartValueRules.js` だけ（読み取り・操作・欄はそれを呼ぶ。アンカーの角度も同じそろえ方）
*   パーツの変形の操作（外枠のハンドル・回転の範囲・反転のキーとボタンとメニュー）で前の値から後の値を求める計算と、変形の外枠（1枚の傾いた枠・複数の縦横の枠）の組み立て・当たり・カーソルの向きの直し方 → `js/character/core/CharacterPartTransformRules.js` だけ（欄の値の当て方は `js/character/core/CharacterPartFieldRules.js`）
*   キャンバスの絵の控え（パーツを描くためのキャンバスごとの描く単位と読み込みの状態。保存・履歴に入れない） → `js/character/core/CanvasArtCache.js` だけ（組み立ては `js/character/core/CanvasArtRules.js` の `buildCanvasArt`）
*   スプライトデータ形式の識別子とその版 → `js/common/io/SpriteSerializer.js` だけ
*   履歴の積み方 → `js/common/core/HistoryManager.js` の `beginEdit`・`commitEdit` だけ
*   色の文字列の読み書きと受理（16進の形）・色相/彩度/明度との変換・アルファと不透明度の%の換算 → `js/vector/edit/ColorRules.js` だけ（`StylePanelRules` の `toColorInputValue` はこれを呼ぶ入口）
*   再描画・UI同期のきっかけ → ベクターエディタの側は `js/vector/wiring/` の `VectorViewWiring`（`renderCurrentState`・`renderRulers`・`syncZoomDisplay`）・`ToolSwitchWiring`（`applyMode`・`applyShapeType`）・`OptionBarStyleWiring`・`OptionBarGroupWiring`（各まとまりの `sync*` 関数）と `js/vector/VectorEditorSetup.js`（起動時の1回の同期と、そこで登録する表示の同期の購読）、キャラクターエディタの側は `js/character/wiring/CharacterViewWiring.js` と `js/character/CharacterEditorSetup.js`（組み立ての中の起動時の1回の描画と、そこで登録する右の列のパネルの同期の購読）、サウンドの側は `js/sound/SoundEditorSetup.js` だけ（例外：`js/common/wiring/`・`js/vector/wiring/`・`js/character/wiring/` の配線のうち表示を同期するものは、担当の表示を同期する購読を持つ）
*   線の位置を選べるか（閉じた図形か）を図形の線の位置の値（選べない形は `null`）に表すこと → `js/common/shapes/StrokePosition.js` の `resolveStrokePosition` だけ（`shapes/` の外は図形の `strokePosition` の値を読むだけ）
*   線の端・角が効くか（開いた線か・角のある図形か）の判定 → `js/common/shapes/StrokeCapJoin.js` の `resolveStrokeCapJoinUse` だけ（`shapes/` の外は図形の共通メソッド `getStrokeCapJoinUse()` の結果を読むだけ）
*   線を含む外枠の求め方 → `js/common/io/SpriteSerializer.js` の `#computeBounds` だけ（とがった角の先・四角の端の点を求める `js/common/io/StrokeTipGeometry.js` を使うのも `#computeBounds` だけ）
*   まとめて薄くする描き方（画面外のキャンバスの大きさ・位置の求め方・`globalAlpha` の掛け方・落とし方） → `js/common/core/OpacityLayerRenderer.js` の `drawWithOpacity` だけ（書き出したJSの `draw` は `js/common/io/CodeExporter.js` の `DRAW_SOURCE` に写し、一致テストで確かめる）
*   図形・フォルダの不透明度の効く値（複合パスのフォルダの中は効かない）と欄の対象 → `js/common/core/ShapeOpacityRules.js` の `collectShapeOpacities`・`listGroupOpacityLayers`・`selectOpacityTargets` だけ
*   フォルダの役割（ふつう・複合パス・切り抜きのどれか1つ）のキーの読み書き → `js/common/core/FolderRoleRules.js` だけ（作業データの読み書きの `DocumentSerializer` を除く）
*   効いている切り抜き（一番下が形を貸せるか・形を貸す範囲・隠れたとき）と形の内側の判定 → `js/common/core/ClipGroupRules.js` だけ（描画・当たり判定・一覧・書き出しはその答えを使う）
*   描く単位（図形1つ・複合パス1つ・不透明度が100%未満のフォルダの入れ子・切り抜きのフォルダの入れ子）の作り方 → `js/common/core/CompoundPathRules.js` の `buildDrawUnits` だけ（エディタの描画と書き出しが同じ単位を使う）
*   切り抜いて描く描き方（`clip` の範囲の作り方・`save`/`restore` の並び） → `js/common/core/DrawUnitRenderer.js` の `drawUnit` だけ（書き出したJSの `draw` は `js/common/io/CodeExporter.js` の `DRAW_SOURCE` に写し、一致テストで確かめる）
*   ベクターエディタのオプションバーのまとまりの出す・隠す（今のツール → 出すまとまり） → `js/vector/core/OptionBarGroupRules.js` の `resolveOptionBarGroupVisibility` だけ（`VectorEditorSetup`・`palette/`・`index.html` は照会の結果を当てるだけ）
*   キャラクターエディタのオプションバーのまとまりの出す・隠す → `js/character/core/CharacterPartFieldRules.js` の `isPartFieldGroupVisible`・`isCharacterAnchorFieldGroupVisible` だけ（`wiring/`・`palette/`・`index.html` は照会の結果を当てるだけ）
*   パスの頂点が「なめらか」か「角」かの判定（ヒゲの向きで決まる） → `js/common/shapes/BezierHandle.js` の `isSmoothAnchor` だけ
*   四角・円・弧・直線をパスの形に読み替える式 → 四角・直線は `js/vector/shapes/PathVertexRules.js` の `outlineSourceOf`（直線の区間1つは `js/common/shapes/PathJoinRules.js` の `segmentKindsOf`）、円・弧（楕円の4分の1を3次ベジェで表す係数と式）は `js/common/shapes/EllipseBezier.js` だけ
*   続けて引く線のツールの種類（ペン・曲線のツール）の見分けと、曲線のツールの引っ張る点の求め直し → `js/common/shapes/PathJoinRules.js` のツールの種類の表だけ（表はフリーハンドの計画の行（描いた区間の値の使い方）も持つ。`InputTracker`・`EndpointSnapper` は図形種別を不透明に渡すだけ）
*   フリーハンドのツールの種類の見分け（続けて引く線のツールには含めない）と、ドラッグの跡の点の列から3次ベジェの区間の並びを求める当てはめの計算 → 見分けとパスへの組み立ては `js/common/shapes/FreehandRules.js`、当てはめの計算は `js/common/shapes/CurveFitRules.js` だけ（`InputTracker` は図形種別・跡・吸い付きの結果を渡すだけで、当てはめ・見分け・閉じるかの判定は知らない）
*   フリーハンドの精度の値の決まり（範囲・刻み・初期値・入力の直し方・保存の文字列の形） → `js/vector/core/FreehandToleranceRules.js` だけ（今の値は `js/vector/core/FreehandToleranceSettings.js`、保存先は `js/vector/io/FreehandToleranceStorage.js`）
*   `P` で切り替えるツールの仲間の順 → `js/vector/core/ToolRules.js` の仲間の順の表だけ
*   グラデーションの値の決まり（種類・色の並び・座標の持ち方・受理）と変形に合わせて動かす計算 → `js/common/shapes/FillGradient.js` だけ
*   グラデーションの初めの向き・範囲の求め方と、キャンバスの上でハンドルを引く・引き直すときの値の求め方（ハンドルの位置・形を保つ当て方・真円の作り方） → `js/vector/edit/FillGradientRules.js` だけ
*   下絵の状態（どのキャンバスのものか・画像・位置・倍率・不透明度）とその保存先への読み書きの手順 → `js/vector/edit/UnderlayController.js` だけ
*   キャンバスの一覧の木（プロジェクト・フォルダ・キャンバスの親子・並び・既定のプロジェクトへのみなし・開いているプロジェクトの中身の行・プロジェクトの一覧の並び・開くキャンバスの候補の選び方・落とし先）の規則 → `js/common/edit/CanvasTreeRules.js` だけ（構成の状態と、開いているプロジェクトの求め方・プロジェクトごとの最後に開いていたキャンバスの覚え・候補の最終更新日時の新しい順の並べ方は `js/common/edit/CanvasLibrary.js` だけが持つ）
*   今のモード → `js/common/core/EditorModeState.js` だけ。画面の出し分けのきっかけ（`body` の `data-editor-mode`）とページのタイトル → `js/common/wiring/EditorModeWiring.js` だけ。どの要素がどのモードの物か → `index.html` の `data-mode-only`・`data-mode-only-keep-size` だけ。モードの一覧の中身と、一覧を開いている間のキーの扱いの判定 → `js/common/core/EditorModeRules.js` だけ（一覧のDOMと開閉は `js/common/palette/EditorModeMenu.js`）
*   キャラクターの一覧・開いているキャラクターの状態と保存の手順 → `js/character/edit/CharacterLibrary.js` だけ（属するプロジェクトのみなし・並び・同じ名前・次に開くものの規則は `js/character/edit/CharacterListRules.js`）
*   キャラクターの書き出しの受理と、書き出しの処理中にキャラクターを開く・プロジェクトを切り替える操作を断る受け口（ほかの受理は `CharacterLibrary`）、キャラクターパネルへ渡す合成した状態・書き出しの知らせ・キャラクターエディタの「開く」の受け口とキャラクターファイルを開いたときの知らせ → `js/character/edit/CharacterFileOperations.js` だけ
*   キャラクターファイルの読み込みの手順（名前のぶつかり・パーツのつなぎ先・作る／上書き・印の控え・開いて処理中の後にキャラクターエディタを出す） → `js/character/edit/CharacterImporter.js` だけ（つなぎ先の決め方は `js/character/edit/CharacterCanvasRules.js`）
*   絵が無いパーツを後からつなぐ手順 → `js/character/edit/CharacterCanvasLink.js` の `linkMissingParts` だけ（中身へ当てるのは `CharacterPartEditor.linkMissingParts`、印の付け直しは `CharacterExportMarks.keepMarks`）
*   キャラクターの書き出しの手順（キャラクターだけ・一式・プロジェクトのzipへ入れる分の組み立て） → `js/character/edit/CharacterExporter.js` だけ（何を書き出すかの規則は `js/character/edit/CharacterExportRules.js`）
*   キャラクターの書き出していない変更の印（書き出したときの名前と中身の控え）の状態とその保存先への読み書き → `js/character/edit/CharacterExportMarks.js` だけ（決め方と消去の確認に並べる順は `js/character/edit/CharacterMarkRules.js`）
*   音の一覧・選んでいる音・知らせ（読み込みの結果・削除と消去の失敗）の状態と、操作の受理・保存の手順 → `js/sound/edit/SoundLibrary.js` だけ（属するプロジェクトのみなし・並び・同じ名前の比べ方・選択の移り方は `js/sound/edit/SoundListRules.js`）
*   音の保存の形（データベース・軽い値と中身のストアの分け方） → `js/sound/io/SoundStorage.js` だけ
*   音のファイルの見分け（名前から種類） → `js/common/core/SoundFileRules.js` だけ
*   落とした・選んだ音のファイルを読む順と、同じ名前の除き方 → `js/sound/edit/SoundImportRules.js` だけ
*   音のエンジンを呼ぶ所（`oz/sound.js` の import） → `js/sound/io/SoundEngine.js` だけ（判断・状態を持たない）
*   鳴っている音・鳴らす要求の状態と、鳴らす・止める手順 → `js/sound/edit/SoundPlayer.js` だけ（押せるボタン・`Space` の動き・行と中央の表示の規則は `js/sound/edit/SoundPlayRules.js`）
*   エンジンに渡す名前と、今どの音がロードされているか → `js/sound/edit/SoundLoader.js` だけ
*   `.chip.json` の種類と誤りの結果（ページを開いている間だけの控え）と、調べる順 → `js/sound/edit/SoundChipInspector.js` だけ
*   音量の値の決まり → `js/sound/core/SoundVolumeRules.js` だけ（今の値は `js/sound/core/SoundVolumeSettings.js`、保存先は `js/sound/io/SoundVolumeStorage.js`）
*   ファイル操作の処理中（書き出し・読み込みの間の `busy`） → `js/common/edit/CanvasFileOperations.js` の処理中だけ（キャラクターの書き出しは `runExclusiveTask` で同じ処理中を使う。音の読み込み・削除も `runExclusiveTask` で同じ処理中を使う。`CharacterFileOperations` の処理中は、キャラクターの側の合成後の `busy` に足すだけ）
*   保存データをすべて消す手順 → `js/common/edit/SavedDataEraser.js` だけ
*   書き出していない変更の印（キャンバスごとの印・開いているキャンバスの基準）の状態とその保存先への読み書き → `js/common/edit/CanvasLibrary.js` だけ（印の決め方と消去の確認に並べる順は `js/common/edit/UnexportedMarkRules.js`、取り消しの履歴の上の今の状態の見分けは `js/common/core/HistoryManager.js` の `getStateToken`）
*   キャンバス・プロジェクト・フォルダの名前の正規化と同じ名前の判定・新しい名前の付け方 → `js/common/edit/CanvasNameRules.js` だけ（キャラクターの名前は `js/character/edit/CharacterListRules.js` がその関数を使う。書き出すファイル名が同じになるかの比べ方の元は `js/common/io/DocumentFileIO.js` の `toCanvasNameKey`）
*   キャラクターファイルの名前の頭の印（`+`）と、キャンバスの JS の名前から除く先頭の文字 → `js/common/io/DocumentFileIO.js` の `CHARACTER_MODULE_FILE_PREFIX`・`toFileBaseName` だけ
*   zip のバイト列の形（格納・CRC-32・名前の UTF-8 の印・日時の形） → `js/common/io/ZipArchive.js` の `buildZipArchive` だけ（zip のファイル名・拡張子・MIMEタイプ・ダウンロードは `js/common/io/DocumentFileIO.js`）
*   キャンバスを zip に入れるときのパスの一覧（包む／包まない・並びの使い方・名前の変え方の当て方・同じフォルダの合わせ方・ぶつかりの番号） → `js/common/edit/CanvasZipRules.js` の `listCanvasZipEntries` と `listCharacterSetZipEntries` だけ（プロジェクトのzipのキャラクターファイルのパスと、キャラクター一式の zip のパス（包みのフォルダ・キャラクターファイル・キャンバスの JS）も含む。親・並びは `CanvasTreeRules` の行、名前の変え方とパスの比べ方の元（`toZipPathKey`）は `DocumentFileIO`）
*   ファイル・フォルダのドラッグ＆ドロップの受け口（`document` の `dragenter`・`dragover`・`dragleave`・`drop` の購読と `preventDefault`・`dropEffect`） → `js/common/wiring/FileDropWiring.js` だけ（下絵の貼り付け `paste` は `js/vector/wiring/UnderlayWiring.js`）
*   落としたときの動作（今のモードと `Shift` から決まる値） → `js/common/core/FileDropRules.js` の `resolveFileDropMode` だけ
*   ベクターエディタ・キャラクターエディタで落とした物の見分けと読む順（開く・インポート・下絵・読まない・フォルダの中の `.js` だけ・モードごとの扱い（キャラクターエディタの画像）・読まない音のファイルの区分・空のフォルダの片付けの決め方） → `js/common/edit/CanvasDropRules.js` の `planDropImport`・`planEmptyFolderRemoval` だけ（名前の見分けは `js/common/io/DocumentFileIO.js`、画像の判定は `js/common/core/UnderlayTransferRules.js` の `isImageFile`。キャラクターファイルかの見分けは中身で、`js/common/io/FileContentReader.js` の `readFileText`）
*   今働くツール（`Ctrl` の間だけ選択と頂点の選択を入れ替えたもの）の決め方と、その `Ctrl` がドラッグ・ステータスバーの座標のスナップを止めるかの決め方 → `js/common/core/ModeSwapRules.js` だけ（今の値は `js/vector/core/InputTracker.js` の `getEffectiveMode()`。元のツールは `getMode()`）
*   キャンバスの上のカーソルの場面（ツールと、ここで押したら起きることの組）の判定 → `js/common/core/CursorSceneRules.js` の `resolveCursorScene` だけ
*   場面からカーソルの形（CSS の `cursor` の値）への表 → `js/common/core/CursorShapeRules.js` の `resolveSceneCursor` だけ（絵が無いときの形で、絵があるときはその後ろに付ける予備の形。ハンドルの向きの矢印は `ScaleHandleRules`、回転の絵は `RotationRules` が作る）
*   場面からカーソルの絵のファイル名・落ちる順・絵の向き → `js/common/core/CursorSpriteRules.js` だけ（`asset/sprite/CURSORS.md` はその写しで、`test/common/core/CursorSpriteRules.list.test.js` が突き合わせる。回転の絵の向きは `RotationRules` が求める）
*   キャンバス要素の大きさ（`clientWidth`・`clientHeight`）を使う計算 → `js/vector/wiring/VectorViewWiring.js` の `resetViewToCenter`・`zoomAtCanvasCenter`・`getCanvasCenterWorld` と `js/vector/wiring/DisplayWiring.js` の `#fitViewToShapes` と `js/character/wiring/CharacterViewWiring.js` の `resetView`・`zoomStep`・`fitView` だけ（例外：`js/common/core/CanvasManager.js` の `resize`、`js/common/core/RulerRenderer.js` の `resize`、`js/common/core/CanvasInputRules.js` の `toCanvasScreenPoint`）

---

### 3. ソースの引き方
* **ファイルの一覧と責務**：全 `.js`（`js/`・`test/`・`asset/`・`tools/`。`oz/` は含めない）の先頭3行を並べて読む。リポジトリのルートで `git ls-files "js/*.js" "test/*.js" "asset/*.js" "tools/*.js" | while read f; do echo "== $f"; head -3 "$f"; done`
* **細則の置き場**：判定の表・判定順・手順・契約の正本は、その関数・クラス・typedef の JSDoc。仕様を変えるときは、クラスとメソッドの JSDoc を併せて直す。行き先の例：キー入力の判定順と `preventDefault` の規則・キー識別と修飾キー → `js/common/core/KeyboardShortcuts.js` の `#handleKeyDown`・`#findBinding`、そのコールバックの契約 → 同ファイルの typedef `ShortcutActions`／マウス押下の判定順 → `js/vector/core/InputTracker.js` の `handleMouseDown` ほか各ハンドラ／頂点の選択モードの押下の判定の表 → `js/vector/core/PressActionRules.js` の `resolveVertexPressAction`／ペンの `Alt` の入口の押下の判定の表 → 同ファイルの `resolvePenPressAction`／頂点として扱うハンドル名 → 各図形クラスの `getVertexHandleNames`。
* **コメントの略記**：`core/X` は役割のフォルダとファイル名だけの略記。ファイル名は `js/` の中で1つに決まるので、名前で探す。
* **複数のファイルに書き足す手順**：その種類の一覧・表を持つファイルの、先頭のコメントか一覧・表の直前のコメント（JSDoc・HTML・CSS のコメント）にある。エディタ（モード）の追加 → `js/common/core/EditorModeRules.js` の `EDITOR_MODE` の JSDoc、開く・ドロップで読むファイルの種類の追加 → `js/common/io/FileContentReader.js` の `FileKindReader` の JSDoc、図形種別の追加 → `js/common/core/ShapeFactory.js` の先頭、作業データの版の追加 → `js/common/io/DocumentSerializer.js` の `MIGRATIONS` の JSDoc、書き出しの描画要素の `kind` の追加 → `js/common/io/SpriteSerializer.js` の `SHAPE_RANGE_BY_KIND` の JSDoc、オプションバーのまとまりの追加 → `index.html` の `.toolbar-group` の直前の CSS のコメント、右のパネルの列のパネルの追加 → `index.html` の `<aside id="side-panel-column">` の直前の HTML のコメント、画面の色の追加・変更 → `index.html` の配色の定義の `:root` の直前の CSS のコメント、線の設定の小パネルへの選択の欄の追加 → `index.html` の小パネル（`#stroke-settings-panel`）の欄の直前の HTML のコメント、カーソルの場面・絵の追加 → `js/common/core/CursorSceneRules.js` の `CURSOR_SCENE` の JSDoc、キャラクターの中身のパーツ・アンカーの値のキーの追加 → `js/character/io/CharacterSerializer.js` の `CHARACTER_FORMAT_VERSION` の JSDoc、パーツの変換の値の種類の追加 → `js/character/core/CharacterPartRules.js` の `computePartTransform` の JSDoc、キャラクターエディタのオプションバーのまとまりの追加 → `index.html` の `#character-option-row` の直前の HTML のコメント、キャラクターエディタのメニューの項目 → `js/character/core/CharacterMenuItemRules.js` の `CHARACTER_MENU_DEFINITIONS` の直前、サウンドのメニューの項目 → `js/sound/core/SoundMenuItemRules.js` の `SOUND_MENU_DEFINITIONS` の JSDoc、音の種類の追加 → `js/common/core/SoundFileRules.js` の `SOUND_EXTENSIONS` の JSDoc、キャラクターファイルの版・データのキーの追加 → `js/character/io/CharacterModuleExporter.js` の `CHARACTER_MODULE_FORMAT_VERSION` の JSDoc、モードごとのキー → `js/common/core/KeyboardShortcuts.js` の `SHORTCUT_BINDINGS` の JSDoc、モードごとに出す要素 → `index.html` の CSS の塊「モードごとの出し分け」の直前。
* **自動テスト**（`test/`）：
    *   **実行**：リポジトリのルートで `node --test`（引数なし）。結果は出力の `tests`・`pass`・`fail` の件数で見て、`fail 0` を確かめる。Node.js はテストと検査のスクリプト（`tools/` のスクリプト）の実行にだけ使い、エディタのビルド・配信には使わない。`package.json` は作らない（無くても `import`・`export` を含む `.js` は ES モジュールとして読み込まれる。古い Node.js で動かないときは、`package.json` を足さず Node.js の版を上げる）。`node --test` はファイルごとに別のプロセスで動くため、`globalThis` への仮の値は他のテストに影響しない。
    *   **命名**：`<対象モジュール名または機能の名前>[.<観点>].test.js`（置くフォルダは1章の構成図）。`test/` 以下の `.js` はすべて実行されるので、共有の補助モジュール・テスト以外の `.js` を置かず、補助関数は各テストファイルの中に書く。`test.js`・`test-*.js`・`*_test.js`・`*-test.js` の名前のファイルも作らない（同じく実行される）。
    *   **書き方**：先頭行に単一責務の JSDoc（3行以内）を書き、補助関数にも JSDoc（`@param`・`@returns`）を書く。`node:test`・`node:assert/strict` だけを使い、外部ライブラリ・DOM の模擬ライブラリを使わない（例外：`test/common/io/CodeExporter.assembly.test.js`・`test/character/io/CharacterModuleExporter.import.test.js`・`test/character/edit/CharacterExporter.engine.test.js` は `node:fs`・`node:os`・`node:path`・`node:url` も使う。`test/common/core/SpriteIconRules.list.test.js`・`test/common/core/CursorSpriteRules.list.test.js`・`test/common/core/ListIconRules.list.test.js` は `node:fs` も使う）。対象は相対パスで `import` し、公開 API だけを通す。
    *   **`globalThis`・`window`**：代入しない。例外は `test/common/core/KeyboardShortcuts.keydown.test.js`・`test/common/core/KeyboardShortcuts.focus.test.js`・`test/common/core/KeyboardShortcuts.group.test.js`・`test/common/core/KeyboardShortcuts.menu.test.js`・`test/common/core/MenuItemRules.test.js`・`test/common/palette/EditorModeMenu.test.js`・`test/vector/palette/CanvasPalette.test.js`・`test/sound/palette/SoundPalette.test.js` の8ファイル。
    *   **偽物の依存**：注入される依存は、テストファイル内の素のオブジェクトの偽物で置き換える。実物の `VectorModel` などを組み合わせるテスト（`test/common/edit/`・`test/vector/edit/`・`test/character/edit/` の多く、`test/common/core/` の `EditableHit.test.js`・`PointHitRules.compound.test.js`・`SelectionRules.test.js` など）は例外。図形の `id` は、`VectorModel` を使わず、公開プロパティ `id` へ文字列を直接代入して設定する。`console.warn` の抑止は `t.mock.method(console, 'warn', () => {})` を使う（テストの終了時に自動で元に戻る。例外：`console.warn` へ直接代入して `finally` で戻すテストもある）。
    *   **テストのためにソースを変えない**：`export` の追加・private の公開・処理の切り出し・DOM からの切り離しをしない。判定・通知・手順・契約・規則を変えたら、テストも直す。
    *   **テストを置かないもの・確かめられない範囲**：描画・配線のうち、DOM・Canvas・`indexedDB` に依存する `js/main.js`・`js/vector/VectorEditorSetup.js`・`js/character/CharacterEditorSetup.js`・`js/common/wiring/`・`js/vector/wiring/`・`js/character/wiring/`・`js/vector/core/InputTracker.js`・`js/common/core/CanvasManager.js`・`js/vector/io/SpriteRasterizer.js`・`js/vector/io/UnderlayStorage.js`・`js/character/io/CharacterStorage.js`・`js/character/core/CharacterInputTracker.js`・`js/sound/SoundEditorSetup.js`・`js/sound/io/SoundStorage.js`・`js/sound/io/SoundEngine.js` にはテストを置かない（偽の `ctx`・偽の要素で確かめられる範囲のテストは置く）。その見た目・操作・配線は `node --test` で確かめられず、発注者のテストプレイで確かめる。
    *   **やらないこと**：`package.json`・npm パッケージ・`node_modules`・ビルドツールの導入、テストの自動実行（保存時・コミット時のフック・CI）、画面の操作・描画のテスト、ブラウザの自動操作。
* **検査コマンド**：リポジトリのルートで `node tools/check-rules.js`。検査の対象・判定・例外の書き方は `tools/check-rules.js` の先頭にある。書き出したJS・AIが書いたスプライトのJSのファイルの検査は `node tools/check-ozve.js <ファイル>`（出力・終了コードはそのファイルの先頭）。
* **アイコンとカーソルの絵**（`asset/sprite/`）：カーソルの絵の描き方と一覧（写し。対応の持ち主は2章の行）は `asset/sprite/CURSORS.md`。一覧のアイコン（キャンバス・図形の2つの一覧の行・見出し・帯に出る16×16の絵。`list-*.js`）の描き方と一覧（写し。対応の持ち主は2章の行）は `asset/sprite/ICONS.md` の「一覧のアイコン」の章、読んで根へ書く配線は `js/common/wiring/ListIconWiring.js`、一辺・根へ書く名前は `js/common/core/ListIconRules.js`。以下は20×20のボタンのアイコンの話。ボタンのアイコンは `tool-select.js`（選択のアイコン）と `tool-vertex.js`（頂点の選択のアイコン）の2本を置いている。描き方の約束と一覧（写し。対応の持ち主は2章の行）は `asset/sprite/ICONS.md`、ボタンへ描く配線は `js/common/wiring/ToolIconWiring.js`、ファイル名の形・描くときの変換は `js/common/core/SpriteIconRules.js`。生成スクリプト・ビルド手順は無い。差し替えるときは、本アプリで描いて書き出した JS で置き換える。先頭のコメントは `CodeExporter` の固定のヘッダコメントで「責務:」の語を含まないため、責務の記載漏れとして扱わない。エンジンへは渡さない（本アプリ自身の UI 用）ので、連絡票の対象にならない。
* **エンジン（OZ Engine）との約束**：エンジンのリポジトリは `D:\ozlab\ozengine-web`。エンジン側の約束は本資料で確かめず、約束として書く。
    *   **書き出し形式の定義**：定義は `js/common/io/SpriteSerializer.js`・`js/common/io/CodeExporter.js`（キャラクターファイルは `js/character/io/CharacterModuleExporter.js`）が正。エンジンの `oz/ENGINE_API.md` 23章「スプライトJS」は、形式を書き写さず、これを参照する。
    *   **エンジンの機体**：`assets/sprites/ship.js` は本アプリの書き出しで、エンジン側では手で編集しない。直すときは、本アプリの「開く」（`js/common/edit/CanvasFileOperations.js` の `openFile`）で開いて編集し、書き出し直した JS を連絡票を添えてエンジンへ渡す。
    *   **音のエンジンの写し**（`oz/`）：使うのは `oz/sound.js` だけ。使い方は `oz/ENGINE_API.md` の20章・21章・28章、導入と更新は `oz/SETUP.md` の9章。足りない機能・書かれたとおりに動かない所は、OZ Engine のリポジトリの連絡票で伝える（手順は `PROJECT_CONSTITUTION.md` 3章）。
* **用語の使い分け**：次を混ぜない。
    *   **アンカー**：2つの意味があり、混ぜない。パスの点（`BezierHandle` の `isSmoothAnchor`、`PathVertexEditor`・`InputTracker` の `retractAnchorAt` など、図形の頂点）と、キャラクターのアンカー（キャラクターの中身の名前付きの点。識別子は `CharacterAnchor`・`characterAnchor`・`CHARACTER_ANCHOR`・`character-anchor` を含む。例外は中身のキー `anchors`（`CharacterDocument.anchors`））。一覧の `Shift` の起点 `ListSelectionRules` の `anchorId` と `CharacterPartSelection` の `getAnchorId`・`setAnchorId` は、そのどちらでもない選択の起点。
    *   **スナップ**：座標・移動量の丸め。識別子は `UnitSnap`・`unitSnap`・`unit-snap`・`UNIT_SNAP` を含み、丸めの関数は `round…ToUnit`。
    *   **結合する吸い付き**：端点への吸い付き。
    *   **吸い付くだけ**：ほかの図形の頂点への吸い付き（結合しない）。識別子は `Vertex`・`vertex` を含み（`VertexSnap`・`VertexSnapRules`・`findVertexSnapTarget`・`isVertexSnap`・`findVertexDragSnap`）、`UnitSnap` 系とは名前で区別する。
    *   `snap` を含む識別子は、上の `UnitSnap`・`unitSnap`・`UNIT_SNAP` を含むもの・`Snapshot`／`snapshot` を含むもの（状態の写し）と次を除き、すべて吸い付き（結合する吸い付き・吸い付くだけ）を指す。除くものは丸めを指す：`ROTATION_SNAP_STEP`・`snapToStep`（回転の15°刻み）、`snapAxisScale`・`snapped`・`dominantSnapped`（拡縮の丸め）。
* **ソースの外の資料**：`_doc/` は人間・設計AI用の資料。指示（REQ・RES）でパス指定されない限り読まない。
* **無い機能・やらないこと**：次は本アプリに無い。テストに関するやらないことは「自動テスト」の項の「やらないこと」にある。
    *   グラデーションの向き・範囲を数値で入れること、楕円の縦横の比・傾き・円形の焦点をハンドルで直接変えること、3色以上のグラデーション、線のグラデーション。
    *   レイヤー。
    *   開いた線の線の位置の選択（開いた線は輪郭の中央に引く）。
    *   性能の改善だけを目的とした変更。
    *   エンジン側の資料の更新。
    *   オプションバー全体を配線するクラス。
