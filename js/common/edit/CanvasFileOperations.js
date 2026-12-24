/**
 * 責務：スプライトを開く・インポートする手順と、スプライトの出力（出力（JS）（キャンバスの一覧の行から、開いていなければ開いてから出す手順を含む）・出力（PNG））の組み立て（読み取り→判定→CanvasLibrary／ShapeInserter／SpriteSerializer／CodeExporter／注入された描き出しの呼び出し→通知の状態の更新）と、
 * zipで保存の受理・処理中・知らせ（手順は注入のCanvasZipExporter。入れたキャラクターの印は注入の口で外す）、ドロップの読み込みの受理・処理中（手順は注入のCanvasDropImporter）、キャラクターの書き出しに貸す処理中（runExclusiveTask）とスプライトのJSの組み立て（buildSpriteModule）、
 * キャンバスパレットの表示同期用の状態（CanvasLibraryの状態＋busy・fileNoticeの合成）・変更通知の提供、開くで中身がキャラクターファイルと分かった物を注入の口へ渡すこと（ドロップは読んだ中身を手順へ返し、処理中の後に出す）を担う。DOMに触れない。
 */

import { DocumentSerializer } from '../io/DocumentSerializer.js';
import { SpriteSerializer } from '../io/SpriteSerializer.js';
import { CodeExporter } from '../io/CodeExporter.js';
import { FileContentReader } from '../io/FileContentReader.js';

/**
 * ファイル操作の通知（`issue`とは別の状態）。キャンバスパレット内の文言の元になる。
 * `CanvasPalette.js`にも同じ形の定義がある（二重定義のため揃えること）。
 * @typedef {Object} FileNotice
 * @property {'readFailed'|'partialRead'|'noShapes'|'spriteExportFailed'|'pngExportFailed'|'underlayReadFailed'|'underlaySaveFailed'|'savedDataEraseFailed'|'zipExportFailed'|'zipIncomplete'|'characterVersionUnsupported'|'characterUnavailable'|'characterOpenFailed'|'characterNotImportable'|'projectSoundsDeleteFailed'} kind 通知の種類
 * @property {string|null} fileName 対象のファイル名（出力（zipを含む）の失敗・下絵・保存データの消去・プロジェクトの音の削除の失敗の通知はnull。キャラクターのファイルの4つの通知は持つ）
 * @property {number} skippedCount 読めなかった図形の数（partialRead以外は0）
 * @property {string[]} [canvasNames] zipに全部を入れられなかったキャンバスの名前（zipIncompleteのときだけ。zipの中の並び順）
 * @property {Array<{characterName: string, canvasNames: string[]}>} [blockedCharacters] 同じ名前のキャンバスがあってzipに入れなかったキャラクター（zipIncompleteのときだけ。空ならキーを持たない）
 * @property {Array<{characterName: string, partNames: string[]}>} [missingParts] 入れたキャラクターのうち、絵が読めず描かれないパーツ（zipIncompleteのときだけ。空ならキーを持たない）
 */

/**
 * `getState()`の戻り値（毎回新しいオブジェクト）。`CanvasLibraryState`に`busy`の合成と`fileNotice`を加えたもの。
 * @typedef {Object} CanvasFileOperationsState
 * @property {boolean} busy `canvasLibrary.getState().busy`またはファイル操作の読み取り〜完了までの処理中か
 * @property {FileNotice|null} fileNotice ファイル操作の通知（無ければ`null`）
 * ※ 上記以外のプロパティ（`loading`・`canManage`・`openCanvasId`・`openCanvasName`・`canvases`・`issue`・`hasSaveProblem`・`project`・`projects`・`rows`・`treeNotice`）は
 *   `CanvasLibrary.getState()`の値をそのまま含む。
 */

/**
 * 読み込み結果の分類。
 * @typedef {Object} ReadClassification
 * @property {'unreadable'|'empty'|'partial'|'all'} kind 分類（読み込み不可・空・一部・全部）
 * @property {number} skippedCount 読めなかった図形の数
 */

/**
 * ファイル操作（出力（JS）・行からの出力（JS）・出力（PNG）・zipで保存・開く（ファイル）・インポート・ドロップの読み込み）の組み立てクラス。main.jsが1つだけ生成する。
 * ファイルの読み書きは`DocumentFileIO`、キャンバスの登録と切り替えは`CanvasLibrary`、図形の追加は`ShapeInserter`、zipの手順は`CanvasZipExporter`、ドロップの読み込みの手順は`CanvasDropImporter`に任せ、
 * 本クラスはそれらの呼び出し順と通知の状態だけを持つ。
 *
 * 出力はスプライトのJSの出力（出力（JS））とPNGの出力（出力（PNG））とzipで保存だけ。
 *
 * ■ 操作と受理条件（パレットの`disabled`を一次、本クラスの判定を二次とする。不受理なら通知を含め何も変えず`false`）
 *   - 出力（JS）：操作の開始時点（`#isProcessing`を真にする前）の`getState()`（合成後）の`loading`・`busy`が偽（`'unavailable'`でも受理）。
 *   - 行からの出力（JS）：出力（JS）と同じ。開く処理の受理は`openCanvas`自身が決める。
 *   - 出力（PNG）：同上。
 *   - zipで保存：同上。
 *   - インポート：同上。
 *   - ドロップの読み込み（`importDrop`）：同上（`'unavailable'`でも受理。開くはドロップの手順が一覧の小窓へ回し、インポート・下絵は働く）。`canManage`は見ない。
 *   - 開く（ファイル）：上に加えて`canManage`（`issue`が`'unavailable'`でない）。
 *   - 受理条件は操作の開始時点の判定であり、自身の`#isProcessing`を真にした後の判定には使わない。
 *
 * ■ 出力（JS）（`exportSprite`）
 *   1. `SpriteSerializer.serialize(model.getItems())`でスプライトデータを作り、`CodeExporter.toModuleText`でJSのテキストを組み立てる
 *      （ここで例外ならダウンロードしない）。
 *   2. `fileIO.downloadSpriteModule(JSのテキスト, 名前)`を1回だけ呼ぶ。例外なら通知。
 *   - 書き出していない変更の印：`model.getItems()`と同じ同期区間で`canvasLibrary.captureExportPoint()`を取り、ダウンロードが例外なく返ったら
 *     `canvasLibrary.markExported([point.canvasId], point)`を呼ぶだけ（印は`CanvasLibrary`が持つ。失敗・不受理では呼ばない。例外は`console.warn`のみで結果は`true`のまま）。
 *   - 名前は開いているキャンバスの名前（`openCanvasName ?? ''`）。拡張子・MIMEタイプ・ファイル名の規則は`fileIO`が持つ。
 *   - 図形一式・選択集合・履歴・ビュー変換・操作モード・作成途中の図形に触れない（`prepareInsert`・`beginEdit`/`commitEdit`も呼ばない。自動保存の契機にならない）。
 *   - 失敗は`console.warn`＋通知`spriteExportFailed`（アプリを止めない）。成功時と図形0個のときは通知を出さない。
 *
 * ■ 行からの出力（JS）（`exportCanvasSprite`。非同期。キャンバスの一覧の行の📤）
 *   1. 受理：開始時点の`getState()`（合成後）の`loading`・`busy`が偽（出力（JS）と同じ。`'unavailable'`でも受理するが、行の📤は押せないのでUIからは来ない）。不受理なら何も変えず`false`。
 *   2. `openCanvasId`が対象の識別子と同じなら開く処理を通らない。違えば`await canvasLibrary.openCanvas(識別子)`。結果が`true`でなければ`false`
 *      （書き出さず、知らせも足さない。開けなかった理由は`CanvasLibrary`の`issue`がそのまま示す）。`openCanvas`がrejectしたら`console.warn`＋`false`（知らせは足さない）。
 *      `true`でも`canvasLibrary.getState().openCanvasId`が対象と違えば`false`（防御）。
 *   3. `exportSprite()`の結果をそのまま返す（中身・ファイル名・図形0個でも空のJSを書く・失敗の通知`spriteExportFailed`・受理時に通知を消す、はすべて出力（JS）のまま）。
 *   - 書き出していない変更の印は手順3の`exportSprite()`が扱う（開けなかったときは呼ばない。開いた直後の状態が基準になる）。
 *   - `#isProcessing`は使わない（開く間の処理中は`openCanvas`自身の`busy`。手順2の`await`の後から手順3までは同期で、間に利用者の操作は入らない）。
 *   - キャンバスの切り替えは`openCanvas`だけを通す（別の切り替えの道を作らない。順序の保証・保存に失敗した変更の保持・処理中の直列化は`CanvasLibrary`のまま）。
 *   - 書き出し自体は自動保存・保存先への書き込みを起こさない（開く処理の中の切り替え前の保存は`openCanvas`の手順）。開いたまま残る。
 *
 * ■ 出力（PNG）（`exportPng`。非同期）
 *   1. 受理：開始時点の`getState()`の`loading`・`busy`が偽。不受理なら何も変えず`false`。
 *   2. `#isProcessing`を真・通知を消して通知（処理中は`busy`が真になり、メニューのファイルの項目・パレットの行のボタンが押せない）。名前は`openCanvasName ?? ''`。
 *   3. `extentReader.getAllGeometryBounds()`（見えている図形全部の線を含まない外枠。`null`＝見えている図形0個なら通知なしで`false`）→
 *      出力（JS）と同じ経路でJSのテキストを組み立て（`CodeExporter.toModuleText(SpriteSerializer.serialize(model.getItems()))`）→
 *      `await pngRenderer.render(JSのテキスト, 外枠, 幅, 高さ)`（画面外の`<canvas>`）→ `await fileIO.downloadPng(canvas, 名前)`。
 *   - 幅・高さの検査・収める計算・描き方は`pngRenderer`が持つ。本クラスは呼び出し順だけを持つ。
 *   - 図形一式・選択集合・履歴（`beginEdit`/`commitEdit`）・ビュー変換・操作モード・作成途中の図形・自動保存に触れない。
 *   - 失敗（`render`・`downloadPng`のrejectや例外）は`console.warn`＋通知`pngExportFailed`（アプリを止めない）。成功時と図形0個のときは通知を出さない。
 *   - 処理の終了時（`finally`）に`#isProcessing`を偽にして通知する。
 *
 * ■ zipで保存（`exportContainerZip`・`exportProjectZip`。非同期）
 *   1. 受理：開始時点の`getState()`（合成後）の`loading`・`busy`が偽（出力（JS）と同じ。`'unavailable'`でも受理）。不受理なら何も変えず`false`。
 *   2. `#isProcessing`を真・通知を消して通知（処理中は`busy`が真になり、メニューのファイルの項目・パレットの行のボタンが押せない）。
 *   3. 手順は注入の`zipExporter.exportContainer({ containerId, openCanvas: { id: 押した時点の`openCanvasId`, items: `model.getItems()` }, toModuleText })`に任せる。
 *      `toModuleText`は出力（JS）・出力（PNG）と同じ組み立て（`#toModuleText`）を渡す。
 *      `openCanvas`を作るのと同じ所（最初の`await`より前）で`canvasLibrary.captureExportPoint()`を取る。
 *   4. `downloaded`が真なら`canvasLibrary.markExported(result.exportedCanvasIds（配列でなければ空）, point)`を呼ぶだけ（印は持たない。例外は`console.warn`のみ。`downloaded`が偽・例外では呼ばない）。
 *      `downloaded`が真なら、注入の`characterMarks.markExported(result.exportedCharacters（配列でなければ空）)`も呼ぶ（入れたキャラクターの印を外す。印は`characterMarks`の持ち主が持つ。例外は`console.warn`のみ。
 *      `downloaded`が偽・例外では呼ばない。`characterMarks`が無いときは呼ばず今のまま）。
 *      `downloaded`が偽なら通知なしで`false`。`incompleteNames`・`blockedCharacters`・`missingParts`のどれかが1件以上なら通知`zipIncomplete`で`true`
 *      （`canvasNames`に名前を並び順のまま持つ。`blockedCharacters`・`missingParts`は空でないときだけキーを持つ）。それ以外は通知なしで`true`。
 *   5. 例外・rejectは`console.warn`＋通知`zipExportFailed`で`false`（アプリを止めない）。
 *   6. 処理の終了時（`finally`）に`#isProcessing`を偽にして通知する。
 *   - `exportProjectZip`は`canvasLibrary.getState().project`の識別子で`exportContainerZip`を呼ぶ（`project`が`null`なら呼ばずに`false`）。
 *   - 図形一式・選択集合・履歴・ビュー変換・操作モード・作成途中の図形・自動保存に触れない。
 *
 * ■ 開く（ファイル）（`openFile`）
 *   - 読み取り→`FileContentReader.readFileText`→（`kind: 'canvas'`の）判定→読み込めた場合のみ、名前の候補`fileIO.toCanvasName(ファイル名)`で次を繰り返す。
 *     `canvasLibrary.checkNewCanvasName(候補)`（開いているキャンバスのプロジェクトで判定）→ ぶつからなければ`createCanvasFromShapes(check.name, 図形)`。
 *     ぶつかれば注入の`askNameConflict({ projectName, canvasName })`の答えで分ける：`'overwrite'`なら`overwriteCanvasFromShapes(conflict.id, 図形)`、
 *     `'rename'`なら注入の`promptCanvasName(check.suggestion)`（`null`＝欄のキャンセルなら開くのをやめる。文字列ならそれを候補にして最初から確かめ直す）、
 *     `'cancel'`なら開くのをやめる。小窓・欄のキャンセルは通知を出さず`false`（下の結果の扱いを通さない）。小窓を待つ間も`#isProcessing`は真のまま。
 *   - 名前の候補の初めの値（`fileIO.toCanvasName(ファイル名)`）を`createCanvasFromShapes`の第3引数`{ fileCanvasName }`として渡す（リネームの後も同じ値。印の判定は`CanvasLibrary`）。上書きは今のまま。
 *   - 通る切り替え処理は`CanvasLibrary`の手順1〜6すべて（`CanvasLibrary`のJSDoc「■ 開く（ファイル）」を参照）。
 *     切り替え前の保存の失敗・確定手順の失敗・新しい記録を書けずに確認の小窓で「いいえ」のいずれで中止しても、
 *     キャンバス一覧に残らない。
 *   - 作成・上書きの結果の扱い（同じ1つの形）：`false`の場合、`issue`が`'writeFailed'`なら（パレットが表示するため）通知を出さない。
 *     それ以外（不受理・予期しない例外。UI上は到達しない防御）は通知`readFailed`を出す。
 *     `overwriteCanvasFromShapes`は入れ替えた後の記録の書き込みの失敗でも`true`を返す（失敗は保留・未保存・`'writeFailed'`としてパレットが示すので`readFailed`は出ない）。
 *     入れ替える前の保存の失敗は`false`かつ`'writeFailed'`（通知を出さない）。
 *   - 一部が読めない旨は`issue`の`'partialLoad'`ではなく通知`partialRead`で示す（切り替えの完了後に設定するため消されずに残る）。
 *
 * ■ 開く（ファイル）のキャラクターファイル（`FileContentReader.readFileText`の`kind: 'character'`。ファイル名の頭の印では決めない）
 *   - キャラクターファイルの読み取りは、注入の`fileKinds`（`kind: 'character'`の1件）を`readFileText`へ渡して行う。
 *   - 新しい版（`unsupportedVersion`）は通知`characterVersionUnsupported`・`false`。注入の`characterReader`が無ければ通知`readFailed`・`false`（今までと同じ）。
 *   - ある場合は`characterReader.openCharacterFile({ fileName, read })`（例外は`'failed'`）の結果：`'opened'`→`true`（キャンバスの通知は出さない）、`'canceled'`→`false`（通知なし）、
 *     `'unavailable'`→通知`characterUnavailable`、ほか→通知`characterOpenFailed`。
 *   - `#runReadOperation`が処理中を終えた直後に`characterReader.showOpenedCharacter()`を呼ぶ（処理中は`canSwitchEditorMode`がモードの切り替えを断るため、終えた後でなければ切り替えられない。例外は`console.warn`のみ）。
 *
 * ■ インポート（`importFile`）
 *   1. 受理条件の確認。開始時点の`openCanvasId`を記憶する。
 *   - キャラクターファイル（新しい版も）は図形一式に触れず通知`characterNotImportable`・`false`。
 *   2. 読み取り→`FileContentReader.readFileText`→判定。読み込み不可・図形0個なら通知を設定して終了
 *      （図形一式・選択集合・履歴・操作モード・作成途中の図形に一切触れない。`prepareInsert`より前のため作成途中の図形も残る）。
 *   3. キャンバスの同一性の確認：`canvasLibrary.getState()`の値で、`openCanvasId`が開始時点と同じ、かつ`loading`・`busy`でないこと。
 *      外れていれば何も追加せず`console.warn`＋通知`readFailed`。
 *      ※ 手順3は`#isProcessing`が真の間に走るため、本クラスの`getState()`の合成後の`busy`で判定してはならない（常に真になる）。
 *   4. `prepareInsert()`（進行中の入力操作の中断と選択モードへの切り替え。実体は注入される）。
 *   5. `inserter.insertDocument(DocumentSerializer.serialize(読めた図形), 0, 0)`（ファイル内の座標のまま。ビュー変換に触れない）。
 *      新しいid・追加（入る位置はShapeInserterが決める＝描き込む先（行の上・フォルダの中・一番下。無ければ最前面））・追加した図形のみの選択・1件の編集操作の記録・自動保存は`insertDocument`の既存の働きに任せる。
 *      読めた図形だけを作業データへ戻して渡すことで、`insertDocument`内の再デシリアライズでスキップの`console.warn`が重複しない。
 *   6. スキップが1件以上なら通知`partialRead`（件数は判定時と`insertDocument`の合計）。
 *   - 手順3の同一性の確認から手順5までは`await`を挟まない同期区間。
 *
 * ■ ドロップの読み込み（`importDrop`。非同期。落としたファイル・フォルダ）
 *   1. 受理：開始時点の`getState()`（合成後）の`loading`・`busy`が偽。不受理なら何も変えず`false`。
 *   2. `#isProcessing`を真・通知を消して通知（処理中は`busy`が真になり、メニューのファイルの項目・パレットの操作が押せない。キャンバスの編集は止めない）。開始時点の`openCanvasId`を記憶する。
 *   3. 手順は注入の`dropImporter.run({ captured, shiftKey, skipsImages, readFile, importItems })`に任せ、`true`。`shiftKey`・`skipsImages`（第3引数`options`）は`true`だけが真。
 *      `readFile`は読み取り＋判定（`#readForDrop`。`openFile`・`importFile`と同じ`#readResult`・`#classifyRead`。中身がキャラクターファイルなら作らず、読んだ中身を`kind: 'character'`（新しい版は`'newerCharacter'`）で手順へ返す）、
 *      `importItems`は図形の追加（`#insertItems`。`importFile`と同じ関数。同一性の確認は開始時点のキャンバスで行う）。型は`CanvasDropImporter.js`の`DropReadOutcome`・`DropInsertOutcome`。
 *   4. 例外・rejectは`console.warn`して`false`（知らせ欄は使わない。ドロップの知らせは一覧の小窓）。
 *   5. 処理の終了時（`finally`）に`#isProcessing`を偽にして通知する。
 *   6. 処理中を終えた直後に`characterReader.showOpenedCharacter()`を呼ぶ（手順がキャラクターを開いていればキャラクターエディタへ切り替わる。処理中は`canSwitchEditorMode`が断るため終えた後。例外のときも呼ぶ。不受理では呼ばない。出す予定が無ければ何も起きない）。
 *   - `readFile`・`importItems`は通知（`#notice`）を出さない。読み取り・判定・追加は`openFile`・`importFile`と同じ関数を通る（別の経路を作らない）。
 *
 * ■ 読み込みの判定の表（`#classifyRead`。`FileContentReader.readFileText`の`kind: 'canvas'`の`result`で判定し、作業データ自体の`shapes`は参照しない。`kind: 'character'`は上の■のとおり。ドロップの読み込みでは`#readForDrop`が判定せずに手順へ返す）
 *   - 「ファイルの`shapes`が1個以上か」は`result.shapes.length + result.skipped.length`で分かる。
 *   | 場面 | 判定 | 分類 | 開く | インポート | 通知 |
 *   | ファイルを読み取れない・JSから取り出せない・埋め込まれたデータをJSONとして解析できない・本アプリのスプライトでない・書き出し形式の版が範囲外・`source`が読めない・`source`が無く`elements`が配列でない・`ok: false`（形式違い・非対応の版を含む） | `result === null`または`!result.ok` | 読み込み不可 | 何も変えない | 何も変えない | readFailed |
 *   | 図形がすべて読めない | `shapes`が0個かつ`skipped`が1件以上 | 読み込み不可 | 何も変えない（新しいキャンバスを作らない） | 何も変えない | readFailed |
 *   | 図形が0個の正しいファイル（フォルダだけのファイルも空と同じ） | `shapes`・`skipped`とも0件 | 空 | 空のキャンバスとして開く | 何も変えない | 開く：なし／インポート：noShapes |
 *   | 一部の図形が読めない | `shapes`が1個以上かつ`skipped`が1件以上 | 一部 | 読めた図形で開く | 読めた図形を追加する | partialRead |
 *   | すべて読めた | `shapes`が1個以上かつ`skipped`が0件 | 全部 | 開く | 追加する | なし |
 *   - `DocumentSerializer`の`error`の文字列は利用者向けの文言に出さない。JSONの解析は`FileContentReader`に任せる（スプライトの判別・`source`の取り出し・`source`が無いときの`elements`からの組み立ても。本クラスはスプライト形式を知らない）。
 *
 * ■ 通知の持ち方と解除条件
 *   - `CanvasLibrary`の`issue`とは別に、本クラスが`#notice`として保持する（`issue`は`'unavailable'`・`'writeFailed'`・`'partialLoad'`で
 *     解除条件が異なるため種類を足さない）。パレットは両方を独立に表示する。
 *   - 解除：(1)次のファイル操作の開始時（出力（JS）・出力（PNG）・zipで保存は受理時、開く・インポート・ドロップの読み込みはファイルが選ばれ（落とされ）受理された時点。小窓のキャンセルでは消えない）。
 *     (2)キャンバスの切り替えの成功時（`canvasLibrary.onChange`の中で`openCanvasId`の変化を検知して消す）。
 *   - 成功時（問題なく完了）には通知を出さない。
 *   - 下絵の通知（`underlayReadFailed`・`underlaySaveFailed`。`reportUnderlayNotice`）も同じ`#notice`の欄に出て、解除条件も同じ。
 *   - 保存データの消去の失敗の通知（`savedDataEraseFailed`。`reportSavedDataEraseFailed`。呼ぶのは`SavedDataEraser`の注入）も同じ`#notice`の欄に出て、解除条件も同じ。
 *   - プロジェクトの中の音を消せなかった通知（`projectSoundsDeleteFailed`。`reportProjectSoundsDeleteFailed`。呼ぶのは`SoundLibrary`の注入）も同じ`#notice`の欄に出て、解除条件も同じ。
 *
 * ■ 読み取り・出力（PNG）・zipで保存・ドロップの読み込み・キャラクターの書き出し中の扱い
 *   - 読み取りの開始から完了まで、および出力（PNG）・zipで保存・ドロップの読み込みの開始から完了まで`#isProcessing`を真にし、`getState().busy`を真にする（パレットの全操作が押せなくなり、
 *     読み取りの間にキャンバスの切り替え等は始まらない）。図形の編集（キャンバスの操作・ショートカット）は止めない。
 *   - キャラクターの書き出し（キャラクターだけ・一式。手順と知らせ・印はキャラクター側）も、`runExclusiveTask`で同じ`#isProcessing`を使う（処理中の持ち主は本クラスだけ）。
 *     `runExclusiveTask`は知らせ（`#notice`）に触れない。
 *
 * ■ スプライトのJSの組み立て（`buildSpriteModule`）
 *   - `SpriteSerializer.serialize`を1回だけ呼び、`CodeExporter.toModuleText`のテキストと`bounds`（`serialize`の値。線を含む外枠。図形0個は`null`）を返す。
 *     出力（JS）・出力（PNG）・zipで保存・キャラクターの書き出しのJSの組み立ての1か所（`#toModuleText`はこの`text`）。
 *
 * ■ 失敗で止めない
 *   - `openFile`・`importFile`は`Promise`をrejectしない（予期しない例外は`console.warn`＋通知`readFailed`）。`exportSprite`は例外を投げない。`exportCanvasSprite`・`exportPng`・`exportContainerZip`・`exportProjectZip`は`Promise`をrejectしない。
 *     `importDrop`も`Promise`をrejectしない（`dropImporter`の例外・rejectは`console.warn`＋`false`）。
 *     ただしこの保証は、`#notifyChange`経由で呼ばれるリスナー（表示同期）が例外を投げた場合を除く（リスナーの例外は捕捉しない）。
 *
 * ■ 依存の制約
 *   - importは`DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`FileContentReader`のみ。`fileIO`・`canvasLibrary`・`inserter`・`model`・`extentReader`・`pngRenderer`・`zipExporter`・`dropImporter`・`prepareInsert`・`askNameConflict`・`promptCanvasName`・`characterReader`・`fileKinds`は注入で受け取る（`extentReader`・`pngRenderer`・`zipExporter`・`dropImporter`・`askNameConflict`・`promptCanvasName`・`characterReader`はここでは検査しない。`characterReader`は任意で、無ければキャラクターファイルは今までどおり読み込み不可。`main.js`は必ず渡す。`fileKinds`は任意で、省くとスプライトのJSだけを読む）。
 *   - `CanvasDropImporter.js`は型参照（JSDocの`import('./CanvasDropImporter.js').…`）だけで使い、実行時には読み込まない。
 *   - DOMに触れない。操作モードを知らない（`prepareInsert`は中立な注入関数）。図形種別の分岐・図形固有のプロパティ名・図形のid形式・
 *     キャンバスの識別子の形式を持たない。作業データは不透明に扱う。`window`へ公開しない。
 *   - 履歴に記録するのはインポートのみ（`ShapeInserter`の経路で1件）。`HistoryManager`を直接呼ばない。
 */
export class CanvasFileOperations {
    /**
     * ファイルの読み取りとスプライトのJS・PNGのダウンロード（`downloadSpriteModule`・`downloadPng`・`readText`・`getFileName`・`toCanvasName`のみ使用）。
     * @type {{downloadSpriteModule: Function, downloadPng: Function, readText: Function, getFileName: Function, toCanvasName: Function}}
     */
    #fileIO;

    /**
     * キャンバス一覧の管理（`checkNewCanvasName`・`createCanvasFromShapes`・`overwriteCanvasFromShapes`・`openCanvas`・`captureExportPoint`・`markExported`・`getState`・`onChange`のみ使用）。
     * @type {{checkNewCanvasName: Function, createCanvasFromShapes: Function, overwriteCanvasFromShapes: Function, openCanvas: Function, captureExportPoint: Function, markExported: Function, getState: Function, onChange: Function}}
     */
    #canvasLibrary;

    /**
     * 作業データの図形追加（`insertDocument`のみ使用）。
     * @type {{insertDocument: Function}}
     */
    #inserter;

    /**
     * 図形一式の読み取り元（`getItems`のみ使用。アイテムの入れ子を作業データ・スプライトへ渡す）。
     * @type {{getItems: Function}}
     */
    #model;

    /**
     * 見えている図形全部の線を含まない外枠の照会（`getAllGeometryBounds`のみ使用。`ShapeExtentReader`）。
     * @type {{getAllGeometryBounds: Function}}
     */
    #extentReader;

    /**
     * JSのテキストからPNG用の`<canvas>`を描く（`render`のみ使用。`SpriteRasterizer`）。
     * @type {{render: Function}}
     */
    #pngRenderer;

    /**
     * zipで保存の手順（`exportContainer`のみ使用。`CanvasZipExporter`）。
     * @type {{exportContainer: Function}}
     */
    #zipExporter;

    /**
     * zipに入れたキャラクターの書き出していない変更の印を外す口（`markExported`のみ使用。`CharacterExportMarks`。無ければ印に触れない）。
     * @type {{markExported: Function}|undefined}
     */
    #characterMarks;

    /**
     * ドロップの読み込みの手順（`run`のみ使用。`CanvasDropImporter`）。
     * @type {{run: Function}}
     */
    #dropImporter;

    /**
     * インポートの前提（進行中の入力操作の中断と選択モード）を整える注入関数。
     * @type {Function}
     */
    #prepareInsert;

    /**
     * 開く（ファイル）で名前がぶつかったときの小窓（`CanvasNameConflictDialog.ask`）。
     * @type {Function}
     */
    #askNameConflict;

    /**
     * リネームの欄（`CanvasPalette.promptCanvasName`）。
     * @type {Function}
     */
    #promptCanvasName;

    /**
     * 開く（ファイル）でキャラクターファイルを開く口と、処理中の後にキャラクターエディタを出す口（`openCharacterFile`・`showOpenedCharacter`のみ使用。無ければ今のまま）。
     * @type {{openCharacterFile: Function, showOpenedCharacter: Function}|undefined}
     */
    #characterReader;

    /**
     * スプライトのJS以外のファイルの種類の読み取り（`FileContentReader.readFileText`へそのまま渡す）。
     * @type {import('../io/FileContentReader.js').FileKindReader[]}
     */
    #fileKinds;

    /**
     * ファイル操作の通知（無ければnull）。
     * @type {FileNotice|null}
     */
    #notice = null;

    /**
     * 読み取り・出力（PNG）・zipで保存・ドロップの読み込みの開始から完了までの処理中か。
     * @type {boolean}
     */
    #isProcessing = false;

    /**
     * 直前に確認した開いているキャンバスの識別子（切り替えの検知用）。
     * @type {string|null}
     */
    #lastOpenCanvasId;

    /**
     * 状態の変化時に呼び出されるリスナー群。
     * @type {Function[]}
     */
    #listeners = [];

    /**
     * @param {Object} deps 依存
     * @param {Object} deps.fileIO ファイルの読み取りとスプライトのJSのダウンロード（`DocumentFileIO`）
     * @param {Object} deps.canvasLibrary キャンバス一覧の管理（`CanvasLibrary`。`checkNewCanvasName`・`createCanvasFromShapes`・`overwriteCanvasFromShapes`・`openCanvas`・`captureExportPoint`・`markExported`・`getState`・`onChange`を使う）
     * @param {Object} deps.inserter 作業データの図形追加（`ShapeInserter`）
     * @param {Object} deps.model 図形一式の読み取り元（`VectorModel`。`getItems`のみ使用）
     * @param {Object} [deps.extentReader] 見えている図形全部の線を含まない外枠の照会（`ShapeExtentReader`。出力（PNG）で使う。ここでは検査しない）
     * @param {Object} [deps.pngRenderer] JSのテキストからPNG用の`<canvas>`を描く（`SpriteRasterizer`。出力（PNG）で使う。ここでは検査しない）
     * @param {Object} [deps.zipExporter] zipで保存の手順（`CanvasZipExporter`。`exportContainer`のみ使用。ここでは検査しない）
     * @param {Object} [deps.characterMarks] zipに入れたキャラクターの印を外す口（`CharacterExportMarks`。`markExported`のみ使用。無ければ今のまま。ここでは検査しない）
     * @param {Object} [deps.dropImporter] ドロップの読み込みの手順（`CanvasDropImporter`。`run`のみ使用。ここでは検査しない）
     * @param {Function} deps.prepareInsert インポートの前提を整える関数（実体は選択モードへの切り替え。本クラスは操作モードを知らない）
     * @param {Function} [deps.askNameConflict] `({ projectName, canvasName }) => Promise<'overwrite'|'rename'|'cancel'>`（開く（ファイル）で名前がぶつかったときの小窓。ここでは検査しない）
     * @param {Function} [deps.promptCanvasName] `(initialName: string|null) => string|null`（リネームの欄。`null`は欄のキャンセル。ここでは検査しない）
     * @param {Object} [deps.characterReader] キャラクターファイルを開く口（`openCharacterFile({ fileName, read }) => Promise<'opened'|'canceled'|'unavailable'|'failed'>`・`showOpenedCharacter() => boolean`。無ければ今のまま。ここでは検査しない）
     * @param {import('../io/FileContentReader.js').FileKindReader[]} [deps.fileKinds] スプライトのJS以外のファイルの種類の読み取り（省くと空の並びで、スプライトのJSだけを読む。ここでは検査しない）
     * @throws {Error} `prepareInsert`が関数でない場合
     */
    constructor({ fileIO, canvasLibrary, inserter, model, extentReader, pngRenderer, zipExporter, characterMarks, dropImporter, prepareInsert, askNameConflict, promptCanvasName, characterReader, fileKinds = [] }) {
        if (typeof prepareInsert !== 'function') {
            throw new Error('CanvasFileOperations: prepareInsertは関数である必要があります');
        }
        this.#fileIO = fileIO;
        this.#canvasLibrary = canvasLibrary;
        this.#inserter = inserter;
        this.#model = model;
        this.#extentReader = extentReader;
        this.#pngRenderer = pngRenderer;
        this.#zipExporter = zipExporter;
        this.#characterMarks = characterMarks;
        this.#dropImporter = dropImporter;
        this.#prepareInsert = prepareInsert;
        this.#askNameConflict = askNameConflict;
        this.#promptCanvasName = promptCanvasName;
        this.#characterReader = characterReader;
        this.#fileKinds = fileKinds;
        this.#lastOpenCanvasId = canvasLibrary.getState().openCanvasId;
        canvasLibrary.onChange(() => this.#handleLibraryChange());
    }

    /**
     * 出力（JS）：開いているキャンバスをスプライトのJS（`<名前>.js`）としてダウンロードする
     * （同期。例外は投げない。ただしリスナー（表示同期）の例外を除く）。
     * 受理条件を満たさなければ何も変えず`false`。受理時にファイル操作の通知を消す。
     * JSのテキストを組み立ててからダウンロードする。失敗時は通知`spriteExportFailed`。
     * 出力の形はスプライトのJS1つだけで、形式を選ぶ小窓は出さない。複数キャンバスの一括出力、SVGなどほかの形式の出力は持たない（PNGは`exportPng`）。
     * @returns {boolean} JSをダウンロードしたか
     */
    exportSprite() {
        const state = this.getState();
        if (state.loading || state.busy) {
            return false;
        }
        if (this.#notice !== null) {
            this.#notice = null;
            this.#notifyChange();
        }
        try {
            const items = this.#model.getItems();
            const point = this.#canvasLibrary.captureExportPoint();
            const moduleText = CanvasFileOperations.#toModuleText(items);
            const canvasName = state.openCanvasName ?? '';
            this.#fileIO.downloadSpriteModule(moduleText, canvasName);
            this.#markExported([point.canvasId], point);
            return true;
        } catch (error) {
            console.warn('CanvasFileOperations: 出力（JS）に失敗しました', error);
            this.#notice = { kind: 'spriteExportFailed', fileName: null, skippedCount: 0 };
            this.#notifyChange();
            return false;
        }
    }

    /**
     * 書き出した後に`canvasLibrary.markExported`を呼ぶ（印は`CanvasLibrary`が持つ。ここは口を呼ぶだけ）。
     * 例外は`console.warn`のみで、書き出しの結果・知らせを変えない。
     * @param {Array<string|null>} canvasIds 書き出したキャンバスの識別子
     * @param {{canvasId: string|null, historyToken: number}} point 書き出した時点（`captureExportPoint`の値）
     * @returns {void}
     */
    #markExported(canvasIds, point) {
        try {
            this.#canvasLibrary.markExported(canvasIds, point);
        } catch (error) {
            console.warn('CanvasFileOperations: 書き出した印の更新に失敗しました', error);
        }
    }

    /**
     * 行からの出力（JS）：キャンバスの一覧の行の📤。対象が開いていなければ`openCanvas`で開いてから、`exportSprite`と同じ書き出しをする（非同期。rejectしない。ただしリスナー（表示同期）の例外を除く）。
     * 受理条件（`loading`・`busy`が偽）を満たさなければ何も変えず`false`。開けなかったときは書き出さず、知らせも足さず`false`。
     * @param {string} canvasId 書き出すキャンバスの識別子
     * @returns {Promise<boolean>} JSをダウンロードしたか
     */
    async exportCanvasSprite(canvasId) {
        const state = this.getState();
        if (state.loading || state.busy) {
            return false;
        }
        if (state.openCanvasId !== canvasId) {
            try {
                const opened = await this.#canvasLibrary.openCanvas(canvasId);
                if (opened !== true) {
                    return false;
                }
            } catch (error) {
                console.warn('CanvasFileOperations: 行からの出力（JS）でキャンバスを開けませんでした', error);
                return false;
            }
            if (this.#canvasLibrary.getState().openCanvasId !== canvasId) {
                return false;
            }
        }
        return this.exportSprite();
    }

    /**
     * 保存データの消去に失敗した通知（`savedDataEraseFailed`）を出す（同期。例外は投げない。ただしリスナー（表示同期）の例外を除く）。
     * 呼ぶのは消去の手順（`SavedDataEraser`の注入）。解除条件はほかの通知と同じ。`busy`には触れない。
     * @returns {void}
     */
    reportSavedDataEraseFailed() {
        this.#notice = { kind: 'savedDataEraseFailed', fileName: null, skippedCount: 0 };
        this.#notifyChange();
    }

    /**
     * プロジェクトは削除したが中の音を消せなかった通知（`projectSoundsDeleteFailed`）を出す（同期。例外は投げない。ただしリスナー（表示同期）の例外を除く）。
     * 呼ぶのはプロジェクトの削除の手順（`SoundLibrary`の注入）。解除条件はほかの通知と同じ。`busy`には触れない。
     * @returns {void}
     */
    reportProjectSoundsDeleteFailed() {
        this.#notice = { kind: 'projectSoundsDeleteFailed', fileName: null, skippedCount: 0 };
        this.#notifyChange();
    }

    /**
     * 下絵の通知を出す・消す（同期。例外は投げない。ただしリスナー（表示同期）の例外を除く）。
     * 呼ぶのは下絵の状態の持ち主（`main.js`が注入）。下絵の読み込みの受け付けで`null`を渡して消す（「次のファイル操作の開始時に消す」に合わせる）。
     * 解除条件はほかの通知と同じ（次のファイル操作の開始時・キャンバスの切り替えの成功時）。`busy`には触れない。
     * @param {'underlayReadFailed'|'underlaySaveFailed'|null} kind 通知の種類。`null`は消す（通知が無ければ何もしない）。それ以外の値は何もしない
     * @returns {void}
     */
    reportUnderlayNotice(kind) {
        if (kind === 'underlayReadFailed' || kind === 'underlaySaveFailed') {
            this.#notice = { kind, fileName: null, skippedCount: 0 };
            this.#notifyChange();
            return;
        }
        if (kind === null && this.#notice !== null) {
            this.#notice = null;
            this.#notifyChange();
        }
    }

    /**
     * zipで保存：指定のプロジェクト・フォルダの中のキャンバスを、フォルダの構成のままJSにして、zip 1つでダウンロードする
     * （非同期。rejectしない。ただしリスナー（表示同期）の例外を除く）。手順は注入の`zipExporter`に任せる（本クラスのJSDocの「■ zipで保存」を参照）。
     * 受理条件を満たさなければ何も変えず`false`。受理時にファイル操作の通知を消す。
     * 全部を入れられなかったキャンバス・同じ名前で除いたキャラクター・絵が無いパーツのどれかがあれば通知`zipIncomplete`、
     * `downloaded`が真なら入れたキャラクターの印を注入の`characterMarks`で外す（無ければ今のまま）、失敗時は通知`zipExportFailed`。
     * @param {string} containerId プロジェクトまたはフォルダの識別子
     * @returns {Promise<boolean>} zipをダウンロードしたか
     */
    async exportContainerZip(containerId) {
        const state = this.getState();
        if (state.loading || state.busy) {
            return false;
        }
        this.#isProcessing = true;
        this.#notice = null;
        this.#notifyChange();
        try {
            const openCanvas = { id: state.openCanvasId, items: this.#model.getItems() };
            const point = this.#canvasLibrary.captureExportPoint();
            const result = await this.#zipExporter.exportContainer({
                containerId,
                openCanvas,
                toModuleText: (items) => CanvasFileOperations.#toModuleText(items)
            });
            if (!result.downloaded) {
                return false;
            }
            this.#markExported(Array.isArray(result.exportedCanvasIds) ? result.exportedCanvasIds : [], point);
            this.#markCharactersExported(result.exportedCharacters);
            const blocked = Array.isArray(result.blockedCharacters) ? result.blockedCharacters : [];
            const missing = Array.isArray(result.missingParts) ? result.missingParts : [];
            if (result.incompleteNames.length > 0 || blocked.length > 0 || missing.length > 0) {
                const notice = { kind: 'zipIncomplete', fileName: null, skippedCount: 0, canvasNames: [...result.incompleteNames] };
                if (blocked.length > 0) {
                    notice.blockedCharacters = [...blocked];
                }
                if (missing.length > 0) {
                    notice.missingParts = [...missing];
                }
                this.#notice = notice;
            }
            return true;
        } catch (error) {
            console.warn('CanvasFileOperations: zipで保存できませんでした', error);
            this.#notice = { kind: 'zipExportFailed', fileName: null, skippedCount: 0 };
            return false;
        } finally {
            this.#isProcessing = false;
            this.#notifyChange();
        }
    }

    /**
     * zipに入れたキャラクターの印を、注入の`characterMarks.markExported`で外す（口を呼ぶだけ。`characterMarks`が無いときは何もしない）。
     * 例外は`console.warn`のみで、書き出しの結果・知らせを変えない。
     * @param {unknown} exportedCharacters `ZipExportResult.exportedCharacters`（配列でなければ空として扱う）
     */
    #markCharactersExported(exportedCharacters) {
        if (!this.#characterMarks) {
            return;
        }
        try {
            this.#characterMarks.markExported(Array.isArray(exportedCharacters) ? exportedCharacters : []);
        } catch (error) {
            console.warn('CanvasFileOperations: キャラクターの書き出していない変更の印を外せませんでした', error);
        }
    }

    /**
     * zipで保存（開いているプロジェクト）：開いているプロジェクトを`exportContainerZip`でzipにする（非同期。rejectしない）。
     * `canvasLibrary.getState().project`が`null`なら何もせず`false`。
     * @returns {Promise<boolean>} zipをダウンロードしたか
     */
    async exportProjectZip() {
        const project = this.#canvasLibrary.getState().project;
        if (project === null || project === undefined) {
            return false;
        }
        return this.exportContainerZip(project.id);
    }

    /**
     * 出力（PNG）：見えている図形全部を、指定の幅・高さのPNG（`<名前>.png`）としてダウンロードする
     * （非同期。rejectしない。ただしリスナー（表示同期）の例外を除く）。
     * 受理条件を満たさなければ何も変えず`false`。受理時にファイル操作の通知を消す。見えている図形が0個なら通知なしで`false`。
     * 失敗時は通知`pngExportFailed`。成功時は通知を出さない。手順は本クラスのJSDocの「■ 出力（PNG）」を参照。
     * @param {number} width 出力の幅（px。検査は`pngRenderer`が行う）
     * @param {number} height 出力の高さ（px。検査は`pngRenderer`が行う）
     * @returns {Promise<boolean>} PNGをダウンロードしたか
     */
    async exportPng(width, height) {
        const state = this.getState();
        if (state.loading || state.busy) {
            return false;
        }
        this.#isProcessing = true;
        this.#notice = null;
        this.#notifyChange();
        const canvasName = state.openCanvasName ?? '';
        try {
            const bounds = this.#extentReader.getAllGeometryBounds();
            if (bounds === null) {
                return false;
            }
            const moduleText = CanvasFileOperations.#toModuleText(this.#model.getItems());
            const canvas = await this.#pngRenderer.render(moduleText, bounds, width, height);
            await this.#fileIO.downloadPng(canvas, canvasName);
            return true;
        } catch (error) {
            console.warn('CanvasFileOperations: 出力（PNG）に失敗しました', error);
            this.#notice = { kind: 'pngExportFailed', fileName: null, skippedCount: 0 };
            return false;
        } finally {
            this.#isProcessing = false;
            this.#notifyChange();
        }
    }

    /**
     * ファイルを新しいキャンバスとして開く（キャンバス一覧へ登録して開いているキャンバスと入れ替える）。rejectしない（リスナーの例外を除く）。
     * @param {File} file 開くファイル（不透明に扱い、`fileIO`へ渡すのみ）
     * @returns {Promise<boolean>} 新しいキャンバスとして開いたか
     */
    async openFile(file) {
        return this.#runReadOperation(
            file,
            (state) => state.canManage,
            async (read, fileName) => {
                if (read.kind === 'character') {
                    return this.#openCharacterRead(read, fileName);
                }
                const result = read.result;
                const classification = CanvasFileOperations.#classifyRead(result);
                if (classification.kind === 'unreadable') {
                    this.#notice = { kind: 'readFailed', fileName, skippedCount: 0 };
                    return false;
                }
                const fileCanvasName = this.#fileIO.toCanvasName(fileName);
                let candidate = fileCanvasName;
                let opened = false;
                // 名前の確かめ → ぶつからなければ作成／ぶつかれば小窓（上書き・リネーム・キャンセル）。リネームは確定した名前で最初からもう一度確かめる
                for (;;) {
                    const check = this.#canvasLibrary.checkNewCanvasName(candidate);
                    if (check.conflict === null) {
                        opened = await this.#canvasLibrary.createCanvasFromShapes(check.name, result.items, { fileCanvasName });
                        break;
                    }
                    const answer = await this.#askNameConflict({
                        projectName: check.projectName,
                        canvasName: check.conflict.name
                    });
                    if (answer === 'overwrite') {
                        opened = await this.#canvasLibrary.overwriteCanvasFromShapes(check.conflict.id, result.items);
                        break;
                    }
                    if (answer !== 'rename') {
                        return false;
                    }
                    const renamed = this.#promptCanvasName(check.suggestion);
                    if (typeof renamed !== 'string') {
                        return false;
                    }
                    candidate = renamed;
                }
                if (!opened) {
                    if (this.#canvasLibrary.getState().issue !== 'writeFailed') {
                        this.#notice = { kind: 'readFailed', fileName, skippedCount: 0 };
                    }
                    return false;
                }
                if (classification.kind === 'partial') {
                    this.#notice = { kind: 'partialRead', fileName, skippedCount: classification.skippedCount };
                }
                return true;
            }
        );
    }

    /**
     * ファイルの図形を開いているキャンバスへ追加する（ファイル内の座標のまま）。rejectしない（リスナーの例外を除く）。
     * `insertDocument`は引数なしの`(…, 0, 0)`で呼び、`place`・`asUnits`は使わない。そのためインポートの後の選択は図形だけで、
     * フォルダだけのファイルは何も入らない（通知`noShapes`）。
     * @param {File} file インポートするファイル（不透明に扱い、`fileIO`へ渡すのみ）
     * @returns {Promise<boolean>} 図形を追加したか
     */
    async importFile(file) {
        const startCanvasId = this.#canvasLibrary.getState().openCanvasId;
        return this.#runReadOperation(
            file,
            () => true,
            async (read, fileName) => {
                if (read.kind === 'character') {
                    this.#notice = { kind: 'characterNotImportable', fileName, skippedCount: 0 };
                    return false;
                }
                const result = read.result;
                const classification = CanvasFileOperations.#classifyRead(result);
                if (classification.kind === 'unreadable') {
                    this.#notice = { kind: 'readFailed', fileName, skippedCount: 0 };
                    return false;
                }
                if (classification.kind === 'empty') {
                    this.#notice = { kind: 'noShapes', fileName, skippedCount: 0 };
                    return false;
                }
                const outcome = this.#insertItems(result.items, startCanvasId);
                if (!outcome.inserted) {
                    this.#notice = { kind: 'readFailed', fileName, skippedCount: 0 };
                    return false;
                }
                const skippedCount = result.skipped.length + outcome.skippedCount;
                if (skippedCount > 0) {
                    this.#notice = { kind: 'partialRead', fileName, skippedCount };
                }
                return true;
            }
        );
    }

    /**
     * ドロップの読み込み：落としたファイル・フォルダを読み込む（非同期。rejectしない。ただしリスナー（表示同期）の例外を除く）。
     * 受理条件（`loading`・`busy`が偽。`'unavailable'`でも受理）を満たさなければ何も変えず`false`。受理時にファイル操作の通知を消し、処理中にする。
     * 手順は注入の`dropImporter.run`に任せる（本クラスのJSDocの「■ ドロップの読み込み」を参照）。例外・rejectは`console.warn`して`false`。
     * @param {import('../io/DroppedItemReader.js').CapturedDrop} captured `drop`のイベントの中で取り出した落とした物（不透明に扱い、手順へ渡すのみ）
     * @param {boolean} shiftKey `Shift`を押して落としたか（`true`だけが真。手順へ`true`・`false`で渡す）
     * @param {{skipsImages?: boolean}} [options] `skipsImages`：画像を下絵にしないか（`true`だけが真。手順へ`true`・`false`で渡す）
     * @returns {Promise<boolean>} 手順を最後まで実行したか（不受理・例外は`false`）
     */
    async importDrop(captured, shiftKey, options = {}) {
        const state = this.getState();
        if (state.loading || state.busy) {
            return false;
        }
        this.#isProcessing = true;
        this.#notice = null;
        this.#notifyChange();
        const startCanvasId = state.openCanvasId;
        let handled = false;
        try {
            await this.#dropImporter.run({
                captured,
                shiftKey: shiftKey === true,
                skipsImages: options?.skipsImages === true,
                readFile: (file) => this.#readForDrop(file),
                importItems: (items) => this.#insertItems(items, startCanvasId)
            });
            handled = true;
        } catch (error) {
            console.warn('CanvasFileOperations: ドロップの読み込み中に予期しないエラーが発生しました', error);
        } finally {
            this.#isProcessing = false;
            this.#notifyChange();
        }
        this.#showOpenedCharacter();
        return handled;
    }

    /**
     * 図形一式のアイテムからスプライトのJSのテキストと外枠を組み立てる（状態に触れない。例外は`serialize`・`toModuleText`のまま投げる）。
     * 出力（JS）・出力（PNG）・zipで保存・キャラクターの書き出しのJSの組み立ての1か所。`SpriteSerializer.serialize`を1回だけ呼ぶ。
     * @param {Array} items `model.getItems()`の値（書き換えない）
     * @returns {{text: string, bounds: ({minX: number, minY: number, maxX: number, maxY: number}|null)}} スプライトのJSのテキストと、`serialize`の`bounds`（図形0個は`null`）
     */
    buildSpriteModule(items) {
        return CanvasFileOperations.#buildSpriteModule(items);
    }

    /**
     * キャラクターの書き出しに処理中を貸す：受理されれば`#isProcessing`を真にして通知し、`task`を同じ同期区間で呼んで待ち、終わりに（`finally`）偽にして通知する。
     * 受理は開始時点の合成後の`loading`・`busy`が偽のとき。不受理なら`task`を呼ばず`{ accepted: false }`。
     * 知らせ（`#notice`）には触れない（知らせ・印はキャラクター側が持つ）。`task`はrejectしないこと（したらそのまま投げる。処理中は戻す）。
     * 処理中は`getState().busy`が真になり、メニューのファイルの項目・パレットの操作が止まる（図形の編集は止めない）。
     * @param {() => (*|Promise<*>)} task 処理中に行う手順（最初の`await`の前の取得は呼ばれた同期区間で行える）
     * @returns {Promise<{accepted: boolean, value: *}>} 受理したか・`task`の結果（不受理なら`value`は`undefined`）
     */
    async runExclusiveTask(task) {
        const state = this.getState();
        if (state.loading || state.busy) {
            return { accepted: false, value: undefined };
        }
        this.#isProcessing = true;
        this.#notifyChange();
        try {
            const value = await task();
            return { accepted: true, value };
        } finally {
            this.#isProcessing = false;
            this.#notifyChange();
        }
    }

    /**
     * 現在の状態を返す（毎回新しいオブジェクト）。`canvasLibrary.getState()`に`busy`の合成と`fileNotice`を加える。
     * @returns {CanvasFileOperationsState}
     */
    getState() {
        const libraryState = this.#canvasLibrary.getState();
        return {
            ...libraryState,
            busy: libraryState.busy || this.#isProcessing,
            fileNotice: this.#notice
        };
    }

    /**
     * 状態の変化時（`canvasLibrary.onChange`の転送を含む）に呼び出されるリスナーを登録する。
     * @param {Function} listener 登録するリスナー（関数以外は無視する）
     */
    onChange(listener) {
        if (typeof listener === 'function') {
            this.#listeners.push(listener);
        }
    }

    /**
     * 開く（ファイル）・インポートの共通の流れ。
     * 受理判定 → 処理中にして通知を消す → 読み取り＋デシリアライズ → `apply` → 完了。rejectしない（リスナーの例外を除く）。
     * @param {File} file 対象のファイル
     * @param {(state: CanvasFileOperationsState) => boolean} canAccept 操作固有の受理条件（共通の`loading`・`busy`の判定に加えて評価）
     * @param {(read: import('../io/FileContentReader.js').FileReadResult, fileName: string) => Promise<boolean>} apply 読み取り結果（読み取り失敗は`{ kind: 'canvas', result: null }`）を受けて実行する処理
     * @returns {Promise<boolean>} `apply`の結果（不受理・例外は`false`）
     */
    async #runReadOperation(file, canAccept, apply) {
        const state = this.getState();
        if (state.loading || state.busy || !canAccept(state)) {
            return false;
        }
        this.#isProcessing = true;
        this.#notice = null;
        this.#notifyChange();
        let fileName = '';
        let outcome = false;
        try {
            fileName = this.#fileIO.getFileName(file);
            const read = await this.#readResult(file);
            outcome = await apply(read, fileName);
        } catch (error) {
            console.warn('CanvasFileOperations: ファイル操作中に予期しないエラーが発生しました', error);
            this.#notice = { kind: 'readFailed', fileName, skippedCount: 0 };
            outcome = false;
        } finally {
            this.#isProcessing = false;
            this.#notifyChange();
        }
        this.#showOpenedCharacter();
        return outcome;
    }

    /**
     * 開く（ファイル）でキャラクターファイルと分かった読み取り結果を、注入の`characterReader`へ渡す（`#runReadOperation`の処理中に呼ばれる）。
     * 新しい版は`characterVersionUnsupported`、口が無ければ`readFailed`（今までと同じ）。
     * `characterReader.openCharacterFile`の結果は次のとおり対応させる。`'opened'`→真・知らせなし、`'canceled'`→偽・知らせなし、
     * `'unavailable'`→偽・`characterUnavailable`、ほか（`'failed'`・例外・未知の値）→偽・`characterOpenFailed`。
     * @param {{kind: 'character', result: Object}} read `FileContentReader.readFileText`の結果
     * @param {string} fileName ファイル名
     * @returns {Promise<boolean>} キャラクターを開いたか
     */
    async #openCharacterRead(read, fileName) {
        if (read.result.status === 'unsupportedVersion') {
            this.#notice = { kind: 'characterVersionUnsupported', fileName, skippedCount: 0 };
            return false;
        }
        if (!this.#characterReader) {
            this.#notice = { kind: 'readFailed', fileName, skippedCount: 0 };
            return false;
        }
        let outcome;
        try {
            outcome = await this.#characterReader.openCharacterFile({ fileName, read: read.result });
        } catch (error) {
            console.warn('CanvasFileOperations: キャラクターを開けませんでした', error);
            outcome = 'failed';
        }
        if (outcome === 'opened') {
            return true;
        }
        if (outcome === 'canceled') {
            return false;
        }
        this.#notice = { kind: outcome === 'unavailable' ? 'characterUnavailable' : 'characterOpenFailed', fileName, skippedCount: 0 };
        return false;
    }

    /**
     * 処理中を終えた直後に、開いたキャラクターがあればキャラクターエディタを出す口（`characterReader.showOpenedCharacter`）を呼ぶ。
     * 処理中は`canSwitchEditorMode`がモードの切り替えを断るため、処理中を終えた後でなければ呼べない。口が無ければ何もしない。例外は`console.warn`のみ。
     * @returns {void}
     */
    #showOpenedCharacter() {
        if (!this.#characterReader) {
            return;
        }
        try {
            this.#characterReader.showOpenedCharacter();
        } catch (error) {
            console.warn('CanvasFileOperations: 開いたキャラクターを出せませんでした', error);
        }
    }

    /**
     * ファイルを読み取り`FileContentReader.readFileText`の結果にする。ファイルの読み取りの1か所（開く・インポート・ドロップが通る）。rejectしない。
     * @param {File} file 対象のファイル
     * @returns {Promise<import('../io/FileContentReader.js').FileReadResult>} `readFileText`の結果（読み取りの例外は`console.warn`して`{ kind: 'canvas', result: null }`）
     */
    async #readResult(file) {
        try {
            const text = await this.#fileIO.readText(file);
            return FileContentReader.readFileText(text, this.#fileKinds);
        } catch (error) {
            console.warn('CanvasFileOperations: ファイルを読み取れませんでした', error);
            return { kind: 'canvas', result: null };
        }
    }

    /**
     * ドロップのファイル1つの読み取り＋判定（`#readResult`→`#classifyRead`）。rejectしない。通知は出さない。
     * キャラクターファイルはここでは作らず、読んだ中身のまま手順へ返す（`'ok'`は`{ kind: 'character', character }`、新しい版は`{ kind: 'newerCharacter' }`。
     * 作る・上書きする・名前のぶつかりは手順の側。手順にキャラクターの口が無いときは手順が`'unreadable'`と同じに扱う）。
     * @param {File} file 対象のファイル
     * @returns {Promise<import('./CanvasDropImporter.js').DropReadOutcome>} 判定の結果（`'unreadable'`は`items`が空）
     */
    async #readForDrop(file) {
        const read = await this.#readResult(file);
        if (read.kind === 'character') {
            if (read.result.status === 'ok') {
                return { kind: 'character', skippedCount: 0, items: [], character: read.result };
            }
            return { kind: 'newerCharacter', skippedCount: 0, items: [] };
        }
        const result = read.result;
        const classification = CanvasFileOperations.#classifyRead(result);
        if (classification.kind === 'unreadable') {
            return { kind: 'unreadable', skippedCount: 0, items: [] };
        }
        return { kind: classification.kind, skippedCount: classification.skippedCount, items: result.items };
    }

    /**
     * 読めた図形を開いているキャンバスへ追加する（ファイル内の座標のまま）。インポート（`importFile`）とドロップが通る1か所。通知は出さない。
     * キャンバスの同一性の確認（`canvasLibrary.getState()`の値で判定。合成後の`busy`は使わない）から追加までは`await`を挟まない。
     * @param {Array} items 読めた図形（アイテム）
     * @param {(string|null)} startCanvasId 操作の開始時点の`openCanvasId`
     * @returns {import('./CanvasDropImporter.js').DropInsertOutcome} 追加できたか・追加時に読み飛ばした図形の数
     */
    #insertItems(items, startCanvasId) {
        const libraryState = this.#canvasLibrary.getState();
        if (libraryState.openCanvasId !== startCanvasId || libraryState.loading || libraryState.busy) {
            console.warn('CanvasFileOperations: 読み取り中にキャンバスが変わったためインポートを中止しました');
            return { inserted: false, skippedCount: 0 };
        }
        this.#prepareInsert();
        const inserted = this.#inserter.insertDocument(DocumentSerializer.serialize(items), 0, 0);
        if (!inserted || !inserted.ok || !Array.isArray(inserted.insertedIds) || inserted.insertedIds.length === 0) {
            console.warn('CanvasFileOperations: 図形を追加できませんでした', inserted);
            return { inserted: false, skippedCount: 0 };
        }
        return { inserted: true, skippedCount: Array.isArray(inserted.skipped) ? inserted.skipped.length : 0 };
    }

    /**
     * 図形一式のアイテムからスプライトのJSのテキストを組み立てる。`buildSpriteModule`の`text`（JSの組み立ての1か所）。
     * @param {Array} items `model.getItems()`の値
     * @returns {string} スプライトのJSのテキスト
     */
    static #toModuleText(items) {
        return CanvasFileOperations.#buildSpriteModule(items).text;
    }

    /**
     * `serialize`を1回だけ呼び、JSのテキストと`bounds`を返す（`buildSpriteModule`の実体。JSの組み立ての1か所）。
     * @param {Array} items `model.getItems()`の値
     * @returns {{text: string, bounds: ({minX: number, minY: number, maxX: number, maxY: number}|null)}}
     */
    static #buildSpriteModule(items) {
        const sprite = SpriteSerializer.serialize(items);
        return { text: CodeExporter.toModuleText(sprite), bounds: sprite.bounds };
    }

    /**
     * 読み込み結果を分類する（判定の表は本クラスのJSDocを参照）。作業データ自体の`shapes`は参照しない。
     * zipで保存の記録の読み込み結果の分類は`CanvasZipRules.classifyStoredCanvas`が同じ言葉・区切りで持つ（別の関数。変えるときは両方を揃える）。
     * @param {({ok: boolean, shapes: Array, skipped: Array}|null)} result `FileContentReader.deserializeFromText`の結果（読み取り失敗は`null`）
     * @returns {ReadClassification}
     */
    static #classifyRead(result) {
        if (result === null || !result.ok) {
            return { kind: 'unreadable', skippedCount: 0 };
        }
        const readCount = result.shapes.length;
        const skippedCount = result.skipped.length;
        if (readCount === 0 && skippedCount > 0) {
            return { kind: 'unreadable', skippedCount };
        }
        if (readCount === 0) {
            return { kind: 'empty', skippedCount: 0 };
        }
        if (skippedCount > 0) {
            return { kind: 'partial', skippedCount };
        }
        return { kind: 'all', skippedCount: 0 };
    }

    /**
     * `canvasLibrary.onChange`の処理。開いているキャンバスが変わっていればファイル操作の通知を消し、リスナーへ転送する。
     * @returns {void}
     */
    #handleLibraryChange() {
        const openCanvasId = this.#canvasLibrary.getState().openCanvasId;
        if (openCanvasId !== this.#lastOpenCanvasId) {
            this.#lastOpenCanvasId = openCanvasId;
            this.#notice = null;
        }
        this.#notifyChange();
    }

    /**
     * 登録されたすべてのリスナーに変更を通知する。
     * @returns {void}
     */
    #notifyChange() {
        for (const listener of this.#listeners) {
            listener();
        }
    }
}
