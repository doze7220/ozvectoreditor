# RES: 作業計画・作業レポート (Phase 21-01) : ファイルをエディタごとに移す
* 参照元REQ: `./_log/req/261222_1950_REQ_Phase21-01_Move_Files_By_Editor.md`

## 1. 作業目的
`js/`・`test/` のファイルを `common/`（2つ以上のエディタが実際に使うもの）・`vector/`・`character/` に分け、エディタどうしと共通からエディタへの import を `node tools/check-rules.js` で検出できるようにする。機能・画面・操作・保存・書き出しの形は変えない（書き出したJSの説明のコメントの中のパスだけが変わる）。

## 2. アーキテクチャ設計

### 着手前の確認（2026-12-22、実コードの import と、リポジトリの外の写しで確かめた結果）
*   【ファイルの分類】の257本（共通119・ベクター88・キャラクター50）は、今の `js/`（`main.js` と `js/check/` を除く）と過不足なく一致し、役割のフォルダも合う。**合わないファイルは無い。**
*   向きに反するのは `FileContentReader`・`ItemListRowDrag`・`MenuBarWiring` の3つだけ。ほかに切り離しの要るファイルは無い。
*   対象のファイルが無いテストは18本で、REQの挙げたもの（共通：`EditableHit`・`SpriteRoundTrip` 4本・`OutlineMethods`、ベクター：`edit/` の12本）と一致する。
*   写しで要件2の import の変更と移動・書き換えを行い、`node --test` は8161件すべて合格、`check-rules.js` は下の「検査の表」で違反0件だった。
*   **REQに書かれていない書き換え先が1つある**：`js/wiring/SpriteModuleWiring.js` の `new URL('../../asset/sprite/', import.meta.url)`。1段深くなるので `'../../../asset/sprite/'` にする。直し忘れてもテスト・検査では落ちず、`loadSpriteModule` が `null` を返すだけなので、アイコンとカーソルの絵が黙って出なくなる。

### 要件1: 置き場所と依存の向き
*   `js/<役割>/X.js` → `js/<分類>/<役割>/X.js`。分類はREQの【ファイルの分類】のとおり。`js/character/shapes/` は中身が無いので作らない。`js/main.js`・`js/check/`・`test/check/` は動かさない。

### 要件2: 共通に入る3つのファイルの切り離し
**(a) ファイルの見分け（`js/io/FileContentReader.js`・`js/edit/CanvasFileOperations.js`・`js/main.js`）**
*   `FileContentReader.js` に、注入で受ける「ファイルの種類の読み取り」1件の typedef を置く。
    ```js
    /**
     * @typedef {{status: string, formatVersion?: number}} FileKindReadResult
     *   （'ok' は読めた。ほかのキーは種類ごとの中身で、ここでは解釈しない。'unsupportedVersion' は新しい版で formatVersion を持つ。'notCharacter' はその種類のファイルではない）
     * @typedef {Object} FileKindReader
     * @property {string} kind 種類の名前（`readFileText` の結果の `kind` になる。例：'character'）
     * @property {string} label 警告の文に使う呼び名（例：キャラクターファイル）
     * @property {(text: string) => FileKindReadResult} readText テキストを読む関数（例外を投げない）
     */
    ```
    *   `FileKindReader` の JSDoc に、種類を足すときに書き足す所を書く：1. `main.js` が `CanvasFileOperations` へ渡す `fileKinds` の並びへの登録、2. 読んだ後の受け口 `edit/CanvasFileOperations`（開く・インポート・ドロップの `kind` の分岐）、3. `edit/CanvasDropImporter`（`DropReadOutcome` の `kind` と手順の分岐）。
    *   `FileReadResult` の `kind: 'character'` の側は、キャラクターの型を参照しない形（`{ kind: string, result: FileKindReadResult }`）にする。
*   `static readFileText(text, fileKinds = [])`：`CodeExporter.extractSpriteDataText(text) === null` のときに限り `fileKinds` を順に見る。`'ok'` → `{ kind: fileKind.kind, result: read }`。`'unsupportedVersion'` → `console.warn('FileContentReader: 新しい版の' + fileKind.label + 'のため読み込めません（版 ' + read.formatVersion + '）')` を1回出して同じ形で返す。それ以外の `status` → 次の種類へ。どれも当たらなければ今と同じ `{ kind: 'canvas', result: #deserializeFromModule(text) }`。`deserializeFromText` は変えない。
*   `CanvasFileOperations` のコンストラクタに `fileKinds`（省くと空の並び）を足し、`#readResult` で `FileContentReader.readFileText(text, this.#fileKinds)` を呼ぶ。`kind` の分岐・知らせは変えない。
*   `main.js` の `new CanvasFileOperations({ … })` に `fileKinds: [{ kind: 'character', label: 'キャラクターファイル', readText: (text) => CharacterModuleExporter.readModuleText(text) }]` を足す（`CharacterModuleExporter` は import 済み）。

**(b) メニューの配線（`js/wiring/MenuBarWiring.js`・新規 `js/wiring/VectorMenuItemSource.js`・`js/main.js`）**
*   新しいファイル `VectorMenuItemSource.js`（移動で `js/vector/wiring/` に入る）は、`createVectorMenuItemSource(deps)` を export し、`MenuBarWiring` の `MenuItemSource`（`menus`・`resolveItemStates`・`onChange`）を返す。
    *   `menus: MENU_DEFINITIONS`、`resolveItemStates: () => resolveMenuItemStates(collectFacts(deps))`、`onChange: (callback) => deps.canvasFileOperations.onChange(callback)`。
    *   `collectFacts` は今の `#collectFacts` の中身をそのまま移した、export しない関数。照会は呼ばれるたびに行う（控えない）。
    *   `deps` は、今の `MenuBarWiringOptions` の `model`〜`canvasFileOperations`・`canToggleCompound`・`hasUnderlay`。`canToggleCompound`・`hasUnderlay` が関数でないときの `throw` もここへ移す（文の頭の名前は `VectorMenuItemSource` にする）。
    *   import は `../core/MenuItemRules.js`（`MENU_DEFINITIONS`・`resolveMenuItemStates`）と `../edit/ShapeOrderRules.js`（`ShapeOrderOperation`）だけ。部品の型は JSDoc の型参照。
*   `MenuBarWiring` は `itemSource` を必ず受ける。`MENU_DEFINITIONS`・`resolveMenuItemStates`・`ShapeOrderOperation` の import、`#collectFacts`、`itemSource === undefined` の分岐、ベクターエディタの部品の `@property` を取り除く。`#menus = itemSource.menus`、`#resolveStates()` は `itemSource.resolveItemStates()` を返すだけになる。`itemSource` の形の検査と `throw`、開閉・押下・描き直しの手順は変えない。
*   `main.js` の `menuBarWiring` の生成は、照会の部品を `itemSource: createVectorMenuItemSource({ … })` へ入れて渡す。`hostElement`・`isDragging`・`runShortcutAction`・`commands` は今のまま。

**(c) 一覧の行のドラッグ（`js/wiring/ItemListRowDrag.js`）**
*   typedef `RowDragPanel`（`setDraggedRows`・`showDropMark`・`getListArea`・`setScrollTop` の4つ）を同じファイルに置き、`#panel` と `deps.panel` の型をそれに替える。コメントだけの変更で、コードは変えない。引数・戻り値の型は `ItemListPanel` の4つのメソッドの JSDoc に合わせる。

### 要件3: 移動
*   スクリプト（リポジトリの外に置き、コミットしない）の作り方。
    1.  REQの【ファイルの分類】を読み、`ファイル名 → 分類・役割` の表を作る。`VectorMenuItemSource` を `vector/wiring` として足す。
    2.  `js/`・`test/` の全 `.js` の移す先を決める。テストはファイル名の最初の `.` より前を対象モジュール名として引き、無ければ「機能の名前」の一覧で引く。どちらにも無ければ止める。
    3.  全ファイルを読み、`from '…'`・`import '…'`・`import('…')`（JSDoc の型参照を含む）・`new URL('…'` の相対パス（`./`・`../` で始まるもの）を、移す前の場所で解決し、指す先の移動を当てて、移した後の場所からの相対パスに直す。末尾の `/` は残す。**指す先のファイルが実在しない文字列は変えない**（`CodeExporter`・`CharacterModuleExporter` とそのテストには、書き出すJSの例の `'./body.js'`・`'./arm.js'` などがある）。
    4.  すべて読み終えてから古いファイルを消し、新しい場所へ書く。空になったフォルダを消す。
*   行末・文字コード：UTF-8 として読み、置き換えた所以外をバイト単位で保つ（CRLF・LF のほか、1つのファイルに両方が混ざるものが13本ある。行ごとに読み書きして揃えない）。
*   実装AIはファイルの移動だけを行い、git の操作（`git mv` を含む）はしない。監査は、オーケストレータが新しいファイルを索引に入れてから `git diff --cached -M` で行う。

**検査の表**（`import-rules` のブロックの `#` の説明の行は残し、その下の行をすべて次に入れ替える。REQの案から、要件2の後に使わなくなる `js/common/wiring/ -> js/common/edit/` を落としたもの）
```text
js/main.js             -> js/common/core/ js/common/edit/ js/common/io/ js/common/palette/ js/common/wiring/
js/main.js             -> js/vector/core/ js/vector/edit/ js/vector/io/ js/vector/palette/ js/vector/wiring/
js/main.js             -> js/character/core/ js/character/edit/ js/character/io/ js/character/palette/ js/character/wiring/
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
js/character/edit/     -> js/character/edit/ js/common/edit/
js/character/edit/     -> js/character/io/   (型参照)  出元だけ: CharacterPartEditRules
js/character/io/       -> js/character/core/
js/character/core/     -> js/character/core/ js/common/core/
js/character/wiring/   -> js/character/core/ js/character/palette/ js/common/core/ js/common/palette/
js/character/wiring/   -> js/character/edit/ (型参照)  出元だけ: CharacterPartListWiring CharacterViewWiring
js/character/wiring/   -> js/common/wiring/  (型参照)  出元だけ: CharacterPartListWiring  先だけ: ItemListRowDrag
js/character/palette/  -> なし
js/check/              -> js/check/
js/check/              -> js/common/io/      先だけ: SpriteSerializer
asset/sprite/          -> なし
test/                  -> js/ node:
tools/                 -> node:
tools/                 -> js/common/io/      出元だけ: check-ozve  先だけ: FileContentReader
```

### 要件4: パスの言及
*   対象は import の行を除いて、`js/` 49行・`index.html` 5行・`asset/sprite/CURSORS.md` 2行・`asset/sprite/ICONS.md` 1行・`tools/check-ozve.js` 1行（`test/`・`sprite-check.html` は0行）。1行に2つ以上のパスを含む行がある。場所はタスク5に挙げる。
*   ほかに、REQの「置き場所そのものを説明していて、今と合わなくなる文」に当たるものとして、コメントの中の import の相対パス（`../core/X.js` の形）7行と、検査の表の列挙に触れた文4行を直す。
*   新しいファイルをどのフォルダに足すかをフォルダ名だけで書いた手順（`shapes/`・`palette/`）は、移動後にどの分類のフォルダか決まらないので直す。`js/` 2行（`ShapeFactory` 12・`OptionBarGroupRules` 44）・`index.html` 2行（728・2177）で、上の行数には含めていない。`js/`・`index.html`・`sprite-check.html`・`asset/sprite/*.md`・`tools/` を検索し、ほかには無かった（層の責務や、置き場所の理由・import の決まりを述べる `core/` などは手順ではないので対象にしない）。
*   `core/X` の略記は直さない。

### 要件5・6: 順と検査
*   タスク1〜3（切り離し）→ 4（移動と表）→ 5（パスの言及）→ 6（開発資料）。どのタスクの終わりでも `node --test` の全件合格と `check-rules.js` の合格を保つ。4通りの違反の確かめはタスク4で行う。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/` の全フォルダ（`js/check/` は import のパスだけ）、`./test/` の全フォルダ、`./tools/`、`./index.html`、`./asset/sprite/` の資料2本
*   **関連する論理クラス**: `FileContentReader`・`CanvasFileOperations`・`MenuBarWiring`・`VectorMenuItemSource`（新規。関数）・`ItemListRowDrag`・`SpriteModuleWiring`・`CodeExporter`（`DRAW_SOURCE` のコメント）

### 参照する責務
*   `js/io/`：作業データ形式の変換、書き出し形式の組み立てと読み取り、開く／インポートで選ばれたファイルの中身の判別、保存先の読み書き。
*   `js/edit/`：`io/`・`core/` の機能を組み合わせる手順。DOM・操作モードを知らず、状態を持つ依存は注入で受ける。
*   `js/wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たず、`core/` の規則・部品の照会へ渡すだけ。
*   `js/main.js`：生成・注入・購読の登録だけ。判定・計算を持たない。
*   `FileContentReader`：選ばれたファイルのテキストを中身で判別する読み込みの入口。JSは実行しない。
*   `CanvasFileOperations`：開く・インポート・ドロップの受理・処理中・知らせ。中身がキャラクターファイルと分かった物は注入の口へ渡す。
*   `MenuBarWiring`：メニューバーの配線と開閉の状態の保持。項目の押せる/押せないの判定は `core/` の規則へ任せる。
*   `CharacterModuleExporter`（責務の持ち主）：キャラクターファイルの形と、テキストからの取り出しと読み取り（`readModuleText`）。**この知識を `FileContentReader`・`main.js` に書かない**（`main.js` は関数を渡すだけ）。
*   `DrawUnitRenderer`・`OpacityLayerRenderer`（責務の持ち主）：描き方の正本。`CodeExporter` の `DRAW_SOURCE` は写しで、一致テストが確かめる。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **1章 `import-rules` のブロック**：タスク4で書き換える（この項目だけ最終タスクを待たない）。
*   **1章 層の地図**（タスク6）：`js/` の下を `main.js`・`common/`・`vector/`・`character/`・`check/` にする。
    *   `common/`：2つ以上のエディタが実際に使うものだけを置く。どのエディタも import しない（型参照も）。
    *   `vector/`：ベクターエディタだけが使うもの。`character/`：キャラクターエディタだけが使うもの（`shapes/` は無い）。使ってよいのは自分の中と `common/` だけで、エディタどうしは import しない（型参照も）。
    *   エディタをまたぐ組み立ては `main.js` が注入で行う。
    *   `core/`・`shapes/`・`palette/`・`wiring/`・`edit/`・`io/` の責務の説明は、今の文のまま「中の役割のフォルダ」として1か所に置く（3回書かない）。
    *   `test/` は「中は `js/` の構成に合わせる」のまま。`tools/` の `js/io/` は `js/common/io/` にする。
*   **1章 向きの説明**（タスク6）：本線の一方向は、各エディタと `common/` の中の役割の間の向きとして書く。「表で照らせない、判断の要る向き」は、役割の間の決まりがどのフォルダにも当たることを1行添え、`js/core/ -> js/shapes/` を `js/common/core/ -> js/common/shapes/` に直す。
*   **2章・3章**（タスク6）：`js/<役割>/…`・`test/<役割>/…` のパスを新しい置き場所に直す。フォルダだけを指すものは手で直す：2章の再描画の行の `js/wiring/`（3つのフォルダの `wiring/`）、3章の「偽物の依存」の `test/edit/`・`test/core/`、「テストを置かないもの」の `js/wiring/`。
*   **3章 ソースの引き方**（タスク6）：略記の読み方を1行足す（コメントの `core/X` は役割のフォルダとファイル名だけの略記。ファイル名は `js/` の中で1つに決まるので、名前で探す）。

## 3. タスクリスト
*   [x] タスク1: ファイルの見分けからキャラクターファイルの読み取りを切り離す（要件2(a)）
    *   **監査** : あり（要件2の切り離し。読み込みの入口の契約が変わる）
    *   **対象ファイル** :
        *   `./js/io/FileContentReader.js` : 更新
        *   `./js/edit/CanvasFileOperations.js` : 更新
        *   `./js/main.js` : 更新（`new CanvasFileOperations` の注入とその直前のコメントだけ）
        *   `./js/io/CharacterModuleExporter.js` : 更新（「呼び出し元」の2行だけ。クラスの JSDoc の249行と、`readModuleText` の JSDoc の345行）
        *   `./test/io/FileContentReader.character.test.js` : 更新
        *   `./test/edit/CanvasFileOperations.character.test.js`・`./test/edit/CanvasFileOperations.drop.test.js` : 更新
        *   `./test/edit/CharacterImporter.characterAnchors.test.js`・`./test/edit/CharacterImporter.marks.test.js`・`./test/edit/CharacterImporter.roundtrip.test.js` : 更新
    *   **作業内容** :
        *   2章の要件2(a)のとおりに直す。`FileContentReader.js` の先頭の責務定義・クラスの JSDoc の■判別の順序・■規則から `CharacterModuleExporter` の名前を外し、「渡された種類の読み取りを順に見る」形に直す。スプライトのJSを先に見る理由の文は残す。
        *   `CanvasFileOperations.js` は、`#fileKinds` のフィールド・`deps.fileKinds` の `@param`・「■ 開く（ファイル）のキャラクターファイル」・「■ 依存の制約」の JSDoc も直す（`fileKinds` を省くとスプライトのJSだけを読む）。
        *   テストは、`readFileText` の第2引数、または `CanvasFileOperations` の `fileKinds` へキャラクターファイルの1件を渡す形に直す。今ある確かめは減らさない。
        *   テストを足す：`fileKinds` を省くとキャラクターファイルは `kind: 'canvas'` の読み込み不可で警告1回／スプライトの宣言の行があるテキストでは `readText` を呼ばない／並びの1件目が `'notCharacter'` なら2件目を見る／新しい版の警告の文に `label` と版が入る。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、2章の「開発資料の更新予定」欄に追記する。
        *   JSDoc の漏れを確かめ、`node --test`・`node tools/check-rules.js` を通し、「4. 詳細作業内容」を書く。
*   [x] タスク2: ベクターエディタのメニューの照会を `MenuBarWiring` から切り離す（要件2(b)）
    *   **監査** : あり（要件2の切り離し。`js/wiring/` にはテストが無く、差分で確かめるしかない）
    *   **対象ファイル** :
        *   `./js/wiring/VectorMenuItemSource.js` : 新規
        *   `./js/wiring/MenuBarWiring.js` : 更新
        *   `./js/main.js` : 更新（import 1行・`menuBarWiring` の生成・メニューの状態を集める所を説明するコメント（149〜150行、「8.1. メニューバー配線」、`characterMenuBarWiring` の直前）だけ）
        *   `./js/core/MenuItemRules.js`（先頭の「使う側」）・`./js/core/VertexEditRules.js`（22行）・`./js/edit/ClipboardController.js`（66行）・`./js/edit/GroupEditor.js`（25行）・`./js/edit/PathJoiner.js`（59行） : 更新（照会する側の名前 `MenuBarWiring` を `VectorMenuItemSource` に直すコメントだけ）
    *   **作業内容** :
        *   2章の要件2(b)のとおりに直す。`collectFacts` の返すキー・値の求め方は、移す前と1つずつ突き合わせる。
        *   `MenuBarWiring.js` の先頭の責務定義・typedef `MenuItemSource`・`MenuBarWiringOptions`・クラスの JSDoc（■2つのメニューバー・■置き場所・■項目の状態）・コンストラクタの `@throws` を、`itemSource` を必ず受ける形に直す。
        *   新しいファイルの先頭に責務定義（3行以内）、関数すべてに JSDoc を書く。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、2章の「開発資料の更新予定」欄に追記する。
        *   JSDoc の漏れを確かめ、`node --test`・`node tools/check-rules.js` を通し、「4. 詳細作業内容」を書く。
*   [x] タスク3: 行のドラッグのパネルの型を、使う4つのメソッドだけにする（要件2(c)）
    *   **監査** : あり（要件2の切り離し。コメント以外が変わっていないことを見る）
    *   **対象ファイル** :
        *   `./js/wiring/ItemListRowDrag.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   2章の要件2(c)のとおりに typedef `RowDragPanel` を書き、`#panel` の `@type` と `deps.panel` の `@param` を替える。
        *   共通に入る119本に、エディタの側のファイルを指す import・型参照が残っていないことを確かめる。残っていたら、REQのとおり懸念事項に書いて止める。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、2章の「開発資料の更新予定」欄に追記する。
        *   JSDoc の漏れを確かめ、`node --test`・`node tools/check-rules.js` を通し、「4. 詳細作業内容」を書く。
*   [x] タスク4: `js/`・`test/` を移し、検査の表を入れ替える（要件1・3・6）
    *   **監査** : あり（要件3の移動。見るのは、差分が移動・パス・表だけであること）
    *   **対象ファイル** :
        *   `./js/core/`・`./js/edit/`・`./js/io/`・`./js/palette/`・`./js/shapes/`・`./js/wiring/` の全 `.js`（258本。タスク2の新規1本を含む） : 移動と、import のパスの更新
        *   `./test/core/`・`./test/edit/`・`./test/io/`・`./test/palette/`・`./test/shapes/` の全 `.js`（386本） : 移動と、import・`new URL` のパスの更新
        *   `./js/main.js`・`./js/check/SpriteCheckInspector.js`・`./test/check/SpriteCheckInspector.test.js`・`./tools/check-ozve.js` : 更新（import のパスだけ）
        *   `./PROJECT_ARCHITECTURE.md` : 更新（`import-rules` のブロックだけ）
    *   **作業内容** :
        *   移す前に `node --test` の件数を控える。
        *   2章の要件3の作り方でスクリプトを書き、先にリポジトリの外の写しで通してから、リポジトリに当てる。スクリプト・写しはコミットしない。
        *   `import-rules` のブロックを、2章の「検査の表」に入れ替える。違反が出て表を足すときは、今の表で許している役割の間の向きの範囲に限り、足した行と理由を詳細作業内容に書く。
        *   確かめること（結果を詳細作業内容に書く）：
            *   移した先のファイル数：`common/` は `core` 66・`edit` 12・`io` 11・`palette` 6・`shapes` 15・`wiring` 9、`vector/` は `core` 25・`edit` 29・`io` 4・`palette` 18・`shapes` 6・`wiring` 7、`character/` は `core` 23・`edit` 14・`io` 3・`palette` 5・`wiring` 5。古いフォルダが残っていない。
            *   `node --test` が全件合格し、件数が移す前と同じ。`node tools/check-rules.js` が違反0件。
            *   移す前後を行ごとに比べ、変わった行がすべて import・型参照・`new URL` の行であること（コメントの文・処理の行が0件）。行末の種類がファイルごとに同じこと。
            *   `js/common/wiring/SpriteModuleWiring.js` の `new URL` が `'../../../asset/sprite/'` で、実在するフォルダを指すこと。
            *   `node tools/check-ozve.js asset/sprite/tool-select.js` の出力と終了コードが、移す前と同じこと。
            *   リポジトリの外の写しで、共通→ベクター・共通→キャラクター・ベクター→キャラクター・キャラクター→ベクターの import を1行ずつ足し、4通りとも `check-rules.js` が「向きが表に無い」を出すこと。型参照の1通り（共通→ベクター）も確かめる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、2章の「開発資料の更新予定」欄に追記する（例外は、このタスクで書き換える `import-rules` のブロックだけ）。
        *   JSDoc の漏れを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク5: パスの言及を新しい置き場所に直す（要件4）
    *   **監査** : あり（`CodeExporter` の397・531行は書き出すJSに入る文字列で、表の列挙に触れた行・フォルダの案内は文の書き換えの判断を含む）
    *   **対象ファイル**（行番号は移動の前後で変わらない。`js/` は移した後の場所にある） :
        *   `CursorSceneRules` 14・`CursorSpriteRules` 41・`DisplayState` 27・`DrawUnitRenderer` 26・`InputTracker` 1068, 2746・`ListIconRules` 8, 16・`ShapeFactory` 31, 32
        *   `CharacterLibrary` 17・`FillGradientRules` 11, 23・`ShapeStyleEditor` 140・`StylePanelRules` 23, 30
        *   `CharacterModuleExporter` 40, 90・`CodeExporter` 43, 47, 48, 49, 397, 531・`DocumentSerializer` 471・`DroppedItemReader` 11・`SpriteSerializer` 310, 311, 361・`StrokeTipGeometry` 12
        *   `CanvasPalette` 157, 173, 181, 200, 217・`CharacterCanvasPalette` 19, 26・`CharacterPalette` 148, 155, 170, 188・`MenuBar` 8, 24
        *   `FillGradient` 37・`PathJoinRules` 379・`ShapeDataValidation` 70・`ShapeGeometry` 4・`StrokeCapJoin` 35・`StrokePosition` 58
        *   相対パスで書いたコメント：`EndpointSnapper` 61・`ItemRenameEditor` 11・`PathJoiner` 13・`ShapeOrderEditor` 2, 21・`ShapeStyleEditor` 141・`StyleEyedropper` 26
        *   表の列挙に触れた文：`CharacterPartFieldRules` 7・`CharacterAnchorFieldRules` 7・`CharacterAnchorNameRules` 9・`CharacterAnchorEditRules` 8
        *   フォルダ名だけで書いた手順：`ShapeFactory` 12・`OptionBarGroupRules` 44・`./index.html` 728, 2177
        *   `./index.html` 5, 1369, 2102, 2103, 2104、`./asset/sprite/CURSORS.md` 20, 81、`./asset/sprite/ICONS.md` 109、`./tools/check-ozve.js` 3
    *   **作業内容** :
        *   `js/<役割>/X`・`test/<役割>/X` を、分類の表で `js/<分類>/<役割>/X`・`test/<分類>/<役割>/X` に直す。文のほかの部分は変えない。
        *   フォルダを指すものは次のとおり：`ShapeFactory` 31 の `test/shapes/<クラス名>.test.js` → `test/common/shapes/…`、`InputTracker` 2746 の `test/edit/PathVertexEditor*.test.js` → `test/vector/edit/…`、`DocumentSerializer` 471 の `test/io/` → `test/common/io/`、`DroppedItemReader` 11 → `js/common/io/ -> js/common/core/`、`ShapeDataValidation` 70 → `test/common/shapes/`、`ShapeGeometry` 4 → `test/common/shapes/`・`test/vector/shapes/`、`index.html` 2102・2103 → `js/character/palette/`・`js/character/wiring/`。
        *   フォルダ名だけで書いた手順は、どの分類のフォルダかが分かる形にする：`ShapeFactory` 12 の `shapes/` → `js/common/shapes/`、`OptionBarGroupRules` 44 と `index.html` 728 の `palette/` → `js/vector/palette/`、`index.html` 2177 の `palette/` → 「この列なら `js/vector/palette/`、キャラクターエディタの列（`#character-side-panel-column`）なら `js/character/palette/`」。同じ行のほかの文（`core/OptionBarGroupRules.js` などの略記）は変えない。
        *   相対パスで書いたコメントは、そのファイルの今の import のパスと同じ文字列にする。
        *   表の列挙に触れた4行は、「表の「出元だけ」に無いから」を「表に `js/character/edit/ -> js/character/core/` の向きが無いから」に直す（置き場所の結論は変えない）。
        *   `CodeExporter` の `DRAW_SOURCE` は、説明のコメントの中のパスだけを直す：531行 → `js/common/core/OpacityLayerRenderer.js`、397行 → `test/common/io/CodeExporter.clip.test.js`。描画のコード・データ・版は変えない。`asset/sprite/tool-select.js`・`tool-vertex.js` は書き直さない。
        *   終わったら、`js/`・`test/`・`tools/`・`index.html`・`asset/sprite/*.md` に `(js|test)/(core|edit|io|palette|shapes|wiring)/` の形が残っていないことを検索で確かめる（書き出し済みの2本を除く）。フォルダ名だけで書いた手順の4行はこの検索にかからないので、1行ずつ見て確かめる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、2章の「開発資料の更新予定」欄に追記する。
        *   JSDoc の漏れを確かめ、`node --test`・`node tools/check-rules.js` を通し、「4. 詳細作業内容」を書く。
*   [x] タスク6（固定タスク）: 開発資料への反映（要件7）
    *   **監査** : なし（資料だけ。2章の「更新予定」と突き合わせる）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新（`import-rules` のブロックの外）
    *   **作業内容** :
        *   「開発資料の更新予定」を確かめ、資料の冒頭の記載基準に従って反映する。今の形だけを書き、Phaseの番号・経緯は書かない。置き場所のほかの中身は変えない。
        *   資料の中の `js/…`・`test/…` のパスがすべて実在することを、検索で確かめる。
        *   `node --test`・`node tools/check-rules.js` を通し、「4. 詳細作業内容」を書いて本RESを完成させる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: ファイルの見分けからキャラクターファイルの読み取りを切り離す
*   **作業内容** :
    *   `FileContentReader`：`CharacterModuleExporter` の import を外し、typedef `FileKindReadResult`・`FileKindReader`（種類を足すときの書き足す所を含む）を置いた。`readFileText(text, fileKinds = [])` は、スプライトのデータが無いときだけ種類を順に見る。`FileReadResult` のキャラクターの側はキャラクターの型を参照しない形にした。責務定義・クラスの JSDoc も直した。`deserializeFromText` は変えていない。
    *   `CanvasFileOperations`：`deps.fileKinds`（省くと空の並び）と `#fileKinds` を足し、`#readResult` で渡す。JSDoc を直した。
    *   `main.js`：`new CanvasFileOperations` に `fileKinds` の1件とコメントを足した。
    *   `CharacterModuleExporter`：呼び出し元の2行を直した。
    *   テスト：対象の6本に `fileKinds`（または第2引数）を渡した。`FileContentReader.character.test.js` に4件を足した。今ある確かめは減らしていない。
    *   結果：`node --test` は8165件すべて合格（着手前8161件＋4件）、`check-rules.js` は違反0件。行末の種類は変えていない。

### タスク2: ベクターエディタのメニューの照会を `MenuBarWiring` から切り離す
*   **作業内容** :
    *   新規 `js/wiring/VectorMenuItemSource.js`：`createVectorMenuItemSource(deps)` を export し、`menus`・`resolveItemStates`・`onChange` を返す。今の `#collectFacts` の中身は、export しない `collectFacts(deps)` へそのまま移した。`canToggleCompound`・`hasUnderlay` の `throw` もここへ移した。
    *   `MenuBarWiring`：`itemSource` を必ず受ける形にし、`MenuItemRules`・`ShapeOrderRules` の import、`#collectFacts`、`itemSource` が無いときの分岐、ベクターエディタの部品の `@property` を取り除いた。責務定義・JSDoc も直した。`itemSource` の形の検査、開閉・押下・描き直しの手順は変えていない。
    *   `main.js`：import を1行足し、`menuBarWiring` の生成で照会の部品を `itemSource: createVectorMenuItemSource({ … })` へ入れた。説明のコメント3か所を直した。
    *   `MenuItemRules`・`VertexEditRules`・`ClipboardController`・`GroupEditor`・`PathJoiner`：照会する側の名前をコメントで直した。
    *   結果：`node --test` は8165件すべて合格、`check-rules.js` は違反0件。行末は CRLF のまま（新規ファイルも CRLF）。

### タスク3: 行のドラッグのパネルの型を、使う4つのメソッドだけにする
*   **作業内容** :
    *   `js/wiring/ItemListRowDrag.js`：typedef `RowDragPanel`（`setDraggedRows`・`showDropMark`・`getListArea`・`setScrollTop`）を足し、`#panel` の `@type` と `deps.panel` の `@param` を替えた。`palette/` への型参照は無くなった。コメントだけの変更。
    *   `getListArea` の戻り値は、vector 側になる `ItemListArea` を参照せず、同じ形を直接書いた。
    *   共通の119本の相対指定（`from`・`import()`・`new URL`）をREQの【ファイルの分類】と照らした。エディタの側のファイルを指すものは無い（当たったのは `js/io/CodeExporter.js` 643・644行の、コメントに書いた使い方の例 `./body.js`・`./head.js` だけで、リポジトリのファイルではない）。
    *   結果：`node --test` は8165件すべて合格、`check-rules.js` は違反0件。

### タスク4: `js/`・`test/` を移し、検査の表を入れ替える
*   **作業内容** :
    *   使い捨てのスクリプト（リポジトリの外）で、`js/` の258本と `test/` の386本を移し、相対指定2073か所（2072行）を直した。中身が変わったのは458ファイル。写しで通してから当て、結果が写しと一致することを確かめた。git の操作はしていない（新しい場所は未追跡、古い場所は削除の状態）。
    *   `import-rules` のブロックは、`#` の説明の行を残し、2章の「検査の表」に入れ替えた。表に足した行は無い。開発資料のほかの所は変えていない。
    *   指す先が実在しないため変えなかった相対指定は11件で、すべて書き出すJSの例（`CodeExporter`・`CharacterModuleExporter` とそのテスト）。
    *   確かめた結果：
        *   移した先の本数は作業内容の内訳のとおり（過不足0）。古いフォルダ・空のフォルダは残っていない。
        *   `node --test` は移す前も後も8165件すべて合格。`node tools/check-rules.js` は違反0件。
        *   移す前後の行の比較：変わった2072行は import 1932行・型参照134行・`new URL` 6行で、相対指定のほかの変化は0件。行末が変わったファイルは0件。
        *   `js/common/wiring/SpriteModuleWiring.js` の `new URL` は `'../../../asset/sprite/'` で、`asset/sprite/` を指す。
        *   `node tools/check-ozve.js asset/sprite/tool-select.js` は、移す前後とも「合格: 図形 1 個を読めました（読めなかった要素 0 件）」・終了コード0。
        *   写しで、共通→ベクター・共通→キャラクター・ベクター→キャラクター・キャラクター→ベクターの import を1行ずつ足すと、4通りとも「向きが表に無い（import）」で終了コード1。型参照（共通→ベクター）も「向きが表に無い（型参照）」で終了コード1。
    *   JSDoc：宣言は足していない（`check-rules.js` の jsdoc の違反0件）。

### タスク5: パスの言及を新しい置き場所に直す
*   **作業内容** :
    *   対象ファイルに挙げた場所を、使い捨てのスクリプト（リポジトリの外）で直した。`js/<役割>/X`・`test/<役割>/X` は実在するファイルの場所から引いた。変わったのは41ファイルの73行（すべて1行が1行に置き換わり、行末は変えていない）。
    *   フォルダを指すもの・フォルダ名だけで書いた手順4行・相対パスで書いたコメント・表の列挙に触れた4行は、作業内容の指定のとおりに直した。`ShapeOrderEditor.js` 21行の「（`edit/`内）」は「（`common/edit/`内）」にした。
    *   表の列挙に触れた文のうち `CharacterAnchorFieldRules` 7・`CharacterAnchorEditRules` 8 は、「〜から、import はできない。そのため〜」の形に文を分けた（置き場所の結論は同じ）。
    *   `CodeExporter` の `DRAW_SOURCE` は397・531行の説明のコメントのパスだけを直した。`asset/sprite/tool-select.js`・`tool-vertex.js` は変えていない。
    *   結果：`js/`・`test/`・`tools/`・`index.html`・`asset/sprite/*.md` に `(js|test)/(core|edit|io|palette|shapes|wiring)/` の形は残っていない（書き出し済みの2本を除く）。`node --test` は8165件すべて合格、`check-rules.js` は違反0件。宣言は足していない（JSDoc の漏れなし）。開発資料の更新予定への追記は無い。

### タスク6（固定タスク）: 開発資料への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` の `import-rules` のブロックの外を「開発資料の更新予定」のとおりに直した。ブロックの中は変えていない。
    *   1章：層の地図の `js/` の下を `main.js`・`common/`・`vector/`・`character/`・`check/` にし、役割のフォルダの説明は文を変えずに地図の直後の別の図に1か所で置いた。`tools/` の `js/io/` を `js/common/io/` にした。向きの説明に、役割の間の向きであることと、判断の要る向きがどのフォルダにも当たることを足した。
    *   2章・3章：ファイルのパスを今の置き場所に直し、フォルダだけを指すもの（`wiring/`・`test/edit/`・`test/core/`）は手で直した。3章に「コメントの略記」の1行を足した。
    *   結果：ブロックの外の `js/…`・`test/…` のパスはすべて実在する（検索で確かめた）。`js/` の中のファイル名に重なりは無い。`node --test` は8165件すべて合格、`check-rules.js` は違反0件。行末は LF のまま。

## 5. 懸念事項・要確認ポイント
*   **`DRAW_SOURCE` のパスは2か所ある**：REQが挙げたのは `js/core/OpacityLayerRenderer.js`（531行）だけだが、同じ説明のコメントに `test/io/CodeExporter.clip.test.js`（397行）もある。要件4の1つ目（`test/<役割>/…` を直す）に当たるとみて、両方を直す計画にした。531行だけに留めるなら、タスク5から397行を外す。
*   **ファイルの種類を足す手順の案内**：手順は `FileKindReader` の JSDoc に書く。開発資料3章の「複数のファイルに書き足す手順」の一覧への追記は、要件7の「置き場所のほかの中身は変えない」に当たるので、計画に入れていない。
*   **REQに無い変更**：`SpriteModuleWiring` の `new URL`（2章の「着手前の確認」）、照会する側の名前が変わるコメント5か所（タスク2）、呼び出し元のコメント2か所（タスク1）、相対パスと表の列挙に触れたコメント（タスク5）。どれも放っておくと誤りになるもの。
*   **行数の違い**：パスの言及は、REQでは `js/` 約24行・`test/` 約35行だが、数え直すと `js/` 49行・`test/` 0行だった（ほかに、フォルダ名だけで書いた手順が `js/` 2行・`index.html` 2行ある）。タスク5は数え直した場所で書いた。
*   **テストで確かめられない所**：メニューの項目の状態（タスク2）と、アイコン・カーソルの絵の読み込み（タスク4）は `node --test` に出ない。テストプレイで、両方のメニューの全項目と、ボタン・一覧のアイコン・カーソルの絵が出ることを見てほしい。
*   **読んだ範囲**：【関係する範囲】のほかに、`js/wiring/SpriteModuleWiring.js`（`import.meta.url` を使うため）、メニューの照会に触れたコメントのある `MenuItemRules`・`CharacterMenuItemRules`・`MenuBarRules`・`VertexEditRules`・`ClipboardController`・`GroupEditor`・`PathJoiner`・`MenuBar` の該当の行、`CharacterModuleExporter`・`CanvasDropImporter` の先頭と型を読んだ。
*   **（タスク1）ファイルの種類の登録漏れ**：`main.js` の `fileKinds` はテストで確かめられない。テストプレイで、キャラクターファイルを「開く」・ドロップで開けること、「インポート」で今までの知らせが出ることを見てほしい。テスト側は `main.js` と同じ形の1件をそれぞれのファイルに持つ。
*   **（タスク2）メニューの項目の目視確認**：`js/wiring/` はテストが無い。テストプレイで、ベクターエディタの全メニューの押せる/押せない・✓（取り消し・結合・複合パス・重なり順・下絵を外す・表示の✓）と、ファイルの読み取り中にメニューを開いたまま状態が描き直されること、キャラクターエディタのメニューが今までどおりなことを見てほしい。ベクターエディタのメニューの照会を足すときは `VectorMenuItemSource.js` に書き足し、`MenuBarWiring` にはエディタごとの知識を戻さない。
*   **（タスク3）一覧に求める口**：行のドラッグが一覧のUI部品の別のメソッドを使うようになったら、`ItemListRowDrag.js` の `RowDragPanel` に書き足す（`ItemListPanel`・`CharacterPartListPanel` の型は参照しない。共通からエディタへの型参照になる）。行のドラッグは `js/wiring/` でテストが無いが、今回はコメントだけの変更。
*   **（タスク4）テストプレイ**：`node --test` はアプリの起動（`main.js` の読み込み）と絵の読み込みを通らない。強制再読み込み（Ctrl+F5）のうえで、両方のエディタが開いてコンソールにエラーが無いこと、ボタン・一覧のアイコン・カーソルの絵が出ること、`sprite-check.html` が開くことを見てほしい。
*   **（タスク5）書き出すJSの中のパス**：`DRAW_SOURCE` のコメントが変わったので、これから書き出すJSは、書き出し済みのもの（`asset/sprite/tool-*.js`）と説明のコメントのパスだけが違う。
*   **（タスク5）パスの書き方**：`js/…`・`test/…` で始まるパスはファイルを移すと直す必要がある。`core/X` の略記と、役割のフォルダ名だけの言及（`shapes/`・`io/` など、手順でないもの）は直していない。
*   **（タスク4）タスク5の場所の読み替え**：タスク5に挙げた `js/<役割>/…`・`test/<役割>/…` のファイルは、`<分類>/` が挟まった場所にある。行の数は変えていないので、行番号はそのまま使える（`main.js` も同じ）。
*   **（タスク4）コミット時の行末**：`core.autocrlf=true` のため、git は「LF will be replaced by CRLF」の警告を出すことがある。作業ツリーの行末はファイルごとに移す前のまま。
*   **（タスク4）今後の修正**：共通のファイルをエディタの側から使うのは表の範囲で足りるが、エディタの側のファイルが共通で要るようになった場合（2つ以上のエディタが使う場合）は、ファイルを `common/` へ移して表の `出元だけ:`・`先だけ:` を合わせる。
*   **（タスク6）役割のフォルダの説明の位置**：3回書かないために、層の地図の図から外して直後の別の図にした。役割のフォルダの責務を直すときはその図を直す。
*   **（通しの監査）開発資料1章の書き方の改善候補**（誤りではない。直していない）：
    *   「表で照らせない、判断の要る向き」に足した行は「どれの中にも当たる」とあるが、`js/vector/edit/ → js/common/core/` のようにフォルダをまたぐ向きにも当たることが読み取りにくい。
    *   「エディタをまたぐ組み立ては main.js が注入で行う」は全体の決まりだが、層の地図の `character/` の行の末尾にある。図の外の向きの説明に置くほうが見つけやすい。
*   **テストプレイ**：発注者が確認し、OK（2026-12-22）。
