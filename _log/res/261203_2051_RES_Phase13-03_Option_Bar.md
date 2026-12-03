# RES: 作業計画・作業レポート (Phase 13-03) : オプションバーの入れ替え
* 参照元REQ: `./_log/req/261203_1923_REQ_Phase13-03_Option_Bar.md`

## 1. 作業目的
オプションバーを上端の2行目の1行にまとめ、今のツール（左のツールバーで押し込みになっているツール）に関係するまとまりだけを出す。欄・ボタンの働き・キーの割り当て・押せる/押せないの判定は変えない（置き場所と、出る・出ないが変わるだけ）。
* スタイルのまとまり（`#option-style-group`）を1行目から2行目の先頭へ移す。1行目はメニューバーだけになる。上端の2行の高さ（`--toolbar-height` 80px）・キャンバスの領域の大きさは変えない。
* 出す・隠すの判定（ツール → 出すまとまり）は、新しく作る状態を持たない規則のファイル`js/core/OptionBarGroupRules.js`の1か所に置き、`test/core/OptionBarGroupRules.test.js`で`TOOL_IDS`の全要素について確かめる。
* 各UI部品（`palette/OptionBar*Group`）は、渡された真偽値でルート要素の`hidden`を切り替える`setVisible(visible)`だけを持つ（判定は持たない）。`main.js`は今のツールを求めて規則に照会し、結果を各まとまりへ渡すだけ。
* まとまりの間の区切りは、出ているまとまりの間にだけ付くようにCSSを直す。
* 作業データ・書き出し形式・`io/`・`shapes/`・`edit/`・メニューバー・左のツールバーの中身・右のパネルの列・定規・ステータスバー・確認用ページは変えない。既存のテストは変えない。最後に開発資料へ反映する。

## 2. アーキテクチャ設計

### ツールごとの「出すまとまり」の表（REQ手順2。要件1の表を実際の識別子で書き直したもの）
ツールの識別子は`core/ToolRules.js`の`TOOL_IDS`（並び：`'select'`・`'vertex'`・`'pan'`・`'eyedropper'`・`...SHAPE_TYPES`）。まとまりのキーは新しい規則の`OPTION_BAR_GROUP_KEYS`の要素（左からの並び）、括弧内はそのまとまりのルート要素のid（`index.html`）。

| 今のツール（`TOOL_IDS`の要素） | 出すまとまり（左から。キー（要素のid）） |
| --- | --- |
| `'select'`（`OperationMode.SELECT`。選択・`V`） | `style`（`option-style-group`）・`position`（`option-position-group`）・`size`（`option-size-group`）・`transform`（`option-transform-group`）・`align`（`option-align-group`） |
| `'vertex'`（`OperationMode.VERTEX`。頂点の選択・`A`） | `position`（`option-position-group`）・`corner`（`option-corner-group`）・`split`（`option-split-group`） |
| `'pan'`（`OperationMode.PAN`。キャンバス移動） | なし（2行目は空） |
| `'eyedropper'`（`EYEDROPPER_TOOL_ID`。スポイト） | `style`（`option-style-group`） |
| `SHAPE_TYPES`の各要素（図形を描くツールすべて。`SHAPE_TYPES`から増えても同じ） | `style`（`option-style-group`） |
| 上のどれでもない値（`resolveActiveTool`が返し得る`null`・未知の値） | なし（どのまとまりも出さない） |

`OPTION_BAR_GROUP_KEYS`（左からの並び）＝`'style'`・`'position'`・`'size'`・`'transform'`・`'align'`・`'corner'`・`'split'`（今の`index.html`の並び。スタイルを2行目の先頭へ移した後の並びと同じ）。

### 用語（全タスク共通）
* **まとまり**：オプションバーの`<div class="toolbar-group" id="option-…-group">`1つ。UI部品（`palette/OptionBar*Group`）1つと`main.js`の配線ブロック1つを持つ。
* **今のツール**：`resolveActiveTool(inputTracker.getMode(), inputTracker.getShapeType(), styleEyedropper.isPicking())`の戻り値。左のツールバーの押し込みと同じ値（`main.js`の`syncToolPalette`が1回求めて、押し込みと出す・隠すの両方へ渡す）。
* **出す・隠す**：まとまりのルート要素の`hidden`属性（`true`で隠す）。CSSの`.toolbar-group[hidden] { display: none; }`で効かせる（`.toolbar-group`の`display: flex`が`hidden`の既定の非表示を上書きするため）。
* **押せる/押せない**：今までどおり各`sync*`関数が各`edit/`の照会の戻り値を`render`へ渡して表す。本作業では変えない・書き写さない。

### 全タスク共通の作業の決まり（各タスクの実行AIは必ず守る）
1. 各タスクの「対象ファイル」に挙げたファイル以外は変えない。特に`js/edit/`・`js/io/`・`js/shapes/`・`js/wiring/`・`js/check/`・`sprite-check.html`・`js/core/KeyboardShortcuts.js`・`js/core/FocusKeyYieldRules.js`・`js/core/InputTracker.js`・`js/core/InputModes.js`・`js/core/ShapeFactory.js`・`js/palette/ToolPalette.js`・`js/palette/MenuBar.js`・既存のテスト（`test/core/ToolRules.test.js`を含む）は変えない。
2. タスクの終わりに、リポジトリのルートで`node --test`を実行し、全件合格（`fail 0`）を確かめる（計画時は tests 4457 / suites 728・全件合格。タスク1でテストが増える）。
3. 各タスクの終わりで、`index.html`を開いたときに起動時のエラーにならない状態にする（まだ呼ばれない口を先に足し、呼ぶ側は後のタスクで足す順にしてある）。
4. コードを直したら、足した・変えたクラス・関数・メソッド・typedef・定数・テストの補助関数のJSDocに漏れが無いことを確かめる（新しい`.js`の先頭の責務定義は3行以内）。触ったファイルに残る、今回の組み替えで食い違うコメント（スタイルが1行目にある・まとまりは出し分けない・区切りは`+`で付く・`ToolRules`は`main.js`だけから使われる、など）は直す。触らないファイルのコメントは直さない。
5. 完了したら本RESの「4. 詳細作業内容」の該当タスクの欄を記入し、「3. タスクリスト」の該当タスクを`[x]`にする。
6. 開発資料の記載に影響が出る点に気づいたら、資料本体は直さず「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」の末尾へ追記する（資料の反映は最終タスクだけで行う）。
7. 出す・隠すの判定（ツール → 出すまとまり）は`js/core/OptionBarGroupRules.js`の`resolveOptionBarGroupVisibility`だけに書く。`main.js`・`palette/`・`index.html`に、ツールの識別子・操作モードで分岐して出す・隠すを決める処理・属性（`index.html`の初期の`hidden`を含む）を書かない。
8. `palette/`のUI部品は何もimportしない（`ToolRules`・`OptionBarGroupRules`・`InputModes`もimportしない）。`VectorModel`・`InputTracker`を参照しない。オプションバー全体を配線するクラス（全まとまりをまとめて持つ・出し入れするクラス）を作らない。
9. キーの割り当て（`KeyboardShortcuts`の`SHORTCUT_BINDINGS`）・キーの受け付け・押せる/押せないの判定・各`edit/`の照会・各`render`の中身は変えない。
10. 行末：計画時の実測で、`js/`・`test/`・`index.html`はインデックスではすべてLF（`core.autocrlf=true`のため作業ツリーではCRLFとLFが混在。`js/main.js`・`js/core/ToolRules.js`と、`OptionBarStyleGroup.js`以外の`js/palette/OptionBar*Group.js`はCRLF、`index.html`・`OptionBarStyleGroup.js`はLF）。新しいファイルはLFで書く。既存のファイルは今の行末を保つ（行末だけの書き換えをしない）。

### 要件1: ツールごとに出すまとまり（タスク1・5）
* **規則のファイル**：`js/core/OptionBarGroupRules.js`（新規。状態なし・DOMなし）。
    * import：`import { OperationMode } from './InputModes.js';`・`import { EYEDROPPER_TOOL_ID } from './ToolRules.js';`・`import { SHAPE_TYPES } from './ShapeFactory.js';`の3つだけ。
    * `export const OPTION_BAR_GROUP_KEYS`：凍結した配列`['style', 'position', 'size', 'transform', 'align', 'corner', 'split']`。JSDocに「左からの並び（`index.html`の2行目のまとまりの並びと同じ）。各キーと`index.html`のルート要素のid（`option-<キー>-group`）・`palette/`のUI部品・`main.js`の`syncOptionBarGroupVisibility`の1行が対になる。本ファイルはDOMを知らない」と書く。
    * typedef`OptionBarGroupVisibility`：`style`・`position`・`size`・`transform`・`align`・`corner`・`split`の7つの`boolean`（`true`で出す）。
    * 非公開の表`GROUPS_BY_TOOL`（凍結）：`[OperationMode.SELECT]`→`['style','position','size','transform','align']`、`[OperationMode.VERTEX]`→`['position','corner','split']`、`[OperationMode.PAN]`→`[]`、`[EYEDROPPER_TOOL_ID]`→`['style']`。非公開の`SHAPE_TOOL_GROUPS`（凍結）＝`['style']`。各配列も凍結する。
    * `export function resolveOptionBarGroupVisibility(toolId)`：`Object.hasOwn(GROUPS_BY_TOOL, toolId)`ならその配列、そうでなく`SHAPE_TYPES.includes(toolId)`なら`SHAPE_TOOL_GROUPS`、どちらでもなければ空の配列を出すまとまりとし、`OPTION_BAR_GROUP_KEYS`の順にキーを持つ凍結したオブジェクト（各値は出すまとまりに含まれるか）を返す。引数を書き換えない。`'toString'`・`'__proto__'`などの値も「どれでもない」に入る（`Object.hasOwn`で見るため）。
    * JSDoc（ファイル先頭の置き場所の理由のブロックコメント・表の直前・関数）に書くこと：出す・隠すは今のツールだけで決まり、選んでいるもので変わらない／使えない欄は隠さず、押せる/押せないは各まとまりの照会と`render`のまま（本ファイルは押せる/押せないを知らない）／並びは`index.html`の並びのままで、本ファイルは並べ替えない／`main.js`は今のツールを求めて本関数に照会し、結果を各まとまりの`setVisible`へ渡すだけ（判定を書き写さない）／置き場所の理由（ツールの識別子と操作モード・図形種別の知識を要し、`palette/`はimportを持たず、`main.js`は判定を持たないため`core/`に置く。`ToolRules`の責務（ツールの識別子と押し込みにするツール）に入れないため別ファイル）。
    * **まとまりを足すときの手順**（`GROUPS_BY_TOOL`の直前のJSDocに書く）：`OPTION_BAR_GROUP_KEYS`へ左からの並びの位置にキーを足し、typedef`OptionBarGroupVisibility`へ足し、`GROUPS_BY_TOOL`・`SHAPE_TOOL_GROUPS`のうち出すツールの配列へ足し、テストの期待の表へ足す。`index.html`・`palette/`・`main.js`に足す所は`index.html`の`.toolbar-group`の直前のCSSのコメントにある。
    * **ツールを足すときの手順**（同じJSDocに書く）：図形のツールは`SHAPE_TYPES`から自動でスタイルだけを出す。図形以外のツールを`TOOL_IDS`へ足したら、`GROUPS_BY_TOOL`へ1エントリを足す（足さなければどのまとまりも出ない）。
* **今のツールが変わるきっかけ**：今の`syncToolPalette`の2系統（`applyMode`・`applyShapeType`の中と`styleEyedropper.onChange`）がそのまま使えるので、きっかけを新しく足さない。`syncToolPalette`の中で今のツールを1回求め、`toolPalette.setActiveTool(activeTool)`と`syncOptionBarGroupVisibility(activeTool)`の両方へ渡す（押し込みと出すまとまりが必ず同じツールになる）。REQの要件1の各経路（ボタン・キー・スポイトの開始/終了/取り込み・`ensureSelectMode`・`prepareSwitch`・`prepareInsert`・起動時）はすべて`applyMode`・`applyShapeType`・`styleEyedropper.onChange`のどれかを通る（`syncToolPalette`のJSDocのとおり。`?dev`の復元も`styleEyedropper.stop()`の通知を通る）。
* **`main.js`の新しい配線ブロック**（`// 7.17.1.`。7.17.の分割のまとまりのブロックの後、7.18.の前に置く。7.7.〜7.17.の7つのまとまりの`const`がすべて生成された後の位置）：
    ```js
    /**
     * （JSDoc：オプションバーの各まとまりの出す・隠すを今のツールに同期する。判定は OptionBarGroupRules の
     *  resolveOptionBarGroupVisibility だけが持ち、ここは照会の結果を各まとまりの setVisible へ渡すだけ。
     *  呼ぶのは syncToolPalette だけ（今のツールを求める所を1か所にするため）。まとまりを足すときはここへ1行足す。
     *  @param {string|null} activeTool 今のツール（resolveActiveTool の戻り値））
     */
    function syncOptionBarGroupVisibility(activeTool) {
        const visibility = resolveOptionBarGroupVisibility(activeTool);
        optionBarStyleGroup.setVisible(visibility.style);
        optionBarPositionGroup.setVisible(visibility.position);
        optionBarSizeGroup.setVisible(visibility.size);
        optionBarTransformGroup.setVisible(visibility.transform);
        optionBarAlignGroup.setVisible(visibility.align);
        optionBarCornerGroup.setVisible(visibility.corner);
        optionBarSplitGroup.setVisible(visibility.split);
    }
    ```
    * 関数宣言は巻き上げられるので、7.の`syncToolPalette`から呼べる。中で参照する7つの`const`は、最初の呼び出し（`main.js`末尾近くの起動時の`applyMode(OperationMode.SELECT)`）より前にすべて生成済み（計画時に確認：`applyMode`・`applyShapeType`・`syncToolPalette`・`ensureSelectMode`の呼び出しは、すべて利用者の操作・`canvasLibrary.start()`以降のコールバック・起動時の`applyMode`の中だけ）。JSDocに「起動の途中（7.17.1.より前）で`syncToolPalette`を呼ばないこと（未生成の`const`を参照してエラーになる）」と書く。
* **`syncToolPalette`の変更**：
    ```js
    function syncToolPalette() {
        const activeTool = resolveActiveTool(inputTracker.getMode(), inputTracker.getShapeType(), styleEyedropper.isPicking());
        toolPalette.setActiveTool(activeTool);
        syncOptionBarGroupVisibility(activeTool);
    }
    ```
    JSDocを「左のツールバーの押し込みと、オプションバーの出すまとまりを、今のツールに同期する」趣旨に直す（呼ばれる経路の記述は今のまま）。関数名は変えない。`applyMode`・`applyShapeType`のJSDocの「`resolveActiveTool`で求めたツールを押し込みにする」に「（オプションバーの出すまとまりも同じツールに合わせる）」を足す。
* import：`import { resolveOptionBarGroupVisibility } from './core/OptionBarGroupRules.js';`を`ToolRules`のimportの直後に足す。

### 要件2: スタイルのまとまりの移動と上端の2行（タスク4）
* `index.html`の`#option-style-group`の`<div>`（中身は1文字も変えない）と、その直前のHTMLのコメント（「オプションバー（スタイルから分割までのまとまり）。value・checked などの初期値は書かない…」）を、1行目の`.toolbar-row`から2行目の`.toolbar-row`の先頭（`#option-position-group`の前）へ移す。1行目の`.toolbar-row`には`#menu-bar`だけが残る。
* `--toolbar-height`・`.toolbar`・`.toolbar-row`の寸法・`overflow: hidden`は変えない。`#menu-backdrop`の位置（`header#toolbar`の最初の子）は変えない。
* スタイルのまとまりの働きは、UI部品・配線ブロック・`ShapeStyleEditor`を変えないので今までどおり（`getElementById('option-style-group')`は場所に依らない）。

### 要件3: 見た目（タスク4）
* `index.html`のCSS：
    * `.toolbar-group`のルールの直後に`.toolbar-group[hidden] { display: none; }`を足す（コメント：`.toolbar-group`の`display: flex`が`hidden`属性の既定の非表示を上書きするため、隠したまとまりの非表示を明示する。出す・隠すは`main.js`が各UI部品の`setVisible`で切り替える）。
    * 区切りのセレクタ`.toolbar-group + .toolbar-group`を`.toolbar-group:not([hidden]) ~ .toolbar-group:not([hidden])`に置き換える（宣言`border-left: 1px solid #ccc; margin-left: 8px; padding-left: 8px;`は変えない）。コメントを「出ているまとまりのうち、同じ行でそれより前に出ているまとまりがあるものにだけ付く（左端のまとまりの左・隠したまとまりの所には付かない）。区切りの要素は置かない」に直す。1行目はメニューバーだけなので区切りは付かない。
    * キャンバス移動のときは2行目の中身がすべて`display: none`になるだけで、`.toolbar-row`の高さ（`flex: 1 1 0`）・`.toolbar`の`border-bottom`は変わらない。
* 幅の見積もりのコメント（`/* ツールバーの各行の幅の見積もり（1280px幅）：`）を書き直す。各まとまりの内訳（今のコメントの数値）は残し、次の形にする：
    * 1行目：左右の余白16px＋メニューバー約230px（内訳は今のまま）＝約246px。
    * 2行目（出すまとまりだけを左から詰め、区切り17px（罫線1px＋余白8px×2）は出ているまとまりの間だけ）：選択（いちばん多い）＝16＋スタイル約218＋17＋位置約154＋17＋大きさ約210＋17＋変形約188＋17＋整列・分布284＝約1138px／頂点の選択＝16＋位置約154＋17＋角約106＋17＋分割約68＝約378px／図形を描くツール・スポイト＝16＋スタイル約218＝約234px／キャンバス移動＝16px（まとまりなし）。
    * 結び：どのツールでも1280pxに収まる。幅が足りないときは行ごとに右のまとまりから切れる（`.toolbar-row`の`overflow: hidden`）。スタイルの約218pxの内訳が今のコメントに無ければ、今の1行目の「スタイル約218px」をそのまま使う（新しく測り直さない）。

### 要件4: 今までどおり働くこと（タスク2・3・5）
* **UI部品の`setVisible(visible)`**（7つのUI部品に同じ形で足す）：
    ```js
    setVisible(visible) {
        if (!this.#wired) return;
        const hidden = visible !== true;
        const active = document.activeElement;
        if (hidden && active && this.#groupElement.contains(active)) {
            active.blur();
        }
        if (this.#groupElement.hidden !== hidden) {
            this.#groupElement.hidden = hidden;
        }
    }
    ```
    * 非公開のフィールド`#groupElement`（`@type {HTMLElement|null}`。ルート要素。配線済みのときのみ）を足し、コンストラクタで`this.#wired = true;`にする所の直前に`this.#groupElement = groupElement;`を入れる（要素が欠けて配線しないときは`null`のまま、`setVisible`は何もしない＝今までどおり出たまま）。
    * 隠すとき、まとまりの中にフォーカスがあれば先に`blur()`する。これで、打ち込んで確定していない数値の欄は今までどおり`change`（値が変わっていれば）→`blur`の順で確定・書き戻しされ、色の欄は`blur`で`onColorEditEnd`が呼ばれ、隠れた要素にフォーカスが残ってキー（`KeyboardShortcuts`の手順2・4、`InputTracker`のSpace）が効かなくなることが無い。`blur()`は隠す前に呼ぶ（隠した後は`change`・`blur`が来ない・遅れるブラウザがあるため）。
    * JSDoc：「まとまりを出す・隠す（ルート要素の`hidden`）。判定は持たず、渡された値を当てるだけ（呼ぶ側が決める）。配線されていなければ何もしない。隠すとき、まとまりの中の要素にフォーカスがあれば先に`blur()`する（理由）。`@param {boolean} visible`出すなら`true`（`true`以外は隠す）。`@returns {void}`」。クラスのJSDocに「■ 出す・隠す」の項を足し、同じ趣旨を短く書く。先頭の責務定義（3行以内を保つ）に「まとまりの出す・隠す（`hidden`）」を足す。
    * 7つに同じ数行を置くのは、`palette/`がimportを持たず、オプションバー全体を持つクラスを作らない決まりのため（クラスのJSDocの「■ 出す・隠す」に「同じ形の`setVisible`を各まとまりのUI部品が持つ（`palette/`はimportを持たないため）」と書く）。
* キーの受け付け（`KeyboardShortcuts`・`InputTracker`）は変えないので、隠れたまとまりの操作のキー（反転の`Shift`+`H`・`Shift`+`V`など）は今までどおり働く。
* メニューバー・左のツールバー・右のパネルの列・ステータスバー・`Tab`（`body.float-windows-hidden`。上端の2行には効かない）は触らない。

### 要件5: 自動テスト（タスク1）
`test/core/OptionBarGroupRules.test.js`（新規。`node:test`・`node:assert/strict`だけ。先頭に責務定義、補助関数にJSDoc）。importは`OPTION_BAR_GROUP_KEYS`・`resolveOptionBarGroupVisibility`（`../../js/core/OptionBarGroupRules.js`）・`TOOL_IDS`・`EYEDROPPER_TOOL_ID`・`resolveActiveTool`（`ToolRules.js`）・`OperationMode`（`InputModes.js`）・`SHAPE_TYPES`（`ShapeFactory.js`）。観点：
1. `OPTION_BAR_GROUP_KEYS`は凍結され、並びが`['style', 'position', 'size', 'transform', 'align', 'corner', 'split']`である。
2. 補助関数`expectedVisibleKeys(toolId)`（テスト内の期待の表。`'select'`・`'vertex'`・`'pan'`・`'eyedropper'`と`SHAPE_TYPES`の要素について要件1の表の出すキーの配列を返し、それ以外は`throw`する）を置き、`TOOL_IDS`の全要素について、戻り値のうち値が`true`のキーを`OPTION_BAR_GROUP_KEYS`の順に並べた配列が期待と一致する（図形以外のツールが`TOOL_IDS`に増えて期待が無いときはテストが落ちて分かる）。
3. `SHAPE_TYPES`の全要素について、`style`だけが`true`（`SHAPE_TYPES`から増えても表どおり）。
4. `TOOL_IDS`の全要素について、戻り値は凍結され、`Object.keys`が`OPTION_BAR_GROUP_KEYS`と同じ並びで、値はすべて`boolean`。
5. `null`・`undefined`・`'unknown'`・`OperationMode.CREATE`（`'create'`。ツールの識別子ではない）・`'toString'`・`'__proto__'`は、すべてのキーが`false`。
6. 全操作モード（`Object.values(OperationMode)`）×`SHAPE_TYPES`×`picking`（`false`・`true`）で、`resolveOptionBarGroupVisibility(resolveActiveTool(mode, type, picking))`が要件1の表どおり（`picking`が`true`ならスタイルだけ、選択は5つ、頂点の選択は3つ、キャンバス移動はなし、図形作成はスタイルだけ）。
7. 同じ引数で2回呼ぶと同じ内容（`deepEqual`）。
DOMの出す・隠すの配線（`main.js`・`palette/`）にはテストを置かない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（状態を持たない規則）、`./js/palette/`（オプションバーのまとまりのUI部品）、`./js/main.js`（配線）、`./index.html`（上端の2行のHTML・CSS）、`./test/core/`（規則のテスト）
*   **関連する論理クラス**:
    *   `js/core/OptionBarGroupRules.js`（新規）：`OPTION_BAR_GROUP_KEYS`・typedef`OptionBarGroupVisibility`・`resolveOptionBarGroupVisibility`
    *   `js/core/ToolRules.js`（コメントだけ更新）：`TOOL_IDS`・`EYEDROPPER_TOOL_ID`・`resolveActiveTool`
    *   `js/palette/OptionBarStyleGroup.js`・`OptionBarPositionGroup.js`・`OptionBarSizeGroup.js`・`OptionBarTransformGroup.js`・`OptionBarAlignGroup.js`・`OptionBarCornerGroup.js`・`OptionBarSplitGroup.js`（`setVisible`を足す）
    *   `js/main.js`：`syncToolPalette`・`applyMode`・`applyShapeType`（JSDoc）・新しい`syncOptionBarGroupVisibility`
    *   `test/core/OptionBarGroupRules.test.js`（新規）

### 参照する責務
*   **層の地図**（`PROJECT_ARCHITECTURE.md` 1章）：
    *   `core/`：横断的な処理・状態を持たない規則の関数など。`core/`は`io/`・`edit/`・`palette/`・`wiring/`・`asset/`をimportしない。`core/`内は「規則の関数が別の規則の関数をimportする向き」「`InputModes`をimportする向き」が許される。規則どうしは使われる側が使う側をimportしない一方向。フォルダ・一覧の規則以外の規則がimportするのは`InputModes`の値・`ShapeFactory`か、ほかの規則のファイルだけ。`ShapeFactory`をimportする規則は今`ToolRules`（`SHAPE_TYPES`）と`ItemAttributeRules`（本作業で`OptionBarGroupRules`が加わる）。
    *   `palette/`：自己完結するUI部品（DOM操作専任）。VectorModel・図形データ・選択状態に関与せず、受け取るのは注入された値とコールバックのみ。オプションバーのまとまりごとに1ファイル。`palette/`は何もimportしない。
    *   `main.js`：エディタ本体の入口。`core/`・`palette/`・`wiring/`・`edit/`などをimportする。判定ロジックを持たない（先頭の責務定義：各モジュールのインスタンス化・依存の注入・イベントバインドと、既存モジュールのAPIを決められた順に呼ぶ連携）。
    *   `test/`：`node --test`でのみ実行。`js/`をimportし、中は`js/`の構成に合わせる（`test/core/`）。公開APIだけを通す。テストのためにソースを変えない（`export`の追加・private の公開・処理の切り出しをしない）。DOMに依存する`main.js`の配線にはテストを置かない。
*   **責務の持ち主**（2章）：
    *   画面の配置の値（領域の寸法・幅・高さ） → `index.html`の`:root`・`body`のカスタムプロパティだけ（本作業で`--toolbar-height`は変えず、新しい寸法の値を足さない）。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`関数・`applyMode`・`applyShapeType`だけ（出す・隠すの同期は`syncToolPalette`から呼ぶ新しい`sync*`関数に置く）。
*   **ソースの引き方**（3章）：オプションバーのまとまりの追加の手順 → `index.html`の`.toolbar-group`の直前のCSSのコメント。無い機能・やらないこと：オプションバー全体を配線するクラス。
*   **各ファイルの先頭の責務定義**：
    *   `core/ToolRules.js`：ツールの識別子と、操作モード・図形種別・スポイトの待ち受けから押し込みの表示にするツールを求める規則（状態なし・DOMなし）。
    *   `core/InputModes.js`：入力の状態と操作モードの値の定義だけ（import・DOM・判定なし）。
    *   `core/FocusKeyYieldRules.js`：フォーカスしている要素がキー（Space・ショートカット）をその部品に譲るべきかの判定（本作業では変えない。数値の欄はテキスト入力扱いでショートカットが働かず、色の欄はCtrlなしのショートカットが働かない）。
    *   `palette/OptionBar*Group.js`：各まとまりの表示と操作のコールバックへの通知。判定・選択状態に関与しない。DOM操作専任。importを持たない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章「import・呼び出ししてよい向き」の「`ShapeFactory` を import する規則は `ToolRules`（`SHAPE_TYPES`）と `ItemAttributeRules` で、後者は `ItemTreeRules` も import する。」を、`OptionBarGroupRules`（`SHAPE_TYPES`）を加えた形に直す（例：「`ShapeFactory` を import する規則は `ToolRules`（`SHAPE_TYPES`）・`OptionBarGroupRules`（`SHAPE_TYPES`。`ToolRules` も import する）・`ItemAttributeRules` で、`ItemAttributeRules` は `ItemTreeRules` も import する。」）。
*   2章「責務の持ち主」に1行足す：「オプションバーのまとまりの出す・隠す（今のツール → 出すまとまり） → `js/core/OptionBarGroupRules.js` の `resolveOptionBarGroupVisibility` だけ（`main.js`・`palette/`・`index.html` は照会の結果を当てるだけ）」。`main.js`・`palette/`・`index.html`（初期の`hidden`）のどこにでも書けてしまい、2か所に書くと押し込みと出すまとまりが食い違うため。
*   3章「複数のファイルに書き足す手順」の「オプションバーのまとまりの追加 → `index.html` の `.toolbar-group` の直前の CSS のコメント」は行き先が変わらないので直さない。

## 3. タスクリスト
※ 各タスクは「2. アーキテクチャ設計」の「全タスク共通の作業の決まり」に従う（JSDocの漏れの確認・本RESの4章の記入と`[x]`・開発資料の更新予定への追記・`node --test`の全件合格・画面が開ける状態）。

*   [x] タスク1: 出す・隠すの規則（`core/OptionBarGroupRules`）とテスト
    *   **対象ファイル** :
        *   `./js/core/OptionBarGroupRules.js` :（新規）
        *   `./test/core/OptionBarGroupRules.test.js` :（新規）
        *   `./js/core/ToolRules.js` :（更新。コメントだけ）
    *   **作業内容** :
        *   「要件1」の「規則のファイル」のとおりに`OPTION_BAR_GROUP_KEYS`・typedef`OptionBarGroupVisibility`・`GROUPS_BY_TOOL`・`SHAPE_TOOL_GROUPS`・`resolveOptionBarGroupVisibility`を書く。先頭に責務定義（3行以内。例：「オプションバーのまとまりの一覧（キーと左からの並び）と、今のツールから出すまとまりを求める規則を、状態を持たない関数として提供する。DOMに触れない。」）、置き場所の理由・まとまりを足す手順・ツールを足す手順のコメント、すべての定数・関数・typedefにJSDoc（`@param`・`@returns`）。
        *   「要件5」の観点1〜7のとおりにテストを書く（補助関数にJSDoc）。
        *   `ToolRules.js`は先頭のブロックコメントだけを直す：「本ファイルは`main.js`だけから使われる」を「本ファイルは`main.js`と`OptionBarGroupRules`（`EYEDROPPER_TOOL_ID`）から使われる」趣旨に、「新しいツールの足し方」に「図形以外のツールは`core/OptionBarGroupRules.js`の`GROUPS_BY_TOOL`へ出すまとまりを足す（図形のツールは`SHAPE_TYPES`から自動でスタイルだけ）」を足す。コード・`TOOL_IDS`・`resolveActiveTool`・`test/core/ToolRules.test.js`は変えない。
        *   製品コードの使う側はまだ無い（タスク5で`main.js`が使う）。JSDocの漏れを確かめ、本RESの4章を記入し、開発資料への影響があれば更新予定へ追記する。
*   [x] タスク2: UI部品の出す・隠す（スタイル・位置・大きさ・変形）
    *   **対象ファイル** :
        *   `./js/palette/OptionBarStyleGroup.js` :（更新）
        *   `./js/palette/OptionBarPositionGroup.js` :（更新）
        *   `./js/palette/OptionBarSizeGroup.js` :（更新）
        *   `./js/palette/OptionBarTransformGroup.js` :（更新）
    *   **作業内容** :
        *   「要件4」の「UI部品の`setVisible(visible)`」のとおりに、各ファイルへ`#groupElement`（JSDocの`@type`付き）と`setVisible(visible)`（JSDoc付き。`render`の直後に置く）を足し、コンストラクタの`this.#wired = true;`の直前で`this.#groupElement = groupElement;`を入れる。
        *   各ファイルの先頭の責務定義に「まとまりの出す・隠す（`hidden`）」を足し（3行以内を保つ）、クラスのJSDocに「■ 出す・隠す」の項を足す。`render`・`#wire`・既存のイベントの購読・typedefは変えない。importを足さない。
        *   まだ`setVisible`を呼ぶ側は無い（タスク5で`main.js`が呼ぶ）。JSDocの漏れを確かめ、本RESの4章を記入する。
*   [x] タスク3: UI部品の出す・隠す（整列と分布・角・分割）
    *   **対象ファイル** :
        *   `./js/palette/OptionBarAlignGroup.js` :（更新）
        *   `./js/palette/OptionBarCornerGroup.js` :（更新）
        *   `./js/palette/OptionBarSplitGroup.js` :（更新）
    *   **作業内容** :
        *   タスク2と同じ形で`#groupElement`・`setVisible(visible)`・コンストラクタの代入・責務定義・クラスのJSDocの「■ 出す・隠す」を足す（タスク2で足した`OptionBarPositionGroup.js`の`setVisible`とJSDocの書き方にそろえる）。`OptionBarCornerGroup`は`render`・`renderSegmentSwitch`の後に置く。既存の処理・`blur`の扱い（チェックボックスの`change`後の`blur()`）は変えない。
        *   `OptionBarCornerGroup.js`のクラスのJSDocの「■ まとまりの構成」にある「チェックボックスとラベルは常にDOMに置く（頂点の選択の間だけ現れる作りではない。押せないときは`disabled`）」の行を、「チェックボックスとラベルはまとまりの中では常にDOMに置く（押せないときは`disabled`）。まとまり自体の出す・隠すは`setVisible`による」趣旨に直す（組み替えの後はまとまり全体が頂点の選択の間だけ出るため）。
        *   まだ呼ぶ側は無い。JSDocの漏れを確かめ、本RESの4章を記入する。
*   [x] タスク4: 上端の2行のHTML・CSS（スタイルの移動・隠したまとまり・区切り・幅の見積もり）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
    *   **作業内容** :
        *   「要件2」のとおりに`#option-style-group`とその直前のHTMLのコメントを2行目の先頭へ移す（`<div>`の中身は変えない）。2行目の直前にある「オプションバーのまとまり（1行目のスタイルと、この2行目の…）は、道具・選択によって出し分けたり折りたたんだりしない。まとまりの hidden・display を切り替える処理も、まとまりの開閉のボタンも無い」のHTMLのコメントを、「オプションバーのまとまり（スタイルから分割まで。2行目だけに置く）は、今のツール（左のツールバーの押し込み）で出す・隠すが決まる（`hidden`属性。判定は`core/OptionBarGroupRules.js`、切り替えは各UI部品の`setVisible`、呼ぶのは`main.js`の`syncOptionBarGroupVisibility`）。ここに`hidden`を書かない（起動時の同期で決まる）。選んでいるもので出し分けたり、折りたたんだりはしない。まとまりの開閉のボタンは無い」趣旨に直す。
        *   「要件3」のとおりにCSSの`.toolbar-group[hidden]`を足し、区切りのセレクタとそのコメントを直し、幅の見積もりのコメントを書き直す。
        *   コメントを直す：`.toolbar-row`の直前のコメントの「まとまりをどちらの行へ足すかもindex.htmlで決める」を「1行目はメニューバーだけ、オプションバーのまとまりは2行目に足す」趣旨に、`.toolbar-group`の直前のコメント（まとまりの足し方）を「まとまりを足すときは、index.htmlの2行目に`<div class="toolbar-group">`（左からの並びの位置。`hidden`は書かない）、palette/にそのまとまりのUI部品（`render`と`setVisible`を持つ）、main.jsにそのまとまりの配線のブロックと`syncOptionBarGroupVisibility`への`setVisible`の1行、core/OptionBarGroupRules.jsの`OPTION_BAR_GROUP_KEYS`とツールごとの出すまとまりの表（手順はその表の直前のJSDoc）の4か所を足し、各行の幅の見積もりのコメントを直す」趣旨に、`.menu-backdrop`の直前のコメントの「1行目のスタイルのまとまりより手前」を「オプションバーのまとまりより手前」に直す。
        *   寸法の値（`--toolbar-height`ほか`:root`・`body`のカスタムプロパティ）・メニューバー・左のツールバー以下のHTMLは変えない。この時点では`main.js`がまだ`setVisible`を呼ばないため、2行目に7つのまとまりがすべて出て右端（分割など）が切れるが、起動時のエラーにはならない（タスク5で解消）。JSDoc・コメントの漏れを確かめ、本RESの4章を記入する。
*   [x] タスク5: 出す・隠すの配線（`main.js`）
    *   **対象ファイル** :
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   「要件1」のとおりに、`resolveOptionBarGroupVisibility`のimportを足し、`syncToolPalette`を今のツールを1回求めて押し込みと`syncOptionBarGroupVisibility`の両方へ渡す形に直し（JSDocも直す）、`// 7.17.1.`の配線ブロック（コメントと`syncOptionBarGroupVisibility`。JSDoc付き）を7.17.の`model.onChange(syncOptionBarSplitGroup);`の後、7.18.の前に足す。
        *   コメント・JSDocを直す：`applyMode`・`applyShapeType`のJSDocに出すまとまりも同じツールに合わせる旨、7.7.のブロックのコメントの「まとまりを足すときは、まとまりごとにこのブロックと同じ形のブロックを足す」に「と、7.17.1.の`syncOptionBarGroupVisibility`への1行」を足す、起動時の`applyMode(OperationMode.SELECT)`の直前のコメントの「UIの初期表示（左のツールバーの押し込みの表示）」に「とオプションバーの出すまとまり」を足す。
        *   各まとまりの配線ブロック・`sync*`関数・`model.onChange`の登録・起動時の各`sync*`の呼び出し・`styleEyedropper.onChange(syncToolPalette)`の登録・`selectTool`・`toolActions`は変えない。判定（ツールの識別子・操作モードでの分岐）を書かない。
        *   JSDocの漏れを確かめ、本RESの4章を記入し、開発資料への影響があれば更新予定へ追記する。
*   [x] タスク6: JSDoc・コメントの確かめと全体の確かめ
    *   **対象ファイル** :
        *   タスク1〜5の対象ファイル :（確かめて、漏れ・食い違いがあれば更新）
    *   **作業内容** :
        *   タスク1〜5で足した・変えたクラス・関数・メソッド・定数・typedef・テストの補助関数のJSDocと、新しい`.js`の先頭の責務定義（3行以内）に漏れが無いことを確かめる。
        *   リポジトリ全体（`js/`・`index.html`・`test/`）で次を検索し、今の形と食い違うコメントが対象ファイルに残っていないことを確かめる（対象ファイル以外で見つかったときは直さず懸念事項に書く）：`toolbar-group + .toolbar-group`・`1行目のスタイル`・`出し分けたり`・`hidden・display を切り替える`・``本ファイルは`main.js`だけから使われる``・`頂点の選択の間だけ現れる`・`setVisible`（7つのUI部品と`main.js`の7行がそろっているか）。
        *   出す・隠すの判定が`OptionBarGroupRules.js`の外（`main.js`・`palette/`・`index.html`）に書かれていないこと、`palette/`にimportが無いことを確かめる。`node --test`の全件合格を確かめ、本RESの4章を記入する。
*   [x] タスク7: 開発資料の反映（`PROJECT_ARCHITECTURE.md`）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」の各項目（各タスクで追記されたものを含む）を確かめ、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わる所だけ。今の形だけを書き、Phaseの番号・経緯・ファイルの責務・手順は書かない）。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする（後続タスクが無く、資料の変更によって他タスクの前提が動く危険が無いため）。本RESの4章を記入する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 出す・隠すの規則（`core/OptionBarGroupRules`）とテスト
*   **作業内容** :
    *   `js/core/OptionBarGroupRules.js`を新規作成（LF）。`OPTION_BAR_GROUP_KEYS`・typedef`OptionBarGroupVisibility`・非公開の`GROUPS_BY_TOOL`・`SHAPE_TOOL_GROUPS`・`resolveOptionBarGroupVisibility`。先頭の責務定義2行、置き場所の理由・まとまりを足す手順・ツールを足す手順をJSDocに記述。`toolId`が文字列でないとき（`null`・`undefined`）に`Object.hasOwn`へ渡さないよう`typeof toolId === 'string'`を前置した（結果は設計どおり「どれでもない」）。
    *   `test/core/OptionBarGroupRules.test.js`を新規作成（観点1〜7。補助関数`expectedVisibleKeys`・`visibleKeysOf`にJSDoc）。
    *   `js/core/ToolRules.js`は先頭のブロックコメントだけ更新（使われる側の記述、新しいツールの足し方に`GROUPS_BY_TOOL`の一文）。コードは不変。
    *   `node --test`：tests 4464 / suites 728 / fail 0。

### タスク2: UI部品の出す・隠す（スタイル・位置・大きさ・変形）
*   **作業内容** :
    *   `OptionBarStyleGroup`・`OptionBarPositionGroup`・`OptionBarSizeGroup`・`OptionBarTransformGroup`の4ファイルに、非公開フィールド`#groupElement`、`render`直後の`setVisible(visible)`（JSDoc付き。要件4の形のとおり）、コンストラクタの`this.#groupElement = groupElement;`（`this.#wired = true;`の直前）、クラスのJSDocの「■ 出す・隠す」、先頭の責務定義への「まとまりの出す・隠す（`hidden`）も担う。」を足した。既存の処理・importは不変。行末は各ファイルの今のまま（Styleは作業ツリーがLF、他3つはCRLF）。
    *   `node --test`：tests 4464 / suites 728 / fail 0。

### タスク3: UI部品の出す・隠す（整列と分布・角・分割）
*   **作業内容** :
    *   `OptionBarAlignGroup`・`OptionBarCornerGroup`・`OptionBarSplitGroup`の3ファイルに、タスク2と同じ形で非公開フィールド`#groupElement`、`setVisible(visible)`（JSDoc付き。Alignは`render`の直後、Cornerは`renderSegmentSwitch`の直後、Splitは`render`の直後）、コンストラクタの`this.#groupElement = groupElement;`（`this.#wired = true;`の直前）、クラスのJSDocの「■ 出す・隠す」、先頭の責務定義への「まとまりの出す・隠す（`hidden`）も担う。」を足した。既存の処理・チェックボックスの`change`後の`blur()`・importは不変。
    *   `OptionBarCornerGroup`の「■ まとまりの構成」の行を「チェックボックスとラベルはまとまりの中では常にDOMに置く（押せないときは`disabled`）。まとまり自体の出す・隠すのは`setVisible`による。」に直した。
    *   行末は3ファイルとも今のままCRLF。
    *   `node --test`：tests 4464 / suites 728 / fail 0。

### タスク4: 上端の2行のHTML・CSS（スタイルの移動・隠したまとまり・区切り・幅の見積もり）
*   **作業内容** :
    *   `index.html`のみ変更。`#option-style-group`（中身は不変）と直前のHTMLコメントを2行目の先頭へ移し、1行目は`#menu-bar`だけにした。2行目直前のHTMLコメントを「今のツールで出す・隠すが決まる」趣旨に書き直した。
    *   CSS：`.toolbar-group[hidden] { display: none; }`を追加、区切りのセレクタを`.toolbar-group:not([hidden]) ~ .toolbar-group:not([hidden])`に置換（宣言は不変・コメント更新）。幅の見積もりのコメントを要件3の形に書き直した（スタイル約218pxは今のコメントの値を使用）。
    *   コメント更新：`.toolbar-row`の直前、`.toolbar-group`の直前（まとまりの足し方4か所）、`.menu-backdrop`の直前。
    *   `node --test`：tests 4464 / suites 728 / fail 0。

### タスク5: 出す・隠すの配線（`main.js`）
*   **作業内容** :
    *   `js/main.js`のみ変更（行末はCRLFのまま）。`resolveOptionBarGroupVisibility`のimportを`ToolRules`の直後に足した。
    *   `syncToolPalette`を、今のツールを1回求めて`toolPalette.setActiveTool(activeTool)`と`syncOptionBarGroupVisibility(activeTool)`へ渡す形に直し、JSDocも直した。
    *   `// 7.17.1.`のブロック（コメントとJSDoc付き`syncOptionBarGroupVisibility`。7つの`setVisible`の1行ずつ）を7.17.の`model.onChange(syncOptionBarSplitGroup);`の後、7.18.の前に足した。JSDocに「起動の途中（7.17.1.より前）で`syncToolPalette`を呼ばないこと」を記載。
    *   コメント更新：`applyMode`・`applyShapeType`のJSDoc、7.7.のブロックのコメント（7.17.1.への1行）、起動時の`applyMode`直前のコメント。
    *   ツールの識別子・操作モードによる分岐は書いていない。`node --test`：tests 4464 / suites 728 / fail 0。`node --check js/main.js`も通過。

### タスク6: JSDoc・コメントの確かめと全体の確かめ
*   **作業内容** :
    *   確かめのみ（ファイルの変更なし）。`OptionBarGroupRules.js`・各`palette/OptionBar*Group.js`・`main.js`の新規・変更分のJSDocと先頭の責務定義（3行以内）に漏れ無し。
    *   検索：`toolbar-group + .toolbar-group`・`1行目のスタイル`・`hidden・display を切り替える`・`本ファイルはmain.jsだけから使われる`・`頂点の選択の間だけ現れる`は`js/`・`test/`・`index.html`に残っていない。`出し分けたり`は`index.html`の新しいコメント（出し分けたりしない、の否定の文）に1件のみで、今の形と合っている。
    *   `setVisible`：7つのUI部品に各1つ（定義）と`main.js`の`syncOptionBarGroupVisibility`に7行がそろっている。
    *   出す・隠すの判定（ツールの識別子・操作モードの分岐）は`OptionBarGroupRules.js`だけにあり、`main.js`・`palette/`・`index.html`に無い（`index.html`に出すまとまりの`hidden`無し）。`palette/OptionBar*Group.js`にimport無し。
    *   `node --test`：tests 4464 / suites 728 / pass 4464 / fail 0。

### タスク7: 開発資料の反映（`PROJECT_ARCHITECTURE.md`）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`のみ変更。1章の`ShapeFactory`をimportする規則の文を、`OptionBarGroupRules`（`SHAPE_TYPES`。`ToolRules`もimport）を加えた形に直した。2章「責務の持ち主」に「オプションバーのまとまりの出す・隠す → `resolveOptionBarGroupVisibility`だけ」の1行を足した。3章の手順の行き先は変わらないので直していない。
    *   更新予定への追記項目は無く、計画の3項目をそのまま反映した。

## 5. 懸念事項・要確認ポイント
* **【関係する範囲】の外で読んだもの**（REQ手順1）：
    * `js/core/KeyboardShortcuts.js`の`#handleKeyDown`とそのJSDoc（326〜399行）：入力欄にフォーカスがあるままキーで今のツールが変わり得るか（要件4の「隠れた欄にフォーカスが残る」場面）を確かめるため。数値の欄（テキスト入力扱い）ではショートカットが働かず、色の欄ではCtrlなしのショートカットが働かない（Ctrl付きの貼り付け・すべて選択は選択へ切り替えるが、選択でもスタイルは出る）。
    * `js/core/InputTracker.js`の`mousedown`の購読と`preventDefault`の箇所の検索（行の一覧だけ）：キャンバスの左クリックでフォーカスが欄から外れるかを確かめるため（左クリックは`preventDefault`しない。中ボタンだけする）。
    * `js/edit/StyleEyedropper.js`の`onChange`（登録しても即時に呼ばない）、`js/core/ShapeFactory.js`の`SHAPE_TYPES`の定義、`js/palette/ToolPalette.js`の検索：`syncToolPalette`の呼ばれ方と、規則のimport先を確かめるため。
    * 前のRES（`_log/res/261130_1649_RES_Phase13-02_Menu_Bar.md`）の章立てとタスクの書き方：本RESの書式をそろえるため（内容は前提にしていない）。
* **隠すときの`blur()`と確定**：`setVisible(false)`で中にフォーカスがあれば`blur()`し、数値の欄の`change`（値が変わっていれば）と`blur`で今までどおり確定・書き戻しする設計。プログラムからの`blur()`で`change`が発火することは、テストプレイで確かめてほしい（`node --test`では確かめられない）。
* **確定が新しいツールのもとで走る場面**：`blur()`はツールの切り替え（`inputTracker.setMode`）の後に呼ばれるため、大きさ・変形の欄に打ち込んだまま頂点の選択へ切り替わる場合、確定は頂点の選択のもとで照会され、受け付けられずに書き戻される（入力が反映されない）ことがある。ただしWindowsのChrome・Edgeでは、左のツールバー・メニューのボタンを押した時点（`mousedown`）でフォーカスがボタンへ移り、切り替えの前に今までどおり確定する。キーでの切り替えは数値の欄にフォーカスがある間は働かない。この場面が起こるのは、ボタンを押してもフォーカスが移らないブラウザ（`KeyboardShortcuts`の手順2bのJSDocにある場合）と、キャンバスの中ボタンの押下などフォーカスが欄に残る操作の後だけと見込む。切り替えの前に確定させるには`main.js`が隠れるまとまりを知る必要があり（判定の書き写しになる）、本計画では採らない。
* **起動直後の一瞬**：`index.html`に`hidden`を書かない（判定の二重化を避ける）ため、JSの読み込みが終わるまでの一瞬は2行目に7つのまとまりがすべて出る（右端は切れる）。起動時の`applyMode(OperationMode.SELECT)`で選択の5つになる。左のツールバーの`#tool-select`の`active`のような静的な初期値は置かない。
* **タスク4の終わりの途中の見た目**：タスク4の後、タスク5までは2行目に7つのまとまりが出て、約1346pxで右端（分割など）が切れる。起動時のエラーにはならない。
* **色の欄のピッカーを開いたまま隠れる場合**：色のピッカー（ブラウザの標準のダイアログ）を開いたままツールが変わってスタイルが隠れる場面（Ctrl付きのキーなど）での見た目・確定（`blur`で`onColorEditEnd`）は、テストプレイで確かめてほしい。
* **同じ形の`setVisible`を7つのUI部品に置くこと**：`palette/`はimportを持たず、オプションバー全体を持つクラスを作らない決まりのため、各UI部品に同じ数行を置く（判定ではなく`hidden`の当て方だけ）。
* **起動の途中での`syncToolPalette`**：`syncOptionBarGroupVisibility`は7つのまとまりの`const`を参照するため、7.17.1.より前の起動の途中で`syncToolPalette`・`applyMode`を呼ぶ変更を後から足すとエラーになる（JSDocに書く）。
* **テストプレイの確認項目**（発注者がブラウザで確かめる）：
    1. 起動直後（選択）：1行目はメニューバーだけ、2行目はスタイル・位置・大きさ・変形・整列と分布が左から並び、1280px幅で切れない。先頭のスタイルの左に区切りの線が無い。
    2. `A`（頂点の選択）：位置・角・分割だけが並び、位置の左に区切りが無い。点を選んでいないとき位置・角・分割は押せない見た目。
    3. 図形のツール（ボタン・数字キー）・スポイト（ボタン・`I`）：スタイルだけ。スポイトで取り込んだ後・`Esc`でやめた後は選択の5つ。
    4. `H`（キャンバス移動）：2行目が空で、行の高さ・下の罫線は変わらない。
    5. 貼り付け・すべて選択・選択の反転・キャンバスの切り替え・インポートで選択へ切り替わるとき、左のツールバーの押し込みと同じツールのまとまりが出る。
    6. 選択で大きさの欄に打ち込み、`Enter`を押さずに`A`のボタンを押す：値が確定してから頂点の選択のまとまりに変わる。キャンバスを押す・ほかの欄を押すときも今までどおり確定する。切り替わった後に`Space`のパン・キーのショートカットが効く。
    7. 頂点の選択で反転の`Shift`+`H`・`Shift`+`V`など、隠れたまとまりのキーが今までどおり働く（働く条件は今までどおり）。
    8. メニューを開いたときのプルダウン・覆い、`Tab`での左右のパネルの隠す・出す、ステータスバーが今までどおり。
