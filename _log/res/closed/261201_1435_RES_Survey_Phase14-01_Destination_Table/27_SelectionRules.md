# 行き先の表：`27_SelectionRules.md`
* 元の資料：`./_doc/arch/27_SelectionRules.md`
* 表が覆う行の範囲：1〜10行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`27-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 27-001 | 1「**SelectionRules.js**」 | SelectionRules.js は図形と頂点の両方の、クリック・範囲選択の次の選択の指示と、図形の選択の反転の結果を、状態を持たない関数として提供する。選択の反転は図形のみ | 消す:ソース | `js/core/SelectionRules.js` 先頭の責務定義（図形の選択の反転）・`invertSelection` のJSDoc（全図形のid） |  |  |
| 27-002 | 1「Phase 07-04で新設。頂点用の2つの関数は」 | SelectionRules.js を新設したPhase番号と、頂点用の2つの関数を追加したPhase番号 | 消す:経緯 |  |  |  |
| 27-003 | 2「**公開**」 | 公開は resolveClickSelection・resolveUserClickSelection・resolveMarqueeSelection・invertSelection（図形用）、resolveVertexClickSelection・resolveVertexMarqueeSelection（頂点用）と、typedef VertexSelectionChange（set は setSelectedVertices・clear は clearSelectedVertices・null は何もしない）・typedef SelectionChange（set は setSelectionByUser(ids)・clear は setSelectionByUser([])＝全解除・null は何もしない） | 消す:ソース | `js/core/SelectionRules.js` `SelectionChange`・`VertexSelectionChange` のJSDoc・各関数のJSDoc（`@typedef` の定義の場所＝コード） |  |  |
| 27-004 | 2「（Phase 11-03）・」 | resolveUserClickSelection を足したPhase番号 | 消す:経緯 |  |  |  |
| 27-005 | 2「頂点用。Phase 08-02b」 | 頂点用の関数と VertexSelectionChange を足したPhase番号 | 消す:経緯 |  |  |  |
| 27-006 | 2「Phase 11-03で受け渡し先を」 | 全解除の受け渡し先を setSelection／clearSelection から setSelectionByUser へ替えたPhase番号と変更の経緯 | 消す:経緯 |  |  |  |
| 27-007 | 3「**契約**」 | additive が偽のときのクリック（当たれば set([bodyId])・空白で選択があれば clear・なければ null）・範囲選択（0件でも set([])）、真のときのクリック（空白で null・選択中は外す・未選択は末尾へ追加）・範囲選択（未選択のものだけ足し重複しない・0件なら null）。置き換え（set）と全解除（clear）を区別して返す。invertSelection は allIds のうち選択中でないものを allIds の並びで返す。引数を書き換えず新しい配列を返す | 消す:ソース | `js/core/SelectionRules.js` `resolveClickSelection`・`resolveMarqueeSelection`・`invertSelection`・`SelectionChange` のJSDoc |  |  |
| 27-008 | 3「従来の`InputTracker`の`VectorModel`の呼び出し」 | additive 偽の結果は従来の InputTracker の VectorModel の呼び出し（回数と引数）と1対1で一致するという過去の形との比較 | 消す:経緯 |  |  |  |
| 27-009 | 3「`Ctrl`なしで従来と同じ」 | 置き換えと全解除を区別するのは、Ctrl なしで従来と同じ VectorModel の呼び出しを再現するためという過去の形との比較 | 消す:経緯 |  |  |  |
| 27-010 | 4「**`resolveUserClickSelection(」 | resolveUserClickSelection は、additive が偽で hitId が無ければ選択の有無によらず clear、それ以外は resolveClickSelection の結果を返す。何も選んでいないときの空いている所のクリックでも clear にして、描き込む先を外せるようにするため。Ctrl ありの空白は null、範囲選択（resolveMarqueeSelection）は Ctrl なしの0件で set([]) | 消す:ソース | `js/core/SelectionRules.js` `resolveUserClickSelection`・`resolveClickSelection`・`resolveMarqueeSelection` のJSDoc |  |  |
| 27-011 | 4「（Phase 11-03。利用者のクリック」 | resolveUserClickSelection を足したPhase番号 | 消す:経緯 |  |  |  |
| 27-012 | 4「（`resolveClickSelection`は既存のテストが」 | resolveClickSelection は既存のテストが空白＋選択なし＝null を確かめているため変えていないという経緯 | 消す:経緯 |  |  |  |
| 27-013 | 4「`InputTracker.handleClick`の3か所」 | InputTracker.handleClick の3か所（選択モード・頂点の選択の Ctrl あり／なし）が resolveUserClickSelection を呼ぶ | 消す:ソース | `js/core/InputTracker.js` `InputTracker.handleClick` のJSDoc・コード |  |  |
| 27-014 | 4「`Ctrl`ありの空白は`null`のまま」 | Ctrl ありの空白は null のまま、範囲選択は resolveMarqueeSelection のままという過去の形との比較 | 消す:経緯 |  |  |  |
| 27-015 | 5「**頂点用の契約**」 | 頂点は { shapeId, handle } の組で、同一性は図形の id とハンドル名の両方の一致（比較は1つの非公開関数に集約）。resolveVertexClickSelection と resolveVertexMarqueeSelection の additive 偽・真の結果。additive は Ctrl（⌘を含む）の真偽値として受け取るだけ。引数を書き換えず新しい配列を返す | 消す:ソース | `js/core/SelectionRules.js` `isSameVertex`・`resolveVertexClickSelection`・`resolveVertexMarqueeSelection` のJSDoc（additive の読み取りは `js/core/InputTracker.js` `hasCtrlModifier`） |  |  |
| 27-016 | 5「（Phase 08-02b）：頂点は」 | 頂点用の契約を足したPhase番号 | 消す:経緯 |  |  |  |
| 27-017 | 6「**読むもの・知らないこと**」 | 何も import せず、DOM・VectorModel・図形・修飾キーのイベントを知らない。Ctrl の読み取りは呼び出し側 | 消す:ソース | `js/core/SelectionRules.js` 先頭の責務定義（importなし・DOMなし）・`resolveClickSelection` の `additive` のJSDoc |  |  |
| 27-018 | 7「**使う側**」 | 使う側は core/InputTracker（handleClick が resolveUserClickSelection、#commitMarquee が resolveMarqueeSelection の結果を #applySelectionChange で model.setSelectionByUser へ渡す。頂点用は #applyVertexSelectionChange。Ctrl を見るのは click・範囲選択の終了のイベント）と main.js（performInvertSelection が invertSelection の結果を model.setSelection へ渡す） | 消す:ソース | `js/core/InputTracker.js` `handleClick`・`#commitMarquee`・`#applySelectionChange`・`#applyVertexSelectionChange` のJSDoc・`js/main.js` `performInvertSelection` のJSDoc |  |  |
| 27-019 | 7「Phase 11-02から`core/ListSelectionRules`」 | core/ListSelectionRules を使い始めたPhase番号 | 消す:経緯 |  |  |  |
| 27-020 | 7「`core/ListSelectionRules`（」 | core/ListSelectionRules が resolveClickSelection(selectedIds, hitId, true) の ids だけを使う（一覧の Ctrl＋クリック） | 消す:ソース | `js/core/ListSelectionRules.js` の import（コード）・`resolveListClickSelection` のJSDoc（`additive`：`resolveClickSelection(selectedIds, hitId, true)` の結果） |  |  |
| 27-021 | 8「**置き場所の理由**」 | SelectionRules を InputTracker と main.js の両方から使うために独立させた（PointHitRules は InputTracker だけ、ToolRules は main.js だけが使う）。規則を node --test で確かめるためでもある | 移す:先頭 | `js/core/SelectionRules.js`（先頭の責務定義に置き場所の理由は無い） |  |  |
| 27-022 | 8「`InputTracker`の再分離ではない」 | この独立は InputTracker の再分離ではないという過去との比較 | 消す:経緯 |  |  |  |
| 27-023 | 9「**注意**」 | resolveClickSelection の Ctrl なしの結果を変えると、クリック選択・範囲選択の動きが変わる（選択のない空白のクリックで clearSelection() を呼ばない点など）。テストで確かめる | 消す:ソース | `js/core/SelectionRules.js` `resolveClickSelection` のJSDoc・`test/core/SelectionRules.test.js`（`resolveClickSelection（Ctrlなし）`） |  |  |
| 27-024 | 10「**テスト**」 | SelectionRules のテストは test/core/SelectionRules.test.js にある | 消す:ソース | `test/core/SelectionRules.test.js` 先頭の責務定義 |  |  |
| 27-025 | 10「（45件。図形用の20件」 | テストの件数と内訳（45件・図形用20件・頂点用16件・Phase 11-03の9件）の記録 | 消す:経緯 |  |  |  |
| 27-026 | 10「`resolveUserClickSelection`の4件」 | resolveUserClickSelection のテスト4件（Ctrl なしの空白は選択あり・なしとも clear・Ctrl ありの空白は null・当たりありは resolveClickSelection と同じ・引数を変えない）と、規則と VectorModel の組み合わせ5件（空いている所のクリック・空の範囲選択・Ctrl＋クリックで最後の1つ・何も選んでいないときのクリックで描き込む先が無しになる） | 消す:ソース | `test/core/SelectionRules.test.js`（`resolveUserClickSelection`・`利用者の選ぶ・外す操作と描き込む先（規則＋VectorModel）` の describe） |  |  |
