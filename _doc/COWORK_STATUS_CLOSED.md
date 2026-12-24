# COWORK_STATUS_CLOSED.md
## 解決済み・決定済み事項アーカイブ

---

### このファイルについて
* `COWORK_STATUS.md`に蓄積されるとコンテキスト肥大化・ハルシネーション誘発の原因になる「解決済み・決定済みの過去の懸念事項」を隔離して保管する専用ファイル。
* **記載は当時の事実であり、現在の仕様・コードの根拠にしない**（「9メソッド契約」「論理座標系」など古い用語・古い設計を含む）。現在の事実は`PROJECT_ARCHITECTURE.md`と実コード（ファイル先頭の責務定義・JSDoc）を正とする。
* Coworkは通常セッションで本ファイルを能動的に読みに行く必要はない。過去の実装経緯を遡って追跡したい場合、デバッグ時、または過去の設計判断の根拠を再確認したい場合にのみ参照する。
* 各項目には対応の一次情報源（REQ/RESファイルパス、タスク番号）を残す。詳細な経緯・議論の全文はそちらを正とし、本ファイルには要点のみ記録する。
* Phaseクローズのたびに、`COWORK_STATUS.md`側で「解決済み」に仕分けられた項目をここへ追記していく（追記型。既存の記載内容は変更しない）。

---

### 運用インシデント（Phase01-01期間中、発生日：2026-08-08）

* REQファイル `_log/req/closed/260808_1227_REQ_Phase01-01_MVC_Architecture_Plan.md` が、ユーザーの「別名保存のつもりが上書き保存してしまった」操作ミスにより、後発の別REQ（座標正規化要件の追記REQ）の内容で上書きされる事故が発生。ユーザーが元の内容を復元し解決済み。再発防止として、以後はCoworkがREQファイルを直接作成する運用に変更した。RES→REQ逆リンク（各RES冒頭の「参照元REQ」行）の必要性を実証する形となった。

---

### Phase01-02「LINEの作成・選択・再編集における入力・描画・座標基盤の確立」（クローズ日：2026-08-08）

* RES: `_log/res/260808_1835_RES_Phase01-02_LineInteraction_Foundation.md`
* 参照元REQ群:
  * `_log/req/260808_1831_REQ_Phase01-02_LineInteraction_Foundation.md`（本体）
  * `_log/req/260808_2011_REQ_Interrupt_Phase01-02_Task5.5_ShapeVertexPolymorphism.md`（Task5.5 Interrupt）
  * `_log/req/260808_2036_REQ_PlanningUpdate_Phase01-02_Task6.5_MainJsWiring.md`（Task6.5 PlanningUpdate）

| 項目                                                                                                | 結論                                                                                                                                | 対応箇所                   |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| toleranceの具体値                                                                                   | `hitTolerance = 5px`（線分本体・ハンドル共用）に決定                                                                                | タスク8                    |
| `updateVertex`/`moveShape`がLine固有プロパティ(x1,y1,x2,y2)に直接アクセスしていたアーキテクチャ違反 | `Line.setVertex`/`translate`を追加し、ポリモーフィックな委譲に置き換え                                                              | Task5.5 Interrupt          |
| `main.js`のrender呼び出しに状態(selectedId/hoveredId/draftLine)を渡す配線がタスク計画から漏れていた | タスク6.5として新設・実行し解消                                                                                                     | Task6.5 PlanningUpdate     |
| 旧`handleClick`（+50,+50固定ダミーLine生成）と新実装の重複リスナー懸念                              | タスク8で完全削除・新実装へ置換。タスク10・11で残存なしを再確認済み                                                                 | タスク8/10/11              |
| `DRAGGING_HANDLE`状態で`mouseup`未実装のため操作不能になる一時的制約                                | `handleMouseUp`実装により解消                                                                                                       | タスク10                   |
| ハンドル同士が近接した場合の当たり判定優先順位                                                      | `start→end→move`の順で先着1件を返す仕様で確定                                                                                       | タスク2                    |
| `selectShape`/`setHovered`のid実在チェック省略                                                      | 呼び出し元が実在idのみ渡す前提の設計として確定、実害なしと判断                                                                      | タスク3                    |
| `getDraftLine()`の追加要否                                                                          | `CanvasManager`の描画に必要な最小限のgetterとして正当と判断し追加                                                                   | タスク4                    |
| `#draftLine`がnullの時の各メソッドの早期return設計                                                  | 防御的実装として確定。タスク9実装後の実機確認でも問題なし                                                                           | タスク4/9                  |
| `DRAWING`分岐の判定順序（IDLEガードより手前に配置）                                                 | 拡張しやすいパターンとして確定、以後の`DRAGGING_HANDLE`分岐にも踏襲                                                                 | タスク9/10                 |
| `mouseup`時に`activeHandle`/`activeShapeId`/`lastCursor`をクリアしない設計                          | 次回`mousedown`で必ず上書きされるため実害なしと判断                                                                                 | タスク10                   |
| ファイル先頭JSDoc責務定義の同期                                                                     | `Line.js`を「データ保持・描画・当たり判定」の3責務に更新。以後のルールとして定着                                                    | タスク2                    |
| RES→REQ逆リンク（参照元REQ行）の欠落                                                                | 全RESテンプレート5種（ImpretonPlan/SurveyPlan/Interrupt/AddInterrupt/Survey）に`参照元REQ`行を追加。Phase01-02のRESにも遡及追記済み | テンプレート改修           |
| タスク5.5見出しの表記不一致（タスク5の見出しをコピーしたまま）                                      | ユーザーが直接修正                                                                                                                  | 軽微修正                   |
| `InputTracker.js`の`activeHandle`コメントの陳腐化（「タスク10で実装」が実装完了後も残存）           | ユーザーが直接修正                                                                                                                  | 軽微修正                   |
| ホバー強調とハンドル表示の同時表示（選択中図形にカーソルを重ねた時の見た目）                        | ユーザーが実機で目視確認し、現状の実装のまま問題ないと判断                                                                          | テストプレイ（2026-08-08） |
| ハンドル・ホバーの暫定デザイン（正方形8px・半透明青など）                                           | ユーザーが実機で目視確認し、現状のデザインのまま進めてよいと判断                                                                    | テストプレイ（2026-08-08） |
| 長さ0の線が生成されるケースの許容可否                                                               | ユーザーが実機で目視確認し、許容して問題ないと判断（`commitDraft()`へのガード追加は不要）                                           | テストプレイ（2026-08-08） |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* `startDraft`/`updateDraft`のLine固定インスタンス化・直接プロパティアクセス → P1-3着手時に設計判断
* `moveShape`のDPI/CSSズーム誤差、タッチ非対応、id採番方式とImport機能の衝突、無条件notifyChangeのパフォーマンス → いずれも将来Phase（ズーム/パン、タッチ対応、Import機能実装、パフォーマンス問題顕在化時）に先送り

---

### Phase01-03「キャンバス全体化、右側固定フロートUI、およびツールモード切り替えの基盤確立」（クローズ日：2026-08-09）

* DIR: `_log/dir/260808_2307_DIR_Phase01-03_CanvasFullscreen_And_FloatUI.md`
* RES: `_log/res/260808_2356_RES_Phase01-03_CanvasFullscreen_And_FloatUI.md`
* 参照元REQ群:
  * `_log/req/260808_2345_REQ_Phase01-03_CanvasFullscreen_And_FloatUI.md`（本体）
  * `_log/req/260809_0002_REQ_PlanningUpdate_Phase01-03_StartDraftSignatureFix.md`（PlanningUpdate）
  * `_log/req/260809_0015_REQ_PlanningUpdate_Phase01-03_ArchDocPreviewFix.md`（PlanningUpdate）

| 項目                                                                                                                 | 結論                                                                                           | 対応箇所                   |
| -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------- |
| `startDraft(type = 'line', x, y)`のデフォルト引数順序が後方互換動作を実現しないJS仕様上の欠陥（チェック0で発見）     | `startDraft(x, y, type = 'line')`へ変更し、`type`を末尾・デフォルト値付きに修正して解消        | PlanningUpdate `260809_0002` |
| `keydown`リスナーの購読先未指定（`<canvas>`はフォーカス不可でキーボードイベントを受け取れない懸念、チェック0で発見） | `document`への購読と明記し解消                                                                 | PlanningUpdate `260809_0002` |
| 「開発資料の更新予定」欄に残った旧シグネチャ表記の修正漏れ（チェック0再監査で発見）                                  | 該当1箇所を修正                                                                                | PlanningUpdate `260809_0015` |
| Canvas全画面化・ウィンドウリサイズ追従・dprスケール累積の有無                                                        | ユーザーが実機で目視確認し、問題なしと判断                                                     | テストプレイ（2026-08-09） |
| コントロールパネルの`z-index`層順・ボタンのアクティブ状態CSS表示                                                     | 問題報告なし、正常動作と判断                                                                   | テストプレイ（2026-08-09） |
| コントロールパネル上のマウスイベント遮断（`stopPropagation`）                                                        | 問題報告なし、正常動作と判断                                                                   | テストプレイ（2026-08-09） |
| 図形削除機能（`select`ツール中の`Delete`/`Backspace`キー）                                                           | 実機で動作確認済み（削除ボタン等のUI不在による発見しにくさは別課題として次フェイズへ持ち越し） | テストプレイ（2026-08-09） |
| タスク1〜8内に累積した「中間状態」注記群（各タスク完了前後の一時的な未実装状態の説明）                               | 全8タスク完了により解消、記録不要と判断                                                        | タスク1〜8                 |
| `deleteShape(id)`の実装スタイル（`findIndex`+`splice`採用の理由）                                                    | 既存メソッドとの一貫性を優先した設計判断として記録のみ、対応不要                               | タスク5                    |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* パン機能の不在、ツール操作の直感性の低さ、削除UIの不在（キーボードのみで発見しにくい） → 「UI・操作充実フェイズ」で対応
* `line`ツール中のホバー視覚フィードバック欠如、コントロールパネルヘッダーのドラッグ移動非機能、`setTool`引数バリデーション欠如、`createToolClickHandler`の2ボタン限定実装、`keydown`の`document`購読と将来のテキスト入力UI追加時の誤爆対策 → 同上フェイズで検討
* 新規図形クラス追加時の`setVertex`/`translate`/`draw`インターフェース契約遵守、`ShapeFactory.create`の未知type時Error未キャッチ → 次の図形追加Phaseで対応
* resizeイベントのデバウンス未実装、resizeリスナーのクリーンアップ未実装、`mouseup`への`stopPropagation`未実装 → いずれも実害なしと確認済み、将来の設計変更・パフォーマンス問題顕在化時に検討
* タスク6の`handleMouseMove`/`handleMouseDown`のJSDoc説明文が`currentTool`ガード条件を反映していない軽微な記載漏れ → 次のInterruptでまとめて修正
* `main.js`のツールボタン配線を`palette/`へ切り出すか（チェック1で判明） → 次の図形パレット実装Phaseで再検討

---

### Phase01-04「フロートウィンドウシステムの構築と図形パレットの統合」（クローズ日：2026-08-09）

* DIR: `_log/dir/260809_1115_DIR_Phase01-04_FloatWindowManager_And_PaletteP.md`
* RES: `_log/res/260809_1212_RES_Phase01-04_FloatWindowManager_And_PaletteP.md`
* 参照元REQ群:
  * `_log/req/260809_1157_REQ_Phase01-04_FloatWindowManager_And_PaletteP.md`（本体）
  * `_log/req/260809_1242_REQ_PlanningUpdate_Phase01-04_PaletteExtraction.md`（PlanningUpdate：パレット配線のmain.jsからの切り出し）
  * `_log/req/260809_1633_REQ_Interrupt_Phase01-04_DragAndPaletteSyncFix.md`（Interrupt：テストプレイ発見の3件修正）

| 項目                                                                                                                                                   | 結論                                                                                                                                       | 対応箇所                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| フロートウィンドウのドラッグが機能しない（ウィンドウ自身の`stopPropagation`が`WindowManager`自身の`window`レベル追従リスナーを遮断していた）           | ドラッグ追従用の`window`の`mousemove`/`mouseup`リスナーをキャプチャフェーズ登録に変更し解消                                                | Interrupt `260809_1633`                |
| パレット5ボタン直接クリック時に`.active`表示が更新されない（`PaletteController`が`inputTracker`を直接呼び`applyTool`を経由しない設計だった）           | `PaletteController`をコールバック（`onToolSelected`）受け取り式に変更し、`main.js`が`applyTool`自体を渡すことで全7ボタンの表示更新を一元化 | Interrupt `260809_1633`                |
| Ctrl+A・ダブルクリックでウィンドウ内テキストが選択状態になる                                                                                           | `.float-window`に`user-select: none;`を追加                                                                                                | Interrupt `260809_1633`                |
| `main.js`にツールボタン配線を直書きする責務違反（Phase01-03から持ち越し）                                                                              | `js/palette/PaletteController.js`（`js/palette/`フォルダの最初の入居者）へ切り出して解消                                                   | PlanningUpdate `260809_1242` / タスク5 |
| 将来`applyTool`をパレットにも使い回すと干渉するのではという懸念（タスク6の申し送り）                                                                   | `PaletteController`がコールバックを受け取る設計への変更により、`applyTool`一本化で自然に解消                                               | Interrupt `260809_1633`                |
| top/right→left/top切替方式によるドラッグ開始時の位置ジャンプ有無                                                                                       | ドラッグ修正後、ユーザーが実機で確認し問題なしと判断                                                                                       | テストプレイ（2026-08-09）           |
| 複数`.float-window`間のz-index最前面化の排他制御                                                                                                       | ユーザーが実機で確認、問題なしと判断                                                                                                       | テストプレイ（2026-08-09）           |
| コントロールパネル／パレット内操作のCanvasへの透過（誤爆）有無                                                                                         | ユーザーが実機で確認、問題なしと判断                                                                                                       | テストプレイ（2026-08-09）           |
| 5大図形ボタン（line/curve/arc/rect/circle）での作図・スタブフォールバック動作                                                                          | ユーザーが実機で確認、いずれもLineとして正常描画、問題なしと判断                                                                           | テストプレイ（2026-08-09）           |
| 選択ツールでのホバー/選択/ハンドルドラッグ/Delete削除・リサイズ追従の回帰確認                                                                          | ユーザーが実機で確認、Phase01-01〜03の既存機能に影響なしと判断                                                                             | テストプレイ（2026-08-09）           |
| パレット初期配置座標（`top:320px`仮値）の重なり有無、ボタンラベル記号（`◠`等）のフォント崩れ有無、コントロールパネル/パレットの×ボタンの見た目バランス | テストプレイで問題報告なし、現状のままで問題なしと判断                                                                                     | テストプレイ（2026-08-09）           |
| `.disabled`の適用範囲（ルート要素全体、ヘッダーごと非活性化する設計判断）                                                                              | 実害なしと確認、設計判断として確定                                                                                                         | タスク3/テストプレイ                 |
| `tool`不一致時のパレット全ボタン非アクティブ表現（`.disabled`と`.active`を独立に評価する二重非活性化構造）                                             | 実害なしと確認、現状の実装のまま確定                                                                                                       | タスク5/テストプレイ                 |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* コントロールパネルの操作モードボタン再設計（「直線ツール」の扱い。将来「キャンバス移動」等のモードも同列に追加予定のため、「図形作成」等への統合を検討） → 「UI・操作充実フェイズ」で対応（ユーザー指摘、2026-08-09）
* `WindowManager`の動的追加ウィンドウ再検知（`MutationObserver`等）非対応、単一`#draggingWindow`フィールドによる複数ウィンドウ同時ドラッグ非対応 → 将来ウィンドウを動的生成／複数同時操作するPhaseで対応
* `.disabled`クラスの意味（`opacity:0.4`+`pointer-events:none`）が将来増える他の`.float-window`種別すべてに適切か → ウィンドウ種類が増えた時点で再検討
* `PaletteController`のボタンid解決が見つからない場合に静かにフィルタされエラー化しない仕様 → 将来ボタンid命名規則を変更する際に注意
* 初期`.disabled`（`index.html`側）と`InputTracker`の初期`currentTool`（`'select'`）の暗黙的な結合 → 将来初期ツールを変更する際は両方を同期させること
* `ShapeFactory`の`curve`/`arc`/`rect`/`circle`フォールスルー`case`構造、将来矩形・円等でコンストラクタ引数の意味・個数が変わる場合の呼び出し元見直し → 次の図形追加Phaseで対応（既存の同種項目へ統合）

---

### Phase01-05「ベジエ曲線（Curve.js）の完全実装と幾何ポリモーフィズムの確立」（クローズ日：2026-08-09）

* DIR: `_log/dir/260809_1727_DIR_Phase01-05_BezierCurve_Implementation.md`
* RES: `_log/res/260809_1745_RES_Phase01-05_BezierCurve_Implementation.md`
* 参照元REQ群:
  * `_log/req/260809_1735_REQ_Phase01-05_BezierCurve_Implementation.md`（本体）
  * `_log/req/260809_1830_REQ_Interrupt_Phase01-05_DraftTypeHardcoded.md`（Interrupt：作図時の図形type固定バグ修正）
  * `_log/req/260809_1842_REQ_Interrupt_Phase01-05_MultiVertexShapeContract.md`（Interrupt：`vertexIndex`意味不一致の解消）

| 項目                                                                                                   | 結論                                                                                                                                                                                                                                                                                                                                                         | 対応箇所                |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------- |
| 2次ベジェ（制御点1つ）限定か3次まで対応するか                                                          | データ構造の簡素化・処理の軽量化のため2次限定に決定。3次ベジェは対象外                                                                                                                                                                                                                                                                                       | DIR/Step0企画検討       |
| `Curve`に移動（move）ハンドルを持たせるか                                                              | 本Phaseでは持たせず、始点・制御点・終点の個別ドラッグのみに限定。制御点の追加削除・moveハンドル追加は発注者の意向により別Phaseで対応予定                                                                                                                                                                                                                     | DIR6章/Step0企画検討    |
| ひし形（制御点）ハンドルの当たり判定方式                                                               | 正方形ハンドルと同様の円形近似（`Math.hypot`によるハンドル中心からの距離判定）で確定。実機確認で操作感に問題なし                                                                                                                                                                                                                                             | タスク3/テストプレイ    |
| 点線ヘルパーの配色・太さ                                                                               | `rgba(0, 0, 0, 0.4)`・`lineWidth 1`で確定。実機確認で視認性に問題なし                                                                                                                                                                                                                                                                                        | タスク2/テストプレイ    |
| `Curve`コンストラクタの`strokeColor`/`strokeWidth`引数が`ShapeFactory`経由では常にデフォルト値になる件 | 現行`Line`と同一挙動であり本Phaseでは問題なしと判断。将来カラーピッカー機能実装時に`ShapeFactory.create`のシグネチャ拡張が必要になる点のみ申し送り                                                                                                                                                                                                           | 実装時の設計注記        |
| パレットで「曲線」を選んで作図しても直線が生成される不具合                                             | `InputTracker.handleClick`が新規図形のtypeを`'line'`固定の文字列リテラルで渡していたバグ（Phase01-02由来、Phase01-04のパレット追加時も見過ごされていた）。`this.currentTool`を参照する実装に修正して解消                                                                                                                                                     | Interrupt `260809_1830`   |
| 作図プレビューがマウスまでの半分の距離までしか伸びず、確定後も始点・終点が同一座標になる不具合         | `VectorModel.updateDraft`が`setVertex(1, x, y)`という`Line`前提（`vertexIndex=1`＝終点）の呼び出しをハードコードしており、`Curve`では同じ`1`が制御点を指すため終点が更新されていなかったのが原因。`Line`/`Curve`双方に`updateDraftEnd(x, y)`を新設し、`VectorModel`はこれへポリモーフィックに委譲する設計に変更して解消                                      | Interrupt `260809_1842`   |
| 終点ハンドルをドラッグすると制御点が動いてしまう潜在バグ（実機発見前だが同根のため合わせて修正）       | `InputTracker`のハンドルドラッグ処理が`activeHandle === 'start' ? 0 : 1`という2値決め打ちの三項演算子で`vertexIndex`を算出しており、`Curve`の`'end'`（本来index2）を`'control'`と同じindex1に誤って丸めていたのが原因。`Line`/`Curve`双方に`getVertexIndexForHandle(handleName)`を新設し、`InputTracker`はこれへポリモーフィックに委譲する設計に変更して解消 | Interrupt `260809_1842`   |
| タスク1〜4内に累積した「中間状態」注記群（`hitTest`等未実装によるTypeError警告等）                     | 全タスク・全Interruptの完了により解消、記録不要と判断                                                                                                                                                                                                                                                                                                        | タスク1〜4/Interrupt2件 |
| `PROJECT_ARCHITECTURE.md`記載と実コードの整合性（RESが一次情報として記述したことへの注記）             | Coworkによる各タスク・Interruptのgit diff監査で都度整合を確認済み、問題なし                                                                                                                                                                                                                                                                                  | 各RES監査               |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* `draw(ctx, t=0)`の`t`引数（将来のモーフィング機能用の伏線） → 将来のモーフィング機能実装Phaseで対応
* `hitTest`の100分割ループの計算コスト → 頂点数が数千を超える規模になった際のパフォーマンスPhaseで、AABBによる早期判定フィルタリング等を検討（既存の同種項目へ統合）
* `ShapeFactory`の`arc`/`rect`/`circle`は引き続き`Line`スタブ。専用クラス実装時は、今回`Curve`で確立した9メソッド契約（`hitTest`/`hitTestHandle`/`draw`/`drawHandles`/`drawHover`/`setVertex`/`translate`/`updateDraftEnd`/`getVertexIndexForHandle`）、特に`updateDraftEnd`・`getVertexIndexForHandle`の自己申告を必ず倣うこと（詳細はインシデント履歴の`vertexIndex`不一致バグを参照）
* 制御点の追加・削除、moveハンドルの追加 → 発注者の意向により別Phaseで対応予定

---

### Phase01-06「矩形（Rect.js）の実装および図形パレット・ツール切替のハードコード排除」（クローズ日：2026-08-09）

* DIR: `_log/dir/260809_1915_DIR_Phase01-06_Rect_And_PaletteRefinement.md`
* RES: `_log/res/260809_1925_RES_Phase01-06_Rect_And_PaletteRefinement.md`
* 参照元REQ: `_log/req/260809_1918_REQ_Phase01-06_Rect_And_PaletteRefinement.md`（本体、Interruptなし）

| 項目                                                                                                                                                              | 結論                                                                                                                                                       | 対応箇所                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| DIR2章（「main.js/PaletteController.js双方の汎用化」）とDIR4章（改修対象は`main.js`のみ）の記載齟齬                                                               | `main.js`＝コントロールパネル領域、`PaletteController`＝パレット領域という領域分担で二重管理を回避する設計として、チェック0でユーザー承認のうえ確定        | チェック0/タスク4                     |
| タスク2（Rect.js本実装、9メソッド分）の粒度がCurve.js実装時の前例より大きい                                                                                       | チェック2で判明し、描画・プレビュー追従系（タスク2）と当たり判定・頂点操作・ホバー系（タスク3）の2タスクへ分割する差し戻しを実施。再監査でPASS             | チェック2/RES差し戻し                 |
| `Rect`コンストラクタの非正規化方針（`x1>x2`等で`topLeft`命名と実データが食い違いうる）                                                                            | DIRのNon-goals（矩形維持ロジック非搭載）と`updateDraftEnd`側の非正規化ロジックとの一貫性を優先し、正規化を行わない設計として確定                           | 要件1/タスク1                         |
| `hitTest`の内部ヘルパー（`#distanceToSegment`）切り出し、`Line.js`とのロジック重複                                                                                | Rect内部専用の実装詳細として9メソッド契約外に位置づけ、`Line.js`非変更方針（スコープ外）を維持したまま確定                                                 | タスク3                               |
| Claude Browser paneのローカル`file://`ページ制約（`<canvas>`の`clientWidth`/`clientHeight`が`0`のまま）により、実装AI自身は画面上のマウス操作テストができなかった | 動的import＋メソッド直接呼び出しによる構造的検証で代替。最終的にユーザー自身のテストプレイ（選択・ハンドルドラッグ・ボタン同期いずれもOK）で解消・確認済み | タスク1〜5/テストプレイ（2026-08-09） |
| RESヘッダーの「参照元DIR」バックリンク行の欠落                                                                                                                    | ユーザーが意図的に削除。DIRはRES段階で実装形態が変わりうるため、残すと実装AIが読んでハルシネーションを招くとの判断（参照元REQは残しているため実害なし）    | ユーザー判断（2026-08-09）            |
| `main.js`の`toolButtons`汎用トグル化の達成度                                                                                                                      | `Object.entries`ベースの汎用ループへの置換で、個別ボタンのハードコード分岐を完全撤去。開閉原則が成立し実機確認済み                                         | タスク4/テストプレイ                  |
| `PROJECT_ARCHITECTURE.md`の`main.js`項目要否                                                                                                                      | 「4. 各モジュールの責務リファレンス」に`main.js`専用項目が存在しなかったため、新規追加する判断で確定（今後`main.js`に責務が増えた際の追記の前例とする）    | タスク5                               |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* `hitTestHandle`の優先順位問題（矩形を極端に小さく変形させた場合、複数頂点が近接すると`topLeft`側が常に優先される） → 「UI・操作充実フェイズ」で最小サイズ制約等を検討する際に対応
* `toolButtons`への将来ツールボタン追加時の注意点（対応DOM要素を`index.html`側に先に用意しないと`TypeError`になる） → 同フェイズでpan/zoom等の新規モード追加時に対応
* `ShapeFactory.js`の`arc`/`circle`残存フォールバック文言、将来どちらか一方だけ先に専用クラス化された場合の言及順序修正 → 次の図形追加Phaseで対応（既存の同種項目へ統合）

---

### Phase01-07「楕円弧（Ellipse.js）の一元化設計と段階的実装」（クローズ日：2026-08-12）

* DIR: `_log/dir/260809_2247_DIR_Phase01-07_Ellipse_Implementation-v2.md`（v1は`260809_2111`、DIR指摘を反映したv2で正式発注）
* RES: `_log/res/260809_2344_RES_Phase01-07_Ellipse_Implementation.md`
* 参照元REQ群:
  * `_log/req/260809_2250_REQ_Phase01-07_Ellipse_Implementation.md`（本体、8タスク）
  * `_log/req/260811_2246_REQ_PlanningUpdate_Phase01-07_EllipseTypePropertyFix.md`（PlanningUpdate：チェック0で発見した2件の事実誤認の訂正）
  * `_log/req/260811_2301_REQ_PlanningUpdate_Phase01-07_SharedRecalcHelperNote.md`（PlanningUpdate：チェック2で指摘した計算重複の共通ヘルパー化）

| 項目                                                                                                       | 結論                                                                                                                                                                                                                             | 対応箇所                    |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| circle/arc/ellipseを別クラスにするか単一クラスに統合するか                                                | DIR方針どおり`Ellipse`単一クラスに統合し、コンストラクタの`shapeType`引数（`'circle'`/`'arc'`）で挙動を分岐する設計で確定                                                                                                        | DIR/要件1                   |
| 5頂点構造（中心・右制御点・上制御点・開始角ダミー・終了角ダミー）の採用理由                                | 9メソッド契約を`Line`/`Curve`/`Rect`と完全に揃えたまま`rx`/`ry`/`startAngle`/`endAngle`を頂点ドラッグだけで再現するための設計として確定                                                                                         | DIR/要件2                   |
| `this.type`をEllipse固有プロパティとして新設した記述をRESが「既存の共通データ構造上の標準プロパティ」と誤記していた件 | 実コード上`this.type`は他図形に一切存在しないEllipse固有プロパティであると訂正                                                                                                                                                  | PlanningUpdate `260811_2246` |
| 共通プロパティの命名例をRESが`color`/`isFilled`と誤記していた件（実際は`strokeColor`のみ、`isFilled`は非存在かつDIRのNon-goalsと矛盾） | `strokeColor`/`strokeWidth`のみを共通プロパティとし、`isFilled`の記述を削除する訂正で確定                                                                                                                                        | PlanningUpdate `260811_2246` |
| `setVertex`と`updateDraftEnd`間の`rx`/`ry`再計算ロジックの重複リスク（チェック2で指摘）                    | Phase01-05の`vertexIndex`不一致インシデントと同根の分岐再発防止として、private共通ヘルパー`#updatePointsFromRadii`へ抽出する設計に変更して確定                                                                                 | PlanningUpdate `260811_2301` / タスク4 |
| `rx`/`ry`が0に近い縮退状態での0除算対策                                                                    | `hitTest`冒頭で`rx<1｜｜ry<1`の場合に`false`を早期returnするガードとして実装、確定                                                                                                                                              | タスク5                     |
| circle/arcの視覚的区別方法                                                                                 | `ctx.ellipse`の`startAngle`/`endAngle`を切り替えたうえで、circleのみ`closePath()`を呼ぶ設計で確定                                                                                                                              | タスク2                     |
| Task3完了時点のハンドル視覚仕様（色・サイズ・線幅）が既存図形（8px正方形・`#4a90e2`・線幅1.5）と不一致だったバグ | Task3のREQに参考資料（`Line.js`/`Curve.js`/`Rect.js`）の閲覧許可が漏れていたことが原因と判明。Interrupt_Additionalで既存図形と同一の値へ修正して解消                                                                            | Interrupt_Additional（チャット直接指示） |
| 同バグに付随する`hitTestHandle`の当たり判定方式（矩形領域判定）が既存図形（`Math.hypot`によるユークリッド距離判定）と不一致だった件 | 同Interrupt_Additionalで`Math.hypot`方式へ統一して解消                                                                                                                                                                          | Interrupt_Additional（チャット直接指示） |
| `ShapeFactory`への`circle`/`arc`ケース接続（旧`Line`スタブからの置き換え）                                 | `Ellipse`をimportし、`shapeType`引数に`'circle'`/`'arc'`をそれぞれ渡す形で接続完了、動作確認済み                                                                                                                               | タスク6                     |
| 縮退状態（`rx`または`ry`≒0）のEllipseが選択不可能になる制約                                                | ユーザーが実機テストプレイで確認。0除算ガードの意図した挙動であり、現時点では計算上やむを得ないと判断。将来的にはマーキー選択や図形リスト（レイヤー）ウィンドウからの直接選択で解消予定と申し送り                              | テストプレイ（2026-08-11）  |
| `Line`/`Curve`/`Rect`に続き最も複雑な頂点構造（5頂点・2バリアント）でも9メソッド契約のみで`core/`層無改修のまま統合できるか | 実証済み。これにより当初想定していた5大図形実装が完了したため、「次の図形追加Phase」区分の主目的はPhase01-07クローズをもって完了と判断                                                                                          | タスク1〜8全体               |
| `PROJECT_ARCHITECTURE.md`のTask8更新内容の正確性                                                           | `shapes/`セクションに`Ellipse.js`を`Line`/`Curve`/`Rect`と同粒度で追記、`ShapeFactory.js`項目の記述も接続完了を反映した内容に更新されていることをCoworkが直接確認済み                                                          | タスク8                     |
| RES内「## 5. 懸念事項・要確認ポイント」見出しの重複（Task3完了後の位置と末尾の2箇所に存在）                | タスク間の追記位置の取り違えが原因と判明。孤立していた1つ目の見出しとその配下7項目（末尾の見出し配下12項目のサブセット）をCoworkが直接`Edit`で削除し、内容欠落なく単一化して解消                                              | Cowork直接修正（棚卸り前段階） |
| `COWORK_STATUS.md`/`COWORK_STATUS_CLOSED.md`両ファイルに生じていたファイル名参照破損（タイムスタンプ桁数の欠落、約32箇所） | 実在ファイル一覧との照合により発見。パターン別（一般欠落・特殊欠落2件）に分けてCoworkが直接修正し、全参照がゼロ欠損であることを再検証済み                                                                                      | Cowork直接修正（棚卸し中）    |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* 縮退状態のEllipseに対する選択手段（マーキー選択、図形リスト／レイヤーウィンドウからの直接選択） → 「UI・操作充実フェイズ」で対応
* `hitTest`の楕円境界判定が厳密な楕円上距離ではなく比率近似（`allowedDiff`）である点の精度 → 実害が顕在化した場合に将来検討

---

### Phase02-01「操作モード再設計」（クローズ日：2026-10-06）
* DIR: `_log/dir/261006_2239_DIR_Phase02-00_UI_And_Operation_Enhancement.md`（Phase 02-01節）
* REQ: `_log/req/261006_2244_REQ_Phase02-01_OperationMode_Redesign.md`
* RES: `_log/res/261006_2247_RES_Phase02-01_OperationMode_Redesign.md`（全6タスク、PlanningUpdate・Interruptなし）

| 項目 | 結論 | 対応箇所 |
| ---- | ---- | -------- |
| 「直線ツール」とパレット「直線」が同じ`tool='line'`を指し同時ハイライトされる問題（操作モードと図形種別の混在） | `InputTracker`の状態を`currentMode`（`OperationMode`：`'select'`/`'create'`）と`currentShapeType`に分離。コントロールパネルは「選択」「図形作成」の操作モード専用、パレットは図形種別専用として解消 | タスク1〜4 |
| 図形作成モードへ戻った際の図形種別 | `currentShapeType`をモード切替でリセットしない設計で「前回使った図形」に復帰（初回は直線）。発注者決定 | REQ要件1 / タスク1 |
| 選択モード中（パレット非活性）のパレット内ハイライト | 記憶中の図形種別をハイライトしたままとする（RES設計どおり）。発注者決定 | RES監査時（2026-10-06） |
| `setTool`の引数バリデーション欠如・`createToolClickHandler`の2ボタン限定 | `setMode`/`setShapeType`に未知値の`console.warn`＋無視を導入。`main.js`は`modeButtons`走査ループ＋`getMode()`読み返しで表示同期し、モード追加は`index.html`・`OperationMode`・`modeButtons`への追加のみで対応可能 | タスク1・4 |
| パンモード追加時にクリックで図形が作成される事故の予防 | `handleClick`の作成開始を`currentMode === OperationMode.CREATE`の明示ガードに変更 | タスク1 |
| `line`ツール中のホバー視覚フィードバック欠如 | カーソル形状を導入（作成モード`crosshair`／選択モードでハンドル上・ドラッグ中`move`／図形上`pointer`／その他`default`）。担当は`InputTracker`（`#resolveCursor`/`#updateCursor`）、判定は`hitTestHandle`とホバー状態のポリモーフィック利用のみ | タスク1 |
| `PaletteController.setActiveTool`のモード知識混入 | `setEnabled(enabled)`／`setActiveType(type)`に分割し、パレットは操作モードを知らない構造に。活性判断は`main.js`の責務 | タスク2・4 |
| コントロールパネルのヘッダードラッグ非機能（Phase01-03由来の持ち越し） | 実際はInterrupt `260809_1633`で解消済みの古い記載だった。今回は回帰防止のみとし、テストプレイでドラッグ可能を確認 | テストプレイ（2026-10-06） |
| `currentTool`ガード条件のJSDoc記載漏れ・`'select'|'line'`型注釈 | 新API・新フィールドのJSDocとして実態どおりに更新、旧名称の残存0件を確認。クラスJSDoc（`InputTracker`/`PaletteController`）と`modeButtons`の`@type`も補完 | タスク1・5 |
| `toolButtons`へのボタン追加時はDOM側を先に用意する注意点 | `modeButtons`に引き継ぎ、開発資料4章の`main.js`記述に明記 | タスク6 |
| `PROJECT_ARCHITECTURE.md`の反映 | 4章`main.js`/`InputTracker.js`/`PaletteController.js`の3項目を更新、旧名称の残存0件。CoworkがRES更新予定欄との一致を確認 | タスク6 |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* 選択モード中は図形パレットのヘッダーもドラッグできない（`.disabled`の`pointer-events: none`） → Phase 02-02で判断
* 図形種別一覧の二重管理（`ShapeFactory`/`SHAPE_TYPES`）、古いJSDoc・「ツール状態」表記の残存、カーソル再評価タイミング → Interrupt候補

---

### Phase02-02「ビュー変換（パン・ズーム・グリッド）」（クローズ日：2026-10-18）
* DIR: `_log/dir/261006_2239_DIR_Phase02-00_UI_And_Operation_Enhancement.md`（Phase 02-02節）
* REQ: `_log/req/261008_2031_REQ_Phase02-02_View_Transform.md`
* RES: `_log/res/261008_2150_RES_Phase02-02_View_Transform.md`（全10タスク、PlanningUpdate・Interruptなし。タスク4・9にCoworkの追加注意事項あり）

| 項目 | 結論 | 対応箇所 |
| ---- | ---- | -------- |
| パン機能が未実装（Phase01由来、2026-08-09ユーザー指摘） | 中ボタンドラッグ・スペース＋左ドラッグ・「✋ キャンバス移動」モード（`OperationMode.PAN`）の3経路でパン。パン状態は`InputState`と直交するフラグで持ち、作成途中（`DRAWING`）を保持したままパン可能。終了検知は`window`のcapture購読、左ボタンのパン後の`click`は1回抑止 | REQ要件2 / タスク6・7・8 |
| ワールド座標とスクリーン座標の分離 | `core/ViewTransform.js`を新設し、倍率・オフセットと変換式を一元化。`InputTracker`は`getScreenCoordinate`/`getWorldCoordinate`に分離、`CanvasManager`は`render()`の引数で受け取った`view`とdprを毎フレーム合成 | REQ要件1・7 / タスク1・2・4・5 |
| ズーム・倍率表示・リセット | ホイールでカーソル中心ズーム（約1.1倍刻み、10%〜1000%）。コントロールパネルに倍率表示とリセット。発注者決定（範囲・連続ズーム） | REQ要件3・4 / タスク5・7・8 |
| 背景グリッド | ワールド座標上の細線10/太線100、画面上8px未満で10倍ずつ間引き、線幅は画面上1px一定。発注者決定（自動調整） | REQ要件5 / タスク2 |
| ズーム時のハンドル・当たり判定 | 画面上一定（発注者決定）。当たり判定は`InputTracker`でワールド換算、描画は`drawHandles`/`drawHover`に`viewScale`引数（既定1）を追加し9メソッド契約を更新 | REQ要件6 / タスク3・5 |
| `moveShape`の差分計算のDPI・CSSズーム環境下での誤差（Phase01由来） | 差分をワールド座標で計算。ブラウザズーム125〜150%を含むテストプレイでずれなしを発注者が確認（2026-10-18） | REQ要件8 / タスク5 |
| 起動直後の初回描画が`clearSelection()`の無条件通知の副作用に依存 | 起動時初期化の末尾に`renderCurrentState()`・`syncZoomDisplay()`の明示呼び出しを追加（Cowork監査で発見） | タスク4・8（追加注意事項） |
| `PROJECT_ARCHITECTURE.md`の反映 | 1〜4章を更新（`ViewTransform`新設、座標系とビュー変換の節、各モジュール責務、9メソッド契約）。旧記述の残存0件 | タスク10 |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* ハンドルドラッグの終了検知漏れ・マウスボタン種別未判定、ハンドルドラッグ直後の選択解除（要調査） → Interrupt候補
* 用語「論理座標系」の残存、開発資料3章・`WindowManager`項目の既存記述のズレ → Interrupt／資料監査
* `InputTracker`の肥大化 → Phase 02-03でドラッグ操作の分離を検討（DIRメモに記載）

---

### Phase02-03「範囲選択・複数選択」（クローズ日：2026-10-31）
* DIR: `_log/dir/261006_2239_DIR_Phase02-00_UI_And_Operation_Enhancement.md`（Phase 02-03節）
* REQ: `_log/req/261018_0212_REQ_Phase02-03_Marquee_Multi_Select.md`
* RES: `_log/res/261018_0222_RES_Phase02-03_Marquee_Multi_Select.md`（全12タスク、PlanningUpdate・Interruptなし。タスク6にCoworkの追加注意事項あり）

| 項目 | 結論 | 対応箇所 |
| ---- | ---- | -------- |
| 選択状態の複数化 | `VectorModel`の`#selectedId`を選択集合`#selectedIds`（`Set`）へ。`setSelection(ids)`/`clearSelection()`/`getSelectedIds()`/`isSelected(id)`、一括`moveShapes`/`deleteShapes`（通知1回）、選択矩形API。旧単一選択API（`selectShape`/`getSelectedId`/`moveShape`/`deleteShape`）は互換ラッパー経由で段階移行し削除 | REQ要件1 / タスク3・7・10 |
| 範囲選択（マーキー選択） | 空白から左ドラッグ（スクリーン3px閾値）。判定は「輪郭線の中心線が一部でも掛かれば選択」（発注者決定）、塗り内部は対象外。各図形クラスに第10共通メソッド`intersectsRect`（Line/Rectは厳密、Curve/Ellipseは100分割の折れ線近似）を追加。矩形の正規化は確定処理1箇所のみ | REQ要件2 / タスク1・2・9 |
| 縮退した楕円が選択不可（Phase01-07由来、2026-08-12ユーザー指摘） | 範囲選択で選択・削除可能に（`intersectsRect`は0除算なし）。クリック選択不可の`hitTest`ガードは維持 | REQ要件2 / タスク2・9 |
| 複数選択中の表示・操作 | 全図形のハンドルを表示（発注者決定）。ハンドル描画は全図形描画後の2パス、当たり判定は前面優先。頂点ハンドルは1図形のみ変形、moveハンドル・本体ドラッグは選択集合の全図形を移動。単一選択でも本体ドラッグ可（発注者決定） | REQ要件3・4 / タスク4・7・8 |
| ハンドルドラッグの終了検知漏れ・ボタン種別未判定（Phase02-02由来） | `core/DragTracker.js`を新設し、パン・左ドラッグのライフサイクル（開始ボタン・閾値・`window`のcapture購読による追従/終了・`buttons`による取りこぼし検知・blur中断・click抑止）を一元化。キャンバスの`mouseup`購読を廃止 | REQ要件5・8 / タスク5・6 |
| ハンドルドラッグ直後に選択が外れる（Phase02-02由来・要調査） | 原因はクリック時に古いホバー状態を参照していたこと（輪郭外のハンドルではホバーが`null`）。当たり分類`#classifyPoint`をホバー・押下・クリック・カーソルで共用し、クリックをその場の座標で判定するよう変更。ドラッグ後のclickは抑止 | REQ要件5 / タスク6・7 |
| 「空白部分」の判定にホバー状態を流用（Phase01由来、タッチ非対応の懸念） | 上記の`#classifyPoint`によりクリック時に直接判定するため解消 | タスク7 |
| `InputTracker`の肥大化（Phase02-02由来、DIRメモ） | ドラッグのライフサイクルのみを`DragTracker`へ分離（計画AI判断）。意味の解釈・当たり分類・カーソルは`InputTracker`に残し、セクション区切りで整理。行数は約960行で、再分離候補は`COWORK_STATUS.md`で追跡 | REQ要件8 / タスク5・10 |
| `VectorModel.js`・`InputTracker.js`の古い用語（「論理座標系」「作成中Line」「start/end/move」等） | 両ファイル分は修正済み（図形クラス分は持ち越し） | タスク3・6・11 |
| `PROJECT_ARCHITECTURE.md`の反映 | 1〜4章を更新（`DragTracker`新設、選択集合・選択矩形、ドラッグのライフサイクル・範囲選択の流れ、各モジュール責務、10メソッド契約）。`Line.js`項の頂点表記の誤り（`points[0]`/`[1]`）はCowork監査で発見し発注者が修正 | タスク12 |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* ハンドルの2パス描画による見え方（発注者判断で後回し）、輪郭付近からの範囲選択開始・ハンドル付近の別図形選択の操作感 → 作業での使用感次第
* 図形クラスの「論理座標系」、`draftLine`命名、`WindowManager`の「ツール状態」表記、開発資料の既存記述のズレ → Interrupt／資料監査
* `#segmentIntersectsRect`の4重複、弧の角度可変化時の注意、`InputTracker`の再分離候補、`buttons`の環境依存 → 該当箇所の変更時に対応

---

### Phase02-04「削除UI・キーボードショートカット」（クローズ日：2026-11-01）
* DIR: `_log/dir/261006_2239_DIR_Phase02-00_UI_And_Operation_Enhancement.md`（Phase 02-04節）
* REQ: `_log/req/261031_0331_REQ_Phase02-04_Delete_UI_And_Shortcuts.md`
* RES: `_log/res/261031_2121_RES_Phase02-04_Delete_UI_And_Shortcuts.md`（全8タスク、PlanningUpdate・Interruptなし。タスク5に追加仕様あり）

| 項目 | 結論 | 対応箇所 |
| ---- | ---- | -------- |
| 図形削除UIがなく発見しにくい（Phase01由来） | コントロールパネルに削除ボタン`#selection-delete`を追加。選択集合が空なら`disabled`（`main.js`の`syncDeleteButtonState()`を`model.onChange`へ登録＋起動時に明示呼び出し）。押せない状態は`.tool-btn:disabled`で表し、フロートウィンドウ用の`.disabled`とは使い分け | REQ要件1 / タスク3・4 |
| 削除経路の一本化 | `InputTracker.deleteSelection()`（受理条件：選択モード・`IDLE`・ドラッグ中でない・選択集合が空でない）を削除ボタンと`Delete`/`Backspace`の唯一の経路とした。パン中の削除は受け付けない形に厳格化 | REQ要件1 / タスク2・6 |
| キーボードショートカット | `V`/`P`/`H`（モード）、`1`〜`5`・テンキー（図形種別、他モードからは図形作成モードへ切替）、`Ctrl`/`⌘`+`0`（リセット）・`=`/`;`/テンキー`+`（拡大）・`-`/テンキー`-`（縮小）、`Esc`（作成途中の破棄／選択解除）、`Ctrl`+`A`（全選択、他モードからは選択モードへ切替）、`Delete`/`Backspace`。`event.code`で識別し、Shift併用は拡大・縮小のみ、キーリピートも拡大・縮小のみ実行。UI同期は`applyMode`/`applyShapeType`/`onChange`の既存経路のみ | REQ要件2 / タスク5・6 |
| ショートカットの責務配置・`InputTracker`の`keydown` | `core/KeyboardShortcuts.js`を新設し、対応表`SHORTCUT_BINDINGS`と受理判定のみを担当（操作の実体は`main.js`から注入）。`InputTracker`の`keydown`はスペースパンのみに縮退し、同一キーの二重解釈をなくした。`preventDefault()`は受理したキーのみ（例外：`Ctrl`系エントリがドラッグ中・リピートで実行されなかった場合。タスク5の追加仕様） | REQ要件3 / タスク5・6 |
| テキスト入力中の`Delete`/`Backspace`等の誤爆（Phase01由来） | ショートカット・スペースパンとも`isTextInputElement`で除外。`input`は`type`別判定（`TEXT_INPUT_TYPES`）に変更。IME変換中も除外。確認用の入力欄は置かない（発注者決定） | REQ要件4 / タスク1・5 |
| `PROJECT_ARCHITECTURE.md`の反映 | 1章（`KeyboardShortcuts.js`）、3章（キーボード操作の小項目）、4章（`index.html`項の新設、`main.js`・`InputTracker.js`の更新、`KeyboardShortcuts.js`項の新設）を更新 | タスク8 |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* 実機での目視確認（ブラウザズーム・ページ全選択の抑止、IME、macOS、削除ボタン押下後のフォーカス） → テストプレイ
* `title`属性と対応表の手動同期、`SHAPE_TYPES`の並び順への依存、テキスト入力UI追加時の確認項目、コントロールパネルの余白 → 該当箇所の変更時に対応
* `KeyboardShortcuts`の無効化API、`InputTracker`・`main.js`の肥大化防止、キーボードズームの中心・`WHEEL_ZOOM_STEP`の名称 → 必要になった時点で対応

---

---

### Phase 2「UI・操作充実」フェイズ大番号クローズ（クローズ日：2026-11-01）
* `COWORK_STATUS.md` 2章の未解決事項を、A（Phase 3候補）／B（テストプレイ待ち）／C（条件付き将来）の3区分に再整理。旧区分「A. 次の『UI・操作充実フェイズ』へ持ち越し」「B. さらに将来のPhaseへ先送り」と、Phase02-00時点の割り当てメモ（2026-10-06）は廃止。
* 【解決】`PROJECT_ARCHITECTURE.md`の既存記述のズレ（Phase02-02由来）：2章ShapeData共通プロパティ（`type`/`color`/`isFilled`/`points`は実在せず、実際の共通プロパティは`id`/`strokeColor`/`strokeWidth`、`Line`は`x1/y1/x2/y2`）、3章1.起動処理の列挙漏れ（`ViewTransform`/`WindowManager`/`PaletteController`/`KeyboardShortcuts`）、3章2.の`requestAnimationFrame`描画ループ記述（実装はイベント駆動の同期再描画）、4章`WindowManager`の「ツール状態」表記、4章の記載形式の混在（`main.js`・`InputTracker`をサブ項目形式に統一）を、`PROJECT_PHASE_TRANSITION_CLEANUP.md`の資料監査で修正。
* `_log/req`・`_log/res`・`_log/dir`のPhase 2関連ファイル（REQ 4件・RES 4件・DIR 1件）を`closed/`へ`git mv`でアーカイブ。

---

### Phase03-01「シリアライズ契約」（クローズ日：2026-11-03）
* DIR: `_log/dir/261101_2154_DIR_Phase03-00_Editing_Foundation.md`（Phase 03-01節）
* REQ: `_log/req/261101_2257_REQ_Phase03-01_Serialization_Contract.md`
* RES: `_log/res/261102_0003_RES_Phase03-01_Serialization_Contract.md`（全11タスク、PlanningUpdate・Interruptなし。タスク8に追加仕様あり）

| 項目 | 結論 | 対応箇所 |
| ---- | ---- | -------- |
| 図形種別（`type`）の持たせ方 | 全図形クラスに`type`プロパティを持たせ、値は`ShapeFactory`の受理文字列と一致（`Ellipse`は既存の`'circle'`/`'arc'`を維持）。発注者決定 | REQ要件1 / タスク1・2 |
| `Line`の頂点保持形式 | 内部は`x1/y1/x2/y2`のまま、図形データ（JSON）のみ`points`2点に揃えた。内部の`points`化はパスPhaseで検討。発注者決定 | REQ要件1・2 / タスク1 |
| 図形種別一覧の多重管理（Phase02-01由来・DIR持ち越し） | `ShapeFactory.js`の対応表`SHAPE_REGISTRY`を正本とし`SHAPE_TYPES`を導出・export。`InputTracker`は再export（`KeyboardShortcuts`は無変更）、`PaletteController`は種別一覧を引数で受け取りid規則`palette-${type}`で照合し、不整合を`console.warn`。`index.html`のボタンは静的記述のまま | REQ要件1 / タスク3・4 |
| `ShapeFactory.create()`の例外を呼び出し元が捕捉しない件（Phase01由来・DIR持ち越し） | `create()`の仕様は変えず（プログラムの誤りとして例外のまま）。種別一覧の一本化で受理種別と対応表の食い違いが構造上起きなくなったため解消とした。JSONからの復元は例外を結果オブジェクトへ変換 | REQ要件2・4 / タスク3・5 |
| 図形のシリアライズ契約 | 共通メソッド契約を10→12メソッドに拡張（`toJSON()`・`static fromJSON(data)`）。図形データは`{type, id, points, strokeColor, strokeWidth}`。`Ellipse`の角度は保存しない。`id`は`fromJSON`で検証しない。`strokeWidth`の0以下は不正 | REQ要件2 / タスク1・2 |
| 版番号とマイグレーションの置き場所 | `io/DocumentSerializer.js`を新設。最上位は`{format: "oz-vector-editor", version: 1, shapes}`。マイグレーション表（版n→n+1、引数を書き換えない）と版の追加手順を同ファイルに置く。保存対象は図形データのみ（選択・ホバー・ビュー変換は含めない） | REQ要件3 / タスク5 |
| 未知の図形種別の伝え方 | デシリアライズは例外を出さず結果オブジェクト（`ok`/`shapes`/`skipped`/`error`）を返し、不正な図形のみスキップ。図形単位の`try/catch`は1箇所。03-01時点の伝え方は確認用ウィンドウと`console.warn` | REQ要件4 / タスク5・8 |
| 図形一式の入れ替えとidの扱い | `VectorModel.replaceAllShapes`を新設（idは保存値を使い、欠落・重複は振り直し、`#nextId`を繰り上げ、採番は`#issueId()`に一本化）。入れ替え前の中断用に`InputTracker.abortOngoingOperation()`を新設（`setMode`と中断処理を共用。新旧30通りの比較で最終状態の同一性を確認） | REQ要件5 / タスク6 |
| 確認用の操作手段 | `?dev`時のみ表示する確認用ウィンドウ（`palette/DevPanel.js`＋`index.html`の静的DOM）。`window`への公開はしない。本アプリ初のテキスト入力欄として誤作動防止を確認（自動確認できなかったテンキー・IME・Space残留・コピー＆ペーストは発注者のテストプレイで問題報告なし） | REQ要件6 / タスク8 |
| 原点(0, 0)の表示 | `CanvasManager`にグリッドの直後・図形の背面で軸線（画面上1px）と原点マーク（十字＋円、画面上一定）を追加。可視範囲の計算を共用化し、グリッドの描画結果が不変であることを描画命令522通り・画素比較で確認。初期表示の原点位置（左上）は変更しない（発注者決定） | REQ要件7 / タスク7 |
| `PROJECT_ARCHITECTURE.md`の反映 | 1〜4章を更新。コード追従記述（文言・定数値・コメント位置）は除外するよう指示して反映 | タスク11 |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* 後続サブフェイズへの申し送り（03-02：中断手段の再利用・通知順、03-03：インスタンス重複時のid・既存図形と合わせたid振り直し、03-04：`×`ボタン・確認用ウィンドウの扱い、03-05：一般利用者向けの通知UI） → `COWORK_STATUS.md` 2章P3
* `VectorModel`クラスJSDocの「生成・復元」表記 → 古いJSDoc・用語の修正Interruptにまとめる
* 開発資料の記述量の増加 → Phase 3クローズ時の資料監査

---

### Phase03-02「Undo/Redo」（クローズ日：2026-11-03）
* DIR: `_log/dir/261101_2154_DIR_Phase03-00_Editing_Foundation.md`（Phase 03-02節）
* REQ: `_log/req/261103_1904_REQ_Phase03-02_Undo_Redo.md`
* RES: `_log/res/261103_1911_RES_Phase03-02_Undo_Redo.md`（全7タスク。計画監査の軽微指摘を受けてPlanningUpdate 1回（配線位置の明確化）。Interruptなし）

| 項目 | 結論 | 対応箇所 |
| ---- | ---- | -------- |
| 実装方式 | スナップショット方式（作業データ形式＋選択集合を操作の前後で丸ごと記録）。`core/HistoryManager.js`を新設（importなし・DOM非依存・取得/適用は`main.js`から注入）。逆操作は書かない | REQ要件3・7 / タスク1・3 |
| 記録の単位と時点 | 作成確定・削除・本体移動・ハンドル変形・`?dev`復元を各1件。`InputTracker`が注入された記録先へ`beginEdit`/`commitEdit`を通知（`model.onChange`は使わない）。変化がなければ記録しない（作業データの`JSON.stringify`比較）。ドラッグの中断で残った変化も1件として記録 | REQ要件2・6 / タスク2・3 |
| 履歴の上限 | 100件（`HISTORY_LIMIT`）。発注者決定 | REQ要件1 / タスク1 |
| 作成途中の取り消し | 作成途中の図形だけを破棄し履歴は変えない（`Esc`と同じ）。やり直しは破棄してから実行。発注者決定 | REQ要件4 / タスク4 |
| 適用後の選択状態 | 記録時点の選択集合へ戻す（選択モード以外では空、存在しないidは無視）。発注者決定 | REQ要件3 / タスク3 |
| ショートカット | `Ctrl`+`Z`／`Ctrl`+`Y`・`Ctrl`+`Shift`+`Z`（リピート可）。`KeyboardShortcuts`の`allowShift`（2値）を`ShiftRule`（`FORBIDDEN`/`ANY`/`REQUIRED`）へ拡張 | REQ要件5 / タスク4 |
| ボタンと配置（`_doc/COWORK_STATUS.md` 2章C「余白24px」） | コントロールパネルの削除ボタンの下に「↶ 取り消し」「↷ やり直し」を横並び。押せる/押せないは`model.onChange`と`historyManager.onChange`で同期。図形パレットを`top: 368px`へ下げた。発注者決定 | REQ要件5 / タスク5 |
| 履歴のリセット手段 | `HistoryManager.clear()`を用意（呼び出しは03-04・03-05で接続） | REQ要件1 / タスク1 |
| `PROJECT_ARCHITECTURE.md`の反映 | 1・3・4章を更新（3章に6.履歴を新設）。完了処理で3章6.の通知回数の記述（選択モード以外では1回）を設計AIが訂正 | タスク7・完了処理 |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* 03-03への申し送り（編集操作の追加方法・`ShiftRule`）、03-04への申し送り（`clear()`の呼び出し・`main.js`の肥大化） → `COWORK_STATUS.md` 2章P3

### Phase03-03「複製・コピー＆ペースト」（クローズ日：2026-11-04）
* DIR: `_log/dir/261101_2154_DIR_Phase03-00_Editing_Foundation.md`（Phase 03-03節）
* REQ: `_log/req/261103_2355_REQ_Phase03-03_Copy_Paste.md`
* RES: `_log/res/261103_2359_RES_Phase03-03_Copy_Paste.md`（全6タスク。計画監査の軽微指摘2件を受けて計画書を1回修正。Interruptなし）

| 項目 | 結論 | 対応箇所 |
| ---- | ---- | -------- |
| クリップボード | アプリ内部（メモリ）に作業データ形式で保持。OSのクリップボードは使わない（別タブ不可・再読み込みで消える）。取り消し・やり直しの対象外。発注者決定 | REQ要件1 / タスク3 |
| 置き場所 | `js/edit/`を新設し、`ShapeInserter.js`（作業データ→新しいidで追加・選択・履歴記録。03-05のインポートで再利用）と`ClipboardController.js`（クリップボードとコピー/切り取り/貼り付け/複製）に分割。依存は`main.js → edit → io → core → shapes` | REQ要件1・4 / タスク2・3 |
| idの採番（DIR持ち越し：`commitDraft()`の連番と永続化） | `VectorModel.addShapesWithNewIds`を新設。追加する図形に`#issueId()`で新しいidを採番（`#nextId`は単調増加・03-01で`replaceAllShapes`時の繰り上げ済み）。同一インスタンスの重複は参照で除外 | REQ要件3 / タスク1 |
| ずらし量 | 1段＝ワールド座標20。コピー後は1段目から、切り取り後は0段（元の位置）から、貼るたびに1段ずつ右下へ。複製は常に1段（段数・クリップボードは変えない）。発注者決定 | REQ要件3・4 / タスク3 |
| 選択モード以外での貼り付け | 選択モードへ切り替えてから貼り付け（クリップボードが空ならモードも変えない）。発注者決定 | REQ要件3 / タスク4 |
| ショートカット | `Ctrl`+`C`/`X`（リピート不可）・`Ctrl`+`V`/`D`（リピート可）、すべて`ShiftRule.FORBIDDEN`。`Ctrl`+`D`は常に`preventDefault()`。ボタンは追加しない（発注者決定） | REQ要件6 / タスク4 |
| 履歴（03-02申し送り） | 切り取りは既存の`deleteSelection()`経由、貼り付け・複製は`ShapeInserter`が`beginEdit`/`commitEdit`で囲んで各1件 | REQ要件5 / タスク2〜4 |
| `PROJECT_ARCHITECTURE.md`の反映 | 1・3・4章を更新（3章に7.クリップボードを新設）。完了処理で3章6.の見出しの呼び出し元に`edit/ShapeInserter.js`を設計AIが追記 | タスク6・完了処理 |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* 別キャンバスへの貼り付けの確認・`main.js`の肥大化（418行）→ 2章P3【03-04へ】、インポートでの`ShapeInserter`再利用の前提 → 2章P3【03-05へ】、`paste`/`duplicate`のドラッグ判定・`EditRecorder`の重複定義・未使用の`addShape` → 2章C

### Phase03-04「ブラウザ内のキャンバス管理」（クローズ日：2026-11-04）
* DIR: `_log/dir/261101_2154_DIR_Phase03-00_Editing_Foundation.md`（Phase 03-04節）
* REQ: `_log/req/261104_0046_REQ_Phase03-04_Canvas_Library.md`
* RES: `_log/res/261104_0049_RES_Phase03-04_Canvas_Library.md`（全9タスク。計画監査でチェック0（読み込み完了前の操作が破棄される件）・チェック2（タスク順序で覆い要素がキャンバス操作を止める件）の要修正各1件と軽微指摘を受け、計画書を2回修正。タスク4に追加仕様（書き込み中の自動保存も切り替え前の確定の対象にする）を上乗せ。Interruptなし）

| 項目 | 結論 | 対応箇所 |
| ---- | ---- | -------- |
| 保存先 | IndexedDB（`js/io/CanvasStorage.js`がAPIを呼ぶ唯一のファイル。定数`STORAGE_CONFIG`）。キャンバス記録`{ id, name, updatedAt, document }`＋最後に開いていたキャンバスの識別子。履歴・選択・ビュー変換・クリップボードは保存しない。ビュー変換は保存しない（発注者決定） | REQ要件1 / タスク2 |
| 自動保存 | `historyManager.onChange`を契機に最後の変更から0.5秒後に保存（`AUTOSAVE_DELAY_MS`）。ページ非表示時（`visibilitychange`・`pagehide`）に確定。非同期保存と切り替えの順序を保証（予約時のidと照合・同期的な作業データ取得・生成順の書き込み） | REQ要件2 / タスク3・4・7 |
| キャンバス一覧の管理 | `js/edit/CanvasLibrary.js`（起動時の復元・開く・新規作成・名前の変更・削除・切り替え処理・自動保存・保存失敗の状態`issue`）。切り替えは編集操作として記録せず`historyManager.clear()`と`viewTransform.reset()`を行う（03-02申し送り解消）。クリップボードは切り替えで消えない（段数もリセットしない） | REQ要件3〜5 / タスク3・4 |
| 起動時・読み込み中 | 最後に開いていたキャンバス→最終更新順に読める1枚を開く。なければ新規作成。読み込み完了まで覆い要素`#canvas-loading-cover`でキャンバス操作を止め、`?dev`の復元も受け付けない | REQ要件3 / タスク3・6・7 |
| 名前の変更・削除 | ブラウザ標準の小窓（`prompt`/`confirm`）。最大100文字、重複可、最終更新日時は変えない。開いているキャンバスの削除後は最近更新したものを開き、なければ新規作成（発注者決定） | REQ要件5 / タスク4・5 |
| パレットと呼び出し口 | 開閉式のキャンバスパレット（発注者決定）。`js/palette/PaletteLauncher.js`がボタンとパレットの対応表で開閉を共通化。`js/palette/CanvasPalette.js`が一覧・操作・状態表示。キャンバス名はコントロールパネルと`document.title`に表示。図形パレットの`top`を440pxへ | REQ要件6・7 / タスク5〜7 |
| `main.js`の肥大化（03-02申し送り） | スナップショットの取得・適用を`js/edit/SnapshotAdapter.js`へ切り出し（418→390行）。キャンバス管理の配線追加で最終496行 | REQ要件8 / タスク1・7 |
| 別キャンバスへの貼り付け（03-03持ち越し） | テストプレイで確認済み | テストプレイ |
| `PROJECT_ARCHITECTURE.md`の反映 | 1〜4章を更新（3章に8.キャンバス管理を新設、`edit/`の定義を拡張） | タスク9 |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* ファイル関連操作のキャンバスパレットへの追加・`CanvasLibrary`の再利用・通知UIの統合 → 2章P3【03-05へ・03-04由来】、`×`ボタン・`?dev`の扱い → 2章P3【03-05以降・03-04由来】、`main.js`の行数・型定義の二重化・JSDocと開発資料の軽微な不一致・保存失敗時の切り替え中止等の仕様 → 2章C

### Phase03-05「ファイル入出力」（実装完了日：2026-11-06。テストプレイは2026-11-07に実施し問題なし）
* DIR: `_log/dir/261101_2154_DIR_Phase03-00_Editing_Foundation.md`（Phase 03-05節）
* REQ: `_log/req/261106_1354_REQ_Phase03-05_File_IO.md`
* RES: `_log/res/261106_1401_RES_Phase03-05_File_IO.md`（全8タスク。計画監査で`main.js`と`CanvasPalette`のタスク分割等を修正。テストプレイ項目は5章）

| 項目 | 結論 | 対応箇所 |
| ---- | ---- | -------- |
| 書き出し | `<キャンバス名>.json`をダウンロード（発注者決定：拡張子`.json`、ファイル名＝キャンバス名。作業データ形式は変更なし）。編集状態を変えない | REQ要件1 / タスク1・3 |
| 開く（ファイル） | ファイル名をキャンバス名にした新しいキャンバスとして登録し切り替える。`CanvasLibrary.createCanvasFromShapes`で既存の切り替え処理を再利用。記録は読めた図形を現行版で保存 | REQ要件2 / タスク2・3 |
| インポート | ファイル内の座標のまま追加（発注者決定）。`ShapeInserter.insertDocument`を再利用し1件の編集操作。失敗・追加0件なら図形・選択・履歴・操作モード・作成途中の図形を変えない | REQ要件3 / タスク3 |
| 組み立てと読み書きの分離 | `js/edit/CanvasFileOperations.js`（組み立て・判定・通知の状態。DOMに触れない）、`js/io/DocumentFileIO.js`（Blob・File・ファイル名の変換） | REQ要件7 / タスク1・3 |
| 一般利用者向けの読み込み失敗通知（03-01持ち越し、C-6・C-32・C-34） | パレット内の文言（発注者決定）。`issue`とは別の状態`fileNotice`で持ち、`#canvas-file-notice`へ表示（保存の問題と同時に出せる）。全図形スキップは呼び出し側で読み込み不可と判定（`deserialize`の仕様は変更せず）。`console.warn`は開発者向けに残す。`version: "1"`の見分けにくさは通知に現れないため対応不要 | REQ要件5 / タスク3・4・6 |
| 保存できない環境 | 書き出し・インポートは使える。開く・新規作成は押せない | REQ要件4 / タスク6 |
| `PROJECT_ARCHITECTURE.md`の反映 | 1〜3章（3章に9.ファイル入出力を新設）と`_doc/arch/`の5ファイルを更新 | タスク8 |

**未解決のまま次に持ち越した項目**（`COWORK_STATUS.md`側で追跡中。ここには含めない）:
* テストプレイ未実施 → 2章P3【Phase 3クローズ前・03-05由来】、`main.js`の行数・`FileNotice`の二重化等 → 2章C【Phase03-05由来】

---

### 開発資料の整理（Interrupt扱い。実施日：2026-11-06。発注者判断でP4着手前に実施）
* 実施者：現場設計AI（`PROJECT_PHASE_TRANSITION_CLEANUP.md`2・3章の基準に準拠）。資料の更新は設計AIの担当のためREQ/RESは発行せず、コードは変更していない。実施前の全文はGit履歴（コミット`ba21f24`）で参照できる。
* 発注者が示した基準：第一の目的はハルシネーションの防止、第二がコンテキストの削減。記載基準は`PROJECT_ARCHITECTURE.md`冒頭。
* 確かめ方：`oz-auditor`で資料・JSDoc・コードの3者を照合し、食い違いのうちJSDocの誤りとコードの不具合の疑いは`COWORK_STATUS.md`2章D・Eへ移した。

**`COWORK_STATUS.md`から移した項目**
* 2026-10-06のワークフロー改訂（Interrupt扱い）：NotebookLMの利用を中止し、リード設計AI役もCoworkが担う体制へ移行。DIRは`Phase XX-00`でPhase全体に1本だけ発行し、`Phase XX-01`以降はサブフェイズごとに別セッションでREQ→RES原本を作成する。`NOTEBOOK_HANDOFF.md`は廃止。
* 開発資料の分割（RES `261104_0943`）：`PROJECT_ARCHITECTURE.md`4章本文を`_doc/arch/`のモジュール別15ファイルへ分割。1章の`_doc/arch/`未記載は今回解決。
* 5大図形の完了に伴う「次の図形追加Phase」区分の統合（新規図形クラスの教訓はPhase01-05章）。
* Phase03-01由来の資料の増量（約34KB→約52KB）の懸念：今回の整理で解決。
* `README.md`・`PROJECT_CONSTITUTION.md`の実装AI名「Google Antigravity」のズレ：両ファイルに該当語が無いことを確認して解決（`README.md`のフォルダ構成の古さは未解決で残す）。
* `mouseup`への`stopPropagation`未実装の懸念：`WindowManager.js`に実装済みのため削除。
* Phase 1クローズの記録（2026-08-12）：全7サブフェイズの棚卸し完了、Phase1関連のREQ/RES/DIRを`closed/`へアーカイブ、開発資料を監査。
* Phase 2クローズの記録（2026-11-01）：本ファイルの「Phase 2フェイズ大番号クローズ」章を参照。

---

### Interrupt「P4前の不具合修正とJSDoc・用語の修正」（実施日：2026-11-07）
* REQ: `_log/req/261107_0038_REQ_Interrupt_P4_Prep_Bugfix_JSDoc.md`
* RES: `_log/res/261107_0038_RES_Interrupt_P4_Prep_Bugfix_JSDoc.md`（全11タスク）
* 確かめ方：内蔵ブラウザとローカルサーバーで修正の前後を実測した。保存の失敗は`IDBObjectStore.prototype.put`を例外にして再現した。

| 項目 | 修正前の実測 | 対応 | タスク |
| ---- | ---- | ---- | ---- |
| E-1 キャンバスがウィンドウに追従しない | 2026-11-06に実測済み | `resize()`のpx固定を削除し、表示サイズはCSSに任せる。根が同じ「非表示で読み込むと0×0のまま」も解消する見込み（修正前に0×0は観測。修正後はこの状況を再現できず未確認） | 2 |
| E-2 保存失敗の後に変更が消える | 起きた（切り替えを押すと変更が消えた） | 失敗した変更を保留として保持し、切り替えのたびに再試行して失敗なら止める。読み込み中の編集も確定手順で守る。`beforeunload`で確認する。発注者の決定：移動は止めるだけで、捨てて移る小窓は足さない | 1 |
| E-3 記録を書けない新規キャンバス | 起きた（読めなくなり、再読み込みで一覧から消えた） | 確認の小窓「新しいキャンバスを保存できませんでした。保存しないまま開きますか？」。いいえ＝作らない、はい＝開いて保存できるまで移れない（発注者の決定） | 1・4 |
| E-4 ウィンドウのドラッグの残留 | 起きた（`mouseup`の取りこぼしを合成イベントで再現） | `blur`と`buttons === 0`の`mousemove`で解除 | 3 |
| E-5 `Rect.setVertex`の範囲外 | 起きた（直接呼ぶと`points[null]`ができる。アプリの操作からの経路は無い） | 0〜3の整数以外を無視 | 5 |
| E-6 例外時の停止 | 3件とも例外を注入すると起きた（通常の操作で例外が出る経路は未確認） | `#notifyChange`がリスナーごとに捕捉、`serialize`の例外を書き込みの失敗と同じ扱いに、手順4の`prepareSwitch()`の例外は続行 | 4 |
| E-7 弧のアイコンと描画の向き | アイコン`◠`に対し描画は下半分 | 発注者の決定：アイコンが正しい。描画を上半分へ（保存済みの弧も上下が逆に表示される） | 6 |
| E-8 つぶれた円・弧の判定の不一致 | 起きた（クリックで選べず範囲選択で選べた） | 発注者の決定：クリックでも選べるように（輪郭の折れ線への距離で判定） | 6 |

* **2章D（JSDoc・用語）**：全項目を修正（タスク2・3・5・6で不具合に関わる分、タスク7で`draftLine`→`draftShape`の改名、タスク8〜11で残り）。JSDocの誤りを補っていた開発資料の記述は、JSDocで分かるようになった分を削除した（切り替え処理の手順の細則・`#isSwitching`の区間・`issue`の種類と解除条件・`replaceAllShapes`/`addShapesWithNewIds`の契約など）。
* **`COWORK_STATUS.md`から削除した項目**：2章D・E全件、2章Cの「非表示で読み込んだ場合」。

### Interrupt：フロートウィンドウの×の整理と、原点を表示領域の中央に置く初期表示（2026-11-07）
* REQ：`_log/req/261107_1357_REQ_Interrupt_Window_Close_View_Center.md`／RES：`_log/res/261107_1357_RES_Interrupt_Window_Close_View_Center.md`（TASK1で実装）。
* **×（旧C-46）**：コントロールパネル・図形パレットの×を削除。キャンバスパレットは現状維持。`?dev`の確認用ウィンドウは×で閉じる（開き直しは再読み込み）。確認用ウィンドウは`?dev`のときだけ表示する形で残すと発注者が決定。
* **原点の初期表示**：開く・新規作成・開く（ファイル）・起動時の復元・ビューのリセット（`Ctrl`+`0`・ボタン）で、原点をキャンバス要素全体の中央・倍率100%に置く。インポートでは表示を変えない。ウィンドウの大きさの変更には追従しない。**Phase 03-01の「初期表示・リセット時の原点はキャンバス左上」という決定を変更した。**
* 確かめ方：内蔵ブラウザで起動時の復元・リセットボタン・`Ctrl`+`0`（合成イベント）・新規作成・一覧から開く・確認用ウィンドウの×を確認。発注者のテストプレイでOK。
* **`COWORK_STATUS.md`から削除した項目**：2章P3の×ボタン（C-46）・確認用ウィンドウを残すかの判断。

---

### Phase 3「編集基盤」フェイズ大番号クローズ（クローズ日：2026-11-07）
* 棚卸しの対象：Phase 3期間のRES 8本（`261102_0003`〜`261106_1401`のサブフェイズ5本、Interrupt `261104_0943`・`261107_0038`・`261107_1357`）。開発資料の整合確認はコミット`06b430e`で実施済み。
* 【解決】Phase03-05のテストプレイ未実施（旧2章P3）：2026-11-07に発注者が実施し問題なし（RES `261106_1401` 5章の確認項目）。
* 【解決】フロートウィンドウの見出しの高さの目視確認（RES `261107_1357` 6章）：テストプレイでOK。
* 【破棄】取りこぼし4件（発注者決定：使っていて気になったらその時にInterruptで対応する）
  * `Space`を押したまま名前の変更・削除・ファイル選択の小窓を開き、表示中に離すと`grab`カーソルが残る（次の`Space`・`blur`で解消。RES `261104_0049`・`261106_1401` 5章）。
  * `event.code`による識別のため、QWERTZ・AZERTY配列では`Ctrl`+`Z`/`Y`が刻印どおりに動かない（対象は日本語・US配列。RES `261103_1911` 5章）。
  * `'unavailable'`の未保存は、取り消しで元の内容へ戻しても偽へ戻らない（REQの定義どおり。RES `261107_0038` 5章）。
  * 長いファイル名の読み込み失敗通知でパレットが伸び、画面の低い環境で下部が画面外に出うる（RES `261106_1401` 5章）。
* 【破棄】`COWORK_STATUS.md` 2章のPhase 3由来の項目（発注者決定：同上。参照用に要点を残す）
  * 【B・Phase03-04】覆い要素の表示中は`Ctrl`+ホイールでブラウザ自体の拡大縮小が起きうる（RES `261104_0049` 5章）。
  * 【B・RES `261107_0038`・未確認】実際の容量超過、`beforeunload`の小窓が実際に出ること、実マウスのタブ切り替え中のドラッグ（E-4）、非表示で読み込むと0×0のまま残る件の解消。
  * 【B・RES `261107_0038`・操作感】`⚠ `と保存失敗の文言は次の自動保存の成功まで残る（新規作成の確認で「いいえ」の後、失敗中に開いているキャンバスを削除した後も）。
  * 【B・内蔵ブラウザの制約】Claudeデスクトップアプリの内蔵ブラウザは`window.prompt`に対応せず、キャンバス名の変更（✎）は動かない。コードは変えないと発注者が決定（2026-11-07）。自動操作で確かめるときは`window.prompt`を差し替える。
  * 【C・性能】起動時に全キャンバスの作業データを一度読み出す。巨大なファイルの読み込みの最適化・サイズ制限なし（RES `261106_1401` 5章）。
  * 【C・`main.js`の肥大化】526行。配線を追加する場合は`// 7.6.`ブロックの別モジュール化、注入オブジェクトの組み立ての分離を検討（Phase02-04由来の`KeyboardShortcuts`の有効/無効APIの項は2章Cに残した）。
  * 【C・`ShortcutActions`】`paste`/`duplicate`はドラッグ中を自ら判定しない（ボタン等から呼ぶ場合は呼び出し側で判定）。未使用の`VectorModel.addShape`（RES `261103_2359` 5章）。
  * 【C・型定義の二重化】`EditRecorder`・`Snapshot`・`CanvasLibraryState`・`FileNotice`がそれぞれ2ファイルにある（形を変える場合は両方を揃える）。
  * 【C・`CanvasLibrary.js`】約1200行（分割しない方針）。`#enterCanvas`に入る前の予期しない例外で`#isSwitching`が真のまま残る等（RES `261107_0038` 5章）。
  * 【C・保存の制約】保存できない状態が続くと別のキャンバスへ移れない（発注者の決定）。名前の変更の失敗は再読み込みで古い名前へ戻る。一部の図形を読めずに開いたキャンバスは編集すると読めなかった図形が保存から消える。
  * 【C・`CanvasFileOperations`】表示同期のリスナーが例外を投げると処理中のフラグが真のまま残る（RES `261106_1401` 5章）。
* 資料・JSDocに注意書きとして載っているため棚卸しの対象外とした設計メモ（例：ビューの回転時の可視範囲計算、履歴のメモリ量、`onversionchange`、`file://`での保存先）は、`_doc/arch/`の各ファイルを参照。
* DIR変更提案（親セッションへ）：Interrupt `261107_1357`による「初期表示・リセット時の原点は左上」（Phase03-01の決定）から「表示領域の中央」への変更を、DIRの変更履歴へ記録する。

### Phase04-04「OZ Engineでの表示確認と往復」（完了日：2026-11-09。テストプレイ実施済み、問題なし）
* REQ `_log/req/261109_1856_REQ_Phase04-04_Engine_Roundtrip.md`、RES `_log/res/261109_1902_RES_Phase04-04_Engine_Roundtrip.md`。
* 決定（発注者、261109）：スプライトのJSON（`<名前>.json`）の出力をやめ、エディタの「開く」「インポート」でも読まない（「`.json`＝作業データファイル、`.js`＝スプライト」と1対1にするため）。確認用ページもJSだけを表示する。書き出し形式の版（`formatVersion`）は1のまま。
* エンジンとの約束（エンジンは既定のexportの`draw(ctx)`だけを読む、版やexportの形を変えるときは連絡票を出す等）を`PROJECT_ARCHITECTURE.md`2章「スプライト（書き出し形式）」へ書き足した。エンジンからの返信`_doc/BRIDGE_FROM_ENGINE.md`は削除した（要点は2章へ移した）。
* 解消した懸念：「出力（エンジン用）」の2ファイル連続ダウンロードによる複数ダウンロードの許可（Phase04-02由来）、確認用ページでJSONを描くときの描画処理の食い違いの可能性（Phase04-03由来）。
* 完了処理で、`_doc/arch/14_edit.md`の`CanvasFileOperations`の依存の一覧に`FileContentReader`が抜けていた記載漏れを直した（発注者了承）。

### Phase 4「薄い書き出し」フェイズ大番号クローズ（クローズ日：2026-11-09）
* 棚卸しの対象：Phase 4期間のRES 4本（`261107_2041`・`261107_2156`・`261109_0003`・`261109_1902`。Interruptなし）の5章と「開発資料の更新予定」。各サブフェイズの完了処理で開発資料へ反映済みのため、調査（Survey）は行っていない。発注者の指示（「問題がなければクローズまで」、2026-11-09）により、Phase 3の扱い（使っていて気になったらInterruptで対応する）にならって親セッションが仕分けた。
* 【解決】`PROJECT_ARCHITECTURE.md`2章「エディタで開くときの規則」の「読み込み不可」の項に、JSON全体の判定規則が重なっていた件（RES `261109_1902`）：Phaseクローズで清書した。
* 【解決】スプライトのJSONの2ファイル連続ダウンロード・確認用ページでJSONを描くときの描画処理の食い違い（RES `261107_2156`・`261109_0003`）：Phase04-04でスプライトのJSONをやめて解消（上の「Phase04-04」章）。
* 【破棄】低優先の項目（参照用に要点を残す）
  * `sprite-check.html`の`#check-canvas-area`の`position: relative`は効果のない指定（RES `261109_0003` 5章）。
  * `CanvasFileOperations`の`#runReadOperation`のJSDocが「読み取り＋デシリアライズ」のままで、入口が`FileContentReader.deserializeFromText`であることを明記していない（実態との食い違いはない。RES `261109_0003`）。
  * 確認用ページでJSONを選んだ場合と、JSだが既定のexportがスプライトでない場合は同じ区分`notSprite`・同じ文言になる。`SpriteCheckInspector.parseText`の`value`は使われなくなったが戻り値の形は変えていない（RES `261109_1902` 5章）。
  * エディタでスプライトのJSONを選んだときの`console.warn`は`DocumentSerializer`の「作業データ形式が一致しません」になる（通知は`readFailed`。`DocumentSerializer`にスプライトの識別子を持ち込まない制約は開発資料2章にある。RES `261109_1902` 5章）。
* 【2章から外した・開発資料が正本】確認用ページで無限ループするJSを選ぶとページが固まる件（`_doc/arch/17_sprite_check.md`）。
* 2章Cに残したもの：線の太さが無い図形を2pxとして読み込む（Phase 4の後のInterrupt候補）、書き出したJSの描画処理と各図形の`draw`の手での同期、既定のexportの浅いコピー、スプライトのJSの取り出しが書き出した形に頼ること。
* RES 5章のその他の設計上の注意（`package.json`を置かないこと・Node.jsの版、テストの補助モジュール、マイグレーションのテストの追加時期、外枠の近似、ES2019以降の前提、`file://`での開き方等）は開発資料（`PROJECT_ARCHITECTURE.md`・`_doc/arch/16_test.md`・`17_sprite_check.md`等）に載っているため棚卸しの対象外とした。

### Phase05-01「図形クラスの共通の関数の切り出し」（完了日：2026-11-09。テストプレイ実施済み、問題なし）
* 【解決】図形クラスの重複（`#segmentIntersectsRect`・`#validateData`が`Line`/`Curve`/`Rect`/`Ellipse`の4ファイルに重複。Phase02-03由来）：共通モジュール`js/shapes/ShapeGeometry.js`（点と線分の距離・線分と矩形の交差・2次ベジェの点）と`js/shapes/ShapeDataValidation.js`（`fromJSON`の共通項目の検証）へ切り出した。継承ではなく関数の切り出し（発注者の決定）。式の異なる`Ellipse.#distanceToOutline`は置き換えていない。切り出しの前に`test/shapes/`へ4クラスの当たり判定と`fromJSON`のエラー文のテストを追加。REQ `261109_2107`・RES `261109_2115`。詳細は`_doc/arch/12_shapes.md`。

### Phase05-02「パスの図形」（完了日：2026-11-10。テストプレイ実施済み、問題なし）
* 【解決】`validateShapeData`の頂点数が固定の数しか受けない件（Phase05-01由来）：第4引数を`number | { min }`に拡張した（既存4クラスの呼び出し・エラー文は不変）。パスの図形`js/shapes/Path.js`（図形種別`'path'`。図形データに`closed`・`segments`を足す）を、`ShapeFactory`の読み込み専用のエントリ（`create: null`。`SHAPE_TYPES`は5種のまま）として追加。書き出しは版1の`polyline`で表し、`formatVersion`・作業データの版は上げていない。REQ `261110_1007`・RES `261110_1037`。詳細は`PROJECT_ARCHITECTURE.md`2章・`_doc/arch/12_shapes.md`・`10_ShapeFactory.md`。

### Phase05-04「端点へのスナップと描き足し」（完了日：2026-11-10。テストプレイ実施済み、問題なし）
* 【解決】Phase05-03由来の「結合の規則を05-04で使い回す」件と、発注者の宿題（2026-11-10。線を引くとき端点の近くでハンドルを表示し、その線の続きとして描けるようにする）、Phase05-02由来の「描き足し・閉じる処理でのパスの区間の要素数の不変条件」の注意：直線を描くとき・端点のハンドルをドラッグするときに、結合できる線（直線・開いたパス）の端点へ画面上8px以内で吸い付き、中を青で塗った正方形を表示するようにした。描き足しは元の線のidを保ち、2本をつなぐ場合は05-03の結合の規則（奥の線が基準・新しいid）、閉じる場合は05-03の閉じる規則に揃えた。規則は`js/shapes/PathJoinRules.js`（端点を指定してつなぐ入口・描き足しの入口を追加）と新設`js/shapes/EndpointSnapRules.js`、手順は新設`js/edit/EndpointSnapper.js`（`main.js`が生成して`InputTracker`へ注入）、表示の点は`VectorModel`、`replaceShape`に`select`引数を追加。REQ `261110_1430`・RES `261110_1514`。詳細は`PROJECT_ARCHITECTURE.md`3章11.・12.と`_doc/arch/12_shapes.md`・`14_edit.md`・`06_InputTracker.md`。

### Phase 5「パスの基礎」フェイズ大番号クローズ（クローズ日：2026-11-10）
* 棚卸しの対象：Phase 5期間のRES 4本（`261109_2115`・`261110_1037`・`261110_1147`・`261110_1514`。Interruptなし）の5章と「開発資料の更新予定」。各サブフェイズの完了処理で開発資料へ反映済みのため、「開発資料の更新予定」に未反映のものはない。DIRは`_log/dir/closed/261109_2044_DIR_Phase05-00_Path_Basics.md`（決めたことは変更履歴）。
* 【破棄】低優先の項目（発注者の決定、2026-11-10。参照用に要点を残す）
  * 直線の描き終えの吸い付きは直前のカーソル移動の照会結果を使うため、中ボタンのパンの後にカーソルを動かさずに描き終えると、表示が消えたままパン前の照会結果で描き足し・結合になり得る（ホイールのズームは表示を消さない）。テストプレイでは問題なし（RES `261110_1514` 5章）。
  * `validateShapeData`は頂点を`forEach`で調べるため、穴のある`points`配列を検査せずに通し`TypeError`になる。作業データファイルからは起きず、オブジェクトを直接渡しても`DocumentSerializer`で図形単位のスキップになる（RES `261109_2115` 5章）。
  * `SpriteSerializer`の`polylineRange`は頂点の配列を展開して`Math.min`・`Math.max`へ渡すため、頂点数がおおむね10万点以上のパスでは書き出しで例外になり得る（パスの頂点数に上限は設けない。RES `261110_1037` 5章）。
  * RES 5章のみにあった項目：`Ellipse.hitTest`の比率の式は許容幅ちょうどの点で`false`になり得る（既存の振る舞い。テストは余裕を持たせた値で確かめる）。`quadraticBezierPoint`が呼び出しごとに新しいオブジェクトを返す割り当て（テストプレイで体感の変化なし）。計画時のNode.jsの版（v24.15.0）が`_doc/arch/16_test.md`の記載（v24.20.0）と違う件（v24.15.0でも全件成功。RES `261109_2115` 5章）。削除ボタンが行の半分の幅・中央寄せになった見た目の変化（テストプレイで確認。RES `261110_1147` 5章）。吸い付きの表示の枠の色・太さ（テストプレイで問題なし。RES `261110_1514` 5章）。
* 【2章から外した・開発資料が正本】`JOIN_TOLERANCE_SCREEN_PX`と`InputTracker`の`hitTolerance`が同じ5pxで別の定義である件（`_doc/arch/12_shapes.md`）。`main.js`の行数と配線ブロックの切り出しの検討（`_doc/arch/02_main.md`）。`resolveEndpointHandle`が「頂点の番号＝`points`の番号」に依る件（`_doc/arch/12_shapes.md`）。
* 2章に残したもの：曲線の結合と区間の削除（パスの編集。発注者の宿題）、曲線の区間と書き出し形式の版上げ（パスの編集。`Path.js`の区間の判定の共通化の見直しを含む）、吸い付きの対象を広げるときの区別（精度）、`InputTracker`約1310行の再分離と吸い付きの作業用フィールドの寿命（精度）、吸い付きの照会の性能（2章Cの性能の項）。
* 開発資料の整合確認：調査（Survey。RES `261110_1645`。Phase 5期間に追加・変更された`PROJECT_ARCHITECTURE.md`と`_doc/arch/`の記述を実コードと照合）で行った。相違は1件で、`PROJECT_ARCHITECTURE.md`3章12.「注意（パン／ズームの後）」の「ズームは表示を消さない」が、端点のハンドルを閾値を超えてドラッグしている最中のズーム（照会し直し、吸い付く距離を新しい表示倍率で換算し直すため、吸い付きが外れて表示が消え得る）に当てはまらなかった。コードは変えず、発注者の決定（2026-11-10）により資料の文を実際の動きに合わせて直した。上の【破棄】の「ホイールのズームは表示を消さない」は描いている途中の話で、引き続き正しい。相違ではない読み方の分かれ得る点（`canJoin`が真でも結合が何も起こさない選択がある等）はRESの4章・6章に残した。

### Phase06-01「塗り・線なしのデータと描画」（完了日：2026-11-11。テストプレイ実施済み、問題なし）
* 【解決】Phase04-02由来の「エディタ側でも線の太さ（`strokeWidth`）が無い図形を2pxとして読み込む」（発注者の意向・Interrupt候補）：キーが無い（`undefined`）場合だけ2pxとして読むようにした（値があって0以下・`null`・文字列等は従来どおり不正）。既定値は`js/shapes/ShapeDataValidation.js`の非公開定数（`io/SpriteSerializer.js`の`DEFAULT_STROKE_WIDTH`と同じ値であるべき）。あわせて図形データに`fillColor`（色の文字列または`null`。キーが無ければ`null`）・線なし（`strokeColor: null`）を足し、塗れる形（矩形・円・閉じたパス。共通メソッド契約の第14メソッド`isFillable()`）だけを塗る。作業データの版・書き出し形式の版をどちらも2に上げた（版1→版2の移行は`fillColor: null`を設定）。`DRAW_SOURCE`も塗りに対応し、線なしの要素は外枠を広げない。結合・描き足し・閉じるの塗りは基準の線Aのもの。REQ `261111_1828`・RES `261111_1913`。詳細は`PROJECT_ARCHITECTURE.md`2章・`_doc/arch/12_shapes.md`・`15_io.md`・`16_test.md`。

### Phase06-02「プロパティパネル（図形の段）と既定の色」（完了日：2026-11-12。テストプレイ実施済み、問題なし）
* 【解決】Phase06-01由来の「線の太さ2pxの定義が3種類ある。『直前に使った値』を入れるときに3つ目（図形クラスのコンストラクタの既定値）の扱いを決める」：新しく描く図形の既定の太さは`core/VectorModel.js`の`DEFAULT_NEW_SHAPE_STYLE.strokeWidth`を唯一の定義とし、`startDraft`が生成直後に直前に使った値を当てる。コンストラクタの既定値は「引数を省略して生成したときの値」として残し、読み込み・書き出しの既定値は変えていない（4つの定義の位置づけは`PROJECT_ARCHITECTURE.md`2章）。
* 【一部解決】Phase06-01由来の「見えない図形（線なしで塗れない形）をプロパティパネルで許すか」：許すと決めた（発注者、2026-11-12）。選び方は06-03で決める（本ファイル2章Dに残した）。
* 【一部解決】Phase02-04由来の「`checkbox`/`color`等にフォーカス中はショートカットが効き、`Space`がパンになる」：`checkbox`・`color`は`InputTracker.js`の`isSpaceOperatedInputElement`で対応した（`Space`でパンせず`Ctrl`なしのショートカットを止める。`Ctrl`のショートカットは効く）。`range`等は2章Cに残した。
* 実装の内容：常に表示するフロートウィンドウ「プロパティ」に「図形」の段を足し、選択中の図形の線の有無・線の色・太さ（整数1〜100）・塗りの有無・塗りの色を表示・変更できるようにした（複数選択は一番手前の値＋「混在」、塗れる形だけに塗りを反映、色を選ぶとその項目を「あり」にする、ピッカー1回分で取り消し1回）。何も選んでいないときは「次に描く図形」の値（直前に使った値。保存しない）を表示・変更する。規則は新設`js/edit/StylePanelRules.js`、手順は新設`js/edit/ShapeStyleEditor.js`、DOMは新設`js/palette/PropertyShapeSection.js`、直前に使った値とスタイルの書き換えは`VectorModel`。REQ `261112_1130`・RES `261112_1151`。詳細は`PROJECT_ARCHITECTURE.md`2章・3章13.と`_doc/arch/02_main.md`・`13_palette.md`・`14_edit.md`。

### Phase06-03「塗った内側の当たり判定」（完了日：2026-11-12。テストプレイ実施済み、問題なし）
* 【解決】Phase06-01・06-02由来の「見えない図形（線なしで塗れない形、線も塗りもない図形）の選び方」：今のまま変えないと決めた（発注者、2026-11-12）。輪郭付近のクリック・範囲選択・全選択で選べ、ホバーの強調・ハンドルが出る。内側の当たりは塗られていないため常に偽。
* 【解決】Phase06-02由来の「`js/shapes/ShapeDataValidation.js:18`の`DEFAULT_STROKE_WIDTH`のJSDocの食い違い」：JSDocを直し、`PROJECT_ARCHITECTURE.md`2章・`_doc/arch/12_shapes.md`の「JSDocの食い違い」の記述を削除した。
* 【解決】Phase06-01由来の「内側の当たり判定は`isFillable()`を正本にし、書き出し側と食い違わないこと」：`hitTestFill`は`draw`の塗る条件（`isFillable() && typeof fillColor === 'string'`）と同じ条件で判定する。
* 実装の内容：共通メソッド契約に第15メソッド`hitTestFill(x, y)`を足した（許容誤差なし・境界を含まない。矩形・閉じたパスは新設`ShapeGeometry.isPointInPolygonNonzero`（nonzero）、円は楕円の式、直線・曲線・弧・開いたパスは常に偽）。当たり分類の規則を新設`js/core/PointHitRules.js`へ切り出し、「見た目どおり」（選択集合の図形のハンドル → 選択集合の図形の輪郭・手前優先 → 手前から輪郭または塗った内側）にした（発注者、2026-11-12）。塗りのない輪郭どうしの重なりは奥から手前に変わった（了承済み）。選択集合外の図形を押してそのままドラッグしても動かない・範囲選択は輪郭のみ・`Ellipse.hitTest`の近似は見直さない、は今のまま。REQ `261112_1503`・RES `261112_1513`。詳細は`PROJECT_ARCHITECTURE.md`3章3.・`_doc/arch/12_shapes.md`・`18_PointHitRules.md`・`16_test.md`。

### Phase06-05「OZ Engineとの往復」（完了日：2026-11-12。エンジン側で表示確認済み、発注者のテストプレイ（PC・スマホ）OK）
* 機体の絵（手書きの`ship.js`と同じ座標の凹型の閉じたパス＋円2つ。白の塗りのみ・線なし）はAIが作業ファイル`ship.ozve.json`として用意し、発注者がエディタで開いて「出力（エンジン用）」で書き出した（発注者の決定。エディタで描く確認はしていない）。確認用ページ・エディタの背景は白のままとし（背景の切り替えは足さない。発注者の決定）、確認用ページでは外枠・情報欄だけを確かめ、見た目はエンジンの画面で確かめた。
* 連絡票`D:\ozlab\ozengine-web\_doc\BRIDGE_FROM_VECTOREDITOR.md`で、書き出し形式の版2・`draw(ctx)`の約束が変わらないこと・`ship.js`の置き換えの依頼・Phaseを名前で指す取り決めを伝えた。往復は1回で完了。
* エンジンからの返信`_doc/BRIDGE_FROM_ENGINE.md`の要点（返信は取り込み後に削除。コミットはしていない）：エンジンの`assets/sprites/ship.js`を書き出しファイルで置き換え（改行コードのみCRLFに変換）、エンジンのコード（`js/`・`oz/`）の変更なしでタイトル・プレイの両方に表示された。手書きとの画素比較では円のふちのぼかしだけがわずかに違う（目で見てわかる差ではない。手書きの`arc`と書き出しの`ellipse`の違いと推測、原因は未確認）。`ctx`の`fillStyle`等に左右されず、`ctx`の状態も元に戻ることを確認。エディタ側の直しはなし。エンジン側の資料は`PROJECT_ARCHITECTURE.md` 4章の`assets/sprites/*.js`の行を「エディタの書き出しファイルで、手で編集しない」に変えた。`oz/ENGINE_API.md` 23章は形式を書き写していないため変更なし。エンジンの`_doc/PROJECT_MILESTONE.md`に残るエディタのPhaseの番号（「P5」3か所・「P7」1か所）はエンジンのリード設計のセッションが後で直す。
* 開発資料：`PROJECT_ARCHITECTURE.md` 2章「エンジンとの約束」の(a)を実態（参照元はエンジンの`oz/ENGINE_API.md` 23章）に直し、(c)に版2の連絡済みを、(d)にエンジンの`ship.js`は本アプリの書き出しで手で編集しない・直すときは本アプリで開いて書き出し直すことを足した。REQ `261112_2119`・RES `261112_2122`。

### Phase 6「着色」フェイズ大番号クローズ（クローズ日：2026-11-12）
* 棚卸しの対象：Phase 6期間のRES 5本（`261111_1913`・`261112_1151`・`261112_1513`・`261112_1936`・`261112_2122`。Interruptなし）の5章（06-05は6章）と「開発資料の更新予定」。各サブフェイズの完了処理で開発資料へ反映済みのため、「開発資料の更新予定」に未反映のものはない（要点の文字列で確認）。DIRは`_log/dir/closed/261111_1822_DIR_Phase06-00_Coloring.md`（決めたことは変更履歴）。
* 【破棄】RES 5章のみにあった低優先の項目（発注者の決定、2026-11-12。使っていて気になったらその時にInterruptで対応する。参照用に要点を残す）
  * 作業データファイルから読んだ小数の太さ（2.5等）は、プロパティパネルの太さの欄で`:invalid`の見た目になり、矢印のキーで整数へ寄る（RES `261112_1151` 5章）。
  * 画面幅がおよそ1104px未満・728px未満でプロパティパネルが他のウィンドウと重なる・はみ出す（`index.html`のCSSのコメントに記載あり。RES `261112_1151` 5章）。
  * `NumLock`を切ったテンキーの`Home`・`PageUp`等は重なり順の操作にならない（RES `261112_1936` 5章）。
  * 重なり順の操作で何も変わらなかったときは`preventDefault()`しないため、キャンバスの一覧（`.canvas-list`）の中のボタンにフォーカスがあると`PageUp`等で一覧がスクロールし得る（RES `261112_1936` 5章）。
  * 押せない重なり順のボタンでは`title`のツールチップが出ないブラウザがある（RES `261112_1936` 5章）。
  * 奥へ移した図形のホバーの強調が、手前の図形の塗りに隠れる（RES `261112_1936` 5章）。
* 【2章Cへ追加】プロパティパネルの「図形」の段の表示の同期が`model.onChange`ごとに`getPanelView`と`render`を行う件（性能。RES `261112_1151` 5章）。2章Cの「性能」の項に足した。
* 【2章から外した・開発資料が正本】Phase06-02のREQからの逸脱（ドラッグ中のパネルの変更を拒まない。`PROJECT_ARCHITECTURE.md`3章13.）。図形の一覧のPhaseで`VectorModel.reorderShapes`を使うときの注意（`PROJECT_ARCHITECTURE.md`3章14.・`_doc/arch/03_VectorModel.md`・`_doc/arch/14_edit.md`）。`Ellipse.hitTest`の式を変えるとき・弧の塗りや回転を入れるときの`hitTestFill`との関係、パスに曲線の区間を足すときの`hitTestFill`の分岐（`_doc/arch/12_shapes.md`）。あわせて、空になった2章の区分D（着色のPhaseの後続サブフェイズで拾う）と、解決済みの括弧書き（スプライトの書き出しの塗り、入力欄の`checkbox`・`color`）を整理し、`InputTracker.js`の行数を実測の1305行に直した。
* 2章に残したもの：重なり順のボタン・パネルの表示の同期の性能（2章Cの性能の項）。Phase 6で触れた既存の項目（曲線の区間と書き出し形式の版上げ、`InputTracker`の再分離、`Ellipse.hitTest`の近似、入力欄の規則、スプライトの書き出しの手での揃え、`CodeExporter.assembly.test.js`の古いPhase番号）は内容を保ったまま残した。
* 開発資料の整合確認：調査（Survey。REQ `261112_2250`・RES `261112_2250`。Phase 6期間（`433ae2f`→`c9630a0`）に追加・変更された`PROJECT_ARCHITECTURE.md`と`_doc/arch/`の14ファイルの記述を実コードと照合）で行った。相違はなく、行数の記載（`main.js` 681行・`InputTracker.js` 1305行）も実測と一致した。相違ではないが読み方が分かれる記述5件（`ShapeStyleEditor.finishColorPreview`は戻り値が無い、`VectorModel.updateShapeStyles`は見つかった図形を数える、「重なり順」の段のルートidと中の要素の接頭辞、太さの欄の「混在」は`placeholder`、`user-select: text`は`?dev`の確認用ウィンドウにも付く）と、範囲外で見つかった古い記述1件（`_doc/arch/15_io.md`の`DocumentSerializer`の呼び出し元が「`edit/`の全クラス」。実際は5クラス）は、発注者の決定により資料側で直した。エンジン側との約束(a)〜(d)はリポジトリの外のため照合の対象外。

### Phase07-01「画面の骨組み」（完了日：2026-11-13。テストプレイ実施済み、問題なし）
* 【解決】Phase02-01/02由来の「選択・キャンバス移動モード中は図形パレットが`.disabled`（ウィンドウ全体に`pointer-events: none`）のためヘッダーもドラッグできず、半透明で背景グリッドが透ける」：図形パレットをツールパレットへ統合した。ツールパレットはどの操作モードでも半透明にならず、ボタンを押せ、ヘッダーで動かせる。`.disabled`クラスはCSSごと削除した。
* 【解決】「コントロールパネルの高さ」（ボタン・行を足すと図形パレットと重なる。`#window-shape-palette`の`top`の手動調整）：コントロールパネルと図形選択パレットをなくし、中身をツールバー・ステータスバー・ツールパレットへ移したため解消した。
* 【決定】（発注者、2026-11-13）キー`P`は最後に使っていた図形を描く状態にする（数字キー・`V`・`H`は今のまま）／ツールバー・ステータスバーは幅が狭くても1行のままで右側が切れる／フロートウィンドウはツールバー・ステータスバーへ重ねて置け、ウィンドウが手前に出る（動かせる範囲の制限なし）／アイコンは今の絵文字・記号を使い、表示のリセットは🎯。
* 実装の内容：画面を上端のツールバー（📁↶↷🗑🔗）・下端のステータスバー（キャンバス名・表示倍率・🎯）・その間のキャンバスの領域・フロートウィンドウのツールパレット（🖱✋／〜◠▭◯。縦1列）へ組み替えた。図形のボタン1回でその図形を描く状態になる（数字キーと同じ関数`selectShapeTool`）。操作モード（3値）と図形種別の内部の持ち方、`SHORTCUT_BINDINGS`、`InputTracker`のロジックは変えていない。画面の領域の寸法は`index.html`の`:root`のカスタムプロパティが唯一の定義箇所。押し込みにするツールの規則は新設`js/core/ToolRules.js`（`test/core/ToolRules.test.js`）、DOMは新設`js/palette/ToolPalette.js`、`js/palette/PaletteController.js`は削除。既定の位置はツールパレットが左上、キャンバスパレットが右上、プロパティパネルがその左隣、`?dev`の確認用ウィンドウがツールパレットの右隣。REQ `261113_1733`・RES `261113_1742`。詳細は`PROJECT_ARCHITECTURE.md`1章・3章と`_doc/arch/01_index_html.md`・`02_main.md`・`13_palette.md`・`19_ToolRules.md`。
* DIRのメモとの食い違い（仕様への影響なし）：DIRの07-01のメモは「今の数字キーは図形種別だけを変え、操作モードは変えない」としていたが、実際は以前から、数字キーは図形作成モード以外なら図形作成モードへ切り替えてから図形種別を変える。REQは実際の動きに合わせた（親セッションへ訂正を提案）。

### Phase07-02「オプションバー」（完了日：2026-11-13。テストプレイ実施済み、問題なし）
* 【解決】Phase07-01由来の「存在しない`.disabled`クラスに触れるコメント3か所」（`index.html`の`#window-property-panel`のCSSコメント、`js/palette/PropertyShapeSection.js`・`js/palette/CanvasPalette.js`のJSDoc）：プロパティパネルと`PropertyShapeSection.js`の削除、`CanvasPalette.js`のJSDocの修正で整理した（RES `261113_2013` タスク6・9）。別に見つかった2か所（`js/palette/ToolPalette.js`のクラスJSDoc、`_doc/arch/13_palette.md`の`ToolPalette.js`の項目）は範囲外のため`COWORK_STATUS.md`2章Cへ残した。
* 【決定】（発注者、2026-11-13）「選択中：n個／次に描く図形」の文字はなくす／色の混在・表示できない色は、どちらも色の欄を「グレーの地に赤の斜線」にして示し、区別はマウスを載せたときの説明で行う／アイコンは🖊（線）・🪣（塗り）・⏫🔼🔽⏬（重なり順）の仮のもの／ON/OFFのボタンはON＝押し込み・そろっていない＝破線の枠で、そろっていない状態から押すと全部ON（チェックボックスの中間表示からの動きと同じ）／ON/OFFのボタンにフォーカスがある間は、`Space`はそのボタンを押す操作（パンしない）、`Ctrl`なしのショートカット（`V`・数字・`Delete`等）は働く（チェックボックスのときは止めていた）。
* 実装の内容：プロパティパネル（`#window-property-panel`）をなくし、中身をツールバーのオプションバー（`#option-style-group`・`#option-order-group`の2つの`.toolbar-group`）へ移した。UI部品は`js/palette/OptionBarStyleGroup.js`・`OptionBarOrderGroup.js`（`PropertyShapeSection.js`・`PropertyOrderSection.js`は削除）。切り替えの規則`StylePanelRules.nextEnabledOnToggle`と手順`ShapeStyleEditor.toggleStrokeEnabled`・`toggleFillEnabled`を足した（既存の`setStrokeEnabled`・`setFillEnabled`は変えていない）。`StylePanelView`から`source`・`selectedCount`を削除した。`Space`をボタンに譲る判定は`InputTracker.js`の非公開関数`isToggleButtonElement`・`isSpaceYieldedElement`（`KeyboardShortcuts`の手順4は変えていない）。反映の範囲・履歴の単位・色の欄の確定の扱い・太さの受理・重なり順の規則、`ShapeOrderEditor`・`ShapeOrderRules`のロジックは変えていない。自動テストは986件 → 997件。作業データの版・書き出し形式の版はどちらも2のまま。REQ `261113_1915`・RES `261113_2013`。
* DIRのメモとの関係：DIRの07-02のメモは「手順と規則（`edit/ShapeStyleEditor`・`edit/StylePanelRules`等）は変えず、画面の部品と配線を置き換えるのが基本の方針」としていた。チェックボックスをボタンに変えたことで「押したときの次の状態」を決める規則が要るため、既存のメソッド・規則は変えずに、規則1つとメソッド2つを`edit/`へ足した（判定を`palette/`・`main.js`に書かないため）。表示しなくなった`source`・`selectedCount`は残さず削除した。

### Phase07-03「表示」（完了日：2026-11-13。テストプレイ実施済み、問題なし）
* 【解決】Phase07-01由来の「存在しない`.disabled`クラスに触れる記述2か所」（`js/palette/ToolPalette.js`のクラスJSDoc、`_doc/arch/13_palette.md`の`ToolPalette.js`の項目）：どちらも実態（ウィンドウ全体を非活性にするクラスは無く、`Tab`・🧰でまとめて隠される）へ改めた（RES `261113_2131` タスク26・27）。
* 【解決】Phase07-02由来の「`index.html`のCSSコメント『オプションバー（…）の幅の見積もり』の見出しが実態と違う」：見出しを「ツールバー全体の幅の見積もり」へ改め、数値を🧰を足した後の約646pxへ直した（同タスク24）。
* 【解決】Phase07-01由来の「定規を足してキャンバスの領域を狭めるときは`--canvas-area-top`・`--canvas-area-left`を直す」：定規を足し、この2行を`--ruler-size`（20px）に追従する形へ直した（同タスク21）。
* 【決定】（発注者、2026-11-13）アウトライン表示は全図形を画面上1pxの一定の細い線で描く（白い背景では黒・黒い背景では白。塗り・図形の色と太さは表示に使わない）／アウトライン表示の間は塗った内側のクリックで選ばれない（輪郭だけ）／`C`で消すのはグリッドの細線・太線だけで、軸線と原点マークは残す／`Tab`は、入力欄（テキスト・色）にフォーカスがある間だけフォーカスの移動で、ボタンにフォーカスがある間・フォーカスが無い間はパレットを隠す/出す／表示の切り替えのボタン・🧰は`aria-pressed`を付けず、押した直後の`Space`はパン（スナップのボタンもそろえる）／隠している間の📁は、パレットをすべて出してキャンバスパレットを必ず開く／キャンバスを切り替えても表示の状態は保つ／全体を画面に収めるにキーは割り当てない。
* 【決定】（現場設計AIがREQに書き、発注者がREQを承認）定規の太さ約20px・配色は背景の白/黒によらず一定・細線の位置に短い目盛り・カーソル位置の印／座標は`X: 120.5  Y: -40.0`の形で小数第1位まで、キャンバスの外は`—`／「入れられたら入れる」の2項目（選択中の図形の大きさ・グリッド1マスの大きさ）は両方入れる／`Tab`で隠す対象は`?dev`の確認用ウィンドウを含むすべてのフロートウィンドウ／全体を画面に収めるの余白は各辺40px・図形0個では表示のリセットと同じ／アイコンは🧰▢◐▦⛶の仮のもの。
* 実装の内容：定規（`js/core/RulerRenderer.js`・目盛りの規則`RulerTickRules.js`。`index.html`の`#ruler-horizontal`・`#ruler-vertical`・`#ruler-corner`）、表示の状態の持ち主（`js/core/DisplayState.js`）、グリッドの間隔の規則の切り出し（`GridSpacingRules.js`。グリッド・定規・ステータスバーが共有）、配色の組・背景の塗り・グリッドの表示・アウトライン表示（`CanvasManager.js`。図形5クラスへ`drawOutline`を足し共通メソッド契約は16）、当たり分類の引数（`PointHitRules.classifyPointHit`の第6引数）と`InputTracker`への照会の注入（1345行）、カーソル位置の追跡（`CanvasCursorTracker.js`）、表示の文字列の規則（`StatusReadoutRules.js`）、外枠の照会（`edit/ShapeExtentReader.js`・`SpriteSerializer.computeShapesBounds`）、全体を画面に収める（`ViewFitRules.js`・`ViewTransform.setView`）、表示の切り替えのまとまりのUI部品（`palette/ViewToggleGroup.js`）、隠している間の📁の規則（`PaletteLauncher.js`の第2引数）、キー4つ（`KeyboardShortcuts.js`の`Z`・`X`・`C`・`Tab`）。全27タスク。自動テストは997件→1106件。
* 計画（RES 2章）から実行時に変えた点（いずれも開発資料に反映済み）：(1) ステータスバーの左側の縮み方。計画のCSS（`.status-bar-left`の`min-width: 0`の削除）では、キャンバスの名前が縮まず1280px幅でも右側が画面の外へ出ることを実ブラウザで確かめたため、`.status-bar-left`を`display: contents`にし、右側を`margin-left: auto`で寄せる形へ変えた（タスク22の追加仕様）。(2) `RulerRenderer.render`の`view`を必須の引数にし、`CanvasManager`と同じ値の既定のビュー変換値を二重に持たないようにした（タスク16の追加仕様）。(3) `PaletteLauncher`の第2引数（省略可）は関数でない値を`Error`ではなく`console.warn`して既定を使う。`palette/`の規約の例外であることを明記した（タスク20の追加仕様）。
* 補足：RES `261113_2131` 5章「タスク27の追記」の「監査の指摘で発注者から示された決定9件」は、監査の後に新しく決まったものではなく、REQ `261113_2127`に初めから書かれていた発注者の決定のこと（言い回しのみの問題。開発資料の記述は正しい）。

### Phase07-04「選択と移動の操作」（完了日：2026-11-14。テストプレイ実施済み、問題なし）
* 【決定】（発注者、2026-11-14。REQ作成時）`Alt`+ドラッグの複製は、選択中の図形の上から始めたときだけ（選んでいない図形の`Alt`+ドラッグは何も起きない。選択集合外の図形を押してそのままドラッグしても動かない仕様は変えない）／`Shift`の方向の限定は図形の移動（本体・移動用ハンドル）だけで、頂点のハンドルには効かせない／`D`は、図形を選んでいればその図形へ反映し（Undo 1回で戻る）、選んでいなければ次に描く図形のスタイルを変える。状態は線あり黒・塗りあり白で、太さは変えない／スポイトは、取り込んだ線・塗り・太さを選択中の図形へ反映し、次に描く図形のスタイルにもする／スポイトは1回取り込んだら選択の状態に戻る／スポイトのボタンをツールパレットに置く。
* 【決定】（現場設計AIがREQに書き、発注者がREQを承認）修飾キーを見る時点は、`Ctrl`＝確定の時点（`click`・範囲選択の終了のイベント）、`Shift`＝ドラッグの追従のたび（キーを押した・離しただけでは反映しない）、`Alt`＝押した時点（途中で切り替わらない）／`Alt`+ドラッグはクリップボードを変えず、複製と移動で履歴1件／`Ctrl`+`I`・`Ctrl`+`Shift`+`V`・`I`を選択の状態以外で押したときは、先に選択の状態へ切り替える（`Ctrl`+`A`・貼り付けと同じ）／`Ctrl`+`Shift`+`V`は貼り付けの段数を変えず、キーリピートでは実行しない／スポイトの待ち受けは選択の状態の中の一時的な状態で、4つ目の操作モードにしない。何もない所のクリックでは待ち受けが続き、`Esc`の1回目は待ち受けだけをやめる。待ち受けの間は図形の移動・変形・範囲選択を始めない。カーソルは`cell`。塗れない形を手本にしたときは塗りを取り込まない。手本の値は検証・変換せずそのまま写す／`D`は、塗れる形が選択に無い場合も次に描く図形のスタイルは線・塗りとも変える／`Alt`の単独押下の抑止は、`Alt`キー自身の`keydown`・`keyup`だけを対象とする小さな部品にし、`InputTracker`・`KeyboardShortcuts`へ入れない／`main.js`の配線ブロックの切り出しは行わない。アイコンは💉（仮）。
* 実装の内容：規則＝`js/core/SelectionRules.js`（クリック・範囲選択の次の選択、選択の反転）・`js/core/MoveDirectionRules.js`（移動量を横・縦・斜め45°へ限定）。部品＝`js/core/AltKeyGuard.js`。手順＝`ShapeInserter.insertDocumentWithinEdit`（記録しない追加の入口）・`ClipboardController.pasteInPlace`・`duplicateInPlaceWithinEdit`・`ShapeStyleEditor.applyStyle`・`resetColors`・`js/edit/StyleEyedropper.js`（スポイトの待ち受けの持ち主と取り込み）・`StylePanelRules.RESET_COLORS_STYLE`・`sampleStyleFromShape`。`InputTracker`は修飾キーの読み取り・規則の呼び出し・第7引数`InputAssist`（`duplicateSelection`・`isPickingShape`・`pickShape`）の呼び出し・作業用フィールドだけを足した（公開メソッドは足していない。公開フィールド`lastCursor`を廃止し、本体ドラッグの移動量を「押した位置からの移動量 → `#resolveMoveDelta`で加工 → 反映済みとの差分」にした）。`ToolRules`は`EYEDROPPER_TOOL_ID`を`TOOL_IDS`のキャンバス移動の次に足し、`resolveActiveTool`に第3引数（待ち受け中か）を足した。`KeyboardShortcuts`の対応表に4エントリ（`Ctrl`+`I`・`Ctrl`+`Shift`+`V`・`D`・`I`）。同期の経路に`styleEyedropper.onChange`（ツールパレットの押し込みだけ）を1つ足した。`main.js`に`ensureSelectMode`・`performPaste`・`performInvertSelection`・`startEyedropper`（877行 → 973行）。自動テストは1106件 → 1183件。全19タスク（REQ `261114_0009`・RES `261114_0026`。PLANは`1ad1b14`、TASK1〜19は`89e74e5`〜`21d048e`）。
* DIRの決定済みの事項との関係：「本Phaseで足すキー」「修飾キー（マウス操作）」に変更なし。「`InputTracker`への足し方」は守られている（規則は状態を持たない関数として切り出して自動テストで確かめ、`InputTracker`には呼び出しと配線・作業用フィールドだけを足した。1345行 → 1512行。増えた分の多くはJSDoc）。持ち越し事項は対応済み（吸い付きの作業用フィールドと`#resetSnapState()`の対応は変えていない／選択集合外の図形の仕様は変えないと決定／`Ctrl`+クリック・`Ctrl`+範囲選択でも当たりの規則は同じ／`Alt`の単独押下の抑止は新設の部品／`TOOL_IDS`・`index.html`のid・`toolActions`の3か所を揃えた／`D`・スポイトは`setStrokeEnabled`等を続けて呼ばず、1件の記録にまとめる入口`applyStyle`を足した／アウトライン表示の間の当たりは`#classifyPoint`を通るため同じ規則／配線ブロックは切り出さない）。
* 計画（RES 2章）から実行時に変えた点（いずれも開発資料に反映済み）：(1) `InputTracker`の`#beginLeftDrag`に戻り値（開始できたかの`boolean`）を足した（`Alt`を押していたかを、ドラッグを開始できたときだけ記憶するため。計画書の監査の指摘への対応。タスク7の追加仕様）。(2) キーの対応表の`pasteInPlace`・`invertSelection`は、計画の「末尾」ではなく`duplicate`の直後に置いた（コピー・貼り付け系の近く。`resetColors`・`startEyedropper`は末尾）。(3) `ToolRules.js`の`EYEDROPPER_TOOL_ID`の宣言を`TOOL_IDS`の前へ移した（`TOOL_IDS`の初期化が参照するため）。
* 監査：計画書は3観点とも1回で合格（軽微な指摘3件は該当タスクの追加仕様とテストプレイの確認項目で拾った）。diff監査で要修正になったのはTASK4・7・18・19の4つで、いずれもコメント・資料の記述の漏れ（ロジックへの指摘なし）、修正1回で合格。停止条件には当たっていない。
* 動作確認：現場設計AIがブラウザ上の合成イベントで、`Ctrl`+クリック・`Ctrl`+範囲選択・`Shift`/`Alt`+ドラッグ・Undo/Redo・`Ctrl`+`I`・`Ctrl`+`Shift`+`V`・`D`・スポイト・`Esc`を通しで確かめた（すべて期待どおり）。確認の途中、ブラウザに残っていた古いJSが読まれて起動時のエラーと「複製・同じ位置に貼り付けが動かない」ように見えたことが2回あった（全JSを読み込み直して解消。アプリの不具合ではない。`_doc/COWORK_STATUS.md` 2章C「動作確認のときのブラウザのキャッシュ」）。

### Phase07-05「スナップ」（完了日：2026-11-14。テストプレイ実施済み、問題なし）
* 【決定】（発注者、2026-11-14。REQ作成時）`Ctrl`を押している間は、整数px・グリッドへの丸め（スナップ）に加えて端点への吸い付きも働かない（「`Ctrl`の間は何にも吸い付かない」。端点のすぐ近くに、結合させずに点を置けるようにする）／ステータスバーのカーソル位置の座標は、スナップがONの間は丸めた値（そこをクリックしたら点が入る座標）を表示する。スナップがOFFの間と`Ctrl`を押しながら動かしている間は丸めない値。定規の赤い印はカーソルの位置のまま／スナップの操作部品は、ON/OFFのボタン（🧲。仮）と、押すたびに1px⇄グリッド10pxが入れ替わる単位のボタン1つ（文字は今の単位の数字`1`／`10`）にする（「1」「10」の2ボタン・プルダウンは採らない）。
* 【決定】（現場設計AIがREQに書き、発注者がREQを承認）丸める点は、図形の作成で打つ2点（描き始めのクリック・描いている途中の終点）で、図形種別によらない（曲線の作成時の制御点は中点のままで丸めない）／作成途中の図形は丸めた位置に表示される（確定のクリックで座標を取り直さない既存の作りのまま）／`Ctrl`を見る時点は、描き始め＝その`click`、描いている途中・図形作成モードの青い正方形の表示＝その`mousemove`、ドラッグ＝追従のたびのイベント（`mousemove`・ドラッグ中の`wheel`）。キーの購読は足さない／図形の移動は「押した位置からの移動量 → `Shift`の方向の限定 → 丸め」の順で、45°では両軸が同じ量／頂点のハンドルは「ドラッグを始めた時点のハンドルの位置＋丸めた移動量」（DIRの「頂点を動かすときは移動量を丸める」の具体化。小数の座標の頂点は小数の部分を保つ）。ハンドルの位置は図形クラスの共通メソッド（17番目）で求める／単位のボタンはスナップがOFFの間も押せて単位だけが変わる（ONにはならない）。押し込みの表示にしない／スナップの設定はキャンバスを切り替えても保つ（ページを開き直すとON・1px）。持ち主は`DisplayState`へ足さず、新しいクラスにする／スナップのON/OFF・単位にキーは割り当てない（DIRの「本Phaseで足すキー」に無いため）／貼り付け・複製のずらし量、インポート、`?dev`の復元、既存の図形、出力は丸めない／`main.js`の配線ブロックの切り出しは行わない（入力の解釈の変更と配線の移動を同じ作業に混ぜないため）。
* 実装の内容：規則＝`js/core/UnitSnapRules.js`（`resolveUnitSnapStep`・`roundPointToUnit`・`roundDeltaToUnit`・`roundConstrainedDeltaToUnit`・`roundPointFromOriginToUnit`。状態なし・importなし。ちょうど中間の値は0から遠い側へ丸め、`-0`を返さない。刻みが正の有限の数値でなければ丸めない）。設定の持ち主＝`js/core/UnitSnapSettings.js`（ON/OFF・単位・変更の通知・今効いている刻み`getActiveStep()`。単位の値`UNIT_SNAP_STEPS`（1・10）の唯一の定義箇所で、`GridSpacingRules`とは別の定義）。UI部品＝`js/palette/UnitSnapGroup.js`（`#unit-snap-group`の2つのボタン。単位ごとの`title`の定義`UNIT_TITLE_FORMATS`）。図形クラス5つに共通メソッド`getHandlePosition(handleName)`を足した（契約は17メソッド。既存のメソッドと`draw`は変えていない）。`InputTracker`は、第7引数`InputAssist`の項目`getUnitSnapStep`、作業用フィールド`#unitSnapHandleOrigin`、`handleMouseMove`・`handleClick`・`#resolveMoveDelta`・`#applyLeftDragUpdate`での丸めの関数の呼び出しと`Ctrl`の読み取り・端点への吸い付きの照会の省略だけを足した（公開メソッドは足していない。非公開だった`hasCtrlModifier`をexportした）。`CanvasCursorTracker`は最後の`mousemove`で`Ctrl`が押されていたか（`isCtrlPressed()`）も保持する（`Ctrl`の読み取りは`main.js`が`hasCtrlModifier`を注入。二重定義しない）。同期の経路に`unitSnapSettings.onChange`（登録先は`syncUnitSnapGroup`と`syncCursorReadout`。キャンバスは再描画しない）を1つ足した。`main.js`は`// 3.3.`（設定の生成）・`// 4.`（注入）・`// 6.5.`（部品と同期）へ足した（973行 → 1015行）。`shapes/EndpointSnapRules.js`・`edit/EndpointSnapper.js`・`KeyboardShortcuts.js`・`VectorModel.js`・`DisplayState.js`は変えていない。本作業で足した識別子はすべて`UnitSnap`／`unitSnap`／`unit-snap`を含む（既存の`snap`系の識別子＝端点への吸い付きと区別するため）。自動テストは1183件 → 1261件（`test/core/UnitSnapRules.test.js`・`UnitSnapSettings.test.js`の新設と、`test/shapes/`の5ファイルへの`getHandlePosition`のケースの追加）。REQ `./_log/req/261114_1330_REQ_Phase07-05_Snap.md`・RES `./_log/res/261114_1334_RES_Phase07-05_Snap.md`（全17タスク。PLAN `bb3d35b`、TASK1〜17 `dbdc67b`〜`46a90f8`）。
* DIRの決定済みの事項との関係：「スナップ」（単位は1pxとグリッド10px固定・ページを開いたときON・1px・動かすときは移動量を丸め点を打つときは座標を丸める・端点への吸い付きを優先）と「修飾キー（マウス操作）」の「`Ctrl`を押しながらのドラッグ＝スナップを一時的に無効にする」のとおり作った。発注者の決定（2026-11-14）で、`Ctrl`の間は端点への吸い付きも無効になった（DIRの記述に足す内容。DIR変更提案として親セッションへ返した）。「ボタン：文字のラベルは付けない」について、単位のボタンの数字は今の値の表示である（発注者の決定）。「`InputTracker`への足し方」は守られている（規則は状態を持たない関数として切り出して自動テストで確かめ、`InputTracker`には呼び出しと配線・作業用フィールドだけを足した。1512行 → 1571行。増えた分の多くはJSDoc）。「本Phaseで足すキー」に変更なし。持ち越し事項は対応済み（丸めは吸い付き先を探さない別の処理として座標の入口で行い、`commitDrawnLine`・`joinDraggedEndpoint`が結合として扱わない／スナップのボタンは`aria-pressed`なし／単位の切り替えはボタンにしたため`select`・`Tab`の懸念は生じない／ステータスバーの右側へ`<div class="status-bar-group">`を足し、1280px幅で全項目が収まることを確かめた（🎯の右端1272px）／グリッドの単位は`computeGridSpacing`とは別に定義した／移動量の丸めは`#resolveMoveDelta`へ足した／`Ctrl`を押したまま動かさずに離す＝選択から外す・動かす＝スナップなしの移動、がぶつからないことを確かめた／スナップの照会は第7引数の項目で受け取った／`main.js`の配線ブロックは切り出さないと決めた／`#resolveMoveDelta`のJSDocと`_doc/arch/28_MoveDirectionRules.md`の「Phase 07-05」への言及を実態へ改めた／開発資料3章12.「やらないこと」を実態へ改めた）。
* 解決して`_doc/COWORK_STATUS.md` 2章から外した・書き換えた項目：2章A【Phase05-04由来】のうち「整数px・グリッド」「修飾キーによる一時無効」「Phase07-05の移動量の丸めはここへ足す」「`#resolveMoveDelta`のJSDocと`28_MoveDirectionRules.md`の言及を改める」「`Ctrl`の区別はPhase07-05の下地」（いずれも本作業で対応。対象を広げるときの注意だけを残した）／2章C「表示（Phase07-03由来）」の「ステータスバーの座標を丸めた後の値で表示するかを決めること」（丸めた値を表示すると決定）／2章C「入力欄を追加するとき」の「スナップのボタンも同じ扱いにそろえる」「スナップの単位の切り替え等の入力部品」（ボタンにしたため該当なし）／2章C「表示」の「Phase07-05のREQ作成時に切り出すかを改めて決めること」（切り出さないと決定。行数と今後の扱いは2章Cに残した）。
* 計画（RES 2章）から実行時に変えた点（いずれも開発資料に反映済み）：(1) `getHandlePosition`は5クラスとも、ハンドル名でない値（`null`・`undefined`・未知の文字列・文字列以外・`'constructor'`等の`Object.prototype`のキー名）に対して例外を投げず`null`を返す（計画書の監査（チェック0）の指摘への対応。タスク3〜7の追加仕様。`Line`・`Curve`・`Ellipse`は名前の厳密比較、`Rect`・`Path`は`getVertexIndexForHandle`の番号が範囲内の整数かを確かめてから写す。`@param`の型は`{*}`）。(2) `Rect.getHandlePosition`は`hitTestHandle`の直後ではなく`getVertexIndexForHandle`の直後に置いた（それを使うため）。(3) `InputTracker.js`のファイル先頭の責務定義の修飾キーの記述を「規則の関数へ渡すこと、`Alt`で注入された複製を呼ぶかを決めること、`Ctrl`の間に端点への吸い付きの照会を省くことにだけ使う」へ改めた（タスク16。Phase 07-04の`Alt`の読み取りが以前の文言「規則の関数へ渡すだけ」に含まれていなかった点も合わせて直した）。
* 監査：計画書は3観点とも1回で合格（軽微な指摘3件は、タスク3〜7・16の追加仕様で拾った）。diff監査で要修正になったのはTASK9・16の2つで、いずれもJSDoc・記録の漏れ（ロジックへの指摘なし）、修正1回で合格。TASK17（開発資料）は合格で、軽微な指摘（3章12.・15.の見出しの「発注者の決定」が、その項目の中のREQで決めた点まで覆って見える3か所）は、完了処理で現場設計AIが出どころの注記を足して直した。停止条件には当たっていない。`_doc/arch/31_UnitSnapSettings.md`は`UNIT_SNAP_STEPS`の値（1・10）を写している（RES 5章の「値を資料へ写し書きしない」の例外の列挙に入っていないが、DIRの決定そのものの値で実害はないため、そのままにした）。
* 動作確認：現場設計AIがブラウザ上の合成イベントで、点を打つ（スナップONで整数・`Ctrl`／`⌘`で丸めない）、図形の移動（グリッド10pxで小数の座標を保って20pxずつ・`Shift`で斜め両軸同量・`Ctrl`で丸めない）、頂点のハンドル（円の左端で半径33→53・小数の座標の端点が小数を保つ）、端点への吸い付きの優先（`Ctrl`なしは結合・描き足しで吸い付いた座標は丸めない／`Ctrl`ありは結合しない）、`Ctrl`を押したままの移動と選択解除、ステータスバーの座標の表示（ON・OFF・`Ctrl`・単位の切り替え・`mouseleave`）、ボタンの表示と1280px幅の配置を通しで確かめた（すべて期待どおり。コンソールのエラー・警告なし）。確認はキャッシュさせないローカルのサーバー（リポジトリの外に置いた一時のスクリプト）で開いて行った（`.claude/launch.json`は作っていない）。発注者のテストプレイ（実際のブラウザ。2026-11-14）で問題なし。

### Phase 7「UIの整え」フェイズ大番号クローズ（クローズ日：2026-11-14）
* 棚卸しの対象：Phase 7期間のRES 5本（`261113_1742`・`261113_2013`・`261113_2131`・`261114_0026`・`261114_1334`）の5章と「開発資料の更新予定」（棚卸しの時点でInterruptはなし。クローズ前のInterruptのRES `261114_1933`は、その完了後に棚卸しした。懸念事項・持ち越しはなく、「開発資料の更新予定」の3項＝丸めの理由・`Rect.getHandlePosition`の文字列の確認・`?dev`の復元でスポイトの待ち受けをやめることは、資料に反映済み。内容は下の【クローズ前のInterruptの結果】）。「開発資料の更新予定」に挙がった資料は、すべてそのサブフェイズのコミットで変更されている（`git log --name-only`でファイル単位に確認。記述の中身と実コードの照合は下の整合確認）。DIRは`_log/dir/closed/261113_1624_DIR_Phase07-00_UI_Refinement.md`（決めたことは4章「本Phaseで決定済みの事項」と変更履歴）。
* 【破棄】低優先の14件（発注者の決定、2026-11-14。使っていて気になったらその時にInterruptで対応する。参照用に要点を残す）
  * 表示倍率80%未満では定規の数字が太線（1000px）ごとになり、画面内の数字が少なくなる（DIRの実装要件どおり。Phase07-03由来。RES `261113_2131`）。
  * 🖊・🪣をマウスで押した直後はフォーカスがボタンに残り、続けて`Space`を押すとパンではなくON/OFFがもう一度切り替わる（発注者の決定どおりの動き。キャンバスを一度押すとパンに戻る。Phase07-02由来。RES `261113_2013`）。
  * 色の欄の「グレーの地に赤の斜線」は、色の欄を包む要素の疑似要素を`inset: 2px`で重ねているため、ブラウザによっては色の部分とずれて見え得る（Phase07-02由来。RES `261113_2013`）。
  * 黒い背景では、曲線を選んだときの制御点への点線（`Curve.drawHandles`の黒の半透明）がほとんど見えない（ハンドル自体は見える。ホバーの強調・ハンドルの色は図形クラスの中に書かれており、`CanvasManager`の配色の組の対象外。RES `261113_2131` 5章）。
  * ドラッグ中（図形の移動・パン）の`Tab`は実行されず、ブラウザのフォーカスの移動になる。フロートウィンドウの見出しをドラッグ中に`Tab`で隠すと、見えないままドラッグが続き、出すとドラッグした先の位置に出る（Phase07-03由来。RES `261113_2131` 5章）。
  * スポイトで取り込んだ直後と`I`を押した直後は、次にマウスを動かすまでカーソルの形が前のまま（RES `261114_0026` 5章）。
  * スポイトの待ち受けの間に左ボタンで押して動かして離すと、離した位置に図形があればその図形から取り込まれる（click抑止が無い。Phase07-04由来。RES `261114_0026`）。
  * 何も選ばずにスポイトで、色の欄で表示できない色（`#rrggbb`・`#rgb`以外）の図形から取り込むと、オプションバーの表示と次に描く図形の色が食い違って見える（本アプリで作った図形では起きない。RES `261114_0026` 5章）。
  * 直線を描いている途中・端点のハンドルのドラッグ中に、端点へ吸い付いた状態でマウスを止め、`Ctrl`を押してそのままクリック・離すと、結合・描き足しになる（描き終えの端点は直前の`mousemove`の照会結果で決まる既存の作り。マウスを動かせば外れる。テストプレイの前に発注者へ伝え、問題なしとの回答。RES `261114_1334` 5章）。
  * トラックパッドのピンチは`Ctrl`付きのホイールとして届くため、ドラッグ中にピンチでズームすると、その更新だけ丸められない位置・端点へ吸い付かない状態になり、次にマウスを動かすと戻る（実際のトラックパッドでは未確認。RES `261114_1334` 5章）。
  * スナップのグリッドの単位（10px）は表示倍率で変わらない固定値で、表示倍率80%未満では画面のグリッドの細線（100px間隔）と一致しない（DIRの決定どおり。Phase07-05由来。RES `261114_1334`）。
  * スナップのON/OFF・単位にキーは無い（ボタンのみ。DIRの「本Phaseで足すキー」に無いため。修飾キーなしで使用済みのキーの一覧はDIRのPhase 07-05の持ち越し事項。Phase07-05由来。RES `261114_1334`）。
  * カーソルがキャンバスからツールバー・定規・ステータスバーの上へ出てもホバーの強調は残る（キャンバスの`mouseleave`を購読していない。フロートウィンドウの上と同じ）。ツールバー・定規・ステータスバーの上での`Ctrl`+ホイールはブラウザ自体の拡大縮小になる（Phase07-01・07-03由来。RES `261113_1742`・`261113_2131`）。
  * 塗れない形だけを選び直して🪣が押せない状態（`disabled`）になり、フォーカスがそのボタンに残っていると、`Space`はパンにもON/OFFにもならず何も起きない（`aria-pressed`を持つため`InputTracker.js`の`isSpaceYieldedElement`が真になる。RES `261113_2013` 5章のみにあり、2章へ転記されていなかった）。
* 【2章から外した・開発資料が正本】`edit/`の識別子の「Panel」を改名していないこと（`PROJECT_ARCHITECTURE.md`3章13.・`_doc/arch/14_edit.md`）。キャンバスの背景の色は`CanvasManager`の配色の組で塗り、`index.html`の`#editor-canvas`に背景色を付けないこと（`_doc/arch/04_CanvasManager.md`）。スポイトの待ち受けが続く操作（`PROJECT_ARCHITECTURE.md`3章16.）。`Shift`・`Ctrl`は、キーを押した・離しただけでは反映されず、次にマウスを動かしたときに反映されること（キーの購読を足していない。`PROJECT_ARCHITECTURE.md`3章16.・17.、`_doc/arch/06_InputTracker.md`）。`AltKeyGuard`と`InputTracker`・`KeyboardShortcuts`のキーの購読の分担（`PROJECT_ARCHITECTURE.md`3章16.）。自動テストが無い箇所の一覧（`_doc/arch/16_test.md`「テストできない箇所」）。図形クラスの共通メソッド契約が17であることと`getHandlePosition`の約束（`_doc/arch/12_shapes.md`）。ステータスバーの座標が実際の点と違う場合、曲線の作成時の制御点は丸めないこと、矩形の隅のハンドルはその隅だけが動くこと（`PROJECT_ARCHITECTURE.md`3章17.）。`CanvasCursorTracker`が`Ctrl`の状態だけが変わっても通知すること（`_doc/arch/24_CanvasCursorTracker.md`）。あわせて、空になった2章Cの「選択と移動の操作（Phase07-04由来）」「スナップ（Phase07-05由来）」の項を削除し、2章の区分Aの名前から「UIの整え」を外した。
* 【2章へ足さなかった・開発資料が正本】RES 5章にあり2章へ転記されていなかった注意のうち、開発資料に書かれている6件：`test/core/ToolRules.test.js`は`InputTracker.js`を間接importするため、`InputTracker.js`の最上位でDOMに触れる変更をするとテストが壊れる（`_doc/arch/16_test.md`・`19_ToolRules.md`）。`ToolRules`は`core/`の処理から使われず`main.js`だけが使う（`PROJECT_ARCHITECTURE.md`・`_doc/arch/19_ToolRules.md`）。定規はビュー変換値を行列で写すため、ビューに回転を加える場合は見直しが要る（`_doc/arch/23_RulerRenderer.md`・`04_CanvasManager.md`）。スポイトの待ち受け中に`applyMode`を通ると`syncToolPalette`が2回呼ばれる（害なし。`PROJECT_ARCHITECTURE.md`3章16.・`_doc/arch/02_main.md`）。小数の座標に整数を足すため`1e-15`程度の誤差を含み得る（`PROJECT_ARCHITECTURE.md`3章17.）。`UnitSnapGroup.js`の`UNIT_TITLE_FORMATS`のキーは`UnitSnapUnit`の値の写しで、変えるなら両方を揃える（`_doc/arch/13_palette.md`）。
* 【2章Aへ追加】`InputTracker`の修飾キーの用途を足すときは、`InputTracker.js`先頭の責務定義・`_doc/arch/06_InputTracker.md`の修飾キーの項・`PROJECT_ARCHITECTURE.md`3章17.の「`Ctrl`を見る時点」の3か所を揃えること（RES `261114_1334` 5章のみにあり、開発資料にも無かった）。2章Aの`InputTracker.js`の行数の項に足した。
* 2章に残したもの：精度のPhaseで拾う項目（`InputTracker`の再分離（1571行）、端点への吸い付きの対象を広げるときの注意、数値の欄の置き場所、ステータスバーは1280px幅で残り8px・ツールバーの最後のボタンの右端は637px、入力部品を足すときの`Tab`・`aria-pressed`の規則）。Interruptの候補（`main.js` 1015行の配線ブロックの切り出し）。未確認の環境（macOSの`⌘`・IME変換中のキー・Firefoxの`Ctrl`+`I`・トラックパッドのピンチ。2章B【Phase02-04】）。既存の項目へ足した分（性能、初期表示の暗黙の結合、キーと`title`の手動同期（`D`・`Ctrl`+`I`・`Ctrl`+`Shift`+`V`・`Ctrl`での一時無効が画面に書かれていない件を含む）、仮のアイコン）。座標が極端に大きいと定規・グリッドの線のループが止まらないおそれ。動作確認のやり方（強制再読み込み、合成イベントで確かめるときの注意）。
* 開発資料の整合確認：調査（Survey。REQ `261114_1541`・RES `261114_1541`。Phase 7期間（`9edd0fc`→`6c9005d`）に追加・変更された`PROJECT_ARCHITECTURE.md`と`_doc/arch/`の30ファイルの記述を実コードと照合し、Phase 7でなくなったものの名前73件が現存するものとして資料に残っていないことも確かめた）で行った。相違は10件（原因は8つ）で、いずれも資料の書き漏れ・言い過ぎ（コードの不具合ではなく、画面の動きへの影響もない）。読み方が分かれる記述は42件、照合できなかった主張（方針・設計の理由・ブラウザの動作・実測値・テストプレイの記録）は38件。なくなったものの名前が現存するものとして残っている記述は0件。テストの件数（1261件）は実測と一致した。扱いは発注者の決定（2026-11-14）。
  * 【資料側で直した相違7件】`_doc/arch/14_edit.md`の貼り付け・複製の前提（`duplicateInPlaceWithinEdit`は「ドラッグ中でないこと」の例外で、`Alt`+ドラッグの複製として左ドラッグ中に呼ばれる）。`_doc/arch/13_palette.md`の🧰の場所（ステータスバーではなくツールバー）。`PROJECT_ARCHITECTURE.md`3章13.の直前に使った値の更新（オプションバーのほか`D`・スポイトでも更新する）。`_doc/arch/22_RulerTickRules.md`の2件（太線は`majorSpacing / minorSpacing`を`Math.round`で丸めた比の倍数のインデックス。空配列になるのは丸めた比が1未満のとき）。`_doc/arch/31_UnitSnapSettings.md`の`DisplayState`の説明（アウトライン表示の間の当たり分類と、フロートウィンドウを隠している間の📁の動きにも効く）。`_doc/arch/01_index_html.md`の`hidden`属性と衝突しない理由（`display`を指定していないのは`.float-window`と`hidden`属性を付ける要素。ウィンドウの中の`.window-header`等は指定する）。
  * 【資料側で直した読み方が分かれる記述10件（RES 6章 一覧Aの番号）】A2「100%で表示するキー」（見送ったのは専用のキー`Ctrl`+`1`。`Ctrl`+`0`は表示倍率を100%へ戻す）。A4 直前に使った値の更新元（`ShapeStyleEditor`からだけ。オプションバーの変更と`D`・スポイト）。A10 `main.js`の`// 6.5.`が使う依存の列挙（`cursorTracker`・`unitSnapSettings`・`model.onChange`・`canvas`も使う）。A11・A25 `index.html`に書かないのは押し込みと単位のボタンの文字・`title`（🧲の文字と`title`は`index.html`にある）。A12・A18 `⌘`を含む`Ctrl`はマウスのイベントのもの（`AltKeyGuard`は`event.ctrlKey`だけを見て`metaKey`を見ない）。A14 `I`を押した直後のカーソルの形（選択モード以外から押すと`'default'`へ変わる）。A38 ⛶は押し込みの状態を持たない。A40 ボタンの中身をJSが書かない規則の例外（スナップの単位のボタンの数字）。
  * 【そのままにした読み方が分かれる記述32件】自然な読み方なら実コードと一致する、「のみ」「だけ」「唯一」の範囲などの言い回し。一覧と読み方ごとの合否はRES `261114_1541` 6章 一覧A。
  * 【クローズ前のInterruptへ回したもの】残る相違3件：`_doc/arch/28_MoveDirectionRules.md`と、`PROJECT_ARCHITECTURE.md`3章17.・`_doc/arch/30_UnitSnapRules.md`の「軸ごとに独立に丸めると、ちょうど中間の値で45°が崩れるため別の関数にしている」（軸ごとに丸める`roundDeltaToUnit`でも崩れない。ふるまいの記述は一致）の2件と、`PROJECT_ARCHITECTURE.md`3章17.の「`getHandlePosition`は文字列以外の値に`null`を返す」（`Rect`だけ、文字列へ変換される値に位置を返す。実際の呼び出しでは起きない）の1件。同じ文がコードのコメント（`js/core/UnitSnapRules.js`・`js/shapes/Rect.js`）にもあるため、資料とコメントを合わせて直す。範囲外で見つかった「`?dev`の開発用パネルのインポート（`js/main.js`）は`applyMode`を通らないため、スポイトの待ち受けが止まらない」（通常のインポートでは止まる）も同じInterruptで扱う。
  * 【クローズ前のInterruptの結果】Interrupt（REQ `261114_1933`・RES `261114_1933`。即時実行・1タスク。実装のコミットは`b091ce9`。差分の監査は合格、`node --test`は tests 1261 / pass 1261 / fail 0 で件数は変わらない。発注者のテストプレイOK、2026-11-14）で3点とも直した。発注者の決定（2026-11-14）と内容：(1) 丸めの理由は、コードのふるまいを変えず文言だけを事実に直した（`roundConstrainedDeltaToUnit`と`roundDeltaToUnit`は1つにまとめない。`|dx| === |dy|`が厳密に成り立つ入力なら2つの結果は同じで、別に持つ理由は、厳密には等しくない斜めの入力でも結果を必ず45°にするため。`js/core/UnitSnapRules.js`のコメント、`PROJECT_ARCHITECTURE.md`3章17.、`_doc/arch/28_MoveDirectionRules.md`・`30_UnitSnapRules.md`）。(2) `Rect.getHandlePosition`は、コードを資料に合わせた（先頭で引数が文字列でなければ`null`を返す。`getVertexIndexForHandle`は変えていない。既存のテスト1件に、文字列へ変換すると有効な名前になる値3つを足した。`PROJECT_ARCHITECTURE.md`3章17.・`_doc/arch/12_shapes.md`・`16_test.md`に確かめる順を足した）。(3) `?dev`の「JSONから復元」は、成功時に`abortOngoingOperation()`の直後で`styleEyedropper.stop()`を呼び、スポイトの待ち受けをやめるようにした（`applyMode`は呼ばず操作モードは変えない。失敗時は続く。取り消し・やり直しで待ち受けが続くのは今のまま。`PROJECT_ARCHITECTURE.md`3章5.・16.、`_doc/arch/02_main.md`）。画面の動きが変わるのは(3)だけ。持ち越しはなし。

### ワークフローの3層化の取り込み（2026-11-16）
* 【3章から外した・運用ルールの汎用版の反映と役割の呼び名・Interruptの起動元】発注者が`D:\ozlab\template-app`でワークフローをリード設計・現場設計・実装の3層に組み替え（template-app `3a17c72`、2026-11-14。検証コマンドの手順`cda1485`を含む）、本プロジェクトへ取り込んだ（リード設計セッション、2026-11-16）。2026-11-07の発注者案「フェイズマネージャー」は採らず、Phaseごとのセッションは**現場設計AI**（スキル`oz-req-session`。REQを1つずつ作り実装セッションを起動・確認し、DIRの状態を更新してPhaseをクローズする）、サブフェイズごとのセッションは**実装統括AI**（新設のスキル`oz-impl-session`）になった。**リード設計AI**（スキル`oz-dir-session`）はDIRの策定と方針変更だけを行い、ソースを読まず子を起動しない。Interruptは、Phaseと無関係なものも含め、現場設計セッションでREQを作って実装セッションに渡す。プロジェクト固有の記述（プロジェクト名・憲法の禁止事項に合わせた監査のチェック1の観点）は残し、憲法1章に検証コマンド`node --test`を足した。役割の正本は`PROJECT_AI_WORKFLOW.md`【登場人物（ロール）】節と`_doc/COWORK_HANDOFF.md`1章。

### Phase08-01「下準備（ふるまいを変えない分割し直し）」（完了日：2026-11-16。テストプレイ実施済み、問題なし）
* 【到達点】`InputTracker.js`を1571行→1392行へ縮め、操作モードと入力状態の定数を`js/core/InputModes.js`、フォーカスしている要素の判定を`js/core/FocusKeyYieldRules.js`、押下で始める操作の分岐を`js/core/PressActionRules.js`、カーソルの形の判定を`js/core/CursorShapeRules.js`へ切り出した。`main.js`の表示の配線（`// 6.5.`）は新しいフォルダの`js/wiring/DisplayWiring.js`へ移した（`main.js`は1018行→888行）。**状態の持ち主は動かしていない**（`InputState`・パンのフラグ・ドラッグの作業用フィールドは`InputTracker`のまま。発注者の決定）。ふるまいは一切変えていない。REQ `261116_1217`・RES `261116_1249`。
* 【破棄：引数を関数で渡した理由】要件3の`isPickingShape`・`isSelected`を値ではなく関数で受ける形にしたのは、呼び出しの回数を変えないため（短絡評価で呼ばれない場面を保つ）。設計の記録であり、資料（`18_PointHitRules.md`等）が正本。
* 【破棄：`isSpaceYieldedElement`の公開】移動に伴い非公開からexportになった（判定の条件は不変）。資料に反映済み。
* 【破棄：importの関係の変化】`ToolRules`・`KeyboardShortcuts`・`AltKeyGuard`が`InputTracker.js`をimportしなくなった（切り出しの結果。資料の該当の注記は実態に合わせて直した）。
* 【破棄：タスクごとの目視推奨】カーソルの形・起動時の各表示・ボタンの追従・ステータスバーの追従は、発注者のテストプレイ（2026-11-16）で確認済み。
* 【持ち越し（`COWORK_STATUS.md`2章へ）】`_doc/arch/`の行末のCRLF/LF混在、`DisplayWiring`の生成位置と同期の呼び出し位置を動かさないこと、`PROJECT_ARCHITECTURE.md`3章17.の「配線ブロックの切り出しは行わない」が古くなったこと、`02_main.md`の「主な関数」に`resetViewToCenter`が無いこと。

### Phase08-02a「頂点の選択ツール（前半・単数選択）」（完了日：2026-11-16。テストプレイ実施済み、問題なし）
* 【到達点】操作モード「頂点の選択」（`A`）を足し、頂点のハンドルをクリックで1つ選べるようにした（規則は`js/core/VertexHandleRules.js`、描画は`CanvasManager#drawVertexHandles`）。選択（`V`）では図形のハンドルを出さなくした。図形クラスの共通メソッド契約は18（`getVertexHandleNames`を追加）。ツールパレットの先頭2つのアイコンは`asset/sprite/`の仮のスプライトJSを`js/wiring/ToolIconWiring.js`が描く形になった。REQ `261116_1913`・RES `261116_1934`。
* 【破棄：`A`で削除ボタンが押せるが押しても何も起きない】発注者が「現状のままでよい」と承認（2026-11-16）。`main.js`に操作モードの判定を足さない方針を優先。資料3章18.の「発注者の決定」(7)に記録済み。
* 【破棄：`A`でもホバーの強調を出すこと】同じく発注者が承認（資料3章18.の「発注者の決定」(8)）。
* 【破棄：選ばれている頂点の色・ツールのアイコンの大きさ】テストプレイで確認済み（青い塗り・32×32のボタンに20×20の`<canvas>`）。
* 【破棄：`asset/sprite/`の生成スクリプトは使い捨て・生成されるJSに「責務:」の行が無いこと】資料`40_asset_sprite.md`に明記済み（手で書き換えない生成物）。
* 【破棄：`main.js`の`toolActions`への追記・`VertexHandleRules`の新設・`showHandles`に常に`false`を渡すこと】いずれも設計の記録で、資料に反映済み。
* 【持ち越し（`COWORK_STATUS.md`2章へ）】選択（`V`）から到達不能になった枝、通知が2回出ること、アイコンの`devicePixelRatio`。

### Phase08-02b「頂点の選択ツール（後半・複数選択とまとめ移動）」（完了日：2026-11-16。テストプレイ実施済み、問題なし）
* 【到達点】頂点を`Ctrl`+クリック・範囲選択で複数選べ、まとめて動かせるようにした（`VectorModel.updateVertices`で通知1回・取り消し1件）。頂点を2つ以上選んでいるときは端点への吸い付きを照会しない（発注者の決定）。`InputTracker.js`は1445行→1579行。REQ `261116_2030`・RES `261116_2151`。
* 【破棄：アンカーの位置が得られないときの退避の経路】`getHandlePosition`が`null`を返す場合（契約上は起きない）は移動量0として扱う。コードのJSDocが正本。
* 【破棄：頂点インデックスを押下時に1回だけ求めること】ドラッグ中に図形が入れ替わる経路が無いことを確認済み。
* 【破棄：`Ctrl`＋選択中の頂点を押して閾値以内で離すと選択から外れること】図形側と同じ正しいふるまいで、ガードを足さないことがコードのJSDoc（`handleClick`）と資料に明記済み。
* 【破棄：範囲選択で頂点が0件のときの扱い】図形用の範囲選択と同じ約束（`Ctrl`なしは置き換え、`Ctrl`ありは変えない）。資料が正本。
* 【持ち越し（`COWORK_STATUS.md`2章へ）】アンカーの行き先をそのまま渡す設計、頂点のハンドルを集める2つの関数を括らない理由、`PROJECT_ARCHITECTURE.md`3章18.の2段構成、`InputTracker.js`の行数と再分離。

### Phase08-03「矢印キーでの微調整」（完了日：2026-11-17。テストプレイ実施済み、問題なし）
* 【到達点】矢印キーで、選んでいる図形または頂点を1px（`Shift`で10px）動かせるようにした（刻みへ丸めない）。対象の判定は`js/core/NudgeTargetRules.js`、実体は`js/edit/NudgeEditor.js`。`HistoryManager.commitEdit`に省略できる「まとめの鍵」を足し、続けた微調整を取り消し1件へ畳む（往復して元へ戻ったらエントリごと取り除く）。`HistoryManager`・`KeyboardShortcuts`のテストは本作業で初めて作られた。REQ `261117_0930`・RES `261117_1122`。
* 【破棄：`commitEdit`の戻り値の意味】「履歴に記録として残ったか」と定義した（既存の呼び出し元は戻り値を使っていない）。資料`08_HistoryManager.md`が正本。
* 【破棄：`edit/`から`core/`をimportするのが初めてだったこと】依存方向に沿った下向きで循環しない。資料`14_edit.md`の例外の列挙に反映済み（08-04・08-05で3クラスに増え、1か所にまとまった）。
* 【破棄：`NudgeEditor`が操作モードの値を受け取ること】値を解釈せず規則へ渡すだけなので`edit/`の約束を守る。資料に反映済み。
* 【破棄：頂点インデックスが`null`の組（線の`'move'`＝中点）も飛ばすこと】安全側の実装判断。コードのJSDocが正本。
* 【持ち越し（`COWORK_STATUS.md`2章へ）】まとめの区切りの性質（選択の変更は履歴に届かない）、`Shift`＋矢印が埋まったこと、微調整1回ごとの直列化と比較（性能）、資料の既存の傷2件。

### Phase08-04「位置の数値入力」（完了日：2026-11-17。テストプレイ実施済み、問題なし）
* 【到達点】オプションバー末尾に位置の欄（`#option-position-group`のX・Y）を足し、選んでいる図形の外枠の左上／選んでいる頂点の範囲の左上を小数第1位まで表示して、数値で直接動かせるようにした（確定1回＝取り消し1件。まとめの鍵は使わない）。部品は3層（`palette/OptionBarPositionGroup`・`edit/PositionInputRules`・`edit/PositionInputEditor`）。外枠には線の太さを含む（発注者の決定）。`NudgeEditor`に鍵を渡さない入口`nudgeWithoutGrouping`を足した。REQ `261117_1330`・RES `261117_1548`。
* 【破棄：`NudgeEditor`・`PositionInputEditor`の内部構成】非公開メソッド（`#applyMove`・`#commit`・`#resolveTargetAndBounds`）への括り方は実装の詳細で、資料は公開メソッドの契約だけを書く方針。
* 【持ち越し（`COWORK_STATUS.md`2章へ）】外枠の求め方の正本と線の太さの帰結、表示の丸めと実際の位置・欄の幅・`step="any"`の矢印、`ShapeExtentReader`が2か所で生成されること、確認項目の書き方の傷。

### Phase08-05「整列・分布」（完了日：2026-11-17。テストプレイ実施済み、問題なし）
* 【到達点】オプションバー末尾に整列6種・分布2種の8ボタン（`#option-align-group`）を足した。整列の基準は選択全体の外枠、分布は外枠どうしのすき間をそろえる（両端は動かさない）。規則は`js/edit/ShapeAlignRules.js`、編集操作と可否の照会は`js/edit/ShapeAlignEditor.js`、DOMは`js/palette/OptionBarAlignGroup.js`。図形ごとに違う移動量をまとめて当てるメソッドを`VectorModel`へ足した（通知1回）。`ShapeExtentReader`に図形1つずつの外枠の照会を足した。押せない条件は「1pxも動かない操作」と「図形の数が足りない」（発注者の決定）。キーは割り当てていない。REQ `261117_1700`・RES `261117_1809`。
* 【破棄：テストの図形の作り方】`Rect`のコンストラクタが対角の座標を取ること（幅・高さではない）はコードを読めば分かる。
* 【破棄：記号の見え方】テストプレイで発注者OK（持ち越しの要点だけ`COWORK_STATUS.md`2章Cのアイコンの項へ残した）。
* 【持ち越し（`COWORK_STATUS.md`2章へ）】整列・分布の仕様で覚えておくこと（分布の入れ子の場合・すき間が負の場合・見えない図形・`1e-9`の許容量）、`ShapeExtentReader`のクラスJSDocの食い違い、可否の同期の回数（性能）。

### Phase 8「精度」フェイズ大番号クローズ（クローズ日：2026-11-18）
* 【解消：`_doc/arch/32_InputModes.md`のテストの列挙の書き漏れ】Phase08-02a由来。`test/core/VertexHandleRules.test.js`が列挙に無かった。Phase 8クローズの調査で`test/edit/PositionInputEditor.test.js`も漏れていたことが分かり、Interrupt（RES `261118_1044` タスク8）で6件に直した。
* 【解消：`_doc/arch/02_main.md`の行数の行の全角括弧】Phase08-02aの追記で開閉が1つ合わなくなっていた（`（`が18個・`）`が17個）。原因は行数の「以前の記録」が入れ子で積み重なっていたことだったため、Interrupt（RES `261118_1044` タスク3・要件12）で現在の値（988行）と今も有効な決定だけに絞り、過去の推移は`_log/res/`とgitを正本とした。`_doc/arch/06_InputTracker.md`の行数の行も同じ方針で整理した（1579行）。
* 【解消：`js/edit/ShapeExtentReader.js`のクラスJSDocの食い違い】「main.jsが1つだけ生成する」と残っていたが、実際は`main.js`の`// 7.10.`と`wiring/DisplayWiring`の内部の2か所。Interrupt（RES `261118_1044` タスク9）でコメントを実態に直した。**インスタンスが2か所にあること自体は変えていない**（2章Cに残した。一本化は`DisplayWiring`の構成を触るPhaseで行う）。
* 【記録：1章のスリムアップで決めた正本】各ファイルの「使う側」の正本は`PROJECT_ARCHITECTURE.md`1章の構成図、importと契約の詳細の正本は`_doc/arch/`の各ファイルの資料。1章の「フォルダ分割の方針」「依存方向」は、フォルダ単位の規則と、その規則から外れる例外だけを書く（Phase 8の相違64件のうち33件が、構成図と1章のPhaseごとの文で同じ「使う側」を二重に列挙していたことから生じていた）。
* 【記録：1章のスリムアップで落としたもの】192・195・199・200・202行から、1ファイル単位のimportの全列挙（約40件）、ファイルごとの「使う側」の列挙、Phaseごとの時系列の語り（「Phase 07-03で〜を足した」等）、重複していた「やらないこと」、実装済みになった「整列と分布」。置く理由・設計判断の理由は全部残した。12,582字から7,307字へ（42%減）。
* 【記録：1章のスリムアップで足した事実】実コードで確かめた4件：`core/`から`shapes/`をimportするのは`core/ShapeFactory`の1ファイルだけ、`io/`のimportは`io/`内と`core/ShapeFactory`のみ、`palette/`は何もimportしない、`asset/sprite/`は何もimportしない葉のモジュール。

### Phase09-01「曲線の連続作成」（完了日：2026-11-19。a・bともテストプレイ実施済み、問題なし）
* 【到達点】曲線のツールでクリックごとに点を打ち、打った点をなめらかに通る曲線（パスの区間の種類`'smooth'`。一様なCatmull-Romを3次ベジェに直す式は`ShapeGeometry.computeSmoothSegmentControls`だけ）を続けて引けるようにした。書き出し形式を版3に上げ、描画要素`bezierPath`を足した（作業データの版は2のまま）。09-01bで曲線のパスも結合・描き足し・端点への吸い付きの対象になり、結果は元の区間の種類を保つ。REQ `261118_1921`・`261119_1002`、RES `261118_1937`・`261119_1059`。
* 【解消：線を引いている途中かの判定（Interrupt「線を続けて引く」由来）】`EndpointSnapper.isDrawingLine()`は「作成途中の図形が続けて引く線の形（直線、または区間の種類によらず開いたパス）か」になり、曲線のツールの作成途中の線も当たる（09-01a）。了承済みの細かいふるまい（クリックの判定の順など）も曲線にそろえた。
* 【解消：書き出しの版上げ（Phase05-02由来）】版3・`bezierPath`の追加（09-01a）、エンジンへの連絡（09-04）。`isPlainObject`の二重定義は`ShapeDataValidation`からのexportで解消した（09-01a）。
* 【破棄：曲線が膨らむ・小さな輪ができる／始点に吸い付いている間と閉じた後で始点の近くの形が少し違う】式の性質で、発注者が許容済み（2026-11-18）。使っていて気になったらInterruptで対応する。
* 【破棄：結合・描き足し・閉じるの確定の瞬間につなぎ目の近くの形が少し変わる】現場設計が許容と決定（2026-11-19）。描いている間に結合後の形を見せる仕組みは作っていない。

### Phase09-02「区間の直線⇔曲線の切り替えと点の滑らかさ」（完了日：2026-11-19。a・bともテストプレイ実施済み、問題なし）
* 【到達点】09-02a：曲線の連なりの途中の点を、オプションバーの「角」のチェックボックスで角にできる（図形データの`corners`。角の点が1つ以上あるときだけ出る）。09-02b：頂点の選択で両端の点を選んだ区間を「直線に」「曲線に」で切り替える（「曲線に」は中点に点を足す）。REQ `261119_1323`・`261119_1753`、RES `261119_1415`・`261119_1804`。
* 【破棄：複数の図形の点を切り替えると変更通知が図形の数だけ出る】取り消しは1件で、見た目は崩れない。
* 【破棄：すべて`false`の`corners`は読み込んで保存し直すとキーが消える】形は変わらない。許容。
* 【破棄：切り替えのボタンを押した後に`Enter`でもう一度押される】重なり順・整列のボタンと同じふるまい。
* 【破棄：`edit/PathCornerEditor`・`palette/OptionBarCornerGroup`の名前（Corner）と中身（区間の切り替えも受け持つ）のずれ】REQの方針（名前を変えずJSDocを実態に合わせる）どおりで、JSDocと資料が正本。

### Phase09-03「曲線・弧の結合」（完了日：2026-11-20。a・bともテストプレイ実施済み、問題なし）
* 【到達点】今の曲線（`curve`）と弧（`arc`）も結合できる線になった。読み替えは`PathJoinRules.chainSourceOf`だけで、今の曲線は「頂点2つ・曲がり方を持つ区間`'bezier'`1つ」（2次→3次で形は変わらない）、弧は「頂点3つ（左端・頂上・右端）・`'bezier'`2つ」（楕円の4分の1の近似。ずれは半径の約0.027%）。弧の端はほかの線から吸い付く先になる。REQ `261119_2059`・`261120_1122`、RES `261119_2113`・`261120_1131`。
* 【解消：曲線の結合（発注者の宿題、Phase05-03のテストプレイ時の前半）】09-01b（曲線のパス）・09-03a（今の曲線）で入った。後半の「区間の削除」は`COWORK_STATUS.md`2章Aに残した。
* 【破棄：5px以内で離れた端点をまとめたとき、今の曲線・弧の端の近くの形がわずかに変わる】除いた端点の側の引っ張る点を動かさない規則のため。吸い付きでの結合・完全に重なる場合は変わらない。許容。
* 【破棄：未知の区間の種類のエラー文に`'bezier'`が出ない】既存のテストの期待値を変えないため（受け付けは広げてある）。本アプリが書く形では起きない。
* 【破棄：結合した弧の当たり判定は、結合前の弧とは別の式（`Path`の折れ線近似）になる】許容量の考え方が少し違うだけで、テストプレイで問題なし。

### Phase09-04「OZ Engineとの往復」（完了日：2026-11-20。発注者の目視で確認済み）
* 【到達点】曲線のパスの種類をひととおり並べた確かめ用のスプライト（13図形）を、エンジンのゲームの土台に`draw(ctx)`のままと`CanvasCache`の焼き付けの両方で一時的に出し、形の違い・欠けがないことを確かめた。エンジンのコードの変更なし。`PROJECT_ARCHITECTURE.md`2章「エンジンとの約束」の(b)（`bounds`は利用側が焼き付けの範囲として読む）・(c)（版3は連絡済み）を直した。REQ `261120_1425`、RES `261120_1441`。

### Phase 9「曲線のパス」フェイズ大番号クローズ（クローズ日：2026-11-22）
* 棚卸しの対象：Phase 9期間のRES 7本（`261118_1937`・`261119_1059`・`261119_1415`・`261119_1804`・`261119_2113`・`261120_1131`・`261120_1441`）と、Phase 8クローズ後のInterrupt「線を続けて引く」のRES `261118_1532`の5章・6章と「開発資料の更新予定」（各RESの最終タスクで反映済み）。仕分けは発注者が承認（2026-11-20）。
* 【破棄：今の曲線（`curve`）への制御点の追加・削除、平行移動のハンドルの追加（Phase01-05 DIR6章の設計決定）】DIRの「やらないこと」がクローズ時の判断に委ねていた項目。曲線のツールが点を打つ曲線に置き換わり、今の曲線を新しく作ることはない。今ある曲線は結合すればパスの点として編集できる。
* 【2章Aへまとめた】「閉じようとしても何も起きない」3件（頂点3つで両端が重なった線の`J`＝09-01b、今の曲線と直線の半月形・今の曲線2本のレンズ形＝09-03a、同じ弧の両端を点なしで結ぶ＝09-03b）を1項にし、パスの編集のPhaseで拾う。
* 【2章Aへ移した】円・弧の半径を画面から変えられない件（Phase08-02a由来・09-03bで判明）を、変形のPhaseで拾う候補にした。
* 【2章Cへ移した】書き出しの外枠に線の角のとがった先（`miter`）が入らない件（09-04）。性能の項に、曲線の区間の100分割の当たり判定（09-01a）を足した。
* 2章Bに残したもの：角・区間の切り替えの取り消しで頂点の選択が外れる（09-02a）、結合した今の曲線の端の点を動かすと曲がりがついてくる（09-03a）、「直線に」「曲線に」のボタンの記号が仮（09-02b）、`CornerTarget`のJSDocの小さな残り（09-02b）。
* 【解消】2章Bの`CornerTarget`のJSDocの小さな残り（09-02b）は、クローズ前のInterrupt（RES `261121_2328`）で直した（2章Bから削除）。
* 開発資料の整合確認：調査（Survey。REQ `261120_1620`・RES `261120_1637`。14タスク）。照合範囲は`git diff 7e0f93f 0979518 -- PROJECT_ARCHITECTURE.md _doc/arch`の18ファイルの追加・変更行で、前からある文は対象から外した（発注者の決定、2026-11-20。ただし区間の種類の増加などで前からある文が実態より狭くなった箇所は対象にした）。相違26件、読み方が分かれる記述約40件、照合できなかった主張（経緯の付記・見た目など）。
* 相違の修正：Interrupt（REQ `261121_2143`・RES `261121_2328`。10タスク。最終コミット`f05ac39`）。発注者の決定（2026-11-21）により、相違26件すべてと、読み方が分かれる記述のうち4件（`16_test.md`の幅の見積もり約1189px→約1261px・`EndpointSnapRules.test.js`の対象の範囲、`12_shapes.md`の見出し「直線のツールで…」・バッククォートの閉じ忘れ）、コードのコメント3か所（`PathCornerRules.js`の`CornerTarget`のJSDoc、`main.js`の削除ボタン・切り取りの「ショートカットと同一経路」）を直した。版3の連絡は「連絡済み」（09-04）を正とし、「未送付」と書いていた`15_io.md`・`40_asset_sprite.md`を直した。「曲線の区間」の語は3章22.の定義（`'smooth'`）を変えず、`'bezier'`まで含めて使っていた側（2章`bezierPath`の条件・`12_shapes.md`の3か所）を直した。JSDocを直した結果、`12_shapes.md`・3章24.の「`CornerTarget`側からの言及は無い」も直した（現場設計セッションの判断）。`.js`の変更はコメント3行だけで、テストは2067件（337スイート）のまま。

### Phase10-01「外枠のハンドルでの拡大縮小」（完了日：2026-11-22。テストプレイ実施済み、問題なし）
* 【到達点】選択（`V`）の外枠と8つのハンドルで拡大縮小できる。図形クラスの共通メソッド契約は19（`createTransformed`）。規則は`core/ScaleHandleRules`、外枠は`ShapeExtentReader.getSelectedGeometryBounds`（線を含まない）。`Esc`の中断は`KeyboardShortcuts`の例外`findCancelableDragBinding`。REQ `261122_1007`、RES `261122_1050`。
* 【解消：円・弧の半径を画面から変えられない件（Phase08-02a由来・09-03bで判明）】外枠のハンドルで変えられる。
* 【破棄：色の欄のピッカーを開いたまま変形すると色の変化が記録されない】通常のマウス操作では起こりにくく、資料3章13.・25.・26.に記録がある。気になったらInterruptで対応する。

### Phase10-02「回転（ドラッグ・円と弧の回転）」（完了日：2026-11-22。テストプレイ実施済み、問題なし）
* 【到達点】外枠の角の外側を引いて回せる。円・弧は`points[1]`・`[2]`を共役な半径として読み、傾いた楕円・裏返した弧も5つの点で表す。作業データの版は3、書き出し形式の版は4（`ellipse`の`rotation`）。REQ `261122_1333`、RES `261122_1415`。
* 【破棄：楕円の分解の値が直感と違う等価な値になる・回した弧の端点の当たりの丸め・幅0の外枠の角の名前】見た目に影響せず、資料2章・3章26.とJSDocが正本。

### Phase10-03「基準点・大きさと角度の数値入力・反転」（完了日：2026-11-22。テストプレイ実施済み、問題なし）
* 【到達点】基準点・幅と高さ・比率の鍵・角度・反転（`Shift`+`H`・`Shift`+`V`）が入り、オプションバーは2行になった。位置の欄は線を含まない外枠の基準点を表す。版は3・4のまま。REQ `261122_1710`、RES `261122_1838`。
* 【解消：複数選択でも比率を保つ案（発注者案、2026-11-12）】比率の鍵で入った。
* 【破棄：入力の数値の受理の3行が`PositionInputRules`と`TransformInputRules`の2か所にある】まとめると規則どうしのimportが増えるための判断で、資料3章27.と`_doc/arch/14_edit.md`が正本。
* 【破棄：角度の欄の書き戻し・前後が同じ変形を記録しないこと・欄の表示の同期】資料3章27.が正本。

### Phase10-04「OZ Engineとの往復」（完了日：2026-11-23。発注者の目視で確認済み）
* 【到達点】変形した図形15個の確かめ用のスプライトを、エンジンで`draw(ctx)`のままと`CanvasCache`の焼き付けの両方で表示し、欠けがないことを確かめた。エンジンのコードの変更なし。版4は連絡済み。REQ `261122_2050`、RES `261122_2058`。

### Phase 10「変形」フェイズ大番号クローズ（クローズ作業：2026-11-23〜）
* 棚卸しの対象：Phase 10期間のRES 4本（`261122_1050`・`261122_1415`・`261122_1838`・`261122_2058`）と`COWORK_STATUS.md`の2章・3章。仕分けは発注者が承認（2026-11-23）。
* 【破棄：`Shift`＋矢印キーが埋まったこと（Phase08-03由来）】資料1章「存在しないもの」と`_doc/arch/07_KeyboardShortcuts.md`が正本。
* 【破棄：RESだけにある設計の記録】10-01の`Shift`の角の「変化の大きいほう」の解釈・ハンドルの下の本体のホバー・スポイト待ち受け中・OSが使う修飾キー付きの`Esc`・浮動小数の誤差など。資料・JSDocが正本で、挙動に関わるものはテストプレイ済み。
* 【縮めた：`InputTracker.js`の行数の履歴】2章Aには今の行数と、状態の所有者を分けるときの注意だけを残した。
* 【訂正：到達不能の枝】円・弧の`hitTestHandle`を「到達不能」とした記述（RES `261122_1415`・資料・JSDoc・`COWORK_STATUS.md`）は誤りで、頂点の選択（`A`）で呼ばれ、奥の図形の頂点を隠す不具合がある。到達不能の枝の整理と合わせてInterruptで直す（2章A）。
* 2章に残したもの：パスの編集のPhaseへ（密集した頂点、端点の吸い付きの対象、頂点を集める2つの関数、アンカーの設計、閉じようとしても何も起きない形、区間の削除）、線の角の先（`miter`）、当たり判定の近似、矢印キーのまとめの鍵の注意。
* 【解消：到達不能の枝（Phase08-02a・10-01由来）と、頂点の選択（`A`）で頂点でないハンドルがほかの図形の頂点を隠す不具合】Interrupt（REQ `261123_1207`・RES `261123_1213`。7タスク。最終コミット`d524ef1`。テストプレイ全項目OK、2026-11-23）。不具合は円・弧の5か所と直線の中点で起きていた。`PointHitRules.findHandleHit`が`VertexHandleRules.isVertexHandle`で頂点だけを当たりにする形に直し、`showHandles`・`selectedIds`（`render`の引数）・各図形の`drawHandles`・選択（`V`）のハンドルの枝・円と弧のハンドルの式・直線の`move`を消した。契約は19から18メソッド。`InputTracker.js`は2035行から2020行、`main.js`は1187行から1183行、テストは2467件から2470件（401スイート）。`Ellipse.setVertex`は既存のテストが使うため、`CursorShapeRules`の(4)の`DRAGGING_HANDLE`（選択（`V`）では通らない）はREQの範囲外のため残した。
* 【解消：資料の整合】調査（Survey。REQ `261123_1310`・RES `261123_1315`。18タスク。最終コミット`c389db7`。相違47件）と、資料を直すInterrupt（REQ `261123_2040`・RES `261123_2050`。12タスク。最終コミット`a1b7bad`。テストプレイなし）で決着した。次の2章・3章の項はこれで解消：書き出し形式の版4が「未連絡」の記述（10-04）、3章25.の確認の状況（10-02）、3章18.の2段の構成（08-02b）、3章17.の配線の切り出しの記述（08-01）、`02_main.md`の`resetViewToCenter`（08-01）、`index.html`のツールパレットのCSSコメントの数値（Phase 8クローズ。ブラウザの実測でy 108〜486）。
* 【訂正：Surveyの記述】No.34の「位置」は誤り。`createTransformed`を呼ぶ`TransformInputEditor`の受け持ちは幅・高さ・角度の欄と反転で、位置の欄は含まない（資料は正しく直した）。
* 【破棄：`16_test.md`の「Node.js v24.20.0で確認」】過去の確認の記録として正しい可能性があり、今からは確かめられない（発注者の決定、2026-11-23）。
* 【破棄：Survey 6章の「読み方が分かれる記述」の残り】経緯の記述・時点の分かる記述・見え方の話で、RES `261123_1315` 6章に一覧がある（発注者の決定、2026-11-23）。
* 【片付け】Phase 10のREQ 7本・RES 7本・DIR 1本を`closed/`へ移した。RES `261123_2050` 5章の申し送り（`computeFrameCenter`の使う側、1章の`Shift`の記述、参照先の無い「…の分のとおり」5か所）は`PROJECT_ARCHITECTURE.md`のスリム化と合わせて直した。`index.html`のコメントの1件は`COWORK_STATUS.md`2章Cに残した。

### Phase 11「図形の一覧」フェイズ大番号クローズ（クローズ作業：2026-11-26〜）
* 棚卸しの対象：Phase 11期間のRES 8本（`261124_1415`・`261124_1815`・`261124_2115`・`261124_2330`・`261125_1445`・`261125_1916`・`261125_2112`・`261125_2339`）と`COWORK_STATUS.md`の2章。Interruptはなし。仕分けは発注者が承認（2026-11-26）。
* 【破棄：11-02の操作感】ショートカットが受理されなかった矢印・`PageUp`等で一覧がスクロールすることがある／macOSの`Ctrl`＋クリックは右クリックの扱い／`Z`・`X`・`C`で描き直しが1回余分に走る。実害が小さい（使っていて気になったらその時にInterruptで対応する。以下の操作感の項も同じ）。
* 【破棄：11-03の操作感】一覧の空いている所のクリックは選択も描き込む先も変えない／`Ctrl`+`I`・`Ctrl`+`A`で選択が空になっても描き込む先は残る／選ばれていない行のドラッグを`Esc`で取りやめた後も選択はその行のまま。テストプレイで合格した決定どおりのふるまい。
* 【破棄：11-04aの操作感】まとめる先が閉じたフォルダの中だとできたフォルダも隠れる／字下げは6段で頭打ち／`Ctrl`+`A`・`Ctrl`+`I`・結合・貼り付けでも選ばれた図形のある閉じたフォルダは開く。同上。
* 【破棄：11-04bの操作感】「自分のコピー」の判定は描き込む先だけで決まる／貼り付けで入ったフォルダも「自分のコピー」に数える（`Ctrl`+`D`で作ったものは数えない）／フォルダを含むファイルのインポート後は図形だけが選ばれる／閉じたフォルダの中への貼り付け・複製でそのフォルダは開く／行のドラッグ中は描き込む先の破線を隠す。同上。
* 【破棄：11-05の操作感】線を引いている途中に吸い付き先が変えられなくなったときは新しい線として残す／ロックした図形の行のホバーはキャンバスで強調される。同上。
* 【破棄：11-06aの性質】回した・裏返した円・弧は、JSを開いて書き出し直すと`rotation`・角度・半径の並びが等価な別の値になることがある（見た目・外枠は丸めの範囲で同じ）／Phase 11-06aより前のエディタでは新しいJSを開けない（版を4のままにした決定のとおり）。
* 【破棄：RESだけにある設計の記録】各RES 5章のタスクごとの実装メモ・計画での判断。資料・JSDocが正本で、挙動に関わるものはテストプレイ済み。
* 【記録：06bの目視】確かめ用の作業ファイル`no_source_check.ozve.json`の、エンジンの画面での見た目は発注者が確認済み（RES `261125_2339`）。エディタ・確認用ページでの見た目は、明示の確認を受けていない。
* 2章に残したもの：操作感の確認待ち（サムネイルの枠と同じ灰色、取り消しで閉じたフォルダが開かない、目の`Alt`＋クリック、変えられない図形が選択から外れる、JSから組み立てた曲線）、呼び出し元の無くなった`VectorModel.deleteShapes`・`getInsertTargetId`、描画要素の`kind`を足すときの注意、2つの「ロック」、性能。コードのコメントの古い説明とテストの残りは、資料を直すInterruptでまとめて直す。
* 【解消：資料の整合】調査（Survey。REQ `261126_0015`・RES `261126_0019`。19タスク。最終コミット`1f7dae8`。相違は延べ65項・重複を除き56件）と、資料を直すInterrupt（REQ `261126_0220`・RES `261126_0959`。17タスク。最終コミット`2d229ae`。テストプレイなし）で決着した。次の2章Cの項はこれで解消：`16_test.md`の古い記述（11-01）、読み直しが要る資料（11-05）、コードのコメントの古い説明（`InputTracker`の描き込む先・`ItemListRules.resolveRowHover`・`EndpointSnapRules`・`PathJoinRules`）とテストの残り（`insertItemsAbove`の題・不要な`assert.ok(inserter)`）（11-04a・11-04b・11-05）。
* 【破棄：`16_test.md`の「Node.js v24.20.0で確認」】Phase 10のクローズと同じ理由で直していない（発注者の決定、2026-11-26）。
* 【破棄：Survey 6章の「読み方が分かれる記述」の残り・照合できなかった主張】経緯の記述・時点の分かる記述・見え方やテストプレイの結果の話で、RES `261126_0019` 6章に一覧がある（発注者の決定、2026-11-26）。
* 【記録：Interruptの持ち越し】範囲外で見つかったコードのコメント4か所（`main.js` 188・211行、`InputTracker.js` 141行、`ScaleHandleRules.js` 125行。外枠の対象の説明が古い）は`COWORK_STATUS.md` 2章Cに残した。`PROJECT_ARCHITECTURE.md` 316行の第7引数の補助の列挙の`deleteSelectedItems`は、スリム化と合わせて直す。
* 【記録：作業の仕方の申し送り】Surveyのタスク6〜18を並列に実行した（発注者の了承。約4倍の速さ、書き込みの衝突なし、監査の差し戻しは13タスク中10）。スキル変更の提案はリード設計へ渡す。資料を直すInterruptでは、`core.autocrlf=true`のため`git show`で測ると作業前の行末もLFに見え、作業ツリーのCRLFがLFに変わったことがあった（気づいて戻した）。
* 【片付け】Phase 11のREQ 10本・RES 10本・DIR 1本を`closed/`へ移した。`PROJECT_ARCHITECTURE.md`のスリム化：1章の「存在しないもの」のPhase 11の分（サブフェイズごとの「入ったもの」「やらないこと」と後で入ったものの断り）を、今も存在しないものだけの1つの列挙にまとめた。「フォルダ分割の方針」の`core/`と「依存方向」は、Phaseごとの例外の列挙とファイル単位のimportの列挙をやめ、フォルダ単位の規則・例外と置く理由だけにした（3行で約13,000字減）。あわせて「依存方向」の第7引数の補助の列挙に`deleteSelectedItems`を足し、3章28.の「やらないこと」の参照先を直した。

### Phase 12「パスの編集」フェイズ大番号クローズ（クローズ作業：2026-11-27〜）
* 棚卸しの対象：Phase 12期間のRES 5本（`261126_1751`・`261126_2112`・`261127_0046`・`261127_1119`・`261127_1807`）と、Phase 11クローズ後のInterrupt「WEBアイコン」のRES `261126_1200`、`COWORK_STATUS.md`の2章。仕分けは発注者が承認（2026-11-27）。
* 【解消：多角形（パス）の特定の区間の削除（発注者の宿題、2026-11-10）】Phase 12-02（RES `261126_2112`）：頂点の選択（`A`）で区間の両端の点を選び、オプションバーの「区間を消す」で消せる。区間をクリックして選ぶ仕組みは入れていない（発注者の決定）。
* 【解消：閉じようとしても何も起きない形（Phase 9由来）】Phase 12-02（RES `261126_2112`）：頂点3つで両端が重なった開いた線・今の曲線と直線の半月形・今の曲線2本のレンズ形は、結合のボタンが押せない見た目になった（頂点2つの閉じたパスは許さない。点を1つ足せば閉じられる）。同じ弧の両端の間を結ぶ線・弧1本の`J`は閉じて半月形になる。
* 【解消：端点への吸い付きの対象を広げるとき（Phase05-04由来）】Phase 12-03（RES `261127_0046`）：結合する吸い付きの対象は広げず、別の種類の結果「吸い付くだけ」（`VertexSnap`、`kind: 'vertex'`）を足した。結合の処理の入口（`#toUsableSnap`）で吸い付くだけを`null`と同じに扱う。`Ctrl`の間は照会しないこと・吸い付いたら丸めないことは保った。
* 【訂正：`VectorModel.deleteShapes`の呼び出し元】「製品コードからの呼び出し元が無くなった」（Phase 11-04a由来）は、Phase 12-01・12-02の点の削除・分割で再び使われるようになったため、`COWORK_STATUS.md`から消した。
* 【破棄：RESだけにある設計の記録】12-01〜12-04の「計画で決めたこと」（テストプレイで了承）と各タスクの実施メモ。資料・JSDocが正本で、決定の要点はDIR `261126_1635`の各サブフェイズのメモにある。
* 【破棄：12-01の当たりの測り方の小さな違い】今の曲線（`curve`）で、点を足すかの許容幅のちょうど境目だけ、クリックの当たりとわずかに食い違う。実害が小さい。
* 【破棄：点を足す・切った所の近くの`smooth`の区間の曲がり方】12-01・12-02でREQが許容した、点を通る曲線の式の性質。
* 【破棄：WEBアイコンの白いロゴが明るい色のタブで見えにくい】REQで承知済み（RES `261126_1200`）。
* 2章に残したもの：操作感の確認待ち（12-02の分割・区間の削除・閉じる、12-03の頂点への吸い付き、12-04の複合パス）、性能（12-03の吸い付きの照会、12-04の複合パスの塗られた所の当たり判定）、コードのコメントの古い記述（12-01・12-02の`VectorModel`のJSDoc、12-04のテストの題名と空行）、選んだ点を図形ごとに束ねる手順の3つの写し。2章Aの残り2件（密集した頂点の選び分け、`InputTracker.js`の肥大化）は2章Cへ移した。
* 【解消：資料の整合】調査（Survey。REQ `261127_2020`・RES `261127_2040`。13タスク。最終コミット`4dd4a70`。相違46件）と、資料を直すInterrupt（REQ `261128_1423`・RES `261128_1531`。17タスク。最終コミット`2607568`。テストプレイなし）で決着した。相違の全件、漏れていた3か所（`15_io.md`の読み込みの関数の第3引数2か所、`12_shapes.md`の「18メソッド」）、今の事実と取り違えやすい記述14件を直した。古い数字は、今のテスト・コードを述べる文は今の値（版5・20メソッド）に直し、経緯の文には時点を書き添えた（振り分けはRES `261128_1531` 5章）。
* 【解消：コードのコメント・テストの題】2章Cに記録していた、`VectorModel`の`replaceShape`・`addShapesWithNewIds`のJSDoc（12-01・12-02）、外枠の説明の「選んでいる図形全体」（`main.js`・`InputTracker.js`・`ScaleHandleRules.js`。Phase 11クローズの持ち越し）、`test/io/SpriteSerializer.items.test.js`の題名と`js/io/DrawElementReader.js`の空行（12-04）を、同じInterruptで直した（あわせて`KeyboardShortcuts`の`join`のJSDoc、`SpriteSerializer`の版の履歴の並び、ほかのテストの題「版4」8か所）。JSDocを直したことで食い違う資料の4か所（`03_VectorModel.md` 26行、`PROJECT_ARCHITECTURE.md` 3章29.・30.、`14_edit.md` 114行）には、発注者の決定（2026-11-28）で時点を書き添えた。
* 【破棄：`16_test.md`の「Node.js v24.20.0で確認」】Phase 10・11のクローズと同じ理由で直していない。
* 【破棄：Survey 6章の「読み方が分かれる記述」の残り】取り違えやすい14件のほかは、経緯・時点の分かる記述で、RES `261127_2040` 6章に一覧がある。
* 【記録：Interruptの持ち越し】範囲外で見つかった資料の食い違い・取り違えやすい言い回し（`69_CompoundPathRules.md` 13行の「4か所が使う」、`12_shapes.md` 13行・`17_sprite_check.md` 19行の「変えていない」系の言い回し、`14_edit.md` 57行の掛かり方）は`COWORK_STATUS.md` 2章Cに残した。`PROJECT_ARCHITECTURE.md`の同じ種類の3か所（`main.js`に操作モードの判定が無いという2か所、`CompoundPathRules`を`core/`に置く理由の`io/`・`edit/`のimportの文）と、`ShapeExtentReader`の説明の「選択中の図形全体」2か所は、スリム化と合わせて直した。RESにあった「`12_shapes.md` 125行の当時の18は誤りかもしれない」は、Phase 08-02aで18になっているため誤りではない（直していない）。
* 【片付け】Phase 12のREQ 8本・RES 8本・DIR 1本（WEBアイコンのInterruptを含む）を`closed/`へ移した。`PROJECT_ARCHITECTURE.md`のスリム化：1章の「存在しないもの」のPhase 12の分（12-01〜12-04のサブフェイズごとの「やらないと決めたこと」と、後で入ったものの断り）を、今も存在しないものだけの1つの列挙にまとめた（後で入った分割・区間の削除・閉じる・吸い付くだけ・複合パス、版5に上げたことで成り立たなくなった「版を上げること」、12-04で足した共通メソッドと食い違う「共通メソッドの追加」を落とし、複合パスの計画の決定は3章31.を参照する形にした）。Phase 11の分の「フォルダの役割（穴・…）」は、穴が複合パスとして入ったことを書き添えた。

### Phase 14「開発資料の作り替え」フェイズ大番号クローズ（クローズ作業：2026-12-03）
* 棚卸しの対象：Phase 14期間のRES 8本（`261201_1435`〔Survey・行き先の表〕・`261201_2107`・`261201_2254`・`261202_1013`・`261202_1327`・`261202_1727`・`261202_1951`〔Survey・突き合わせ〕・`261202_2214`〔Interrupt・直し〕）と`COWORK_STATUS.md`の2章。仕分けは発注者が承認（2026-12-03）。DIR `261130_2119`。
* 到達点：開発資料は`PROJECT_ARCHITECTURE.md`1本（層の地図・責務の持ち主・ソースの引き方。10,878字）。分冊`_doc/arch/`は消し、行き先の表（10759行。`移す`948件・`残す`251件）に従って中身をソースの先頭の責務定義・JSDocへ移した。憲法3章に、複数のファイルに書き足す手順の置き場の文を足した（括弧は「JSDoc・HTML・CSS のコメント」。発注者の決定、2026-12-02）。コードのふるまいは変えていない。テストは4457件。
* 【解消：分冊の行数の記録の書き方（Phase13-02由来）】`_doc/arch/02_main.md`・`06_InputTracker.md`のPhaseごとの行数の積み重ね。分冊を消したため（Phase 14-03。RES `261202_1727`）。行数の記録はやめ、増減はgitで見る。
* 【解消：`_doc/arch/`の行末の混在（Phase08-01由来）】分冊を消し、`PROJECT_ARCHITECTURE.md`はLFの1本になった。資料ごとの行末を保つ注意は`COWORK_STATUS.md` 2章Cに短くして残した。
* 【解消：資料に残る食い違い・取り違えやすい言い回し（Phase 12クローズ由来の3件）】`69_CompoundPathRules.md`・`12_shapes.md`・`17_sprite_check.md`・`14_edit.md`の記述。分冊を消し、中身は14-04のSurvey（RES `261202_1951`）で突き合わせ済み。
* 【解消：コードのコメント・JSDocに残る古い記述（Phase 8・10クローズ、Interrupt「保存ファイルを1つに戻す」由来）】コメントの分は、14-02a〜14-02dと直しのInterrupt（RES `261202_2214`）の経緯の検索で今のコメントに残っていないことを確かめた。テストの名前（`describe`・`it`の文字列）の分だけを`COWORK_STATUS.md` 2章Cに残した。
* 【付け替え】`COWORK_STATUS.md` 1章・2章の分冊・資料の章への参照（約40か所）を、今その事実を持つソースのコメント（`SpriteSerializer`・`ShapeAlignRules`・`Ellipse`・`SidePanelLayoutRules`・`index.html`ほか）へ付け替えるか消した。1章の「開発資料」の段落（Phase 3〜12のクローズの調査の経緯）は短くした（経緯は4章と本ファイルの各Phaseの章にある）。
* 【記録：エンジン側の切れた参照】`D:\ozlab\ozengine-web\oz\ENGINE_API.md` 726行が指す本アプリの資料の位置は、分冊を消したため切れている。エンジン側で発注者が直す（発注者の決定、2026-12-02。RES `261202_1951` 6章）。
* 【破棄：目視確認の推奨・直さなかった項目】各RES 5章の目視確認の推奨（14-02a〜14-02dの各タスク、直しのF-011・F-025・F-044・F-056・F-086・F-105・F-106・F-117ほか）と、直しのInterruptで直さなかった17項目。コメントの言い回しの話で、ふるまいに関わらない。直さなかった理由はRES `261202_2214` 3章・5章。
* 【破棄：RESだけにある設計の記録】各RES 5章のタスクごとの判断（書いた先の選び方・重ねなかった理由など）。コメントが正本で、14-04のSurveyで突き合わせ済み。
* 【破棄：14-04 Surveyの「直さなくてよいもの」20件】理由はRES `261202_1951` 6章「直さなくてよいもの」。
* 2章に残したもの（C）：テストの名前に残る経緯の言い方、`js/shapes/PathJoinRules.js` 328行の「（発注者の決定）」、種類で id を分ける式の写し3か所（`VectorModel.replaceAllShapes`・`ItemAttributeRules.applyItemRename`・`GroupSelectionRules.collectShapeIdsByGroup`。Interrupt候補）。
* 【片付け】Phase 14のREQ 8本・RES 8本（ほかに行き先の表と突き合わせの表のフォルダ2つ）・DIR 1本を`closed/`へ移した。Phase 13のREQ・RES・DIRは、13-03から再開するので移していない。`PROJECT_ARCHITECTURE.md`はPhase 14-03・14-04で入口の地図に書き直し済みのため、クローズでのスリムアップは行っていない。

### Phase 13「UI調整」フェイズ大番号クローズ（クローズ作業：2026-12-03）
* 棚卸しの対象：Phase 13期間のRES 5本（着手前のInterrupt「保存ファイルを1つに戻す」`261129_1402`・`261130_1314`〔13-01〕・`261130_1649`〔13-02〕・`261203_2051`〔13-03〕・`261203_2235`〔13-04〕）と`COWORK_STATUS.md`の2章。仕分けは発注者が承認（2026-12-03）。DIR `261128_1941`。13-02の完了後にPhase 14を挟み、13-03から再開した。
* 到達点：画面はPhotopeaを手本に、上端の2行（メニューバー・オプションバー）・左のツールバー・右のパネルの列（キャンバスの一覧・図形の一覧）・定規・ステータスバーの構成。オプションバーの出すまとまりは今のツールで決まる（判定は`core/OptionBarGroupRules`）。配色は暗い灰色で、色の定義は`index.html`の`:root`の1か所（定規の色は`main.js`がそこから読んで`core/RulerRenderer`へ渡す）。テストは4464件。作業データの版・書き出し形式の版はどちらも5のまま。
* 【解消：メニューの幅・余白などの仮の値（Phase13-02由来）】13-04（RES `261203_2235`）で、Photopeaの画面写しに合わせて見直した（項目の高さ32px・名前の左の余白24px・最小の幅約190px・押せない項目は色で示す）。
* 【解消：分冊の資料の書き方・行末の注意（Phase13-01・13-02由来）】`_doc/arch/`の行数の記録・古い画面の説明・`16_test.md`の書き方など。Phase 14で分冊を消した。資料ごとの行末の注意は`COWORK_STATUS.md` 2章Cに残っている。
* 【移動：`DisplayState`の表示の状態の名前（Phase13-01由来）】DIRの13-03・13-04の持ち越しから、`COWORK_STATUS.md` 2章Cへ移した（配色とは別の話のため13-04で扱わなかった）。
* 【破棄：REQで許した仕様（Interrupt「保存ファイルを1つに戻す」）】名前の頭の`_`が出力（JS）→開くで外れること、書き出したJSが`source`の分だけ大きくなること（RES `261129_1402` 5章）。
* 【破棄：仕様の記録（13-01）】キャンバスの一覧の行の高さを34pxに固定したこと・知らせの欄が出ている間は一覧の部分が縮むこと、右のパネルの列の境目のドラッグ中はキー（`Tab`を含む）を受け付けず`Esc`でも中断しないこと、スクロールバーの分だけ行が狭くなること（RES `261130_1314` 5章3・5・6）。テストプレイでOK。
* 【破棄：実害のない違い・起きない場面（13-02）】読み込み中・キャンバスの切り替え中の一瞬だけ、図形の一覧の下端の複合パスのボタン（押せる見た目で何も起きない）とメニューの項目（押せない見た目）の見た目が違うこと。メニューを開いている間のホイール・右クリックの扱い。ボタンを押してもフォーカスが移らないブラウザ（Safari等）で入力欄にフォーカスを残したまま開くと`Esc`で閉じないこと（Windowsのブラウザでは起きない）。上端の2行の`z-index`（1000000）に`WindowManager`の採番が届くこと（実用上届かない）（RES `261130_1649` 5章4〜6・8）。
* 【破棄：ソースのコメントが正本の決まり（13-02・13-03）】`canvasFileOperations.onChange`の購読（13-02 5章9）、7つのUI部品に同じ形の`setVisible`を置くこと・起動の途中で`syncToolPalette`を呼べないこと（13-03 5章）。
* 【破棄：目視確認の推奨・タスクごとの実施メモ】各RES 5章の目視確認の推奨（テストプレイで確かめ済み）と、計画時の判断・タスクの実施メモ・テストの直し。決定の要点はDIR `261128_1941`の各サブフェイズのメモと、ソースの先頭の責務定義・JSDoc・CSSのコメントにある。
* 2章に残したもの：B＝13-01の`Tab`で絵が44px動いて見えること・たたんだ一覧のスクロール位置、13-02のメニューの押せる/押せない、2行目の幅とキャンバスの一覧の最小の高さの見積もり（実測なし）、13-03の隠すときの確定（色のピッカーの場面を追記）・起動直後の一瞬、13-04の配色の見え方。C＝メニューのプルダウンの折り返し（新規。RES `261130_1649` 5章7）、`js/palette/MenuBar.js`の先頭の責務定義が4行、`DisplayState`の名前。
* 【要約】2章の「ツールバーの最後のボタンの右端」の項（Phase 7からの幅の実測・見積もりの経緯：1行だったころの637px・828px、Phase 10-03で2行にしたときの646px・1026pxなど）と、アイコンの項（もう無い重なり順のボタン⏫🔼🔽⏬・「ツールパレット」の呼び名）を、今の形だけに縮めた。
* 資料の整合：13-03・13-04は最終タスクで`PROJECT_ARCHITECTURE.md`へ反映し監査を通った。13-01・13-02の分はPhase 14で資料を作り替えたあと、14-04のSurveyで突き合わせ済み。クローズでの調査は行っていない。
* 【片付け】Phase 13のREQ 5本・RES 5本（着手前のInterruptを含む）・DIR 1本を`closed/`へ移した。

### Phase 15「塗りの表現」フェイズ大番号クローズ（クローズ作業：2026-12-06）
* 棚卸しの対象：Phase 15期間のRES 8本（Phase 14クローズ後のInterrupt「検査コマンド」`261204_1000`・「PNG出力」`261204_1608`、`261204_1952`〔15-01〕・`261204_2210`〔15-02〕・`261205_1338`〔15-03〕・`261205_1703`〔15-04〕・`261205_2227`〔15-05〕・`261206_1140`〔15-06〕）と`COWORK_STATUS.md`の2章。仕分けは発注者が承認（2026-12-06）。DIR `261204_1904`。
* 到達点：自前のカラーピッカーと半透明の色（`#rrggbbaa`）、閉じた図形の線の位置（内側・中央・外側）、線の端と角の形、塗りの線形・円形のグラデーション（2色。キャンバスの上のグラデーションのツール`G`で向き・範囲を決める）。作業データの版・書き出し形式の版はどちらも6。エンジンでは`draw(ctx)`のままと焼き付けの両方で表示を確かめ、版6は連絡済み（エンジンのコードの変更なし。エンジンの`oz/ENGINE_API.md` 23章は`js/io/SpriteSerializer.js`・`js/io/CodeExporter.js`を参照する文になった。エンジンのコミット`899af04`）。期間中のInterruptで、import の向きの表を読んで照らす検査コマンド`tools/check-rules.js`と、「ファイル」メニューの「出力（PNG）」が入った。テストは5167件。
* 【解消：書き出しの外枠と線の角（Phase09-04由来）】書き出しの`bounds`が線の角のとがった先を含まず、焼き付けで先が切れうる件。15-03（RES `261205_1338`）で線を含む外枠にとがった角の先（`miterLimit`10以下）と四角の端の角を入れ（中央は太さの半分・外側は太さ全部・内側は足さない。発注者の決定、2026-12-05）、15-06（RES `261206_1140`）でエンジンから焼き付けで欠けないこと・エンジン側の懸念から外したことの返信があった。PNG出力の範囲は線を含まない外枠のまま。
* 【更新：今の事実に直した2章の項】外枠の求め方の2つの範囲（線を含む外枠は線の位置・端と角に応じて広げる）、テストの名前に残る経緯（「今の版は5」→6）、2章B・Cの2行目の幅（選択で約1138px→約1210px。`index.html`のコメントは約1174pxで「塗りの設定」のボタンの分が漏れているため、そのコメントの漏れを2章Cに足した）。
* 【要約：仮のアイコン】2章Bの15-02〜15-05の項にあった小パネル・グラデーションのツールの仮のアイコンの記述を、2章Cのアイコンの項へまとめた。
* 【破棄：RESだけにある設計の記録・計画で決めたこと】規則のファイルを`edit/`に置いた理由（15-01）、色を動かさずに［OK］を押したとき・`Enter`と［キャンセル］の扱い（15-01。発注者の決定どおり実装）、手で作った開いた描画要素の`strokePosition`・`updateShapeStyles`の戻り値（15-02）、共通メソッド`getStrokeCapJoinUse`・`MIGRATIONS`を変えないこと・外枠の近似の細部（15-03）、潰れたグラデーション・読めない色の`addColorStop`・種類を選ぶと塗りがONになること・カラーピッカーと小パネルの`Esc`（15-04）、`isScalingSelection`の名前・線を消す再描画の通知・3つの点の意味の写し（15-05）、PNG出力の覚えるタイミング・キーの遮断（2章Bに残した分を除く）。いずれも正本はソースの責務定義・JSDocで、テストプレイで了承済み。
* 【破棄：実害のない・意図どおりの性質】版6の作業データ・書き出したJSは版5までの古いエディタで開けないこと（意図どおり。15-02）。斜めのとがった角がある今までの絵の外枠が少し大きくなること（発注者の決定どおり。15-03）。
* 【破棄：検査コマンドのInterruptの記録】`edit/ → core/`の出元の列挙の書き方・`io/`内のimportの行・表の凡例・`oz-auditor.md`の観点・構成図の`tools/`の行と`edit/ → core/`の箇条の重なり（発注者の判断で残した）・JSDocの書き出しの形（RES `261204_1000` 5章）。検査の見落としは2章Cに残した。
* 【破棄：目視確認の推奨・【関係する範囲】の外で読んだもの・通しの監査の直しの記録・タスクごとの実施メモ】各RES 5章。テストプレイで確かめ済み、または作業の記録で、今の事実はソースのコメントにある。
* 【破棄：REQの書き間違い（15-06）】REQの要件3の「太さ8はどの描画要素のスタイルにも現れない」の文言（番号20〜22も太さ8）。意図どおりに確かめられ、DIR `261204_1904`の15-06のメモに記録した。
* 2章に残したもの：B＝PNG出力（覚えるタイミング・キーの遮断・`localStorage`・`::backdrop`）、15-01〜15-05のテストプレイ済みの項（仮のアイコンを除く）。C＝`InputTracker.js`は2417行、`js/wiring/ToolIconWiring.js`のコメントの漏れ、`index.html`の幅の見積もりのコメントの漏れ（新規）、検査コマンドの見落とし、`.claude/`の下は実装セッションから編集できないこと、Blob URLで読み込む手順の2つの写し。
* 資料の整合：各サブフェイズとInterruptの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映し、通しの監査を通った。クローズでの調査は行っていない。13,339字（Phase 14クローズ時の10,878字の1.23倍。増えたのは主にimportの表と責務の持ち主の行）。経緯の語（Phase番号・REQ/RES参照など）は無かった。
* 【片付け】Phase 15のREQ 8本・RES 8本（期間中のInterrupt 2件を含む）・DIR 1本を`closed/`へ移した。

### Phase 16「重ね方」フェイズ大番号クローズ（クローズ作業：2026-12-07）
* 棚卸しの対象：Phase 16期間のRES 4本（`261206_1850`〔16-01〕・`261206_2130`〔16-02〕・`261206_2321`〔16-03〕・`261207_0912`〔16-04〕。期間中のInterruptはなし）と`COWORK_STATUS.md`の2章。仕分けは発注者が承認（2026-12-07）。DIR `261206_1811`。
* 到達点：図形・フォルダの不透明度（0〜100%。線と塗り・中の図形どうしの重なりも含めてまとめて薄くする。フォルダの入れ子は掛け合わせ）、フォルダの役割の切り抜き（一番下の図形・複合パスの形の中だけに上のアイテムを出す。役割はふつう・複合パス・切り抜きのどれか1つ）。作業データの版・書き出し形式の版はどちらも7（描画要素の`opacity`・`layerBounds`・`group`・`clip`）。エンジンでは`draw(ctx)`のまま・30度回して1.5倍・焼き付けの倍率1・2の4通りで表示を確かめ（`devicePixelRatio` 2でも違いなし）、版7は連絡済み（エンジンのコード・資料の変更なし）。
* 【解消：版7のエンジンへの連絡（Phase16-01由来）】16-01で版7に上げてから未連絡だった件。16-04（RES `261207_0912`）で連絡票を出し、確かめ用スプライト（12場面・40図形・14フォルダ）がエンジンのコードを変えずに正しく描けたとの返信を受けた。前の版（版6）で書き出したJSが今のエディタで開け、`draw`の記録が全行一致することも確かめた。
* 【更新：今の事実に直した2章の項】テストの名前に残る経緯（「今の版は6」→7）。
* 【破棄：RESだけにある設計の記録・計画で決めたこと】`layerBounds`を足した理由と最上位の`bounds`と別のキーにしたこと、サムネイルの複合パスの中の図形を100%で描くこと、作業データの版を書いているテストの数字の直し（16-01）、「書き出したJSのテキストは今と同じ」の読み方（16-02）、版6→7の変換で`opacity`を除くこと、`OPACITY_FULL`をimportして使ったこと、`resolveElementOpacity`の受理範囲を`io/`内に写したこと（16-01）、`buildDrawUnits`の材料の前提・`listClipLayers`の見えない図形の除き方（16-02・16-03）。開発資料に関わるもの（`ThumbnailRenderer`→`OpacityLayerRenderer`の向き、`globalThis`の例外の一覧）は、最終タスクで資料に反映した。
* 【破棄：影響のない性質】`asset/sprite/`のアイコンの絵は古い`DRAW_SOURCE`のままだが、`group`・`clip`を含まないので描き直さなくてよい（16-02・16-03）。上のアイテムをすべて隠した切り抜きのフォルダは、一番下の要素だけが平らに出る（16-03。意図どおり）。
* 【破棄：目視確認の推奨・【関係する範囲】の外で読んだもの・通しの監査の直しの記録・タスクごとの実行メモ】各RES 5章。テストプレイで確かめ済み、または作業の記録で、今の事実はソースのコメントにある。
* 【破棄：REQの書き間違い（16-04）】REQの要件3の「`group`はB・C・D・E・F・G・Kの7つ」「フォルダのB・C・D・E・F・Kが50」（不透明度50のフォルダNが抜けていた。実際は8つ）。並び・回数・`bounds`の期待値はNを含めて合っており、DIR `261206_1811`の16-04のメモに記録した。RES `261207_0912` 4章の「要件4（目視確認）：発注者の目視確認待ち」の書き残しも、エンジンの返信で発注者の確認が済んでいる。
* 2章に残したもの：B＝16-01（重さ・スライダーにフォーカス中のキー・引く途中の取り消し・0%・アイコンが版6のまま）、16-02（ホバーの強調の重なり順・描画要素から開き直したときの形・重さ）、16-03（ボタンが絵だけ・一番下を隠したときの範囲選択・縁のにじみ・開き直したときの2段・当たりの計算量・メニューの「複合パス」）のテストプレイ済みの項。C＝不透明度の上限100の5つの写し、確認用ページの要素の数（最上位だけを数える）、自己交差したパスでの切り抜きの範囲（`evenodd`）。
* 資料の整合：各サブフェイズの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映し、通しの監査を通った。クローズでの調査は行っていない。14,417字（Phase 15クローズ時の13,339字の1.08倍。増えたのは責務の持ち主の6行と`globalThis`の例外の1ファイル）。経緯の語（Phase番号・REQ/RES参照など）は無かった。
* 【片付け】Phase 16のREQ 4本・RES 4本・DIR 1本を`closed/`へ移した。

### Phase 17「曲線のハンドル」フェイズ大番号クローズ（クローズ作業：2026-12-09）
* 棚卸しの対象：Phase 17期間のRES 7本（`261208_1952`〔17-01a・17-01b・17-01c〕・`261209_1058`〔17-02〕・`261209_1331`〔17-03〕・`261209_1422`〔17-04〕・`261209_1558`〔17-05〕）、Phase 16クローズ後のInterruptのRES 3本（下絵その1 `261207_1438`・その2 `261207_1804`・書き方の資料 `261208_1011`。持ち越しは各Interruptの完了時に`COWORK_STATUS.md`の2章へ記録済みで、そのまま残した）と`COWORK_STATUS.md`の2章。仕分けは発注者が承認（2026-12-09）。DIR `261208_1653`。
* 到達点：曲線はすべてヒゲの曲線（区間`'bezier'`の引っ張る点）。点を通る曲線の区間`'smooth'`・角の印`corners`・曲線の図形`curve`・オプションバーの「角」のまとまりは無くなり、作業データは版8（版7→8の移行で前の版のファイルは同じ形のパスになる）。点の種類はヒゲが一直線かで決まる（`shapes/BezierHandle.isSmoothAnchor`）。頂点の選択でヒゲを出して引ける。左のツールバーはペン・曲線ツール・点の追加・点の削除・点の切り替え（`P`で順に切り替え、`1`・`2`はペン・曲線ツール）。メニュー「パス」の「パスに変換」。書き出し形式は版7のまま（エンジンとの往復はしない。DIRの変更履歴で17-06を取りやめた）。テストは5885件。
* 【解消：【Phase09-03a】結合した曲線の端の点を動かすと曲がりが一緒に動く（RES `261119_2113`）】17-01の要件「ヒゲは点と一緒に動く」として正とした（RES `261208_1952` 01b 5章）。
* 【解消：【Phase09-02b】「直線に」「曲線に」のボタンの記号が仮】17-01aでオプションバーの「角」のまとまりごと消した（発注者の決定）。
* 【解消：【Phase11-06a】JSから組み立てた曲線は頂点を動かしてもなめらかにつなぎ直さず「角」「曲線に」が効かない（RES `261125_2112`）】同じ形のデータでもヒゲの一覧・引いた結果が働き、ヒゲで直せる（RES `261208_1952` 01c 5章、`BezierHandle.test.js`）。つなぎ直さない決まりはそのまま。
* 【解消：【Phase12-02】(b)角だった点で分割して閉じ直すとなめらかな点になる・(d)分割した所の近くの曲がり方が変わる（RES `261126_2112`）】角の印を無くしヒゲで点の種類を決めたため、分割・閉じ直しで点の種類と区間の値が元のまま保たれる（`PathSplitRules.split.test.js`・`.segments.test.js`。RES `261208_1952` 01b 5章）。(a)(c)は2章に残した。
* 【解消：17-02の持ち越し】「曲線のツールは画面から選べなくなる」は17-03で左のツールバー・`2`・`P`の順に出た。「`guide/OZVE_GUIDE.md`に直線・曲線のツール・`P`の記述が残る」は、クローズの時点の資料にツールの記述が無いことを確かめた（`smooth`の記述は17-01で版8の書き方に直っている）。
* 【解消：17-05のimportの表の例外のコメント】`js/edit/PathConvertEditor.js`の`// check-rules-ignore import:`は、最終タスクで表を直すのと同時に消した（検査は違反0件）。
* 【解消：17-01aの「`isSmoothAnchor`はテストだけが呼ぶ」】17-01c・17-04のヒゲを引く操作・点の切り替えが呼ぶ。
* 【更新：今の事実に直した2章の項】【Phase09-02a】（角のチェックの話を外し、点の移動・ヒゲの引き・点の追加・削除・切り替え・分割・区間の削除の取り消しで頂点の選択が外れる、とした）、【Phase12-03】(a)のツール名（ペン・曲線ツール）、頂点の選択の2行目の幅（約378px→約255px。`index.html`の見積もりのコメントの値）、性能・モーフィングの項の`Curve`（消えた）、入力欄の項のチェックボックス（今の画面に無い）とコメントの行番号、束ねる手順の写し（3→2。`PathSegmentKindRules`が消えた）、キー`P`、`InputTracker.js`（3146行）・`main.js`（1566行）の行数、仮のアイコン（`✒`・`∿`・`＋`・`－`・`∧`）、`ToolIconWiring.js`のコメントの漏れ（グラデーション・下絵・点のツール）、`PathJoinRules.js`の「（発注者の決定）」の行番号（317行）、初期表示の暗黙の結合の`toolId`（点のツールは`AnchorTool`の値）、密集した頂点の項（ヒゲの先を点より優先）。
* 【破棄：REQで決めた性質】点の削除で前後のヒゲを残してつなぐので形が変わること、直線の側が長さ0のヒゲになること（17-01b）、長さ0のヒゲは出さず引き出せないこと（17-01c。点の切り替えのツールで引き出せる）、点の追加・削除は押した時点で行い引いても形を変えないこと（17-04）、円・弧の形に効かない点（`points[3]`・`[4]`）を変換で捨てること（17-05）。
* 【破棄：影響のない性質】曲線の図形の書き出しが`quadratic`から`bezierPath`になったときの外枠の丸めの差（1e-12程度）、`corners`だけが不正なパスが版8で開けるようになること（読み飛ばしが減る向き）、`Path`のコンストラクタが区間の種類を検証しないこと（呼び出し側の責任。JSDocにある）、本番に無い経路（`InputTracker`を補助なし・部分的な補助で作る場合）。
* 【破棄：RESだけにある設計の記録・計画で決めたこと・タスクごとの実施メモ】移行の式の写しが途中のタスクで3〜4か所あったこと（今は2つ。2章C）、規則のタスクの分け方、テストの置き換えの判断（`SpriteSerializer`の外枠の期待値・往復テストから`curve`を外したこと等）、ペンの判定の表・ツールの種類を呼び出し側から渡す形、点のツールの持ち方・判定の表、変換の読み替えの式の置き場（どれも今の事実はソースの先頭とJSDocにある）。
* 【破棄：目視確認の推奨・【関係する範囲】の外で読んだもの・通しの監査の直しの記録】各RES 5章。テストプレイで確かめ済み、または作業の記録。17-02・17-03で発注者に確かめた点（始点の外側のヒゲを閉じるクリックに使う形、blurの後に線を引き続けられる形、点2つの曲線ツールの線の区間、`∿`の見え方）はテストプレイで個別の指示がなく、2章Bにテストプレイ済みの項として残した。
* 2章に残したもの：B＝17-01（移行・変形での点の種類、引いている途中のスタイル、`Esc`、`Alt`、ヒゲの先の優先）、17-02（閉じる・弧の端点・確定の瞬間・離した後・引いている間のキー・中断）、17-03（点2つの区間・終え方・押して引く）、17-04（ペンの`Alt`・選んでいない図形・カーソル・頂点の選択と同じに働く操作・持ち替え）、17-05（外枠の差・名前・頂点の選択・半径0）。C＝点を通る曲線の式の2つの写し、使われなくなった直線の図形の枝。
* 資料の整合：各サブフェイズの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映し、通しの監査を通った（17-03・17-04・17-05の更新予定が反映済みであることを確かめた）。消したファイル（`Curve`・`PathCornerEditor`・`PathCornerRules`・`PathSegmentKindRules`・`OptionBarCornerGroup`）と`computeSmoothSegmentControls`の名前は資料・`js/`・`test/`・`tools/`・`index.html`・`guide/`に残っていない。クローズでの調査は行っていない。15,962字（Phase 16クローズ時の14,417字の1.11倍）。経緯の語（Phase番号・REQ/RES参照など）は無かった。`node --test` 5885件合格、`node tools/check-rules.js` 違反0件。
* 【片付け】Phase 17のREQ 5本・RES 7本・DIR 1本と、Phase 16クローズ後のInterrupt 3件のREQ 3本・RES 3本を`closed/`へ移した。

### Phase 18「フリーハンドの線」フェイズ大番号クローズ（クローズ作業：2026-12-12）
* 棚卸しの対象：Phase 18期間のRES 2本（`261212_0102`〔18-01〕・`261212_1522`〔18-02〕）、Phase 17クローズ後のInterruptのRES 9本（`261210_1809`・`261210_2023`・`261211_0225`・`261211_0943`・`261211_1028`・`261211_1232`・`261211_1437`・`261211_1721`・`261211_1855`。持ち越しは各Interruptの完了時に`COWORK_STATUS.md`に記録済みで、そのまま残した）と`COWORK_STATUS.md`の2章。仕分けは発注者が承認（2026-12-12）。18-02のテストプレイは発注者に確かめた（済んでOK。RESには記録が無い）。DIR `261212_0026`。
* 到達点：左のツールバーにフリーハンド（`✎`。`P`の順でペンの次）。ドラッグの跡を、離したときに少ない点のヒゲの曲線のパスに置き換える（`shapes/CurveFitRules.fitCurveToTrace`。急に向きを変えた所は角の点）。オプションバーの「精度」（0.5〜10px、初期値2、`localStorage`に覚える）。閉じる・描き足し・つなぐはペンと同じ決まり。作業データ・書き出し形式の版は変わらない。テストは6632件。
* 【移動：1章の各Interruptの行にだけあった残る小さな動き・持ち越し】プロジェクト単位（`'unavailable'`の文言）・行のボタン（3件）・ドロップ（2件）・印（2件）を2章Bへ、zipの`CanvasZipRules.js`の責務定義の予定と`CanvasPalette.js`の行数を2章Cへ移した。ドロップの「zipからの戻しはテストプレイで確かめた」は確認済みの記録のため移さなかった。
* 【更新：今の事実に直した2章の項】`InputTracker.js`（3398行）・`main.js`（1721行）の行数、キー`P`（フリーハンドのボタンの`title`）、仮のアイコン（`✎`）、`PathJoinRules.js`の「（発注者の決定）」の行番号（338行）、`ToolIconWiring.js`のコメントの行番号（47行目）、資料の行末（`PROJECT_ARCHITECTURE.md`・`COWORK_STATUS.md`・`COWORK_STATUS_CLOSED.md`はCRLF、`PROJECT_MILESTONE.md`はLF。2026-12-12の実測）、使われなくなった直線の図形の枝（フリーハンドの行も偽。18-02で同じファイルを触ったが範囲外として残った）。
* 【追加：2章】B＝18-01（押しただけで選択が外れる・角の見分けのしきい値・描き終わりの点のずれ・持ち替えで跡を捨てる）、18-02（つなぎ目の近くの点が落ちる・閉じ目の近くの角・吸い付いた相手が消えたとき・精度の欄の値と見え方・短い直線の跡の閉じ方）。C＝フリーハンドで引いている間の2回の描き直し（性能の項）、テストの名前「5種類すべての…」（`VectorModel.style.test.js`。18-01の持ち越し）、`index.html`の幅の見積もりのフリーハンドの行（約389px、正しくは約425px）。
* 【破棄：【関係する範囲】の外で読んだもの・範囲外のファイルを直した理由・直さない記述】各RES 5章。作業の記録で、今の事実はソースにある（点を打って続けて引く線の記述はフリーハンドに当たらず正しい）。
* 【破棄：当てはめの計算とタスクで決めたこと】接線の向き・ヒゲの長さの採否・テストの波の揺れ（18-01タスク1）、閉じた跡で点が3つ未満なら作らない・長さ0の区間を作らない（18-02タスク1）、ツールの種類の表のフリーハンドの行を受け付ける関数（タスク2）、精度の入力の直し方・通知の形（タスク5）、□を消す場面（タスク9）、離した位置で照会し直すこと。今の事実はソースの先頭とJSDocにある。
* 【破棄：途中のタスクの状態・目視確認の推奨】待機の□が引いている間に残る（18-02タスク3〜8の間だけ。タスク9で解けた）、ボタン・`P`・跡の表示がまだ無い（18-01タスク6・7）、離した直後のちらつき・跡・ボタン・□・`Ctrl`・欄の見え方の確認の依頼。テストプレイで確かめ済み、または作業の途中の記録。
* 資料の整合：各サブフェイズの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映し、通しの監査を通った（18-01・18-02の更新予定が反映済みであることを確かめた。18-02の更新予定4の括弧書き「初期値を`FreehandRules`・`index.html`に書かない」は、ファイルをまたぐ決まりで資料の記載基準に当たるため書かなかった＝RES タスク14）。クローズでの調査は行っていない。18,547字（Phase 17クローズ時の15,962字の1.16倍）。経緯の語（Phase番号・REQ/RES参照など）は無かった。`node --test` 6632件合格、`node tools/check-rules.js` 違反0件。
* 【片付け】Phase 18のREQ 2本・RES 2本・DIR 1本と、Phase 17クローズ後のInterrupt 9件のREQ 9本・RES 9本を`closed/`へ移した。

### Interrupt「パスツールの仕立て直し」（完了日：2026-12-13。REQ `261212_2047`・RES `261212_2058`）
* 【解消：Phase17-04の持ち越し(b)〜(e)】点のツールが選んでいない図形の点にも効くが点が描かれない・カーソルの形がツールごとに変わらない・点のツールの間も頂点の選択と同じに働く・点のツールからの持ち替えで選択が外れる、の4つは、点の追加・削除・切り替えの3つのツールを外して解消（ペン＋`Alt`の(a)は`COWORK_STATUS.md`2章に残す）。
* 【解消：Interrupt「パスを描くときの点の表示」の持ち越し(d)】Phase17-04(a)の「作成モードでは選択集合がいつも空のため」の書き方は、`COWORK_STATUS.md`2章の同じ項を今の形に直して解消。

### Interrupt「アイコンを自前のスプライトにする」（完了日：2026-12-15。REQ `261215_1102`・RES `261215_1107`）
* 【解消：2章Cの「`js/wiring/ToolIconWiring.js`のコメントの漏れ」】「スポイト・キャンバス移動・図形のボタンは文字のアイコンのままで、差し替えない」の記述は、`ToolIconWiring`の作り直し（対象の49個のボタンを`data-sprite-icon`で集めて描く）で無くなった。
* 【解消：2章Cのアイコンの項の「起動時に1回だけ描くため、別の解像度のディスプレイへ移すとぼやけたままになる」】`devicePixelRatio`が変わると描き直すようになった。

### Interrupt「マウスカーソルの整備（その1：形の仕組み）」（完了日：2026-12-15。REQ `261215_1250`・RES `261215_1427`）
* 【解消：2章Bの【Phase02-01】「カーソル形状は常時追従しない」】クリックで選んだ直後・`Delete`の直後・ホイールのズームの直後に前の形が残る件と、左ドラッグ・パンの終わりに一瞬`default`になる件は、変更の通知と操作の終わりに判定し直すようにして無くなった。
* 【解消：2章Bの「パスツールの仕立て直し」(b)】マウスを動かさずにキーで図形が変わったとき、点が入る位置の印が前の位置に残る件も同じ仕組みで無くなった。
* 【解消：コメントの古い記述】「パスツールの仕立て直し」(f)のうち`js/core/CursorShapeRules.js`の分、「スナップを座標で丸める」(c)のうち`js/core/InputTracker.js`の`#applyLeftDragUpdate`の分、「パスを描くときの点の表示」(c)（「中が白の正方形」）。

### Interrupt「マウスカーソルの整備（その2：自前の絵）」（完了日：2026-12-15。REQ `261215_2038`・RES `261215_2047`）
* 【解消：2章Bの「マウスカーソルの整備（その1）」(d)】絵を置くと見えるようになる2点は、発注者の決定どおりにした。ペン・曲線ツールで点を打った直後は「終える」の場面にせず、最後の点から一度離れて戻ったときだけにする。フリーハンドは、離しても閉じた形にならないまれな場合にも「閉じる」の絵が出てよい（コードの変更なし）。

### Interrupt「メニューバーとオプションバーの高さを詰める」（完了日：2026-12-16。REQ `261216_1922`・RES `261216_1935`）
* 【解消：2章Cの「`index.html`の幅の見積もりのコメントの漏れ」】「ツールバーの各行の幅の見積もり」のコメントを、「塗りの設定」のボタンの分を含む実測の値（スタイル約289px・選択約1192px・図形を描くツールなど約305px・フリーハンド約427px・下絵約448px）に直した。

### キャラクターエディタの前のInterrupt（2回目）（クローズ日：2026-12-17。Interrupt 13件と、まとめてクローズするInterrupt REQ `261216_2235`・RES `261217_0932`）
* 以下の13件は、`COWORK_STATUS.md`1章から移した各Interruptの完了時点の記録（「2章」は当時の`COWORK_STATUS.md`の2章。件数・行数・未置きの数はその時点の値）。
* **Interrupt「パスツールの仕立て直し」：完了（2026-12-13。REQ `261212_2047`・RES `261212_2058`。テストプレイOK）。** キャラクターエディタの前のInterrupt（2回目）の1本目（Graphiteのパスツールが手本）。頂点の選択（`A`）で、パスの点のダブルクリックで角⇔なめらか（ヒゲのある点はしまう、ヒゲの無い角の点は前後の点を結ぶ向きの一直線のヒゲを出す。開いた線の端のヒゲの無い点・パスでない図形の点は何もしない）、選んでいる直線・四角・パスの区間を`Ctrl`なしで押すとそこに点が入り（形は同じ。直線・四角はパスになる）押したまま引けばその点を動かせる（入れて動かすまでが取り消し1件）、点が入る位置に区間と直角の薄い青の印（画面上12px）を出す。点の枠・選んだ点の塗り・吸い付きの印は配色の強調の青（`--color-accent`）にそろえた。点の追加・削除・切り替えの3つのツールを外し（`P`はペン → フリーハンド → 曲線ツール）、区間のダブルクリックで点を足す操作も外した。頂点の選択の`Alt`＋クリック・ドラッグとペンの`Alt`＋クリックは残した。残る小さな動き・持ち越しは2章。
* **Interrupt「開いたパスの塗り」：完了（2026-12-13。REQ `261213_0223`・RES `261213_1540`。テストプレイOK）。** キャラクターエディタの前のInterrupt（2回目）の2本目（Graphiteが手本）。開いたパス・弧・直線にも塗りを付けられ、塗りは始点と終点を直線で結んだ形の内側（弧は弓形）にかかり、結んだ所には線を描かない。塗りのない開いた線は線だけが当たり、塗りのある開いた線は塗った範囲も当たる。塗りの欄・塗りの設定・スポイト・グラデーションのツール・`D`が開いた線にも効く（線の位置は選べないまま）。ペン・フリーハンド・曲線ツール・弧で開いたまま描き終えた線は塗りなし、描き始めた線を始点で閉じたときだけ直前の塗り。描き足し・結合・閉じる・分割・区間の削除は元の図形の塗りを引き継ぐ（塗りのある四角を開くと塗りが残る）。切り抜きの一番下が塗りのある開いた線なら塗った範囲で切り抜く。作業データの版は9（移行で開いた線の塗りを塗りなしにし、効いている複合パスの一番下の図形は残す）、書き出し形式の版は8（書き出したJSの`draw`は`closed`を問わず`fillColor`が文字列なら塗る）。図形の共通メソッドに`isClosedOutline()`（閉じた輪郭か。線の位置・線の端・切り抜きの判定が読む）を足し、`isFillable()`は「塗りの欄の対象か」の意味で全図形で真になった（塗られているかは`fillColor`が文字列か）。エンジンへの連絡票はRES末尾にあり、エンジン側での確認は未実施（2章）。テストは6677件。
* **Interrupt「塗りつぶしツール」：完了（2026-12-14。REQ `261214_1640`・RES `261214_1658`。テストプレイOK）。** キャラクターエディタの前のInterrupt（2回目）の3本目（Graphiteが手本）。左のツールバーのスポイトの次に塗りつぶしツール（仮のアイコン`🪣`「塗りつぶし (F)」。操作モード`OperationMode.FILL`、キー`F`。`Ctrl`+`F`はブラウザの検索のまま）。図形をクリックすると今の塗り（単色・グラデーション・塗りなし）で塗り、`Shift`＋クリックで線の有無と色を今の線にし、`Alt`＋クリックで塗りを、`Shift`＋`Alt`＋クリックで線の有無と色を今の塗り・今の線に拾う（選んでいる図形・クリックした図形は変えない。履歴に積まない）。塗っても選択は変えず、どのツールから持ち替えても選択を保ち、`V`・`A`へ戻っても保つ（外枠・ハンドルは出さない。選択集合に働く操作はグラデーションのモードと同じく働く）。当たりは選択のツールの本体の当たりと同じ（塗りのない図形は線だけ）だが選んでいる図形を優先せず、隠れた図形は素通り、ロックした図形が見えていれば何もしない。複合パスの中は一番下の図形を塗る（一番下が変えられなければ何もしない）。押したまま引くと塗らない。カーソルは仮に`crosshair`。今の塗り（`NewShapeStyle`）がグラデーション（種類と2色。座標は持たない）を持つようになり、何も選んでいないときも塗りの設定で線形・円形を選べ、選んだ図形の塗りの種類・グラデーションの色の変更・スポイトの取り込みも今の塗りに覚える（`D`で単色の白。グラデーションのツールのハンドルの操作は変えない）。描き終えた閉じた図形には今の塗りのグラデーションを図形ごとの初めの向き・範囲で付ける（描いている間は始まりの色の単色）。作業データ・書き出しの版は変わらない。テストは6764件。残る小さな動き・持ち越しは2章。
* **Interrupt「グラデーションを引いて置く」：完了（2026-12-14。REQ `261214_2011`・RES `261214_2019`。テストプレイOK）。** キャラクターエディタの前のInterrupt（2回目）の4本目（Graphiteが手本）。グラデーションのツール（`G`）で図形の上を引くと、閾値を超えた時点でその図形1つだけを選び、引いた向き・範囲でグラデーションを置く（離すとハンドルが出る。取り消し1件で、取り消しても選択は置いた図形のまま）。置く先はクリックで選ぶ図形と同じ（`#classifyPoint`の本体の当たり。選んでいる図形を優先し、ロック・隠れた図形は素通り。ホバーと一致）。複合パスの中は当たった図形を選び、複合パス全体の塗りが変わる（一番下が変えられない複合パスの中の図形の上からでは何もしない）。フォルダの中の図形は直接選ぶ。すでにグラデーションの図形は種類と2色を残して向き・範囲だけを引き直し、単色・塗りなし（`fillColor`が`null`。塗りOFFでグラデーションを残す図形も含む）の図形には今の塗りが覚えているグラデーションの種類と2色を付ける（覚えていなければ今までどおり図形の色から透明への線形）。図形の無い所から引くと今までどおり今の選択を引き直し、そこでも単色・塗りなしの図形に同じ決まりで色を付ける。`Shift`の45°刻み・ハンドルを引く操作・クリックだけの選択・今の塗りは変えない。中断（`Esc`・blur・ツールの切り替え）ではグラデーションと選択を押す前に戻す（戻らないものは2章）。押下の判定は`PressActionRules.resolveGradientPressAction`、置くときの選択の変え方は`SelectionRules`、色の求め方は`FillGradientRules.planFillGradientRedraw`。作業データ・書き出しの版・開発資料は変わらない。テストは6781件。
* **Interrupt「アイコンを自前のスプライトにする」：完了（2026-12-15。REQ `261215_1102`・RES `261215_1107`。テストプレイOK）。** キャラクターエディタの前のInterrupt（2回目）の5本目。左のツールバー・オプションバー（「線の設定」「塗りの設定」の小パネルの中を含む）・ステータスバーのアイコンのボタン49個は、`asset/sprite/<ファイル名>.js` を置くとページの読み込み直しでそのスプライトになり、置いていないボタンは今の絵文字・記号・字のまま（コードを直さない）。ファイル名はボタンの`id`（小パネルは`stroke-cap-round`のような「段-値」）で、ボタンとファイル名の対応の持ち主は`index.html`の各ボタンの`data-sprite-icon`だけ。発注者が見る一覧（描き方と49個の表）は`asset/sprite/ICONS.md`（写し。`test/core/SpriteIconRules.list.test.js`が突き合わせる）。アイコンは (0, 0)〜(20, 20) の正方形に描き、ボタンの中の20×20へ拡大・縮小せずに描く（正方形の外は出ない。`bounds`は使わない）。**地は敷かない**（REQの決定「灰色の地を残す」をテストプレイで発注者が変えた。アイコンの後ろは透明でボタンの地・ホバー・押し込みがそのまま見え、暗い地で見える色で描くのはスプライトの側。`--color-sprite-icon-backing`は消した）。起動時に49個を動的な`import()`で並行して読み、読めないものは知らせない（開発者ツールに無いファイルの数だけ404が並ぶ）。読めたが`draw`が無い・失敗するものは`console.warn`で、ボタンは今のまま。`devicePixelRatio`が変わると描き直す（別の解像度のディスプレイでぼやけない）。今の2本の矢印は`tool-select.js`・`tool-vertex.js`になり、発注者が正方形の中へ描き直した。ファイル名の形・描くときの変換は`js/core/SpriteIconRules.js`、配線は`js/wiring/ToolIconWiring.js`。作業データ・書き出しの版は変わらない。テストは6794件。
* **Interrupt「マウスカーソルの整備（その1：形の仕組み）」：完了（2026-12-15。REQ `261215_1250`・RES `261215_1427`。テストプレイOK）。** キャラクターエディタの前のInterrupt（2回目）の6本目（Illustrator・Graphiteが手本）。キャンバスの上のカーソルの形を「場面」（ツールと、ここで押したら起きることの組）で決めるようにし、場面の判定は`js/core/CursorSceneRules.js`の`resolveCursorScene`、場面から形への表は`js/core/CursorShapeRules.js`の`resolveSceneCursor`だけが持つ（場面の一覧はREQの「場面の一覧」、名前はRES 2章と`CURSOR_SCENE`）。見た目で変わったのは、選んでいる図形の上の`Alt`と`Alt`＋ドラッグの複製の間が`copy`、塗りつぶしツールの`Alt`・`Shift`＋`Alt`が`cell`、回している間は回転の絵が外枠と一緒に回る（3°刻み）の3つ。ペンなどの描き足し・閉じる・つながる・終える、頂点の選択の点が入る・つながる・点の切り替え、塗りつぶしの線を変えるは場面として見分けるだけで形は今のまま（絵は7本目）。向きの矢印は傾けない（回し終えた外枠は縦横のまま）。図形・選択・表示・ツール・スポイトの待ち受け・修飾キーが変わったときとドラッグ・パンの終わりに、マウスを動かさなくても、次の描画フレームで形・ホバーの強調・点が入る位置の印・描き始めの吸い付きの表示を判定し直す（まとめ役`js/core/PointerRefreshScheduler.js`、修飾キーの今の状態`js/core/ModifierKeyTracker.js`。線を引いている途中の線の先と吸い付きの表示は動かすまで変えない）。作業データ・書き出しの版は変わらない。テストは6868件。
* **Interrupt「マウスカーソルの整備（その2：自前の絵）」：完了（2026-12-15。REQ `261215_2038`・RES `261215_2047`。テストプレイOK）。** キャラクターエディタの前のInterrupt（2回目）の7本目。`asset/sprite/<ファイル名>.js`を置いてページを読み込み直すと、そのツール・その場面のキャンバスの上のカーソルがその絵になる（コードを直さない）。ファイル名は42個（ツールの絵`cursor-pen`など13個、場面の絵`cursor-pen-close`など29個）で、発注者が見る描き方と一覧は`asset/sprite/CURSORS.md`（コードの中の持ち主は`js/core/CursorSpriteRules.js`。テストが突き合わせる）。押す点は描いたキャンバスの原点(0, 0)、絵は外枠の左上の端から32×32。`cursor-scale`（横向きの矢印）・`cursor-rotate`（右上の角の向き）は原点から半径16の円の中に1枚描けば向きに合わせて回る（回している間は外枠と一緒に3°刻み）。絵の無い場面はツールの絵 → 今の形の順に落ちるが、拡大縮小・回転・パン（`Space`を含む）・スポイトの待ち受け中はツールの絵へ落とさず今の形のまま、塗りつぶしの`Alt`は`cursor-eyedropper` → 今の形（発注者の承認済み）。使えない絵（`draw`が無い・何も描かれないなど）は置いていないのと同じに扱い、カーソルは消えない。ペン・曲線ツールの「終える」の場面は、最後の点から一度離れて戻ったときだけ出す（打った直後のクリックで終わるのは前と同じ）。絵を読んで描く配線は`js/wiring/CursorSpriteWiring.js`、アイコンと共用の読み込みは`js/wiring/SpriteModuleWiring.js`。作業データ・書き出しの版は変わらない。テストは6935件。
* **Interrupt「一覧の行の形をそろえて詰める」：完了（2026-12-15。REQ `261215_2252`・RES `261215_2256`。テストプレイOK）。** キャラクターエディタの前のInterrupt（2回目）の8本目「一覧のレイアウトの調整」の改善点の1（手本はPhotopeaの右のパネル）。キャンバスの一覧の枠・すき間・まわりの余白をやめ、図形の一覧と同じ平らな行（列の幅いっぱい・行の下に細い線・左の余白8px）にした。行の高さ27px（線1pxを含む）・文字14pxは`index.html`の`:root`の`--list-row-height`・`--list-row-font-size`を2つの一覧が共有し、1か所を直せば両方に効く。図形の縮小表示は22px（`js/core/ThumbnailRules.js`の`THUMBNAIL_SIZE_PX`）。開いているキャンバスの行は図形の一覧の選んだ行と同じ地を行いっぱいに敷く（青い枠・太字はやめた。書き出していない印の`*`と斜体は残る）。キャンバス・フォルダの名前はカーソルを当てても色が変わらない。上のプロジェクトの行も同じ高さの平らな行（太字とカーソルの地は残す）。初めに見えるキャンバスの行は5行のまま。テストは6935件。
* **Interrupt「一覧の行のアイコンをそろえる」：完了（2026-12-15。REQ `261215_2342`・RES `261215_2345`。テストプレイOK）。** キャラクターエディタの前のInterrupt（2回目）の8本目「一覧のレイアウトの調整」の改善点の2。キャンバスの一覧（キャンバス・フォルダ・プロジェクトの行）の📤・🗑を、図形の一覧の目・鍵と同じ幅20px・すき間なし・右の余白8pxにし、📤は目と、🗑は鍵と同じ縦の列に並ぶ。幅と余白は`index.html`の`:root`の`--list-row-icon-width`・`--list-row-padding-right`を2つの一覧が共有し、絵の大きさは`--canvas-row-export-icon-size`（📤 12px）・`--canvas-row-delete-icon-size`（🗑 16px。字形が細いため別の値）で決める。スクロールバーが片方の一覧だけに出ても列がずれないよう、2つの一覧とプロジェクトの行はスクロールバーの場所をいつも空ける（`scrollbar-gutter: stable`。発注者の承認済み）。そのため、スクロールバーの出ていない一覧の右端に15pxほどの何も無い帯があり、選んだ行の地と区切り線はその手前で終わる。ボタンの働き・押せる条件は変えていない。テストは6935件。
* **Interrupt「キャンバスの一覧の作成ボタンを入れ替える」：完了（2026-12-16。REQ `261216_0022`・RES `261216_0100`。テストプレイOK）。** キャラクターエディタの前のInterrupt（2回目）の8本目「一覧のレイアウトの調整」の改善点の3。キャンバスの一覧の下のボタンは「キャンバスを作る」「フォルダを作る」の2つになった。「キャンバスを作る」は「ファイル」→「新規」と同じ処理（`canvasLibrary.createCanvas()`）で、開いているキャンバスと同じ場所に「無題 n」を作って開く。絵は「＋」とCSSで描く縦長の紙（`.canvas-list-add-canvas-icon`。改善点の4で自前の絵にするまでの仮）。プロジェクトの作成は、プロジェクトの行を押して出る一覧の一番下（区切りの線の下）の「プロジェクト新規作成」へ移した（作った後に切り替わるのは今までと同じ）。押せる条件はどちらも「新規」と同じ。プロジェクトの絵（紫のフォルダ）と色`--color-project-icon`は消した。テストは6937件。
* **Interrupt「一覧のアイコンを自前の絵にする」：完了（2026-12-16。REQ `261216_1358`・RES `261216_1607`。テストプレイOK）。** キャラクターエディタの前のInterrupt（2回目）の8本目「一覧のレイアウトの調整」の改善点の4。`asset/sprite/<ファイル名>.js`を置いてページを読み込み直すと、2つの一覧の行・見出し・下の帯のアイコンがその絵になる（コードを直さない。置いていないものは今のまま）。ファイル名は`list-*`の15個で、16×16に描く。描き方と一覧は`asset/sprite/ICONS.md`の「一覧のアイコン（16×16）」の章（コードの中の持ち主は`js/core/ListIconRules.js`と`index.html`のCSSの塊「一覧のアイコンの絵」。テストが突き合わせる）。三角の絵はフォルダの行・パネルの見出し・プロジェクトの行の▾（いつも`list-caret-open`）に共通。「フォルダを作る」「キャンバスを作る」の絵は「＋」も含めて1枚で替わる。仕組みは、`js/wiring/ListIconWiring.js`が絵をデータURLにして文書の根へ書き、CSSだけで見せる（行を作り直しても絵が残る）。あわせて下の帯のアイコンを小さくした（フォルダ13×11・紙9×12・「＋」12px。値は`index.html`の`:root`の`--list-footer-…`）。15個の絵はまだ1枚も置いていない（発注者が描く）。テストは6949件。
* **Interrupt「メニューバーとオプションバーの高さを詰める」：完了（2026-12-16。REQ `261216_1922`・RES `261216_1935`。テストプレイOK）。** キャラクターエディタの前のInterrupt（2回目）の8本目「一覧のレイアウトの調整」の改善点の5（手本はPhotopea）。上端の2行の合計を80pxから64pxにした（1行31.5pxずつ）。メニューの名前の地は24px、オプションバーのボタンは幅32×高さ26px、基準点の3×3は幅32×高さ26px（1マス10×8の少し横長）、下絵の［外す］は26px。数値の欄・色の欄は前から24pxなので変えていない。横の幅、アイコンの絵、左のツールバー、開いたメニュー・小パネルの中も変えていない。高さの値は`index.html`の`:root`の`--toolbar-height`・`--menu-name-height`・`--option-button-height`の3つ（それぞれ1か所を直せば変わる）。仕上がりの寸法は現場設計AIがブラウザで実測し（1280×800）、上の値のとおり。JSは変えていない。テストは6949件。
* **Interrupt「`Ctrl`で選択と頂点の選択を一時的に入れ替える」：完了（2026-12-16。REQ `261216_2030`・RES `261216_2051`。テストプレイOK）。** キャラクターエディタの前のInterrupt（2回目）の9本目。選択（`V`）・頂点の選択（`A`）で`Ctrl`（`⌘`）を押している間だけ、もう一方のツールとして働く（スポイトの待ち受け中・ほかのツールは入れ替えない）。どちらで働くかは押した瞬間の`Ctrl`で決め、その操作が終わるまで変えない。点・ヒゲ・外枠・カーソルは`Ctrl`を押した瞬間に変わり（マウスがキャンバスの外なら変えない。ショートカットのときも変わるのは許容）、左のツールバーとオプションバーは変わらない。選択に戻ると点の選択は外れ、元が頂点の選択なら点の選択は残る。選択に足す・外すは、選択・頂点の選択・グラデーションで`Ctrl`から`Shift`（クリック・範囲選択）へ移した（右の一覧は`Ctrl`のまま）。持ち替えに使った`Ctrl`を押し続けている間はスナップ・吸い付きが効き、ドラッグの途中で押した・押し直した`Ctrl`の間だけ止まる（ステータスバーの座標の丸めも同じ）。点のドラッグに`Shift`の方向の限定は無い（発注者の決定）。決め方の持ち主は`js/core/ModeSwapRules.js`、今の値は`InputTracker.getEffectiveMode()`（`getMode()`は元のツールのまま）。作業データ・書き出しは変えていない。テストは7021件。
* **まとめてクローズするInterrupt：完了（2026-12-17。REQ `261216_2235`・RES `261217_0932`。テストプレイOK）。** 「同じファイルを触るときに直す」として残っていたコメント15か所とテスト題名2か所を直した（動作は変えていない）。13件で足した操作を、発注者が9項目の通しのテストプレイで確かめた。テストは7021件。
* 【解消：コメントの直し】`GroupSelectionRules`の余分な空白、`VertexHandleRules`・`BezierHandleRules`・`ScaleHandleRules`の`@param mode`、`PathJoinRules`・`FreehandRules`・`ShapeStyleEditor`・`SelectionKeepRules`の「発注者の決定」、`SelectionKeepRules`の点のツール、`KeyboardShortcuts`の点を足す操作、`CanvasZipRules`の先の予定、`ReferencePointRules`・`OpacityLayerRenderer`・`SpriteFitRules`の使い手、`MenuBarWiring`の「4項目」、`index.html`の下の帯のボタンの数。テスト題名は`SelectionKeepRules.test.js`・`VectorModel.style.test.js`（「5種類」）。
* 【解消：`js/palette/MenuBar.js`の責務定義が4行】今は3行で、憲法の「3行以内」に収まっている。
* 【解消：2章Bの【Phase13-02・13-03】の2行目の幅】Interrupt「メニューバーとオプションバーの高さを詰める」で実測し、`index.html`のコメントを直した（選択で約1192px・頂点の選択で約245px）。キャンバスの一覧のパネルの最小の高さは実測していないので2章Bに残した。
* 【破棄：開いたパスの塗り(e)】塗りのある直線を切り抜きの一番下にすると、上のアイテムは何も見えない。面積0なので当然の結果。
* 【破棄：塗りつぶしツール(f)】REQの【関係する範囲】の外のファイルを変えた記録。作業の記録で、今の事実はソースにある。
* 【破棄：グラデーションを引いて置く(c)】輪郭だけの表示では図形の内側から引くと当たらず、今の選択を引き直す。ホバー・クリックと同じ決まり。
* 【破棄：アイコンを自前のスプライトにする(c)】`20 × devicePixelRatio`が整数でないときに倍率を少し変えて重ねる。計算の説明で、ソースにある。
* 【破棄：マウスカーソルの整備（その1）(c)】図形が裏返っても、向きの矢印は引いているハンドルの名前の向きのまま。REQで決めた仕様。
* 【破棄：マウスカーソルの整備（その2）(c)(d)】回す2枚は原点から半径16の円の外に描くと欠ける（`asset/sprite/CURSORS.md`に書いてある）。ブラウザの表示の拡大でカーソルの大きさがどう変わるかはブラウザ任せで、直せない。
* 【まとめた】絵を置いていない分だけ404の行が並ぶ件は、アイコン・カーソル・一覧のアイコンの3か所にあったので、2章Bの「アイコンを自前のスプライトにする」(a)の1つにした（カーソル(e)・一覧(d)を消した）。
* 資料の整合：各Interruptの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映済み。クローズでは通して読み、経緯の語（Phase番号・REQ/RES参照など）が無いことを確かめ、`tool-select.js`・`tool-vertex.js`の色と中身の説明（今の絵はどちらも白い線で、書かれていた色と違う）を消した。20,061字（Phase 18クローズ時の18,547字の1.08倍）。`node --test` 7021件合格、`node tools/check-rules.js` 違反0件。
* 【片付け】13件のREQ 13本・RES 13本と、まとめてクローズするInterruptのREQ・RES各1本を`closed/`へ移した。

### 資料の片付け（2026-12-17。REQ `261217_1016`・RES `261217_1030`）
移した時点の文。今の事実ではない。

#### 1章から
* **Phase 1「ベクターエディタとしての最低限機能実装とパイプライン構築」：完了（2026-08-12）。** REQ/RES/DIRは各`closed/`。
* **Phase 2「UI・操作充実」：完了（2026-11-01）。** REQ/RES/DIRは各`closed/`。
* **Phase 3「編集基盤」：完了・クローズ済み（2026-11-07）。** `Phase03-01`〜`03-05`（シリアライズ契約・Undo/Redo・複製/コピー＆ペースト・ブラウザ内のキャンバス管理・ファイル入出力）と、期間中のInterrupt 3件（RES `261104_0943`・`261107_0038`・`261107_1357`）が完了。テストプレイは全サブフェイズ実施済み（03-05は2026-11-07に実施し問題なし）。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 4「薄い書き出し」：完了・クローズ済み（2026-11-09）。** `Phase04-01`〜`04-04`（自動テストの導入・スプライトJSの書き出し・書き出したJSの読み込み確認と確認用ページ`sprite-check.html`・OZ Engineでの表示確認と往復）が完了。期間中のInterruptはなし。テストプレイは全サブフェイズ実施済み（問題なし）。エンジンでの表示はエンジン側で確認済み（往復1回）で、スプライトは`<名前>.js`だけを出力する（形式とエンジンとの約束は`js/io/SpriteSerializer.js`の先頭と JSDoc）。自動テストはプロジェクトのルートで`node --test`（規則は`PROJECT_ARCHITECTURE.md`の「ソースの引き方」）。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 5「パスの基礎」：完了・クローズ済み（2026-11-10）。** `Phase05-01`〜`05-04`（図形クラスの共通の関数の切り出し・パスの図形・結合の操作・端点へのスナップと描き足し）が完了。期間中のInterruptはなし。テストプレイは全サブフェイズ実施済み（問題なし）。パスは`js/shapes/Path.js`（図形種別`'path'`。読めるが作れない種別で、結合（ボタン・キー`J`）と直線の描き足しで作る）。作業データの版・書き出し形式の版はどちらも1のまま。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 6「着色」：完了・クローズ済み（2026-11-12）。** 期間中のInterruptはなし。テストプレイは全サブフェイズ実施済み（問題なし）。`Phase06-01`（塗り・線なしのデータと描画）が完了し、作業データの版・書き出し形式の版はどちらも2になった（エンジンへの連絡票はPhase06-05で出す）。`Phase06-02`（プロパティパネルの「図形」の段と既定の色）が完了し、選択中の図形の線・塗り・太さを画面から変えられ、新しく描く図形は直前に使った値（保存しない）で描かれるようになった。`Phase06-03`（塗った内側の当たり判定）が完了し、塗った矩形・円・閉じたパスの内側のクリックで選べ、重なった所では手前の図形が選ばれるようになった（規則は`js/core/PointHitRules.js`）。`Phase06-04`（重なり順の変更）が完了し、プロパティパネルの「重なり順」の段（最前面へ・前へ・後ろへ・最背面へ。キー`Home`・`PageUp`・`PageDown`・`End`）で選択中の図形の描画順を変えられるようになった（規則は`js/edit/ShapeOrderRules.js`、モデルの入口は`VectorModel.reorderShapes`）。`Phase06-05`（OZ Engineとの往復）が完了し、エンジンの手書きの`ship.js`が本アプリの書き出し（版2）に置き換わった（往復1回、エディタ側の直しなし、エンジンのコードの変更なし。エンジンの`ship.js`は以後エンジン側で手で編集しない）。作業データの版・書き出し形式の版はどちらも2。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 7「UIの整え」：完了・クローズ済み（2026-11-14）。** `Phase07-01`〜`07-05`（画面の骨組み・オプションバー・表示・選択と移動の操作・スナップ）が完了。期間中のInterruptは、クローズ前の直しの1件（RES `261114_1933`。テストプレイ実施済み、問題なし）。テストプレイは全サブフェイズ実施済み（問題なし）。画面は、上端のツールバー（🧰・📁・取り消し/やり直し・削除・結合、続けてオプションバー＝線・塗りのON/OFFと色・太さ・重なり順）、その下と左端の定規、下端のステータスバー（キャンバス名・カーソル位置の座標・選択中の図形の大きさ・グリッド1マスの大きさ・表示の切り替え▢◐▦・スナップ🧲と単位・表示倍率・⛶・🎯）、フロートウィンドウのツールパレット（選択・キャンバス移動・スポイト・図形5種）とキャンバスパレットの構成になった（コントロールパネル・図形選択パレット・プロパティパネルはなくなった）。ボタンはアイコンのみで仮のもの（説明とキーは`title`）。足したキーは`Z`・`X`・`C`・`Tab`・`D`・`I`・`Ctrl`+`I`・`Ctrl`+`Shift`+`V`、修飾キーは`Ctrl`+クリック／範囲選択（選択へ追加・解除）・`Alt`+ドラッグ（複製）・`Shift`+ドラッグ（方向の限定）・`Ctrl`を押している間（スナップも端点への吸い付きも働かない）。表示の状態（`js/core/DisplayState.js`）とスナップの設定（`js/core/UnitSnapSettings.js`。初期はON・1px）は作業データ・履歴・保存先に入れず、ページを開き直すと初期値に戻る。図形クラスの共通メソッド契約は17（`drawOutline`・`getHandlePosition`を足した）。作業データの版・書き出し形式の版はどちらも2のまま。サブフェイズごとの決定と実装の内容はCLOSEDの`Phase07-01`〜`07-05`の各章。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 8「精度」：完了・クローズ済み（2026-11-18）。** `Phase08-01`〜`08-05`（下準備のふるまいを変えない分割し直し・頂点の選択ツール〔前半・後半〕・矢印キーでの微調整・位置の数値入力・整列と分布）が完了。期間中のInterruptは、クローズの整合確認に伴う資料の直し2件（RES `261118_1044`・`261118_1405`。どちらも資料と1行のコメントだけで、コードのふるまいは変えていない）。テストプレイは全サブフェイズ実施済み（問題なし）。操作モード「頂点の選択」（`A`）が増え、頂点のハンドルをクリック・`Ctrl`+クリック・範囲選択で選べて、ドラッグ・矢印キー・位置の数値の欄で動かせるようになった（選択（`V`）では図形のハンドルを出さなくなった）。矢印キーは1px・`Shift`で10pxで、続けた微調整は取り消し1件へ畳む（`HistoryManager.commitEdit`の省略できる「まとめの鍵」）。オプションバーの末尾に位置の欄（X・Y。小数第1位。外枠には線の太さを含む）と整列6種・分布2種の8ボタンが増えた（分布は外枠どうしのすき間をそろえる）。ツールパレットの先頭2つのアイコンは`asset/sprite/`の仮のスプライトJSを描く形になった。`InputTracker.js`は共有の定数・判定・分岐の表を`js/core/`の4ファイル（`InputModes`・`FocusKeyYieldRules`・`PressActionRules`・`CursorShapeRules`）へ切り出し、`main.js`の表示の配線は新しいフォルダ`js/wiring/`（`DisplayWiring`・`ToolIconWiring`）へ移した（状態の持ち主は動かしていない）。`edit/`から`core/`の規則をimportする形が3ファイル（`NudgeEditor`・`PositionInputRules`・`PositionInputEditor`）になった。図形クラスの共通メソッド契約は18（`getVertexHandleNames`を足した）。頂点の選択・表示の状態・スナップの設定は作業データ・履歴・保存先に入れない。作業データの版・書き出し形式の版はどちらも2のまま。テストは1261件から1543件（230スイート）に増えた。サブフェイズごとの決定と実装の内容はCLOSEDの`Phase08-01`〜`08-05`の各章。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 8クローズ後のInterrupt「線を続けて引く」：完了（2026-11-18。REQ `261118_1514`・RES `261118_1532`。テストプレイOK）。** 直線のツールでクリックごとに点を打ち、最後の点の再クリック（ダブルクリック）・`Esc`・ツールの切り替えで終える（点2つは直線、3つ以上はパス。始点で閉じる・既存の線の端点から描き足す・別の線とつながる）。`Backspace`/`Delete`・`Ctrl`+`Z`は最後の点を消す。`Shift`で45°刻み。直線とパスの作り分けは`shapes/PathJoinRules`、作成途中の置き換えは`VectorModel.replaceDraft`。作業データの版・書き出し形式の版は2のまま。テストは1543件から1634件（250スイート）に増えた。REQ/RESは各`closed/`（Phase 9と同時に移した）。
* **Phase 9「曲線のパス」：完了・クローズ済み（2026-11-22）。** `Phase09-01`〜`09-04`（曲線の連続作成・区間の直線⇔曲線の切り替えと点の滑らかさ・曲線と弧の結合・OZ Engineとの往復）が完了。期間中のInterruptは、クローズの整合確認に伴う資料の直し1件（RES `261121_2328`。資料とコメント3行だけで、コードのふるまいは変えていない）。テストプレイは全サブフェイズ実施済み（問題なし。09-04は発注者の目視）。曲線のツールは点を通る曲線を続けて引く形になり（作成途中から`path`。区間の種類`'smooth'`）、曲線のパスも直線のパスと同じ操作で描き足し・つながる・閉じる・結合ができる。オプションバーの右端の「角」のまとまりで、点の角（図形データの`corners`）と区間の直線⇔曲線を切り替えられる。今の曲線・弧も結合でき、曲がり方を持つ区間`'bezier'`になる（弧のずれは半径の約0.03%）。書き出し形式は版3（描画要素`bezierPath`）で、エンジンでは`draw(ctx)`のままと焼き付け（`CanvasCache`）の両方で表示を確かめ、版3は連絡済み（エンジンのコードの変更なし）。作業データの版は2のまま。テストは1634件から2067件（337スイート）に増えた。サブフェイズごとの決定はCLOSEDの`Phase09-01`〜`09-04`の各章。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 10「変形」：完了・クローズ済み（2026-11-23）。** `Phase10-01`〜`10-04`（外枠のハンドルでの拡大縮小・回転・基準点と大きさと角度の数値入力と反転・OZ Engineとの往復）が完了。期間中のInterruptは、クローズに伴う2件（使われないハンドルの処理の整理と頂点がつかめない不具合の修正＝RES `261123_1213`、資料の直し＝RES `261123_2050`。後者は資料とコメント5行だけで、コードのふるまいは変えていない）。テストプレイは全サブフェイズ実施済み（問題なし。10-04は発注者の目視）。選択（`V`）で、外枠と8つのハンドルによる拡大縮小、外枠の角の外側のドラッグによる回転（円・弧も回る）、基準点・幅と高さ・比率の鍵・角度・反転（`Shift`+`H`・`Shift`+`V`）が使える。オプションバーは2行になり、位置の欄は線を含まない外枠の基準点を表す。図形クラスの共通メソッド契約は18（`createTransformed`を足し、`drawHandles`を消した）。作業データは版3、書き出し形式は版4（`ellipse`の`rotation`）で、エンジンでは`draw(ctx)`のままと焼き付け（`CanvasCache`）の両方で表示を確かめ、版4は連絡済み（エンジンのコードの変更なし）。テストは2067件から2470件（401スイート）に増えた。サブフェイズごとの決定はCLOSEDの`Phase10-01`〜`10-04`の各章。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 11「図形の一覧」：完了・クローズ済み（2026-11-26）。** `Phase11-01`〜`11-06b`（一覧のためのデータの土台・一覧の表示と選択・並べ替えと描き込む先・フォルダ〔土台・出し入れ〕・表示とロック・書き出しから復元用のデータを外す〔組み立て・エンジンへの連絡〕）が完了。期間中のInterruptは、クローズに伴う資料の直し1件（RES `261126_0959`。資料とコメント・テストの題だけで、コードのふるまいは変えていない）。テストプレイは全サブフェイズ実施済み（問題なし。11-06bはエンジンの画面を発注者が目視）。画面の右端の一覧で、図形とフォルダの名前・並べ替え（行のドラッグ・キー）・描き込む先・フォルダ（まとめる・解除・折りたたみ・出し入れ）・表示/非表示・ロックを扱える。作業データは版4（アイテムの入れ子。`name`・`visible`・`locked`・フォルダ）、書き出し形式は版4のままで、書き出したJSから復元用の`source`を外し、JSは描画要素から組み立てて開く（エンジンへ連絡済み、エンジンのコードの変更なし）。テストは2470件から3699件（609スイート）に増えた。サブフェイズごとの決定はCLOSEDの`Phase11-01`〜`11-06b`の各章。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 12「パスの編集」：完了・クローズ済み（2026-11-28）。** `Phase12-01`〜`12-05`（頂点の追加と削除・分割と区間の削除と閉じる・頂点への吸い付き（結合しない）・複合パス・OZ Engineとの往復）が完了。期間中のInterruptは、Phase 11クローズ後のWEBアイコン（RES `261126_1200`）と、クローズに伴う資料の直し1件（RES `261128_1531`。資料とコメント・テストの題・空行1行だけで、コードのふるまいは変えていない）。テストプレイは全サブフェイズ実施済み（問題なし。12-05はエンジンの画面を発注者が目視）。頂点の選択（`A`）で、区間のダブルクリックで点を足し、`Delete`・`Backspace`・削除ボタンで選んだ点を消せる。オプションバーの「分割」「区間を消す」で線を切り分け・区間を消せ、結合（`J`・🔗）は弧1本も閉じる。図形を描くとき・頂点をドラッグするときに、ほかの図形の頂点に吸い付く（結合しない。`Ctrl`の間は働かない）。一覧のフォルダを複合パスに切り替えると、中の図形を一番下の図形のスタイルで`evenodd`で塗り、穴のあいた形を作れる。図形クラスの共通メソッド契約は20（`appendOutline`・`isInsideOutline`を足した）。作業データは版5（フォルダの`compound`）、書き出し形式は版5（描画要素`compoundPath`）で、エンジンでは`draw(ctx)`のままと焼き付け（`CanvasCache`）の両方で表示を確かめ、版5は連絡済み（エンジンのコードの変更なし）。テストは3699件から4199件（696スイート）に増えた。サブフェイズごとの決定はDIR `261126_1635`の各サブフェイズのメモ。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 12クローズ後のInterrupt「保存ファイルを1つに戻す」：完了（2026-11-29。REQ `261129_1347`・RES `261129_1402`。テストプレイOK）。** UI調整のPhaseの着手前に行うと決めたもの（発注者の決定、2026-11-29）。書き出したJSに復元用の作業データ`source`を入れ直し（スプライトデータは`format`・`formatVersion`・`bounds`・`elements`・`source`の5キー）、JSを開けばフォルダ・名前・隠した図形・ロック・複合パスまで全部戻る。作業ファイル（`.ozve.json`）の出力はなくし（開く・インポートは残る）、キャンバスパレットの出力は「出力（JS）」1つになった。`source`の無いJSは今までどおり描画要素から組み立てて開く。書き出し形式の版・作業データの版はどちらも5のまま。OZ Engineへは連絡票で知らせた（知らせるだけ。表示の確かめ・返信なし）。テストは4199件から4214件（699スイート）に増えた。
* **Phase 13「UI調整」：完了・クローズ済み（2026-12-03）。** `Phase13-01`〜`13-04`（画面の骨組み・メニューバー・オプションバーの入れ替え・配色）が完了（13-02の後にPhase 14を挟んだ）。期間中のInterruptは、着手前の「保存ファイルを1つに戻す」（上の行）だけ。テストプレイは全サブフェイズ実施済み（問題なし）。画面はPhotopeaを手本に、上端の2行（1行目＝メニューバー〔ファイル・編集・パス・表示〕、2行目＝オプションバー。出すまとまりは今のツールで決まる）・左のツールバー・右のパネルの列（キャンバスの一覧・図形の一覧。たためる・境目で高さを変えられる）・定規・ステータスバーの構成になり、浮いているウィンドウは`?dev`の確認用ウィンドウだけ。配色はPhotopeaに合わせた暗い灰色（メニューのプルダウンは白）で、色の定義は`index.html`の`:root`の1か所。作業データの版・書き出し形式の版はどちらも5のまま。テストは4464件。サブフェイズごとの決定はDIR `261128_1941`の各サブフェイズのメモ。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 14「開発資料の作り替え」：完了・クローズ済み（2026-12-03）。** `Phase14-01`〜`14-04`（行き先の表〔Survey〕・資料の中身をソースのコメントへ移す〔`js/core/`・`js/shapes/`と`js/io/`・`js/edit/`・UIと`test/`の4本〕・開発資料を入口の地図に書き直して分冊を消す・行き先の表との突き合わせ〔Survey〕）と、突き合わせで見つかった資料とコメントの直しのInterrupt（RES `261202_2214`）が完了。変えたのはコメント・資料・憲法の1文だけで、コードのふるまいは変えていない。テストプレイはソースのコメントを変えた5本で実施済み（問題なし）。開発資料は`PROJECT_ARCHITECTURE.md`1本（層の地図・責務の持ち主・ソースの引き方）になり、分冊`_doc/arch/`は消した。ファイルの責務・ファイルをまたぐ決まり・流れ・手順の正本は、各ファイルの先頭の責務定義と JSDoc。憲法3章に、複数のファイルに書き足す手順の置き場（一覧・表を持つファイルの先頭か、その一覧・表の直前のコメント）の文を足した。作業データの版・書き出し形式の版はどちらも5のまま。テストは4457件。サブフェイズごとの決定はDIR `261130_2119`の各サブフェイズのメモ。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 14クローズ後のInterrupt「PNG出力」：完了（2026-12-04。REQ `261204_1508`・RES `261204_1608`。テストプレイOK）。** 「ファイル」メニューの「出力（PNG）」（ショートカットなし。見えている図形0個では押せない）で画面中央の小窓に幅・高さ（1〜4096の整数。初期512×512、`localStorage`に覚える＝このアプリで初めての`localStorage`）を入れて出す。範囲は見えている図形全部の線の太さを含まない外枠で、比率を保って収めて中央に置き、余りと背景は透明。描き方は、書き出しと同じ`SpriteSerializer.serialize`→`CodeExporter.toModuleText`のJSをBlob URLで動的importし、その`draw`を画面外の`<canvas>`へ呼ぶ（`js/io/SpriteRasterizer.js`）。外枠の決まり・書き出し形式（版5のまま）・作業データ・エンジンとの約束は変えていない。
* **Phase 15「塗りの表現」：完了・クローズ済み（2026-12-06）。** `Phase15-01`〜`15-06`（自前のカラーピッカーと半透明の色・線の位置・線の端と角の形・グラデーション〔データと描画〕・グラデーション〔キャンバスの上での調整〕・OZ Engineとの往復）が完了。期間中のInterruptは、Phase 14クローズ後の「検査コマンド」（RES `261204_1000`。`tools/check-rules.js`と資料のimportの表）と「PNG出力」（上の行）。テストプレイは全サブフェイズ実施済み（問題なし。15-06はエンジンの画面を発注者が目視）。線・塗りの色の欄は自前のカラーピッカーの小窓で、半透明の色（`#rrggbbaa`）を使える。オプションバーの「線の設定」の小パネルで閉じた図形の線の位置（内側・中央・外側。新しく描く閉じた図形の初期は内側）と線の端（切り落とし・丸・四角）・角（とがった角・丸・面取り）を、「塗りの設定」の小パネルで塗りを単色・線形・円形のグラデーション（2色）から選べる。左のツールバーのグラデーションのツール（`G`）で、グラデーションの向き・範囲をキャンバスの上のハンドル・引き直しで決められる。線を含む外枠に、とがった角の先と四角の端を正確に入れる。作業データの版・書き出し形式の版はどちらも6（描画要素の`strokePosition`・`strokeCap`・`strokeJoin`・`fillGradient`）で、エンジンでは`draw(ctx)`のままと焼き付け（`CanvasCache`）の両方で表示を確かめ、版6は連絡済み（エンジンのコードの変更なし）。エンジンの`oz/ENGINE_API.md` 23章は形式を書き写さず`js/io/SpriteSerializer.js`・`js/io/CodeExporter.js`を参照する。テストは5167件。サブフェイズごとの決定はDIR `261204_1904`の各サブフェイズのメモ。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 16「重ね方」：完了・クローズ済み（2026-12-07）。** `Phase16-01`〜`16-04`（まとめて薄くする仕組みと図形の不透明度・フォルダの不透明度・切り抜き・OZ Engineとの往復）が完了。期間中のInterruptはなし。テストプレイは全サブフェイズ実施済み（問題なし。16-04はエンジンの画面を発注者が目視）。「図形」パネルの一番上の不透明度の欄（スライダー＋数字、0〜100%）で、選んでいる図形・フォルダを、線と塗り・中の図形どうしの重なりも含めてまとめて薄くできる（フォルダの入れ子は掛け合わせ。複合パスの中の図形・フォルダには効かない）。値は行の属性（名前・表示・ロックと同じ）。フォルダの役割は、ふつう・複合パス・切り抜きのどれか1つ（一覧の下の複合パス・切り抜きのボタン。複合パスと切り抜きは入れ替え）。切り抜きのフォルダは、一番下の図形・複合パスの形（輪郭の内側を`evenodd`で数える）の中だけに上のアイテムを出す。作業データの版・書き出し形式の版はどちらも7（描画要素の`opacity`・`layerBounds`、100%未満のフォルダの`group`、切り抜きのフォルダの`clip`）。書き出したJSの`draw`は100%未満の所を画面外のキャンバスに描いてから重ねる。エンジンでは`draw(ctx)`のまま・回転拡大・焼き付け（倍率1・2）で表示を確かめ、版7は連絡済み（エンジンのコードの変更なし）。テストは5680件。サブフェイズごとの決定はDIR `261206_1811`の各サブフェイズのメモ。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 16クローズ後のInterrupt「下絵（その1）」：完了（2026-12-07。REQ `261207_1333`・RES `261207_1438`。テストプレイOK）。** 画像を下絵として図形の後ろ（背景の塗りの上・グリッドの下）に表示する。読み込みは「ファイル」メニューの「下絵を読み込む」・キャンバスへのドラッグ＆ドロップ・「下絵」ツール中の`Ctrl`+`V`（ほかのツールの`Ctrl`+`V`は図形だけ）。1キャンバスに1枚、読み込むと画面の中心に倍率100%・不透明度50%で置き換わる。「下絵」ツール（`🖼`・`U`）を選ぶとオプションバーにX・Y（左上）・倍率（1〜10000%）・不透明度・［外す］が出て、外周に枠が出る。表示/非表示はステータスバーの`▣`・「表示」メニュー・`B`（覚えない）。キャンバスの識別子ごとに、別のIndexedDBのデータベース（`io/UnderlayStorage`。自動保存のDBの版は1のまま）へ画像の`Blob`と位置・倍率・不透明度を覚え、キャンバスの削除と起動時の掃除で消す。状態の持ち主は`edit/UnderlayController`。作業データ・取り消し/やり直し・書き出し・PNG出力には入らない。テストは5744件。持ち越しは2章B。
* **続けてInterrupt「下絵（その2）」：完了（2026-12-07。REQ `261207_1801`・RES `261207_1804`。テストプレイOK）。** 「下絵」ツール中に、下絵の本体を引いて移動（スナップなし。`Shift`は図形の本体ドラッグと同じ横・縦・斜め45°の限定）、四隅の角のハンドルを引いて縦横の比を保った拡大縮小（対角を固定、`Alt`で中心を固定。1〜10000%で止まり裏返らない）。引いている間は表示と欄だけ変え、離したときに1回だけブラウザ内へ覚える。`Esc`・ツールの切り替え・ウィンドウのblur・キャンバスの切り替えでは引き始めに戻し、覚えない。取り消し/やり直しには入らない。倍率の欄は今どおり左上を保つ。テストは5790件。
* **続けてInterrupt「書き方の資料」：完了（2026-12-08。REQ `261208_1002`・RES `261208_1011`。テストプレイOK）。** 外のAI（このリポジトリを読めない）が作業データ（`.ozve.json`）を書くための資料`guide/OZVE_GUIDE.md`（全9章、9章が描画の命令文からの書き直し。写せない表現は近い形で代用し、代用・省いたものを一覧で報告させる）。資料の中の例（印の付いたフェンス）は`test/io/FileContentReader.guide.test.js`が読み込み、読み飛ばし0件と現行の版を確かめる。検査コマンド`node tools/check-ozve.js <ファイル>`（判定は`FileContentReader`。読めない図形の位置と理由を出す。`tools/ → js/io/`の向きを表に足した）。作業データの形・書き出したJSの`draw`の約束を変えたら資料も直す手順を、`DocumentSerializer`（`MIGRATIONS`・`CURRENT_DOCUMENT_VERSION`）・`ShapeFactory`の先頭・`CodeExporter.toModuleText`のJSDocに書いた。エディタのふるまい・作業データと書き出しの形式・版は変えていない。資料を指すだけの全体のスキル`~/.claude/skills/ozve-drawing/SKILL.md`は現場設計が置いた（リポジトリの外）。テストは5805件。
* **Phase 17「曲線のハンドル」：完了・クローズ済み（2026-12-09）。** `Phase17-01`〜`17-05`（ヒゲの曲線にそろえる・ヒゲを引く〔計画は01a〜01cの3本〕・ペン・曲線ツール・点の追加・削除・切り替えのツール・パスに変換）が完了。期間中のInterruptは、着手前の下絵（その1・その2）と書き方の資料（上の3行）。テストプレイは全サブフェイズ実施済み（問題なし）。曲線はすべてヒゲの曲線（区間`'bezier'`の引っ張る点）になり、点を通る曲線の区間`'smooth'`・角の印`corners`・曲線の図形`curve`・オプションバーの「角」のまとまり（「角」「直線に」「曲線に」）は無くなった（前の版のファイル・JSは開くと同じ形のパスになる）。点の種類（なめらか・角）は印に持たず、ヒゲが一直線かで決まる（`shapes/BezierHandle`の`isSmoothAnchor`）。頂点の選択（`A`）で選んだ点とその隣の区間の側のヒゲが出て、先を引いて曲がり方を変えられる（なめらかな点は反対側が一直線を保って付いてくる。`Alt`で引いた側だけが動き角になる。引き1回が取り消し1件）。左のツールバーは直線・曲線のツールに代わり、ペン（`1`。クリックで角の点、押したまま引いてなめらかな点とヒゲ）・曲線ツール（`2`。打った点を通る曲線を引き、引き終えるとふつうのヒゲの曲線）・点の追加・点の削除・点の切り替え（数字キーなし）が1段に並び、`P`を押すたびにこの5つを順に切り替える。ペンと曲線ツールで終えた線は点2つでもパス。頂点の選択・ペンの`Alt`+クリックは点の切り替えと同じ。メニュー「パス」の「パスに変換」で四角・円・弧・直線を同じ見た目のパス（点の数は4・4・3・2）に変えられる。作業データは版8、書き出し形式は版7のまま（曲線は今までどおり描画要素`bezierPath`。エンジンとの往復はしていない）。テストは5885件。サブフェイズごとの決定はDIR `261208_1653`の各サブフェイズのメモ。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **Phase 17クローズ後のInterrupt「スナップを座標で丸める」：完了（2026-12-10。REQ `261210_1655`・RES `261210_1809`。テストプレイOK）。** 機能バックログ「細かい直しの候補」をInterrupt 4本で1つずつ行う、その1本目。スナップ（整数px・グリッド）を、動かすときも座標で丸めるようにした。頂点のハンドルを引くと引いている点がグリッドに乗る（2つ以上選んでいるときは押した点が乗り、ほかは同じ量だけ動く）。図形の本体を引く（`Alt`＋ドラッグの複製も）と、位置の欄の基準点（線を含まない外枠の上の9か所。初期は中心）がグリッドに乗る（基準点は押下時に1回だけ求める）。`Shift`の横・縦は動かす軸だけ乗せ、斜め45°は今までどおり移動量の丸め。ヒゲの先・グラデーションのハンドル・拡大縮小はもともと座標の丸めで、矢印キー（決まった量）・回転・下絵・貼り付けのずらし量・数値の欄は変えていない。丸めは`core/UnitSnapRules`の`roundMoveDeltaAtReferenceToUnit`（足した）で、使われなくなった`roundPointFromOriginToUnit`は消した。テストは5890件。
* **続けてInterrupt「パスを描くときの点の表示」：完了（2026-12-10。REQ `261210_2009`・RES `261210_2023`。テストプレイOK）。** 「細かい直しの候補」の2本目。ペン・曲線ツールで描いている間は打った点を白の四角で出し（付いてくる線の先は出さない。端点から描き足している間は元の線の点も出す）、描き終えると結果のパスを選んだまま点を出す（ツールはペン・曲線ツールのまま。外枠は出さない）。**作成モードでも、ペン・曲線ツールで描き終えた後だけ選択集合が空でなくなった**（選択ツールで選んでいるときと同じに、オプションバー・`Delete`・コピー・切り取り・複製・`J`・重なり順・選択の反転が描いたパスに効く。矢印キーの微調整だけは効かない。`Esc`で外れる）。持ち替えで選んだままなのは、ペン・曲線ツールから選択・頂点の選択（点のツールを含む）・スポイト・ペン↔曲線ツールへ（規則は`core/SelectionKeepRules`）。頂点の選択・点のツールからペン・曲線ツールへ持ち替えると今どおり外れる（発注者の決定。このため`P`の順では点のツールから一回りしてペンへ戻ると外れる）。描くのをやめて何も残らなかったときは何も選ばない。一覧の行のクリックは、描いたパスを選んでいるときは選択を外してから描き込む先を指定する。吸い付きの印は、結合する吸い付き＝青の塗りつぶし（枠も同じ青。選んだ点と同じ見た目）、吸い付くだけ＝太い青の枠（3px）と中の白い点。ペン＋`Alt`の点の切り替えは描いたパスを選んでいても今のまま。打った点の見分けは`PathJoinRules.listDrawnPointHandleNames`、点の一覧は`VertexHandleRules`の`collectVertexHandles`（作成モードでも中身が入る）・`collectDrawnLineHandles`。テストは5919件。
* **続けてInterrupt「キャンバスの一覧のプロジェクトとフォルダ」：完了（2026-12-11。REQ `261211_0214`・RES `261211_0225`。テストプレイOK）。** キャンバスの一覧を「プロジェクト（ゲームタイトルにあたる）→ 入れ子のフォルダ → キャンバス」の木にした。＋プロジェクト・＋フォルダ（一覧の下端の帯）・✎・🗑（中身ごと削除、確認1回、最後のプロジェクトは消せない）・ドラッグで移す（別のプロジェクトへも。移した先は開く）・開閉（ブラウザ内に覚える）。並びはすべて名前順（各階層でフォルダが上）。新規作成・開く（ファイル）・＋フォルダは開いているキャンバスと同じ場所に入る。同じプロジェクトに同じ名前のキャンバスは置けない（書き出すファイル名が大文字小文字の違いを除いて同じなら同じ名前。名前の変更・移動は断って知らせる、開く（ファイル）は［上書き］［リネーム］［キャンセル］の小窓）。今ある重複は確かめずに残す。プロジェクト・フォルダは書き出しに影響しない。保存はデータベースの版を上げず、補助情報のストア（`meta`）に構成を足した（初回の起動で「プロジェクト 1」へ今のキャンバスを入れる）。規則は`js/edit/CanvasTreeRules.js`（木）・`js/edit/CanvasNameRules.js`（名前）。作業データの版・書き出し形式の版は変わらない。
* **続けてInterrupt「選んでいる図形以外を半透明」：完了（2026-12-11。REQ `261211_0938`・RES `261211_0943`。テストプレイOK）。** 「細かい直しの候補」の3本目（左のツールバーの区切り線も同じInterruptで行った）。図形を選んでいる間・描いている間は、選んでいる・描いている図形のほかを、まとめて不透明度50%で表示する（ツールによらない。薄くした図形どうしは透けない。図形・フォルダの不透明度とは掛け合わせ。重なり順は変わらない）。端点から描き足している間の元の線と、作成中の図形はふつうに表示。選んだ図形が複合パス・不透明度100%未満のフォルダ・切り抜きの中なら、いちばん外のまとまり全体をふつうに表示。アウトライン表示でも線を薄くし、下絵・ハンドル・ホバーの強調は薄くしない。表示メニューの「選択パス以外を半透明にする」（下絵の下。✓つき・キーなし・ページを開くとON。保存しない）で切り替える。書き出し・PNG・サムネイルには入らない（`DrawUnitRenderer`・`OpacityLayerRenderer`・`DRAW_SOURCE`は変えていない）。判定は`js/core/DimUnselectedRules.js`、描くのは`CanvasManager.render`（続けて並ぶ薄くする単位を`drawWithOpacity`で1層にまとめる）。左のツールバーは、点の切り替え（∧）と弧（◠）の間に区切り線を入れた。テストは6135件。
* **続けてInterrupt「キャンバスパレットをプロジェクト単位で開く」：完了（2026-12-11。REQ `261211_1024`・RES `261211_1028`。テストプレイOK）。** キャンバスの一覧には開いているプロジェクト（開いているキャンバスが属するプロジェクト。別の状態は持たない）の中身だけを出し、見出しのすぐ下の［▾ プロジェクト名］［✎］［🗑］の行で切り替え・名前の変更・中身ごとの削除をする（▾でプロジェクトの一覧が名前順・✓つきで開く。`Esc`・外のクリックで閉じる）。切り替えると、プロジェクトごとに覚えた最後に開いていたキャンバス（`meta`の新しいキー。書き込みの失敗は`console.warn`だけ）→ 最終更新の新しいもの → 無ければそのプロジェクトに「無題 n」を作って開く。＋プロジェクトは作って切り替える。開いているキャンバス（を含むフォルダ）を消すと同じプロジェクトの中から開き、開いているプロジェクトを消すと名前順の先頭へ切り替える。ドラッグは同じプロジェクトの中だけで、上のプロジェクトの行へ落とすと直下へ出る（別のプロジェクトへの移動は`CanvasTreeRules.resolveDropParent`で止め、`findMoveConflict`のキャンバス名の理由・`moveCanvasNameTaken`は通らないまま残した）。「ファイル」メニューの末尾に「保存データをすべて消去する」（確認2回。1回目で出力（JS）を促す）を足し、キャンバスの記録・構成・開閉・最後に開いていたキャンバス・下絵・PNG出力の幅と高さを消してページを読み込み直す（データベースは消さずストアの中身を消す。消去中は保存を止め、`beforeunload`の確認を出さない）。どれかに失敗しても残りは消しにいき、読み込み直さずに知らせ、`'unavailable'`で続ける。手順は`js/edit/SavedDataEraser.js`（新規）、保存先ごとの口は`CanvasStorage.clearAll`・`UnderlayStorage.clearAll`・`PngSizeStorage.clear`。データベースの版・作業データ・書き出しは変わらない。テストは6237件。
* **続けてInterrupt「zipで書き出す」：完了（2026-12-11。REQ `261211_1224`・RES `261211_1232`。テストプレイOK）。** 「ファイル」メニューの「出力（PNG）」の下に「開いているプロジェクトをzipで保存する」（押せる条件は出力（JS）と同じ。キーなし）。`日付時間_プロジェクト名.zip`（押した時点のローカルの`YYMMDD_HHMM`）の一番上にプロジェクトの中身を直に置き、フォルダの構成のまま、1キャンバスにつき出力（JS）と同じ中身・ファイル名のJSを入れる（図形0個も空のJS。フォルダはすべて`/`で終わる項目として入る）。フォルダのzipは`日付時間_フォルダ名.zip`で中をフォルダ名（日付時間なし）のフォルダ1つで包む。口は`CanvasFileOperations.exportContainerZip(containerId)`で、画面からはまだ呼ばない（次の「キャンバスパレットの行のボタン」で呼ぶ）。開いているキャンバスは画面の今の中身（押した時点。最初の`await`より前に組み立てる）、ほかはブラウザ内の記録から作る。読めないキャンバスは入れず、一部だけ読めたものは読めた図形で入れ、名前を知らせ欄に出す（`zipIncomplete`。失敗は`zipExportFailed`「zipで保存できませんでした。」）。`'unavailable'`ではフォルダの構成はメモリ上のまま、キャンバスは開いているもの1つだけ（ほかは知らせない）。前からある名前の重複・同じ段のフォルダとファイルのぶつかりは後から来た方に` (2)`…。zipは格納（圧縮なし）・CRC-32・UTF-8の印（ビット11）、ZIP64は持たない（項目65535超・4GB以上は失敗の知らせ）。zipのバイト列は`js/io/ZipArchive.js`の`buildZipArchive`、パスの一覧は`js/edit/CanvasZipRules.js`の`listCanvasZipEntries`、手順は`js/edit/CanvasZipExporter.js`（いずれも新規）、zipのファイル名・ダウンロードは`DocumentFileIO`、`CanvasLibrary`には読むだけの照会`describeContainer`・`readCanvasDocument`を足した。「保存データをすべて消去する」の1回目の確認は、プロジェクトごとのzip保存を促す文面に直した。作業データ・書き出し形式・データベースの版は変わらない。テストは6316件。
* **続けてInterrupt「キャンバスパレットの行のボタン」：完了（2026-12-11。REQ `261211_1428`・RES `261211_1437`。テストプレイOK）。** キャンバスパレットの行は「名前・📤・🗑」になり、✎ はなくなった。キャンバスの行の📤は、そのキャンバスを開いてから出力（JS）と同じ書き出しをする（開けなかったら書き出さず、知らせも足さない。手順は`CanvasFileOperations.exportCanvasSprite`）。フォルダの行・上のプロジェクトの行の📤は`exportContainerZip`を呼ぶ。3種の📤は`title`の文面で見分ける。押せる条件は今までどおり`MenuItemRules.isCanvasManageLocked`。名前の変更はどの行も名前のダブルクリックで、行の中に欄が出る（図形の一覧と同じ`resolveNameEditKey`を使う。`Enter`・フォーカスが外れると確定、`Esc`で取りやめ、変換中は無視）。1回目のクリックの動きは先に起きる（キャンバスは開き終わってから欄を出す。開けなくても出す。フォルダは2回開閉した後、プロジェクトは一覧を閉じた後）。ダブルクリックは`dblclick`を使わず、押下の記録を`js/core/DoublePressRules.js`（新規。何も import しない。間500ms・ずれ4pxに固定）で比べて見分ける。`main.js`が`CanvasPalette`へ注入する。押せない名前のボタンは`pointer-events: none`で押下を行へ通す。欄は行の作り直し（`render`）をまたいで残す。`CanvasLibrary`は触っていない。キャンバスの名前を新しく付けるときの`promptCanvasName`は`window.prompt`のまま。テストは6361件。
* **続けてInterrupt「JS・`.ozve.json`・フォルダをドラッグ＆ドロップで読み込む」：完了（2026-12-11。REQ `261211_1637`・RES `261211_1721`。テストプレイOK）。** 「細かい直しの候補」の4本目（最後）。ウィンドウのどこへ落としても受ける（受け口は`js/wiring/FileDropWiring.js`の1か所。キャンバスの上だけだった下絵のドロップもここへまとめ、`UnderlayWiring`は`paste`だけになった。`dropEffect`はいつも`'copy'`）。バラのファイルは、ふつうに落とすと開く（開いているキャンバスと同じ場所）、`Shift`でインポート（ファイルごとに取り消し1件）、画像は下絵（名前順で先頭の1枚。読み終えた後に表に出ているキャンバスに付く）、`.js`・`.json`以外は読まない。11個以上は`window.confirm`で確認。フォルダは構成ごと（空のフォルダも）入れる先（開いているキャンバスの実際の親）へ読み込み、各段で同じ名前のフォルダに合わせ、中の`.js`だけを読む（`Shift`・確認なし）。読む順はフォルダ→バラのファイル、各段はフォルダが上で名前順。1枚ずつ画面に開かず、記録と置き場所を書いてから、作った・上書きした最後の1つだけを開く（インポートを1つでも行ったら開き直さない。開いているキャンバス自身の上書きは今の`overwriteCanvasFromShapes`を通り、履歴が消え表示が初期に戻る）。名前のぶつかりの小窓に「残りも同じにする」（ドロップで後にまだ読むファイルがあるときだけ。✓＋［リネーム］はそのファイルだけ入力欄を出し、2つ目から`suggestion`の名前で入れる。メニューの「開く」の小窓には出ない）。読めなかった・一部だけ読めた・図形がなかった・使わなかった画像・`'unavailable'`で開けなかった・保存できなかったファイルは、読み終えてから一覧の小窓（`palette/DropReportDialog`）に区分ごとに出す（フォルダの中はパス）。引いている間は画面の上に帯（`palette/FileDropBand`。`Shift`で文言が切り替わる。`dragenter`・`dragleave`の数で出し入れ）。読み込み中・処理中・小窓（`dialog[open]`）が開いている間は何も読まない（**画像のドロップもこの間は下絵にならない**。今までは処理中・小窓の有無によらず下絵になっていた）。手順は`js/edit/CanvasDropImporter.js`、見分けと読む順は`js/edit/CanvasDropRules.js`の`planDropImport`、落とした物の取り出し・フォルダの中身の読み取りは`js/io/DroppedItemReader.js`、受け付けの規則は`js/core/FileDropRules.js`（いずれも新規）。`CanvasLibrary`には開かずに作る・上書きする・フォルダを探す／作る口（`createCanvasWithoutOpening`・`overwriteCanvasInPlace`・`ensureFolder`・`getCreationParentId`）を足した（2329行。持ち越しの「キャンバスの一覧の管理の大きさ」の項も参照）。作業データ・書き出し形式・データベースの版は変わらない。テストは6447件。
* **続けてInterrupt「書き出していない変更の印」：完了（2026-12-11。REQ `261211_1844`・RES `261211_1855`。テストプレイOK）。** キャラクターエディタの前のInterruptの1本目。変更したキャンバスは、キャンバスの一覧の行で名前の頭に`*`を付けて斜体にする（例：`*hero`。プロジェクト・フォルダの行には出さない。`*`は表示だけで名前に入らない。末尾に付けていたのを追記の修正で頭へ移した＝RES `261211_1855` 末尾の追記、`fdf3481`）。印が付くのは、取り消しの履歴に記録される編集（インポートを含む）・キャンバス名の変更・新しい空のキャンバス（＋プロジェクト・消去の後の「無題 1」を含む）・［リネーム］でファイルと違う名前で開いたとき。付かないのは、ファイル・ドロップで開いた直後・［上書き］の直後・キャンバスの一覧の移動・プロジェクト／フォルダの名前の変更・開閉・下絵・PNGの出力・図形の一覧のフォルダの開閉。消えるのは、出力（JS）・行の📤・zipで保存（全部を入れたキャンバスだけ）。取り消し・やり直しで、書き出したとき（ファイルから開いたとき・印の無いキャンバスを開いたとき）の履歴の状態まで戻すと外れる（見分けは`HistoryManager.getStateToken()`。中身は比べない。再読み込み・切り替えの後と、基準の後に名前を変えたときは取り消しで外れない）。印はブラウザ内（metaストアの印のあるキャンバスの識別子の集合）に覚え、再読み込みでも残る。この機能を入れる前からあるキャンバスには付かない。「保存データをすべて消去する」の1回目の確認の先頭に「編集後に書き出していないキャンバスがあります（n個）。」と「プロジェクト名 / キャンバス名」を10個まで（超えたら「ほかn個」）並べる。タブを閉じる・再読み込みの確認（`beforeunload`）は変えていない（独自の文言を出せないため、発注者の決定）。印の状態と基準は`CanvasLibrary`（2556行）、印の決め方と消去の確認の並べ方は`js/edit/UnexportedMarkRules.js`（新規）。作業データ・書き出し形式・データベースの版は変わらない。テストは6521件。
* **Phase 18「フリーハンドの線」：完了・クローズ済み（2026-12-12）。** `Phase18-01`・`18-02`（描いた跡を曲線にする・ツール／忠実さの設定・閉じる・つなぐ）が完了。期間の前のInterruptは上の9行（Phase 17クローズ後。残る小さな動き・持ち越しは2章）。テストプレイは全サブフェイズ実施済み（問題なし）。左のツールバーのペンのすぐ下にフリーハンド（`✎`「フリーハンド (P)」。数字キーなし。`P`の順はペン→フリーハンド→曲線ツール→点のツール）。ドラッグの跡を、離したときに少ない点のヒゲの曲線のパスに置き換える（間引き→角で区切る→Schneiderの方法の当てはめ。急に向きを変えた所は角の点、ゆるやかな所はなめらかな点。引いている間の跡は1pxの補助の線。クリックだけでは作らず、`Esc`で捨てる。1回のドラッグが取り消し1件。描き終えると結果のパスを選んだまま点を出す）。オプションバーの「精度 [2] px」（0.5〜10、0.5刻み、画面上のpx。小さいほど元の線に近い）は次に描く線から効き、`localStorage`に覚える（保存データをすべて消すと初期値に戻る）。閉じる・描き足し・つなぐはペンと同じ決まり（始点から一度8pxより遠くへ出てから始点の近くで離すと閉じる、開いた線の端点から描き始めると描き足し、別の開いた線の端点の近くで離すとつながる。`Ctrl`で吸い付きを止める。つなぎ目は、相手の端にヒゲがあり跡がその向きのまま続くときだけなめらか）。当てはめは`js/shapes/CurveFitRules.js`、見分けとパスへの組み立ては`js/shapes/FreehandRules.js`、精度の値の決まりは`js/core/FreehandToleranceRules.js`。作業データ・書き出し形式の版は変わらない（エンジンとの往復はしていない）。テストは6632件。サブフェイズごとの決定はDIR `261212_0026`の各サブフェイズのメモ。REQ/RES/DIRは各`closed/`。棚卸しの結果は4章。
* **キャラクターエディタの前のInterrupt（2回目）：完了・クローズ済み（2026-12-17）。** Phase 18クローズ後のInterrupt 13件（REQ `261212_2047`〜`261216_2030`・RES `261212_2058`〜`261216_2051`）と、まとめてクローズするInterrupt（REQ `261216_2235`・RES `261217_0932`。コメント15か所とテスト題名2か所の直しと、通しのテストプレイ）。テストプレイは全件実施済み（問題なし）。作業データは版9、書き出し形式は版8（エンジンへの連絡票は未送付。2章B）。テストは7021件。今の形は次のとおり（1件ごとの詳細はCLOSEDの「キャラクターエディタの前のInterrupt（2回目）」の章）。REQ/RESは各`closed/`。棚卸しの結果は4章。
  * 頂点の選択（`A`）：選んでいる直線・四角・パスの区間を押すと点が入り、押したまま引くと動く。点のダブルクリックで角⇔なめらか。点の追加・削除・切り替えのツールは無い（`P`はペン → フリーハンド → 曲線ツール）。
  * 塗り：開いたパス・弧・直線にも塗りを付けられる（始点と終点を結んだ内側。描き終えた時点では塗りなし、始点で閉じたときだけ直前の塗り）。塗りつぶしツール（`F`）は、クリックで今の塗りを付け、`Shift`で今の線を付け、`Alt`で塗りを、`Shift`＋`Alt`で線を拾う（選択は変えない）。今の塗りはグラデーション（種類と2色）も持つ。グラデーションのツール（`G`）は、図形の上から引くとその図形を選んで置き、図形の無い所から引くと今の選択を引き直す。
  * `Ctrl`・`Shift`：選択（`V`）と頂点の選択（`A`）は、`Ctrl`を押している間だけ入れ替わる（今働くツールは`InputTracker.getEffectiveMode()`、決め方は`js/core/ModeSwapRules.js`）。選択に足す・外すは`Shift`＋クリック・`Shift`＋範囲選択（右の一覧は`Ctrl`のまま）。
  * 絵の差し替え：`asset/sprite/`に決まった名前でスプライトJSを置くと、ボタン（20×20）・一覧のアイコン（16×16）・カーソル（32×32）がその絵になる（コードは直さない。無いものは今の形のまま）。描き方と名前は`ICONS.md`・`CURSORS.md`。置いてあるのは`tool-select.js`・`tool-vertex.js`の2本。カーソルは場面（`js/core/CursorSceneRules.js`）で決まり、マウスを動かさなくても判定し直す。
  * 画面：2つの一覧の行は高さ27px・文字14px・右のアイコン20px幅でそろえた（値は`index.html`の`:root`の`--list-row-…`）。キャンバスの一覧の下のボタンはキャンバス・フォルダを作る2つで、プロジェクトはプロジェクトの一覧の一番下から作る。上端の2行は合計64px。
* **開発資料**：Phase 14で入口の地図に作り替えた（`PROJECT_ARCHITECTURE.md`1本。キャラクターエディタの前のInterrupt（2回目）のクローズ時点で20,061字。作り替えた直後は10,878字、作り替える前は本体と分冊`_doc/arch/`で1,048,920字）。記載基準は`PROJECT_ARCHITECTURE.md`冒頭、ソースのコメントの書き方は憲法3章。Phase 3〜12の資料の整理・整合確認の経緯は4章と`COWORK_STATUS_CLOSED.md`の各Phaseの章。

#### 2章Bから
  * 【Phase02-04】実装AIの確認は合成イベントのみで、画面描画の目視、実キー入力でのブラウザズーム（`Ctrl`+`=`/`-`/`0`）・ページ全選択の抑止、IME変換中の挙動、macOSの⌘系、削除ボタン押下直後の`Space`/`Enter`（`disabled`化後もフォーカスがボタンに残ることを確認済み）は未確認（RES `261031_2121` 5章）。Phase07-04で足した操作（`Ctrl`+クリック・`Alt`+ドラッグ・`Shift`+ドラッグ・`Alt`の単独押下・`Ctrl`+`I`・`Ctrl`+`Shift`+`V`・`D`・`I`）は、発注者のテストプレイ（実際のブラウザ。2026-11-14）で問題なし。macOSの`⌘`+クリック（macOSの`Ctrl`+クリックは右クリックの扱いになる）・`Option`+ドラッグ、IME変換中の`D`・`I`、Firefoxの`Ctrl`+`I`（ページの情報）は「環境があれば」と依頼した項目で、実施したかは確認していない。Phase07-05で足した操作（スナップON/OFFと単位のボタン、`Ctrl`を押しながらの描く・動かす、`Ctrl`の間の端点への吸い付きの無効、座標の表示）も、発注者のテストプレイ（実際のブラウザ。2026-11-14）で問題なし。macOSの`⌘`・トラックパッドのピンチ中のドラッグは「環境があれば」と依頼した項目で、実施したかは確認していない。
  * 【Phase02-02・低優先】ビュー変換の調整余地：トラックパッド／ピンチのズームが過敏になる可能性（`deltaY`の符号のみで1刻み）、グリッド線のにじみ・80%付近で細線が切り替わる見え方、ズーム往復で倍率が厳密に1へ戻らない浮動小数誤差（表示は100%）、倍率10%付近で小さな図形のハンドル同士が重なる（RES `261008_2150` 懸念事項に対処方針あり）。Phase07-03で定規が入り、定規の目盛り・数字の間隔はグリッドと同じ関数（`GridSpacingRules.computeGridSpacing`）で決まる（食い違わない）。
  * 【Phase02-03・発注者判断で後回し（2026-10-19）】ハンドルを全図形の描画後にまとめて描くため、単一選択でも選択図形より前面の図形の上にハンドルが描かれる。発注者は「実際に作業で使ってみないと判断できない」とした。戻す場合はハンドルを各図形の直後に描く順へ戻し、`InputTracker`の当たり分類のハンドル優先順位も合わせて見直す。
  * 【Phase02-03・操作感確認待ち】本体判定に`hitTest`の許容誤差（画面上5px）が含まれるため、図形の輪郭から5px以内での押下は範囲選択にならない（何も開始せず、clickでその図形を選択）。選択集合の図形のハンドルが別図形の本体と重なる位置ではハンドル操作が優先され別図形をクリック選択できない。密集した図形の近くで使いにくければ対処を検討。`Shift`+クリック・`Shift`+範囲選択（足す・外す）でも同じ規則（ハンドルの上の`Shift`+クリックは、選択では何も起きない。テストプレイでは問題なし）。
  * 【Phase02-03・仕様】選択集合外の図形を「押してそのまま」ドラッグ移動はできない（1回クリックで選択してからドラッグ。REQで決定）。変える場合は押下時に`setSelection([bodyId])`してから`MOVING_SELECTION`を開始し、閾値以内で離した場合のclick結果と矛盾しないこと（RES `261018_0222` タスク8追記）。Phase07-04のREQ作成時に発注者が改めて「今のまま」と決めた（2026-11-14。`Alt`+ドラッグの複製も選択中の図形の上から始めたときだけ。押下時の分岐は`Shift`・`Alt`で変えない。`Ctrl`の間は頂点の選択として働く）。変える場合は`Shift`+クリック（閾値以内で離すと追加・解除）・`Alt`+ドラッグとの関係も決めること。
  * 【Phase02-03・環境依存】`DragTracker`と`WindowManager`（RES `261107_0038`で追加）は`mouseup`の取りこぼし保険として`mousemove`の`buttons`を見て解放を検知する。押下中に`buttons`が0のmousemoveを送る環境ではドラッグが途中で切れる。途中切れが出たら見直す。
  * 【Phase02-04・低優先】キーボードの拡大・縮小はキャンバスの領域（ツールバー・定規・ステータスバーを除いた領域。Phase07-01・07-03）の中心基準（Phase 13-01から、キャンバスの領域は左のツールバー・右のパネルの列も除く。`?dev`の確認用ウィンドウに隠れた領域は除かない）。刻み幅は`WHEEL_ZOOM_STEP`を共有し、名称が「ホイール」のまま。修飾キーなしのテンキー`+`/`-`は受け付けない（必要なら対応表へのエントリ追加で対応可能）。
  * 【Phase13-01】`Tab`で左右のパネルを隠す・出すと、絵が画面の上で44px左右に動いて見える（キャンバスの左上が44px動き、ビュー変換の値は変えないため。右端の出し入れでは絵は動かない）。テストプレイ（2026-11-30）ではOK。違和感が出たら、ビュー変換を44px動かす補正を入れるか決める（RES `261130_1314` 5章1）。
  * 【Phase13-01】図形の一覧のパネルを見出しでたたんで開き直すと、一覧のスクロール位置が先頭へ戻ることがある（たたんだ中身は`display: none`のため。`Tab`で隠すときは保たれる）。気になったらInterruptで対応（RES `261130_1314` 5章2）。
  * 【Phase13-02】メニューの項目の押せる/押せないは、キーの受け付けにそろえた（RES `261130_1649` 5章1〜4）。「すべて選択」「選択の反転」「拡大」「縮小」は常に押せる（図形が0個・倍率の上限でも押せて、何も変わらない）。線を引いている途中の「削除」と、作成途中の図形があり履歴の無いときの「やり直し」は、キーは働くがメニューは押せない（今まであった🗑・↷と同じ判定を優先）。テストプレイ（2026-11-30）ではOK。違和感が出たら、どちらにそろえるかを決める。
  * 【Phase13-02】キャンバスの一覧のパネルの最小の高さ（約108px）は、CSSからの見積もりでブラウザでは測っていない（RES `261130_1649` 5章12・13）。見積もりの数値は`js/core/SidePanelLayoutRules.js`（`resolvePanelMinHeight`の JSDoc）にある。測るときは`SidePanelColumn.measure()`の値でその JSDoc を直す。
  * 【Phase13-03】大きさ・変形の欄に打ち込んで`Enter`を押さないまま頂点の選択へ切り替わると、まとまりを隠すときの`blur()`による確定が頂点の選択のもとで照会され、入力が反映されないことがある（RES `261203_2051` 5章）。WindowsのChrome・Edgeでは左のツールバー・メニューのボタンを押した時点でフォーカスが移って先に確定するため、起こるのはボタンを押してもフォーカスが移らないブラウザと、キャンバスの中ボタンの操作のあとだけと見込む。テストプレイ（2026-12-03）ではOK。切り替えの前に確定させるには`main.js`が隠れるまとまりを知る必要があり（判定の書き写し）、採っていない。困ったらInterruptで扱う。 （色のピッカーを開いたままツールが変わる場面は、Phase 15-01で色の欄が自前の小窓になり、開いている間はキーが後ろへ届かなくなったため起きない。）
  * 【Phase13-03】オプションバーのまとまりは`index.html`に`hidden`を書かず起動時の同期（`applyMode`）で決まるため、JSの読み込みが終わるまでの一瞬は2行目に7つのまとまりがすべて出る（判定を`core/OptionBarGroupRules`の1か所に保つための仕様。RES `261203_2051` 5章）。
  * 【Phase13-04】配色はPhotopeaの画面写しの値で、画面写しに無い状態の色（見出しの地`#3c3c3c`・区切り`#333333`・浅い強調の行`#3f3f3f`・押し込みにカーソル`#6a6a6a`・知らせの赤`#ff8080`）は計画で決めた（RES `261203_2235` 5章）。テストプレイ（2026-12-03）ではOK。目に付きやすいのは次の点：差の小さい行の地（浅い強調の行・地・選んだ行）は画面によって見分けにくいことがある。入力欄は地・枠の色を付けたため、ブラウザ既定の太さの枠（Chromeでは2px）が今より太く見えることがある。ふつうのボタン（`?dev`のボタンなど）は地・枠が透明で、カーソルを当てるまで縁が見えない（キャンバスの一覧の名前は、カーソルを当てても変わらない平らな行にした）。スプライトのアイコン（`asset/sprite/`）は地を敷かず、ボタンの地の上にそのまま出る（Interrupt「アイコンを自前のスプライトにする」で灰色の地をやめた）。鍵の受け継いだ値などのうすさ（`opacity`）は変えていないため、暗い地では見えにくいことがある。スクロールバーは`color-scheme: dark`のブラウザ任せ。直すときは`index.html`の配色の定義（`:root`）の値を変える。
  * 【Phase09-02a・前からあるふるまい】頂点の選択での編集（点の移動・ヒゲの引き・区間を押して点を入れる・点の削除・角⇔なめらかの切り替え・分割・区間の削除）を取り消す・やり直すと、図形の選択は戻るが頂点の選択は外れる（`replaceAllShapes`が頂点の選択をクリアするため。テストプレイで了承）。続けて編集するには点を選び直す。頂点の選択も戻すかは、使っていて困ったときに判断する。
  * 【Phase11-02・テストプレイ済み・違和感が出たらInterruptで対応】図形の一覧（RES `261124_1815`）：サムネイルの枠と同じ灰色（`#b0b0b0`）の図形は枠の上で見えない。
  * 【Phase11-04a・テストプレイ済み・違和感が出たらInterruptで対応】フォルダ（RES `261124_2330`）：取り消し/やり直しで選択が戻っても、閉じたフォルダは開かない（破線の印だけ出る）。
  * 【Phase11-05・テストプレイ済み・違和感が出たらInterruptで対応】表示・ロック（RES `261125_1916`）：(1) 目の`Alt`＋クリックの「元の表示」は今の表示の値から見分けるため、手で同じ表示に戻したときも区別しない（キャンバスを切り替えると忘れる）。覚えている表示が無いまま、その行だけの表示の行を`Alt`＋クリックすると、全部の行が表示になる。(2) 一覧から選んだ変えられない図形は、`Ctrl`+`A`・`Ctrl`+`I`で選択から外れ、結合の後も外れる。
  * 【Phase12-02・テストプレイ済み・違和感が出たらInterruptで対応】分割・区間の削除・閉じる（RES `261126_2112` 5章）：(a) 結合のボタンは、点3つの開いたパスや小さな弧で両端の距離が画面上5pxをまたぐと、表示倍率を変えるだけで押せる・押せないが変わる（見た目と`J`の結果は一致する）。(c) 分割・区間の削除の1回の操作で`model.onChange`が複数回出る（途中の状態も正しく、取り消しは1件）。（(b)(d)はPhase 17で解消。CLOSEDのPhase 17の章）
  * 【Phase12-03・テストプレイ済み・違和感が出たらInterruptで対応】頂点への吸い付き（RES `261127_0046` 5章）：(a) ペン・曲線ツールで既存の線の端点から引き始めると、その線自身の点には吸い付かない（その線の途中の点に合わせて点を打てない。別の線として描いて結合する）。(b) 吸い付くだけの印（中が白の四角）は、頂点の選択のハンドルと大きさ・形が同じで枠の色だけ少し濃い。吸い付く先の図形も選んでいると見分けにくい（変えるなら`CanvasManager`の色の定数だけ）。(c) 吸い付くだけで重ねた点を少しだけドラッグすると、重なった相手の点（距離0）に吸い付いたまま離れにくい（画面上8pxより遠くへ動かすと離れる。`Ctrl`を押しながらなら吸い付かない）。(d) 座標をぴったり合わせても、線なしの塗りどうしの境目に画面上1px程度の薄い線が見えることがある（Canvasのアンチエイリアス。座標のずれならズームで広がる）。
  * 【Phase12-04・テストプレイ済み・違和感が出たらInterruptで対応】複合パス（RES `261127_1119` 5章）：(a) 複合パスの中へ描いた・貼り付けた図形は、入ったとたんに複合パスの一部になり、自分のスタイルでは見えない（一番下にならない限り）。中の図形の行のサムネイルは自分のスタイルのままで、キャンバスの見た目と違う（REQの決定どおり）。(b) 自己交差する閉じたパス（五芒星など）は複合パスに入れると`evenodd`で中心が抜ける（仕様どおり）。(c) 選択の外枠・⛶・ステータスバーの大きさは図形ごとの線の太さで求めるため、線の太さが違う図形を含む複合パスでは、書き出しの`bounds`とわずかに違うことがある。(d) 一番下の図形がロックされた複合パスは、色・太さの変更・スポイトの対象から外れる。複合パスのボタンはロック中・ドラッグ中も押せる見た目のまま押しても何もしない。
  * 【Interrupt PNG出力・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261204_1608` 5章）：(a) 幅・高さを覚えるのは［出力］/`Enter`を押した時点で、PNGの作成・保存が失敗しても値は残る（発注者了承。成功時だけにするなら`PngExportWiring.onSubmit`で`exportPng`の結果を待ってから保存する）。(b) 小窓を出している間は`Alt`以外の`keydown`を止めるため、`Tab`（パネルを隠す）・`Space`（パン）・エディタの拡大縮小も効かず、`Ctrl`+`+`/`-`はブラウザのズームになる（発注者了承）。(c) `localStorage`が使えない環境では開くたびに512×512に戻る。(d) 小窓の覆いの色（`::backdrop`の`var(--color-modal-backdrop)`）は、カスタムプロパティを受け継がない古いブラウザでは透明になる。
  * 【Phase15-01・テストプレイ済み・違和感が出たらInterruptで対応】カラーピッカー（RES `261204_1952` 5章）：(a) 小窓は押した色の欄の左下に出し、画面の端からはみ出すときの寄せはしない（スタイルのまとまりは2行目の左端なので1280×800では収まる見込み。小さい画面では確かめていない）。(b) 小窓の四角・帯・つまみ・市松模様の寸法と市松模様の濃い色（`index.html`の`:root`の`--picker-*`・`--checker-size`・`--color-checker-dark`）は目安の値。(c) オプションバーの色の欄は`<button>`の色見本になり、ブラウザ標準の色の欄と見え方が少し違う。
  * 【Phase15-02・テストプレイ済み・違和感が出たらInterruptで対応】線の位置（RES `261204_2210` 5章）：(a) 自己交差する閉じたパス（五芒星など）では、外側の線が中央の五角形の辺にも塗りの上に見え、内側の線はその辺で2倍の幅になる（外側の`clip`が`evenodd`でしか作れないため。複合パスはずれない）。(b) 外側の線の`clip`の四角は`±1e6`（ワールド座標）で、その外へ出た図形の外側の線は欠ける。(c) 内側の線は、拡大すると塗りとの境目にわずかに背景が透けることがある（アンチエイリアス）。(d) 図形の一覧のサムネイルでは、複合パスの中の図形は自分の線の位置で描かれる（色・太さと同じ扱い）。(e) ステータスバーの大きさ・整列は図形ごとの線の位置で外枠を求めるため、中の図形の線の位置がそろわない複合パスでは書き出しの`bounds`とわずかに違い得る。
  * 【Phase15-03・テストプレイ済み・違和感が出たらInterruptで対応】線の端と角の形（RES `261205_1338` 5章）：(a) 複合パスの端・角の欄は一番下の図形で決まるため、一番下が閉じた図形で上に開いた線がある複合パスでは、開いた輪郭の端は描画に効くが端の欄は押せない。(b) スポイト（`applyStyle`）は端・角を効かない図形にも当てる（値を保つ設計どおり。欄のボタンは効く図形があるときだけ押せる）。(c) 端・角の欄の同期は`model.onChange`のたびに選んでいる図形の数だけ描画要素を作る（多数の図形を選んだドラッグの重さは測っていない。テストプレイOKの範囲では問題は出ていない）。(d) 外枠のとがった先・四角の端の計算は近似を含む（長さ0の区間を除いて向きを求める、外側の線のへこんだ角の先は`clip`で見えないが外枠に入れる、`miterLimit`の境目ちょうど10の扱いなど）。複合パスの中で端・角が一番下の図形と違う図形があると、ステータスバーの大きさ・整列と書き出しの`bounds`がわずかに違い得る。(e) PNG出力の範囲は線を含まない外枠のままで、とがった先・四角の端が端で切れることがある（発注者の決定どおり）。(f) 受理する値の一覧は正本`shapes/StrokeCapJoin.js`のほか`io/SpriteSerializer.js`・`io/CodeExporter.js`の`DRAW_SOURCE`・`edit/StylePanelRules.js`に写しがある（一致テストあり）。
  * 【Phase15-04・テストプレイ済み・違和感が出たらInterruptで対応】グラデーション（RES `261205_1703` 5章）：(a) 外枠の幅か高さが0の図形には長さ1・半径1で置き、その後に頂点で形を広げても小さいまま（種類のボタンを押し直すと置き直せる。15-05からはグラデーションのツールのハンドル・引き直しでも直せる）。(b) 2つの軸が潰れた値（倍率0など）は始まりの色の単色で塗り、読めない色の色の止まりは飛ばす（全部飛ぶと透明）。(c) 反映先にグラデーションの図形が1つでもあると、塗りの色の欄は押すと塗りの設定の小パネルを開く（単色の図形の色を変えるには、グラデーションの図形を選択から外すか単色にする）。(d) 始まり・終わりの色の変更は直前に使った値に入らない（スポイトだけは手本の始まりの色を入れる）。(e) グラデーションの間も`fillColor`に単色の色が残り、グラデーションの色とはそろえない。(f) 複合パスのグラデーションは複合パス全体の外枠に置き、複合パスをやめても置き直さない。`CompoundPathRenderer`は値を検証しない（受理は図形のコンストラクタ）。(g) 色の並びは2つだけ受理（3色以上は作業データでは読み飛ばし、描画要素では単色）。
  * 【Phase15-05・テストプレイ済み・違和感が出たらInterruptで対応】グラデーションのツール（RES `261205_2227` 5章）：(a) このツールの間は外枠を出さないので、複数を選んでいるとき・単色の図形だけを選んでいるときは、何を選んでいるかが画面に出ない（ハンドルはグラデーションの図形1つのときだけ。外枠の線だけを出すかは、気になったら相談）。(b) ツールを切り替えると選択が外れる（塗りつぶしツールへの持ち替えを除く。決まりは`js/core/SelectionKeepRules.js`。選択のツールで選んでから`G`を押すと選び直しになる。発注者の決定で今のまま、2026-12-05）。(c) このツールの間は図形の一覧の行を押しても何も起きず、全選択・貼り付け・選択の反転・スポイトの開始は選択のツールへ切り替わる。(d) 図形の上から引くとその図形を選んで置き、図形の無い所から引くと今の選択（反映先）を引き直す（Interrupt「グラデーションを引いて置く」で改めた。1章）。(e) クリックでの選択の足し引きは`Shift`だけ（選択のツールに合わせた。`Ctrl`+クリックはただのクリックと同じ。引くときの`Shift`は45°刻み）。(f) グラデーションのツールで変えると塗りOFFの図形は塗りがONになる。(g) 止める点に重なる所へハンドルを引くと引き始めの値を映し、潰れた値のハンドルを引くと真円・傾きなしで置き直す（傾き・縦横の比は戻らない）。スナップの刻みが大きいと、引き直しが長さ0になって何も変わらないことがある。
  * 【Phase16-01・テストプレイ済み・違和感が出たらInterruptで対応】図形の不透明度（RES `261206_1850` 5章）：(a) 1〜99%の図形は再描画のたびに図形ごとに画面外のキャンバスを作り、線を含む外枠を求める（使い回しはしていない）。半透明の図形が多い・大きく写るときに重くなりうる。(b) `Tab`でスライダーにフォーカスしている間は、数字の欄と同じく`Ctrl+Z`などの`Ctrl`付きのショートカット・`Esc`も働かず、`Space`でパンせず、`Alt`単独の抑止も働かない（ポインタで引いて離した後はフォーカスを外すので起きない）。(c) スライダーを引く途中に取り消しなどが起きると、控えた値と途中の値の組み合わせによっては見た目が途中の値のまま残りうる（色の編集と同じ扱い）。引く途中に別の指で選択を変えると、最初に控えた図形へ確定する。(d) 0%の図形は何も描かない。呼ぶ側の`globalCompositeOperation`が特殊なとき（`copy`など）だけ`globalAlpha`0の`drawImage`と違いうる。(e) アイコンの絵（`asset/sprite/`）は版6のまま（受理されるので差し替えていない）。
  * 【Phase16-02・テストプレイ済み・違和感が出たらInterruptで対応】フォルダの不透明度（RES `261206_2130` 5章）：(a) 100%未満のフォルダの中の図形のホバーの強調は、フォルダをまとめて重ねた後に描くので、そのフォルダの中では後ろの図形に覆われなくなる（100%のフォルダ・フォルダの外は今のまま）。(b) `source`を外したJSを開き直すと、フォルダは名前が自動になり、不透明度のある複合パスのフォルダは「フォルダ＞複合パスのフォルダ」と1段増える（見た目と書き出し直した要素は同じ）。(c) 100%未満のフォルダは描くたびに画面外のキャンバスを入れ子の数だけ作る（大きく入れ子にした絵の重さは測っていない）。
  * 【Phase16-03・テストプレイ済み・違和感が出たらInterruptで対応】切り抜き（RES `261206_2321` 5章）：(a) 一覧の下の複合パス・切り抜きのボタンは240pxに収めるため絵だけになった（名前は`title`）。切り抜きのフォルダの絵（緑地・白の鉤。`#5aa469`、5px角）は見積もりの値。(b) 一番下を隠すと上のアイテムは描かず・当たらず・書き出さないが、範囲選択では今どおり囲めば選ばれ、表示を合わせる範囲にも入る。(c) 切り抜きの縁では、一番下の塗りの縁と重なる所で上の図形の色がごく薄くにじんで見えることがある（アンチエイリアス）。(d) 不透明度のある切り抜きのフォルダは、描画要素から組み立て直すと「不透明度のフォルダの中に切り抜きのフォルダ」の2段で戻る（見た目・書き出し直した要素は同じ）。(e) 切り抜かれる図形の当たりのたびに、切り抜く図形の`isInsideOutline`を調べる（性能は測っていない）。(f) メニューの「複合パス」を切り抜きのフォルダで選ぶと複合パスに入れ替わる（ボタンと同じ）。
  * 【Interrupt 下絵（その1）・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261207_1438` 5章）：(a) その2への申し送り（離したときに1回だけ覚える・倍率の欄は左上を保つ）はその2で対応済み。(b) 「下絵を読み込む」の押せる条件は「開く」でなく「インポート」と同じ（読み込み中・処理中でなければ押せる。保存先が使えないときも読み込めて、そのセッションの間は表示・調整でき、保存の失敗の通知が出る）。REQの文言から外れたが、テストプレイ依頼で示してOK。(c) 起動直後の読み込み中の覆い（`#canvas-loading-cover`）が出ている間にファイルを落とすと、ブラウザがそのファイルを開くことがある（範囲外として残した）。(d) 「下絵」ツール中は、図形の一覧の行を押しても何も起きず（キャンバス移動ツールでは選択ツールへ切り替えて選ぶ）、カーソルは`default`。(e) 画像は`createImageBitmap`で読むため、ブラウザによってはSVGが読めない。置く位置は整数へ丸める（中心から最大0.5ずれる）。(f) 欄を確定するたびに画像を含む記録全体を書くので、大きな写真では書き込みに時間がかかりうる（測っていない）。(g) 開いているキャンバスの削除から切り替えの完了までの間に下絵を合わせると、消した識別子で記録が書かれうる（次の起動時の掃除で消える）。
  * 【Interrupt 下絵（その2）・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261207_1804` 5章）：(a) `Shift`の限定は横・縦に加えて斜め45°にもなる（`MoveDirectionRules`を使い回したため。REQの「横か縦にだけ」と違うが、テストプレイで了承）。(b) 角を引いてカーソルが縦か横のどちらかで反対側の辺を越えると（図形なら裏返る位置）、横の比が大きくても下限の1%に縮む（テストプレイで了承）。(c) 動かない点を固定する式が`edit/UnderlayRules.resolveUnderlayDragPlacement`にあり、`ScaleHandleRules.toScaleTransform`を左上の1点に当てる式と同じ形（`edit/UnderlayRules`は`core/`を実行時にimportできないため。倍率の決め方は`computeBoundsScale`を使い回している）。(d) 押下から閾値（3px）までの間に下絵の置き換えが終わると、新しい下絵が古い四角の基準で少し動きうる（許容）。(e) 角のハンドルは外枠のハンドルと同じ白・青の四角（下絵の枠の色とは別）。引いている間は追従のたびに描画と欄の同期が走る（重さは測っていない）。
  * 【Phase17-01・テストプレイ済み・違和感が出たらInterruptで対応】ヒゲの曲線とヒゲを引く（RES `261208_1952` 01a〜01c 5章）：(a) 前の版のファイルを開くと、点の種類はヒゲの向きで決まるため、前の画面で角だった点でも求めたヒゲが偶然一直線なら「なめらか」になる（形は同じ。ヒゲを引いたときに反対側が付いてくるかが変わるだけ）。(b) 縦横で違う倍率の拡大縮小・反転の組み合わせで、許容（0.5°）の内で一直線から少しずれていたヒゲの差が広がり、角と判定されることがある（形は変わらない）。(c) 曲線ツールで線を引いている途中にスタイル（色・太さなど）を変えると、点を打つ前でも次のマウスの移動で作成途中の線に反映される（作成途中を毎回`replaceDraft`で作り直すため）。(d) ヒゲの引きは`Esc`で戻らない（頂点のドラッグと同じ。戻すなら`CANCELABLE_DRAG_STATES`に足す）。(e) Windowsのブラウザで`Alt`を押して離すと、ブラウザがメニューへフォーカスを移すことがある（今の`Alt`+ドラッグの複製と同じ条件）。(f) 押下はヒゲの先を点より優先するため、ヒゲの先が点の真上にあるとその点をつかめない（ヒゲを少しずらしてから押す）。
  * 【Phase17-02・テストプレイ済み・違和感が出たらInterruptで対応】ペン（RES `261209_1058` 5章）：(a) 待機から押したまま引いて描き始めた線を始点のクリックで閉じると、描き始めに引いた入る側のヒゲが閉じる区間に使われ、始点はなめらかなまま閉じる（Photoshopと同じ）。(b) 弧の端点から描き足す・弧の端点でつながるときは、弧の側にヒゲを当てない（弧の形を変えない）。(c) 描き足し・つながる相手の線の側のヒゲは確定の瞬間に当たる（引いている間は相手の線を変えず、ヒゲの表示で向きを見せる）。(d) 離した後は最後の点のヒゲは出ない（次の区間の曲がりで分かる）。(e) 押したまま引いている間は`Esc`・`Backspace`が効かず（離してから効く）、ホイールのズームの後はカーソルを動かすまでヒゲが追従し直さず、`Alt`だけを押して動かさないと次に動かすまで角にならない。最初の移動から`Alt`を押していると、長さ0のヒゲの`'bezier'`の区間（見た目は直線）になる。(f) 引いている途中の中断（blur・ツールの切り替え）は、待機から引き始めたときは描き始めの点も残さず待機へ戻し、線を引いている途中から引き始めたときは押した時点の線へ戻す（blurの後はそのまま線を引き続けられる）。
  * 【Phase17-03・テストプレイ済み・違和感が出たらInterruptで対応】曲線ツール（RES `261209_1331` 5章）：(a) 点2つのまま終えた線は、2点を結ぶ線分を3等分する引っ張る点の`'bezier'`の区間1つのパスになる（形は直線と同じ。ペンの点2つは`'line'`の区間）。頂点の選択で片方の端を動かすと、曲線ツールの線は少し曲がり、ペンの線は直線のまま。`'line'`にするなら、点2つのときだけ区間を`'line'`にする決まりを`PathJoinRules`に足す。(b) `Esc`・ツールの切り替えで終えると、付いてくる線の区間が消えて最後の区間を求め直すため、終える直前の見た目から最後の区間が少し変わる（始点で閉じるときは始点まわりの2区間が変わる）。(c) 押して引いて離すと離した位置に点が打たれ、キャンバスの外で離すと打たれない（ブラウザの`click`の決まり）。
  * 【Phase17-04・テストプレイ済み・違和感が出たらInterruptで対応】ペン＋`Alt`の点の切り替え（RES `261209_1422` 5章。点の3つのツールについての(b)〜(e)は、Interrupt「パスツールの仕立て直し」でツールを外して解消）：(a) ペン＋`Alt`で点を切り替えても、図形は選ばれず点とヒゲも画面に出ない（形の変化だけが見える。ペン・曲線ツールで描き終えて選んでいるパスでも選択は変わらない）。入口に入るのは変えられるパスの点に当たったときだけで、四角・円・弧・直線の点やパスの点に当たらない所では描き始めになる（パスの点の手前にパスでない図形の点が重なっていると描き始める）。
  * 【Phase17-05・テストプレイ済み・違和感が出たらInterruptで対応】パスに変換（RES `261209_1558` 5章）：(a) 回した・傾いた円・弧を変えると、`bezierPath`の外枠（端点と各軸の極値）が`ellipse`の外枠より最大で半径の約0.027%外へ出ることがあり、書き出しの`bounds`の切り上げの境目にかかると、まれにPNGの大きさが1px変わりうる（縦横に沿った円は同じ）。(b) 一覧の名前は行の値なので「四角 n」「円 n」のまま変わらず、名前で種類が分からなくなる。(c) 頂点の選択の中でメニューから変えたとき、四角・直線の選んでいた点は同じ番号のパスの点の選択に読み替えるが、円・弧は頂点の選択を持たないので点を選び直す。(d) 半径0の円・弧はヒゲの長さが0になり、点は角になる（形は今の縮んだ円・弧と同じ）。
  * 【Interrupt「スナップを座標で丸める」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261210_1809` 5章）：(a) `Alt`＋ドラッグの複製で、選択に隠れている・ロックされている図形が混ざり、複製で変えられる・変えられないの別が元と変わると、押下時に求めた基準点と動かす図形の外枠がずれ得る（未確認）。(b) 基準点が半端な値のとき、動かした後の基準点は刻みの倍数から`1e-15`程度ずれ得る（位置の欄は小数第1位の表示で見た目に出ない見込み）。
  * 【Interrupt「パスを描くときの点の表示」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261210_2023` 5章）：(a) 描き込む先がロックしたフォルダの中のとき、描いたパスはロックされて選ばれるが、変えられない図形なので点は出ず、オプションバーも効かない（一覧から変えられない図形を選んだときと同じ）。(b) 一覧の行をクリックすると、選択が空でも変更の通知が1回増える（見た目への影響はない見込み）。(c) はInterrupt「マウスカーソルの整備（その1）」で解消。(d) は2章Bの【Phase17-04】(a)の書き方を直して解消。
  * 【Interrupt「選んでいる図形以外を半透明」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261211_0943` 5章）：(a) 薄くする層は、薄くする並びごとに描き先と同じ大きさの画面外のキャンバスを毎回作る（選んだ図形が重なり順の真ん中なら2枚）。テストプレイでは重さは問題なし。(b) 一覧から隠した図形・形の無い切り抜きの上の図形だけを選んでいるときも、見えている図形がすべて薄くなる。
  * 【Interrupt「キャンバスパレットをプロジェクト単位で開く」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261211_1028` 5章）：「保存データをすべて消去する」でどれかの消去に失敗して`'unavailable'`で続けるとき、`'unavailable'`の文言も並んで出る（今のままとした）。
  * 【Interrupt「キャンバスパレットの行のボタン」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261211_1437` 5章）：(a) 押せない間（読み込み中・処理中・`'unavailable'`）はキャンバスの名前の`title`（全体の名前）が出ない。(b) 欄で名前を変えて確定した直後に別の行のボタンを押すと、行が作り直されて1回目のクリックが届かないことがある（もう一度押せば働く）。(c) 欄を出している間にほかの処理でロックされると、確定しても名前が変わらないことがある。
  * 【Interrupt「JS・`.ozve.json`・フォルダをドラッグ＆ドロップで読み込む」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261211_1721` 5章）：(a) ブラウザが`dragleave`を出さないと、次に落とす・入り直すまで帯が残ることがある。(b) 記録・構成を書けなかったときは、一覧の小窓に加えて`'writeFailed'`もパレットに出る。
  * 【Interrupt「書き出していない変更の印」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261211_1855` 5章）：(a) 印の書き込みの失敗は`console.warn`だけで、再読み込みで印が古い値に戻ることがある（複数のタブの整合は扱わない）。(b) 起動時に印の記録だけを読めないときも、ほかのmetaと同じく`'unavailable'`になる。
  * 【Phase18-01・テストプレイ済み・違和感が出たらInterruptで対応】フリーハンドのツール（RES `261212_0102` 5章）：(a) 押した時点で選択を外すので、押しただけで何も描かなくても選択が外れる（ペンでクリックして描き始めたときと同じ見え方）。(b) 角の見分けは、画面上10pxの範囲で向きが60°以上変わる所。とても速く描いた跡（点の間が大きい）や、丸めの半径が10px程度より大きい「L」の角は角にならずなめらかな点で曲がることがあり、逆に半径40pxより小さい円を速く描くと角ができることがある。(c) 間引きで最後の点を特別扱いしないため、描き終わりの点は離した所から最大で画面上2pxずれる（描き足しで描き終えの吸い付きが無いときも、最後の点は当てはめの最後の点）。(d) 引いている途中に別の図形種別へ持ち替えて離すと、跡は捨てる（作らない）。
  * 【Phase18-02・テストプレイ済み・違和感が出たらInterruptで対応】精度・閉じる・つなぐ（RES `261212_1522` 5章）：(a) 描き足し・つなぐとき、当てはめた2つ目の点がつないだ端点から画面上5px（`JOIN_TOLERANCE_SCREEN_PX`）以内だとその点が落ち、最初の区間の形が少し変わって、なめらかになるはずのつなぎ目が角になることがある（ペンと同じ決まりで、変えていない）。(b) 閉じた跡では、閉じ目から画面上10px以内の点は間の角として調べないため、閉じ目のすぐ近くの角は閉じ目の角の見分けにまとめて現れるか、見落とされる。(c) 引いている間に吸い付いた相手が編集できる図形でなくなると、その吸い付きは無いものとして開いた新しい線にする（ペンでは何も残らない。跡を捨てないため）。(d) 精度の欄は、範囲の中なら0.5の倍数でない値（1.3など）も使う（欄の矢印は0.5の倍数へ寄る）。範囲外を打って`Enter`を押すと、その時点で範囲の端の値に直って見える（線の太さなどの欄は範囲外を受け付けず戻す）。(e) 短い直線の跡でも、始点の近くで離せば点3つ以上の閉じたパスになる。
  * 【Interrupt「パスツールの仕立て直し」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261212_2058` 5章）：(a) 区間を押して点を入れると、点を入れた図形だけが選ばれる（ほかに選んでいた図形の選択は外れる）。(b) はInterrupt「マウスカーソルの整備（その1）」で解消。(c) 頂点の選択で`Ctrl`・`Alt`を押しながらのダブルクリックでは角⇔なめらかは切り替わらない（`Ctrl`の間は選択のツールとして働き、`Alt`はクリック1回ごとにヒゲをしまう）。(d) 頂点の選択の点の青（`#3482f6`）と、外枠・範囲選択の矩形・グラデーションのハンドルの青（`#4a90e2`のまま）がわずかに違って見える。(e) 点が入るかは区間からの距離が当たりの許容幅（画面上5px）以内かで決まり、線の太さは足さない（太い線の縁を押すと範囲選択になる）。印の薄い青は`index.html`の`--color-insertion-marker`（強調の青の50%）だけで変えられる。
  * 【Interrupt「開いたパスの塗り」・テストプレイ済み】（RES `261213_1540` 5章）：(a) **エンジンへの連絡票（書き出し形式の版8）は未送付・エンジンでの表示は未確認**（発注者の決定で、都合のよいときにエンジン側で行う。文面は`_log/res/closed/261213_1540_RES_Interrupt_Open_Path_Fill.md`の末尾にそのまま貼れる形である。エンジンのコードの変更は不要の見込み）。(b) 移行で複合パスの一番下の開いた線は塗りを残すため、その複合パスを「ふつうのフォルダに戻す」と、今まで見えなかった塗りが見える（複合パスの中の効かない切り抜きの一番下だった場合は、その切り抜きも効き出す）。その図形の一覧のサムネイルにも塗りが見える。(c) `isFillable()`は全図形で真になり、`StylePanelRules`・`CompoundPathRules`の絞り込みと`ShapeStyleEditor`の「塗りの反映先が0なら`false`」の枝は素通り・到達しない（残してある。消すかは後で判断。後の塗りつぶしツールは、塗れるかを`isFillable()`、塗られているかを`fillColor`で読む前提）。(d) `test/`に「開いた線は塗れない」前提の古いテスト題名・コメントが残る（挙動は正しい。一覧はRES 5章。テストを触るREQで直す）。
  * 【Interrupt「塗りつぶしツール」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261214_1658` 5章）：(a) 今の塗りがグラデーションのとき、四角・円・閉じていく線は描いている間は始まりの色の単色で見え、描き終えた時点でグラデーションになる。(b) 塗りなしで塗ると`fillColor`だけを`null`にし、図形のグラデーションの値は残す（後で塗りを「あり」にすると元のグラデーションに戻る）。(c) 選んだ図形の塗りの種類・グラデーションの色を変えると今の塗りの有無も「あり」になる。混在のときは一番手前のグラデーションの図形の種類と2色を覚える。(d) `Shift`＋`Alt`はWindowsで複数の入力言語を入れていると入力言語の切り替えになることがある（未対処）。(e) `edit/FillGradientRules`の`placeSampledFillGradient`はテストからだけ呼ばれる形で残した（消すかは後で判断）。
  * 【Interrupt「グラデーションを引いて置く」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261214_2019` 5章）：(a) 中断で選択は`setSelection`（取り消しの復元と同じ口）で戻すが、何も選ばずに引いて中断すると描き込む先が置こうとした図形の上に残り、閉じたフォルダの中の図形では選んだ時点でフォルダが開いて中断しても閉じない（戻すには`VectorModel`の公開メソッドの形を変える必要があり、入れていない）。(b) カラーピッカーを開いたまま図形の上を引くと、暗黙の確定の記録の「前の状態」の選択が置いた図形になる（取り消すと色は戻るが選択は置いた図形のまま）。
  * 【Interrupt「アイコンを自前のスプライトにする」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261215_1107` 5章）：(a) 置いていない絵の数（ボタンのアイコン・カーソル・一覧のアイコンの合計）だけ、開発者ツールのコンソール・ネットワークに404の行が並ぶ（画面には出ない。置いたファイルの一覧を持たないため止められない。REQの決定）。(b) JSとして読めない（構文の誤りの）ファイルは`import()`の失敗になり、ファイルが無いときと区別できないため`console.warn`を出さない（ブラウザ自身のエラーだけが出る。ボタンは今のまま）。(d) テストは`index.html`の`<!-- … -->`を除いて`<button …>`を読むが、`<style>`の中の`/* … */`は除かないため、CSSのコメントに`<button`と`data-sprite-icon="`を並べて書かないこと。
  * 【Interrupt「マウスカーソルの整備（その1）」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261215_1427` 5章）：(a) カーソルをキャンバスに置いたまま`Tab`で左のツールバーを出し入れすると、キャンバスが44pxずれるため、次にマウスを動かすまで形・ホバーがずれた位置で決まる（`CanvasCursorTracker`の控えがキャンバスの左上からの座標のため。押す・クリックの結果は変わらない。REQの操作の一覧に`Tab`が無く、直していない）。(b) 右ボタンを押すと点が入る位置の印が消え、次に図形・修飾キーなどが変わるか動かすまで戻らない。線を引いている途中にパンをすると、吸い付きの表示は動かすまで消えたまま（どちらも前からのふるまい）。
  * 【Interrupt「マウスカーソルの整備（その2）」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261215_2047` 5章）：(a) `js/wiring/CursorSpriteWiring.js`の`console.warn`の文は「カーソルの絵に使いません」で固定のため、1つの向きだけ描けないときや、解像度が変わった後の作り直しに失敗して前の絵を使い続けるときは、文が実際と少し合わない（動きはREQどおり）。同じファイルを触るときに直す。(b) 向きを回す絵は初めて使う向きのときに作るため、ブラウザが用意する間に今の回転の絵が一瞬見えることがありうる（テストプレイではOK。見えるときは回し始めに全部の向きを作る形へ変える。直すのは`CursorSpriteWiring`だけ）。
  * 【Interrupt「キャンバスの一覧の作成ボタンを入れ替える」・テストプレイ済み・違和感が出たらInterruptで対応】（REQ作成時に判明）：プロジェクトの一覧（▾）はスクロールしないため、プロジェクトが画面に収まらない数（1項目32px。20個台が目安）になると、一番下の「プロジェクト新規作成」に届かなくなる。
  * 【Interrupt「一覧のアイコンを自前の絵にする」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261216_1607` 5章。テストプレイは全体でOKの回答で、項目ごとの結果は受け取っていない）：(a) 三角の絵を置くと、見出しの文字が右へ6px、プロジェクトの名前が右へ約4px動く。`list-caret-open`・`list-caret-closed`の片方だけを置くと、パネルを開閉するたびに見出しの文字が6px動く（両方を置けば動かない）。(b) 下の帯のボタンの幅は、絵を置いたもの（36px）と置いていないもの（33〜49px）でそろわない（高さはそろう）。(c) 下の帯のフォルダの絵の穴・鉤は縮めず5×5のまま。
  * 【Interrupt「`Ctrl`で選択と頂点の選択を一時的に入れ替える」・テストプレイ済み・違和感が出たらInterruptで対応】（RES `261216_2051` 5章。テストプレイは全体でOKの回答）：(a) 選択で`Ctrl`を押して点を選んだまま、ボタンを押さずにマウスをキャンバスの外へ出すと点の選択が外れ、戻っても外れたまま（REQの「外に出たら元の表示に戻す」と「入れ替えが終わったら点の選択を外す」の組み合わせ。困れば「`Ctrl`を離すまで残す」に変える）。(b) `Ctrl`を押したまま`Space`・中ボタンでパンしている間は、`Ctrl`を離しても表示はパンが終わるまで変わらない。(c) 選択で`Ctrl`を押してから引き始める「スナップなしの移動・複製」はできなくなった（引いている途中で`Ctrl`を押せば止まる）。

#### 2章Cから
  * `hitTestHandle`の優先順位（Phase01-06由来）：図形を`setVertex`で極端に小さく潰すと、複数の頂点が同一`tolerance`範囲内に密集して常に先着の1ハンドルが選ばれる（不具合ではない。極端な変形を行うUIが必要なら最小サイズ制約等を検討）。 Phase08-02aの頂点の選択も同じ`hitTestHandle`に載せたため（頂点として扱えるハンドル名の一覧で絞るだけ）、優先順位は変えていない。密集した頂点の選び分けは、変形のPhaseで外枠のハンドルを入れるときに合わせて判断する。 Phase08-02b（頂点の複数選択）でも変えていない（範囲選択は頂点の位置だけを見るため`hitTestHandle`を通らず、まとめ移動の起点はこれまでどおり先着の1つ）。 Phase 10-01（外枠のハンドルでの拡大縮小）でも変えていない（現場設計の決定）。外枠のハンドルは`hitTestHandle`を通らない別の規則（`core/ScaleHandleRules`。角を辺より優先し、外枠の辺が画面上24px未満なら辺のハンドルを出さない）のため、この項は頂点の選択（`A`）だけの話として残る。図形が小さすぎて頂点を選び分けにくいときは、選択（`V`）の外枠のハンドルで大きくしてから編集できる。 Phase 12でも変えていない（Phase 12-03の吸い付くだけで重ねた点も、押すと先着の1つが選ばれる）。 頂点の選択の押下では、ヒゲの先（`core/BezierHandleRules`）を点より優先する（ヒゲの先が点の真上にあると点をつかめない。2章BのPhase17-01(f)）。
  * `InputTracker.js`は4223行（2026-12-17。Phase 18クローズ時は3398行で、塗りつぶし・グラデーション・カーソルの判定し直し・`Ctrl`の入れ替えなどで約830行増えた。増減はgitで見る）。Phase 8〜10では計算・判定表を状態を持たない規則のファイルへ置き、**状態の持ち主は動かしていない**。作業用フィールドは`#finishLeftDrag`（左ドラッグの終了・中断の共通の後始末）で消しており、状態の所有者を分けるときはこの対応も崩さないこと。再分離の候補は「選択モードのジェスチャー解釈（押下時分岐・クリック解釈・範囲選択の確定）」だが、`InputState`の所有者が分散するため状態の所有者設計を先に行うこと（Phase02-03由来。Phase08-01では判定だけを状態を持たない規則（`PressActionRules`・`CursorShapeRules`）へ出し、クラスごとの分離＝状態の所有者の設計には手を付けていないため、この候補は残っている）。Phase05-04で足した吸い付きの作業用フィールド（`#drawStartSnap`・`#drawEndSnap`・`#dragEndpoint`・`#dragSnap`）は入力状態（`DRAWING`・`DRAGGING_HANDLE`）と寿命が同じで、`#resetSnapState()`を呼ぶ箇所が`InputState`の遷移と対応している。状態の所有者を分けるときはこの対応を崩さないこと（表示の点は`VectorModel`が持ち、消す責任は`InputTracker`にある。RES `261110_1514` 5章）。修飾キーの用途を足すときは、`InputTracker.js`先頭の責務定義の修飾キーの読み取りの列挙と、その修飾キーを読むハンドラの JSDoc を揃えること（RES `261114_1334` 5章）。
  * **モーフィング**：`Rect`/`Ellipse`/`Path`の`draw`の`t`引数は伏線で未使用（`Line.draw`は`t`を持たない）。モーフィング機能実装Phaseで対応。
  * **性能**：パスの曲線の区間1つにつき100分割の折れ線での当たり判定・範囲選択・塗りの内側（Phase09-01a。区間の多い曲線のパスが多数あるとホバーのたびの計算が増える）（現状は無視できる計算量。頂点数が数千を超えたらAABB等を検討）。頂点の選択のヒゲの当たり（Phase17-01c由来）は、押下・ホバーのたびに`collectBezierHandles`で一覧を作り直す（キャッシュしない）。選択・ホバー系APIの無条件`notifyChange()`（図形数増加で問題が出たら値変化チェックを検討）。`resize`のデバウンス未実装（現状は実害なし）。端点への吸い付きの照会（`EndpointSnapRules.findSnapTarget`）は、直線を描くとき・端点のハンドルのドラッグ中のカーソル移動のたびに全図形の`toJSON()`を呼ぶ（パスは2回。Phase05-04由来。図形が多くて重くなったら端点の取り出しの軽量化を検討）。重なり順のボタンの押せる/押せないの同期（`main.js`の`syncOptionBarOrderGroup`）は`model.onChange`ごと（ホバー・ドラッグの途中経過を含む）に4操作分の規則を計算する（図形数に比例。Phase06-04由来。結合ボタンの同期と同じ形。図形が極端に多くてドラッグが重くなったら見直す）。オプションバーのスタイルのまとまりの表示の同期（`main.js`の`syncOptionBarStyleGroup`）も`model.onChange`ごとに`shapeStyleEditor.getPanelView()`と`render`を行う（Phase06-02由来。図形が極端に多くて重くなったら値変化チェック等を検討）。ステータスバーの選択中の図形の大きさの同期（Phase08-01から`wiring/DisplayWiring`の`#syncSelectionSizeReadout`）も`model.onChange`ごと（ホバー・ドラッグの途中経過を含む）に選択中の図形の外枠を計算する（選択中の図形の数に比例。Phase07-03由来）。定規は、キャンバス上のマウスの移動のたび（`cursorTracker.onChange`）に2本とも全体を描き直す（カーソル位置の印のため。キャンバス本体は再描画しない。Phase07-03由来。重くなったら印を別の要素にする等を検討）。`InputTracker`の`#updateCursor`は`mousemove`のたびに照会用のアロー関数を2つ生成する（Phase08-01で`CursorShapeRules`へ切り出した際の形。判定の呼び出し回数は変えていない。実害は出ていない）。 Phase08-02aで、頂点の選択（`A`）のまま図形の本体・空白をクリックすると変更通知が2回出るようになった（頂点の選択の解除と選択集合の変更がそれぞれ通知する。既存の経路だけを使い機能専用の経路を足さないことを優先した結果で、見た目・結果に違いはない。1回にまとめるなら`VectorModel`へ専用のメソッドを足すことになる。RES `261116_1934` 5章11）。Phase08-02bでも同じで、`Shift`ありの本体のクリックでは頂点を解除しないため通知は1回になる。頂点のまとめ移動は、選んだ頂点が何個でも`VectorModel.updateVertices`で通知1回（取り消しも1件）。Phase08-03の矢印キーでの微調整は、1回ごとに作業データの直列化（`capture`）と`JSON.stringify`の比較が最大3回（前後の比較＋直前の1件へ畳んだ後の比較）走る（既存の編集操作1件と同じ仕組みだが、キーリピートで連続するため頻度が高い。テストプレイでは図形を数十個選んでも体感の問題はなかった。図形数が極端に多い場面で重さが出たら、畳んだ後の比較の省略等を検討する。RES `261117_1122` 5章）。Phase08-05の整列・分布の可否の同期は、`model.onChange`のたび（ホバー・ドラッグ中の移動を含む）に**選択中の図形の外枠を1回求める**（8操作分はその結果を使い回す）。位置の欄・ステータスバーの同期と同じ性質で、間引きの仕組みは足していない（テストプレイでは図形30個程度で体感の問題なし。RES `261117_1809` 5章）。 図形の一覧（Phase 11由来）：`VectorModel`の`getShapes()`・`getSelectedIds()`・`setSelection`等は、呼ぶたびに入れ子を平らにして全図形を走査する（`listShapes`）。一覧の同期（`wiring/ItemListWiring`）は`model.onChange`ごとに全部の行の見た目を求める。図形が極端に多くて重くなったら、平らにした並びの使い回し等を検討する（RES `261124_1415`・`261124_1815` 5章）。 頂点への吸い付きの照会（Phase12-03由来。`shapes/VertexSnapRules`）は、図形作成モードの`mousemove`・頂点のドラッグの更新のたびに変えられる図形すべての点を調べる（点の極端に多い図形が多数ある絵での重さは確かめていない。RES `261127_0046` 5章）。 複合パスの塗られた所の当たり判定（Phase12-04由来。`core/CompoundPathRules`・`PointHitRules`）は、クリック・ホバー・カーソルのたびに中の図形すべての`isInsideOutline`（曲線・弧は呼ぶたびに100分割前後の多角形を作る。キャッシュなし）を調べる（中の図形が極端に多い複合パスでの重さは確かめていない。RES `261127_1119` 5章）。フリーハンドで引いている間は、吸い付きの□の表示と跡の変化がそれぞれ描き直しを呼び、2回ずつ描き直す（Phase18-02由来。まとめていない。RES `261212_1522` 5章）。
  * **当たり判定**：`Ellipse.hitTest`は平均半径`(rx+ry)/2`による近似（極端に細長い楕円で許容幅にブレ。通常操作はテストプレイで問題なし。低優先。Phase 10-02で回した円・弧は局所座標（`rotation`だけ逆に回した座標）で同じ近似を使う形にした。回していない円・弧は今の式のまま。式を変えるとき・弧の塗りや回転を入れるときの内側の当たり判定`hitTestFill`との関係は`js/shapes/Ellipse.js`の`hitTest`・`hitTestFill`の JSDoc）。`Ellipse.intersectsRect`は角度固定が前提で、弧の角度編集を実装する際は`draw`（`ctx.ellipse`）の角度正規化と同じ規則を適用すること（Phase02-03）。あわせて、角度は現在図形データに保存されない（`type`から決まる固定値）ため、角度を保存して作業データ形式の版を上げ、往復テスト（`test/io/DocumentSerializer.roundtrip.test.js`）に角度を変えた状態を足すこと（Phase04-01）。
  * **Canvas・ウィンドウの動的生成を入れるとき**：`removeEventListener`によるクリーンアップ未実装（現状は実害なし）。`WindowManager`の動的追加の再検知（`MutationObserver`等）・複数同時ドラッグ非対応（Phase 13-01から、フロートウィンドウは`?dev`の確認用ウィンドウだけ。左のツールバー・右のパネルの列は`index.html`に静的に置いた管理対象外の要素）。フロートウィンドウ全体を非活性にする`.disabled`クラスはPhase07-01で削除した（必要になったら作り直す）。
  * **初期表示の暗黙の結合**：`index.html`の初期の`.active`（左のツールバー（`#left-toolbar`。Phase 13-01まではツールパレット）の`#tool-select`だけに付ける。JS読込前の初期表示用の静的記述）と`InputTracker`の初期モード（選択。起動時の`applyMode`で同期する）。左のツールバーのボタンのidは`tool-${toolId}`（`toolId`は`js/core/ToolRules.js`の`TOOL_IDS`。選択・キャンバス移動は操作モードの値、図形は図形種別の値、点のツールは`AnchorTool`の値）で、`ToolPalette`が起動時に照合する。命名規則・初期モード・`OperationMode`の値を変えるときは`index.html`と`main.js`・`ToolRules.js`を揃えること（Phase01-04・Phase07-01）。`ToolPalette`はボタンが見つからなくてもエラー化しない（警告のみ）。
  * **頂点のハンドルを集める2つの関数（Phase08-02b由来・頂点のハンドルの集め方を変えるPhaseで拾う。Phase 12では括っていない）**：`js/core/VertexHandleRules.js`の`collectVertexHandles`（描画用。図形ごとのまとまり＋`selected`付き）と`collectVertexHandlesInRect`（範囲選択用。組の平らな配列）は、走査の形（`selectedIds`で絞り、`getVertexHandleNames()`の順に`getHandlePosition`を読み、`null`を飛ばす）が似ているが、集める条件と戻り値の形が違うため括っていない（括るとコールバック渡しになり、既存の`collectVertexHandles`の本体を書き換えることになるため見送った。矩形に入るかの判定・頂点の同一性の比較は重複していない）。戻り値の形がそろう変更が入るとき（変形のPhase等）に括り直しを検討する（RES `261116_2151` 5章）。
  * **選んだ点を図形ごとに束ねる手順の2つの写し（Phase12-02由来）**：「選んだ点を図形のオブジェクトで束ね（最初に現れた順）、番号を0以上・点の数未満の整数に絞る」10行ほどの手順が、`js/shapes/PathVertexRules.js`の`planVertexRemoval`・`js/shapes/PathSplitRules.js`の非公開`collectEntries`の2か所にある（対象にする図形の種類・データの読み方・束ねた後の使い方が違うため、承知のうえで括っていない。3つ目だった`PathSegmentKindRules`はPhase 17-01で消えた。番号の読み替えと選んでいる区間の判定は`PathVertexRules`の`outlineVertexIndexOf`・`selectedSegmentIndexesOf`の1か所にある）。3つ目が要るときに括り直しを検討する（RES `261126_2112` 5章）。なお、頂点の選択から対象を集める手順（Phase 12-01で`PathCornerEditor`・`PathVertexEditor`に写しがあったもの）は`js/core/VertexTargetRules.js`に括った（Phase 12-02）。
  * **矢印キーでの微調整の「まとめの区切り」の性質（Phase08-03由来・鍵を使う操作を足すときの注意。位置の数値入力（08-04）と整列・分布（08-05）はどちらも鍵を使わない記録にしたため決着済み）**：続けた微調整を取り消し1件へまとめる区切りは、`js/core/HistoryManager.js`の「まとめの鍵」（`commitEdit`の省略できる引数）が**次に微調整したときに鍵が変わったか**で判定する。選択の変更そのものは履歴に届かないため、「Aを動かす → Bを**選ぶだけ**（動かさない）→ Aを選び直して動かす」の順では、間に別の編集操作が無ければ直前のまとまりへ畳まれる（発注者の決定「選ぶ対象の変更で区切る」の文言とは厳密には差があるが、決定した鍵の方式から導かれるふるまい。テストプレイ（2026-11-17）では区切りの3項目とも問題なし）。鍵を使う操作を足すときは、**鍵に「どの対象か」を必ず含めること**（含めないと無関係な操作が1件に畳まれ、取り消し1回で2つ戻る）。鍵を忘れる契機は4つ（取り消し・やり直しの冒頭／鍵なしの記録／履歴を空にしたとき／畳んだ結果エントリが消えたとき）で、ここを崩さないこと（RES `261117_1122` 5章）。
  * **`ShapeExtentReader`のインスタンスが2か所にあること（Phase08-04由来・`DisplayWiring`を触るPhaseで拾う）**：外枠の照会（`js/edit/ShapeExtentReader.js`）は`js/wiring/DisplayWiring.js`が内部で1つ持ち、Phase08-04で`main.js`の`// 7.10.`がもう1つ生成した（`DisplayWiring`を変更しないというREQの指示に従った結果）。状態を持たない照会なので値は同じで不具合ではないが、**整列・分布や変形のPhaseで3つ目を作らないこと**（`main.js`の既存のインスタンスを渡す）。1つへまとめるなら`DisplayWiring`の構成を触るPhaseで行う（RES `261117_1548` 5章）。
  * **テストプレイの確認項目は実コードのふるまいで裏取りして書くこと（Phase08-04・08-05で2回続いた傷。以後のREQ作成で拾う）**：現場設計セッションがREQへ書いた確認項目が、実コードのふるまいと食い違っていたことが2回あった。①Phase08-04の項目14「欄に打っている間は一部のキーだけ働かない」→ 実際は**テキスト入力扱いの欄にフォーカスがある間はすべてのショートカットが働かない**。②Phase08-05の項目6「別の図形を動かすと押せるようになる」→ 選択中の図形はドラッグ・矢印キー・位置の欄のいずれでも**全部が同じ量だけ動き**、選んでいない図形のドラッグは何も始まらないため、書かれた手順では再現しない（実装セッションが「1つだけ選んで左右へずらし、`Ctrl`+クリック（今は`Shift`+クリック）で残りを選び直す」へ書き直して提示した）。どちらも実装は正しく、ふるまいの食い違いではなく**確認項目の書き方の誤り**。**REQに確認項目を書くときは、選択・移動・キーの受理の実際のふるまいを実コードで確かめてから書くこと**（RES `261117_1548`・`261117_1809` 5章の申し送り）。
  * **整列・分布の仕様で覚えておくこと（Phase08-05由来・位置を扱うPhaseで拾う）**：①**分布は外枠どうしのすき間をそろえる**（中心の間隔ではない。発注者の決定）。両端の図形が動かないのは**図形が横・縦に並んでいる通常の場合**で、入れ子などで「右端（下端）が最大の図形」が`minX`（`minY`）の順の末尾にならないときは、末尾の図形が動いて右端が全体の右端にそろうため、右端が最大だった図形が動くことがある（`js/edit/ShapeAlignRules.js`の JSDoc に明記）。②図形が重なってすき間が負になる場合も、そのまま均等に重ねる（異常として扱わない）。③整列・分布の対象と外枠には、選択中であれば**見えない図形も含む**（`getSelectedBounds`・位置の数値入力と同じ扱い）。④**移動量が0かの判定だけ**、絶対値`1e-9`未満を0として扱う定数を`js/edit/ShapeAlignRules.js`に1つ置いている（分布が割り算を使うため、すでに均等な図形で極小の移動量が残ると「押せるのに見た目が変わらない」ボタンになるのを防ぐ）。**座標そのものは丸めていない**（スナップしない決定と整合）。同じ事情のある操作を足すときは、この定数を使い回すか理由を書いて別に置くこと（RES `261117_1809` 5章）。
  * **頂点のまとめ移動の「アンカーの行き先をそのまま渡す」設計（Phase08-02b由来・頂点をまとめて動かす経路を足すPhaseで拾う）**：複数の頂点をドラッグで動かすとき、移動量は「アンカー（押した頂点）の押下時の位置からの移動量を、選んでいる各頂点の押下時の位置へ足す」で求めるが、**アンカー自身には足し算を通さず、アンカーの行き先そのものを渡している**（`origin + (target − origin)`は浮動小数では`target`と厳密に一致しないため）。頂点1つのときの結果をPhase08-02a（単数選択）と**ビット単位で一致**させるための要の点で、まとめて動かす経路（変形のPhaseの外枠のハンドル等）を足すときも崩さないこと（RES `261116_2151` 5章）。
  * **資料の行末（資料を書き換えるすべての作業で拾う）**：`_doc/COWORK_STATUS_CLOSED.md`はCRLF、`PROJECT_ARCHITECTURE.md`・`_doc/COWORK_STATUS.md`・`_doc/PROJECT_MILESTONE.md`はLF（2026-12-17の作業ツリーの実測。実測のたびに変わっている）。`js/`・`test/`もCRLFとLFのファイルが混ざっている。ファイルごとに違うので、書き換える前に実測し、各ファイルの行末を保つこと（スクリプトで一括処理すると全行が差分になる）。実装AIが資料の行末を壊したことも、監査が行末を誤って指摘したこともある（Phase 13-01・13-02）。行末の指摘は実測で確かめてから採否を決めること。
  * **外枠の求め方の2つの範囲（Phase08-04で確定・Phase 10-01と10-03で更新・位置を扱うすべてのPhaseで拾う）**：(1) **線を含む外枠**（`js/io/SpriteSerializer.js`の`computeShapesBounds`。線を描く図形は線の位置に応じて外側へ広げる〔中央は太さの半分・外側は太さ全部・内側は広げない〕。とがった角の先と四角の端の角も含む。求め方の正本は`#computeBounds`の JSDoc）＝書き出しの`bounds`・ステータスバーの「大きさ」・整列・分布。(2) **線を含まない外枠**（`ShapeExtentReader.getSelectedGeometryBounds`）＝外枠のハンドル・回転・基準点・位置の欄（選択（`V`））・幅と高さの欄。位置の欄はPhase 10-03で(1)から(2)の基準点の位置に変わった（発注者の決定、2026-11-22。線の太さを変えても位置の欄の値は変わらない）。選んでいる頂点の範囲は別で、`js/core/VertexHandleRules.computeVertexHandlesBounds`が求める（線の太さを含まない）。**求め方をこれ以上増やさないこと。**
  * **数値の欄の表示の丸めと実際の位置（Phase08-04由来・数値の欄を足すPhaseで拾う）**：欄の表示は小数第1位（`core/StatusReadoutRules.formatReadoutNumber`）だが、**移動量は丸めない**（入れた値そのものへ動く）。そのため座標が`10.04`の図形の欄には`10.0`と出て、`10`を確定すると`0.04`動いて表示は変わらないのに取り消しが1件増える（発注者の決定「小数第1位の表示」と「入れた値そのものへ動かす」を両立させた結果。不具合ではない）。あわせて、欄の幅は太さの欄と同じ56pxで`-1234.5`のような値では窮屈になりうる（CSSの1か所で広げられる）、`step="any"`のときの欄の上下の矢印の刻みはブラウザ既定（1px）という2点も、大きさ・角度の欄を足すときに同じ判断でそろえること（RES `261117_1548` 5章）。
  * **キー割り当ての手動同期**：ボタンの`title`（例：`選択 (V)`）と`SHORTCUT_BINDINGS`（macOSでも`Ctrl+0`表記）。自動生成するなら`SHORTCUT_BINDINGS`のexportを検討（Phase02-04）。キー`P`（ペンの仲間のツールを順に切り替える。Phase 17-02〜17-04、フリーハンドはPhase 18-01）は、ペン・フリーハンド・曲線ツールのボタンの`title`に書いた（点の追加・削除・切り替えのツールはInterrupt「パスツールの仕立て直し」で外した）（`ペン (P / 1)`・`フリーハンド (P)`など）。Phase07-03で足したボタンの`title`のキー（🧰`Tab`・▢`Z`・◐`X`・▦`C`）も手動同期の対象（⛶はキーなし）。Phase07-04で足したキーのうち、`title`に書いたのはスポイトのボタン（💉`スポイト (I)`）だけで、`D`・`Ctrl`+`I`・`Ctrl`+`Shift`+`V`はボタンが無く画面のどこにも書かれていない。Phase07-05のスナップのボタン（🧲`スナップ`・単位のボタン`スナップの単位: 1px`／`スナップの単位: グリッド (10px)`）にはキーが無く、`Ctrl`を押している間の一時無効は画面のどこにも書かれていない。
  * **入力欄を追加するとき**：`isTextInputElement`は`input`を`type`別に判定する。`checkbox`・`color`は対応済み（Phase08-01から`core/FocusKeyYieldRules.js`の`isSpaceOperatedInputElement`。フォーカス中は`Space`を欄に譲り、`Ctrl`なしのショートカットを止める。Phase15-01でオプションバーの色の欄は`<button>`になり、Phase 17-01で角のまとまりのチェックボックスが消えたため、今の画面に該当する部品は、名前のぶつかりの小窓のチェックボックス「残りも同じにする」だけ（`#canvas-conflict-apply-rest`）。`js/core/FocusKeyYieldRules.js`の47行付近の「現在、これらのtypeのinput要素は無い」は今と合わない。コメントだけの話で、このファイルを触るREQで直すこと）。`type="number"`の欄（太さの欄・Phase08-04の位置の欄）はテキスト入力扱いになるため、フォーカスがある間は`V`・`A`・`P`・`Ctrl`+`Z`・`Delete`・矢印キーの微調整を含め**すべてのショートカットが働かない**（`KeyboardShortcuts`の手順2が`isTextInputElement`で無条件にreturnする）。欄を足すときに判定を足す必要はないが、**テストプレイの確認項目に「一部のキーは働く」と書かないこと**（Phase08-04のREQで実コードと食い違う書き方をした。RES `261117_1548` 5章の申し送り）。ON/OFFのボタン（`aria-pressed`を持つ`button`。オプションバーの🖊・🪣）は、`Space`だけをボタンに譲り（パンしない）、`Ctrl`なしのショートカットは止めない（Phase08-01から`core/FocusKeyYieldRules.js`の`isSpaceYieldedElement`。移動に伴い非公開からexportになったが、判定の条件は変えていない。発注者の決定、2026-11-13）。`aria-pressed`を持つボタンを足すと同じ扱いになるため、押し込みで状態を表すボタンを足すときは`aria-pressed`を付けるか（`Space`でそのボタンが押される）・付けないか（`Space`はパン）を決めること。Phase07-03の表示の切り替えのボタン（▢◐▦）とパレットの表示・非表示のボタン（🧰）は`aria-pressed`を付けず`.active`で表す（`Space`はパン。発注者の決定、2026-11-13）。Phase07-05のスナップのボタン（🧲・単位のボタン）も同じ扱いにそろえた（2つとも`aria-pressed`なし。単位の切り替えはプルダウンではなくボタンにしたため、`select`の入力部品は足していない。発注者の決定、2026-11-14）。**`Tab`の扱い（Phase07-03）**：`Tab`はパレットを隠す/出すキーで、フォーカスの移動になるのはテキスト入力扱いの欄と`type`が`checkbox`・`color`の`input`にフォーカスがある間だけ（ボタンにフォーカスがある間・何にもフォーカスが無い間は隠す/出す。発注者の決定）。`select`等のその他の入力部品を足すと、その部品にフォーカスがある間の`Tab`はフォーカスの移動にならずパレットが隠れる/出る。入力部品を足すとき（精度のPhaseの数値の欄等）は`Tab`の扱いも確かめること。Phase16-01から`range`（図形のパネルの不透明度のスライダー）はテキスト入力扱いの`type`に含めた（`core/FocusKeyYieldRules.js`の`TEXT_INPUT_TYPES`。フォーカス中はキーをすべてスライダーに譲り、`Tab`はフォーカスの移動になる）。それ以外の`type`にフォーカス中はショートカットが効き、`Space`はパン側で`preventDefault()`される。`select`もテキスト入力扱いせず選択肢のキー移動と競合しうる。テキスト入力欄にフォーカス中は`Ctrl`+`+`/`-`/`0`がブラウザのページズームになる（想定どおり）。中ボタンでパンしても入力欄のフォーカスが外れず、パン後もショートカットが無効のまま（左クリックで解消）。確認項目はRES `261031_2121` 5章（Phase03-01の`?dev`入力欄はRES `261102_0003` 5章B-1〜B-11で確認済み）。
  * **不透明度の上限100の5つの写し（Phase16-01由来・不透明度の値の決まりを変えるときに拾う）**：importの向きの都合で、`core/ItemAttributeRules.js`の`OPACITY_FULL`・`core/OpacityLayerRenderer.js`・`edit/OpacityFieldRules.js`・`io/SpriteSerializer.js`・`io/CodeExporter.js`の`DRAW_SOURCE`に別々に書かれている。値・受理の範囲を変えるときは全部を同時に直すこと（RES `261206_1850` の完了報告の申し送り）。
  * **自己交差したパスでの切り抜きの範囲（Phase16-03由来・困ったらInterrupt。図形クラスに公開メソッドを足す作業）**：切り抜きの形の範囲は当たり判定（`isInsideOutline`）とそろえて`evenodd`で数えるので、五芒星のような自己交差した閉じたパスを一番下にすると、塗り（`nonzero`）では塗られて見える真ん中に上の図形が出ない。直すには、図形クラスに塗りに依らない`nonzero`の内側の判定を足し、`core/ClipGroupRules.js`と書き出したJSの`draw`（`clip`要素の`evenodd`）をそろえて変える必要がある（書き出し形式の意味が変わるので、エンジンへの連絡票も要る。版7はPhase16-04で連絡済み）。
  * **`KeyboardShortcuts`の有効/無効**：インスタンスを保持せず有効/無効APIもないため、モーダル表示等でショートカットを止めるならインスタンス保持とAPI追加が要る（Phase02-04）。
  * **スプライトの書き出し（Phase04-02由来）**：
    * 書き出したJSの描画処理（`CodeExporter`の`DRAW_SOURCE`）は各図形の`draw`と手で揃えている。図形の描き方を変える・図形クラスを足すとき（パスの曲線の区間等）は両方を直し、`test/io/CodeExporter.test.js`の一致テストを通すこと。
    * 書き出したJSの既定のexportは浅いコピーで、`elements`の配列をモジュール内のデータと共有する。ゲーム側が中身を書き換えると`draw`の結果も変わる（現要件の範囲外。必要になったら深いコピー等を検討）。
  * **スプライトの読み込み（Phase04-03由来）**：
    * エディタでスプライトのJSを開くときは、本アプリが書き出した形（`const spriteData = `の行と直後の`;`＋改行）に頼って取り出す。書き出したJSを手で整形し直す（整形ツール等）と読み込み不可になる。JSの形を変えるときは`CodeExporter`の宣言の開始・終わりの定数（組み立てと取り出しの共通）と`test/io/CodeExporter.test.js`・`test/io/FileContentReader.test.js`を揃えること。
  * **テストの名前に残る経緯の言い方（各テストファイルを触るREQで直すこと）**：`describe`・`it`・`test`の文字列に、「今までのJS（source入り）」・「書き出し形式の版3」（`test/io/FileContentReader.test.js`の曲線のパスの`describe`。今の版は8）・Phase番号・「従来」などが残る（2026-12-03に「今まで・従来・Phase n・Pn」で数えて約120件。多いのは`test/shapes/PathJoinRules.test.js`・`test/io/FileContentReader.test.js`・`test/edit/EndpointSnapper.test.js`・`test/shapes/Path.test.js`・`test/io/SpriteSerializer.test.js`・`test/edit/PathJoiner.test.js`）。値・確かめている中身には関係ない。コメントの分はPhase 14で直した（発注者の決定、2026-12-03）。
  * **`DisplayState`の表示の状態の名前（直すなら単独のInterrupt）**：「表示」メニューの「パネルを隠す」・`Tab`が切り替える状態の名前は旧来の`floatWindows…`のまま（今隠すのは左のツールバー・右のパネルの列と`?dev`の確認用ウィンドウ）。直すなら`test/core/DisplayState.test.js`の確かめる名前と、`js/core/DisplayState.js`の先頭・JSDocの名前の説明と一緒に直す（RES `261130_1314` 5章4。Phase 13のDIRから移した）。
  * **メニューのプルダウンの折り返し（メニュー・項目を足すとき）**：プルダウンは名前の左端から下へ出るだけで、画面の右端・下端からはみ出るときの折り返しは無い（今はメニュー4つが左端にあり、項目は最大12行のため起きない）。右の方へメニューを足す・項目が増えるときに入れる（RES `261130_1649` 5章7）。
  * **種類で id を分ける式の写し（Phase 14で判明・Interrupt候補）**：`js/core/GroupTreeRules.js`の`itemIdOf`と同じ、種類（`kind`）で id を分ける式が、`js/core/VectorModel.js`（`replaceAllShapes`の中）・`js/core/ItemAttributeRules.js`（`applyItemRename`の中）・`js/core/GroupSelectionRules.js`（`collectShapeIdsByGroup`の中）にもある。Phase 14はコードを変えないので直していない。図形の一覧まわりを触るPhaseか単独のInterruptで`itemIdOf`へ寄せる（RES `261202_2214` 5章。発注者の決定、2026-12-03）。
  * **ツールバー・ステータスバー（Phase07-01由来）**：
    * 高さはステータスバーが1行固定、ツールバーはPhase 10-03から2行（`--toolbar-height` 64px、行ごとに`.toolbar-row`）で、幅が狭いと右側の項目が画面の外に切れる（折り返し・横スクロール・省略メニューは無い。発注者の決定、2026-11-13）。ステータスバーは先にキャンバスの名前が省略表示で縮み、座標・大きさ・グリッドの表示は縮まず、それでも足りないと右側が右端から切れる（Phase07-03。左側の箱`.status-bar-left`は`display: contents`で、名前のまとまりだけが`.status-bar-group-shrink`で縮む。入れ子のflexでは名前だけを縮ませられないため。`.status-bar-left`自体には幅・余白・背景を指定しても効かない）。項目を足すときは、左側は`.status-bar-left`、右側は`.status-bar-right`の中へ`<div class="status-bar-group">`を足す（既定で縮まない）。1280px幅で収まるかと、切れる順を確かめること（RES `261113_1742` 5章・RES `261113_2131` 5章）。**Phase07-05でスナップのまとまり（🧲・単位のボタン）を足した後、1280px幅での最後のボタン（🎯）の右端は左から1272pxで、残りは8px**（現場設計AIがブラウザで実測。キャンバスの名前が短い「無題 1」の状態）。右側へ項目をもう1つ足すと1280px幅に収まらないため、足すとき（精度のPhaseの数値の欄をステータスバーに置く場合等）は、並び・幅の見直しか、置き場所の再検討が要る。座標・大きさの表示の最小の幅は整数部5桁（`-99999.9`）までで、それを超える座標では右側の項目が少し動く（許容）。
    * キャンバス要素に枠線・内側の余白を付けない（`InputTracker.getScreenCoordinate`の座標がずれる）。定規（Phase07-03）の`<canvas>`にも枠線・内側の余白を付けない（定規の位置とキャンバスの座標がずれる）。定規の太さは`index.html`の`:root`の`--ruler-size`（20px）が唯一の定義箇所で、キャンバスの領域（`--canvas-area-top`・`--canvas-area-left`）はそれに追従する（`index.html`の`:root`のコメント）。
  * **オプションバー（Phase07-02由来）**：
    * 上端の2行の幅（1280px幅）：1行目はメニューバーだけ。2行目のオプションバーは今のツールで出すまとまりが変わり、いちばん多い選択で約1192px・頂点の選択で約245px（現場設計AIがブラウザで実測、2026-12-16。まとまりごとの幅は`index.html`の「ツールバーの各行の幅の見積もり」のコメント）。まとまり・ボタンを足すときは、そのコメントで行ごとに見積もり、1280px幅に収まるかを確かめること。
    * アイコンは仮のもの（後で差し替える）。左のツールバー・オプションバー（小パネルの中を含む）・ステータスバーの49個は、`asset/sprite/ICONS.md`の名前でスプライトJSを置くとそのスプライトになる（描き方の約束はそのファイル。置いたのは2026-12-15時点で`tool-select.js`・`tool-vertex.js`の2本）。置いていないボタンは`index.html`のボタンの中身の1文字（絵文字・記号・字）で、OS・フォントによって見え方が変わり得る（⛶は字形が細い。整列・分布の`⬅`・`➡`・`⬆`・`⬇`は絵文字（色付き）、`↔`・`↕`・`⋯`・`⋮`は文字の表示になり、8つの大きさ・太さがそろわない。テストプレイではどれもOK）。右の2つの一覧のアイコン（📤・🗑・目・鍵・フォルダ・三角・下の帯のボタンなど15個。16×16）も、同じファイルの「一覧のアイコン」の章の名前で置くと替わる（2026-12-17時点で1本も置いていない）。メニューバーは対象の外。
  * **表示（Phase07-03由来）**：
    * `main.js`は1771行（2026-12-17。行数の記録は分冊とともにやめた。増減はgitで見る）。`DisplayWiring`の生成位置（`// 6.`の後・`// 7.`の前）と起動時の同期の呼び出し位置（`syncZoomDisplay()`の後・`syncDeleteButtonState()`の前）は、`onChange`の通知の順が変わるため動かさないこと（RES `261116_1249` 5章）。**他の配線ブロック（重なり順・スタイル・ファイル操作等）は切り出していない**。切り出すなら、機能の変更を伴わない単独の作業として行うのがよい（現場設計AIの意見。`main.js`は自動テストが無く、宣言の順（`styleEyedropper`・`unitSnapSettings`は`inputTracker`より前）に制約があるため。Phase08-01の`// 6.5.`の切り出しはこのやり方で行った）。
    * 定規の目盛りの計算（`RulerTickRules.computeRulerTicks`）とグリッドの線（`CanvasManager`）は、座標が極端に大きい（1e20等）と線の位置が増えずループが止まらないおそれがある（表示倍率の下限・上限の内側の通常のパンでは起きない。対処していない）。
  * **フォルダの土台で残したもの（Phase 11-04a由来・該当ファイルを触るPhaseで拾う）**：`?dev`の復元では、折りたたみだけの違いは保存の契機にならない。
  * **フォルダの出し入れで残したもの（Phase 11-04b由来・該当ファイルを触るPhaseで拾う）**：`VectorModel.getInsertTargetId()`は製品コードからの呼び出し元が無くなった（既存のテスト約90か所が使うため残してある）。
  * **表示・ロックで残したもの（Phase 11-05由来・該当ファイルを触るPhaseで拾う）**：`ShapeStyleEditor#finishPreview`だけは`getShapes()`（全部）を見る。`getEditableShapes()`へ寄せると、プレビュー中にロックした図形の色が戻らなくなる。「ロック」は一覧のロック中（`isListLocked`）とアイテムの`locked`で意味が違う（`PROJECT_ARCHITECTURE.md` 3章28.）。`test/edit/PathJoiner.test.js`は行末が混在している。
  * **描画要素からの組み立てで残したもの（Phase 11-06a由来・該当ファイルを触るPhaseで拾う）**：描画要素の`kind`を足すときは`io/DrawElementReader`の変換も足す（手順は`js/io/SpriteSerializer.js`の`kind`の対応表の JSDoc）。`test/io/SpriteSerializer.visibility.test.js`の`idsOf`は線の色で、`test/edit/ShapeOrderEditor.test.js`の書き出しの並びは`points[0].x`で図形を見分ける。
  * **動作確認のやり方**：ローカルのサーバーで開いて確かめるとき、ブラウザに残った古いJS（前のPhaseの版）が読まれ、起動時のエラーや「足した機能が動かない」ように見えることがある（Phase07-03・07-04で発生。アプリの不具合ではない。強制再読み込み（`Ctrl`+`F5`）か、キャッシュさせないサーバーで開き直すと解消する。変更していないファイルほど古い版が残りやすい）。テストプレイを依頼するときは、強制再読み込みを最初の手順に入れること。合成イベント（プログラムから送ったマウス・キー）で確かめるとき：マウスの座標は整数になるため、表示倍率100%ではワールド座標も整数になり、スナップの丸めの確認にならない（表示倍率110%・グリッド10px・`?dev`の復元で入れた小数の座標の図形で確かめること）。ドラッグの合成では`mousemove`に`buttons: 1`を付けること（`DragTracker`が`buttons`で解放を検知するため。Phase07-05由来）。テストを置かない箇所は`PROJECT_ARCHITECTURE.md`の「ソースの引き方」のテストの項。
  * **`InputTracker`の肥大化防止**：状態依存の公開操作（`deleteSelection`/`cancelDraftOrClearSelection`/`selectAll`）を持つ。状態に依存しない操作をショートカット用に足す場合は`InputTracker`へ入れず、`main.js`の注入コールバック側か別クラスへ置くこと（Phase02-04）。
  * **検査コマンドの見落とし（Interrupt RES `261204_1000` 由来・困る事例が出たらInterruptでスクリプトを直す）**：`tools/check-rules.js` の `jsdoc` は、ファイル先頭の責務定義のすぐ後に置いた宣言（責務定義のコメントをその宣言のJSDocとして読む）・`;` で終わらないクラスのフィールドの次のメンバー・`;` を省いた文のすぐ後の宣言の JSDoc 漏れを見落とす（誤検知はしない）。監査役（`oz-auditor.md`）は検査の対象の宣言の JSDoc を判定しないので、ここは誰も見ない隙間になる。存在しないファイルへの import も見ない（向きの表だけを照らす）。
  * **書き出したJSをBlob URLで読み込む手順の2つの写し（Interrupt RES `261204_1608` 由来・読み込み方を変えるときに拾う）**：`js/io/SpriteRasterizer.js`の`#importModule`（PNG出力）と`js/check/SpriteCheckPage.js`の`#importModule`（確認用ページ）が同じ手順を持つ（`check/`は独立した列のため括っていない）。片方を直すときはもう片方も見る。小窓（`js/palette/PngExportDialog.js`・`js/wiring/PngExportWiring.js`）は`<dialog>`とキーの遮断を持つ最初の部品で、ほかに小窓を足すときの前例になる。
  * **検査コマンド`tools/check-ozve.js`で見つからないもの（Interrupt RES `261208_1011` 由来・外のAIの書き誤りで困ったらInterruptで検討）**：判定をエディタの「開く」（`FileContentReader`）に任せ規則を複製しないため、エディタが受理・補う値は合格になる。色の文字列の中身（`"red"`・`"#zzz"`。読み込みは文字列かだけを見る）、範囲外の`opacity`（100%に補う）、両方`true`の`compound`/`clip`（ふつうのフォルダ）、真偽値でない`visible`/`locked`、開いた線の`strokePosition`（中央）。資料の4章・5章・8章に注意を書いて補った。色の形まで検査するなら、検査コマンドが`edit/ColorRules.js`を使う（`tools/ → js/edit/`の向きを足す）判断が要る。版を上げずに作業データのキーを足す変更は資料の例のテストでは見つからず、ソースの手順の文言に頼る。
  * **点を通る曲線の式の2つの写し（Phase17-01由来・どちらかを触るときに拾う）**：一様なCatmull-Romを3次ベジェに直す式が、`js/io/DocumentSerializer.js`の`computeLegacySmoothControls`（版7→8の移行。角の印つき）と`js/shapes/PathJoinRules.js`の`drawnCurveSegments`（曲線ツールの作成途中。角の印なし）にある（`io/`と`shapes/`の向きと、移行の式を変えない決まりのため。RES `261208_1952` 01a 5章）。曲線ツールの式を変えても移行の式は変えない（前の版のファイルの見た目が変わるため）。
  * **キャンバスの一覧の管理の大きさ（Interrupt RES `261211_0225` 由来・キャンバスの一覧を触るときに拾う）**：`js/edit/CanvasLibrary.js`は2556行（2026-12-11。書き出していない変更の印のInterrupt（RES `261211_1855`）で印の状態・基準・書き出しの口の約230行が増えた。それ以前は2329行で、内訳は次のとおり。プロジェクトとフォルダで1204行から1829行、プロジェクト単位で開くInterrupt（RES `261211_1028`）でさらに約270行、zipで書き出すInterrupt（RES `261211_1232`）で読むだけの照会の約70行、ドラッグ＆ドロップで読み込むInterrupt（RES `261211_1721`）で開かずに作る・上書きする・フォルダを探す／作る口の約160行が増えた。消去の手順は`SavedDataEraser`、zipの手順は`CanvasZipExporter`、ドロップの手順は`CanvasDropImporter`へ分けた）。構成の状態・プロジェクト／フォルダの操作・上書きが足された（判定・計算は`CanvasTreeRules`・`CanvasNameRules`へ出したが、切り替え・保存の順序の保証を同期区間で使う手順は分けていない）。ほかに RES 5章の残る形：記録を書けないまま構成の操作が成功すると、保存された構成に記録の無いキャンバスの識別子が残ることがある（表示には使われず実害なし。片付けの仕組みは足していない）。名前の大文字小文字の比べ方は`toLowerCase()`、並びは`Intl.Collator('ja')`に依存。`js/palette/CanvasPalette.js`は1516行（2026-12-17。キャンバスパレットの行のボタンのInterrupt（RES `261211_1437`）で約430行増えた）。
  * **使われなくなった直線の図形の枝（Phase17-03由来・`PathJoinRules.js`を触るREQで消すか決める）**：ツールの種類の表（`resolveDrawnToolMode`）の`line`の列がペン・曲線ツール・フリーハンドのどれも偽になり、`buildLineOrPath`の`Line`を作る枝は通らなくなった（REQの範囲外の削除をしないため残した。RES `261209_1331` 5章、通しの監査の観点外）。Phase 18-02でこのファイルを触ったが、範囲外として残った（`DrawnToolMode`のJSDocに「今はどの行も偽。表の選べる値として列を残す」とある）。

#### 3章から
* `README.md`のフォルダ構成が古い（`css/`・`models/`・`views/`等、実在しない構成を記載）：キリのいいタイミングでまとめて対応予定。

#### 4章から
* **Phase 1（2026-08-12）・Phase 2（2026-11-01）**：棚卸し・`closed/`へのアーカイブ・開発資料の監査を実施済み。解決事項はCLOSEDの各章、未解決事項は本ファイル2章。
* **Phase 3（2026-11-07）**：Phase 3期間のRES 8本（03-01〜03-05・Interrupt 3件）を棚卸し。2章のPhase 3由来の項目と取りこぼし4件は、発注者の決定によりすべて破棄（使っていて気になったらその時にInterruptで対応する）。開発資料の整合確認はコミット`06b430e`。詳細はCLOSEDの「Phase 3『編集基盤』フェイズ大番号クローズ」章。
* **Phase 4（2026-11-09）**：Phase 4期間のRES 4本（04-01〜04-04。Interruptなし）を棚卸し。2章Cの低優先の項目（Phase04-03・04-04由来）は破棄し、開発資料に書かれている注意は資料を正本として2章から外した。着色・パス・アニメーションエディタモードの各PhaseとInterrupt候補に関わる注意（Phase04-02・04-03由来）は2章Cに残した。開発資料2章「エディタで開くときの規則」の重なりを清書した。詳細はCLOSEDの「Phase 4『薄い書き出し』フェイズ大番号クローズ」章。
* **Phase 5（2026-11-10）**：Phase 5期間のRES 4本（05-01〜05-04。Interruptなし）を棚卸し。低優先の3件（パンの後に動かさずに描き終えたときの吸い付き、頂点の配列の穴が検証を通り抜ける件、頂点数が極端に多いパスの書き出し）は発注者の決定により破棄（使っていて気になったらその時にInterruptで対応する）。精度・パスの編集のPhaseで拾う4件（曲線の結合と区間の削除、曲線の区間と書き出し形式の版上げ、吸い付きの対象を広げるときの区別、`InputTracker`の再分離）は2章Aに残した。開発資料に書かれている注意は資料を正本として2章から外した。開発資料の整合確認は調査（Survey。RES `261110_1645`）で行い、相違1件を発注者の決定により資料側で修正した。詳細はCLOSEDの「Phase 5『パスの基礎』フェイズ大番号クローズ」章。
* **Phase 6（2026-11-12）**：Phase 6期間のRES 5本（06-01〜06-05。Interruptなし）を棚卸し。RES 5章のみにあった低優先の6件（小数の太さの表示、狭い画面でのパネルの重なり、`NumLock`を切ったテンキー、何も変わらないときの`PageUp`での一覧のスクロール、押せないボタンのツールチップ、奥へ移した図形のホバーの強調）は発注者の決定により破棄（使っていて気になったらその時にInterruptで対応する）。パネルの表示の同期の性能は2章Cの性能の項に足した。開発資料と内容が重なる注意4件は資料を正本として2章から外し、空になった2章の区分Dを削除した。開発資料の整合確認は調査（Survey。RES `261112_2250`）で行い、相違はなかった。読み方が分かれる記述5件と、範囲外で見つかった古い記述1件（`_doc/arch/15_io.md`の`DocumentSerializer`の呼び出し元）は、発注者の決定により資料側で直した。詳細はCLOSEDの「Phase 6『着色』フェイズ大番号クローズ」章。
* **Phase 7（2026-11-14）**：Phase 7期間のRES 5本（07-01〜07-05）を棚卸し（クローズ前のInterruptのRES `261114_1933`は、その完了後に棚卸しした。懸念事項・持ち越しはなく、「開発資料の更新予定」の3項は反映済み）。低優先の14件（表示倍率80%未満の定規の数字、🖊・🪣を押した直後の`Space`、色の欄の斜線のずれ、黒い背景での曲線の制御点への点線、ドラッグ中の`Tab`、スポイトの直後のカーソルの形、スポイトの待ち受け中に動かして離したときの取り込み、表示できない色のスポイト、端点に吸い付いた状態での`Ctrl`、ピンチ中のドラッグの丸め、表示倍率80%未満のグリッドの細線とスナップの10px、スナップのキーが無いこと、バー・定規の上でのホバーの強調と`Ctrl`+ホイール、押せない🪣にフォーカスが残ったときの`Space`）は発注者の決定により破棄（使っていて気になったらその時にInterruptで対応する）。開発資料と内容が重なる注意は資料を正本として2章から外し、空になった2章Cの「選択と移動の操作」「スナップ」の項を削除した。精度のPhase・Interruptで拾う項目（`InputTracker`の再分離、端点への吸い付きの対象を広げるときの注意、数値の欄の置き場所、ステータスバーの残り8px、入力部品を足すときの規則、`main.js`の配線ブロックの切り出し）と、未確認の環境・性能・キーと`title`の手動同期・仮のアイコン・極端な座標でのループ・動作確認のやり方は2章に残した。RES 5章のみにあった「修飾キーの用途を足すときは3か所を揃える」を2章Aの`InputTracker`の項へ足した。開発資料の整合確認は調査（Survey。RES `261114_1541`）で行い、相違は10件（原因は8つ。いずれも資料の書き漏れ・言い過ぎで、コードの不具合ではない）、読み方が分かれる記述は42件だった。発注者の決定（2026-11-14）により、相違7件と、読み方が分かれる記述のうち素直に読むと実コードと食い違う恐れが高い10件を資料側で直した（残り32件は自然な読み方なら一致するためそのまま。一覧はRES `261114_1541` 6章）。残る相違3件（「軸ごとに丸めると45°が崩れる」という理由の説明2件、`getHandlePosition`が文字列以外の値に`null`を返すという説明1件）は、同じ文がコードのコメント（`js/core/UnitSnapRules.js`・`js/shapes/Rect.js`）にもあるため、範囲外で見つかった「`?dev`の開発用パネルのインポートではスポイトの待ち受けが止まらない」件とあわせて、クローズ前のInterrupt（RES `261114_1933`。発注者の決定・テストプレイOK、2026-11-14）で直した：丸めの理由は、コードのふるまいを変えずに資料とコメントの文言を事実に直した。`Rect.getHandlePosition`は、文字列でない値に`null`を返すようコードを直して図形クラス5つの約束にそろえた。`?dev`の「JSONから復元」は、成功時にスポイトの待ち受けをやめるようにした（操作モードは変えない。失敗時は続く）。持ち越しはなし。詳細はCLOSEDの「Phase 7『UIの整え』フェイズ大番号クローズ」章。
* **Phase 8（2026-11-18）**：Phase 8期間のRES 6本（08-01・08-02a・08-02b・08-03・08-04・08-05）を棚卸し。発注者の決定（2026-11-17）により、資料またはコードのJSDocが正本になっている設計の記録18件を破棄し、CLOSEDの`Phase08-01`〜`08-05`の各章へ【破棄：…】として理由とともに残した（引数を関数で渡した理由、`isSpaceYieldedElement`の公開、`A`で削除ボタンが押せること、アンカーの位置が得られないときの退避、`commitEdit`の戻り値の意味、`NudgeEditor`・`PositionInputEditor`の内部構成、テストの図形の作り方、整列・分布の記号の見え方など）。2章へ残した持ち越しは、選択（`V`）から到達不能になった枝、頂点のハンドルを集める2つの関数、まとめの区切りの性質、`Shift`＋矢印が埋まったこと、`ShapeExtentReader`が2か所で生成されること、確認項目の書き方の傷、整列・分布の仕様、アンカーの行き先をそのまま渡す設計、`_doc/arch/`の行末の混在、外枠の求め方の正本、数値の欄の丸め、性能（微調整の直列化・可否の同期の回数）。`VectorModel.updateVertex`の去就（Phase08-01由来）はPhase08-03で「残す」と決めて決着し、数値の欄の置き場所（Phase06-02由来の発注者案）はPhase08-04で決着した（残るのは「複数選択でも比率を保つ」案だけで、変形のPhaseで扱う）。開発資料の整合確認は調査（Survey。RES `261117_1934`。18タスク）で行い、相違は64件（内訳＝列挙の取りこぼし33件、断定・前提の誤り15件、Phase 8で古くなった記述6件、数値・テストのケース列挙のずれ9件、コード側のJSDocが古い1件）、読み方が分かれる記述35件、照合できなかった主張49件だった。発注者の決定（2026-11-18）により**相違64件すべてに手を入れた**：58件をInterrupt（RES `261118_1044`。11タスク。資料17ファイルと`js/edit/ShapeExtentReader.js`のクラスJSDoc1行。59行の1対1の差し替えのみで行の増減なし）で直し、その作業中に申し送られた5件（`24_CanvasCursorTracker.md`に残っていた3か所目の「唯一の定義」、`01_index_html.md`1行目とCSSコメントの食い違い、`03_VectorModel.md`の呼び出し元、`32`・`33`の`SHAPE_TYPES`の行き先、`16_test.md`のNode.jsの版）をもう1件のInterrupt（RES `261118_1405`。6ファイル各1行）で直した。残る6件（1章の「フォルダ分割の方針」`core/`・`wiring/`と「依存方向」）は、現場設計セッションが行った**1章のスリムアップ**で解消した：192・195・199・200・202行の5行を差し替え、12,582字から7,307字へ（42%減。1章全体は21,826字から16,551字へ）。落としたのは、1ファイル単位のimportの全列挙（約40件）、ファイルごとの「使う側」の列挙、Phaseごとの時系列の語り、重複していた「やらないこと」（「頂点の追加・削除」が5回など。項目自体は1つも消していない）、実装済みになった「整列と分布」。残したのは置く理由・設計判断の理由の全部と、フォルダ単位の方向の規則・例外3種・循環importが無いこと。**「使う側」の正本は1章の構成図、importと契約の詳細の正本は`_doc/arch/`の各ファイルの資料**と決めた。読み方が分かれる記述35件・照合できなかった主張49件（意図・テストプレイの結果など、コードからは確かめられないもの）は直していない（一覧はRES `261117_1934` 6章）。コードのコメント・JSDocに残る古い記述は`ShapeExtentReader.js`の1件だけを直し、残りは2章Cに一覧を記録した。持ち越しはなし。詳細はCLOSEDの`Phase08-01`〜`08-05`の各章と「Phase 8『精度』フェイズ大番号クローズ」章。
* **Phase 9（2026-11-22）**：Phase 9期間のRES 7本（09-01a・09-01b・09-02a・09-02b・09-03a・09-03b・09-04）と、Phase 8クローズ後のInterrupt「線を続けて引く」のRES `261118_1532`を棚卸し。仕分けは発注者が承認（2026-11-20）。今の曲線（`curve`）への制御点の追加・削除と平行移動のハンドル（Phase01-05 DIRの設計決定）は、曲線のツールが点を打つ曲線に置き換わったため破棄した。テストプレイで了承済みの操作感・前からあるふるまいの項も破棄した。「閉じようとしても何も起きない」形の3件はまとめてパスの編集のPhaseへ、円・弧の半径を画面から変えられない件は変形のPhaseへ（2章A）、書き出しの外枠に線の角の先（`miter`）が入らない件と曲線の区間の100分割の性能は2章Cへ移した。2章Bには操作感の確認待ちの3件を残した。開発資料の整合確認は調査（Survey。RES `261120_1637`。14タスク）で行い、相違は26件（列挙の取りこぼし、Interruptの時点の「直線のツール」の限定が残ったもの、資料どうしの食い違い〔版3の連絡済み／未送付〕、数値のずれ、コードのJSDocが片側だけの1件）、読み方が分かれる記述は約40件だった。発注者の決定（2026-11-21）により、相違26件と、読み方が分かれる記述のうちはっきり古くなった4件、範囲外で見つかったコードのコメント2か所（`js/main.js`の削除の経路）をInterrupt（RES `261121_2328`。10タスク。資料10ファイルとコメント3行）で直した。JSDocを直したことで事実が変わる資料の2文（`CornerTarget`側からの言及の有無）もあわせて直し、2章Bの`CornerTarget`のJSDocの項は解消した。持ち越しはなし。詳細はCLOSEDの`Phase09-01`〜`09-04`の各章と「Phase 9『曲線のパス』フェイズ大番号クローズ」章。
* **Phase 10（2026-11-23）**：Phase 10期間のRES 4本（10-01〜10-04）と、クローズに伴うInterruptのRES 2本（`261123_1213`・`261123_2050`）・SurveyのRES `261123_1315`を棚卸し。仕分けは発注者が承認（2026-11-23）。円・弧の半径を画面から変えられない件と比率を保つ案は解消、設計の記録とRESだけにある低優先の項は資料・JSDocを正本として破棄した。「到達不能」とした記述の誤りから見つかった、頂点の選択（`A`）で頂点がつかめない不具合と、使われないハンドルの処理をInterrupt（RES `261123_1213`）で片付けた。開発資料の整合確認は調査（Survey）で行い、相違は47件だった。発注者の決定（2026-11-23）により、過去の確認の記録1件（`_doc/arch/16_test.md`のNode.jsの版）を除く46件と、読み方が分かれる記述のうち5件、コードのコメント2か所をInterrupt（RES `261123_2050`。12タスク。資料13ファイルとコメント5行）で直し、3章18.の2段の構成も1つにまとめた。2章に残したもの：パスの編集のPhaseで拾う項（密集した頂点、吸い付きの対象、頂点を集める2つの関数、アンカーの設計、閉じようとしても何も起きない形、区間の削除）、線の角の先（`miter`）、当たり判定の近似、コードのコメントの古い記述2か所。詳細はCLOSEDの`Phase10-01`〜`10-04`の各章と「Phase 10『変形』フェイズ大番号クローズ」章。
* **Phase 11（2026-11-26）**：Phase 11期間のRES 8本（11-01〜11-06b。期間中のInterruptはなし）を棚卸し。仕分けは発注者が承認（2026-11-26）。テストプレイで合格した操作感・決定どおりのふるまい・RESだけにある設計の記録は、資料・JSDocを正本として破棄した。開発資料の整合確認は調査（Survey。RES `261126_0019`。19タスク。並列で実行した）で行い、相違は延べ65項（重複を除き56件）だった。発注者の決定（2026-11-26）により、相違の全件と、読み方が分かれる記述のうち今の事実と取り違えやすい14件、コードのコメント・テストの題など19か所（フェイズ中に2章Cへ記録した分を含む）をInterrupt（RES `261126_0959`。17タスク。資料14ファイル・`js/`12ファイルのコメント・`test/`3ファイル）で直した。`16_test.md`のNode.jsの版は前回と同じく直していない。2章に残したもの：操作感の確認待ち（サムネイルの枠と同じ灰色、取り消しで閉じたフォルダが開かない、目の`Alt`＋クリック、変えられない図形が選択から外れる、JSから組み立てた曲線）、呼び出し元の無くなった`VectorModel.deleteShapes`・`getInsertTargetId`、描画要素の`kind`を足すときの注意、2つの「ロック」、性能、コードのコメントの古い記述4か所（Interruptの範囲外で見つかったもの）。詳細はCLOSEDの`Phase11-01`〜`11-06b`の各章と「Phase 11『図形の一覧』フェイズ大番号クローズ」章。
* **Phase 12（2026-11-28）**：Phase 12期間のRES 5本（12-01〜12-05）と、Phase 11クローズ後のInterrupt「WEBアイコン」のRES `261126_1200`を棚卸し。仕分けは発注者が承認（2026-11-27）。2章Aの「パスの編集のPhaseで拾う候補」は、区間の削除・閉じようとしても何も起きない形・端点への吸い付きの対象を広げるときの3件が解消し、残る2件（密集した頂点の選び分け、`InputTracker.js`の肥大化）を2章Cへ移して区分Aをなくした。`VectorModel.deleteShapes`の「呼び出し元が無くなった」はPhase 12で再び使われるようになったため消した。RESだけにある設計の記録・REQで許容した性質・WEBアイコンの見え方は破棄した。開発資料の整合確認は調査（Survey。RES `261127_2040`。13タスク）で行い、相違は46件だった。発注者の決定（2026-11-28）により、全件と、漏れていた3か所、今の事実と取り違えやすい記述14件、コードのコメント・テストの題7件（フェイズ中に2章Cへ記録した`VectorModel`のJSDoc・外枠の説明・テストの題・空行を含む）をInterrupt（RES `261128_1531`。17タスク。資料13ファイル・`js/`7ファイルのコメント・`test/`6ファイルの題）で直した。古い数字は、今を述べる文は今の値に直し、経緯の文には時点を書き添えた。`16_test.md`のNode.jsの版は前回と同じく直していない。2章に残したもの：操作感の確認待ち（12-02〜12-04）、性能（吸い付きの照会、複合パスの塗られた所の当たり判定）、選んだ点を束ねる手順の3つの写し、資料に残る食い違い・取り違えやすい言い回し（Interruptの範囲外で見つかったもの）。詳細はCLOSEDの「Phase 12『パスの編集』フェイズ大番号クローズ」章。
* **Phase 13（2026-12-03）**：Phase 13期間のRES 5本（着手前のInterrupt「保存ファイルを1つに戻す」`261129_1402`・13-01〜13-04）と`COWORK_STATUS.md`の2章を棚卸し。仕分けは発注者が承認（2026-12-03）。2章Bに残したもの：13-01の`Tab`で絵が44px動いて見えること・たたんだ一覧のスクロール位置、13-02のメニューの押せる/押せない、幅と高さの見積もり（実測なし）、13-03の隠すときの確定・起動直後の一瞬、13-04の配色の見え方。2章Cに足したもの：メニューのプルダウンの折り返し、`MenuBar.js`の先頭の責務定義が4行、`DisplayState`の名前（`floatWindows…`。DIRから移した）。解消：メニューの幅・余白の仮の値（13-04で見直した）、分冊の書き方・行末（Phase 14で分冊を消した）。破棄：REQで許した仕様・仕様の記録・実害のない違い・目視確認の推奨・タスクごとの実施メモ（理由はCLOSED）。2章のツールバーの幅とアイコンの項は、経緯を除いて今の形に縮めた。資料の整合は、13-03・13-04の最終タスクの監査と、13-01・13-02の分を含むPhase 14-04のSurveyで確かめ済みのため、クローズでの調査は行っていない。Phase 13のREQ・RES・DIRは`closed/`へ移した。詳細はCLOSEDの「Phase 13」の章。
* **Phase 14（2026-12-03）**：Phase 14期間のRES 8本（14-01・14-02a〜14-02d・14-03・14-04のSurvey・突き合わせで見つかった直しのInterrupt `261202_2214`）と`COWORK_STATUS.md`の2章を棚卸し。仕分けは発注者が承認（2026-12-03）。分冊`_doc/arch/`を消したことで、2章の分冊の行数の記録・行末の混在・分冊に残る食い違いの3件と、コードのコメントに残る古い記述（Phase 14の経緯の検索で今のコメントに残っていないことを確かめた）は解消した。2章の分冊・古い章への参照は、今その事実を持つソースのコメントへ付け替えるか消した。Cに足したもの：テストの名前に残る経緯の言い方（コメントの項から縮めた）、`PathJoinRules.js` 328行の「（発注者の決定）」、種類で id を分ける式の写し3か所（Interrupt候補）。破棄：各RESの目視確認の推奨・直しのInterruptで直さなかった17項目・RESだけにあるタスクごとの判断・14-04 Surveyの「直さなくてよいもの」20件（コメントの言い回しの話で、ふるまいに関わらない。理由は各RES）。資料の整合は14-04のSurvey（相違13件・直しの一覧135項目）と直しのInterruptで確かめ済みのため、クローズでの調査は行っていない。開発資料 10,878 字（作り替える前は本体と分冊で1,048,920字）。Phase 14のREQ・RES・DIRは`closed/`へ移した（Phase 13の分は再開するので残した）。詳細はCLOSEDの「Phase 14」の章。
* **Phase 15（2026-12-06）**：Phase 15期間のRES 8本（15-01〜15-06と、Phase 14クローズ後のInterrupt「検査コマンド」`261204_1000`・「PNG出力」`261204_1608`）と`COWORK_STATUS.md`の2章を棚卸し。仕分けは発注者が承認（2026-12-06）。解消：2章Cの「書き出しの外枠と線の角」（15-03で線を含む外枠にとがった角の先・四角の端を入れ、15-06でエンジンから焼き付けで切れない返信）。今の事実に直したもの：2章Cの外枠の求め方（線の位置・端と角）、テストの名前の版（5→6）、2章B・Cの2行目の幅（約1138px→約1210px）。Cに足したもの：`index.html`の幅の見積もりのコメントの漏れ（「塗りの設定」のボタン）。2章Bの15-02〜15-05の仮のアイコンは、2章Cのアイコンの項へまとめた。2章に残したもの：B＝PNG出力・15-01〜15-05のテストプレイ済みの項。C＝`InputTracker.js`の行数・`ToolIconWiring.js`のコメントの漏れ・検査コマンドの見落とし・`.claude/`を実装セッションから編集できないこと・Blob URLで読み込む手順の2つの写し。破棄：RESだけにある設計の記録・計画で決めたこと（テストプレイで了承済み）・目視確認の推奨・【関係する範囲】の外で読んだもの・通しの監査の直しの記録ほか（理由はCLOSED）。資料の整合は、各サブフェイズの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映し通しの監査を通ったため、クローズでの調査は行っていない。開発資料 13,339 字（Phase 14クローズ時の1.23倍。importの表と責務の持ち主の6行が増えた分）。Phase 15のREQ・RES・DIRは`closed/`へ移した。詳細はCLOSEDの「Phase 15」の章。
* **Phase 16（2026-12-07）**：Phase 16期間のRES 4本（16-01〜16-04。期間中のInterruptはなし）と`COWORK_STATUS.md`の2章を棚卸し。仕分けは発注者が承認（2026-12-07）。解消：版7をエンジンへ連絡していなかった件（16-04で連絡し、エンジンのコードを変えずに4通りとも正しく描けた）。今の事実に直したもの：テストの名前の版（6→7）。2章に残したもの：B＝16-01〜16-03のテストプレイ済みの項。C＝不透明度の上限100の5つの写し・確認用ページの要素の数・自己交差したパスでの切り抜きの範囲。破棄：RESだけにある設計の記録・計画で決めたこと・タスクごとの実行メモ・目視確認の推奨・【関係する範囲】の外で読んだもの・通しの監査の直しの記録・16-04のREQの書き間違いほか（理由はCLOSED）。資料の整合は、各サブフェイズの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映し通しの監査を通ったため、クローズでの調査は行っていない。開発資料 14,417 字（Phase 15クローズ時の1.08倍。責務の持ち主の6行と`globalThis`の例外の1ファイルが増えた分）。Phase 16のREQ・RES・DIRは`closed/`へ移した。詳細はCLOSEDの「Phase 16」の章。
* **Phase 17（2026-12-09）**：Phase 17期間のRES 7本（17-01a〜17-01c・17-02〜17-05）と、Phase 16クローズ後のInterruptのRES 3本（下絵その1 `261207_1438`・その2 `261207_1804`・書き方の資料 `261208_1011`。持ち越しは各Interruptの完了時に2章へ記録済み）と`COWORK_STATUS.md`の2章を棚卸し。仕分けは発注者が承認（2026-12-09）。解消：2章Bの【Phase09-03a】（ヒゲは点と一緒に動く決まりを正とした）・【Phase09-02b】（ボタンごと消えた）・【Phase11-06a】（ヒゲで直せる）・【Phase12-02】(b)(d)（分割・閉じ直しで点の種類と区間の値を保つ）、17-02の「曲線のツールが画面から選べない」（17-03）・「書き方の資料に古いツールの記述」（今の資料にツールの記述は無い）、17-05のimportの表の例外のコメント（最終タスクで消した）。今の事実に直したもの：【Phase09-02a】（角のチェックの話を外し、点のツールの操作も同じ）、【Phase12-03】(a)のツール名、頂点の選択の2行目の幅（約378px→約255px）、性能・モーフィングの項の`Curve`、入力欄の項のチェックボックス、束ねる手順の写し（3→2）、キー`P`、`InputTracker.js`・`main.js`の行数、仮のアイコン、`ToolIconWiring.js`のコメントの漏れ、コメントの行番号、密集した頂点の項にヒゲの先の優先。2章に足したもの：B＝17-01〜17-05のテストプレイ済みの項。C＝点を通る曲線の式の2つの写し、使われなくなった直線の図形の枝。破棄：REQで決めた性質・RESだけにある設計の記録・テストの置き換えの判断・目視確認の推奨・【関係する範囲】の外で読んだもの・通しの監査の直しの記録ほか（理由はCLOSED）。資料の整合は、各サブフェイズの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映し通しの監査を通ったため、クローズでの調査は行っていない（消したファイル・`smooth`・`corners`・`Curve`の名前が資料・ソース・テストに残っていないことは確かめた）。開発資料 15,962 字（Phase 16クローズ時の1.11倍。書き方の資料のInterruptで`guide/`の行など約900字、Phase 17で責務の持ち主の4行など約650字が増えた分）。Phase 17とその前のInterrupt 3件のREQ・RES・DIRは`closed/`へ移した。詳細はCLOSEDの「Phase 17」の章。
* **Phase 18（2026-12-12）**：Phase 18期間のRES 2本（18-01・18-02）と、Phase 17クローズ後のInterruptのRES 9本（スナップを座標で丸める `261210_1809`・パスを描くときの点の表示 `261210_2023`・キャンバスの一覧のプロジェクトとフォルダ `261211_0225`・選んでいる図形以外を半透明 `261211_0943`・プロジェクト単位で開く `261211_1028`・zipで書き出す `261211_1232`・行のボタン `261211_1437`・ドラッグ＆ドロップで読み込む `261211_1721`・書き出していない変更の印 `261211_1855`。持ち越しは各Interruptの完了時に記録済みで、そのまま残した）と`COWORK_STATUS.md`の2章を棚卸し。仕分けは発注者が承認（2026-12-12）。1章の各Interruptの行にだけあった残る小さな動き・持ち越し（プロジェクト単位・行のボタン・ドロップ・印・zipの責務定義・`CanvasPalette.js`の行数）は2章B・Cへ移した。今の事実に直したもの：`InputTracker.js`（3398行）・`main.js`（1721行）の行数、キー`P`、仮のアイコン（`✎`）、`PathJoinRules.js`（338行）・`ToolIconWiring.js`（47行目）のコメントの行番号、資料の行末、使われなくなった直線の図形の枝（フリーハンドの行も偽）。2章に足したもの：B＝18-01・18-02のテストプレイ済みの項。C＝フリーハンドで引いている間の2回の描き直し（性能の項）、テストの名前「5種類」、`index.html`の幅の見積もりのフリーハンドの行。破棄：【関係する範囲】の外で読んだもの・範囲外のファイルを直した理由・直さない記述、当てはめの計算とタスクで決めたこと、途中のタスクの状態、目視確認の推奨（理由はCLOSED）。資料の整合は、各サブフェイズの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映し通しの監査を通ったため、クローズでの調査は行っていない。開発資料 18,547 字（Phase 17クローズ時の1.16倍。Phase 17クローズ後のInterruptでキャンバスの一覧・zip・ドロップ・印の責務の持ち主の行など、Phase 18でフリーハンドの3行が増えた分）。Phase 18とその前のInterrupt 9件のREQ・RES・DIRは`closed/`へ移した。詳細はCLOSEDの「Phase 18」の章。

### Phase 19「キャラクターエディタ（組み立て）」フェイズ大番号クローズ（クローズ作業：2026-12-18）
* 棚卸しの対象：Phase 19のRES 7本（`261217_1204`〔19-01〕・`261217_1423`〔19-02〕・`261217_1539`〔19-03〕・`261217_1851`〔19-04〕・`261217_2044`〔19-05〕・`261217_2241`〔19-06〕・`261218_0958`〔19-07〕）と`COWORK_STATUS.md`の2章。テストプレイは全サブフェイズでOK（19-07はエンジンの画面で発注者が確かめた）。仕分けは発注者が承認（2026-12-18）。DIR `261217_1109`。
* 到達点：メニューバーの一番左のモードのボタンでキャラクターエディタに切り替える。キャラクターの一覧（プロジェクトごと・別のデータベースに自動保存）、キャンバスの行を引いてパーツを置く（元のキャンバスとつながる。フォルダは位置関係を保って全部）、選ぶ・動かす・複製・削除・重なり順・表示・名前、拡大縮小・回転・反転と位置・角度・倍率の欄（値を覚えるだけで元の絵は変えない）。書き出しはキャラクターファイル`+<名前>.js`（パーツのJSを同じフォルダから`import`し`draw(ctx)`で描く。`format`・`formatVersion` 1・`bounds`・`parts`）と一式のzip。開く・落とすで同じ名前のキャンバスへつないで戻る。OZ Engineで`import`と`draw(ctx)`だけで表示し、焼き付けでも端が切れないことを確かめた。テストは7880件。
* 【解消】開いた線の塗りがエンジンで出ること（19-07の確かめ5。連絡票の送付は未確認のまま2章Bに残した）。キャラクターファイルの取り出しの口（19-05の持ち越し。19-06で`CharacterModuleExporter.extractCharacterDataText`を作った）。ホバーの線の太さが倍率を受ける件（19-03。19-04タスク2で画面上で一定にした）。`CanvasTreeRules`の先頭のコメントの予定（19-02タスク8で直した）。DIR 19-01の持ち越し「大きいファイル」は、各REQで`main.js`に生成・注入・つなぎだけを足す形にした（`main.js`は約490行増えた。行数は2章C）。
* 【追加：2章】B＝キーだけでは当て直さない（19-02・19-03）、外枠を動かさずに押して離すと選択が外れるおそれと傾いたハンドルの四角（19-04）、ベクターエディタに残る知らせ（19-05・19-06）、まれな場合（読み込み中に落としたキャラクターファイル・「残りも同じにする」の✓・ダブルクリック後に切り替えが断られる）。C＝パーツの押し方の違い（19-03。ベクターエディタをそろえるかは未決定）、エンジンの`CanvasCache`の条件の写し（19-07）、性能（絵の控えの通知ごとの描き直し・印の再計算・プロジェクトのzipの2回読み）、掃除の候補（変換の式・閾値3px・重なり順の操作名・知らせの文の写し、`CanvasStorage.js`の先頭の「IndexedDBを呼ぶのは…だけ」）、大きいファイルの行数。3章＝`ICONS.md`の`list-export`・`list-delete`の「出る所」（19-05）。
* 【更新】2章B「開いたパスの塗り」の連絡票の項を、19-07の連絡票2通（キャラクターファイル・版8）の送付の確認の項に置き換えた（文面は`_log/res/closed/261218_0958_RES_Phase19-07_Engine_Round_Trip.md`の末尾）。1章の画面の構成（モードのボタン）・キャラクターエディタの段・版・数・開発資料の字数。
* 【破棄：決めた仕様】角度の欄は今の角度（時計回りが正）でベクターエディタと向きが逆、倍率は比で保存、パーツのキーを足しても形式の版を上げない、`Ctrl`＋`D`・`Alt`の複製は元のすぐ手前、範囲選択は切り抜きで見えていない所でも当たる、複数のタブの整合は扱わない（キャンバスと同じ）、`Shift`を押したフォルダのドロップの中のキャラクターファイルはキャラクターとして読む（19-06のテストプレイでこの読み方のまま了承）、同じ名前・他のプロジェクトのキャンバスのパーツ・外枠の大きさ0の扱い（19-05）。いずれもREQ・DIRのメモかソースのJSDocにある。
* 【破棄：作業の記録】各タスクで判断した点・REQに無く計画で決めたこと（19-01）・【関係する範囲】の外で読んだ物・前提の確かめ・途中のタスクの状態・目視確認の頼み（テストプレイで確かめ済み）・連絡票の例の取り直し方（2章Bの項に1文で残した）。今の事実はソースの先頭とJSDocにある。
* 資料の整合：各サブフェイズの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映し、通しの監査を通った（7本の「開発資料の更新予定」が反映済みであることを確かめた）。クローズでは通して読み、経緯の語（Phase番号・REQ/RES参照など）が無いことを確かめた（直した所なし）。クローズでの調査は行っていない。25,103字（前のクローズの20,061字の1.25倍）。`node --test` 7880件合格、`node tools/check-rules.js` 違反0件。
* 【マイルストーン】P19を完了にし、P19の方針メモの節を消した。DIR 2章と各サブフェイズのメモの入れなかったものをアイデアメモへ、アニメーションのファイルの分け方の案（2026-12-17の相談。記憶のメモにだけあった）をアニメーションエディタモードの節へ移し、「動きのデータは組み立て用のJS側に足す」の行を直した。
* 【片付け】Phase 19のREQ 7本・RES 7本・DIR 1本と、Interrupt「資料の片付け」のREQ・RES（`261217_1016`・`261217_1030`）を`closed/`へ移した。
* 【移動：前の4章の記録】移した時点の文。
  * **キャラクターエディタの前のInterrupt（2回目）（2026-12-17）**：Phase 18クローズ後のInterruptのRES 13本（`261212_2058`〜`261216_2051`。持ち越しは各Interruptの完了時に2章へ記録済み）・まとめてクローズするInterruptのRES（`261217_0932`）と`COWORK_STATUS.md`の2章を棚卸し。仕分けは発注者が承認（2026-12-17）。解消：残っていたコメントの直し（15か所とテスト題名2か所）、`MenuBar.js`の責務定義の行数（今は3行）、オプションバーの幅の見積もり（実測済み）。今の事実に直したもの：選択に足す・外すのキー（`Ctrl`→`Shift`。2章B・C）、`InputTracker.js`（4223行）・`main.js`（1771行）・`CanvasPalette.js`（1516行）の行数、資料の行末、チェックボックスの有無、テストの名前の版（7→8）、一覧のアイコンも差し替えられること。3か所にあった「絵を置いていない分の404」は1つにまとめた。2章に足したもの：C＝`FocusKeyYieldRules.js`のコメントの食い違い（入力欄の項）。破棄：決めたとおりの仕様か作業の記録の7件（理由はCLOSED）。2章に残したもの：エンジンへの連絡票（書き出し形式の版8）が未送付・エンジンでの表示が未確認（2章B「開いたパスの塗り」）。右の一覧の未決定の案2つ（行のボタンを出す行・右の列の幅）は`PROJECT_MILESTONE.md`にある。資料の整合は、各Interruptの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映済みで、クローズでは通して読み、矢印のアイコンの色の説明（今の絵と違っていた）を直した。開発資料 20,061 字（Phase 18クローズ時の18,547字の1.08倍。カーソル・一覧のアイコン・今働くツールの責務の持ち主の行が増えた分）。REQ・RESの14組は`closed/`へ移した。詳細はCLOSEDの同じ名前の章。
  * 資料の片付け（2026-12-17）の後の字数：`COWORK_STATUS.md` 12,945字・`PROJECT_MILESTONE.md` 11,812字・`PROJECT_ARCHITECTURE.md` 20,061字。次のクローズで比べる。

### Phase 20「キャラクターのアンカー」フェイズ大番号クローズ（クローズ作業：2026-12-22）
* 棚卸しの対象：Phase 20のRES 3本（`261221_1453`〔20-01〕・`261221_1848`〔20-02〕・`261221_2311`〔20-03〕）と、3つの実装セッションの完了報告の持ち越し・設計への申し送り、`COWORK_STATUS.md`の2章。テストプレイは全サブフェイズでOK。仕分けは発注者が承認（2026-12-22）。DIR `261221_1150`。前のクローズ以降のInterruptは無い（エンジンへの連絡票2通の送付と対応の確かめは、`COWORK_STATUS.md`の行の更新だけで済ませた）。
* 到達点：キャラクターエディタのアンカーのツール（`A`）で、選んでいたパーツ（無ければ原点）を親にしてアンカーを置く。親を動かす・回す・拡大縮小する・反転するとついてくる（反転では向きも鏡写し）。印・塗らない矢印・親への点線（`L`）で出し、パーツの一覧では親の行の直下に1段下げて並ぶ。選んで引く・矢印キー・矢印の先で回す・親のリンクの端で付け直す・欄で位置と角度・一覧で名前（重ならない）・複製・削除ができ、親のパーツを消すと原点の子として残る。キャラクターファイルの既定のexportの`anchors`に、名前ごとのキャラ全体の位置と角度（度）と、親と相対の値が入り、開き直すと同じアンカーに戻る（`draw`・`bounds`は変わらない。版は中身・ファイルとも1のまま）。テストは8173件。
* 【解消】アンカーを置いても`*`が付かない件と、ファイルで上書きするとアンカーが消える件（20-01の懸念。20-03で印の指紋にアンカーを入れ、読み込みでファイルのアンカーを作るようにした）。「親が今のパーツに無ければ原点の子」の判定が`CharacterAnchorRules`と`CharacterPartListRules`の2か所にあった件（20-01の申し送り。20-02タスク1で`findCharacterAnchorParentPart`に寄せた）。一覧の`getSelectedRowIds`がパーツとアンカーの識別子が重ならない前提の件（20-02の申し送り。20-03で読み込んだアンカーにも`createCharacterAnchorIdIssuer`で新しい識別子を振る。前提は`CharacterAnchorEditor`のJSDocにある）。前のクローズで2章Bに残したエンジンへの連絡票2通の送付の確認（Phase 20の前に対応済みを確かめて行を消した）。
* 【追加：2章】B＝アンカーが親の置いた点に重なると親のリンクの端が先に当たる（20-02）、親のリンクの端の`grab`のカーソルと、付け直しの間に離す先を強調しないこと（20-02）、一式のフォルダのドロップ・プロジェクトのzipの報告に捨てたアンカーの数が出ないこと（20-03）。C＝エンジンへの連絡票（`anchors`を読んでよいキーに足す。DIR 2章の決定でこのPhaseでは入れなかった）。
* 【更新】1章のキャラクターエディタの段（左のツールバーのアンカー`A`、アンカーの操作の1項、書き出しの`anchors`の1項、エンジンの約束に`anchors`がまだ無いこと）・テストの件数・完了の一覧・開発資料の字数。2章Cの大きいファイルの行数（`main.js` 2262→2339行・`CharacterInputTracker.js` 1058→1167行）。
* 【破棄：決めた仕様】版を上げない判断（新しいファイルを古いエディタで開くとアンカーだけが落ちる。`CHARACTER_FORMAT_VERSION`・`CHARACTER_MODULE_FORMAT_VERSION`のJSDoc）、2枚以上選んでいるときのアンカーのツールの親（選んでいるパーツの中でクリックした所に絵がある一番手前）、押した時点（`mousedown`）で置く（ダブルクリックでは2つ置かれる）、名前の前後の空白を除いてから確かめる・名前の知らせはアンカーの次の手順か開いているキャラの切り替えで消える・複製の名前の元が使えないときは`anchor`、親が今のパーツに無いアンカーを動かすときは親の識別子を残して原点の子として直す、アンカーを引く量にパーツの`resolvePartMoveDelta`を使う（JSDocに注記）、同じ名前のアンカーはファイルからは届かない（`JSON.parse`が後ろの1つにまとめる。テストで確かめた）、決まりに合わない・同じ名前のアンカーは書き出さない、値がオブジェクトでないアンカーは捨てて数える、アンカーのツールのボタンの絵は無く⚓の文字（絵を置いていないほかのボタンと同じ）。いずれもREQ・RESかソースのJSDocにある。
* 【破棄：作業の記録】【関係する範囲】の外で読んだ物、タスクごとの注意（途中のタスクの状態・目視の頼み。テストプレイで確かめ済み）、今のテストの期待の直し。今の事実はソースの先頭とJSDocにある。
* 資料の整合：各サブフェイズの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映し、通しの監査を通った（3本の「開発資料の更新予定」が反映済みであることを確かめた）。クローズでは通して読み、経緯の語（Phase番号・REQ/RES参照など）が無いことを確かめた（直した所なし）。クローズでの調査は行っていない。26,749字（前のクローズの25,103字の1.07倍）。`node --test` 8173件合格、`node tools/check-rules.js` 違反0件。
* 【マイルストーン】P20を完了にし、「キャラクターエディタに後で足すもの」のアンカーを移した1文を消した。各REQの【今回やらないこと】・DIR 2章の入れなかったもの（同時選択・範囲選択・パーツと一緒に選ぶ、一覧で引いて付け直す・並べ替え、目、`Alt`の複製、反転・拡大縮小、親を別のアンカーに、ベクターエディタのキャンバスに置く）をアイデアメモへ、動きでアンカーを動かすことをアニメーションエディタモードの節へ移した。
* 【片付け】Phase 20のREQ 3本・RES 3本・DIR 1本を`closed/`へ移した。
* 【移動：前の4章の記録】移した時点の文。
  * **Phase 19「キャラクターエディタ（組み立て）」（2026-12-18）**：Phase 19のRES 7本（`261217_1204`〔19-01〕・`261217_1423`〔19-02〕・`261217_1539`〔19-03〕・`261217_1851`〔19-04〕・`261217_2044`〔19-05〕・`261217_2241`〔19-06〕・`261218_0958`〔19-07〕。テストプレイはすべてOK）と`COWORK_STATUS.md`の2章を棚卸し。DIR `261217_1109`。仕分けは発注者が承認（2026-12-18）。解消：開いた線の塗りのエンジンでの表示（19-07で確かめた）、キャラクターファイルの取り出しの口（19-06で作った）、ホバーの線の太さ（19-04で直した）。2章に足したもの：B＝キャラクターエディタの残る小さな動き（キーだけでは当て直さない・外枠を動かさず押して離す・残る知らせ・まれな場合）、C＝パーツの押し方の違い・エンジンの条件の写し・性能（描き直し・印・zipの2回読み）・掃除の候補（式・閾値・操作名・知らせの文の写し、`CanvasStorage.js`の先頭のコメント）、3章＝`ICONS.md`の📤・🗑の行。今の事実に直したもの：大きいファイルの行数（`main.js`は2262行に増えた。キャラクターの2本を足した）、1章の画面の構成・キャラクターエディタ・版・数。2章に残したもの：エンジンへの連絡票2通の送付が未確認（版8の分は19-07の連絡票に同梱）。破棄：各タスクの判断・範囲の外で読んだ物・目視の頼み・決めた仕様（理由はCLOSED）。マイルストーン：P19を完了にし、入れなかったものと、アニメーションのファイルの案（記憶のメモから）を移した。資料の整合：各サブフェイズの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映済みで、クローズでは通して読み、経緯の語が無いことを確かめた（直した所なし。クローズでの調査は行っていない）。開発資料 25,103 字（前のクローズの20,061字の1.25倍。キャラクターエディタの責務の持ち主の行が増えた分）。`node --test` 7880件合格、`node tools/check-rules.js` 違反0件。REQ・RESの7組と「資料の片付け」の1組、DIRを`closed/`へ移した。詳細はCLOSEDの同じ名前の章。
  * クローズの後の字数：`COWORK_STATUS.md` 16,208字（前の12,945字の1.25倍）・`PROJECT_MILESTONE.md` 9,561字（前の11,812字の0.81倍）・`PROJECT_ARCHITECTURE.md` 25,103字。次のクローズで比べる。

### Interrupt「アンカーのエンジンへの連絡票と確かめ」（完了日：2026-12-22。REQ `261222_1346`・RES `261222_1355`）
* 【解消：2章C「エンジンへの連絡票（キャラクターのアンカー）」】連絡票（文面はRESの末尾）を受けて、エンジン側のコミット`7bdc412`で、`oz/ENGINE_API.md` 23章「組み立て用のJS」の読んでよいキーに、`anchors`の各アンカーの`x`・`y`・`angle`が足された（`parent`・`localX`・`localY`・`localAngle`は読まない）。
* エンジンの画面での確かめは行っていない。手順と確かめ用のコードをRESの末尾に作り、最初にゲームで使うときに確かめることにした（2026-12-22 発注者の判断）。
* 本アプリのソース・テスト・開発資料は変えていない。持ち越しは、`COWORK_STATUS.md` 2章Bの「アンカーのエンジンの画面での確かめ」。

### Interrupt「`.ozve.json`の受け入れをやめる」（完了日：2026-12-22。REQ `261222_1836`・RES `261222_1841`）
* 発注者の決定：`.ozve.json`は手元に1つも残っておらず、エディタも書き出さないので、受け入れをやめる。AIにはスプライトのJSの形（`source`は無くてよい）で書かせる。検査コマンドは名前もそのまま残す。
* 作業データのJSONは名前によらず読み込み不可。落とすと「読めなかったファイル」に出て、フォルダの中では黙って読み飛ばす。`source`の無いJSの読み込み・`source`の形・ブラウザ内の保存は変えていない。
* テストプレイは7項目とも問題なし（発注者、2026-12-22）。テストは8173件→8161件（減ったのは主に、消した資料の例のテスト15件）。持ち越しは、`COWORK_STATUS.md` 2章の「テストを触るときの注意」の題名1件。

### Phase 21「エディタごとの分け直し」フェイズ大番号クローズ（クローズ作業：2026-12-23）
* 棚卸しの対象：Phase 21のRES 3本（`261222_1944`〔21-01〕・`261222_2128`〔21-02〕・`261222_2343`〔21-03〕）と`COWORK_STATUS.md`の2章。テストプレイは全サブフェイズでOK。仕分けは発注者が承認（2026-12-23）。DIR `261222_1918`。
* 到達点：`js/`・`test/`を、共通（`common/`）・ベクターエディタ（`vector/`）・キャラクターエディタ（`character/`）に分けた。エディタどうしの import と、共通からエディタへの import は`node tools/check-rules.js`が違反にする。`main.js`は共通の部品の生成・エディタをまたぐつなぎ・起動の順だけを持ち、エディタごとの組み立ては`VectorEditorSetup.js`・`CharacterEditorSetup.js`にある。エディタを足す手順は`js/common/core/EditorModeRules.js`の`EDITOR_MODE`のJSDoc。機能・画面・保存・書き出しの形と版は変えていない（書き出したJSの説明のコメントのパス2か所だけが変わる）。テストは8161件→8167件。
* 【解消】2章C「`main.js`の配線の切り出し」（21-02。2339行→355行）。事実と違うコメント6か所（21-02で見つけ、21-03で直した）。開発資料1章の、注入で組み立てる決まりの置き場所（21-01の監査の指摘。21-02で`main.js`の行へ移した）。
* 【追加：2章】B＝エンジンへの連絡票とスキル`ozve-drawing`の直し（クローズの時点でどちらも古いパスのまま）。C＝型参照の向きの検査がゆるいこと（21-02・21-03）、組み立てのファイルの順の制約、掃除の候補2件（`ShapeExtentReader`の生成が2か所〔21-02〕、`StyleEyedropper`の呼び出し元の一覧〔21-03〕）。
* 【解消：クローズの後】エンジンへの連絡票（2026-12-23）：エンジンの`oz/ENGINE_API.md` 23章のパス3つが今の置き場所に直ったことを確かめた（エンジンのコミット`16e1e68`）。バトリティアとFANQの写しは古いパスのままで、次にエンジンを写し直すときに直る。
* 【解消：クローズの後】スキル`ozve-drawing`の`SKILL.md`の8行目のパスを、今の置き場所に直した（2026-12-23。発注者の指示でリード設計が直した）。
* 【更新】`COWORK_STATUS.md`のパスを今の置き場所へ、大きいファイルの行数、テストの件数、完了の一覧、開発資料の字数。REQのテンプレート3本（`ImpretonPlanMake`・`Survey_PlanMake`・`Survey_Interrupt`）の例のパス。
* 【破棄：作業の記録】タスクごとの目視の頼み（テストプレイで確かめ済み）、途中のタスクの状態と行番号の読み替え、読んだ範囲、REQと実際の行数・か所数の違い、REQに無い変更（発注者が認めた）、コミット時の行末の警告。
* 【破棄：ソース・開発資料に書いてある】部品を作る順・購読の登録の順（組み立てのファイルの先頭の「守る順」）、ファイルの種類・メニューの照会・一覧に求める口を足すときの書き足し先（`FileKindReader`・`VectorMenuItemSource`・`RowDragPanel`）、エディタを足す手順。`main.js`を名指しするコメントのうち残したもの（事実と違わない。21-02のタスク11〜13）。書き出し済みの`asset/sprite/tool-*.js`のコメントの古いパス（書き直さない決まり）。
* 資料の整合：各サブフェイズの「開発資料の更新予定」は反映済み。クローズでは通して読み、1章「表で照らせない、判断の要る向き」の最初の項目に、エディタから共通へまたぐ向きにも当たることを足した（21-01の監査の指摘の残り）。クローズでの調査は行っていない。`node --test` 8167件合格、`node tools/check-rules.js` 違反0件。
* 【マイルストーン】P21を完了にした。DIR 2章のやらないことは、`COWORK_STATUS.md` 2章Cとマイルストーンに前からあるので、移したものは無い。
* 【片付け】Phase 21のREQ 3本・RES 3本・DIR 1本と、前のクローズの後のInterrupt 2組（`261222_1346`／`261222_1355`・`261222_1836`／`261222_1841`）を`closed/`へ移した。
* 【移動：前の4章の記録】移した時点の文。
  * **Phase 20「キャラクターのアンカー」（2026-12-22）**：Phase 20のRES 3本（`261221_1453`〔20-01〕・`261221_1848`〔20-02〕・`261221_2311`〔20-03〕。テストプレイはすべてOK）と実装セッションの完了報告の持ち越し、`COWORK_STATUS.md`の2章を棚卸し。DIR `261221_1150`。仕分けは発注者が承認（2026-12-22）。解消：`*`が付かない・上書きでアンカーが消える（20-03で直した）、親が無いときの判定が2か所（20-02で`findCharacterAnchorParentPart`へ寄せた）、一覧の識別子の重なりの前提（20-03で読み込んだアンカーにも新しい識別子を振る）。前のクローズで2章Bに残したエンジンへの連絡票2通の送付の確認は、このPhaseの前に対応済みを確かめて消した。2章に足したもの：B＝アンカーの残る小さな動き（印と親のリンクの端が重なるとき・つかむカーソルの形と離す先の強調が無いこと・ドロップとzipの報告に捨てたアンカーの数が出ない）、C＝エンジンへの連絡票（`anchors`）。今の事実に直したもの：1章のキャラクターエディタ（アンカー・書き出しの`anchors`）・テストの件数・完了の一覧、2章Cの大きいファイルの行数（`main.js` 2339行・`CharacterInputTracker.js` 1167行）。破棄：決めた仕様（版を上げない・2枚以上選んでいるときの親・押した時点で置く・名前と複製の細部・同じ名前はファイルからは数えられない・書かない名前・値が壊れたアンカー・ボタンの絵が無い）と作業の記録（理由はCLOSED）。マイルストーン：P20を完了にし、入れなかったものをアイデアメモへ、動きでアンカーを動かすことをアニメーションエディタモードの節へ移した。資料の整合：各サブフェイズの最終タスクで`PROJECT_ARCHITECTURE.md`へ反映済みで、クローズでは通して読み、経緯の語が無いことを確かめた（直した所なし。クローズでの調査は行っていない）。開発資料 26,749 字（前のクローズの25,103字の1.07倍。アンカーの責務の持ち主の行が増えた分）。`node --test` 8173件合格、`node tools/check-rules.js` 違反0件。REQ・RESの3組とDIRを`closed/`へ移した。詳細はCLOSEDの同じ名前の章。
  * クローズの後の字数：`COWORK_STATUS.md` 17,245字（前の16,208字の1.06倍）・`PROJECT_MILESTONE.md` 9,575字（前の9,561字の1.00倍）・`PROJECT_ARCHITECTURE.md` 26,749字。次のクローズで比べる。

### Interrupt「型参照の向きの検査を締める」（完了日：2026-12-23。REQ `261223_2012`・RES `261223_2019`）
* 【解消：2章C「型参照の向きの検査がゆるい」】原因は、`import-rules`の表の組み立てのファイルの4行が、出元をフォルダと`出元だけ:`で書いていたこと（型参照には`出元だけ:`を当てないので、フォルダの中の全ファイルの型参照が通っていた）。出元を`js/vector/VectorEditorSetup.js`・`js/character/CharacterEditorSetup.js`のファイルで書く形に変えた。`tools/check-rules.js`（`isImportAllowed`）は変えていない。
* 開発資料1章の「型参照の向きは目で見る」の項目を消し、`EDITOR_MODE`のJSDocの手順10を合わせた。`js/`の変更はコメントだけ。実行時の import の判定は変わらない。フォルダの向きが合っていれば、`出元だけ:`に無いファイルからの型参照は今までどおり通す。
* 向きの違う型参照を写しに6件足すと6件とも違反になる（前は1件だけ）。`node --test` 8167件合格、`node tools/check-rules.js` 違反0件。両方のエディタが開くことを発注者が確かめた。持ち越しなし。

### Phase 22「サウンドの再生」フェイズ大番号クローズ（クローズ作業：2026-12-24）
* 棚卸しの対象：Phase 22のRES 2本（`261223_2336`〔22-01〕・`261224_0138`〔22-02〕）、DIR `261223_2248`のメモ、`COWORK_STATUS.md`の2章。22-01のテストプレイはOK（2026-12-24）。22-02は、発注者の指示（2026-12-24）でテストプレイを待たずに進め、発注者の確認は未実施。
* 承認の扱い：発注者の指示の原文は「すまん、この後なんだが、クローズ終了まで完全に自動で進めておいてほしい。承認は全て自動でOK。質問がある場合は、推奨で対応。今からでも出来る？」。仕分けは現場設計AIの推奨で決めた。発注者が個別に承認したものではない。
* 到達点：3つ目のモード「サウンド」（`js/sound/`）。`.chip.json`・mp3・wavをプロジェクトに読み込んで別のデータベースに残し、音のエンジン（`oz/`。0.4.2）で1回鳴らす・ループで流す・つなぎ目を聞く・止める・音量を変える。`.chip.json`の種類と誤りの理由は`Assets.chipInfo`で調べて出す。モードのボタンは一覧を開く形になり、画面の出し分けは`body`の`data-editor-mode`になった。作業データ・書き出し・キャラクターの形と版は変えていない。テストは8167件→8394件。
* 【追加：2章B】22-02の発注者の確認が未実施（10項目）と、計画でAIが決めた動き。残る小さな動き（保存先を開けないことが出ない・音の記録だけ消せなかった知らせの出る所・全消去の文のzipの案内・別のタブの差し替え・中身が文字列だけの`.chip.json`）。
* 【追加：2章C】壊れた mp3・wav（エンジンの対応待ち）、音量の範囲を変えるとき、掃除の候補（事実と違うコメント3か所・localStorageの保存先の一覧の二重・みなしの規則の重なり。`CanvasStorage.js`の先頭のコメントの行に`SoundStorage`を足した）。3章の`ICONS.md`の行に、音の一覧の行を足した。
* 【DIRがクローズに回した2件】音の保存先を開けないことと、音の記録だけ消せなかった知らせの出し場所は、コードの変更になるのでクローズでは直さず、1つのInterruptの候補として2章Bに残した。
* 【更新】1章の画面の構成・キャラクターエディタ・サウンド（新しい段）・版と数・完了の一覧（音のエンジンの導入を含む）、大きいファイルの行数、開発資料の字数。
* 【破棄：決めた仕様】読む順の細部・同じ名前の最初の1つが空のとき・拡張子だけの名前（22-01の計画で決めた読み方。テストプレイ済み）、読み込みの進み具合を出さない、音だけのフォルダをほかのモードで落としても知らせない、`↑`・`↓`では中央の長い覚え書きを送れない、中身を取り出せなかったときは前の音が止まったままになる、読み出せなかった知らせはその音を選んでいる間だけ出る、鳴らす要求は後から始まった読み込み・削除の間も続く、2つの曲を交互に鳴らすとそのたびにロードし直す（エンジンに置く音は1つだけ）、音量は整数だけ、プロジェクトの一覧（▾）を開いていても`Space`は鳴らす、欄にフォーカスがある間は欄の操作になる。いずれもRESかソースのJSDocにある。
* 【破棄：ソースに書いてある】出し分けのルールの足し方（`index.html`の「モードごとの出し分け」の直前）、報告の型・種類の札の表の二重（`SoundImportReport`・`SOUND_EXTENSIONS`・`KIND_LABELS`のJSDoc）、`SoundPlayer`・`SoundLoader`・`SoundChipInspector`の呼び方の注意、`js/`の外のフォルダを足すときの一覧のコマンド（開発資料3章）。
* 【破棄：作業の記録】範囲の外で読んだ物、タスクどうしのつなぎの注意、途中のタスクの状態、22-01の目視の頼み（テストプレイで確かめ済み）、幅の見積もり。22-02の目視の頼みは、2章Bの10項目に含まれる。
* 資料の整合：2本のRESの「開発資料の更新予定」は反映済み。クローズでは通して読み、書かれたパス146個がすべてあること、経緯の語が無いことを確かめた（直した所なし。クローズでの調査は行っていない）。`node --test` 8394件合格、`node tools/check-rules.js` 違反0件。
* 【マイルストーン】P22を完了にし、入れなかったものをアイデアメモへ移した。アニメーションエディタモードの節の、音の前提の行を今の形に直した。
* 【片付け】Phase 22のREQ 2本・RES 2本・DIR 1本と、前のクローズの後のInterrupt 1組（`261223_2012`／`261223_2019`）を`closed/`へ移した。
* 【移動：前の4章の記録】移した時点の文。
  * **Phase 21「エディタごとの分け直し」（2026-12-23）**：Phase 21のRES 3本（`261222_1944`〔21-01〕・`261222_2128`〔21-02〕・`261222_2343`〔21-03〕。テストプレイはすべてOK）と`COWORK_STATUS.md`の2章を棚卸し。DIR `261222_1918`。仕分けは発注者が承認（2026-12-23）。
    * 解消：`main.js`の配線の切り出し（2339行→355行）、事実と違うコメント6か所。2章に足したもの：B＝エンジンへの連絡票とスキルの直し（発注者の対応待ち）、C＝型参照の向きの検査がゆるいこと・組み立てのファイルの順の制約・掃除の候補2件。直したもの：本ファイルとREQのテンプレート3本の古いパス、大きいファイルの行数、テストの件数。破棄の理由はCLOSED。
    * 資料の整合：各サブフェイズの最終タスクで反映済み。クローズでは通して読み、1章の1文を読み取りやすく直した（調査は行っていない）。`node --test` 8167件合格、`node tools/check-rules.js` 違反0件。
  * クローズの後の字数：`COWORK_STATUS.md` 18,293字（前の17,245字の1.06倍）・`PROJECT_MILESTONE.md` 11,309字（前の9,575字の1.18倍）・開発資料 31,456字（前の26,749字の1.18倍。フォルダの分けで表の行とパスが長くなった分）。次のクローズで比べる。

### Interrupt「サウンドの知らせを出す場所の直し」（完了日：2026-12-24。REQ `261224_1240`・RES `261224_1240`）
* 【解消：2章B「Phase22（サウンド）の残る小さな動き」の上の2つ】音の保存先を開けないとき（キャンバスの保存先が使えないとき・全消去に失敗した後も同じ）は、サウンドの右のパネルの`#sound-issue-notice`に文が出る。プロジェクトは消せて中の音の記録だけ消せなかったときは、サウンドのパネルに加えて、ベクターエディタの右のパネル（`#canvas-file-notice`）にも同じ文が出る（`CanvasFileOperations.reportProjectSoundsDeleteFailed`）。
* 変えていないもの：残った音の記録は一番目のプロジェクトに現れる。音の鳴らし方・保存の形式・`oz/`・全消去の文のzipの案内・別のタブで差し替えた音の知らせ。
* 2つの問題の起こし方：シークレットウィンドウのコンソールで`indexedDB.open('oz-vector-editor-sounds', 2)`を実行する。再読み込みせずにプロジェクトを消すと記録だけが残り、再読み込みすると保存先を開けない。普段のウィンドウで実行すると、保存した音を開けなくなる。
* `node --test` 8398件合格、`node tools/check-rules.js` 違反0件。テストプレイはOK。持ち越しは、2章Cの掃除の候補に足したコメント1か所。
