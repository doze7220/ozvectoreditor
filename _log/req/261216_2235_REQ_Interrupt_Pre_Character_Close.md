# 作業指示書 REQ: Interrupt : キャラクターエディタの前のInterrupt（2回目）をまとめてクローズする（残っているコメントの直しと通しの確認）
* ルール: `./PROJECT_CONSTITUTION.md`

## 【作業手順（厳守事項）】
本プロンプトは「キャラクターエディタの前のInterrupt（2回目）をまとめてクローズする」のInterruptである。必ず以下の順序で作業を行うこと。

1. ルール（`PROJECT_CONSTITUTION.md`）を熟読・把握すること。
2. 本REQの【関連する責務】を把握すること。作業に必要な責務情報はすべてここに記載されている。開発資料（`PROJECT_ARCHITECTURE.md`）は、記載外の責務を確認する必要が生じた場合にのみ参照すること。
3. 実装対象のコードを読み、【関連する責務】・【実装要件】に**記述されている内容と実コードが矛盾する**場合は、修正に着手せず、相違点を報告して指示を待つこと。記述にない事項の存在は相違とみなさない。
4. 相違がなければ、【実装要件】に従って実装を開始し、修正を実行すること。
5. 修正が完了したら、`node --test`（全件合格）と `node tools/check-rules.js`（終了コード0）を確かめ、Interrupt作業レポートテンプレート（`./_log/TEMPLATE_RES_Interrupt.md`）を元に、作業レポート（`./_log/res/YYMMDD_HHMM_RES_Interrupt_Pre_Character_Close.md`。YYMMDD_HHMMは作業実行時の現在日時）を新規作成して出力すること。
   * テンプレートの項目に従い、「原因と修正方針」「対象ファイル」「詳細作業内容」を正確に記述すること。
   * 「懸念事項・要確認ポイント」に、【テストプレイで確かめること】の項目を書くこと。
6. 開発資料（`PROJECT_ARCHITECTURE.md`）の内容に影響がある場合は、資料本体は修正せず、その旨を作業レポートの『開発資料の更新予定』欄に明記すること（コメントだけの変更なので、該当なしの見込み）。
7. すべての作業が完了したら、チャットにて「実装が完了しました。ビルド・動作確認をお願いします」と報告すること。

## 【実装要件】

### 目的
続けて行った13本のInterruptを閉じる前に、「同じファイルを触るときに直す」として残してきたコメントの食い違いをまとめて片付け、足した操作を発注者が一通り触って確かめる。**変えるのはコメントとテストの題名の文字列だけで、動作は変えない。** 新しい機能・ふるまいの変更はしない。

### 1. ソースのコメントの直し
行番号は2026-12-16時点の目安。文言は、意味が下の表のとおりなら多少違ってよい。

| ファイル | 所 | 今 | 直し方 |
| --- | --- | --- | --- |
| `js/core/GroupSelectionRules.js` | `resolveGroupCandidates` の JSDoc（13行付近） | 「その図形を 足す・外すの修飾キーなしで」 | 余分な半角空白を消し「その図形を足す・外すの修飾キーなしで」にする |
| `js/core/VertexHandleRules.js` | `collectVertexHandles` の `@param mode`（36行付近） | 「操作モード」 | 今働くツール（`OperationMode` の値。`InputTracker.getEffectiveMode()`。`Ctrl` の間は選択と頂点の選択が入れ替わる）であることを書く |
| `js/core/BezierHandleRules.js` | `collectBezierHandles` の `@param mode`（30行付近） | 「操作モード」 | 同上 |
| `js/core/ScaleHandleRules.js` | `collectScaleFrame` の `@param mode`（129行付近） | 「操作モード（`OperationMode`の値）」 | 同上 |
| `js/shapes/PathJoinRules.js` | `buildJoinedPath` の JSDoc（338行付近） | 「…その側のヒゲは長さ0。発注者の決定）」 | 「発注者の決定」だけを消す（決まりの中身は残す） |
| `js/shapes/FreehandRules.js` | 跡が閉じた形にできる状態かを返す関数の JSDoc（29行付近） | 「…だけでは閉じない。発注者の決定）」 | 同上 |
| `js/edit/ShapeStyleEditor.js` | カラーピッカーの記録を確定するメソッドの JSDoc（905行付近） | 「…とする（発注者の決定（2026-12-04））。」 | 「（発注者の決定（2026-12-04））」だけを消す |
| `js/core/SelectionKeepRules.js` | `keepsSelectionOnModeChange` の JSDoc（19・22・23行付近） | 「点のツール」（今は無いツール）と「`P` の仲間の順では、点のツールから一回りして…」「発注者の決定」 | 点のツールの話を消し、頂点の選択のモードから作成モードへは行4で `false`（外す）であることだけを残す。「発注者の決定」も消す |
| `js/core/KeyboardShortcuts.js` | `SHORTCUT_BINDINGS` の JSDoc（178〜179行付近） | 「点を足すのは頂点の選択でのダブルクリック」 | 「点を足すのは、頂点の選択で選んでいる図形の区間を押す」に直す。ほかは変えない |
| `js/edit/CanvasZipRules.js` | 先頭の責務定義の3行目 | 「後のキャラクターエディタの「一式」の書き出しも、ここの `listCanvasZipEntries` を使える。」（先の予定） | この1行を消す |
| `js/core/ReferencePointRules.js` | 先頭の「`core/` の状態を持たない規則に置く理由」 | 使う側に `InputTracker` の図形の本体のドラッグが無い | `InputTracker` が図形の本体のドラッグのスナップ（基準点を刻みに乗せる）でも使うことを足す |
| `js/core/OpacityLayerRenderer.js` | `drawWithOpacity` の JSDoc の「使う所」（24行付近） | `DrawUnitRenderer`・`ThumbnailRenderer` だけ | `core/CanvasManager.js`（選んでいる図形以外をまとめて薄くする）を足す |
| `js/wiring/MenuBarWiring.js` | typedef の `displayState`（30行付近） | 「✓の4項目」 | 数を書かず「`getState()` の照会（「表示」メニューの✓）」の形にする |
| `js/core/SpriteFitRules.js` | 先頭の責務定義の2行目 | 「DOM・Canvasに依存する `wiring/ToolIconWiring` には置かず」 | `ToolIconWiring` を挙げず、使う側（`core/ThumbnailRules`・`io/SpriteRasterizer`）が共有し、`node --test` で確かめられるよう `core/` に置く、という今の理由に直す |
| `index.html` | CSS の `.item-list-add-group, .item-list-compound, .item-list-clip` の直前のコメント（308行付近） | 「下端の3つのボタン…（太さ・余白はブラウザの既定のまま）」 | 2つの一覧の下の帯の5つのボタン（キャンバスの一覧2つ・図形の一覧3つ）であること、枠の太さだけがブラウザの既定で、余白は各クラスの `padding` で決めることに直す。**CSS の宣言は変えない** |

### 2. テストの題名の直し
題名の文字列だけを変え、確かめている中身は変えない。

| ファイル | 今の題名 | 直し方 |
| --- | --- | --- |
| `test/core/SelectionKeepRules.test.js`（38行付近） | 「頂点の選択のモードからは外す（点のツールから一回りしてペンへ戻るときも外れる）」 | 「頂点の選択のモードからは外す」 |
| `test/core/VectorModel.style.test.js`（309行付近） | 「startDraft: 5種類すべての作成途中の図形に…」 | 「startDraft: すべての種類の作成途中の図形に…」（数を書かない） |

### 3. 今回やらないこと
*   動作・見た目の変更。`js/wiring/CursorSpriteWiring.js` の `console.warn` の文、使われなくなった関数・枝（`placeSampledFillGradient`、`PathJoinRules` の `line` の列など）は、コメントではないので触らない。
*   表に挙げていないコメント・題名の直し（「塗れない形」などの古いテスト題名約20か所を含む）。作業中に見つけた食い違いは直さず、RES の懸念事項に書く。
*   テストプレイで見つかった不具合の直し。**ここでは直さず、RES の懸念事項に書いて発注者に報告する**（別のInterruptにする）。
*   `_doc/`・`PROJECT_ARCHITECTURE.md` の変更と、`_log/req/`・`_log/res/` の移動（この作業の後に現場設計セッションが行う）。

## 【テストプレイで確かめること】
この13本で足した操作の通しの確認。1本ずつのテストプレイは済んでいるので、続けて使って引っかかる所が無いかを見る。最初に強制再読み込み（`Ctrl`+`F5`）をすること。

1. **パスの点**：ペン（`1`）で点を3つ以上打って `Esc` で終え、頂点の選択（`A`）に替える。線の途中にマウスを置くと薄い青の短い印が出て、押すとそこに点が入り、押したまま引くと動く。点のダブルクリックで角となめらかが切り替わる。
2. **開いた線の塗り**：1の線は塗りなしで描かれている。選択（`V`）で選んで塗りを付けると、始点と終点を結んだ形の内側が塗られ、結んだ所に線は出ない。
3. **塗りつぶし**：塗りつぶし（`F`）で図形をクリックすると今の塗りになり、`Shift`＋クリックで線、`Alt`＋クリックで塗りを拾う。選んでいる図形は変わらない。
4. **グラデーション**：グラデーション（`G`）で、塗りのある図形の上から引くと、引いた向き・範囲でグラデーションが付き、その図形が選ばれる。引いている間の `Shift` で45°刻みになる。`Ctrl`+`Z` 1回で元に戻る。
5. **カーソル**：選択（`V`）で図形を選び、外枠のハンドルの上で向きの矢印、角の外側で回転の形になる。回している間は回転の形も一緒に回る。図形の上で `Alt` を押した瞬間に複製の形に変わる。
6. **`Ctrl` の入れ替え**：選択（`V`）で図形を選び、マウスをキャンバスに置いたまま `Ctrl` を押すと点が出て、押している間だけ点を動かせる。離すと外枠に戻る。頂点の選択（`A`）ではその逆になる。
7. **`Shift` で足す・外す**：選択・頂点の選択で、`Shift`＋クリックで足す・外す、`Shift`＋範囲選択で足す。選んでいる図形を `Shift` を押しながら引くと、横・縦・斜めにだけ動く。
8. **2つの一覧**：行の高さ・文字・右のアイコンの列が上下の一覧でそろっている。キャンバスの一覧の下のボタンでキャンバスとフォルダを作れ、プロジェクトの行を押して出る一覧の一番下からプロジェクトを作れる。
9. **上端の2行と絵**：メニュー・オプションバーの高さと並びにおかしな所が無い。左のツールバーの「選択」「頂点の選択」に自前の絵が出ている。

## 【関連する責務】
* `js/core/GroupSelectionRules.js` : フォルダを選んでいる状態の規則を計算する（状態なし）。
* `js/core/VertexHandleRules.js`・`js/core/BezierHandleRules.js`・`js/core/ScaleHandleRules.js` : 画面に出す点・ヒゲ・外枠のハンドルを集める規則（状態なし）。`main.js` と `InputTracker` が、元のツール（`getMode()`）ではなく今働くツール（`getEffectiveMode()`）を `mode` に渡す。
* `js/core/SelectionKeepRules.js` : ツールの持ち替えで選択を保つかの規則（状態なし）。点の追加・削除・切り替えの専用のツールは今は無い。
* `js/core/KeyboardShortcuts.js` : キーの割り当ての表 `SHORTCUT_BINDINGS` の持ち主。
* `js/core/ReferencePointRules.js` : 基準点の名前と位置の求め方。使うのは `RotationRules`・`InputTracker`・`TransformInputSettings`・`edit/` の位置と変形の入力の部品。
* `js/core/OpacityLayerRenderer.js` : まとめて薄く描く `drawWithOpacity` の持ち主。呼ぶのは `CanvasManager`・`DrawUnitRenderer`・`ThumbnailRenderer`（`io/CodeExporter.js` の同名の関数は書き出すJSの中の写し）。
* `js/core/SpriteFitRules.js` : スプライトを描画先に収める計算。import するのは `core/ThumbnailRules`・`io/SpriteRasterizer`。
* `js/shapes/PathJoinRules.js`・`js/shapes/FreehandRules.js` : 線の結合の規則・フリーハンドの跡の見分けと組み立て。
* `js/edit/ShapeStyleEditor.js` : 図形の色・太さなどの編集。
* `js/edit/CanvasZipRules.js` : zipに入れるパスの一覧と読み込み結果の分類（状態なし）。
* `js/wiring/MenuBarWiring.js` : メニューバーの部品（`js/palette/MenuBar.js`）への配線。

## 【絶対遵守ルール (Constraints)】
* **変えてよいファイル** : 【実装要件】1・2の表に挙げたファイルと、新しく作る RES だけ。
* **動作を変えない** : `js/`・`index.html` の差分はコメントの行だけ、`test/` の差分は題名の文字列だけにする。終わったら `git diff` で、コメント・題名以外の行が変わっていないことを確かめる。
* **経緯を書かない** : 直したコメントに、Phaseの番号・Interruptの名前・日付・「前は〜だった」「発注者の決定」を書かない。今の形だけを書く。
* **行末を保つ** : 対象のファイルは CRLF と LF が混ざっている（2026-12-16の作業ツリーの実測。CRLF：`GroupSelectionRules`・`VertexHandleRules`・`ScaleHandleRules`・`PathJoinRules`・`SelectionKeepRules`・`KeyboardShortcuts`・`FreehandRules`・`index.html`・`SelectionKeepRules.test.js`。LF：`BezierHandleRules`・`ShapeStyleEditor`・`CanvasZipRules`・`ReferencePointRules`・`OpacityLayerRenderer`・`MenuBarWiring`・`SpriteFitRules`・`VectorModel.style.test.js`）。編集の前に実測し、ファイルごとに今の行末のままにする。1つのファイルの中で混ぜない。

## 【この作業の後に現場設計セッションが行うこと（実装セッションは行わない。発注者の承認用の記録）】
テストプレイのOKの後に、次を行って閉じる。
1. **棚卸し**：13本のRESの懸念事項と `_doc/COWORK_STATUS.md` の2章を見直し、残す・片付いた・破棄の仕分け案を発注者に示して決めてもらう。
2. **`_doc/COWORK_STATUS.md` の2章の古い記述を直す**：
   * 足す・外すが `Ctrl` のままの説明3か所（【Phase02-03】の「ハンドルの上の`Ctrl`+クリック」の項・「押下時の分岐は`Ctrl`・`Alt`で変えない」の項、【Phase15-05】(e)）。
   * 今と合わない数値：`InputTracker.js`（3398行→4223行）・`main.js`（1721行→1771行）・`CanvasPalette.js`（1487行→1516行）の行数、`InputTracker.js` のコメントの行番号。
   * 資料の行末の記述（今の実測は `COWORK_STATUS_CLOSED.md` だけCRLFで、`PROJECT_ARCHITECTURE.md`・`COWORK_STATUS.md`・`PROJECT_MILESTONE.md` はLF）。
   * `js/palette/MenuBar.js` の責務定義が4行という項を消す（今は3行で、憲法の「3行以内」に収まっている）。
   * 本REQで直したコメントの項を消す。ほかにも、この13本で今と合わなくなった記述があれば直す。
3. **`_doc/COWORK_STATUS.md` の1章**：13本の行を、今の形が分かる短い要約にまとめ、詳細を `_doc/COWORK_STATUS_CLOSED.md` へ移す。
4. **REQ・RESの移動**：13組（`261212_2047`〜`261216_2051`）と本REQ・そのRESの計14組を `closed/` へ移す。
5. **`PROJECT_ARCHITECTURE.md` の見直し**：記載基準に照らして見直し、文字数を記録する（今は20,117字。前のクローズの18,547字の1.08倍で、片付けの目安の1.5倍より小さい）。仕様の変更に見える削除は、確定の前に発注者に確かめる。
6. **消さずに残すもの**：エンジンへの連絡票（書き出し形式の版8）が未送付で、エンジンでの表示が未確認であること（文面は `261213_1540_RES_Interrupt_Open_Path_Fill.md` の末尾。移した後の `_log/res/closed/` の場所で書く）と、右の一覧のリード設計の案2つ（行のボタンをカーソルを当てた行と選んでいる行だけに出す・右の列の幅を変えられるようにする。未決定のまま）。
7. **`_doc/PROJECT_MILESTONE.md`**：「キャラクターエディタの前のInterrupt（2回目）」を完了にする。
