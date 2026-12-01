# 行き先の表：`10_ShapeFactory.md`
* 元の資料：`./_doc/arch/10_ShapeFactory.md`
* 表が覆う行の範囲：1〜10行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`10-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 10-001 | 1「ShapeFactory.js」 | ShapeFactory.js は図形種別一覧の正本（対応表）と、種別に応じた生成・図形データからの復元の振り分けを担う Factory で、core/ で図形種別の対応づけを許容する唯一の例外。対応づけは表引きのみ・状態を持たない | 消す:ソース | `js/core/ShapeFactory.js` 先頭の責務定義・`js/core/ShapeFactory.js` `ShapeFactory` クラスのJSDoc |  |  |
| 10-002 | 2「公開」 | 公開は静的メソッド create・fromJSON・getTypeLabel と export SHAPE_TYPES | 消す:ソース | `js/core/ShapeFactory.js` `ShapeFactory`（コード）・`js/core/ShapeFactory.js` `SHAPE_TYPES`（コード） |  |  |
| 10-003 | 2「（Phase 11-01）」 | getTypeLabel を足したPhase番号 | 消す:経緯 |  |  |  |
| 10-004 | 2「`create`・`fromJSON`は不正な入力で」 | create・fromJSON は不正な入力で Error を throw し、try/catch を持たない（図形単位の捕捉は DocumentSerializer の1箇所のみ） | 消す:ソース | `js/core/ShapeFactory.js` `ShapeFactory.create`・`js/core/ShapeFactory.js` `ShapeFactory.fromJSON` のJSDoc（@throws・「例外を捕捉しない」） |  |  |
| 10-005 | 3「種類の呼び名（Phase 11-01）」 | 種類の呼び名を足したPhase番号 | 消す:経緯 |  |  |  |
| 10-006 | 3「`SHAPE_REGISTRY`の各エントリは項目`label`」 | SHAPE_REGISTRY の各エントリは label を持ち（line＝直線・curve＝曲線・arc＝弧・rect＝矩形・circle＝円・path＝パス）、getTypeLabel(type) が表引きで返す。未知の type は例外にせず「図形」を返す（防御） | 消す:ソース | `js/core/ShapeFactory.js` `ShapeRegistryEntry`（label）・`js/core/ShapeFactory.js` `ShapeFactory.getTypeLabel` のJSDoc | PROJECT_ARCHITECTURE.md:399 |  |
| 10-007 | 3「呼び出し元は`core/ItemAttributeRules`のみ」 | getTypeLabel の呼び出し元は core/ItemAttributeRules のみ（フォルダの呼び名は ItemAttributeRules が持つ） | 消す:ソース | `js/core/ItemAttributeRules.js` の `ShapeFactory.getTypeLabel` の呼び出し・`GROUP_LABEL`（コード） |  |  |
| 10-008 | 3「名前は図形データの`type`で決まるため」 | 名前は図形データの type で決まるため、曲線のツールで点を2つだけ打って終えた線（type は line）は「直線 n」になる（curve の create が path を返す件とは別） | 移す:JSDoc | `js/core/ItemAttributeRules.js` `labelOf` のJSDoc（自動の名前が type で決まることと、曲線のツールで点2つの線が「直線 n」になることを足す） |  |  |
| 10-009 | 4「`SHAPE_REGISTRY`が唯一の正本で」 | 種別一覧の正本は SHAPE_REGISTRY で、SHAPE_TYPES はこれから導出する。他モジュールは種別一覧を自前で列挙しない | 残す:2章 | `js/core/ShapeFactory.js` `SHAPE_REGISTRY` |  |  |
| 10-010 | 4「`ToolRules`が`SHAPE_TYPES`から`TOOL_IDS`を導出し」 | ToolRules が SHAPE_TYPES から TOOL_IDS を導出し、ToolPalette は main.js から受け取る | 消す:ソース | `js/core/ToolRules.js` `TOOL_IDS` のJSDoc・`js/main.js` の `new ToolPalette(…, TOOL_IDS, …)`（コード） |  |  |
| 10-011 | 4「対応関係は`circle`/`arc`→`Ellipse`」 | 対応関係は circle/arc→Ellipse、path→Path、その他は同名の図形クラス（fromJSON の振り分け）。curve の create だけは Path を作る | 消す:ソース | `js/core/ShapeFactory.js` `SHAPE_REGISTRY`（コード） |  |  |
| 10-012 | 5「読めるが作れない種別」 | SHAPE_REGISTRY の create を null にした読めるが作れない種別（現在は path のみ）。SHAPE_TYPES は create が null でないエントリだけから導出する。create へ渡すと未知の種別と同じ Error。fromJSON は振り分ける。表は1つのまま | 消す:ソース | `js/core/ShapeFactory.js` `ShapeRegistryEntry`（create）・`js/core/ShapeFactory.js` `SHAPE_TYPES` のJSDoc・`js/core/ShapeFactory.js` `ShapeFactory.create` のJSDoc（@throws） |  |  |
| 10-013 | 6「直線とパスの作り分けはここに無い」 | 直線・曲線のツールで線を続けて引くときの「点2つは Line・3つ以上は Path」の作り分けは shapes/PathJoinRules の非公開 buildLineOrPath の唯一の箇所で、ShapeFactory には無い | 消す:ソース | `js/shapes/PathJoinRules.js` `buildLineOrPath` のJSDoc（「直線とパスの作り分けの唯一の箇所」） |  |  |
| 10-014 | 7「（Phase 09-01a）：曲線のツール」 | curve の create が曲線のパスを返すことにしたPhase番号 | 消す:経緯 |  |  |  |
| 10-015 | 7「曲線のツール（`curve`）の作成途中の図形として」 | curve の create は頂点2つ・開いた・区間1つ（smooth）の Path を作る。戻り値の type は path で、create(type) の type と戻り値の type は curve では一致しない。今の曲線（Curve）は fromJSON でのみ作られる | 消す:ソース | `js/core/ShapeFactory.js` `ShapeRegistryEntry`（create）・`js/core/ShapeFactory.js` `SHAPE_REGISTRY` のJSDoc |  |  |
| 10-016 | 7「戻り値は`VectorModel.startDraft`が」 | 戻り値は VectorModel.startDraft が作成途中の図形として持ち、その type を PathJoinRules.isDrawnLineShape が読むので、曲線のツールも線を続けて引く流れを通る | 消す:ソース | `js/shapes/PathJoinRules.js` `isDrawnLineShape` のJSDoc・`js/core/VectorModel.js` `VectorModel.startDraft` のJSDoc |  |  |
| 10-017 | 7「`SHAPE_TYPES`・並び・左のツールバーのボタン」 | SHAPE_TYPES・並び・左のツールバーのボタン・数字キーは変わらないという過去との比較 | 消す:経緯 |  |  |  |
| 10-018 | 7「置き場所の理由」 | create の置き場所の理由：ShapeFactory.create の js/ 内の呼び出し元は VectorModel.startDraft だけで、ツールと作成途中の図形の対応づけを core/ で唯一許された対応表に閉じ、VectorModel・InputTracker に図形種別の比較や配線を足さずに済ませる。足す区間の種類は作成途中のパスの区間が持つ | 移す:JSDoc | `js/core/ShapeFactory.js` `SHAPE_REGISTRY`（curve の create を Path にした置き場所の理由を足す） |  |  |
| 10-019 | 7「importは`SEGMENT_KIND_SMOOTH`」 | import に SEGMENT_KIND_SMOOTH を足したという記録 | 消す:経緯 |  |  |  |
| 10-020 | 8「**並び順**」 | 対応表の並び（create が null でないエントリ。読み込み専用は末尾）は左のツールバーの図形のボタン順であり、数字キーの割り当て順（KeyboardShortcuts）・InputTracker の図形種別の初期値・VectorModel.startDraft の既定値（いずれも先頭要素）を決める | 消す:ソース | `js/core/ShapeFactory.js` `SHAPE_REGISTRY` のJSDoc・`js/core/KeyboardShortcuts.js` のJSDoc・`js/core/InputTracker.js` `currentShapeType` のJSDoc・`js/core/VectorModel.js` `VectorModel.startDraft`（`type = SHAPE_TYPES[0]`＝コード） |  |  |
| 10-021 | 8「並びを変える場合は`index.html`の左のツールバーの」 | 並びを変える場合は index.html の左のツールバーのボタン順と各ボタンの title（ショートカット併記）も手動で揃える | 移す:JSDoc | `js/core/ShapeFactory.js` `SHAPE_REGISTRY`（並びを変えるときに `index.html` のボタン順と title も揃える手順を足す） |  |  |
| 10-022 | 9「**依存の制約**」 | ShapeFactory は shapes/ のみを import し、core/ 内の他モジュールを import しない | 消す:ソース | `js/core/ShapeFactory.js` の import（コード） |  |  |
| 10-023 | 9「`InputTracker`・`KeyboardShortcuts`・`ToolRules`」 | InputTracker・KeyboardShortcuts・ToolRules・VectorModel・ItemAttributeRules・io/DocumentSerializer・main.js が ShapeFactory を import している | 消す:ソース | `js/core/InputTracker.js` ほか各 import 文（コード） |  |  |
| 10-024 | 9「逆向きのimportは循環import」 | 逆向きの import は循環 import となり、KeyboardShortcuts のモジュール最上位での SHAPE_TYPES 参照が未初期化で失敗し得る（理由） | 移す:先頭 | `js/core/ShapeFactory.js` |  |  |
| 10-025 | 9「`shapes/`も`ShapeFactory`・`core/`をimportしない」 | shapes/ も ShapeFactory・core/ を import しない（shapes/ から core/ への import が無い向き） | 残す:1章 |  |  |  |
| 10-026 | 10「**図形種別の追加手順**」 | 図形種別を足す手順：①図形クラスを shapes/ に追加（20メソッド契約）②SHAPE_REGISTRY へ1エントリ追加（label も決める）③index.html の左のツールバーに id="tool-<type>" のボタンを手で追加。③を忘れると起動時に ToolPalette の警告が出てその種別は左のツールバーから選べない（数字キーでは選べる）。TOOL_IDS は導出されるので ToolRules の変更は不要。読み込み専用の種別は③が不要 | 移す:先頭 | `js/core/ShapeFactory.js` |  |  |
