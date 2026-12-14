# RES: 作業計画・作業レポート (Interrupt) : グラデーションを引いて置く（グラデーションのツールで図形の上を引くと、その図形を選んでグラデーションを置く）
* 参照元REQ: `./_log/req/261214_2011_REQ_Interrupt_Gradient_Drag_Place.md`

## 1. 作業目的
Graphite のグラデーションのツールを手本に、グラデーションのツール（`G`）で図形の上を引くだけで、その図形にグラデーションを引いた向き・範囲で置けるようにする（先に選択のツールで選んでおかなくてよい）。
*   図形の上（押した所の `#classifyPoint` の本体の当たり。ホバーの強調・クリックで選ばれる図形と同じ）から引くと、閾値を超えた時点でその図形1つだけを選び、今の引き直しと同じ記録（`beginGradientDrag` → `beginEdit`）でその図形にグラデーションを置く。離すとその図形が選ばれたままハンドルが出る。
*   単色・塗りなし（`fillColor` が `null`。塗りOFFでグラデーションの値を残している図形を含む）の図形には、今の塗りが覚えているグラデーション（`fillGradientTemplate`。塗りの有無が「なし」でも）の種類と2色を付ける。覚えていなければ今のまま。すでにグラデーションの図形は種類と2色を残す（今のまま）。図形の無い所から引いて今の選択を引き直すときも同じ決まりで色を付ける。
*   置けないとき（反映先の塗りの図形が無い）は選択も変えず何もしない。中断（`Esc`・blur・ツールの切り替え）ではグラデーションと選択を押す前のとおりに戻す。
*   ハンドルを引く操作・クリックだけのとき・図形の無い所から引いたときのふるまい、今の塗り、作業データ・書き出し（`js/io/`）は変えない。

## 2. アーキテクチャ設計
### 要件1・3: 図形の上を引いて置く・どの図形に置くか
*   **押下（`InputTracker.handleMouseDown` のグラデーションの枝）**：今のハンドルの当たり（`#findGradientHandle` と同じ `hitTestGradientHandle`）に加え、押した所の `#classifyPoint(point).bodyId` を求め、`PressActionRules.resolveGradientPressAction(handle, bodyId)` へ渡す。
    *   規則の表（`resolveGradientPressAction` を広げる）：
        *   ハンドルあり（`'start'`・`'end'`） → `{ type: 'dragGradientHandle', handle }`（今のまま。`bodyId` は見ない＝ハンドルは図形より先に当たる）。
        *   ハンドルなし・`bodyId` が空でない文字列 → `{ type: 'redrawGradient', targetId: bodyId }`（その図形に置く）。
        *   ハンドルなし・`bodyId` が `null`・省略など → `{ type: 'redrawGradient', targetId: null }`（今の選択を引き直す。今のまま）。
    *   第2引数は省略できる（省略・`null` は `targetId: null`）。JSDoc の「図形の上と何も無い所を分けない理由（反映先は押した図形ではなく今の選択）」は、新しい表の理由（置く先は押した時点の当たりで決め、閾値以内で離したときの選択は離した後の click が受け持つ）へ書き換える。
    *   `#beginGradientDrag` は `#gradientDrag` に `targetId`（`action.targetId ?? null`。ハンドルを引くときは `null`）と `selectionBefore: null`（閾値を超えた時点で選択を変えたときだけ、押す前の選択を控える）を足して控える。押した時点では選択を変えない。
*   **閾値を超えた時点（`#onLeftDragStart`）**：グラデーションの2つの状態のとき、今の `this.#inputAssist.beginGradientDrag()` の呼び出しを、新しい非公開メソッド `#startGradientDrag(drag)`（真偽を返す）へ置き換える。`drag.active` にその結果を入れ、真のときだけ今のとおり `beginEdit()`・`#isEditOpen` を立てる（`beginEdit` は選択を変えた後なので、履歴のスナップショットの「前の状態」の選択は置いた図形になる）。`#startGradientDrag` の手順：
    1.  `drag.targetId` が `null`（ハンドルを引く・何も無い所から引く）なら、今のとおり `this.#inputAssist.beginGradientDrag()` の結果を返す（選択は変えない）。
    2.  注入された新しい補助 `canPlaceGradient(targetId)` が偽なら `false` を返す（選択も変えず何もしない。以後の追従・離す・中断も今の `active` 偽のまま何もしない。離した後の click は閾値を超えたので抑止される）。
    3.  押す前の選択 `{ ids: model.getSelectedIds(), groupIds: model.getSelectedGroupIds() }` を求め、`SelectionRules` の新しい関数 `resolveGradientPlaceSelection(ids, targetId)` の結果が `null` でなければ、`drag.selectionBefore` に控えてから `#applySelectionChange(change, false)`（`setSelectionByUser`。クリックで選ぶときと同じ口。`Ctrl` は足し引きに使わないので `additive` は常に偽）で選択をその図形1つだけにする。
    4.  `this.#inputAssist.beginGradientDrag()` を呼ぶ（反映先は今の `#styleTargets()`＝変えた後の選択。控えの色 `getPanelView().fill.color` も変えた後の選択で求まるので、「図形を選んで塗りの設定で線形を押したときと同じ2色」になる）。真なら `true` を返す。偽なら（手順2で確かめているので通常は起きない。防御）`#restoreGradientSelection(drag)` で選択を戻して `false` を返す。
*   **選択の変え方の規則（`SelectionRules.resolveGradientPlaceSelection(selectedIds, targetId)`）**：`selectedIds` がちょうど `[targetId]` なら `null`（選択は変わらない）、それ以外は `{ type: 'set', ids: [targetId] }`（ほかに選んでいた図形は外れる）。引数を書き換えず新しい配列を返す。`SelectionChange` の形をそのまま使う。
*   **置けるかの照会（`ShapeStyleEditor.canPlaceGradient(shapeId)`）**：`#resolveToolTargets(shapeId)`（`model.getEditableShapes()` の図形を `resolveStyleTargets` で読み替える。塗りつぶしツールと同じ）が `null` でなく、塗りの反映先 `fillShapes` が1つ以上なら真。図形・選択・今の塗り・記録を変えない純粋な照会（`#finishColorEdit` も呼ばない）。押した図形は変えられる図形（`#classifyPoint` は `getEditableShapes` で当たる）なので、選んだ後の `#styleTargets()` と同じ反映先になる（複合パスの中なら一番下の図形。一番下が変えられない複合パスは空＝置けない。それ以外の図形は開いた線も含めて塗りの反映先に入る＝`resolveStyleTargets` の塗りの対象は `isFillable()` が真のもので、今はすべての図形が真。塗りの反映先は `CompoundPathRules` の外で決め直さない）。
*   **選択の変更を `InputTracker` が直接行う理由**：クリック・範囲選択の選択の反映（`#applySelectionChange` → `model.setSelectionByUser`）はすでに `InputTracker` が受け持ち、中断で戻すための押す前の選択も `#gradientDrag` の寿命（押下〜離す・中断）と同じなので、`InputTracker` が控えて戻すのが自然である。補助に任せると `ShapeStyleEditor`（スタイルの編集。選択を変えない）か `main.js`（判定を持たない）に選択の手順が入り、責務を外れる。どの選択にするかは規則（`SelectionRules`）、置けるかは `ShapeStyleEditor` の照会が決め、`InputTracker` は結果を渡すだけにする。
*   **中断（`#onLeftDragCancel` → `#endGradientDragIfActive(true)`）**：今のとおり `#gradientDrag` を先に `null` にして注入の `endGradientDrag(true)` で引き始めの値へ戻した後、`restore` が真なら `#restoreGradientSelection(drag)` で選択を押す前へ戻す。`#restoreGradientSelection(drag)`：`drag.selectionBefore` が `null` なら何もしない。あれば `model.setSelection(ids, { groupIds, keepsCollapsed: true })`（取り消しの復元 `SnapshotAdapter.restore` と同じ口と戻し方。選択の変更を履歴に積まない今の決まりのまま）で戻し、控えを `null` にする。続く `#finishLeftDrag` の `commitEdit()` は作業データが前後で同じなので記録されない。閾値以内の中断は選択を変えていない（`active` 偽）ので何もしない。離す（`#endGradientDragIfActive(false)`）では選択を戻さない（置いた図形が選ばれたまま）。
*   **ホバー・クリック・カーソル**：変えない（ホバー・クリックはすでに `#classifyPoint` の図形。置く先と同じ決め方）。

### 要件2: 付ける色
*   **値の求め方（`FillGradientRules.planFillGradientRedraw` を広げる）**：第7引数 `template`（`FillGradientTemplate|null|undefined`。省略は `null`＝今のふるまい）を足す。
    *   `start` と `end` が同じ点なら `null`（今のまま）。
    *   `template` があり、図形が単色・塗りなし（`currentGradient` が `null`・`undefined`、または `currentColor === null`）なら、`{ gradient: createRoundFillGradient(template.type, [{offset: 0, color: template.startColor}, {offset: 1, color: template.endColor}], start, end, axis), color: template.startColor }`（引いた向き・範囲の真円・傾きなし。`fillColor` は始まりの色＝塗りをONにする）。`bounds`・`fallbackColor` は使わない。
    *   それ以外は今のまま（グラデーションの図形は種類と2色を残し、塗りOFFなら `color` に始まりの色。単色の図形は `planFillTypeChange(currentColor, null, 'linear', bounds, fallbackColor)` の2色の線形）。
    *   真円・傾きなしの値は今の非公開の `createRoundFillGradient` で作り、写さない。
*   **今の塗りの読み出し（`ShapeStyleEditor`）**：`beginGradientDrag` が開始時の `this.#model.getNewShapeStyle().fillGradientTemplate` を記録（typedef `GradientDragSession` に `template` を足す）に控え、`previewGradientRedraw` が `planFillGradientRedraw(…, session.fallbackColor, session.template)` で渡す。図形の上から引いたとき・何も無い所から今の選択を引き直したときの両方に効く。ハンドルを引く操作（`planFillGradientHandleMove`）には渡さない。今の塗りは変えない（今のまま）。

### 要件4: 変えないこと
*   ハンドルを引く操作（`dragGradientHandle`・`planFillGradientHandleMove`・`getGradientHandleView`）、クリックだけのとき（`handleClick` のグラデーションの枝）、何も無い所から引いたとき（`targetId: null`。選択は変えず今の選択を引き直す）、塗りつぶしツール・選択・頂点の選択・図形のツール・下絵のツール、`HistoryManager`、`VectorModel` の公開メソッド（`setSelectionByUser` の JSDoc の呼び出し元の記述だけ、新しい呼び出し元を足して直す）、`js/io/`・作業データの版・書き出し形式の版は変えない。
*   新しい import は無い（`InputTracker` は `SelectionRules`・`PressActionRules` をすでに import している。`ShapeStyleEditor`・`FillGradientRules` の import も変わらない）。`tools/check-rules.js` の import の向きの表に影響しない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（押下の判定表・選択の規則・入力の解釈。`VectorModel.js` は `setSelectionByUser` の JSDoc の呼び出し元の記述だけ）、`./js/edit/`（グラデーションの値の規則・スタイルの編集）、`./js/main.js`（補助の注入）、`./test/core/`・`./test/edit/`（規則・編集のテスト）
*   **関連する論理クラス**: `PressActionRules`（`resolveGradientPressAction`）、`SelectionRules`（新しい `resolveGradientPlaceSelection`）、`InputTracker`（グラデーションのモードの押下・閾値超過・中断。typedef `InputAssist` の新しい項目 `canPlaceGradient`）、`ShapeStyleEditor`（新しい `canPlaceGradient`、`beginGradientDrag`・`previewGradientRedraw`、typedef `GradientDragSession`）、`FillGradientRules`（`planFillGradientRedraw`）、`main.js`（注入）、`VectorModel`（`setSelectionByUser` の JSDoc の呼び出し元の記述だけ。公開メソッドの形は変えない）

### 参照する責務
（各行は資料・ソースの字句の抜粋。「…」は省いた所。計画側の読み取りは「（本計画での当てはめ）」の行に分ける）
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `js/core/`：横断的な処理（入力→状態→描画の複数層にまたがるもの）・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品
        *   （import してよい向きの表）`js/core/       -> js/core/`、`js/core/       -> js/shapes/  出元だけ: ShapeFactory` ほか。`js/core/` から `js/edit/` への行は無い。
        *   （本計画での当てはめ）`core/` は `edit/` を import できないので、`InputTracker` は `ShapeStyleEditor` を `main.js` の注入（`InputAssist`）を通してだけ呼ぶ。
    *   `js/edit/`：io/・core/ の機能を組み合わせて図形一式を扱う手順。DOM・図形種別の分岐・図形固有のプロパティ名（例外は StylePanelRules・ShapeStyleEditor。共通プロパティのスタイル7つ（線の色・太さ・線の位置・線の端・線の角・塗りの色・塗りのグラデーション）を読む）・図形のid形式・操作モードを知らず、InputTracker に依存しない。状態を持つ依存（VectorModel・HistoryManager・CanvasStorage など）と操作モードに依存する判定・処理は注入で受け取る（実体は main.js が与える）。core/ から使うのは規則のファイルだけ
    *   `js/main.js`：エディタ本体の入口スクリプト
        *   （REQ の制約）`main.js` は判定を持たない。
    *   `test/`：自動テスト（node --test でのみ実行。js/ を import し、index.html・js/からは参照しない）。中はjs/の構成に合わせる
        *   （同3章「ソースの引き方」の自動テスト）DOM・Canvas・`indexedDB` に依存する `js/main.js`・…・`js/core/InputTracker.js`・… にはテストを置かない（…）。その見た目・操作・配線は `node --test` で確かめられず、発注者のテストプレイで確かめる。／**テストのためにソースを変えない**：`export` の追加・private の公開・処理の切り出し・DOM からの切り離しをしない。
*   **責務の持ち主（同2章）**：
    *   履歴の積み方 → `js/core/HistoryManager.js` の `beginEdit`・`commitEdit` だけ
        *   （本計画での当てはめ）`HistoryManager` は変えない。
    *   グラデーションの値の決まり（種類・色の並び・座標の持ち方・受理）と変形に合わせて動かす計算 → `js/shapes/FillGradient.js` だけ
        *   （本計画での当てはめ）本計画では変えない。`FillGradientRules` は値の形の写しを使う（`FillGradientRules` の先頭の責務の続きの箇条「値の形は `shapes/FillGradient.js` に合わせる写し」）。
    *   グラデーションの初めの向き・範囲の求め方と、キャンバスの上でハンドルを引く・引き直すときの値の求め方（ハンドルの位置・形を保つ当て方・真円の作り方） → `js/edit/FillGradientRules.js` だけ
        *   （本計画での当てはめ）引き直しで単色・塗りなしの図形に今の塗りのグラデーションを付ける値もここで求め、`ShapeStyleEditor` は今の塗りを読んで渡すだけ。
    *   再描画・UI同期のきっかけ → `js/main.js` の `renderCurrentState` と各 `sync*` 関数・`applyMode`・`applyShapeType` だけ（例外：`js/wiring/` の配線のうち表示を同期するものは、担当の表示を同期する購読を持つ）
        *   （本計画での当てはめ）本計画では変えない。選択の変更・図形の変更の通知は今の `model.onChange` の経路のまま。
*   **関連ファイルの先頭の責務定義（抜粋）**：
    *   `js/core/PressActionRules.js`（2〜4行）：選択・頂点の選択（区間を押して点を入れるを含む）・グラデーションのモードと、図形作成のモードのペンの押下で、何の操作を始めるかを当たり分類の結果から決める判定表を、状態を持たない関数として提供する。／外枠のハンドルは第3引数、回転の範囲は第4引数、頂点の選択のヒゲの先は第4引数、区間を押して点を入れる照会は第6引数で受ける。引数を書き換えない。／何もimportしない。DOMなし。
    *   `js/core/SelectionRules.js`（2〜4行。すでに3行）：図形と頂点の、クリック・範囲選択の次の選択と、図形の選択の反転の結果を、状態を持たない関数として提供する。／引数を書き換えず新しい配列を返す。importなし・DOMなし。／`InputTracker`（クリック・範囲選択）・`main.js`（選択の反転）・`ListSelectionRules`（一覧のクリック）の複数から使うので独立したファイルに置き、規則を`node --test`で確かめる。
    *   `js/core/GradientToolRules.js`：グラデーションのツールのハンドルの当たり・引いている点の位置（`Shift`の向きの限定とスナップの当て方）・引き直しの線の両端・ハンドルを描くかを、状態を持たない関数として提供する。／importは`InputModes`・`MoveDirectionRules`・`UnitSnapRules`のみ。DOMなし。グラデーションの値は知らず、渡された位置だけを読む。
        *   （本計画での当てはめ）本計画では変えない。`Shift` の45°刻みとスナップは今の `resolveGradientRedrawLine` のまま。
    *   `js/core/PointHitRules.js`：選択・頂点の選択のモード、ペンの`Alt`の入口、塗りつぶしツールの当たり分類の規則（ある点が頂点のハンドル・図形の本体・空白のどれに当たるか。…）を、図形の公開メソッドと選択中かの照会だけで判定する、状態を持たない関数として提供する。
        *   （本計画での当てはめ）本計画では変えない（`classifyPointHit`）。置く先は `InputTracker.#classifyPoint` の結果の `bodyId` を使い、同じ計算を別に書かない。
    *   `js/core/CompoundPathRules.js`：複合パスのフォルダの規則（…・スタイルの反映先への読み替え）。
        *   （本計画での当てはめ）本計画では変えない（反映先の読み替えは `resolveStyleTargets`）。
    *   `js/core/InputTracker.js`：ユーザー入力（…選択・範囲選択・…）の解釈とModel・ビュー変換への反映（修飾キーの読み取りは、…グラデーションのドラッグでShift・Ctrlを規則の関数へ渡すこと、…にだけ使う。…）、…編集操作の開始・確定の通知（注入された記録先へ）、…を担う。グラデーションのモードのホバー・クリックの選択・ハンドルの当たりは注入された位置を規則へ渡すだけ。
        *   （クラスの JSDoc）押下で何を始めるかはPressActionRules.resolveGradientPressActionが決め、…／（選択の次の状態の決定はSelectionRules、押下時の分岐はPressActionRulesへ渡す）／入力の解釈の外へ委ねる補助（InputAssist。…）も注入される。／…注入されたpreviewGradientHandle・previewGradientRedrawへ渡すだけ（グラデーションの値の組み立ては知らない）。
        *   （本計画での当てはめ）置く先の当たり・押下の判定・置くときの次の選択は規則の関数へ、置けるかの照会・グラデーションの値は注入された補助へ渡すだけで、図形のスタイルは読まない。
    *   `js/edit/FillGradientRules.js`：塗りの種類の受理、値からの種類・色の読み出し、初めの向き・範囲、種類の切り替え・色の差し替え・スポイトの置き直し、／今の塗りのグラデーション（種類と2色）の値、キャンバスの上でハンドルを引く・引き直すときに当てる値の規則を担う。／状態を持たずDOMに触れない。
        *   （先頭の責務の続きの「グラデーションの規則」の箇条）図形のプロパティ名（`fillColor`・`fillGradient` など）を知らない。…／import は `./ColorRules.js` の `normalizeHexColor`・`toTransparentHexColor` だけ。
    *   `js/edit/ShapeStyleEditor.js`：オプションバーでの変更・スタイルをまとめて当てる入口（`D`・スポイト）・塗りつぶしツールのクリック（塗る・線を変える・拾う）を、反映先の図形（複合パスの中は一番下の図形へ）と直前に使った値（今の塗りのグラデーションを含む）へ反映する編集操作と、／描き終えた図形へ今の塗りのグラデーションを置く手順、カラーピッカーの開いた記録（映す・確定・取り消し）、オプションバーが覚えている色の保持、／キャンバスの上でグラデーションの向き・範囲を引く間の記録を担う。DOMに触れない。
        *   （クラスの JSDoc の依存の制約）`model`（`getShapes`・`getEditableShapes`・`getEditableSelectedShapes`・`getCompoundPaths`・`getNewShapeStyle`・`updateNewShapeStyle`・`updateShapeStyles`だけを使う）
        *   （本計画での当てはめ）`model` の選択の口を使わないので、`ShapeStyleEditor` は選択を変えない（選択を変えるのは `InputTracker`）。
*   **REQ の制約（要約）**：`InputTracker` は押下・追従・離す・中断を受けて規則・注入された補助へ渡すだけ（判定は規則の関数へ）。`main.js` は判定を持たない。`edit/` は操作モードと図形種別を知らない。`VectorModel` の公開メソッドの形を変える必要が出たら作業を止めて懸念事項に書く（今ある選択の口を使うのはよい）。`HistoryManager` は変えない。選択の変更を履歴に積まない今の決まりは変えない。各タスクの後に `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）が通ること。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし。
    *   新しいフォルダ・import の向きは無い（使う規則はすでに import 済み）。
    *   2章の `js/edit/FillGradientRules.js` の行（「…引き直すときの値の求め方…」）は、引き直しの値に今の塗りのグラデーションを使うことを含めてすでに同じ持ち主を指しており、持ち主の追加・移動ではない（今の塗りのグラデーションの当て方の中身は `planFillGradientRedraw` の JSDoc に書く）。よって固定タスク（開発資料への反映）は置かない。
*   （各タスクの実行時に影響が判明した場合は、この欄へ追記する）

## 3. タスクリスト
*   [x] タスク1: 引き直しで単色・塗りなしの図形に今の塗りのグラデーションを付ける値を求める（`FillGradientRules.planFillGradientRedraw`）
    *   **監査** : あり（値の規則の変更）
    *   **対象ファイル** :
        *   `./js/edit/FillGradientRules.js` :（更新）
        *   `./test/edit/FillGradientRules.handles.test.js` :（更新）
    *   **作業内容** :
        *   `planFillGradientRedraw` に第7引数 `template`（`FillGradientTemplate|null|undefined`。既定 `null`）を足し、2章「要件2」の表のとおりに求める（`template` があり単色・塗りなし（`currentGradient` が `null`・`undefined` か `currentColor === null`）なら、その種類と2色を `createRoundFillGradient` で引いた向き・範囲に置き、`color` は `template.startColor`。それ以外は今のまま）。
        *   `planFillGradientRedraw` の JSDoc（表・`@param template`・`bounds`・`fallbackColor` を使う場合）と、ファイル先頭の「グラデーションの規則」の箇条（今の塗りのグラデーションの値の置き方の項）を直す。
        *   テストを足す：今の塗りのグラデーションがあるとき、単色の図形・塗りなしの図形（`null, null`）・塗りOFFでグラデーションを残す図形（`null, g`）が今の塗りの種類（線形・円形）と2色・引いた向き・範囲になり `color` が始まりの色になること、塗りONのグラデーションの図形は種類と2色を残すこと（今と同じ）、`template` 省略・`null` は今の結果と同じこと、長さ0は `null`、引数を書き換えないこと。
        *   JSDoc の記載漏れがないことを確かめ、本RESの「4. 詳細作業内容」を記入する。開発資料に影響が出る場合は資料を直さず『開発資料の更新予定』へ追記する。
*   [x] タスク2: 引く間の記録に今の塗りのグラデーションを控え、置けるかの照会を足す（`ShapeStyleEditor`）
    *   **監査** : あり（編集操作の記録の変更・新しい照会）
    *   **対象ファイル** :
        *   `./js/edit/ShapeStyleEditor.js` :（更新）
        *   `./test/edit/ShapeStyleEditor.gradientDrag.test.js` :（更新）
    *   **作業内容** :
        *   typedef `GradientDragSession` に `template`（開始時の今の塗りのグラデーション `getNewShapeStyle().fillGradientTemplate`。`null` は単色）を足し、`beginGradientDrag` で控え、`previewGradientRedraw` で `planFillGradientRedraw` の第7引数に渡す（タスク1の口）。今の塗りは変えない。
        *   公開メソッド `canPlaceGradient(shapeId)` を足す（2章「要件1・3」の置けるかの照会。`#resolveToolTargets(shapeId)` が `null` でなく `fillShapes` が1つ以上なら真。図形・選択・今の塗り・記録・カラーピッカーの記録を変えない）。JSDoc に「`InputTracker` が図形の上から引いて閾値を超えた時点で、選択を変える前に呼ぶ」「真なら、その図形1つを選んだ後の `beginGradientDrag` の反映先が空でない（同じ読み替え）」ことを書く。
        *   クラスの JSDoc（反映先の例外の段落に `canPlaceGradient` を足す、キャンバスの上でグラデーションを引く間の記録の段落に「引き直しの単色・塗りなしの図形には開始時の今の塗りのグラデーションを渡す（値は `FillGradientRules`）」を足す）と、`beginGradientDrag`・`previewGradientRedraw` の JSDoc を直す。
        *   テストを足す：今の塗りがグラデーション（`updateNewShapeStyle({ fillGradientTemplate: …, fillColor: …, fillEnabled: … })`）のとき、選んだ単色の図形・塗りなしの図形を引き直すと今の塗りの種類と2色になり `fillColor` が始まりの色になること、今の塗りの「なし」でも使うこと、すでにグラデーションの図形は種類と2色を残すこと、今の塗りが変わらないこと、中断（`endGradientDrag(true)`）で元に戻ること。`canPlaceGradient`：変えられる図形は真、無いid・ロック・隠れた図形は偽、複合パスの中の図形は真で一番下がロックされた複合パスの中は偽、呼んでも図形・選択・今の塗り・履歴が変わらないこと。
        *   JSDoc の記載漏れがないことを確かめ、本RESの「4. 詳細作業内容」を記入する。開発資料に影響が出る場合は『開発資料の更新予定』へ追記する。
*   [x] タスク3: 押下の判定表に置く先の図形を足し、置くときの選択の変え方の規則を足す（`PressActionRules`・`SelectionRules`）
    *   **監査** : あり（判定表の変更・新しい規則）
    *   **対象ファイル** :
        *   `./js/core/PressActionRules.js` :（更新）
        *   `./js/core/SelectionRules.js` :（更新）
        *   `./test/core/PressActionRules.test.js` :（更新）
        *   `./test/core/SelectionRules.test.js` :（更新）
    *   **作業内容** :
        *   `resolveGradientPressAction(gradientHandle, bodyId = null)` へ広げ、typedef `GradientPressAction` の `redrawGradient` に `targetId`（`string|null`）を足す（2章「要件1・3」の表）。JSDoc の「図形の上と何も無い所を分けない理由」を新しい表の理由へ書き換え、`bodyId` は `InputTracker.#classifyPoint` の本体の当たり（押下の時点の選択で求めたもの）であること・ハンドルの当たりより後であること・閾値以内で離したときの選択は離した後の click が受け持つことを書く。ファイル先頭の責務定義に第2引数の言及（グラデーションのモードの置く先の図形は第2引数で受ける）を足す。責務定義はすでに3行（`js/core/PressActionRules.js:2-4`）なので、行を増やさず既存の行（引数の並びを挙げる2行目など）に詰めて3行以内に収める。
        *   `SelectionRules` に `resolveGradientPlaceSelection(selectedIds, targetId)` を足す（2章の表。`selectedIds` がちょうど `[targetId]` なら `null`、それ以外は `{ type: 'set', ids: [targetId] }`。引数を書き換えない）。JSDoc に「グラデーションのツールで図形の上から引いて閾値を超えた時点の選択（`Ctrl` で足し引きしない）」と使う側（`InputTracker`）を書く。ファイル先頭の責務定義に「グラデーションを引いて置くときの次の選択」を足し、使う側の列挙（4行目）に `InputTracker` のグラデーションを引いて置く使い方が入るようにする。責務定義はすでに3行（`js/core/SelectionRules.js:2-4`）なので、既存の文を詰めて（例：2行目の「引数を書き換えず新しい配列を返す。importなし・DOMなし。」を1行目の末尾へ寄せる、4行目の言い回しを短くする）、足した後も3行以内に収める。意味の変わる削り方はしない。
        *   テストを直す・足す：`resolveGradientPressAction` の既存の期待値を `targetId: null` 入りへ直し、ハンドルがあれば `bodyId` があっても `dragGradientHandle`、ハンドルなし・`bodyId` ありで `targetId` がそのid、`bodyId` が `null`・省略で `targetId: null`、毎回新しいオブジェクト。`resolveGradientPlaceSelection`：ほかを選んでいる・何も選んでいない・その図形を含む複数を選んでいるときは `set [targetId]`、ちょうどその図形だけなら `null`、引数を書き換えないこと。
        *   `InputTracker` の今の呼び出し `resolveGradientPressAction(handle)` は第2引数の省略（`targetId: null`＝今のふるまい）のまま動くので、本タスクでは `InputTracker` を変えない。
        *   JSDoc の記載漏れがないことを確かめ、本RESの「4. 詳細作業内容」を記入する。開発資料に影響が出る場合は『開発資料の更新予定』へ追記する。
*   [x] タスク4: グラデーションのツールで図形の上を引くと、その図形を選んで置き、中断で選択を戻す（`InputTracker`・`main.js`）
    *   **監査** : あり（入力の手順の変更・ファイルをまたぐ注入の追加）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
        *   `./js/main.js` :（更新）
        *   `./js/core/VectorModel.js` :（更新。`setSelectionByUser` の JSDoc の呼び出し元の記述だけ。公開メソッドの形・処理は変えない）
    *   **作業内容** :
        *   typedef `InputAssist` に `canPlaceGradient`（`(shapeId: string) => boolean`。図形の上から引いて閾値を超えた時点で、選択を変える前に1回呼ぶ純粋な照会。既定は常に `false`）を足し、`NO_INPUT_ASSIST` の既定・コンストラクタの関数でなければ既定へ置き換える正規化・項目の一覧（クラスの JSDoc とコンストラクタの JSDoc の2か所）へ足す。
        *   `handleMouseDown` のグラデーションの枝で、`#classifyPoint(point).bodyId` を `resolveGradientPressAction` の第2引数に渡す。`#beginGradientDrag` で `#gradientDrag` に `targetId`・`selectionBefore: null` を控える（`#gradientDrag` の JSDoc・型を直す）。
        *   `#onLeftDragStart` のグラデーションの部分を `#startGradientDrag(drag)` の呼び出しに置き換え、`#startGradientDrag` と `#restoreGradientSelection(drag)` を足す（2章「要件1・3」の手順1〜4と中断の戻し方）。`#endGradientDragIfActive(restore)` で、注入の `endGradientDrag(restore)` の後、`restore` が真なら `#restoreGradientSelection` を呼ぶ（`#gradientDrag` を先に `null` にする今の順は保ち、控えはローカル変数で持つ）。
        *   JSDoc を直す：クラスの JSDoc のグラデーションのモードの段落（引き直しの置く先・選択・中断で選択を戻す・取り消しで選択は置いた図形のまま）、`handleMouseDown` の (5a')、`#beginGradientDrag`・`#onLeftDragStart`・`#onLeftDragCancel`・`#endGradientDragIfActive`、`setMode`・`cancelDraftOrClearSelection` の (1) のうちグラデーションのドラッグの中断の記述（グラデーションと選択を押す前へ戻す）。
        *   `main.js` の `InputTracker` へ注入する補助に `canPlaceGradient: (shapeId) => shapeStyleEditor.canPlaceGradient(shapeId),` を足し、直前のコメントの「次の5つ」を「次の6つ」へ直す（判定は持たない）。
        *   `VectorModel.setSelectionByUser` の JSDoc の1行目（呼び出し元を「`InputTracker`の`#applySelectionChange`（クリック・範囲選択・`Ctrl`+クリック）と…だけ」と限る記述）の括弧の中に「グラデーションのツールで図形の上から引いて置く」を足す（`#startGradientDrag` が `#applySelectionChange(change, false)` 経由でこの口を呼ぶため）。ほかの記述・処理は変えない。
        *   `InputTracker`・`main.js` にはテストを置かない（テストプレイで確かめる）。`node --test` と `node tools/check-rules.js` が通ることを確かめる。
        *   JSDoc の記載漏れがないことを確かめ、本RESの「4. 詳細作業内容」を記入する。開発資料に影響が出る場合は『開発資料の更新予定』へ追記する。
*   [x] タスク5: JSDoc の記載漏れと古い記述が残っていないことを確かめ、作業レポートを完成させる
    *   **監査** : なし（確認と文書の記入だけ）
    *   **対象ファイル** :
        *   `./js/core/PressActionRules.js`・`./js/core/SelectionRules.js`・`./js/core/InputTracker.js`・`./js/edit/ShapeStyleEditor.js`・`./js/edit/FillGradientRules.js`・`./js/main.js`・`./js/core/VectorModel.js`（`setSelectionByUser` の JSDoc だけ） :（必要なときだけコメントを更新）
        *   `./_log/res/261214_2019_RES_Interrupt_Gradient_Drag_Place.md` :（更新）
    *   **作業内容** :
        *   上のファイルの変更箇所の関数・メソッド・typedef に JSDoc（`@param`・`@returns`）があること、各ファイル先頭の責務定義が3行以内で変更に合っていることを確かめる。
        *   「引き直しの反映先は押した図形ではなく今の選択」「ハンドル以外＝図形の上も何も無い所も今の選択を引き直す」のような古い記述が、上のファイルの JSDoc・コメントに残っていないことを `Grep` で確かめ、残っていれば今の形に直す（ふるまいは変えない）。
        *   本RESの「4. 詳細作業内容」を全タスク分そろえ、『開発資料の更新予定』が「特になし」のままでよいかを確かめる（影響があれば追記し、懸念事項に書く）。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 引き直しで単色・塗りなしの図形に今の塗りのグラデーションを付ける値を求める（`FillGradientRules.planFillGradientRedraw`）
*   **作業内容** :
    *   `planFillGradientRedraw` に第7引数 `template = null` を足した。長さ0は `null`。`template` があり、`currentGradient` が `null`・`undefined` または `currentColor === null` なら、`createRoundFillGradient(template.type, [0: startColor, 1: endColor], start, end, axis)` と `color: template.startColor` を返す。それ以外は従来のまま。
    *   `planFillGradientRedraw` の JSDoc（`@param template`、表、`bounds`・`fallbackColor` の使い所）と、ファイル先頭の「グラデーションの規則」の箇条（引き直しで今の塗りのグラデーションを付ける項）を直した。
    *   `test/edit/FillGradientRules.handles.test.js` にテストを足した。内容は次のとおり。
        *   単色・塗りなし・塗りOFFでグラデーションを残す図形に、線形・円形の種類と2色が付き、`color` が始まりの色になること。
        *   塗りONのグラデーションの図形は種類と2色を残すこと。
        *   `template` が省略・`null`・`undefined` なら従来の結果と同じこと。
        *   長さ0は `null`、引数を書き換えないこと。
    *   `node --test` は fail 0、`node tools/check-rules.js` は終了コード0。
    *   開発資料への影響なし。

### タスク2: 引く間の記録に今の塗りのグラデーションを控え、置けるかの照会を足す（`ShapeStyleEditor`）
*   **作業内容** :
    *   typedef `GradientDragSession` に `template` を足し、`beginGradientDrag` が `getNewShapeStyle().fillGradientTemplate` を控え、`previewGradientRedraw` が `planFillGradientRedraw` の第7引数に渡すようにした（`previewGradientHandle` には渡さない。今の塗りは変えない）。
    *   公開メソッド `canPlaceGradient(shapeId)` を足した（`#resolveToolTargets` が `null` でなく `fillShapes` が1つ以上なら真。何も変えない）。
    *   クラスの JSDoc（反映先の例外の段落、グラデーションを引く間の記録の段落）と `beginGradientDrag`・`previewGradientRedraw` の JSDoc を直した。
    *   `test/edit/ShapeStyleEditor.gradientDrag.test.js` にテストを足した：今の塗りのグラデーション（有無「なし」を含む）で単色・塗りなしの図形が今の塗りの種類と2色・`fillColor` が始まりの色になること、グラデーションの図形は残すこと、今の塗りが変わらないこと、中断で戻ること、`canPlaceGradient`（変えられる図形・無いid・ロック・隠れた図形・複合パスの中・一番下がロックされた複合パス・何も変えないこと）。
    *   既存テスト `setupFour` は、`makeGradient` が今の塗りのグラデーションを更新して単色の図形にも付くようになったため、`fillGradientTemplate: null` に戻してから使うよう直した（既存の期待は変えていない）。
    *   `node --test` は fail 0、`node tools/check-rules.js` は終了コード0。
    *   開発資料への影響なし。

### タスク3: 押下の判定表に置く先の図形を足し、置くときの選択の変え方の規則を足す（`PressActionRules`・`SelectionRules`）
*   **作業内容** :
    *   `resolveGradientPressAction(gradientHandle, bodyId = null)` へ広げ、`redrawGradient` に `targetId`（`string|null`）を足した。ハンドルがあれば `bodyId` を見ず `dragGradientHandle`。空でない文字列の `bodyId` はそのid、それ以外は `null`。typedef・JSDoc（置く先を押した時点の当たりで決める理由、`bodyId` は `#classifyPoint` の本体の当たりでハンドルより後に見ること、閾値以内の選択は click が受け持つこと）を書き換えた。先頭の責務定義は3行のまま、第2引数の言及を足した（回転の範囲とヒゲの先の「第4引数」を1つにまとめて詰めた）。
    *   `SelectionRules.resolveGradientPlaceSelection(selectedIds, targetId)` を足した（ちょうど `[targetId]` なら `null`、それ以外は `{ type: 'set', ids: [targetId] }`）。先頭の責務定義は3行のまま（1行目に「グラデーションを引いて置くとき」と「引数を書き換えず…」を寄せ、使う側に `InputTracker` のグラデーションを引いて置く使い方を足した）。
    *   テスト：`PressActionRules.test.js` の `resolveGradientPressAction` の期待を `targetId: null` 入りへ直し、ハンドル優先・`bodyId` あり・`null`/省略/空文字・毎回新しいオブジェクトを足した。`SelectionRules.test.js` に `resolveGradientPlaceSelection`（ほか選択・未選択・複数・ちょうどその図形で `null`・引数不変）を足した。
    *   `InputTracker` は変えていない（今の `resolveGradientPressAction(handle)` は第2引数省略で `targetId: null`）。
    *   `node --test` は fail 0（6781件）、`node tools/check-rules.js` は終了コード0。
    *   開発資料への影響なし。

### タスク4: グラデーションのツールで図形の上を引くと、その図形を選んで置き、中断で選択を戻す（`InputTracker`・`main.js`）
*   **作業内容** :
    *   `InputTracker`：typedef `InputAssist`・`NO_INPUT_ASSIST`・コンストラクタの正規化・項目の一覧（クラス・コンストラクタの JSDoc）に `canPlaceGradient` を足した。`SelectionRules.resolveGradientPlaceSelection` を import した。
    *   `handleMouseDown` のグラデーションの枝で `resolveGradientPressAction(handle, this.#classifyPoint(point).bodyId)` を呼ぶ。`#beginGradientDrag` が `#gradientDrag` に `targetId`（ハンドルは `null`、`action.targetId ?? null`）・`selectionBefore: null` を控える（フィールドの JSDoc・型も直した）。
    *   `#onLeftDragStart` のグラデーション部分を新しい `#startGradientDrag(drag)` の結果に置き換え（手順1〜4はRES 2章のとおり）、`#restoreGradientSelection(drag)` を足した。`#endGradientDragIfActive(restore)` は `#gradientDrag` を先に `null` にし、`endGradientDrag(restore)` の後、`restore` が真なら選択を戻す。
    *   JSDoc を直した：クラスの JSDoc のグラデーションの段落、`setMode`・`abortOngoingOperation` 系3か所のグラデーションの中断の記述（選択も押す前へ戻す）、`handleMouseDown` の (5a')（「ハンドル以外＝図形の上も何も無い所も」の記述を除いた）、`#gradientDrag`、`#beginGradientDrag`、`#onLeftDragStart`、`#onLeftDragCancel`、`#endGradientDragIfActive`。
    *   `main.js`：`canPlaceGradient: (shapeId) => shapeStyleEditor.canPlaceGradient(shapeId),` を足し、コメントの「次の5つ」を「次の6つ」へ直した。
    *   `VectorModel.setSelectionByUser` の JSDoc の呼び出し元に「グラデーションのツールで図形の上から引いて置く」を足した（処理は変えていない）。
    *   `node --test` は fail 0（6781件）、`node tools/check-rules.js` は終了コード0。`InputTracker`・`main.js` のテストは置いていない（テストプレイで確かめる）。
    *   開発資料への影響なし。

### タスク5: JSDoc の記載漏れと古い記述が残っていないことを確かめ、作業レポートを完成させる
*   **作業内容** :
    *   変更箇所（`PressActionRules.resolveGradientPressAction`・`SelectionRules.resolveGradientPlaceSelection`・`InputTracker` の `canPlaceGradient`・`#startGradientDrag`・`#restoreGradientSelection` ほか・`ShapeStyleEditor.canPlaceGradient`・`FillGradientRules.planFillGradientRedraw`・`main.js` の注入・`VectorModel.setSelectionByUser`）の JSDoc（`@param`・`@returns`）があること、各ファイル先頭の責務定義が3行以内で変更に合っていることを確かめた。
    *   「引き直しの反映先は押した図形ではなく今の選択」「図形の上も何も無い所も今の選択を引き直す」「次の5つ」などの古い記述を `js/` 全体で `Grep` した。残っていたのは、図形の無い所から引くときだけ今の選択を引き直すという今の形の記述（`InputTracker`・`PressActionRules`）だけで、直す所は無かった。コードは変えていない。
    *   4章を全タスク分そろえた。『開発資料の更新予定』は「特になし」のままでよい。
    *   `node --test` は fail 0（6781件）、`node tools/check-rules.js` は終了コード0。

## 5. 懸念事項・要確認ポイント
*   **中断で戻す選択の細部（要確認）**：中断では `model.setSelection(押す前の図形のid, { groupIds: 押す前の選んでいるフォルダ, keepsCollapsed: true })` で戻す（取り消しの復元 `SnapshotAdapter.restore` と同じ戻し方）。図形の選択と選んでいるフォルダは押す前のとおりに戻るが、次の2つは今ある選択の口では元どおりにならない。
    *   描き込む先：押す前に何も選んでいなかったとき、描き込む先は置いた図形の上のまま残る（`setSelection` は空にしても描き込む先を残す。押す前に1つ以上選んでいたときは選択から決まるので元どおり）。
    *   閉じたフォルダ：選んだ図形が閉じたフォルダの中だと、選んだ時点で（クリックで選ぶときと同じく）そのフォルダが開き、中断しても閉じない。
    *   （頂点の選択は戻す必要が無い：グラデーションのモードへ切り替える時点で頂点の選択は空になり（`InputTracker.setMode` は選択を保つときも `clearSelectedVertices`、保たないときは `clearSelection`）、頂点を選ぶ操作は頂点の選択のモードの枝にしかないので、グラデーションのモードで引く時点の頂点の選択は常に空である。）
    *   これらを元どおりにするには `VectorModel` に選択の状態を写して戻す口が要り、公開メソッドの形が変わるため、本計画では入れない（REQ の制約）。発注者のテストプレイ（テスト8）で気になれば、別の Interrupt で判断してほしい。
*   **カラーピッカーを開いたまま図形の上を引いたとき**：閾値を超えた時点で選択を変えてから `beginGradientDrag` の冒頭の暗黙の確定（`#finishColorEdit`）が走るため、色を動かしていればその1件の記録の「前の状態」の選択は置いた図形になる（取り消すと色は戻るが選択は置いた図形のまま）。今の引き直しの順（`beginGradientDrag` を `beginEdit` より前に呼ぶ）を保つための結果で、ふるまいの害は小さいと見て直さない。
*   **置けない図形の上から引いたとき**：置けないのは、一番下の図形が変えられない複合パスの中の図形だけである（開いた線を含むほかの図形は塗りの反映先に入る＝`isFillable()` が真なので置ける）。その図形の上から引くと、選択も変えず何もしない（REQ の「置けないとき」）。今は、図形を選んだままほかの図形の上から引いても今の選択を引き直していたので、ここはふるまいが変わる（ほかの図形の上から引くとその図形を選んで置き、一番下が変えられない複合パスの中の図形では何もしない。図形の無い所から引けば今のまま今の選択を引き直せる）。テストプレイで確かめてほしい。
*   **輪郭だけの表示のとき**：置く先は `#classifyPoint` の当たりなので、塗った内側を当たりに含めない表示（注入の `#isFillHitExcluded` が真）では、図形の内側から引くと図形に当たらず、今の選択を引き直す（ホバー・クリックと同じ）。
*   **`canPlaceGradient` と `beginGradientDrag` の判定の重なり**：どちらも「塗りの反映先が1つ以上か」を見る（前者は押した図形のid、後者は選んだ後の選択）。押した図形は変えられる図形なので結果は一致する見込みで、一致しないとき（防御）は選択を戻して何もしない。
*   **読んだ範囲（【関係する範囲】の外）と理由**：`js/core/VectorModel.js` の `setSelection`・`setSelectionByUser`・`clearSelection`・`getSelectedGroupIds`・`#applyState`（選択の口と、選択を変えたときの描き込む先・閉じたフォルダの開き方を確かめ、中断の戻し方を決めるため）、`js/core/InsertTargetRules.js` の `resolveNextInsertTarget`（描き込む先が選択から決まる条件を確かめるため）、`js/core/HistoryManager.js` の typedef `Snapshot` と `commitEdit`（記録の比較が作業データだけで、選択を戻しても記録が増えないことを確かめるため）、`js/edit/SnapshotAdapter.js` の `restore` の `setSelection` の呼び方（`Grep` のみ。取り消しの選択の戻し方と同じ口にするため）、`js/core/InputTracker.js` の `cancelDraftOrClearSelection`・`#beginLeftDrag`・`#finishLeftDrag`・`#commitMarquee`（中断・後始末の順を確かめるため）と `setMode`（グラデーションのモードへ切り替えると頂点の選択が空になることを確かめるため）、`js/core/CompoundPathRules.js` の `resolveStyleTargets`（塗りの反映先が `isFillable()` で決まり、開いた線も入ることを確かめるため）。
