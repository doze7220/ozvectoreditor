# 行き先の表：`09_DragTracker.md`
* 元の資料：`./_doc/arch/09_DragTracker.md`
* 表が覆う行の範囲：1〜5行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`09-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 09-001 | 1「DragTracker.js」 | DragTracker.js は押下から解放までの1回のドラッグのライフサイクル（開始ボタン・閾値・window への capture 購読・blur 中断・終了直後の click 抑止）を担う | 消す:ソース | `js/core/DragTracker.js` 先頭の責務定義 |  |  |
| 09-002 | 2「公開メソッド」 | 公開メソッドは begin・isActive・hasMoved・cancel・consumeSuppressedClick・clearSuppressedClick | 消す:ソース | `js/core/DragTracker.js` `DragTracker`（コード） |  |  |
| 09-003 | 3「Phase 10-01。省ける引数」 | cancel の引数 suppressClick を足したPhase番号と、従来どおり・Phase 11-03 などの経緯の語 | 消す:経緯 |  |  |  |
| 09-004 | 3「セッションが無ければ何もしない」 | cancel：セッションが無ければ何もしない。suppressClick が真で左ボタンのセッションなら click 抑止フラグを下ろさずに立てる（式は suppressClick && button === 0）。省いたとき・左以外は下ろす。click が来なかった残りは次の押下の clearSuppressedClick() で消える | 消す:ソース | `js/core/DragTracker.js` `DragTracker.cancel` のJSDoc・コード（`suppressClick && button === 0`） |  |  |
| 09-005 | 3「呼び出し元は`InputTracker.cancelDraftOrClearSelection`」 | cancel({ suppressClick: true }) の呼び出し元は InputTracker.cancelDraftOrClearSelection の(1)と wiring/ItemListRowDrag.cancel。#handleWindowBlur は引数なしの cancel() | 消す:ソース | `js/core/InputTracker.js` `InputTracker.cancelDraftOrClearSelection`・`js/wiring/ItemListRowDrag.js` `ItemListRowDrag.cancel` の呼び出し（コード）、`js/core/DragTracker.js` `DragTracker` の `#handleWindowBlur` のJSDoc |  |  |
| 09-006 | 3「引数なしの`cancel()`のまま」 | #handleWindowBlur は引数なしの cancel() のままという過去との比較 | 消す:経緯 |  |  |  |
| 09-007 | 3「`window`購読に依存するためテストは置かない」 | DragTracker は window 購読に依存するため自動テストを置かない | 移す:JSDoc | `js/core/DragTracker.js` `DragTracker`（クラスのJSDocに、テストを置かない理由を足す） |  |  |
| 09-008 | 4「知らないこと」 | DragTracker はドラッグの意味（パン・範囲選択など）を知らず、InputTracker・VectorModel・ViewTransform・canvas を import/参照しない | 消す:ソース | `js/core/DragTracker.js` 先頭の責務定義・`js/core/DragTracker.js` `DragTracker` クラスのJSDoc |  |  |
| 09-009 | 4「依存方向は`InputTracker`→`DragTracker`と」 | 依存方向は InputTracker→DragTracker、wiring/ItemListRowDrag→DragTracker、wiring/SidePanelWiring→DragTracker の一方向。使う側は3つで、SidePanelWiring はクライアント座標・閾値0。クラスのJSDocは使う側を InputTracker と ItemListRowDrag の2つとしか書いていない | 移す:JSDoc | `js/core/DragTracker.js` `DragTracker`（クラスのJSDocの使う側に `SidePanelWiring` を足す） |  |  |
| 09-010 | 4「Phase 11-03）と`wiring/SidePanelWiring`→」 | 使う側を足したPhase番号（Phase 11-03・13-01）、コードは変えていない・JSDocの座標の説明を2つの形に直したという記録 | 消す:経緯 |  |  |  |
| 09-011 | 4「座標取得関数のみ注入される」 | 座標取得関数のみ注入される。InputTracker はキャンバス左上基準の getScreenCoordinate、ItemListRowDrag・SidePanelWiring はクライアント座標 | 消す:ソース | `js/core/DragTracker.js` `DragTracker` のコンストラクタのJSDoc・非公開フィールド `#getScreenPoint` のJSDoc、`js/wiring/SidePanelWiring.js` の `#dragTracker`（コード） |  |  |
| 09-012 | 4「`ItemListRowDrag`は閾値3px」 | ItemListRowDrag は閾値3px・suppressClick: whenMoved で使う | 消す:ソース | `js/wiring/ItemListRowDrag.js` の `DRAG_THRESHOLD_PX`・`begin` の呼び出し（コード） |  |  |
| 09-013 | 5「契約」 | 座標は注入された取得関数の返す座標で、1つのインスタンスの中は同じ座標系。threshold > 0 の初回 onMove の prevScreen は閾値超過直前の mousemove の位置で押下点とは限らない（累積移動量が必要なら押下時点の座標を自前で記憶する） | 消す:ソース | `js/core/DragTracker.js` `DragHandlers` のtypedef（`onMove`）・`js/core/DragTracker.js` `DragTracker` のコンストラクタのJSDoc |  |  |
