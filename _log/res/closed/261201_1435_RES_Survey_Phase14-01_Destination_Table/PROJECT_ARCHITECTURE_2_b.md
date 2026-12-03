# PROJECT_ARCHITECTURE.md 本体2章（作業データ形式・作業データファイル・スプライト（書き出し形式））の行き先の表

* 元の資料: `./PROJECT_ARCHITECTURE.md`
* 表が覆う行の範囲: 419〜503行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A2-501 | 419「*   **作業データ形式**（キャンバス全体」 | 作業データ形式（キャンバス全体の版番号付きJSON表現）という概念。保存の形式・版・マイグレーションを1か所で持つ | 残す:2章 | `js/io/DocumentSerializer.js`（`DocumentSerializer`。書き出し形式は `js/io/SpriteSerializer.js`） | 15_io.md:5 |  |
| A2-502 | 419「`{ format: "oz-vector-editor"」 | 最上位`{format, version, shapes}`・`shapes`は描画順・図形の要素のキー（`...shape.toJSON()`＋name/visible/locked）・フォルダの要素のキー順（type,id,name,visible,locked,(collapsed),children）・入れ子・`children`は空でもよい・深さの制限なし | 消す:ソース | `js/io/DocumentSerializer.js` `DocumentData`（typedef）・`deserialize` | 15_io.md:5 |  |
| A2-503 | 419「`kind`は作業データに出ない」 | 作業データの要素に`kind`は出ない（図形は`type`で表す） | 移す:JSDoc | `js/io/DocumentSerializer.js` `DocumentData`（typedef） |  |  |
| A2-504 | 419「**版4（Phase 11-01）の要素は2種類**」 | Phase 11-01で版4にした（図形とフォルダの2種類の要素）という履歴 | 消す:経緯 |  |  |  |
| A2-505 | 419「**`collapsed`**（Phase 11-04a。」 | フォルダが閉じているときだけ`collapsed: true`を書き、開いているときはキー自体が無い。`#itemToElement`が閉じているときだけ書く | 消す:ソース | `js/io/DocumentSerializer.js` `DocumentSerializer.#itemToElement`・`DocumentData`（typedef） | 15_io.md:7 |  |
| A2-506 | 419「（既存の作業データ・テストの形を変えないため）」 | 開いているときにキーを書かない理由：既存の作業データ・テストの形を変えないため | 移す:JSDoc | `js/io/DocumentSerializer.js` `DocumentSerializer.#itemToElement` |  |  |
| A2-507 | 419「（Phase 11-04a。版4のまま足したキー）」 | Phase 11-04aで版4のまま足したキーという履歴 | 消す:経緯 |  |  |  |
| A2-508 | 419「読む側は要素の値のまま持って」 | 読み込み結果に`collapsed: undefined`のキーが残らない | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems`（JSDoc「true 以外ならキーを消す」・コードの`delete item.collapsed`。キーを消すので`undefined`のキーは残らない。読み込みで`resolveItems`を通すことは`js/io/DocumentSerializer.js` `DocumentSerializer.deserialize`（コード）） |  |  |
| A2-509 | 419「版1〜3のフォルダ」 | 版1〜3の`type: 'group'`の要素は未知の図形種別として読み飛ばされる | 消す:ソース | `js/io/DocumentSerializer.js` `migrateVersion3To4` | 15_io.md:7 |  |
| A2-690 | 419「今までどおり読み飛ばされる」 | 版1〜3のフォルダの読み飛ばしは今までどおりという過去の形との比較 | 消す:経緯 |  |  |  |
| A2-510 | 419「（`MIGRATIONS`は変えない）」 | 版1〜3のフォルダの扱いは今までどおりで`MIGRATIONS`は変えないという比較 | 消す:経緯 |  |  |  |
| A2-511 | 419「書き出したJSの`source`（`serialize`の戻り値」 | 書き出したJSの`source`は`collapsed`を含み得る | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteData`（typedef。`source`は折りたたみを含む）・`SpriteSerializer.serialize` | 15_io.md:31 |  |
| A2-716 | 419「`elements`・`bounds`は変わらない」 | `source`が`collapsed`を含み得ても`elements`・`bounds`は変わらないという過去の形との比較 | 消す:経緯 |  |  |  |
| A2-512 | 419「（`serialize`の戻り値。Phase 11-06aで書き出しから外し」 | Phase 11-06aで`source`を外しInterrupt 261129_1347で戻したという履歴 | 消す:経緯 |  |  |  |
| A2-513 | 419「**古いエディタ（Phase 11-04aより前の版4）**」 | Phase 11-04aより前のエディタは未知のキー`collapsed`を読まずに開き折りたたみが開いた状態になるという旧エディタの挙動 | 消す:経緯 |  |  |  |
| A2-514 | 420「変換は`io/DocumentSerializer.js`が担う」 | 作業データ形式との変換は`DocumentSerializer`が担う | 消す:ソース | `js/io/DocumentSerializer.js` 先頭の責務定義 |  |  |
| A2-515 | 421「保存対象は図形データと」 | 保存対象は図形データ・アイテムの名前・表示・ロック・フォルダの入れ子・折りたたみ（閉じているときだけ） | 消す:ソース | `js/io/DocumentSerializer.js` 先頭の責務定義・`DocumentSerializer`（クラスのJSDoc） | 15_io.md:5 |  |
| A2-516 | 421「選択集合・選んでいるフォルダ」 | 保存に含めないもの：選んでいるフォルダ・描き込む先・頂点の選択・吸い付きの表示・新しく描く図形のスタイル（直前に使った値）・表示の状態（アウトライン・背景・グリッド・左右のパネルの表示）・スナップの設定（ON/OFF・単位）。（選択集合・ホバー・作成中の図形・選択矩形・ビュー変換はクラスのJSDocに既にある） | 移す:JSDoc | `js/io/DocumentSerializer.js` `DocumentSerializer`（クラスのJSDoc） |  |  |
| A2-517 | 421「（閉じているときだけ。Phase 11-04a）」 | Phase 11-04a・Phase 11-03で保存対象・含めないものに加えたという履歴 | 消す:経緯 |  |  |  |
| A2-518 | 422「図形クラスは常に現行版の図形データのみを扱う」 | 図形クラスは常に現行版の図形データのみを扱い、旧版の知識は`MIGRATIONS`に閉じる。要素の組み立て・読み取りは`DocumentSerializer`が行う | 消す:ソース | `js/io/DocumentSerializer.js` `MIGRATIONS`（JSDoc）・先頭の責務定義 |  |  |
| A2-519 | 422「（`name`・`visible`・`locked`・フォルダは知らない」 | 図形クラスは`name`・`visible`・`locked`・フォルダを知らない（要素の組み立て・読み取りは`DocumentSerializer`） | 移す:JSDoc | `js/io/DocumentSerializer.js` `DocumentSerializer.#itemToElement` |  |  |
| A2-520 | 422「`toJSON`・`fromJSON`は変えず」 | `toJSON`・`fromJSON`は変えないという比較 | 消す:経緯 |  |  |  |
| A2-521 | 423「**現行版は5**」 | 作業データの現行版は5 | 消す:ソース | `js/io/DocumentSerializer.js` `CURRENT_DOCUMENT_VERSION`（コード） |  |  |
| A2-522 | 423「（Phase 10-02で2→3、Phase 11-01で3→4」 | どのPhaseで版を上げたかの履歴 | 消す:経緯 |  |  |  |
| A2-523 | 423「版1→版2の移行（`migrateVersion1To2`）は」 | 版1→2は全図形の`fillColor`を`null`にする。`strokeColor`・`strokeWidth`には触れない。プレーンオブジェクトでない要素はそのまま残し後段でスキップされる | 消す:ソース | `js/io/DocumentSerializer.js` `migrateVersion1To2` | 15_io.md:6 |  |
| A2-524 | 424「**版2→版3の移行**（`migrateVersion2To3`。」 | 版2→3は円・弧の5つの点を今の約束の位置（1＝右端・2＝上端・4＝右端・3＝円は右端／弧は左端）へそろえる。`rx`・`ry`の求め方。対象外の図形・不正な点は変えず後段に任せる。引数を書き換えない | 消す:ソース | `js/io/DocumentSerializer.js` `migrateVersion2To3`・`alignEllipsePointsForVersion3` | 15_io.md:6 |  |
| A2-525 | 424「Phase 10-02。`MIGRATIONS`は`{ 1, 2 }`」 | Phase 10-02で足した・当時の`MIGRATIONS`は`{1,2}`という履歴 | 消す:経緯 |  |  |  |
| A2-526 | 424「**すでに約束の位置にあるものは値をそのまま写し」 | すでに約束の位置にある点は値をそのまま写し計算し直さない。弧の`points[3]`は比`1e-9`の許容量で判定する（許容量の外だけ`(xc − rx, yc)`にする） | 消す:ソース | `js/io/DocumentSerializer.js` `ARC_START_POINT_TOLERANCE_RATIO`・`alignEllipsePointsForVersion3` | 15_io.md:6 |  |
| A2-527 | 424「版2の円・弧は「右端が横向き」 | 版2の円・弧は右端が横向き・上端が縦向きの形しか作れなかったため、そろえた後の描画・当たり・外枠・書き出しは版2の読み方と同じ（`points[3]`・`[4]`は版2・版3のどちらでも形に効かない） | 移す:JSDoc | `js/io/DocumentSerializer.js` `migrateVersion2To3` |  |  |
| A2-528 | 424「**版を上げた理由**：回した・上下に」 | 版を上げた理由：回した・上下に裏返した円・弧は古いエディタ（半径を右端・上端の座標から読む）で形が変わって読まれるため | 移す:JSDoc | `js/io/DocumentSerializer.js` `migrateVersion2To3` |  |  |
| A2-529 | 425「**版3→版4の移行**（`migrateVersion3To4`。」 | 版3→4は`shapes`のプレーンオブジェクトの要素ごとに`name: ''`・`visible: true`・`locked: false`を入れる（値を持っていても置き換える）。`name: ''`は名前なしで読み込みの規則が自動の名前を付ける。版3以前の`group`の要素には`children: null`を入れる。対象外の要素・引数は書き換えない | 消す:ソース | `js/io/DocumentSerializer.js` `migrateVersion3To4` | 15_io.md:7 |  |
| A2-530 | 425「Phase 11-01。`MIGRATIONS`は当時の」 | Phase 11-01で足した・当時の`MIGRATIONS`は`{1,2,3}`・今は`{1,2,3,4}`という履歴 | 消す:経緯 |  |  |  |
| A2-531 | 425「（「`children`が配列でないフォルダ」として」 | `index`・`type`が今と同じ1件の読み飛ばしになり`reason`の文字列だけが変わるという比較 | 消す:経緯 |  |  |  |
| A2-532 | 425「**版を上げた理由**：版4の作業データは」 | 版を上げた理由：版4の作業データはフォルダの要素を含み、古いエディタが読むと未知の図形種別としてフォルダの中の図形ごと失うため（版を上げれば全体が断られる） | 移す:JSDoc | `js/io/DocumentSerializer.js` `migrateVersion3To4` |  |  |
| A2-533 | 425「版1〜3は`MIGRATIONS`を順に通る」 | 版1〜3の作業データは`MIGRATIONS`を順に通って現行版へ変換される | 消す:ソース | `js/io/DocumentSerializer.js` `MIGRATIONS`（JSDoc・コード） |  |  |
| A2-534 | 426「**版4→版5の移行**（`migrateVersion4To5`。」 | 版4→5は`shapes`を再帰でたどり`type: 'group'`のプレーンオブジェクトから`compound`のキーを除く（版4以前に複合パスは無いので知らないキーとして消える）。`children`が配列でなければそのまま。図形の要素・ほかのフォルダのキーは変えない。引数を書き換えない | 消す:ソース | `js/io/DocumentSerializer.js` `migrateVersion4To5` | 15_io.md:16 |  |
| A2-535 | 426「Phase 12-04。`MIGRATIONS`は`{ 1, 2, 3, 4 }`」 | Phase 12-04で足したという履歴 | 消す:経緯 |  |  |  |
| A2-536 | 427「**版4の読み方**（`DocumentSerializer.deserialize`」 | 知らないキーは最上位・図形の要素・フォルダの要素とも読まない（無視する） | 消す:ソース | `js/io/DocumentSerializer.js` `DocumentData`（typedef） |  |  |
| A2-537 | 427「図形の要素の`name`・`visible`・`locked`は」 | 読めた要素を集めてから`ItemAttributeRules.resolveItems`を1回通して名前・表示・ロックを補う | 消す:ソース | `js/io/DocumentSerializer.js` `DocumentSerializer.deserialize` | 15_io.md:11 |  |
| A2-538 | 427「（名前が文字列でなければ名前なし」 | 名前が文字列でなければ名前なし、`visible`・`locked`が真偽値でなければ`true`・`false`にする | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems` |  |  |
| A2-539 | 427「結果は`{ ok, items, shapes, skipped, error }`」 | 結果は`{ok, items, shapes, skipped, error}`で`items`＝アイテムの入れ子・`shapes`＝`listShapes(items)`（平らな図形） | 消す:ソース | `js/io/DocumentSerializer.js` `DeserializeResult`（typedef） |  |  |
| A2-697 | 427「（今までと同じ平らな図形）」 | `shapes`が今までと同じ平らな図形という過去の形との比較 | 消す:経緯 |  |  |  |
| A2-540 | 427「読み飛ばしの記録は`{ index, path, type, reason }`」 | 読み飛ばしの記録の形（`index`は最上位の`shapes`内の位置・`path`は最上位からの位置の並び） | 消す:ソース | `js/io/DocumentSerializer.js` `SkippedShape`（typedef） |  |  |
| A2-541 | 427「警告文は`図形 #1/2（…）を読み飛ばしました: …`」 | 警告文の形`図形 #1/2（…）を読み飛ばしました: …` | 消す:ソース | `js/io/DocumentSerializer.js` `DocumentSerializer.#recordSkip`（コード） |  |  |
| A2-698 | 427「（最上位の要素は今までと同じ`図形 #1（…）…`）」 | 最上位の要素の警告文が今までと同じという過去の形との比較 | 消す:経緯 |  |  |  |
| A2-542 | 427「`children`が配列でないフォルダは1件の読み飛ばし」 | `children`が配列でないフォルダは1件の読み飛ばし（中身は読まない） | 消す:ソース | `js/io/DocumentSerializer.js` `DocumentSerializer.deserialize` |  |  |
| A2-543 | 427「入れ子の再帰が実行環境の限界を超えたとき」 | 入れ子の再帰が限界を超えたとき（`RangeError`等）は`deserialize`の中で捕捉して全体の読み込み失敗にする（例外を投げない約束を保つ） | 消す:ソース | `js/io/DocumentSerializer.js` `DocumentSerializer.deserialize` |  |  |
| A2-544 | 427「フォルダだけで図形0個・読み飛ばし0件のファイルは」 | フォルダだけで図形0個・読み飛ばし0件のファイルは、使う側の件数の判定では図形0個として扱われる | 消す:ソース | `js/edit/CanvasFileOperations.js`（クラスのJSDocの判定の表） | PROJECT_ARCHITECTURE.md:665 |  |
| A2-545 | 428「**版5のフォルダの要素**（Phase 12-04）」 | 版5のフォルダの要素のキー順は`{type,id,name,visible,locked,(collapsed),(compound),children}`。`compound: true`は複合パスのときだけ`collapsed`の後・`children`の前に書く。普通のフォルダの要素のキーは増えない | 消す:ソース | `js/io/DocumentSerializer.js` `DocumentData`（typedef）・`DocumentSerializer.#itemToElement` |  |  |
| A2-546 | 428「（Phase 12-04）」 | Phase 12-04で版5としたという履歴 | 消す:経緯 |  |  |  |
| A2-547 | 428「読む側はフォルダの要素の`compound`を要素の値のまま持ち」 | 読む側は`compound`を要素の値のまま持ち、`resolveItems`が`true`以外ならキーを消す | 消す:ソース | `js/io/DocumentSerializer.js` `DocumentSerializer.#readElements`（JSDoc。`compound`を要素の値のまま持つ）・`js/core/ItemAttributeRules.js` `resolveItems`（JSDoc。`true`以外ならキーを消す） |  |  |
| A2-548 | 428「保存対象にフォルダの複合パスの値が加わる」 | 保存対象にフォルダの複合パスの値が加わる | 消す:ソース | `js/io/DocumentSerializer.js` 先頭の責務定義 |  |  |
| A2-549 | 428「スナップショットの`document`（取り消しの対象）は」 | スナップショットの`document`（取り消しの対象）は`compound`を含み`collapsed`だけを外す | 消す:ソース | `js/edit/SnapshotAdapter.js`（`SnapshotData.document`の`@property`） |  |  |
| A2-550 | 429「**版2の作業データを古いエディタ（版1まで対応）で開くと」 | 版2の作業データを版1までのエディタで開くと全体が断られる（DIRの決定。許容） | 消す:経緯 |  |  |  |
| A2-551 | 429「版を上げた理由：上げないと`strokeColor: null`」 | 版を上げた理由：上げないと`strokeColor: null`の図形が古いエディタで黙って捨てられるため | 移す:JSDoc | `js/io/DocumentSerializer.js` `migrateVersion1To2` |  |  |
| A2-552 | 430「版1の作業データの`strokeColor: null`は」 | 版1の`strokeColor: null`は版1では不正だったが、移行は`strokeColor`に触れないため版2の規則で線なしとして読まれる（エディタが書き出した版1には現れない値。許容） | 移す:JSDoc | `js/io/DocumentSerializer.js` `migrateVersion1To2` |  |  |
| A2-553 | 431「**版3の作業データを古いエディタ（版2まで対応）で開くと」 | 版3の作業データを版2までのエディタで開くと全体が断られる（許容） | 消す:経緯 |  |  |  |
| A2-554 | 432「**版4の作業データを古いエディタ（版3まで対応）で開くと」 | 版4の作業データを版3までのエディタで開くと全体が断られる（許容） | 消す:経緯 |  |  |  |
| A2-555 | 432「ブラウザ内に保存された版3の記録は」 | ブラウザ内に保存された旧版の記録は開いただけでは書き換わらず、編集して自動保存されると新しい版になる | 保留 | 旧版の記録を開いても書き換わらず自動保存で現行版になるという一般則。置き場の候補（`CanvasStorage`・自動保存の配線）が1つに決められないため | PROJECT_ARCHITECTURE.md:433 |  |
| A2-556 | 433「**版5の作業データを古いエディタ（版4まで対応）で開くと」 | 版5の作業データを版4までのエディタで開くと全体が断られる（許容） | 消す:経緯 |  |  |  |
| A2-557 | 433「ブラウザ内に保存された版4の記録は」 | ブラウザ内に保存された版4の記録は開いただけでは書き換わらず、編集して自動保存されると版5になる（432行と同じ一般則） | 保留 | 432行と同じ理由（旧版の記録を開いても書き換わらず自動保存で現行版になるという一般則。置き場が1つに決められない） | PROJECT_ARCHITECTURE.md:432 |  |
| A2-558 | 434「*   **作業データファイル**：作業データ形式のJSON文字列を内容とするファイル」 | 作業データファイルは作業データ形式のJSON文字列を内容とするファイル（拡張子は`.ozve.json`・`.json`。開く・インポートで読み取るだけで書き出さない） | 消す:ソース | `js/io/DocumentFileIO.js` `DocumentFileIO`（クラスのJSDoc） | 15_io.md:27 |  |
| A2-559 | 434「（拡張子は`.ozve.json`・従来の`.json`」 | 従来の`.json`・Interrupt 261129_1347で出力をなくしたという履歴 | 消す:経緯 |  |  |  |
| A2-560 | 434「キャンバス名は内容に含まれない」 | 作業データの内容にキャンバス名は含まれない | 移す:JSDoc | `js/io/DocumentSerializer.js` `DocumentSerializer`（クラスのJSDoc） |  |  |
| A2-561 | 434「ファイル名との変換は`io/DocumentFileIO`が担う」 | ファイル名とキャンバス名の変換は`DocumentFileIO`が担う（規則はファイル名の規則） | 消す:ソース | `js/io/DocumentFileIO.js` 先頭の責務定義・`toSpriteModuleFileName`・`toCanvasName` | PROJECT_ARCHITECTURE.md:504 |  |
| A2-562 | 435「*   **スプライト（書き出し形式）**：開いているキャンバスをゲームが」 | スプライト（書き出し形式）という概念。開いているキャンバスをゲームが`import`して描けるようにしたもの。形式・版は`SpriteSerializer`、JSのテキストは`CodeExporter`が持つ | 残す:2章 | `js/io/SpriteSerializer.js`（書き出し形式の定義・版）・`js/io/CodeExporter.js`（JSのテキスト） | 15_io.md:31 |  |
| A2-563 | 435「`<名前>.js`（ESモジュール）だけ」 | 出力は`<名前>.js`（ESモジュール）だけで、既定のexportにスプライトデータの全キーと`draw(ctx)`を持つ | 消す:ソース | `js/io/CodeExporter.js` `CodeExporter.toModuleText`・`js/io/DocumentFileIO.js` `DocumentFileIO` |  |  |
| A2-564 | 435「（スプライトのJSONは出力も読み込みもしない。Phase 04-04でやめた）」 | スプライトのJSONは出力も読み込みもしない（Phase 04-04でやめた） | 消す:経緯 |  |  |  |
| A2-565 | 435「組み立ては`io/SpriteSerializer`」 | 組み立ては`SpriteSerializer`（データ・JSON文字列）と`CodeExporter`（JSのテキスト）が担う | 消す:ソース | `js/io/SpriteSerializer.js`・`js/io/CodeExporter.js` 先頭の責務定義 |  |  |
| A2-566 | 435「本項がスプライトの形の唯一の記載箇所」 | 本項がスプライトの形の唯一の記載箇所（ほかはここを参照する）という資料内の位置づけ | 保留 | 資料そのものの位置づけを述べる文。冒頭の記載基準（層の地図・責務の持ち主・ソースの引き方の3つだけを書く）に当たらず、書き直し後の2章がスプライトの形を持たなくなるので文自体が成り立たない。設計側の判断を求める |  |  |
| A2-567 | 436「**エンジン（OZ Engine、`D:\ozlab\ozengine-web`）との約束**：(a)」 | エンジンの`oz/ENGINE_API.md` 23章「スプライトJS」は書き出し形式を書き写さず、本アプリの定義を参照する | 残す:3章 |  |  |  |
| A2-568 | 436「(b) エンジン本体（`oz/`）がスプライトJSから使うのは」 | エンジン・利用側が読む／読まないキー：エンジン本体は既定のexportの`draw(ctx)`だけを使い（`CanvasCache`も範囲を`create`の`options.bounds`で受ける）、`bounds`は利用側が`CanvasCache.create(sprite, {bounds: sprite.bounds})`の形で読んでよい。`format`・`formatVersion`・`elements`・`source`はエンジンも利用側も読まない | 移す:JSDoc | `js/io/SpriteSerializer.js` `SpriteData`（typedef） |  |  |
| A2-717 | 436「までの間に書き出したJSだけが持たない」 | Phase 11-06aからInterrupt 261129_1347までの間に書き出したJSだけが`source`を持たないという履歴 | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:438 |  |
| A2-569 | 436「利用側は`import sprite from '…'`と既定のimportで受け取り」 | 利用側は既定のimportで受け取り、位置・回転を`ctx`に設定してから`draw(ctx)`（焼き付けたときは焼き付けの`draw(ctx)`）を呼ぶ | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText` |  |  |
| A2-570 | 436「(c) 書き出し形式の版（`formatVersion`）を上げるとき」 | 書き出し形式の版を上げるとき・JSのexportの形や`draw`の約束を変えるときは、エンジンへ連絡票を出す | 残す:3章 |  | 15_io.md:36 |  |
| A2-571 | 436「（版2への版上げは連絡済み。」 | 版2・3・4への版上げをエンジンへ連絡済み（Phase 06-05・09-04・10-04。エンジンのコードの変更なしで表示できた）という記録 | 消す:経緯 |  |  |  |
| A2-572 | 436「(d) エンジンの機体`assets/sprites/ship.js`は」 | エンジンの機体`ship.js`は本アプリの書き出しで、エンジン側では手で編集しない。直すときは本アプリの「開く」で開いて編集し、書き出し直したJSを連絡票を添えてエンジンへ渡す | 残す:3章 |  | 40_asset_sprite.md:5 |  |
| A2-704 | 436「（版2。`source`入り。」 | 機体`ship.js`が版2・`source`入りの書き出しであるという書き出した時点の版の記述 | 消す:経緯 |  |  |  |
| A2-573 | 436「`source`入りのため」 | `source`入りのJSは開け（フォルダ・名前まで戻る）、書き出し直すと`source`入りのJSになる。`source`の無いJSもエディタで開ける | 消す:ソース | `js/io/FileContentReader.js` `FileContentReader`（クラスのJSDoc■規則） | 15_io.md:55 |  |
| A2-691 | 436「今までどおり開け」 | `source`入りのJSを開けるのは今までどおりという過去の形との比較 | 消す:経緯 |  |  |  |
| A2-574 | 436「`source`・描画要素の`id`を外した変更（Phase 11-06a。」 | `source`・`id`を外した変更（Phase 11-06a）のエンジンへの連絡（Phase 11-06b）と表示の確かめの記録 | 消す:経緯 |  |  |  |
| A2-575 | 436「**版5への版上げ（Phase 12-04。描画要素`compoundPath`の追加）は」 | 版5への版上げ（Phase 12-04～12-05）と`source`を戻した変更（Interrupt 261129_1347）をエンジンへ連絡済み（表示の確かめの記録） | 消す:経緯 |  |  |  |
| A2-576 | 437「*   **スプライトデータ（書き出し形式の版5）**：`{ format」 | スプライトデータの最上位`{format: "oz-vector-editor-sprite", formatVersion: 5, bounds: {minX,minY,maxX,maxY}かnull, elements, source}`。キーはこの順で出力する | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteData`（typedef）・`SpriteSerializer.serialize` | 15_io.md:31 |  |
| A2-577 | 437「読む側はキーの順に依存しないこと」 | 読む側はキーの順に依存しないこと | 移す:JSDoc | `js/io/SpriteSerializer.js` `SpriteData`（typedef） |  |  |
| A2-578 | 437「（Phase 11-06aで復元用の`source`と描画要素の`id`を外したが」 | Phase 11-06aで`source`・`id`を外しInterrupt 261129_1347で`source`だけ戻した・版は5のまま・`id`は戻していないという履歴 | 消す:経緯 |  |  |  |
| A2-579 | 437「（Phase 12-04で版5。描画要素`compoundPath`を足した。」 | Phase 12-04で版5にした履歴（2つの版の履歴への参照） | 消す:経緯 |  |  |  |
| A2-580 | 438「*   `source`（**書き出したJSが持つ**。」 | `source`は書き出したJSが持つ。`DocumentSerializer.serialize(model.getItems())`の戻り値そのもの（`source.version`は作業データの版）で、名前・表示・ロック・フォルダの入れ子を含み隠した図形もそのまま全部入る | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteData`（typedef）・`SpriteSerializer.serialize` |  |  |
| A2-581 | 438「Phase 11-06aからInterrupt 261129_1347までの間に書き出したJSだけが持たない」 | Phase 11-06aからInterrupt 261129_1347までの間に書き出したJSだけが`source`を持たないという履歴 | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:436・PROJECT_ARCHITECTURE.md:437 |  |
| A2-582 | 438「エディタで開く・インポートするとき、`source`のキーがあれば」 | 開く・インポートで`source`のキーがあれば`source`だけから戻し、無いJSは`elements`から組み立てる | 消す:ソース | `js/io/FileContentReader.js` `FileContentReader`（クラスのJSDoc） | 15_io.md:55 |  |
| A2-583 | 439「*   `elements`・`bounds`は入れ子を平らにして**見えている図形だけ**」 | `elements`・`bounds`は見えている図形（隠れた図形は入らない・ロックされた図形は入る・フォルダと名前は影響しない）から求める。すべて隠れているときは`elements: []`・`bounds: null`。`SpriteSerializer.serialize`は渡されたアイテムの入れ子から求める | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteSerializer.serialize` |  |  |
| A2-584 | 439「（`ItemStateRules.listVisibleShapes`。Phase 11-05）」 | Phase 11-05で見えている図形だけを書き出すようにしたという履歴 | 消す:経緯 |  |  |  |
| A2-585 | 439「`elements`・`bounds`には隠した図形・名前・フォルダ・ロックの値が残らず」 | `source`の無いJSを開くと隠した図形・名前・フォルダ・ロックは戻らない | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteSerializer.serialize`（`elements`・`bounds`には残らない） |  |  |
| A2-586 | 440「*   **複合パスの単位**（版5。Phase 12-04）」 | 複合パスは見えている図形の並びと`listCompoundPaths`から`buildDrawUnits`で描く単位に分け、複合パスは描画要素`compoundPath`1つにして中の図形の描画順の先頭の位置に置く。中のフォルダの図形も外側の複合パスの`outlines`に入る。隠れた図形は入らない。中が空・すべて隠れた複合パスは要素を作らず`bounds`にも入らない。普通のフォルダは要素を作らない | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteSerializer.serialize`・`buildCompoundPathElement`・`js/core/CompoundPathRules.js` `listCompoundPaths`・`buildDrawUnits` |  |  |
| A2-587 | 440「（版5。Phase 12-04）」 | 版5・Phase 12-04で足したという履歴 | 消す:経緯 |  |  |  |
| A2-695 | 440「今までどおり図形クラスの」 | 図形の単位が今までどおり図形クラスの`toDrawElement()`という過去の形との比較 | 消す:経緯 |  |  |  |
| A2-696 | 440「（今のまま）」 | 普通のフォルダは要素を作らないのが今のままという過去の形との比較 | 消す:経緯 |  |  |  |
| A2-588 | 441「含めないもの：スプライトごとの変わらないID」 | スプライトデータに含めないもの：スプライトごとの変わらないID・キャンバス名・作成日時（参照はファイル名で行う） | 移す:JSDoc | `js/io/SpriteSerializer.js` `SpriteData`（typedef） |  |  |
| A2-589 | 442「単位はpx、角度はラジアン。」 | 単位はpx・基準点はワールド座標の原点(0,0)・y軸は下向き。角度はラジアン。エディタのワールド座標をそのまま使い、平行移動・拡大・丸めをしない | 移す:JSDoc | `js/io/SpriteSerializer.js` `SpriteData`（typedef。単位・基準点・y軸は`js/io/CodeExporter.js` `HEADER_COMMENT`に既にある。角度とワールド座標をそのまま使う点がまだ無い） |  |  |
| A2-590 | 443「*   **描画要素**（`elements`の1要素＝図形1つ。」 | `elements`の1要素＝図形1つ（複合パスは1つ）。描画順＝入れ子を深さ優先・前順で平らにした図形の並び。図形クラスの`toDrawElement()`が作る。共通のキーは`kind`・`strokeColor`・`strokeWidth`・`fillColor`（各`kind`のキー列の最後）。`strokeColor`は文字列または`null`（線なし）。回転のキー`rotation`を持つのは`ellipse`だけ | 消す:ソース | `js/io/SpriteSerializer.js` `DrawElement`（typedef）・`SpriteSerializer.serialize` |  |  |
| A2-591 | 443「描画要素に`id`・名前は無い」 | 描画要素に`id`・名前は無い。頂点は作業データの`points`の並び順のまま | 移す:JSDoc | `js/io/SpriteSerializer.js` `DrawElement`（typedef） |  |  |
| A2-592 | 443「（`model.getShapes()`の並びから、隠れている図形を除いたもの。Phase 11-05）」 | Phase 11-05で隠れている図形を除いた・Phase 11-06aで`id`を外した・`rotation`は版4という履歴 | 消す:経緯 |  |  |  |
| A2-593 | 443「`fillColor`は、塗れる形（`isFillable()`が真）なら」 | `fillColor`は塗れる形（`isFillable()`が真）なら図形の`fillColor`、塗れない形なら`null`（図形に`fillColor`が残っていても出さない。`source`には元の値が残る） | 移す:JSDoc | `js/io/SpriteSerializer.js` `DrawElement`（typedef。`fillColor`の項。各図形の`toDrawElement`には既にある） |  |  |
| A2-594 | 444「*   `"polyline"`（`line`・`rect`・区間がすべて直線の`path`）」 | `polyline`のキー列・`line`は`closed: false`・2点、`rect`は`closed: true`・4点、`path`は全頂点（閉じても始点を重複させない）。区間の種類は描画要素に出さない | 消す:ソース | `js/io/SpriteSerializer.js` `DrawElement`（typedef）・`js/shapes/Line.js` `toDrawElement`・`js/shapes/Rect.js` `toDrawElement`・`js/shapes/Path.js` `toDrawElement` |  |  |
| A2-595 | 444「`beginPath` → `moveTo(points[0])` → `lineTo`（i=1…）」 | `polyline`の描き方の命令列（`beginPath`→`moveTo`→`lineTo`→閉じていれば`closePath`） | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`traceElement`（コード） |  |  |
| A2-596 | 445「*   `"bezierPath"`（直線でない区間」 | `bezierPath`のキー列・`segments[i]`の意味・直線は`{kind:'line'}`・曲線は`{kind:'cubic', control1, control2}`（作業データの`'smooth'`とは別の語彙。`'bezier'`も`cubic`になる） | 消す:ソース | `js/io/SpriteSerializer.js` `DrawElement`（typedef）・`js/shapes/Path.js` `toDrawElement` |  |  |
| A2-597 | 445「（今の曲線・弧の結合でできたもの。Phase 09-03a・09-03b）」 | Phase 09-03a・09-03bで曲線・弧の結合ができた・版3で追加という履歴 | 消す:経緯 |  |  |  |
| A2-598 | 445「`beginPath` → `moveTo(points[0])` → 区間ごとに」 | `bezierPath`の描き方の命令列（区間ごとに`bezierCurveTo`／`lineTo`・閉じた要素の最後の区間が`line`なら`lineTo`なしで`closePath`） | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`traceElement`（コード） |  |  |
| A2-599 | 446「*   `"quadratic"`（`curve`）」 | `quadratic`のキー列（`fillColor`は常に`null`） | 消す:ソース | `js/io/SpriteSerializer.js` `DrawElement`（typedef）・`js/shapes/Curve.js` `toDrawElement` |  |  |
| A2-600 | 446「`beginPath` → `moveTo` → `quadraticCurveTo(制御点, 終点)`」 | `quadratic`の描き方の命令列 | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`traceElement`（コード） |  |  |
| A2-601 | 446「今の曲線は結合できる線で、結合すると」 | 曲線は結合できる線で、結合するとパスの曲がり方を持つ区間（`bezierPath`の`cubic`）になる | 消す:ソース | `js/shapes/PathJoinRules.js` `chainSourceOf`（JSDoc。曲線→曲がり方を持つ区間1つ）・先頭の責務定義 | PROJECT_ARCHITECTURE.md:684 |  |
| A2-602 | 446「（Phase 09-03a。3章11.）」 | Phase 09-03aで曲線を結合できるようにしたという履歴 | 消す:経緯 |  |  |  |
| A2-603 | 447「*   `"ellipse"`（`circle`・`arc`）」 | `ellipse`のキー列（`rotation`は`radiusY`の後）・`circle`は`closed: true`・0〜2π、`arc`は`closed: false`・今の約束の位置ではπ〜2π・回していない円・弧は`rotation: 0`・値は`Ellipse.draw`と同じ`#readGeometry`の結果 | 消す:ソース | `js/io/SpriteSerializer.js` `DrawElement`（typedef）・`js/shapes/Ellipse.js` `toDrawElement` |  |  |
| A2-604 | 447「`ellipse(x, y, radiusX, radiusY, rotation, startAngle, endAngle)`」 | `ellipse`の描き方（`ctx.ellipse`の引数・`rotation`はラジアン時計回り・`closed`なら`closePath`） | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`traceElement`（コード） |  |  |
| A2-605 | 447「（読む側は`Ellipse`の`points`の約束を知らなくてよい）」 | 読む側は`Ellipse`の`points`の約束を知らなくてよい | 移す:JSDoc | `js/io/SpriteSerializer.js` `DrawElement`（typedef。`ellipse`の項） |  |  |
| A2-606 | 447「`ellipse`は結合していない弧・円（弧は結合できる線で」 | `ellipse`は結合していない弧・円で、弧は結合できる線（結合すると`Path`に置き換わり`bezierPath`になる） | 消す:ソース | `js/shapes/PathJoinRules.js` `chainSourceOf`・`arcChainSourceOf`（JSDoc。弧→曲がり方を持つ区間2つの開いたパス） | PROJECT_ARCHITECTURE.md:684 |  |
| A2-607 | 447「（`rotation`は版4で追加。`radiusY`の後）」 | `rotation`は版4で追加した・Phase 09-03bで弧を結合できるようにしたという履歴 | 消す:経緯 |  |  |  |
| A2-608 | 448「*   `"compoundPath"`（複合パス1つ。版5。Phase 12-04）」 | `compoundPath`のキー順・`outlines`は中の図形の`toDrawElement()`からスタイルの3キーを除いたもの（描画順）・スタイルは複合パスのスタイル（一番下の図形の値。`fillColor`は塗れない形でも値のまま） | 消す:ソース | `js/io/SpriteSerializer.js` `DrawElement`（typedef）・`buildCompoundPathElement` |  |  |
| A2-609 | 448「描き方（エディタの`CompoundPathRenderer`と同じ命令）」 | `compoundPath`の描き方：塗るも線も偽なら何もしない→`outlines`が不正・形の項目が足りない輪郭が1つでもあれば何もしない→`beginPath`→輪郭ごとのパス（`ellipse`は先に`moveTo`・閉じた輪郭は`closePath`）→`fill('evenodd')`→`stroke()`。入れ子の`compoundPath`・未知の`kind`があれば要素ごと描かない | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`drawCompoundPath` | 70_CompoundPathRenderer.md:3 |  |
| A2-610 | 448「1つ。版5。Phase 12-04）」 | `compoundPath`は版5・Phase 12-04で足したという履歴 | 消す:経緯 |  |  |  |
| A2-611 | 449「*   描き方の順序（エディタの各図形の`draw`と同じ順」 | 描き方の順序は形のパス→塗り（`fillStyle`→`fill()`。引数なし＝nonzero。`compoundPath`だけ`evenodd`）→線（`strokeStyle`→`lineWidth`→`stroke()`）。塗りは線より先。塗るも線も偽の要素はパスも組み立てない（`beginPath`も呼ばない） | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`drawElement`・`drawCompoundPath` |  |  |
| A2-612 | 450「*   **読む側の規則**（着色・パス等のPhaseで」 | 読む側の規則（書き出したJSの`draw`もこれに従う）：項目を足しても既存の項目の意味を変えないための規則 | 移す:JSDoc | `js/io/SpriteSerializer.js` `DrawElement`（typedef） |  |  |
| A2-613 | 450「（着色・パス等のPhaseで項目を足しても」 | 着色・パス等のPhaseで項目を足す場合という言及 | 消す:経緯 |  |  |  |
| A2-614 | 451「*   未知のキー（最上位・描画要素とも）は無視する」 | 未知のキー（最上位・描画要素とも）は無視する。未知の`kind`の要素は描かない | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`drawElement`・`js/io/DrawElementReader.js` `DrawElementReader.toShapeData` |  |  |
| A2-615 | 452「*   **`ellipse`の`rotation`**（版4。Phase 10-02）」 | `Number.isFinite(rotation)`でなければ（無い・`undefined`・`NaN`・文字列・`Infinity`・`null`）0として扱う（描画・外枠とも）。`draw`は`ctx.ellipse`の第5引数へ渡す。版3までのJSは回していない楕円として描かれ外枠も同じ | 消す:ソース | `js/io/SpriteSerializer.js` `DrawElement`（typedef）・`ellipseRange`・`js/io/CodeExporter.js` `DRAW_SOURCE`の`traceElement` |  |  |
| A2-692 | 452「今までと同じに描かれ」 | 版3までのJSの描かれ方・外枠が今までと同じという過去の形との比較 | 消す:経緯 |  |  |  |
| A2-616 | 452「（版4。Phase 10-02）」 | 版4・Phase 10-02で足したという履歴 | 消す:経緯 |  |  |  |
| A2-617 | 453「*   `strokeWidth`が正の有限の数値でない」 | `strokeWidth`が正の有限の数値でない（キーが無い・`undefined`を含む）要素は線の太さ2pxとして扱う（描画・外枠とも）。`DEFAULT_STROKE_WIDTH`の唯一の定義箇所は`SpriteSerializer.js` | 消す:ソース | `js/io/SpriteSerializer.js` `DEFAULT_STROKE_WIDTH`・`resolveStrokeWidth` | 15_io.md:31 |  |
| A2-618 | 454「*   `strokeColor`が文字列でない要素は**線を描かない**」 | `strokeColor`が文字列でない要素は線を描かない（`strokeStyle`・`lineWidth`・`stroke()`を呼ばない）。要素を捨てる規則ではなく塗りには影響しない | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`drawElement`（JSDoc・コード） |  |  |
| A2-619 | 455「*   **塗るのは**、`fillColor`が文字列で」 | 塗るのは`fillColor`が文字列で`kind`が`polyline`・`ellipse`・`bezierPath`のいずれかで`closed === true`の要素だけ。`quadratic`・`closed`が`true`でない要素・`fillColor`が無い／文字列でない要素は塗らない（版1のJSは`fillColor`を持たず塗らない）。`checkFormat`は版1も`'supported'` | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`drawElement`・`js/io/SpriteSerializer.js` `SpriteSerializer.checkFormat`（コード） |  |  |
| A2-699 | 455「従来どおり描かれる」 | 版1のJSが従来どおり描かれるという過去の形との比較 | 消す:経緯 |  |  |  |
| A2-620 | 456「*   塗りも線も描かない要素はパスも組み立てない」 | 塗りも線も描かない要素はパスも組み立てない | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`drawElement` |  |  |
| A2-621 | 457「*   `draw(ctx)`の明示設定（下記）に塗りの分」 | `draw(ctx)`の明示設定に塗りの分（`fillStyle`等）は足さない（塗る要素は描くたびに`fillStyle`を設定するため、ゲーム側の`ctx`の値に左右されない） | 移す:JSDoc | `js/io/CodeExporter.js` `DRAW_SOURCE`（定数のJSDoc。文字列の中の`draw`のJSDocではない） |  |  |
| A2-622 | 458「*   形の項目が足りない要素は塗りも線も描かない」 | 形の項目が足りない要素は塗りも線も描かない（`polyline`は2点以上、`bezierPath`は2点以上かつ`segments`の数が合い各区間の形が足りている、`quadratic`は3点以上、`ellipse`は半径が0以上の数値）。パスの組み立てより前に`return`する | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`canTrace` |  |  |
| A2-623 | 459「塗るのは`fillColor`が文字列」 | `compoundPath`の読む規則：`fillColor`が文字列なら輪郭の種類・`closed`によらず`evenodd`で塗る（開いた輪郭は始点と終点を結んで数える）、線は`strokeColor`が文字列なら開いたまま描く。`outlines`が不正・形の項目が足りない輪郭が1つでもある要素は描かない | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`drawCompoundPath` |  |  |
| A2-718 | 459「（版5。Phase 12-04）」 | `compoundPath`の読む規則は版5・Phase 12-04で足したという履歴 | 消す:経緯 |  |  |  |
| A2-700 | 459「ほかの`kind`の規則は変わらない」 | `compoundPath`以外の`kind`の規則が変わらないという過去の形との比較 | 消す:経緯 |  |  |  |
| A2-624 | 459「版4以前の読み手は`compoundPath`を未知の`kind`として描かない」 | 版4以前の読み手は`compoundPath`を未知の`kind`として描かない | 消す:ソース | `js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`（版5の説明） |  |  |
| A2-625 | 460「*   **外枠（`bounds`）**：`bezierPath`は全頂点と」 | `bezierPath`の外枠は全頂点と`cubic`の区間の各軸の極値の範囲（制御点そのものは含めない）。極値の計算は非公開の`cubicAxisRange`で`ShapeGeometry.cubicBezierPoint`とは別の定義（`io/`は`shapes/`をimportできない）。線の太さの半分を広げる規則は他の`kind`と同じ | 消す:ソース | `js/io/SpriteSerializer.js` `cubicAxisRange`・`bezierPathRange`・`SpriteSerializer.#computeBounds` | 12_shapes.md:6 |  |
| A2-626 | 461「*   **2つの版**：書き出し形式の版は`formatVersion`」 | 版番号は2つある：書き出し形式の版`formatVersion`（`SpriteSerializer`）と作業データの版`source.version`（`DocumentSerializer`）。互いに無関係に上がる | 残す:2章 | `js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`（書き出し形式の版）・`js/io/DocumentSerializer.js` `CURRENT_DOCUMENT_VERSION`（作業データの版） | 15_io.md:33 |  |
| A2-627 | 461「最上位に`version`キーは置かない」 | スプライトデータの最上位に`version`キーは置かない | 移す:JSDoc | `js/io/SpriteSerializer.js` `SpriteData`（typedef） |  |  |
| A2-628 | 461「書き出し形式の版は、エンジンが読む部分」 | 書き出し形式の版を上げる基準：エンジンが読む部分（`format`・`formatVersion`・`bounds`・`elements`の形と意味・JSのexportの形）が変わったとき（古い読み手が正しく描けなくなるとき）。読む側が使っていない項目を外すだけなら上げない。作業データだけ版が上がっても書き出し形式の版は上げなくてよい | 移す:JSDoc | `js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION` |  |  |
| A2-629 | 461「作業データの版（書き出したJSの`source.version`）は」 | 作業データの版は保存形式が変わったとき（`MIGRATIONS`へ関数を足すとき）に上げる | 消す:ソース | `js/io/DocumentSerializer.js` `MIGRATIONS`（JSDoc「版を追加する手順」） |  |  |
| A2-630 | 461「**版の履歴**：版2＝`fillColor`の追加（Phase 06）」 | 版2＝`fillColor`の追加（Phase 06）という履歴 | 消す:経緯 |  |  |  |
| A2-631 | 461「版3＝描画要素`bezierPath`の追加」 | 書き出し形式の版3（`bezierPath`）・版4（`rotation`）・版5（`compoundPath`）を上げた理由と、`source`・`id`を外した／戻したときに版を上げなかった理由 | 消す:ソース | `js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`（JSDocの版ごとの説明） |  |  |
| A2-632 | 461「（Phase 09-01a。古い読み手は」 | 書き出し形式の版3への版上げがPhase 09-01aという履歴 | 消す:経緯 |  |  |  |
| A2-719 | 461「（Phase 10-02。古い読み手」 | 書き出し形式の版4への版上げがPhase 10-02という履歴 | 消す:経緯 |  |  |  |
| A2-720 | 461「は版1〜4を受理する。版3まで」 | 版4の時点で`checkFormat`が版1〜4を受理したという当時の範囲の記録 | 消す:経緯 |  |  |  |
| A2-721 | 461「楕円として今までと同じに読める」 | 版3までのJSが今までと同じに読めるという過去の形との比較 | 消す:経緯 |  |  |  |
| A2-722 | 461「版4のまま`source`と描画要素」 | 版4のまま`source`と描画要素の`id`を外したという履歴 | 消す:経緯 |  |  |  |
| A2-723 | 461「（Phase 11-06a。エンジンが」 | `source`・`id`を外したのがPhase 11-06aという履歴 | 消す:経緯 |  |  |  |
| A2-724 | 461「を受理するまま）、**版5＝」 | Phase 11-06aの後も`checkFormat`が版1〜4を受理するままだったという比較 | 消す:経緯 |  |  |  |
| A2-725 | 461「（Phase 12-04。古い読み手は」 | 書き出し形式の版5への版上げがPhase 12-04という履歴 | 消す:経緯 |  |  |  |
| A2-726 | 461「が無く今までと同じに読める」 | 版4以前のJSが今までと同じに読めるという過去の形との比較 | 消す:経緯 |  |  |  |
| A2-727 | 461「版5のまま`source`を戻した」 | 版5のまま`source`を戻したという履歴 | 消す:経緯 |  |  |  |
| A2-728 | 461「261129_1347。エンジンも利用側」 | `source`を戻したのがInterrupt 261129_1347という履歴 | 消す:経緯 |  |  |  |
| A2-729 | 461「版1〜5を受理するまま。描画要素」 | `source`を戻した後も`checkFormat`が版1〜5を受理するままという比較 | 消す:経緯 |  |  |  |
| A2-730 | 461「描画要素の`id`は戻さない」 | `source`を戻したときに描画要素の`id`は戻さなかったという履歴 | 消す:経緯 |  |  |  |
| A2-633 | 461「**作業データの版**：版1→2＝`fillColor`」 | 作業データの版の履歴：版1→2＝`fillColor`・版2→3＝円・弧の5つの点を今の約束の位置へそろえる・版3→4＝名前・表示・ロックとフォルダ（入れ子）の追加・版4→5＝フォルダの複合パス`compound`の追加 | 消す:ソース | `js/io/DocumentSerializer.js` `MIGRATIONS`（JSDoc「現時点の登録」）・各`migrateVersion*` | 15_io.md:5 |  |
| A2-731 | 461「そろえる（Phase 10-02。上の」 | 作業データの版2→3がPhase 10-02という履歴 | 消す:経緯 |  |  |  |
| A2-634 | 461「（曲線の区間の追加では上げていない）」 | 曲線の区間の追加では作業データの版を上げていないという履歴 | 消す:経緯 |  |  |  |
| A2-732 | 461「（Phase 11-01。上の「版3」 | 作業データの版3→4がPhase 11-01という履歴 | 消す:経緯 |  |  |  |
| A2-733 | 461「（Phase 12-04。上の「版4」 | 作業データの版4→5がPhase 12-04という履歴 | 消す:経緯 |  |  |  |
| A2-734 | 461「たまたま同じPhaseで上がった」 | 作業データの版4→5が書き出し形式の版5とは別の理由でたまたま同じPhaseで上がったという履歴 | 消す:経緯 |  |  |  |
| A2-635 | 461「書き出し形式の版は上げていない：`elements`・`bounds`・JSのexportの形は」 | 作業データの版だけが上がる変更（版4）は書き出し形式の版を上げず、エンジンは`source`を読まないため連絡票は不要 | 移す:JSDoc | `js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION` |  |  |
| A2-636 | 461「書き出し形式の版（5）と作業データの版（5）は別々に上がる」 | 書き出し形式の版（5）と作業データの版（5）は別々に上がる（今は同じ数字だが無関係） | 消す:ソース | `js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`（JSDoc「作業データの版とは別」）・`js/io/DocumentSerializer.js` `CURRENT_DOCUMENT_VERSION`（コード） |  |  |
| A2-637 | 461「`asset/sprite/`のツールのアイコンは」 | `asset/sprite/`のツールのアイコンは差し替え不要（`checkFormat`が版2を受理し`ToolIconWiring`は`bounds`と`draw`だけを使う） | 移す:先頭 | `js/wiring/ToolIconWiring.js` | PROJECT_ARCHITECTURE.md:503 |  |
| A2-694 | 461「版2のまま」 | ツールのアイコンは書き出し形式の版2のままという過去との比較 | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:503「書き出し形式の版は2のまま・作業データの版も2のまま」 |  |
| A2-638 | 462「*   **識別子**：`format: "oz-vector-editor-sprite"`」 | 識別子は`format: "oz-vector-editor-sprite"`（作業データの`"oz-vector-editor"`とは別の値） | 消す:ソース | `js/io/SpriteSerializer.js` `SPRITE_FORMAT`（JSDoc・コード） |  |  |
| A2-639 | 462「本アプリが書き出したものかを見分ける手がかり」 | 識別子は本アプリが書き出したものかを見分ける手がかり（エディタの「開く」「インポート」ではJSに埋め込まれたデータ、確認用ページではJSの既定のexport）。判別は`checkFormat`（`'supported'`・`'notSprite'`・`'unsupportedVersion'`）が唯一の入口 | 移す:JSDoc | `js/io/SpriteSerializer.js` `SpriteSerializer.checkFormat`（呼び出し元・戻り値の3値は既にある。「見分ける手がかり」と「唯一の入口」がまだ無い） |  |  |
| A2-640 | 463「*   **エディタで開くときの規則**（入口は`io/FileContentReader.deserializeFromText`。」 | ファイルを開く・インポートの読み込みの入口は`FileContentReader.deserializeFromText`の1か所（ほかで判別しない） | 残す:2章 | `js/io/FileContentReader.js` `FileContentReader.deserializeFromText` | PROJECT_ARCHITECTURE.md:665 |  |
| A2-641 | 464「*   中身で判定する（拡張子に頼らない）。」 | 中身で判定する。`JSON.parse`できればJSONとして作業データとしてのみ扱いそのまま`DocumentSerializer.deserialize`へ渡す（スプライトのJSONは`format`の不一致で読み込み不可）。できなければJSの形からスプライトデータのJSONを取り出す | 消す:ソース | `js/io/FileContentReader.js` `FileContentReader`（クラスのJSDoc■判別の順序） | 15_io.md:55 |  |
| A2-642 | 464「Phase 04-04で読まなくなった：`.json`＝作業データファイル」 | スプライトのJSONはPhase 04-04で読まなくなった（`.json`＝作業データファイル、`.js`＝スプライト）という履歴 | 消す:経緯 |  |  |  |
| A2-643 | 465「*   取り出したデータの`format`が`"oz-vector-editor-sprite"`」 | `format`が一致すれば`source`のキーの有無で分ける。キーがあれば`source`だけを`deserialize`へ（`elements`・`bounds`は使わない。`null`・不正でも`elements`から組み立てず読み込み不可）。無ければ`elements`が配列でなければ読み込み不可、配列なら`deserializeShapeElements(elements, toShapeData, toCompoundPathShapeData)`で組み立てる（`bounds`は使わない） | 消す:ソース | `js/io/FileContentReader.js` `FileContentReader`（クラスのJSDoc■規則） | 15_io.md:55 |  |
| A2-644 | 466「*   JSは実行しない。`CodeExporter.extractSpriteDataText`が」 | JSは実行しない。`CodeExporter.extractSpriteDataText`がテキストから取り出す（`CRLF`も可）。取り出しの知識は組み立てと同じ`CodeExporter`が持つ | 消す:ソース | `js/io/CodeExporter.js` `CodeExporter.extractSpriteDataText`・`js/io/FileContentReader.js` `FileContentReader` | 15_io.md:42 |  |
| A2-645 | 467「*   受け付ける書き出し形式の版は1以上・現行版以下の整数」 | 受け付ける書き出し形式の版は1以上・現行版以下の整数 | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteSerializer.checkFormat`（コード） |  |  |
| A2-646 | 468「*   読み込み不可（通知`readFailed`）：」 | 読み込み不可（通知`readFailed`）になる場合：`format`が違う・`source`のキーがあって読めない・`source`が無く`elements`が配列でない・版が範囲外・取り出しや解析の失敗・スプライトのJSON | 消す:ソース | `js/edit/CanvasFileOperations.js`（クラスのJSDocの判定の表）・`js/io/FileContentReader.js` `FileContentReader` |  |  |
| A2-647 | 469「*   本アプリが書き出した形から外れたJS」 | 本アプリが書き出した形から外れたJS（手で整形し直したもの等）は取り出せず読み込み不可になる（許容） | 消す:ソース | `js/io/CodeExporter.js` `CodeExporter.extractSpriteDataText` |  |  |
| A2-648 | 470「*   **組み立ての規則**（`source`の無いJS。」 | `source`の無いJSの組み立て：描画要素→図形データの変換は`DrawElementReader.toShapeData`だけが知る。図形データの規則の検証は`ShapeFactory.fromJSON`に任せ、`DrawElementReader`は描画要素の語彙と変換に要る項目の有無だけを見る（`ellipse`は有限性と半径が負でないことも見る）。知らないキーは読まない | 消す:ソース | `js/io/DrawElementReader.js` 先頭の責務定義・`DrawElementReader.toShapeData`・`convertEllipse` |  |  |
| A2-649 | 471「*   `polyline`：閉じていなくてちょうど2点なら`line`」 | `polyline`：閉じていなくてちょうど2点なら`line`、ほかは区間がすべて直線の`path`（閉じていればn個・開いていればn−1個） | 消す:ソース | `js/io/DrawElementReader.js` `convertPolyline` |  |  |
| A2-650 | 471「四角い閉じたパスも矩形には戻さず」 | 四角い閉じたパスも矩形には戻さず、4点・4区間の閉じたパスになる | 移す:JSDoc | `js/io/DrawElementReader.js` `convertPolyline` |  |  |
| A2-651 | 472「*   `bezierPath`→`path`：区間`line`は`line`」 | `bezierPath`→`path`：区間`line`は`line`、`cubic`は曲がり方を持つ区間`bezier`（`control1`・`control2`をそのまま）。`'smooth'`・`'bezier'`・オブジェクトでない区間は断って要素ごと読み飛ばす | 消す:ソース | `js/io/DrawElementReader.js` `convertBezierPath`・`convertSegment` |  |  |
| A2-652 | 472「曲線の通る点・角（`corners`）は推し量らず付けない」 | 曲線の通る点・角（`corners`）は推し量らず付けない | 移す:JSDoc | `js/io/DrawElementReader.js` `convertBezierPath` |  |  |
| A2-653 | 473「*   `quadratic`→`curve`」 | `quadratic`→`curve`（3点でなければ`Curve.fromJSON`が断り、読み飛ばす） | 移す:JSDoc | `js/io/DrawElementReader.js` `convertQuadratic`（変換は既にある。「3点でなければ`Curve.fromJSON`が断り読み飛ばす」がまだ無い） |  |  |
| A2-654 | 474「*   `ellipse`：閉じていて開きの量」 | `ellipse`：閉じていて開きの量（`endAngle − startAngle`。負なら2πを足す）が2π（許容差`1e-9`）なら`circle`、閉じていなくてπなら`arc`、ほかは読み飛ばす。`rotation`が有限の数値でなければ0 | 消す:ソース | `js/io/DrawElementReader.js` `convertEllipse`・`ANGLE_TOLERANCE`（コード） |  |  |
| A2-655 | 474「`Ellipse`の`points`の約束（`[0]`＝中心」 | `Ellipse`の`points`の約束（`[0]`中心・`[1]`＝`u`・`[2]`＝`w`・`[3]`開始角・`[4]`終了角。輪郭`中心 + u·cos t − w·sin t`）に合わせ、描画要素の輪郭（`rotation`・開始角を含む）と同じ輪郭になる共役な半径を求める。4分の1回転の整数倍のときは`cos`・`sin`をちょうどの値にする | 移す:JSDoc | `js/io/DrawElementReader.js` `convertEllipse`（`exactCosSin`の4分の1回転は既にある。共役な半径の求め方がまだ無い） |  |  |
| A2-656 | 475「*   スタイル（`draw`と同じ読み方）」 | スタイルは`draw`と同じ読み方：`strokeColor`は文字列ならその値、でなければ`null`。`strokeWidth`は`resolveStrokeWidth`（正の有限の数値でなければ2px）。`fillColor`は塗れる要素（閉じた`polyline`・閉じた`bezierPath`・`circle`）で文字列ならその値、でなければ`null`。直線・曲線・弧は塗りなし | 消す:ソース | `js/io/DrawElementReader.js` `readStyle`・`js/io/SpriteSerializer.js` `resolveStrokeWidth` |  |  |
| A2-657 | 476「*   読み飛ばし：変換できない要素・図形データとして不正な要素」 | 変換できない要素・図形データとして不正な要素は図形単位で読み飛ばし、`skipped`に1件・`console.warn`を1回（`index`は`elements`内の位置）。`RangeError`は全体の失敗。判定の表は作業データと同じで、組み立てたこと自体の通知は出ない | 消す:ソース | `js/io/DocumentSerializer.js` `DocumentSerializer.deserializeShapeElements`・`js/edit/CanvasFileOperations.js`（クラスのJSDocの判定の表） |  |  |
| A2-701 | 476「の記録の仕組みのまま。`index`」 | 読み飛ばしの記録が`DocumentSerializer`の仕組みのままという過去の形との比較 | 消す:経緯 |  |  |  |
| A2-658 | 477「*   名前・表示・ロック・フォルダ：図形の名前は」 | 組み立てた図形の名前は`ItemAttributeRules.resolveItems`の自動の名前、表示は表示、ロックは無し、フォルダは無し | 消す:ソース | `js/io/DocumentSerializer.js` `DocumentSerializer.deserializeShapeElements`（JSDoc） |  |  |
| A2-659 | 477「図形の`id`は読み込みの時点では無く」 | 図形の`id`は読み込みの時点では無く、`VectorModel`が付ける | 移す:JSDoc | `js/io/DocumentSerializer.js` `DocumentSerializer.deserializeShapeElements` |  |  |
| A2-693 | 477「今までの規則で付ける」 | `id`の付け方が今までの規則という過去の形との比較 | 消す:経緯 |  |  |  |
| A2-660 | 478「*   値が等価な別の値になる：回した・裏返した円・弧を」 | 回した・裏返した円・弧を組み立てて書き出し直すと`rotation`・`startAngle`・半径の並びが同じ形を表す別の値になることがある（`Ellipse.#readGeometry`の分解の取り方による。見た目・外枠は同じ） | 消す:ソース | `js/shapes/Ellipse.js` `toDrawElement`（「分解の取り方により等価な別の値になることがある」） |  |  |
| A2-661 | 478「組み立てた曲線のパスの区間はすべて曲がり方を持つ区間になる」 | 組み立てた曲線のパスの区間はすべて曲がり方を持つ区間になるため、頂点を動かしてもなめらかにつなぎ直さない | 移す:JSDoc | `js/io/DrawElementReader.js` `convertBezierPath` |  |  |
| A2-662 | 479「*   **`compoundPath`→複合パスのフォルダ**（版5。」 | `toCompoundPathShapeData`は、`compoundPath`でない要素は`null`、不正な要素は`Error`、そうでなければ輪郭ごとの図形データの配列を返す（輪郭に要素のスタイルを足して変換し`fillColor`だけ要素の値で上書き）。`deserializeShapeElements`は第3引数が配列を返した要素を`{type:'group', compound: true, children}`のフォルダ1つに組み立てる。読み飛ばしは要素ごと`[position]`・不正な輪郭は`[position, j]`。`FileContentReader`が両方の変換関数を渡す | 消す:ソース | `js/io/DrawElementReader.js` `DrawElementReader.toCompoundPathShapeData`・`js/io/DocumentSerializer.js` `DocumentSerializer.deserializeShapeElements`・`js/io/FileContentReader.js` `FileContentReader` | 15_io.md:58 |  |
| A2-702 | 479「`null`・省略は今までどおり」 | `null`・省略のときは今までどおりという過去の形との比較 | 消す:経緯 |  |  |  |
| A2-663 | 479「平らに外側の複合パスのフォルダ1つの中に並ぶ」 | 組み立てた複合パスのフォルダは平らに1つの中に並び（内側のフォルダは戻らない）、隠していた図形は戻らない | 移す:JSDoc | `js/io/DocumentSerializer.js` `DocumentSerializer.deserializeShapeElements` |  |  |
| A2-664 | 479「（版5。Phase 12-04）」 | Phase 12-04（版5）で足したという履歴 | 消す:経緯 |  |  |  |
| A2-665 | 480「*   **外枠`bounds`**：ワールド座標の最小・最大」 | `bounds`はワールド座標の最小・最大（`minX ≤ maxX`・`minY ≤ maxY`）。図形0個のとき（すべて隠れているときも）`null` | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteBounds`・`SpriteData`・`SpriteSerializer.#computeBounds` |  |  |
| A2-666 | 480「（0×0の原点の点にするとアニメーションエディタモードで」 | `null`にする理由：0×0の原点の点にするとアニメーションエディタモードで外枠の和を取るとき原点が誤って含まれるため。読む側は`null`を確かめる。外枠は書き出し時にエディタが計算した値で読む側は再計算しない | 移す:JSDoc | `js/io/SpriteSerializer.js` `SpriteData`（typedef。`bounds`の項） |  |  |
| A2-667 | 480「（すべての図形が隠れているときも。Phase 11-05）」 | Phase 11-05ですべて隠れているときも`null`にしたという履歴 | 消す:経緯 |  |  |  |
| A2-668 | 481「*   求め方：描画要素ごとの形の範囲」 | 外枠の求め方：描画要素ごとの形の範囲を、`strokeColor`が文字列の要素だけ線の太さの半分だけ広げ、全要素の和を取る。`polyline`は全頂点、`quadratic`は端点と各軸の極値、`ellipse`は弧の両端と軸上の端点。回した`ellipse`は両端と極値の角度の点の最小・最大。未知の`kind`は`Error`。`compoundPath`は輪郭ごとの範囲の和（輪郭の`kind`が表に無い・入れ子は`Error`） | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteSerializer.#computeBounds`・`ellipseRange`・`compoundPathRange`・`polylineRange`・`quadraticRange` |  |  |
| A2-669 | 481「（`SpriteSerializer`の非公開`ellipseRange`の1か所。」 | 回した`ellipse`の範囲は`ellipseRange`の1か所で、描画要素の値だけから求め`Ellipse`の`points`の約束を知らない | 移す:JSDoc | `js/io/SpriteSerializer.js` `ellipseRange`（回す場合の手順は既にある。「`points`の約束を知らない」がまだ無い） |  |  |
| A2-703 | 481「従来の手順で値も従来と同じ」 | `rotation`が0・キー無し・数値でないときは従来の手順で値も従来と同じという過去の形との比較 | 消す:経緯 |  |  |  |
| A2-670 | 481「数値で0でない。版4）」 | 回した`ellipse`の外枠は版4という履歴 | 消す:経緯 |  |  |  |
| A2-671 | 482「*   近似：鋭い角の継ぎ目（`miter`）の尖りは考慮しない」 | 外枠は近似：鋭い角の継ぎ目（`miter`）の尖りは考慮しない（はみ出すことがある）。線の端・長さ0の線も太さの半分を広げるため実際より大きくなることがある（保守的な値）。弧の両端は三角関数の誤差（1e-15程度）を含む | 移す:JSDoc | `js/io/SpriteSerializer.js` `SpriteSerializer.#computeBounds` |  |  |
| A2-672 | 483「*   **JSに埋め込むデータの文字列の形**」 | JSに埋め込むデータは`JSON.stringify(data, null, 2)`（`SpriteSerializer.stringify`）。字下げ2・最小化しない・関数は含まない。JSの中の`const spriteData = <JSON>;`の`<JSON>` | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteSerializer.stringify`（コード）・`js/io/CodeExporter.js` `CodeExporter.toModuleText` |  |  |
| A2-673 | 484「*   **JSの形**（`CodeExporter.toModuleText`）：」 | JSの形：`import`文を含まず単体で`import`できる。固定の説明コメント→`const spriteData = <JSON>;`→`const DEFAULT_STROKE_WIDTH = 2;`→`function draw(ctx)`・`function drawElement(ctx, element)`→`export default { ...spriteData, draw };`。既定のexportのみ（名前付きexportなし） | 消す:ソース | `js/io/CodeExporter.js` `CodeExporter.toModuleText`（JSDoc・コード） |  |  |
| A2-674 | 484「`import body from './body.js'`と`import`する側が名前を付けるため衝突しない」 | 既定のexportのみにした理由：`import`する側が名前を付けるため衝突しない。`draw`は`this`を使わず`const { draw } = body`と取り出しても動く | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText` |  |  |
| A2-675 | 484「スプライトデータはJSONのまま式として埋め込む」 | スプライトデータはJSONのまま式として埋め込む（ES2019以降が前提）。キーは本アプリが組み立てる固定のもので、利用者の入力を含む値はJSONの文字列としてのみ埋め込まれコードとして解釈されない | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText` |  |  |
| A2-676 | 485「*   `draw(ctx)`：`ctx.save()` → `try {」 | `draw(ctx)`は`ctx.save()`→`try { 明示設定 → 各要素を描く } finally { ctx.restore() }`。明示する設定は`lineCap='butt'`→`lineJoin='miter'`→`miterLimit=10`→`setLineDash([])` | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`draw`（コード・JSDoc） |  |  |
| A2-677 | 485「（エディタの図形の線が既定値で描かれているため」 | 設定を明示する理由：エディタの図形の線が既定値で描かれているため、ゲーム側の`ctx`の値に左右されないようにする | 移す:JSDoc | `js/io/CodeExporter.js` `DRAW_SOURCE`（定数のJSDoc。文字列の中の`draw`のJSDocではない） |  |  |
| A2-678 | 486「*   明示しないもの：`globalAlpha`」 | 明示しないもの：`globalAlpha`・`globalCompositeOperation`・影・`filter`・変換。ゲーム側が意図して使う合成・効果と配置であり、`ctx`の現在の変換の上に描く要件のため。配置は`ctx`の変換で行う | 移す:JSDoc | `js/io/CodeExporter.js` `DRAW_SOURCE`（定数のJSDoc。文字列の中の`draw`のJSDocではない） |  |  |
| A2-679 | 487「*   図形0個：`draw`は`save`・設定の明示・`restore`のみで」 | 図形0個のとき`draw`は`save`・設定の明示・`restore`のみでパスも`stroke`も呼ばない | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`draw`（コード） |  |  |
| A2-680 | 487「JSを図形があるときと同じく1つダウンロードし」 | 図形0個でもJSを図形があるときと同じく1つダウンロードし、専用の通知は出さない | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations.exportSprite`（コード。図形の数で分岐せずダウンロードを呼ぶ。JSDoc「`fileIO.downloadSpriteModule`を1回だけ呼ぶ」「図形0個のときは通知を出さない」） |  |  |
| A2-681 | 488「*   組み立て用のJSからの使い方の例（アニメーションエディタモードの」 | 組み立て用のJSからの使い方の例：名前の頭に`_`を付ける。配置は`ctx`の変換 | 消す:ソース | `js/io/DocumentFileIO.js` `DocumentFileIO.toSpriteModuleFileName`（JSDoc規則3「組み立て用のJSは名前の頭に`_`を付け」） |  |  |
| A2-682 | 488「（アニメーションエディタモードのPhaseで書き出す想定。」 | アニメーションエディタモードのPhaseで書き出す想定という予定 | 消す:経緯 |  |  |  |
| A2-683 | 490「// _hero.js」 | 組み立て用JSの例のコードの1行目：ファイル名のコメント`// _hero.js` | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText`（使い方の例） |  |  |
| A2-705 | 491「import body from './」 | 同上（490） | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText`（使い方の例） |  |  |
| A2-706 | 492「import head from './」 | 同上（490） | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText`（使い方の例） |  |  |
| A2-707 | 493「export default {」 | 同上（490） | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText`（使い方の例） |  |  |
| A2-708 | 494「draw(ctx) {」 | 同上（490） | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText`（使い方の例） |  |  |
| A2-709 | 495「body.draw(ctx);     」 | 同上（490） | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText`（使い方の例） |  |  |
| A2-710 | 496「ctx.save();」 | 同上（490） | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText`（使い方の例） |  |  |
| A2-711 | 497「ctx.translate(0, -40」 | 同上（490） | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText`（使い方の例） |  |  |
| A2-712 | 498「head.draw(ctx);」 | 同上（490） | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText`（使い方の例） |  |  |
| A2-713 | 499「ctx.restore();」 | 同上（490） | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText`（使い方の例） |  |  |
| A2-714 | 500「}」 | 同上（490） | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText`（使い方の例） |  |  |
| A2-715 | 501「};」 | 同上（490） | 移す:JSDoc | `js/io/CodeExporter.js` `CodeExporter.toModuleText`（使い方の例） |  |  |
| A2-684 | 503「*   **本アプリ自身のツールのアイコン（Phase 08-02a）**」 | 左のツールバーの選択・頂点の選択のボタンのアイコンは書き出し形式のスプライトJS（`asset/sprite/select-arrow.js`・`vertex-arrow.js`）を`wiring/ToolIconWiring`が`<canvas>`へ描いたもの | 消す:ソース | `js/wiring/ToolIconWiring.js` 先頭の責務定義 | 39_ToolIconWiring.md:4 |  |
| A2-685 | 503「（Phase 08-02a）」 | Phase 08-02aで足したという履歴 | 消す:経緯 |  |  |  |
| A2-686 | 503「**後日、本アプリで描き直して差し替える仮のもの**」 | アイコンは後日本アプリで描き直して差し替える仮のもの（矢印の形も仮）という予定 | 消す:経緯 |  |  |  |
| A2-687 | 503「JSは本アプリの書き出し（`Path.fromJSON`」 | アイコンのJSは本アプリの書き出し（`Path.fromJSON`→`SpriteSerializer.serialize`→`CodeExporter.toModuleText`）が作った生成物をそのまま置いたもので、先頭は`CodeExporter`の固定のヘッダコメントであり「責務:」の語を含まない（憲法3章の責務コメントの書き方とは別）。手で書き換えない | 残す:3章 |  | 40_asset_sprite.md:1 |  |
| A2-688 | 503「書き出し形式の版は2のまま・作業データの版も2のまま」 | アイコンのJSは書き出し形式の版・作業データの版とも2のまま・Phase 11-06aの後も差し替えていない・現行の書き出しも`source`を持つ（Interrupt 261129_1347で戻した）という履歴 | 消す:経緯 |  |  |  |
| A2-689 | 503「で、**エンジンへの連絡票は不要**（形式を変えていない）」 | 形式を変えていないのでエンジンへの連絡票は不要という記録 | 消す:経緯 |  |  |  |
