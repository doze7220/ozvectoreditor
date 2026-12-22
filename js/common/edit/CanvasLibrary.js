/**
 * 責務：キャンバス一覧の管理（起動時の復元・開く・新規作成・上書き・名前の変更・削除・切り替え処理・自動保存・保存失敗の状態）と、
 * プロジェクト・フォルダの構成（置き場所・開閉）の状態とその操作（作る・名前の変更・中身ごとの削除・移す）、ドロップ読み込みのための開かずに作る・上書きする口、書き出しのための構成・記録を読むだけの照会、
 * 書き出していない変更の印（キャンバスごとの印・開いているキャンバスの基準）の状態と保存先への読み書きを担う。DOMに触れない。
 */
import { DocumentSerializer } from '../io/DocumentSerializer.js';
import { toCanvasNameKey } from '../io/DocumentFileIO.js';
import {
    normalizeName, nextProjectName, nextFolderName, nextUntitledCanvasName, findCanvasNameConflict, findFolderNameConflict,
    findProjectNameConflict, findMoveConflict, suggestNumberedName
} from './CanvasNameRules.js';
import {
    readCanvasTree, createInitialTree, buildCanvasTreeRows, listProjects, getContainerKind, canDeleteContainer, listContainerChainIds, listSubtree,
    resolveFirstProjectId, resolveParentId, resolveProjectId, resolveDropParent, moveNode, removeCanvases, removeContainer,
    placeCanvasIfMissing, addProject, addFolder, renameContainer, orderOpenCandidates
} from './CanvasTreeRules.js';
import { readUnexportedCanvasIds, listUnexportedCanvases, resolveOpenCanvasMark, resolveCreatedCanvasMark, resolveExportedMark } from './UnexportedMarkRules.js';

/**
 * 自動保存の待ち時間（ミリ秒）。最後の変更通知（historyManager.onChange）からこの時間が経ったら1回保存する。
 * 唯一の定義箇所（exportしない）。
 * @type {number}
 */
const AUTOSAVE_DELAY_MS = 500;

/**
 * キャンバスの要約：キャンバス一覧（メモリ上）の1件。作業データは保持しない。
 * @typedef {Object} CanvasSummary
 * @property {string} id キャンバスの識別子（`canvas-<Date.now()の36進>-<Math.randomの36進8文字>`。形式は本クラスに閉じる）
 * @property {string} name キャンバス名（メモリ上の現在名）
 * @property {number} updatedAt 最終更新日時（`Date.now()`のミリ秒）
 */

/**
 * 書き出した時点（`captureExportPoint()`の戻り値。`markExported`へそのまま渡す）。形は`UnexportedMarkRules`の`ExportedMarkPoint`。
 * @typedef {import('./UnexportedMarkRules.js').ExportedMarkPoint} ExportPoint
 */

/**
 * 利用者に示す保存・読み込みの問題（最後に起きたものを1つだけ保持する）。
 *   - `'unavailable'`: 起動時に保存先を開けない・一覧を読み出せない・最後に開いていたキャンバスの識別子を読み出せない・保存データの消去に失敗した後（`failErase()`）。メモリ上だけのキャンバスで編集を続ける。
 *     開く・新規作成・開く（ファイル）・名前の変更・削除・プロジェクト／フォルダの操作を受け付けず、自動保存も行わない。解除しない。
 *   - `'writeFailed'`: 自動保存・新規作成・開く（ファイル）の記録・上書き（切り替え前の保存と入れ替え後の記録の書き込み）・名前の変更・削除・プロジェクト／フォルダの作成・名前の変更・中身ごとの削除・移動・最後に開いていたキャンバスの識別子の書き込みに失敗した。
 *     次に自動保存が成功した時点で解除する（失敗した自動保存は保留として保持され、次の編集・切り替え・ページ非表示時の再試行が成功すると解除される）。
 *   - `'loadFailed'`: 開こうとしたキャンバスの作業データが全体として読み込めない・記録が見つからない。
 *     次の切り替えの成功で解除する（読み込みに失敗して別のキャンバスを開いた場合は残す）。
 *   - `'partialLoad'`: 一部の図形をスキップして開いた。編集すると、その図形は保存から失われる。次の切り替えの成功で解除する。
 * @typedef {null|'unavailable'|'writeFailed'|'loadFailed'|'partialLoad'} CanvasIssue
 */

/**
 * キャンバスの一覧の管理の知らせ（最後に起きたもの1つ。`getState().treeNotice`）。文言は表示側が持つ。
 * @typedef {Object} TreeNotice
 * @property {'canvasNameTaken'|'folderNameTaken'|'projectNameTaken'|'moveCanvasNameTaken'|'moveFolderNameTaken'} kind 知らせの種類
 * @property {string} name 文言に入れる名前
 */

/**
 * `getState()`の戻り値（毎回新しいオブジェクト）。CanvasPalette・VectorEditorSetupの表示同期が読み取る。
 * @typedef {Object} CanvasLibraryState
 * @property {boolean} loading 起動時の読み込み中か（`start()`の完了まで真。`start()`の呼び出し前も真）
 * @property {boolean} busy 開く・新規作成・開く（ファイル）・上書き・名前の変更・削除・プロジェクトの切り替え・プロジェクト新規作成・プロジェクト／フォルダの操作・ドロップの読み込みの口（フォルダを探す／作る・開かずに作る・開かずに上書きする）・保存データの消去・起動時の復元の処理中か（処理中は新たな操作を受け付けない）
 * @property {boolean} canManage キャンバスの管理操作ができるか（`'unavailable'`でない）
 * @property {string|null} openCanvasId 開いているキャンバスの識別子（読み込み完了前は`null`。開いているキャンバスの記録の削除に成功してから
 *     切り替えが完了するまでは、一覧に無い識別子を指す）
 * @property {string|null} openCanvasName 開いているキャンバスの名前（読み込み完了前と、開いているキャンバスの記録の削除に成功してから切り替えが完了するまでは`null`）
 * @property {Array<{id: string, name: string, updatedAt: number, isOpen: boolean}>} canvases
 *     キャンバス一覧（最終更新日時の新しい順。同値はid順）
 * @property {CanvasIssue} issue 保存・読み込みの問題（無ければ`null`）
 * @property {boolean} hasSaveProblem 保存の問題（`'unavailable'`・`'writeFailed'`）があるか
 * @property {Array<import('./CanvasTreeRules.js').CanvasTreeRow>} rows 木の一覧の行（読み込み中は空。開いているプロジェクトの直下を深さ0とした中身だけ。`CanvasTreeRules.buildCanvasTreeRows`の結果。
 *     キャンバスの行の`unexported`は印の状態`#unexportedIds`から求める。行の`name`は印を含まないキャンバス名）
 * @property {{id: string, name: string, deletable: boolean}|null} project 開いているプロジェクト（読み込み中・プロジェクトが無いときは`null`。`deletable`は`canDeleteContainer`）
 * @property {Array<import('./CanvasTreeRules.js').CanvasProjectItem>} projects プロジェクトの一覧（名前順。読み込み中は空。`CanvasTreeRules.listProjects`の結果）
 * @property {TreeNotice|null} treeNotice 一覧の管理の知らせ（無ければ`null`）
 */

/**
 * キャンバス一覧の管理クラス。ブラウザ内に保存された複数のキャンバスのうち1枚を開き、
 * 開く（ファイル含む）・新規作成・名前の変更・削除・切り替え・自動保存を行う。main.jsが1つだけ生成する。
 * キャンバスは、名前を持ちブラウザ内に保存される1つの作品の単位で、画面に開くのは1枚だけ（読み込み完了前は開いているキャンバスが無い）。
 *
 * ■ 1クラスにまとめている理由
 *   - 自動保存の確定と切り替え処理の順序保証が、同じprivate状態（`#pendingSaveCanvasId`・`#inFlightSave`・`#isSwitching`など）を
 *     同期区間内で読み書きする密結合のため。分けると順序保証が崩れやすい。
 *
 * ■ キャンバス記録と保存しないもの
 *   - 保存単位は記録`{ id, name, updatedAt, document }`（typedefは`io/CanvasStorage.js`の`CanvasRecord`）。
 *     `document`は`DocumentSerializer.serialize(model.getItems())`の戻り値で、本クラスは中身を解釈しない
 *     （読み込みは`DocumentSerializer.deserialize`を通し、旧版のマイグレーションはその仕組みに任せる）。
 *   - 保存しないもの：Undo/Redoの履歴、選択集合・ホバー・作成中の図形・選択矩形、ビュー変換（倍率・表示位置）、
 *     クリップボード、操作モード。
 *   - キャンバスの識別子は`canvas-<Date.now()の36進>-<Math.randomの36進8文字>`（`#issueCanvasId()`に閉じる。
 *     一覧に同じidがあれば採り直す）。図形のid（`shape-<連番>`）とは別体系で、他のモジュールは形式を解釈しない。
 *
 * ■ プロジェクト・フォルダの構成
 *   - 持つ状態：構成`#tree`（プロジェクト・フォルダ・キャンバスの置き場所。型は`CanvasTreeRules`の`CanvasTree`）・閉じている識別子`#collapsedIds`・知らせ`#treeNotice`。
 *     判定・計算は`CanvasTreeRules`・`CanvasNameRules`の状態を持たない関数に置き、本クラスは手順だけを持つ。
 *   - 保存の形：`meta`ストアの3キー（`canvasTree`＝構成、`canvasTreeCollapsed`＝閉じている識別子の配列、`projectLastOpenedCanvasIds`＝
 *     プロジェクトの識別子→そのプロジェクトで最後に開いていたキャンバスの識別子のオブジェクト。`#enterCanvas`の手順6で書き、失敗は`console.warn`のみで`issue`を立てない）。キャンバスの置き場所は
 *     記録に持たない（記録の全体を書く自動保存と、置き場所を変える操作が取り合わないため。自動保存は置き場所に触れない）。
 *   - 移行：起動時に構成が無い（読めない）ときは、プロジェクト「プロジェクト 1」を作り、検証を通ったキャンバスすべてをその直下に入れた構成を作って書く。
 *     書き込みの失敗は`console.warn`のみ（構成はメモリ上にあり、書かれないまま再読み込みしても同じ移行がやり直されるだけ）。
 *   - 一覧に出すのは開いているプロジェクトの中身だけ（`getState().rows`・`project`・`projects`）。開いているプロジェクトは開いているキャンバスの属する
 *     プロジェクト（`#resolveOpenProjectId()`。状態を持たず毎回求める）。
 *   - みなし：構成に置き場所の無いキャンバス・親の無い（輪になった）フォルダは、一番目のプロジェクトの直下にあるとみなす（`CanvasTreeRules.resolveParentId`）。
 *   - 開閉：`toggleNodeCollapsed`が反転して通知し、`'unavailable'`でなければ`meta`へ書く（`'unavailable'`ではメモリ上だけ）。書き込みの失敗は
 *     `console.warn`のみ（表示だけの状態のため`issue`を立てない）。ロック中（`'unavailable'`・処理中）でも受け付け、自動保存の契機にしない。
 *   - 構成を変える操作は、保存先への書き込みが成功してからメモリの構成を変える（新規作成だけは要約と同時に変える）。
 *   - 新規作成・開く（ファイル）の置き場所は`#resolveCreationParentId()`（開いているキャンバスの実際の親）。作ったキャンバスは要約の登録と同時に
 *     メモリの構成へ置き場所を入れ、記録と構成（置き場所を入れたもの）を`commitTreeChange`の1回で書く。作れたら置き場所と上の連なりを開く（`#expandContainers`）。
 *     起動時・削除後の新しい空のキャンバスの置き場所は、起動時は一番目のプロジェクト、削除後は消したキャンバスの実際の親。
 *   - 置き場所がまだ書かれていないキャンバス：記録を書けずに「保存しないまま開く」を選んだ（起動時・削除後を含む）キャンバスは、置き場所がメモリの構成
 *     にだけあるので、識別子を`#unplacedCanvasIds`に控える。その記録を後で書く保存（自動保存・切り替え前の確定・ページ非表示時。どれも
 *     `#saveOpenCanvasNow`の1か所を通る）は`putRecord`の代わりに`putRecordWithTreeUpdate`で、記録と置き場所を同じトランザクションで書く
 *     （記録と置き場所が食い違わないため）。構成側は`CanvasTreeRules.placeCanvasIfMissing`で「無ければ足すだけ」にする：構成を変えるほかの操作は
 *     メモリの構成全体を書くので、先に書かれていればその値を残し、古い置き場所で上書きしない（先の書き込みが失敗していれば保存されている構成に
 *     無いので、呼んだ時点のメモリの置き場所を足す）。保存されている構成が読めないとき（移行の書き込みの失敗）は書かない（その間は構成を変える
 *     操作が成功しておらず、再読み込みで同じ移行がやり直され同じ所に出る）。書けたら（`#isCurrentWrite`によらず）控えから除く。
 *     そのキャンバスを消したときも除く。失敗の扱いは今の自動保存の失敗と同じ（保留・未保存・`'writeFailed'`。控えも残る）。
 *   - 知らせ`#treeNotice`（`getState().treeNotice`。種類は`TreeNotice`）：名前のぶつかりで操作を断ったときに立てる（`canvasNameTaken`＝新規作成・開く（ファイル）・
 *     キャンバスの名前の変更、`projectNameTaken`・`folderNameTaken`＝`renameNode`、`moveCanvasNameTaken`・`moveFolderNameTaken`＝`moveNode`）。
 *     消す契機は、管理の操作（開く・新規作成・開く（ファイル）・上書き・名前の変更・削除・移動・プロジェクト／フォルダの作成など）を
 *     受け付けたときと、切り替えの成功時（`#enterCanvas`の手順6）。開閉では消さない。
 *   - 新しく作る物の置き場所は`#resolveCreationParentId()`の1か所。名前のぶつかりは、書き出すファイル名の比べ方（`DocumentFileIO.toCanvasNameKey`）を
 *     `CanvasNameRules`へ渡して判定する（今ある重複は確かめない。これから行う操作だけにかける）。
 *
 * ■ 書き出していない変更の印
 *   - 持ち主は本クラスの1か所。持つ状態は`#unexportedIds`（印のあるキャンバスの識別子。開いていないキャンバスを含む）と`#exportBaseline`
 *     （開いているキャンバスの基準＝取り消しの履歴の状態の識別`historyManager.getStateToken()`の値。メモリだけで保存しない。`null`は基準なし）の2つだけ。
 *     判定・計算は`UnexportedMarkRules`の状態を持たない関数に置き、本クラスは状態の保持と口だけを持つ。
 *   - 一覧の行：`getState().rows`は`buildCanvasTreeRows`に`#unexportedIds`を渡して作る（行の`name`は名前のまま）。印を変えたら`#notifyChange()`する（呼ぶ側）。
 *     `listUnexportedCanvases()`は「保存データをすべて消去する」の確認に並べる印のあるキャンバスの照会（状態を変えない）。
 *   - 置き場所：`meta`ストアの1キー`unexportedCanvasIds`（印のあるキャンバスの識別子の配列。キャンバスの記録`{id, name, updatedAt, document}`には持たせない）。
 *     書き込みは毎回メモリの全体を書き（`#saveUnexportedIds()`。完了は待たない。`#summaries`にある識別子だけ）、`CanvasStorage`が呼び出し時点で
 *     トランザクションを作るため、最後に呼んだ書き込み＝最新のメモリの値が残る。`'unavailable'`と`#isErasing`が真の間は書かない（メモリだけ）。
 *     失敗は`console.warn`のみ（`issue`・`hasUnsavedChanges()`に混ぜない）。データベースの版は上げない。
 *   - 順序の保証を崩さない理由：記録の書き込み・自動保存の状態（`#pendingSaveCanvasId`・`#inFlightSave`・`#isSwitching`・`#hasUnsaved`・`#isBusy`・
 *     `#unplacedCanvasIds`・`issue`）に触れず、記録とは別のキーを書くだけのため、自動保存・切り替えと取り合わない。
 *   - 起動時：`start()`が`getUnexportedCanvasIds()`を他の`meta`の読み出しと同じ並びで読み、検証を通った記録の識別子だけを残す
 *     （配列でない・無ければ印なし）。読み出しの失敗は他と同じ`'unavailable'`。
 *   - 消したとき：`#forgetCanvases`が消したキャンバスの印もメモリから除き、変わったら書く。
 *   - 基準と付け外し：基準`#exportBaseline`は`#enterCanvas`の手順6で`historyManager.clear()`の後に置く（入ったキャンバスに印が無ければ`getStateToken()`、あれば`null`）。
 *     履歴の変化（`historyManager.onChange`）のたびに`#refreshOpenCanvasMark()`が`resolveOpenCanvasMark`（基準が`null`なら付く、そうでなければ今の識別と違えば付く）で
 *     開いているキャンバスの印を決め、変わったら通知する。開いているキャンバスが無い・`#isSwitching`が真の間は変えない（切り替え中の`clear()`の通知で
 *     古いキャンバスに印を付けないため。削除の`await`中の編集は、削除に失敗したときに`#deleteOpenCanvases`が`#refreshOpenCanvasMark()`で反映する）。
 *     `requestSave()`（図形の一覧のフォルダの開閉）は印に触れない。消去中もメモリの印は変える（書かない）。
 *   - 名前の変更：実際に変わったときにそのキャンバスの印を付ける（開いていないキャンバスも）。開いているキャンバスなら`#exportBaseline = null`にするので、
 *     名前を変えた後は取り消しでは外れない。同じ名前・ぶつかり・不受理では変えない。
 *   - 作る・上書き：新しく作るとき（`#createAndEnter`・`createCanvasWithoutOpening`）は要約の登録の直後に`resolveCreatedCanvasMark`で決める
 *     （`options.fileCanvasName`が無い＝新しい空のキャンバス・プロジェクト新規作成・起動時・削除後・`'unavailable'`の「無題 1」は付く。ファイルから求めた名前と
 *     同じ名前なら付かず、基準は開いた直後）。作りかけで中止したら`#discardCreatedCanvas`が印も除く。上書きは、開いているキャンバスなら入れ替えた直後に
 *     `#markOpenCanvasAsFile()`で印を外し基準を今の状態にし、開いていないキャンバスは書けたときに印を外す（書けなければ変えない）。
 *   - 書き出し：`captureExportPoint()`（書き出した時点＝`ExportPoint`の照会）と`markExported(canvasIds, point)`（書き出したキャンバスの印の付け外し）。
 *     書き出したキャンバスをどう扱うかの分岐は`UnexportedMarkRules.resolveExportedMark`にあり、本クラスは結果を当てるだけ。
 *     呼ぶ側の決まり：書き出す中身（`model.getItems()`）を取るのと同じ同期区間で`captureExportPoint()`を呼び、書き出しに成功したときだけ`markExported`を呼ぶ。
 *     書き出しの処理中（`CanvasFileOperations`の`#isProcessing`。`getState().busy`に合成されて画面がロックされる）は切り替え・名前の変更を受け付けないため、`point`の取得から`markExported`までに開いているキャンバスは変わらない（通常）ことに頼る。
 *
 * ■ 自動保存
 *   - 契機は`historyManager.onChange`（編集操作の記録・取り消し・やり直しの適用成功・`clear()`での破棄）と、履歴によらない`requestSave()`
 *     （折りたたみの変化。折りたたみは履歴に記録しないため、main.jsが`model.onCollapsedChange`でつなぐ）。
 *     選択の変更・ホバー・パン・ズーム・作成途中の図形の開始/破棄・ドラッグ中の途中経過では通知されないため保存しない。
 *     `model.onChange`は使わない（`requestSave()`は呼び出し側がつなぐ）。
 *   - 通知のたびに保留中のタイマーを張り直し、最後の通知から`AUTOSAVE_DELAY_MS`後に1回保存する。
 *   - 予約しない条件：開いているキャンバスが無い（読み込み完了前）／`'unavailable'`／`#isSwitching`が真／`#isErasing`が真（「■ 保存データの消去」）。
 *   - ページ非表示時の確定：main.jsが`visibilitychange`（hidden）・`pagehide`で`flushPendingSave()`を呼ぶ
 *     （本クラスは`document`・`window`のイベントを購読しない）。保留中の保存の作業データの取得と書き込みの呼び出しは
 *     `flushPendingSave()`内で同期的に行われる。
 *   - 保留：まだ確定していない保存があること（`#pendingSaveCanvasId`が非`null`）。タイマー待ちのほか、失敗後の再試行待ち・
 *     記録を書けずに開いたキャンバス（いずれもタイマー無し）を含む。`flushPendingSave()`はタイマーの有無によらず保留を直ちに書く。
 *   - 書き込み中の保存：タイマーが発火して書き込み中（`putRecord`の完了待ち）の自動保存は`#inFlightSave`に保持する。
 *     `flushPendingSave()`は保留が無くても書き込み中の保存があればその完了を待って成否を返すため、
 *     切り替え処理の手順2は書き込み中の保存の失敗でも切り替えを中止する（保存できていない変更を画面から消さない）。
 *   - 保存に失敗した変更の保持は「■ 保存に失敗した変更の保持」を参照。
 *
 * ■ 保存に失敗した変更の保持
 *   - 守るべき動作：保存に失敗した変更は、利用者が明示的に捨てない限り失われない。切り替えでは失わず、ページを離れる前に警告できる。
 *     開いているキャンバスの削除の確認は明示的に捨てる操作で、削除の開始で保留と未保存を破棄する（削除に失敗したら未保存を元へ戻し、自動保存を予約し直す）。
 *   - 置き場所がまだ書かれていないキャンバスの保存も、書き込みの呼び出し（`putRecordWithTreeUpdate`）だけが違い、失敗の扱いは同じ1つの経路を通る。
 *   - 保存に失敗する限り、開く・開く（ファイル）・新規作成は切り替えを中止する。変更を捨てて移るための確認の小窓は持たない。
 *   - 未保存：`#hasUnsaved`が真（`hasUnsavedChanges()`が返す）。保留（`#pendingSaveCanvasId`が非`null`）とは別の状態。
 *   - 失敗した自動保存は保留として保持する（`#pendingSaveCanvasId`を設定し直す。タイマーは張らない）。記録を書けずに開いたキャンバスも
 *     同じく保留（タイマー無し）・未保存として保持する（`#enterCanvas`の手順6）。
 *   - 失敗を記録するのは最新の書き込み（`#inFlightSave`が自分自身）で、開いているキャンバス宛てで、`#isSwitching`が偽のものだけ
 *     （古い書き込み・別のキャンバス宛て・切り替え中・削除の`await`中の結果で、状態の保持や削除済みの記録の復活を起こさないため）。
 *     成功の反映にも同じ条件を適用する。
 *   - 再試行の契機：次の編集（`#scheduleSave`でタイマーを張り直す）・切り替え処理（手順2・確定手順の`flushPendingSave()`。失敗する限り
 *     何度でも切り替えを中止する）・ページ非表示時（main.jsの`flushPendingSave()`）。
 *   - `hasUnsavedChanges()`が真になる条件：最新の書き込みの失敗・記録を書けずに開いた・`'unavailable'`で編集があった・保存データの消去の失敗（`failErase()`）。
 *     偽に戻る条件：有効な書き込みの成功・`#enterCanvas`の手順6（記録を書けずに開いた場合を除く）・開いているキャンバスの削除の開始
 *     （削除に失敗したら元へ戻す）・保存データの消去の開始（`beginErase()`。変更を捨てる明示の操作）。タイマー待ちだけの変更は含めない（`pagehide`の`flushPendingSave()`で書かれるため）。
 *
 * ■ 非同期保存と切り替えの順序の保証
 *   1. 保存の作業データは呼び出し時点で同期的に取得し、予約時点のキャンバスidと一致する場合のみ、そのidの記録へ書く。
 *   2. 開く・新規作成・開く（ファイル）の切り替え処理は図形一式を入れ替える前に、確定手順（手順3と手順4の間。`#settleAndEnter`）で保留・書き込み中の保存を確定させる
 *      （手順2でも確定する）。確定手順を抜けたら`await`を挟まずに入れ替える（手順4）ため、`await`中に行われた編集も
 *      切り替え前のキャンバスへ書かれ、切り替え前のキャンバスへの書き込みが残ったまま入れ替えることはない。
 *   3. CanvasStorageはトランザクションを呼び出し時点で同期的に生成し、IndexedDBは生成順に実行するため、
 *      切り替え前のキャンバスへの書き込みが後発の書き込みより後に反映されることはない
 *      （置き場所がまだ書かれていないキャンバスの`putRecordWithTreeUpdate`・削除の`commitTreeChange`も同じ）。
 *   4. 例：Aの保留中の保存がBへ切り替えた後にBの内容でAを上書きすることはない（入れ替え前に確定済み、
 *      または`#pendingSaveCanvasId`の不一致で破棄）。Bの記録へAの内容を書くこともない（Aの作業データはAのidと組で同期的に取得）。
 *
 * ■ 切り替え処理（開く・新規作成・開く（ファイル）・上書き・プロジェクトの切り替え・起動時の復元・開いているキャンバスの削除後の切り替えが共通して通る手順。
 *   起動時の復元・削除後の切り替えは手順3から通る（`'unavailable'`でのメモリ上の「無題 1」のみ手順4から）。
 *   開く・新規作成・開く（ファイル）・上書き・プロジェクトの切り替えのみ、手順3と手順4の間に確定手順を通る。上書きは手順3（読み込み・記録の作成）を持たない）
 *   1. `prepareSwitch()`（実体は選択モードへの切り替え。進行中の入力操作を中断し、作成途中の図形は破棄。
 *      本体ドラッグ・ハンドル操作で動かした分は1件の編集操作として記録され、自動保存が予約される）。
 *      この後の手順で中止しても、この手順の副作用（選択モードへの切り替え・選択解除・作成途中の図形の破棄）は残る。
 *   2. 切り替え前のキャンバスの保留（タイマーの有無によらない）と書き込み中の保存を`await flushPendingSave()`で確定する
 *      （保留は直ちに書き、書き込み中の保存はその完了を待つ）。失敗後の再試行も同じ経路で、失敗する限り何度でも切り替えを中止する
 *      （開いているキャンバスのまま。`'writeFailed'`。保存できていない変更を画面から消さないため）。
 *   3. 切り替え先の読み込み（開く：記録の取得→`deserialize`。記録が無い・全体失敗なら中止して`'loadFailed'`。
 *      新規作成・開く（ファイル）：記録を作成して書き込む。失敗したら`'writeFailed'`を設定して`confirmOpenUnsaved`で確認し、
 *      「はい」なら記録の無いまま開いて未保存として保持し、「いいえ」（確認の例外を含む）なら中止する。
 *      開く（ファイル）の図形は呼び出し側が読み取り済みのものを使う。起動時・削除後は確認せず、開いて未保存として保持する）。
 *   確定手順（手順3と手順4の間。開く・新規作成・開く（ファイル）のみ。`#settleAndEnter`）：手順3の`await`中に行われた編集を含め、
 *      `prepareSwitch()`のうえ保留・書き込み中の保存が無くなるまで`flushPendingSave()`で確定することを繰り返す。保存の失敗、または
 *      確定手順内の例外で中止する。抜けたら`await`を挟まずに手順4へ入る（挟むと、その間の編集が切り替え前のキャンバスへ書かれなくなる）。
 *      中止時、新規作成・開く（ファイル）で書き込み済みの新しい記録は削除し（失敗は`console.warn`のみ）、一覧からも除く。
 *   4. 同期区間の開始（ここから手順6まで`await`を挟まない）：もう一度`prepareSwitch()`を呼ぶ（例外は`console.warn`して続ける）。
 *      この手順では保存を行わない（開く・新規作成・開く（ファイル）は確定手順が済んでいる。起動時の復元・削除後の切り替えには確定すべき保留が無い）。続けて`#isSwitching = true`とし、
 *      図形一式を`model.replaceAllShapes(items)`で入れ替える（図形のidは記録されたものを保持する。欠落・重複は`replaceAllShapes`が振り直す）。
 *   5. 履歴のリセット`historyManager.clear()`（切り替えは編集操作として記録しない。`beginEdit`/`commitEdit`を呼ばない）
 *      → ビュー変換を初期表示（倍率100%・原点を表示領域の中央）へ`resetView()` → `#isSwitching = false`。
 *   6. 開いているキャンバスを更新し、保留・未保存の状態を消し（記録を書けずに開いたときは保留・未保存として保持する）、
 *      入ったキャンバスの属するプロジェクトの「最後に開いていたキャンバス」を更新して書き込み（`'unavailable'`では書かない。完了は待たない。失敗は`console.warn`のみ）、
 *      最後に開いていたキャンバスの識別子を書き込み（`'unavailable'`では書かない。完了は待たない）、`issue`を更新して変更通知する。
 *   - 再描画・ボタン同期は`replaceAllShapes`・`clear()`・`reset()`の既存の通知経路のみで行う（本クラスは描画しない）。
 *   - クリップボードには触れない（切り替えで消えず、貼り付けの段数もリセットしない）。
 *
 * ■ `#isSwitching`（自動保存の予約を止める区間。唯一の仕組み）
 *   - 真の間は`historyManager.onChange`の通知を受けても自動保存を予約しない（手順5の`clear()`による通知を無視するため等）。
 *   - 真にするのは (a)切り替え処理の`replaceAllShapes`の直前から手順5の終わりまで（手順5の`clear()`の通知を保存の契機にしないため）と (b)開いているキャンバスの削除の開始から、削除後の切り替え処理の
 *     手順5の終わり（`#enterCanvas`内）または削除の中止まで、の2箇所のみ。
 *   - 偽へ戻すのは切り替え処理の手順5の終わり（`#enterCanvas`内）と削除の中止時のみ。
 *
 * ■ 起動時の復元（`start()`）
 *   - 構成と開閉も同じ読み出しで読む（`getCanvasTree`・`getCollapsedNodeIds`。失敗は他の読み出しと同じ`'unavailable'`）。
 *     プロジェクトごとの最後に開いていたキャンバス（`getProjectLastOpenedIds`）も同じ読み出しで読み、プレーンなオブジェクトの自分のキーで値が文字列のものだけを使う（それ以外は空）。
 *     構成が読めなければ上の「移行」を行い、開閉は文字列の配列のときだけ使う（それ以外は空）。
 *   - 開くキャンバスの決定規則：候補を「最後に開いていたキャンバス（一覧にあれば）→ 残りを最終更新日時の新しい順」に並べ
 *     （並べ方は`CanvasTreeRules.orderOpenCandidates`を`projectId: null`で呼ぶ1か所。全プロジェクトから選ぶ）、
 *     先頭から`deserialize`を試し、全体として読めた最初の1枚を開く。読めない記録は`console.warn`して次へ（記録は消さず一覧に残し、
 *     `'loadFailed'`を立てる）。候補が無い・すべて読めない場合は新しい空のキャンバスを作成して開く（初回起動を含む）。
 *   - 保存先を開けない・一覧を読み出せない・最後に開いていたキャンバスの識別子を読み出せない場合は`'unavailable'`とし、メモリ上だけの空のキャンバス「無題 1」を開く
 *     （保存先への書き込みを一切行わない）。
 *   - 読み込み完了前の操作の扱い：`loading`の間は、VectorEditorSetupが覆い要素でキャンバスへのマウス入力を止める前提
 *     （読み込み完了時の切り替えで利用者の操作が消されないため）。本クラスも読み込み中の開く・新規作成等を受理しない。
 *     読み込み完了前は開いているキャンバスが無いため自動保存も予約されない。
 *   - 読み込み中は図形0個・選択集合が空・クリップボード空・履歴空のため、キーボードやツールバーなど覆いの手前の操作は図形一式を変えない
 *     （結合・重なり順の変更は何もせず、専用の判定は持たない）。オプションバーは読み込み中も操作でき、選択集合が空のため直前に使った値だけを変える。
 *     表示の切り替え（`Z`・`X`・`C`・`Tab`・ステータスバーのボタン・⛶）も図形一式を変えないため読み込み中も働く（専用の判定は持たない）。
 *     読み込み中に図形一式を変え得る`?dev`の復元は、VectorEditorSetupの`onImport`が`loading`の間は受理しない。
 *   - 図形一式を変える操作を新しく足すときは、読み込み中の扱い（受理しない・何もしない）を決めること。
 *
 * ■ 壊れた作業データ
 *   - 全体が読み込めない（`ok: false`）キャンバスは開かない（起動時は次の候補へ、開く操作では開いているキャンバスのまま）。
 *     `console.warn`と`'loadFailed'`。記録は削除しない。
 *   - 一部の図形がスキップされた場合は読めた図形で開き、`console.warn`（スキップ一覧）と`'partialLoad'`を残す。
 *     開いただけでは記録を書き換えない（自動保存は編集操作でのみ予約される）。編集するとスキップした図形は記録から消える。
 *
 * ■ 新規キャンバスの命名規則
 *   - 「無題 1」「無題 2」…のうち、同じプロジェクトの中で、キャンバスと書き出すファイル名がぶつからない最小の番号
 *     （規則は`CanvasNameRules.nextUntitledCanvasName`）。`'unavailable'`時のメモリ上のキャンバスも同じ規則（「無題 1」）。
 *
 * ■ 開く（ファイル）（`createCanvasFromShapes(rawName, items, options)`。`options.fileCanvasName`は印の決め方に使う（「■ 書き出していない変更の印」）。`createCanvas()`は`createCanvasFromShapes(null, [])`への委譲）
 *   - 呼び出し側（ファイル操作）がファイルから読み取った図形を、新しいキャンバスとして一覧へ登録して開く。
 *   - 受理条件：読み込み中・処理中・`'unavailable'`でない。受理しなければ何もせず`false`。
 *   - 通る手順：切り替え処理の手順1〜6と確定手順のすべて。手順2（切り替え前の保存）に失敗したら中止して`false`
 *     （`#summaries`へ登録する前のため一覧に載らない。`'writeFailed'`）。手順3は新しい記録の書き込みで、失敗したら`'writeFailed'`を設定して
 *     `confirmOpenUnsaved`で確認し、「はい」なら記録の無いまま未保存として開き（保存できるまで別のキャンバスへは移れない）、
 *     「いいえ」なら要約を一覧から除いて中止して`false`。確定手順の失敗で中止した場合も要約を除き、書き込み済みの新しい記録を削除する。
 *     切り替えは編集操作として記録しない。
 *   - 名前：`rawName`を名前の変更と同じ規則（前後の空白を除く・100文字へ切り詰め）で正規化し、空なら「無題 n」。
 *     空でない名前が置き場所のプロジェクトのキャンバスと書き出すファイル名がぶつかるときは、作らず知らせ`canvasNameTaken`で`false`
 *     （切り替え前の保存も起きない）。
 *   - 記録の作業データ：`items`（アイテムの入れ子）を現行版で`serialize`したもの（読めなかった図形は含まれない）。
 *   - `'partialLoad'`は立てない：それはブラウザ内の記録を開いた際に一部の図形が読めなかった旨の予告であり、
 *     ファイル側の記録には読めた図形しか入らないため。読めない図形の通知は呼び出し側（ファイル操作の通知）が行う。
 *     手順6の既存の働きにより、残っていた`'loadFailed'`/`'partialLoad'`は解除される。
 *
 * ■ 上書き（`overwriteCanvasFromShapes(id, items)`。名前がぶつかるかの確かめは照会`checkNewCanvasName(rawName)`）
 *   - 開く（ファイル）で同じ名前のキャンバスが置き場所のプロジェクトにあるとき、そのキャンバスの中身をファイルの図形で入れ替える。
 *     識別子・名前・置き場所・下絵はそのまま。最終更新日時は更新し、履歴はリセットする（取り消しはできない）。
 *   - 受理条件：読み込み中・処理中・`'unavailable'`でない、`id`が一覧にある（開いているキャンバス自身でもよい）。`#isBusy`で直列化し、受理したら知らせを消す。
 *   - 手順：切り替え処理の手順1〜2（`#prepareLeave`）→ 確定手順と手順4〜6（`#settleAndEnter(summary, items, null)`）→ 抜けた直後に
 *     `#pendingSaveCanvasId = id`として`#saveOpenCanvasNow()`で今の図形一式をその記録へ書く。書く先が`#unplacedCanvasIds`にあるときも
 *     `#saveOpenCanvasNow()`の1か所を通るので、置き場所がまだ書かれていないキャンバスの扱いがそのまま働く。
 *   - 記録を先に書かない理由：確定手順で、上書き先自身が開いているときの古い中身の保存が後から書かれて上書きを消すため。確定手順を抜けた時点で
 *     切り替え前（上書き先が自身なら古い中身）の保存はすべて確定済みで、入れ替えた後にそのidへ書かれる保存は新しい中身だけになる。
 *   - 戻り値：`false`は受け付けない、または入れ替える前に中止した（手順2・確定手順の保存の失敗。`'writeFailed'`は`#saveOpenCanvasNow`が設定済み。
 *     予期しない例外は`console.warn`のみで`issue`を立てない）。画面の図形は入れ替わっていない。`true`は入れ替えた。入れ替えた後の記録の書き込みに
 *     失敗しても`true`（失敗は自動保存の失敗と同じく保留・未保存・`'writeFailed'`。保存できるまで別のキャンバスへは移れない）。
 *   - `'partialLoad'`は立てない（読めなかった図形の通知は呼び出し側が行う）。
 *   - `checkNewCanvasName`は状態を変えない照会（知らせも立てない）。置き場所は`createCanvasFromShapes`と同じ`#resolveCreationParentId()`。
 *
 * ■ プロジェクトの切り替え（`switchProject(projectId)`）
 *   - 開いているプロジェクト（`#resolveOpenProjectId()`）から別のプロジェクトへ、開くキャンバスを替えて切り替える。
 *   - 受理条件：読み込み中・処理中・`'unavailable'`でない、`projectId`が構成のプロジェクト、開いているプロジェクトでない。受理しなければ何もせず`false`。
 *     受理したら知らせを消し、`#isBusy`で直列化する。rejectしない。
 *   - 手順：切り替え処理の手順1〜2（`#prepareLeave`。保存に失敗していれば中止して`false`）→ 候補を`orderOpenCandidates`で並べる
 *     （そのプロジェクトのキャンバスだけ。最後に開いていたキャンバス（`#projectLastOpenedIds`）→ 最終更新日時の新しい順）→
 *     `#openFirstLoadable(…, { isUserOperation: true })`で、読めた最初の1枚を確定手順と手順4〜6（`#settleAndEnter`）で開く。
 *     読めるものが無ければ直下に「無題 n」を作って開く（`#createAndEnter(…, true)`。記録を書けないときは確認し、「いいえ」なら中止して`false`）。
 *   - 読めなかった候補があれば`'loadFailed'`を残す。中止したときは開いているキャンバス・開いているプロジェクトのまま。
 *
 * ■ 名前の変更（`renameCanvas(id, rawName)`）
 *   - 対象は一覧の任意のキャンバス。受理条件：読み込み中・処理中・`'unavailable'`でない、`id`が一覧にある、
 *     `rawName`が文字列で、前後の空白を除いて空でない（キャンセルは呼び出し側で何も呼ばない）。
 *   - `CanvasNameRules.normalizeName`の上限（100文字）を超える場合は先頭100文字（`Array.from`でサロゲートペアを分断しない）に切り詰めて受理する。
 *     変更後の名前が現在の名前と同じなら書き込まない（`false`）。同じプロジェクトのほかのキャンバスと同じ名前（`toCanvasNameKey`が同じ）は
 *     受け付けず知らせ`canvasNameTaken`（`false`）。自分自身との比べは除く。今ある重複は確かめない。
 *   - 受理時はメモリ上の要約の名前を更新して通知し、保存先は名前のみ書き換える（`renameRecord`）。失敗時は`'writeFailed'`
 *     （メモリ上の名前は新しいまま。開いているキャンバスなら次の自動保存で記録の名前も揃う）。
 *   - 最終更新日時は図形一式の変更ではないため更新しない（削除後・起動時に開くキャンバスの順に使う）。
 *   - 書き出していない変更の印：名前が実際に変わったとき、そのキャンバスの印を付ける（開いているキャンバスなら基準を`null`にし、取り消しでは外れない。「■ 書き出していない変更の印」参照）。
 *
 * ■ プロジェクト・フォルダの操作（`createProject()`・`createFolder()`・`renameNode(id, rawName)`・`deleteNode(id)`・`moveNode(id, parentId)`、照会`resolveDropParent(draggedId, targetId)`）
 *   - 受理条件はどれも読み込み中・処理中・`'unavailable'`でない（`MenuItemRules.isCanvasManageLocked`と同じ）。`#isBusy`で直列化し、受理したら知らせを消し、rejectしない。
 *     ただし落とせない`moveNode`（`resolveDropParent`を通らない移動）と空の名前の`renameNode`は、受理せず知らせにも触れない（知らせを消すのは、移動は落とせると分かった後、名前の変更は空でない名前を受け取った時点）。
 *     構成の書き込みは`commitTreeChange`の1回で、成功してからメモリの構成を変えて通知する（失敗は`console.warn`＋`'writeFailed'`でメモリは元のまま）。
 *   - `createProject`は作ったプロジェクトへ切り替えて直下に「無題 1」を開く（`#prepareLeave`→構成の書き込み→`#createAndEnter(…, true)`）。切り替えが中止されたとき
 *     （確認で「いいえ」・確定手順の失敗）は空のプロジェクトが残り、今のキャンバスのまま`false`。
 *   - 新しい名前は`CanvasNameRules`（「プロジェクト n」「フォルダ n」）。フォルダの置き場所は`#resolveCreationParentId()`で、作れたらその置き場所と上の連なりを開く。
 *   - 名前の変更：プロジェクトはほかのプロジェクトと、フォルダは同じ親のほかのフォルダと比べ、ぶつかれば`projectNameTaken`／`folderNameTaken`。
 *   - 移動：移せるかは`CanvasTreeRules.resolveDropParent`の結果が`parentId`と同じときだけ（自分・自分の中・今の親・プロジェクト・別のプロジェクトなどは`false`。本クラスに判定を書かない）。
 *     名前のぶつかりは`CanvasNameRules.findMoveConflict`で`moveFolderNameTaken`／`moveCanvasNameTaken`。最終更新日時は変えず、開いているキャンバスは開いたまま。
 *     別のプロジェクトへは移せない（`resolveDropParent`が`null`）ため、`moveCanvasNameTaken`は今は立たない（将来別のプロジェクトへの移動を足すときのために残す）。
 *     移せたら移し先と上の連なりを開く（`#expandContainers`。新規作成・＋フォルダと同じ。開閉の変化は自動保存の契機にしない）。
 *
 * ■ 削除（`deleteCanvas(id)`・中身ごとの削除`deleteNode(id)`）
 *   - `deleteNode`はプロジェクト・フォルダを中身（子孫のフォルダ・キャンバス）ごと消す。最後のプロジェクトは消せない（`false`）。中のキャンバスは消す前の構成から
 *     `listSubtree`で求め、記録の削除と構成からの除去を`commitTreeChange`の1回で書く（中が空でも構成を書く）。開いているキャンバスが中にあれば下の「開いているキャンバス」の手順、
 *     無ければ開いていないキャンバスの削除と同じ。新しい空のキャンバスの置き場所は、フォルダならその実際の親、プロジェクトなら消した後の名前順の先頭のプロジェクト。
 *     残りのキャンバスは同じプロジェクトの中から選び、別のプロジェクトへは飛ばない（キャンバス・フォルダは消す物の属するプロジェクト）。
 *     開いているプロジェクトを消したときは名前順の先頭のプロジェクトへ、そのプロジェクトの最後に開いていたキャンバスを先頭にした候補で切り替える。
 *     成功したら消した識別子を閉じている識別子からも除く。下絵の記録は`UnderlayController.handleCanvasLibraryChange`が一覧の差で消す。
 *   - 対象は一覧の任意のキャンバス。受理条件：読み込み中・処理中・`'unavailable'`でない、`id`が一覧にある（確認の小窓は呼び出し側）。
 *   - 記録の削除と構成からの除去は1回の書き込み（`commitTreeChange`）で行い、成功してから要約と構成を変える（失敗は`'writeFailed'`でメモリは元のまま）。
 *   - 開いていないキャンバス：上の書き込みが成功したら一覧から除いて通知する。失敗なら`'writeFailed'`で一覧に残す。
 *     開いているキャンバス・図形一式・履歴・自動保存には触れない。
 *   - 開いているキャンバス：(1)`prepareSwitch()` (2)保留中の保存と未保存を破棄（確定しない。破棄する未保存は削除の失敗に備えて控える）(3)`#isSwitching = true`
 *     (4)記録を削除。失敗したら`#isSwitching = false`へ戻して中止し（開いているキャンバスのまま。`'writeFailed'`）、
 *     控えた未保存を元へ戻し、破棄した保留分と削除の`await`中の編集を保存するため自動保存を予約し直す（記録は残っているため、そのキャンバス自身へ書く）
 *     (5)成功したら一覧から除き、残りを最終更新日時の新しい順に読み込みを試して最初に読めたものを開く（切り替え処理の手順3〜6。
 *     手順2は不要。候補は同じプロジェクトの中だけ）。1枚も残らない・すべて読めない場合は新しい空のキャンバスを作成して開く（置き場所は消したキャンバスの実際の親）。
 *   - 削除したキャンバスの記録が復活しない理由：保留中の保存は(2)で破棄され、削除の開始から削除後の切り替え処理の手順5の終わり
 *     （`#enterCanvas`内）までの予約は`#isSwitching`で止められ（それ以降の予約は新しく開いたキャンバスのidで行われる）、
 *     削除前に生成済みの書き込みは削除より先に実行される（生成順）。削除のために`#openCanvasId`を`null`にする処理は設けない。
 *
 * ■ 読むだけの照会（`describeContainer(containerId)`・`readCanvasDocument(id)`。`describeContainer`の使い手はzipで保存の手順`CanvasZipExporter`・ドロップの手順`CanvasDropImporter`・キャラクターのキャンバスの照会`CharacterCanvasLink`、パーツの絵の控え`CanvasArtCache`（`readCanvasDocument`）、キャラクターの書き出しの手順`CharacterExporter`（`readCanvasDocument`））
 *   - 状態を変えず、`#isBusy`・`#isSwitching`・保留・未保存・`issue`に触れない。自動保存・切り替え・保存先への書き込みを起こさないため、
 *     「非同期保存と切り替えの順序の保証」「保存に失敗した変更の保持」「処理中の直列化」に関わらない。
 *   - `describeContainer`（同期）：プロジェクト／フォルダの種類・名前と、その属するプロジェクトの全部を開いた行（閉じている印に関係なく）の新しい値。
 *     読み込み中・入れ物でない識別子は`null`。`'unavailable'`でも答える（メモリ上の構成）。
 *   - `readCanvasDocument`（非同期・rejectしない）：保存先の記録を`DocumentSerializer.deserialize`した結果をそのまま返す（`ok`が偽でも返し、`issue`を立てない）。
 *     `'unavailable'`・記録が無い・読み出しの失敗は`null`。開いているキャンバスの記録は画面より古いことがあるので、その中身には`model.getItems()`を使うこと（呼ぶ側の決まり）。
 *     読み込み中・処理中でも受ける。
 *
 * ■ 保存データの消去（`beginErase()`・`failErase()`。手順の持ち主は`SavedDataEraser`）
 *   - `beginErase()`（同期）：読み込み中・処理中でなければ（`'unavailable'`でも）受け、`#isBusy`・`#isErasing`を真にして知らせを消し、保留中の
 *     自動保存（タイマーと`#pendingSaveCanvasId`）を破棄して未保存を偽にし、通知する。呼んだ直後（`await`を挟まずに）`CanvasStorage.clearAll()`を呼ぶこと。
 *   - `#isErasing`が真の間：`#scheduleSave`は何もしない（予約も未保存の印も立てない）、`#isCurrentWrite`は偽（書き込み中だった保存の結果で
 *     `'writeFailed'`・未保存を立てない）。処理中なので開く・新規作成などは受け付けず、`flushPendingSave()`は保留が無いので書かない。
 *     `hasUnsavedChanges()`が偽なので、読み込み直すときに`beforeunload`の確認は出ない。
 *   - 成功のときは`failErase()`を呼ばず、ページを読み込み直すまで消去中のまま。
 *   - `failErase()`（同期。消去に失敗したときだけ。一部だけ消えたときを含む）：消去中でなければ何もしない。消去中・処理中を解き、`'unavailable'`
 *     （保存先は閉じていて以後何も保存できない）・未保存を真にして通知する。
 *
 * ■ ドロップの読み込みの口（`getCreationParentId()`・`ensureFolder(parentId, rawName)`・`createCanvasWithoutOpening(parentId, rawName, items, options)`・`overwriteCanvasInPlace(id, items)`。使い手は`CanvasDropImporter`。印の扱いは「■ 書き出していない変更の印」）
 *   - ドラッグ＆ドロップで落とした複数のファイル・フォルダを、1枚ずつ画面に開かずに読み込むための口。手順（確認・名前のぶつかりの小窓・最後の1つを開く）は呼ぶ側が持つ。
 *   - `getCreationParentId`は照会（入れる先。`#resolveCreationParentId()`と同じ1か所）。`ensureFolder`は同じ名前のフォルダに合わせる（無ければ作る。書き込みは構成だけ）。
 *     `createCanvasWithoutOpening`は記録と置き場所を`commitTreeChange`の1回で書き、書けてから要約・構成へ入れる（失敗は一覧にも構成にも残らない）。
 *     `overwriteCanvasInPlace`は開いていないキャンバスの記録だけを`putRecord`で入れ替える（識別子・名前・置き場所・下絵はそのまま）。
 *   - 受理条件は読み込み中・処理中・`'unavailable'`でない（ほかの管理操作と同じ）。受理したら知らせを消し、`#isBusy`で直列化する。rejectしない。
 *   - 「非同期保存と切り替えの順序の保証」「保存に失敗した変更の保持」を崩さない理由：どの口も開いているキャンバスの状態（図形一式・`#pendingSaveCanvasId`・`#inFlightSave`・
 *     `#isSwitching`・`#hasUnsaved`・`#unplacedCanvasIds`）に触れず、書くのは新しい識別子の記録か開いていないキャンバスの記録と構成だけで、開いているキャンバス宛ての書き込みは今の経路（自動保存）だけ。
 *     開いているキャンバス自身の上書きは`overwriteCanvasFromShapes`へ渡し、最後の1つを開くのは呼ぶ側が今の`openCanvas`で行う。
 *
 * ■ 処理中の直列化
 *   - 保存データの消去（`beginErase()`）も`#isBusy`で他の操作と直列化する。
 *   - 開く・新規作成・開く（ファイル）・上書き・プロジェクトの切り替え・名前の変更・削除・プロジェクト／フォルダの作成・名前の変更・中身ごとの削除・移動・ドロップの読み込みの口（フォルダを探す／作る・開かずに作る・開かずに上書きする）・起動時の復元は`#isBusy`で直列化し、処理中・読み込み中・`'unavailable'`では
 *     新たな操作を受け付けない（`false`で解決）。処理中もキャンバスの編集は止めない（確定手順で整合を取る）。
 *
 * ■ 公開メソッドのPromise
 *   - rejectしない（上書き`overwriteCanvasFromShapes`・プロジェクト／フォルダの操作を含む）。想定した失敗は内部で捕捉して`console.warn`＋`issue`で示す。予期しない例外は`console.warn`のみで`issue`を立てない。
 *   - リスナー（`onChange`で登録した関数）の例外は`#notifyChange`が捕捉して`console.warn`し、残りのリスナーへの通知を続ける
 *     （リスナーの例外で公開メソッドがrejectすることはない）。
 *
 * 依存の制約:
 *   - importはDocumentSerializerと`DocumentFileIO`（`toCanvasNameKey`。書き出すファイル名の比べ方の元）・`CanvasNameRules`（名前の規則）・`CanvasTreeRules`（木の規則）・`UnexportedMarkRules`（印の規則）のみ。CanvasStorage・VectorModel・HistoryManagerは注入で受け取る。
 *     新しい記録を書けないときの確認は`confirmOpenUnsaved`の注入で行う（文言と`window.confirm`はパレット側にあり、本クラスは知らない）。
 *   - DOMに触れない。`setTimeout`/`clearTimeout`/`Date.now`/`Math.random`以外のブラウザAPIを使わない。
 *   - 図形種別の分岐・図形固有のプロパティ名・図形のid形式の知識を持たない（作業データは不透明に扱う）。
 *   - InputTrackerに依存せず操作モードを知らない（進行中の入力操作の中断は注入された`prepareSwitch()`へ委ねる）。
 */
export class CanvasLibrary {
    /**
     * ブラウザ内保存先への読み書き。
     * @type {import('../io/CanvasStorage.js').CanvasStorage}
     */
    #storage;

    /**
     * 開いているキャンバスの図形一式を保持するVectorModel（getItems・replaceAllShapesのみ使用）。
     * @type {import('../core/VectorModel.js').VectorModel}
     */
    #model;

    /**
     * 編集操作の履歴（onChange・clear・getStateTokenのみ使用）。
     * @type {import('../core/HistoryManager.js').HistoryManager}
     */
    #historyManager;

    /**
     * 進行中の入力操作を中断して選択モードへ切り替える注入関数（実体はwiring/ToolSwitchWiringの`applyMode(OperationMode.SELECT)`）。
     * @type {() => void}
     */
    #prepareSwitch;

    /**
     * ビュー変換を初期表示（倍率100%・原点を表示領域の中央）へ戻す注入関数（実体はwiring/VectorViewWiringの`resetViewToCenter()`）。
     * @type {() => void}
     */
    #resetView;

    /**
     * 新しいキャンバスの記録を書けなかったとき、保存しないまま開くかを利用者に確認する注入関数（実体はVectorEditorSetupの`canvasPalette.confirmOpenUnsaved()`）。
     * @type {() => boolean}
     */
    #confirmOpenUnsaved;

    /**
     * キャンバス一覧（メモリ上の要約。作業データは保持しない）。キーはキャンバスの識別子。
     * @type {Map<string, CanvasSummary>}
     */
    #summaries = new Map();

    /**
     * 開いているキャンバスの識別子（読み込み完了前は`null`）。
     * @type {string|null}
     */
    #openCanvasId = null;

    /**
     * 起動時の読み込み中か。`start()`前も真（起動直後の初回の表示同期から読み込み中として扱うため）。
     * @type {boolean}
     */
    #isLoading = true;

    /**
     * 開く・新規作成・開く（ファイル）・プロジェクトの切り替え・名前の変更・削除・起動時の復元の処理中か（直列化のため）。
     * @type {boolean}
     */
    #isBusy = false;

    /**
     * 自動保存の予約を止める区間か（クラスJSDocの「#isSwitching」参照）。
     * @type {boolean}
     */
    #isSwitching = false;

    /**
     * 保存データの消去中か（クラスJSDocの「■ 保存データの消去」参照）。`beginErase()`で真になり、`failErase()`で偽に戻る
     * （成功のときはページを読み込み直すまで真のまま）。真の間は自動保存を予約せず、書き込みの結果を状態へ反映しない。
     * @type {boolean}
     */
    #isErasing = false;

    /**
     * `start()`を呼んだか（2回目以降の呼び出しを無視するため）。
     * @type {boolean}
     */
    #hasStarted = false;

    /**
     * 保存・読み込みの問題（最後に起きたもの1つ）。
     * @type {CanvasIssue}
     */
    #issue = null;

    /**
     * 保留中の自動保存のタイマーid（タイマー待ちでなければ`null`。保留があってもタイマーが無い場合がある：失敗後の再試行待ち・
     * 記録を書けずに開いたキャンバス）。
     * @type {ReturnType<typeof setTimeout>|null}
     */
    #pendingSaveTimer = null;

    /**
     * 保留中（まだ確定していない保存がある）の自動保存の対象キャンバスの識別子（保留が無ければ`null`）。
     * `#scheduleSave`が設定し、`#saveOpenCanvasNow`の開始で解除する（最新の書き込みが失敗すれば設定し直す）。
     * `#enterCanvas`の手順6で更新し（記録を書けずに開いたときのみ非`null`）、開いているキャンバスの削除の開始で破棄する。
     * @type {string|null}
     */
    #pendingSaveCanvasId = null;

    /**
     * ページを離れると失われる変更があるか（`hasUnsavedChanges()`が返す）。
     * 真：最新の書き込みの失敗・記録を書けずに開いた・`'unavailable'`で編集があった。
     * 偽：有効な書き込みの成功・`#enterCanvas`の手順6（記録を書けずに開いた場合を除く）・開いているキャンバスの削除の開始。
     * @type {boolean}
     */
    #hasUnsaved = false;

    /**
     * 書き込み中（`putRecord`の完了待ち）の自動保存の`Promise`（書き込み中でなければ`null`）。
     * `#saveOpenCanvasNow()`が書き込みを開始したときに設定し、完了時（成功・失敗とも）に、それが自分自身である場合のみ`null`へ戻す
     * （後から開始した保存で上書きされていれば戻さない）。`flushPendingSave()`が、保留が無いときにその完了を待つために使う。
     * @type {Promise<boolean>|null}
     */
    #inFlightSave = null;

    /**
     * プロジェクト・フォルダの構成（キャンバスの置き場所を含む。クラスJSDocの「プロジェクト・フォルダの構成」参照）。
     * 起動の完了までは空の構成。
     * @type {import('./CanvasTreeRules.js').CanvasTree}
     */
    #tree = { projects: [], folders: [], canvasParents: {} };

    /**
     * 閉じているプロジェクト・フォルダの識別子。
     * @type {Set<string>}
     */
    #collapsedIds = new Set();

    /**
     * プロジェクトの識別子 → そのプロジェクトで最後に開いていたキャンバスの識別子。
     * `start()`で読み、`#enterCanvas`の手順6で更新して`#saveProjectLastOpened`で書く（書くのは構成にあるプロジェクトの値だけ）。
     * 消したキャンバスの値が残っていても害は無い（読むとき、一覧に無い識別子は開く候補にならない）。
     * 消したプロジェクトの値は、次に書くときに落ちる。作業データ・取り消し/やり直し・書き出しには入れない。
     * @type {Map<string, string>}
     */
    #projectLastOpenedIds = new Map();

    /**
     * 一覧の管理の知らせ（無ければ`null`）。
     * @type {TreeNotice|null}
     */
    #treeNotice = null;

    /**
     * 置き場所がまだ書かれていないキャンバスの識別子（クラスJSDocの「プロジェクト・フォルダの構成」参照）。
     * @type {Set<string>}
     */
    #unplacedCanvasIds = new Set();

    /**
     * 書き出していない変更の印のあるキャンバスの識別子（開いていないキャンバスを含む。クラスJSDocの「■ 書き出していない変更の印」参照）。
     * @type {Set<string>}
     */
    #unexportedIds = new Set();

    /**
     * 開いているキャンバスの基準（書き出したとき・ファイルから開いたとき・印の無いキャンバスを開いたときの`historyManager.getStateToken()`の値）。
     * メモリだけで保存しない。`null`は基準なし。
     * @type {number|null}
     */
    #exportBaseline = null;

    /**
     * 状態の変化時に呼び出すリスナーの配列。
     * @type {Array<Function>}
     */
    #listeners = [];

    /**
     * @param {Object} deps - 依存オブジェクト
     * @param {import('../io/CanvasStorage.js').CanvasStorage} deps.storage - ブラウザ内保存先への読み書き
     * @param {import('../core/VectorModel.js').VectorModel} deps.model - 開いているキャンバスの図形一式を保持するVectorModel
     * @param {import('../core/HistoryManager.js').HistoryManager} deps.historyManager - 編集操作の履歴（自動保存の契機・切り替え時のリセット・印の基準にする状態の識別`getStateToken`）
     * @param {() => void} deps.prepareSwitch - 進行中の入力操作を中断して選択モードへ切り替える関数
     * @param {() => void} deps.resetView - ビュー変換を初期表示（原点を表示領域の中央・倍率100%）へ戻す関数
     * @param {() => boolean} deps.confirmOpenUnsaved - 新しいキャンバスの記録を書けないとき、保存しないまま開くかを確認する関数（開くなら`true`）
     * @throws {Error} prepareSwitch・resetView・confirmOpenUnsavedのいずれかが関数でない場合
     */
    constructor({ storage, model, historyManager, prepareSwitch, resetView, confirmOpenUnsaved }) {
        if (typeof prepareSwitch !== 'function' || typeof resetView !== 'function'
            || typeof confirmOpenUnsaved !== 'function') {
            throw new Error('CanvasLibrary: prepareSwitch・resetView・confirmOpenUnsaved には関数を指定してください。');
        }
        this.#confirmOpenUnsaved = confirmOpenUnsaved;
        this.#storage = storage;
        this.#model = model;
        this.#historyManager = historyManager;
        this.#prepareSwitch = prepareSwitch;
        this.#resetView = resetView;
        this.#historyManager.onChange(() => {
            this.#scheduleSave();
            this.#refreshOpenCanvasMark();
        });
    }

    /**
     * 起動時の復元：保存先を開き、キャンバス一覧を作り、開くキャンバスの決定規則（クラスJSDoc参照）に従って1枚を開く。
     * 2回目以降の呼び出しは何もしない。rejectしない。
     * キャンバス一覧の作成のため、起動時に全記録を`getAllRecords`で一度読み出す（一覧はメモリ上に要約だけを保持し、作業データは保持しない）。
     * 一覧の作成は全記録の一度の読み出しに依存するため、記録の数・大きさが多いほど起動時間が長くなる。
     * 手順：読み込み中として通知 → `open`・`getAllRecords`・`getLastOpenedId`（失敗なら`'unavailable'`でメモリ上の
     * 「無題 1」を切り替え処理の手順4から開く）→ 記録の検証（`id`・`name`が文字列、`updatedAt`が有限の数値。外れた記録は`console.warn`して一覧から除外。
     * 保存先からは消さない）→ 候補を順に読み込み、読めた最初の1枚を切り替え処理の手順3から開く → 読み込み完了として通知。
     * @returns {Promise<void>}
     */
    async start() {
        if (this.#hasStarted) {
            return;
        }
        this.#hasStarted = true;
        this.#isLoading = true;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            let records;
            let lastOpenedId;
            let rawTree;
            let rawCollapsed;
            let rawProjectLastOpened;
            let rawUnexported;
            try {
                await this.#storage.open();
                records = await this.#storage.getAllRecords();
                lastOpenedId = await this.#storage.getLastOpenedId();
                rawTree = await this.#storage.getCanvasTree();
                rawCollapsed = await this.#storage.getCollapsedNodeIds();
                rawProjectLastOpened = await this.#storage.getProjectLastOpenedIds();
                rawUnexported = await this.#storage.getUnexportedCanvasIds();
            } catch (error) {
                console.warn('CanvasLibrary: ブラウザ内の保存先を利用できないため、保存せずに編集を続けます。', error);
                this.#issue = 'unavailable';
                const projectId = this.#issueNodeId('project');
                const summary = {
                    id: this.#issueCanvasId(),
                    name: nextUntitledCanvasName({
                        tree: this.#tree, canvases: [], projectId, toNameKey: toCanvasNameKey
                    }),
                    updatedAt: Date.now()
                };
                this.#summaries.set(summary.id, summary);
                this.#setCanvasMark(summary.id, true);
                this.#tree = createInitialTree(
                    projectId,
                    nextProjectName({ projects: [], folders: [], canvasParents: {} }),
                    [summary.id]
                );
                this.#enterCanvas(summary, []);
                return;
            }

            /** @type {Map<string, Object>} 検証を通った記録（キーはキャンバスの識別子） */
            const recordsById = new Map();
            for (const record of Array.isArray(records) ? records : []) {
                if (!CanvasLibrary.#isValidRecord(record)) {
                    console.warn('CanvasLibrary: 形式が正しくないキャンバス記録を一覧から除外します。', record);
                    continue;
                }
                recordsById.set(record.id, record);
                this.#summaries.set(record.id, { id: record.id, name: record.name, updatedAt: record.updatedAt });
            }

            await this.#loadTree(rawTree, [...recordsById.keys()]);
            this.#collapsedIds = new Set(Array.isArray(rawCollapsed)
                ? rawCollapsed.filter((value) => typeof value === 'string')
                : []);
            this.#projectLastOpenedIds = CanvasLibrary.#readProjectLastOpenedIds(rawProjectLastOpened);
            this.#unexportedIds = readUnexportedCanvasIds(rawUnexported, recordsById.keys());

            const candidates = this.#orderCandidates(null, lastOpenedId);
            await this.#openFirstLoadable(candidates, (summary) => {
                const record = recordsById.get(summary.id);
                return record ? record.document : null;
            }, resolveFirstProjectId(this.#tree));
        } catch (error) {
            console.warn('CanvasLibrary: 起動時の読み込み中に予期しないエラーが発生しました。', error);
        } finally {
            this.#isBusy = false;
            this.#isLoading = false;
            this.#notifyChange();
        }
    }

    /**
     * キャンバス一覧から指定したキャンバスを開く（切り替え処理の手順1〜6）。
     * 受理条件：読み込み中・処理中・`'unavailable'`でない、`id`が一覧にある、開いているキャンバス自身でない。
     * 受理しなければ何もせず`false`。切り替え前のキャンバスの保存（手順2・読み込み後の確定手順`#settleAndEnter`）に失敗した（`'writeFailed'`）・記録が無い・
     * 全体として読み込めない（`'loadFailed'`）場合は中止し、開いているキャンバスのまま`false`。rejectしない。
     * @param {string} id 開くキャンバスの識別子
     * @returns {Promise<boolean>} 開いたか
     */
    async openCanvas(id) {
        if (!this.#canAcceptOperation() || !this.#summaries.has(id) || id === this.#openCanvasId) {
            return false;
        }
        this.#treeNotice = null;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            if (!(await this.#prepareLeave())) {
                return false;
            }
            let record;
            try {
                record = await this.#storage.getRecord(id);
            } catch (error) {
                console.warn('CanvasLibrary: キャンバスの記録を読み出せませんでした。', id, error);
                this.#setIssue('loadFailed');
                return false;
            }
            if (!record) {
                console.warn('CanvasLibrary: キャンバスの記録が見つかりません。', id);
                this.#setIssue('loadFailed');
                return false;
            }
            const result = DocumentSerializer.deserialize(record.document);
            if (!result.ok) {
                console.warn('CanvasLibrary: キャンバスの作業データを読み込めませんでした。', id, result.error);
                this.#setIssue('loadFailed');
                return false;
            }
            const summary = this.#summaries.get(id);
            if (!summary) {
                return false;
            }
            if (result.skipped.length > 0) {
                console.warn('CanvasLibrary: 一部の図形を読み込めませんでした。', id, result.skipped);
            }
            return await this.#settleAndEnter(summary, result.items, result.skipped.length > 0 ? 'partialLoad' : null);
        } catch (error) {
            console.warn('CanvasLibrary: キャンバスを開く処理で予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * 開いているプロジェクトを指定のプロジェクトへ切り替える（切り替え処理の手順1〜6。クラスJSDocの「■ プロジェクトの切り替え」）。
     * 受理条件：読み込み中・処理中・`'unavailable'`でない、`projectId`が構成のプロジェクト、開いているプロジェクトでない。
     * 受理しなければ何もせず`false`（知らせにも触れない）。受理したら知らせを消す。
     * 中止して`false`になる場合：切り替え前の保存に失敗した（手順2・確定手順。`'writeFailed'`。開いているキャンバスのまま）・
     * 新しい「無題 n」の記録を書けず確認で「いいえ」（中止すると新しい「無題 n」のキャンバスは構成に残らない。切り替え先のプロジェクトは残る）。
     * 開くキャンバス：そのプロジェクトで最後に開いていたキャンバス → 最終更新日時の新しい順に読めたもの → 無ければ直下に「無題 n」。
     * 読めなかった候補があれば`'loadFailed'`を残す。rejectしない。
     * @param {string} projectId 切り替え先のプロジェクトの識別子
     * @returns {Promise<boolean>} 切り替えたか
     */
    async switchProject(projectId) {
        if (!this.#canAcceptOperation()
            || getContainerKind(this.#tree, projectId) !== 'project'
            || projectId === this.#resolveOpenProjectId()) {
            return false;
        }
        this.#treeNotice = null;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            if (!(await this.#prepareLeave())) {
                return false;
            }
            const candidates = this.#orderCandidates(projectId, this.#projectLastOpenedIds.get(projectId) ?? null);
            return await this.#openFirstLoadable(
                candidates,
                async (summary) => {
                    const record = await this.#storage.getRecord(summary.id);
                    return record ? record.document : null;
                },
                projectId,
                { isUserOperation: true }
            );
        } catch (error) {
            console.warn('CanvasLibrary: プロジェクトを切り替える処理で予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * 保存データの消去を始める（クラスJSDocの「■ 保存データの消去」。同期）。使い手は`SavedDataEraser`。
     * 受理条件：読み込み中・処理中でない（`'unavailable'`でも受ける。消せる物だけ消すため）。受理しなければ何もせず`false`。
     * 受理したら`#isBusy`・`#isErasing`を真にし、知らせを消し、保留中の自動保存（タイマーと`#pendingSaveCanvasId`）を破棄して
     * 未保存を偽にし（消去は変更を捨てる明示の操作）、通知して`true`。
     * 呼んだ直後（`await`を挟まずに）`CanvasStorage.clearAll()`を呼ぶこと（消去の開始から消去のトランザクションを作るまでに書き込みを作らせない）。
     * 成功のときはページを読み込み直すまで消去中のまま（処理中のまま）で、`failErase()`は呼ばない。
     * `hasUnsavedChanges()`が偽になるため、読み込み直すときに`beforeunload`の確認は出ない。
     * @returns {boolean} 消去を始めたか
     */
    beginErase() {
        if (this.#isLoading || this.#isBusy) {
            return false;
        }
        this.#isBusy = true;
        this.#isErasing = true;
        this.#treeNotice = null;
        if (this.#pendingSaveTimer !== null) {
            clearTimeout(this.#pendingSaveTimer);
            this.#pendingSaveTimer = null;
        }
        this.#pendingSaveCanvasId = null;
        this.#hasUnsaved = false;
        this.#notifyChange();
        return true;
    }

    /**
     * 保存データの消去に失敗したときだけ呼ぶ（一部だけ消えたときを含む。成功のときは呼ばない）。同期。
     * 消去中でなければ何もしない。消去中を解き、処理中を解き、`'unavailable'`にし（保存先は閉じていて以後何も保存できないため。
     * メモリ上だけで編集を続け、出力（JS）・出力（PNG）・インポート・もう一度の消去はできる）、メモリ上の内容が保存先に残っているとは
     * 限らないため未保存を真にして（離れるときに確認を出す）通知する。
     * @returns {void}
     */
    failErase() {
        if (!this.#isErasing) {
            return;
        }
        this.#isErasing = false;
        this.#isBusy = false;
        this.#setIssue('unavailable');
        this.#hasUnsaved = true;
        this.#notifyChange();
    }

    /**
     * 新しい空のキャンバスを作成して開く（切り替え処理の手順1〜6）。名前は新規キャンバスの命名規則に従う。
     * `createCanvasFromShapes(null, [])`への委譲（受理条件・中止条件・rejectしない点は同メソッドに従う）。
     * @returns {Promise<boolean>} 作成して開いたか
     */
    createCanvas() {
        return this.createCanvasFromShapes(null, []);
    }

    /**
     * 指定の名前・図形で新しいキャンバスを作成して開く（切り替え処理の手順1〜6。クラスJSDocの「開く（ファイル）」参照）。
     * 受理条件：読み込み中・処理中・`'unavailable'`でない。受理しなければ何もせず`false`。
     * 手順2（切り替え前のキャンバスの保存）に失敗した場合は中止して`false`（`#summaries`へ登録する前なので一覧に載らない。`'writeFailed'`）。
     * 新しい記録の書き込みに失敗した場合は`confirmOpenUnsaved`で確認し、「いいえ」なら要約を一覧から除いて`false`（開いているキャンバスのまま）、
     * 「はい」なら`'writeFailed'`・未保存として開く（保存できるまで別のキャンバスへは移れない）。
     * 切り替え前の保存の確定（`#settleAndEnter`）に失敗した場合も中止して`false`。
     * 「いいえ」で中止して今のキャンバスのままでも、ファイルの中身はファイルに残るため失われない。
     * 開く（ファイル）は`items`の`collapsed`のまま`replaceAllShapes`へ渡すため、閉じていたフォルダは閉じたまま開く
     * （`replaceAllShapes`は`onCollapsedChange`を通知しない。保存は切り替え処理が管理する）。
     * 名前は`rawName`を正規化し、空なら「無題 n」。空でない名前が置き場所のプロジェクトのキャンバスとぶつかるときは、作らず
     * 知らせ`canvasNameTaken`を立てて`false`（`#prepareLeave`より前。副作用なし）。置き場所は`#resolveCreationParentId()`を呼び出しの最初に1回だけ求め、
     * 名前の判定と作成の両方へ同じ値を使う。作ったキャンバスは置き場所へ入り、作って開けたら置き場所と上の連なりを開く（閉じていれば開く）。記録の作業データは`items`（アイテムの入れ子）を現行版で`serialize`したもの。
     * `'partialLoad'`は立てない（`loadIssue`は`null`）。rejectしない。
     * 書き出していない変更の印：要約の登録の直後に`resolveCreatedCanvasMark`で決める（`options.fileCanvasName`が無ければ付く。
     * ファイルから求めた名前と同じ名前で作ったときは付かず、取り消しの基準は開いた直後になる）。
     * @param {*} rawName キャンバス名の候補（`null`・空なら「無題 n」）
     * @param {Array<*>} items 開くアイテムの配列（`deserialize`の`items`。不透明に扱う）
     * @param {{fileCanvasName?: string}} [options] `fileCanvasName`：ファイルから求めた名前（開く（ファイル）が渡す。文字列でなければ無いものとして扱う）
     * @returns {Promise<boolean>} 作成して開いたか
     */
    async createCanvasFromShapes(rawName, items, options = {}) {
        if (!this.#canAcceptOperation()) {
            return false;
        }
        this.#treeNotice = null;
        const parentId = this.#resolveCreationParentId();
        const requestedName = normalizeName(rawName);
        if (requestedName !== '') {
            const conflict = findCanvasNameConflict({
                tree: this.#tree,
                canvases: this.#namedCanvases(),
                projectId: resolveProjectId(this.#tree, parentId),
                name: requestedName,
                toNameKey: toCanvasNameKey
            });
            if (conflict !== null) {
                this.#treeNotice = { kind: 'canvasNameTaken', name: requestedName };
                this.#notifyChange();
                return false;
            }
        }
        this.#isBusy = true;
        this.#notifyChange();
        try {
            if (!(await this.#prepareLeave())) {
                return false;
            }
            const created = await this.#createAndEnter(
                null, parentId, rawName, items, true, CanvasLibrary.#readFileCanvasName(options)
            );
            if (created && parentId !== null) {
                this.#expandContainers(parentId);
            }
            return created;
        } catch (error) {
            console.warn('CanvasLibrary: キャンバスの新規作成で予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * 開く（ファイル）で作ろうとしているキャンバスの名前が、置き場所のプロジェクトでぶつかるかを調べる（照会。状態を変えない・知らせも立てない）。
     * 置き場所は`#resolveCreationParentId()`（`createCanvasFromShapes`と同じ1か所）。使い手は開く（ファイル）の流れ（名前がぶつかったときの小窓の前の確かめ）。
     * `name`は`CanvasNameRules.normalizeName`で正規化した名前（空なら置き場所のプロジェクトの「無題 n」）、`conflict`は同じプロジェクトで書き出すファイル名が
     * ぶつかるキャンバス（無ければ`null`）、`projectName`はそのプロジェクトの名前、`suggestion`はぶつかるときだけ、番号を足した（「hero 2」）ぶつからない名前
     * （ぶつからなければ`null`）。
     * @param {*} rawName キャンバス名の候補（`null`・空なら「無題 n」）
     * @returns {{name: string, conflict: ({id: string, name: string}|null), projectName: string, suggestion: (string|null)}}
     */
    checkNewCanvasName(rawName) {
        const projectId = resolveProjectId(this.#tree, this.#resolveCreationParentId());
        const canvases = this.#namedCanvases();
        const findConflict = (name) => findCanvasNameConflict({
            tree: this.#tree, canvases, projectId, name, toNameKey: toCanvasNameKey
        });
        const name = normalizeName(rawName) || nextUntitledCanvasName({
            tree: this.#tree, canvases, projectId, toNameKey: toCanvasNameKey
        });
        const conflict = findConflict(name);
        const project = this.#tree.projects.find((candidate) => candidate.id === projectId);
        return {
            name,
            conflict,
            projectName: project ? project.name : '',
            suggestion: conflict === null ? null : suggestNumberedName(name, (candidate) => findConflict(candidate) !== null)
        };
    }

    /**
     * 既にあるキャンバスの中身を、ファイルから読み取った図形で入れ替える（クラスJSDocの「上書き」参照）。
     * 受理条件：読み込み中・処理中・`'unavailable'`でない、`id`が一覧にある（開いているキャンバス自身でもよい）。受理しなければ何もせず`false`。
     * 手順：切り替え処理の手順1〜2（`#prepareLeave`）→ 確定手順と手順4〜6（`#settleAndEnter(summary, items, null)`）→ 抜けた直後に
     * `#pendingSaveCanvasId = id`として`#saveOpenCanvasNow()`で今の図形一式（ファイルの図形）をその記録へ書く（最終更新日時も更新）。
     * 識別子・名前・置き場所・下絵は変えず、履歴はリセットされる（取り消しはできない）。`'partialLoad'`は立てない。
     * 戻り値：入れ替える前に中止した（切り替え前の保存の失敗・予期しない例外）・受け付けないは`false`（図形は入れ替わらない）。
     * 入れ替えたら、その後の記録の書き込みに失敗しても`true`（失敗は自動保存の失敗と同じく保留・未保存・`'writeFailed'`として示される）。rejectしない。
     * 書き出していない変更の印：入れ替えた直後（記録の書き込みの前）に`#markOpenCanvasAsFile()`で印を外し、基準を今の履歴の状態にする。
     * @param {string} id 上書きするキャンバスの識別子
     * @param {Array<*>} items ファイルから読み取ったアイテムの配列（`deserialize`の`items`。不透明に扱う）
     * @returns {Promise<boolean>} 入れ替えたか
     */
    async overwriteCanvasFromShapes(id, items) {
        if (!this.#canAcceptOperation() || !this.#summaries.has(id)) {
            return false;
        }
        this.#treeNotice = null;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            if (!(await this.#prepareLeave())) {
                return false;
            }
            const summary = this.#summaries.get(id);
            if (!summary || !(await this.#settleAndEnter(summary, items, null))) {
                return false;
            }
            // 確定手順を抜けた時点で切り替え前の保存はすべて確定済み。ここから先に書かれる保存は新しい中身だけ
            this.#markOpenCanvasAsFile();
            this.#pendingSaveCanvasId = id;
            await this.#saveOpenCanvasNow();
            return true;
        } catch (error) {
            console.warn('CanvasLibrary: キャンバスの上書きで予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * ドロップの読み込みの入れる先（照会。状態を変えない・知らせも立てない）。`#resolveCreationParentId()`（開く（ファイル）・新規作成と同じ1か所）を返す。
     * 使い手は`CanvasDropImporter`（落とした時点で1回だけ求める）。
     * @returns {string|null} 入れる先のプロジェクトかフォルダの識別子（プロジェクトが1つも無ければ`null`）
     */
    getCreationParentId() {
        return this.#resolveCreationParentId();
    }

    /**
     * ドロップの読み込みの口：`parentId`の直下に、同じ名前のフォルダがあればその識別子を返し、無ければ作ってその識別子を返す（クラスJSDocの「ドロップの読み込みの口」参照）。
     * 受理条件：読み込み中・処理中・`'unavailable'`でない、`parentId`がプロジェクトかフォルダ。外れれば`null`（状態に触れない）。
     * 名前は`normalizeName(rawName)`（空なら「フォルダ n」）。同じ名前（`toNodeNameKey`。前後の空白・大文字小文字を除いて比べる）のフォルダがあれば、
     * 書かず通知もせずにその識別子を返す（合わせる）。無ければ`createFolder`と同じ手順（知らせを消す・`#isBusy`で直列化・`#commitTreeOnly`で書けてからメモリの構成へ入れる）で
     * 作り、置き場所と上の連なりを開く。書けなければ`null`（`'writeFailed'`・メモリの構成は元のまま）。開いているキャンバスの状態・自動保存には触れない。rejectしない。
     * @param {string} parentId 入れる先のプロジェクトかフォルダの識別子
     * @param {*} rawName フォルダ名の候補
     * @returns {Promise<string|null>} 合わせた・作ったフォルダの識別子。受理しない・書けないときは`null`
     */
    async ensureFolder(parentId, rawName) {
        if (!this.#canAcceptOperation() || getContainerKind(this.#tree, parentId) === null) {
            return null;
        }
        const name = normalizeName(rawName) || nextFolderName(this.#tree, parentId);
        const existing = findFolderNameConflict({ tree: this.#tree, parentId, name });
        if (existing !== null) {
            return existing.id;
        }
        this.#treeNotice = null;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            const id = this.#issueNodeId('folder');
            const created = await this.#commitTreeOnly(addFolder(this.#tree, { id, name, parentId }));
            if (!created) {
                return null;
            }
            this.#expandContainers(parentId);
            return id;
        } catch (error) {
            console.warn('CanvasLibrary: ドロップのフォルダの作成で予期しないエラーが発生しました。', error);
            return null;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * ドロップの読み込みの口：画面のキャンバスを替えずに、`parentId`の直下に新しいキャンバスを作る（クラスJSDocの「ドロップの読み込みの口」参照）。
     * 受理条件：読み込み中・処理中・`'unavailable'`でない、`parentId`がプロジェクトかフォルダ。外れれば`null`。
     * 名前は`normalizeName(rawName)`（空なら`parentId`の属するプロジェクトの「無題 n」）。同じプロジェクトにぶつかる名前は、作らず`null`（知らせは立てない。
     * 呼ぶ側が先に`checkNewCanvasName`で確かめる前提の防御）。記録`{ id, name, updatedAt, document }`と置き場所を`commitTreeChange`の1回（1つのトランザクション）で書き、
     * **書けてから**要約・構成へ入れる（失敗は`console.warn`＋`'writeFailed'`で`null`。一覧にも構成にも残らない）。成功したら置き場所と上の連なりを開く。
     * 開いているキャンバス・図形一式・履歴・ビュー・自動保存（`#pendingSaveCanvasId`・`#inFlightSave`・`#isSwitching`・`#hasUnsaved`）・`#unplacedCanvasIds`には触れない。`#isBusy`で直列化する。rejectしない。
     * 書き出していない変更の印：書けて要約へ入れたときに`resolveCreatedCanvasMark`で決める（書けなければ印の記録は増えない）。
     * @param {string} parentId 入れる先のプロジェクトかフォルダの識別子
     * @param {*} rawName キャンバス名の候補（`null`・空なら「無題 n」）
     * @param {Array<*>} items 作業データにするアイテムの配列（`deserialize`の`items`。不透明に扱う）
     * @param {{fileCanvasName?: string}} [options] `fileCanvasName`：ファイルから求めた名前（文字列でなければ無いものとして扱い、印を付ける）
     * @returns {Promise<string|null>} 作ったキャンバスの識別子。受理しない・ぶつかる・書けないときは`null`
     */
    async createCanvasWithoutOpening(parentId, rawName, items, options = {}) {
        if (!this.#canAcceptOperation() || getContainerKind(this.#tree, parentId) === null) {
            return null;
        }
        const projectId = resolveProjectId(this.#tree, parentId);
        const canvases = this.#namedCanvases();
        const name = normalizeName(rawName) || nextUntitledCanvasName({
            tree: this.#tree, canvases, projectId, toNameKey: toCanvasNameKey
        });
        if (findCanvasNameConflict({ tree: this.#tree, canvases, projectId, name, toNameKey: toCanvasNameKey }) !== null) {
            return null;
        }
        this.#treeNotice = null;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            const summary = { id: this.#issueCanvasId(), name, updatedAt: Date.now() };
            const nextTree = moveNode(this.#tree, summary.id, parentId);
            try {
                await this.#storage.commitTreeChange({
                    tree: nextTree,
                    putRecords: [{
                        id: summary.id,
                        name: summary.name,
                        updatedAt: summary.updatedAt,
                        document: DocumentSerializer.serialize(items)
                    }]
                });
            } catch (error) {
                console.warn('CanvasLibrary: ドロップのキャンバスの記録に失敗しました。', summary.id, error);
                this.#setIssue('writeFailed');
                return null;
            }
            this.#summaries.set(summary.id, summary);
            this.#setCanvasMark(summary.id, resolveCreatedCanvasMark({
                createdName: summary.name,
                fileCanvasName: CanvasLibrary.#readFileCanvasName(options)
            }));
            this.#tree = nextTree;
            this.#expandContainers(parentId);
            return summary.id;
        } catch (error) {
            console.warn('CanvasLibrary: ドロップのキャンバスの作成で予期しないエラーが発生しました。', error);
            return null;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * ドロップの読み込みの口：既にあるキャンバスの中身を、画面のキャンバスを替えずにファイルの図形で入れ替える（クラスJSDocの「ドロップの読み込みの口」参照）。
     * `id`が開いているキャンバスなら`overwriteCanvasFromShapes(id, items)`へ渡す（開いているキャンバス自身の上書きは今の経路だけ。確定手順の後に書くので、
     * 上書きした中身が自動保存で元に戻らない。履歴はリセットされる）。
     * 開いていないキャンバスは、受理条件（読み込み中・処理中・`'unavailable'`でない、`id`が一覧にある、置き場所がまだ書かれていないキャンバスでない）を満たすときだけ、
     * 記録`{ id, name: 要約の名前, updatedAt: Date.now(), document }`を`putRecord`で書き、成功したら要約の最終更新日時を更新して`true`
     * （識別子・名前・置き場所・下絵はそのまま）。書けたときに印を外す（失敗では変えない）。失敗は`console.warn`＋`'writeFailed'`で`false`。開いているキャンバスの状態・自動保存には触れない。
     * `#isBusy`で直列化する。rejectしない。
     * @param {string} id 上書きするキャンバスの識別子
     * @param {Array<*>} items ファイルから読み取ったアイテムの配列（`deserialize`の`items`。不透明に扱う）
     * @returns {Promise<boolean>} 入れ替えたか
     */
    async overwriteCanvasInPlace(id, items) {
        if (id === this.#openCanvasId) {
            return this.overwriteCanvasFromShapes(id, items);
        }
        if (!this.#canAcceptOperation() || !this.#summaries.has(id) || this.#unplacedCanvasIds.has(id)) {
            return false;
        }
        this.#treeNotice = null;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            const summary = this.#summaries.get(id);
            const updatedAt = Date.now();
            try {
                await this.#storage.putRecord({
                    id, name: summary.name, updatedAt, document: DocumentSerializer.serialize(items)
                });
            } catch (error) {
                console.warn('CanvasLibrary: ドロップのキャンバスの上書きの書き込みに失敗しました。', id, error);
                this.#setIssue('writeFailed');
                return false;
            }
            summary.updatedAt = updatedAt;
            this.#setCanvasMark(id, false);
            return true;
        } catch (error) {
            console.warn('CanvasLibrary: ドロップのキャンバスの上書きで予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * キャンバスの名前を変更する（クラスJSDocの「名前の変更」参照）。
     * 受理条件：読み込み中・処理中・`'unavailable'`でない、`id`が一覧にある、`rawName`が文字列で前後の空白を除いて空でない。
     * 100文字（`CanvasNameRules.normalizeName`の上限）を超える名前は先頭から切り詰めて受理する（切り詰めで末尾に残った空白も除く）。
     * 変更後の名前が現在の名前と同じなら書き込まず`false`。受理時はメモリ上の名前を更新して通知し、保存先の名前のみを書き換える
     * （最終更新日時は変えない）。書き込みの失敗・記録が無い場合は`console.warn`＋`'writeFailed'`（メモリ上の名前は新しいまま）。
     * rejectしない。
     * @param {string} id 名前を変更するキャンバスの識別子
     * @param {*} rawName 利用者が入力した名前（前後の空白を除いて使う）
     * @returns {Promise<boolean>} 名前を変更したか（保存先への書き込みに失敗した場合も、メモリ上で変更していれば`true`）
     */
    async renameCanvas(id, rawName) {
        if (!this.#canAcceptOperation() || !this.#summaries.has(id) || typeof rawName !== 'string') {
            return false;
        }
        const name = normalizeName(rawName);
        if (name === '') {
            return false;
        }
        const hadNotice = this.#treeNotice !== null;
        this.#treeNotice = null;
        const summary = this.#summaries.get(id);
        if (name === summary.name) {
            if (hadNotice) {
                this.#notifyChange();
            }
            return false;
        }
        const conflict = findCanvasNameConflict({
            tree: this.#tree,
            canvases: this.#namedCanvases(),
            projectId: resolveProjectId(this.#tree, id),
            name,
            excludeId: id,
            toNameKey: toCanvasNameKey
        });
        if (conflict !== null) {
            this.#treeNotice = { kind: 'canvasNameTaken', name };
            this.#notifyChange();
            return false;
        }
        this.#isBusy = true;
        this.#summaries.set(id, { ...summary, name });
        this.#setCanvasMark(id, true);
        if (id === this.#openCanvasId) {
            this.#exportBaseline = null;
        }
        this.#notifyChange();
        try {
            let renamed;
            try {
                renamed = await this.#storage.renameRecord(id, name);
            } catch (error) {
                console.warn('CanvasLibrary: キャンバスの名前の保存に失敗しました。', id, error);
                this.#setIssue('writeFailed');
                return true;
            }
            if (renamed !== true) {
                console.warn('CanvasLibrary: 名前を変更するキャンバスの記録が見つかりません。', id);
                this.#setIssue('writeFailed');
            }
            return true;
        } catch (error) {
            console.warn('CanvasLibrary: 名前の変更で予期しないエラーが発生しました。', error);
            return true;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * キャンバスを削除する（クラスJSDocの「削除」参照）。
     * 受理条件：読み込み中・処理中・`'unavailable'`でない、`id`が一覧にある。受理しなければ何もせず`false`。
     * 記録の削除と構成からの除去は`commitTreeChange`の1回で書き、成功してから要約と構成を変える。
     * 開いていないキャンバスは一覧から除く（開いているキャンバス・図形一式・履歴・自動保存には触れない）。
     * 開いているキャンバスは、保留中の保存を破棄し`#isSwitching = true`にしてから記録を削除し、成功したら残りのうち消したキャンバスと
     * 同じプロジェクトの中で最終更新日時の新しい順に最初に読めたものを開く（別のプロジェクトへは飛ばない。同じプロジェクトに残らなければ、
     * 別のプロジェクトにキャンバスがあっても、消したキャンバスの実際の親へ新しい空のキャンバスを作成して開く）。
     * 削除に失敗した場合は`console.warn`＋`'writeFailed'`で一覧に残し（開いているキャンバスなら`#isSwitching = false`へ戻して
     * 自動保存を予約し直す）、`false`。rejectしない。
     * @param {string} id 削除するキャンバスの識別子
     * @returns {Promise<boolean>} 削除したか
     */
    async deleteCanvas(id) {
        if (!this.#canAcceptOperation() || !this.#summaries.has(id)) {
            return false;
        }
        this.#isBusy = true;
        this.#notifyChange();
        try {
            this.#treeNotice = null;
            const nextTree = removeCanvases(this.#tree, [id]);
            if (id !== this.#openCanvasId) {
                return await this.#deleteClosedCanvases([id], nextTree);
            }
            return await this.#deleteOpenCanvases([id], nextTree, {
                projectId: resolveProjectId(this.#tree, id),
                preferredId: null,
                fallbackParentId: resolveParentId(this.#tree, id)
            });
        } catch (error) {
            console.warn('CanvasLibrary: キャンバスの削除で予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * 空のプロジェクト「プロジェクト n」を足し、そのプロジェクトへ切り替えて直下に「無題 1」を作って開く
     * （クラスJSDocの「プロジェクト・フォルダの操作」参照）。
     * 受理条件：読み込み中・処理中・`'unavailable'`でない。受理したら知らせを消す。手順：(1)`#prepareLeave()`（保存に失敗していれば作らず`false`）
     * (2)構成の書き込み（`commitTreeChange`）が成功してからメモリの構成を変えて通知する（失敗は`console.warn`＋`'writeFailed'`でメモリは元のまま。`false`）
     * (3)`#createAndEnter(null, 新しいプロジェクト, null, [], true)`で「無題 1」を作って開く（記録を書けないときの確認の小窓・確定手順を通る）。
     * (3)が中止された（確認で「いいえ」・確定手順の失敗）ときは、空のプロジェクトは構成に残り、今のキャンバスのまま`false`
     * （次にそのプロジェクトへ切り替えると「無題 1」が作られる）。rejectしない。
     * @returns {Promise<boolean>} 作って切り替えたか
     */
    async createProject() {
        if (!this.#canAcceptOperation()) {
            return false;
        }
        this.#treeNotice = null;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            if (!(await this.#prepareLeave())) {
                return false;
            }
            const projectId = this.#issueNodeId('project');
            const nextTree = addProject(this.#tree, { id: projectId, name: nextProjectName(this.#tree) });
            if (!(await this.#commitTreeOnly(nextTree))) {
                return false;
            }
            return await this.#createAndEnter(null, projectId, null, [], true);
        } catch (error) {
            console.warn('CanvasLibrary: プロジェクトの作成で予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * `#resolveCreationParentId()`の直下に空のフォルダ「フォルダ n」を足す。成功したら置き場所と上の連なりを開く（`#expandContainers`）。
     * 受理条件・書き込みの扱いは`createProject`と同じ。置き場所が無ければ（プロジェクトが1つも無い。通常は起きない）`false`。rejectしない。
     * @returns {Promise<boolean>} 足したか
     */
    async createFolder() {
        if (!this.#canAcceptOperation()) {
            return false;
        }
        const parentId = this.#resolveCreationParentId();
        if (parentId === null) {
            return false;
        }
        this.#treeNotice = null;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            const nextTree = addFolder(this.#tree, {
                id: this.#issueNodeId('folder'), name: nextFolderName(this.#tree, parentId), parentId
            });
            const created = await this.#commitTreeOnly(nextTree);
            if (created) {
                this.#expandContainers(parentId);
            }
            return created;
        } catch (error) {
            console.warn('CanvasLibrary: フォルダの作成で予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * プロジェクト・フォルダの名前を変更する（クラスJSDocの「プロジェクト・フォルダの操作」参照）。
     * 受理条件：読み込み中・処理中・`'unavailable'`でない、`id`が構成のプロジェクトかフォルダ、`rawName`が文字列で正規化して空でない。
     * 正規化後の名前が今の名前と同じなら書かず`false`。プロジェクトはほかのプロジェクトと、フォルダは同じ親のほかのフォルダと
     * 前後の空白・大文字小文字を除いて比べ、ぶつかれば書かず知らせ`projectNameTaken`／`folderNameTaken`で`false`。
     * 書き込みが成功してからメモリの構成を変える（失敗は`'writeFailed'`でメモリは元のまま）。rejectしない。
     * @param {string} id プロジェクトかフォルダの識別子
     * @param {*} rawName 利用者が入力した名前
     * @returns {Promise<boolean>} 名前を変更したか
     */
    async renameNode(id, rawName) {
        const kind = getContainerKind(this.#tree, id);
        if (!this.#canAcceptOperation() || kind === null || typeof rawName !== 'string') {
            return false;
        }
        const name = normalizeName(rawName);
        if (name === '') {
            return false;
        }
        const hadNotice = this.#treeNotice !== null;
        this.#treeNotice = null;
        const node = (kind === 'project' ? this.#tree.projects : this.#tree.folders).find((item) => item.id === id);
        if (!node || name === node.name) {
            if (hadNotice) {
                this.#notifyChange();
            }
            return false;
        }
        const conflict = kind === 'project'
            ? findProjectNameConflict({ tree: this.#tree, name, excludeId: id })
            : findFolderNameConflict({ tree: this.#tree, parentId: resolveParentId(this.#tree, id), name, excludeId: id });
        if (conflict !== null) {
            this.#treeNotice = { kind: kind === 'project' ? 'projectNameTaken' : 'folderNameTaken', name };
            this.#notifyChange();
            return false;
        }
        this.#isBusy = true;
        this.#notifyChange();
        try {
            return await this.#commitTreeOnly(renameContainer(this.#tree, id, name));
        } catch (error) {
            console.warn('CanvasLibrary: 名前の変更で予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * プロジェクト・フォルダを中身（子孫のフォルダ・キャンバス）ごと削除する（クラスJSDocの「削除」参照。確認の小窓は呼び出し側）。
     * 受理条件：読み込み中・処理中・`'unavailable'`でない、`id`が構成のプロジェクトかフォルダ、最後のプロジェクトでない（そのときは`false`）。
     * 中のキャンバスは消す前の構成から`listSubtree`で求め、記録の削除と構成からの除去は`commitTreeChange`の1回で書く。
     * 開いているキャンバスが中にあれば`#deleteOpenCanvases`（フォルダは同じプロジェクトの残りへ切り替え、別のプロジェクトへは飛ばない。残らなければ
     * 置き場所へ新しい空のキャンバス。置き場所はフォルダならその実際の親。プロジェクトは新しい構成の名前順の先頭のプロジェクトへ、
     * そのプロジェクトで最後に開いていたキャンバスを先頭にした候補で切り替え、残らなければそのプロジェクトの直下に新しい空のキャンバス）、
     * 無ければ`#deleteClosedCanvases`（中が空でも構成を書く）。
     * 成功したら消した識別子を閉じている識別子から除く。失敗は`'writeFailed'`でメモリは元のまま。rejectしない。
     * @param {string} id プロジェクトかフォルダの識別子
     * @returns {Promise<boolean>} 削除したか
     */
    async deleteNode(id) {
        if (!this.#canAcceptOperation() || !canDeleteContainer(this.#tree, id)) {
            return false;
        }
        const kind = getContainerKind(this.#tree, id);
        this.#isBusy = true;
        this.#notifyChange();
        try {
            this.#treeNotice = null;
            const canvasIds = Array.from(this.#summaries.keys());
            const inside = listSubtree(this.#tree, canvasIds, id);
            const nextTree = removeContainer(this.#tree, id, canvasIds);
            const hasOpenCanvas = this.#openCanvasId !== null && inside.canvasIds.includes(this.#openCanvasId);
            let deleted;
            if (hasOpenCanvas) {
                let destination;
                if (kind === 'project') {
                    const target = resolveFirstProjectId(nextTree);
                    destination = {
                        projectId: target,
                        preferredId: this.#projectLastOpenedIds.get(target) ?? null,
                        fallbackParentId: target
                    };
                } else {
                    destination = {
                        projectId: resolveProjectId(this.#tree, id),
                        preferredId: null,
                        fallbackParentId: resolveParentId(this.#tree, id)
                    };
                }
                deleted = await this.#deleteOpenCanvases(inside.canvasIds, nextTree, destination);
            } else {
                deleted = await this.#deleteClosedCanvases(inside.canvasIds, nextTree);
            }
            if (deleted) {
                let changed = this.#collapsedIds.delete(id);
                for (const folderId of inside.folderIds) {
                    changed = this.#collapsedIds.delete(folderId) || changed;
                }
                if (changed && this.#issue !== 'unavailable') {
                    this.#saveCollapsed();
                }
            }
            return deleted;
        } catch (error) {
            console.warn('CanvasLibrary: プロジェクト・フォルダの削除で予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * フォルダ・キャンバスを`parentId`（プロジェクトかフォルダ）の直下へ移す（クラスJSDocの「プロジェクト・フォルダの操作」参照）。
     * 受理条件：読み込み中・処理中・`'unavailable'`でない、`CanvasTreeRules.resolveDropParent`の結果が`parentId`と同じ
     * （動かす物がフォルダ・キャンバスで、`parentId`が入れ物で、自分・自分の中・今の親でない。判定はこの規則の1か所。満たさなければ何もせず`false`）。
     * `CanvasNameRules.findMoveConflict`が理由を返せば書かず知らせ`moveFolderNameTaken`／`moveCanvasNameTaken`で`false`。
     * ただし別のプロジェクトへは`resolveDropParent`が`null`にするため移せず、`moveCanvasNameTaken`は今は立たない。
     * 書き込み（`commitTreeChange({ tree })`）が成功してからメモリの構成を変える（失敗は`'writeFailed'`でメモリは元のまま）。
     * 移せたら移し先と上の連なりを開く（`#expandContainers`。閉じていれば開く。開閉の変化は自動保存の契機にしない。失敗時は開かない）。
     * 最終更新日時は変えず、開いているキャンバスは開いたまま。rejectしない。
     * @param {string} id 移すフォルダかキャンバスの識別子
     * @param {string} parentId 移し先のプロジェクトかフォルダの識別子
     * @returns {Promise<boolean>} 移したか
     */
    async moveNode(id, parentId) {
        if (!this.#canAcceptOperation() || this.resolveDropParent(id, parentId) !== parentId) {
            return false;
        }
        this.#treeNotice = null;
        const conflict = findMoveConflict({
            tree: this.#tree, canvases: this.#namedCanvases(), nodeId: id, parentId, toNameKey: toCanvasNameKey
        });
        if (conflict !== null) {
            this.#treeNotice = {
                kind: conflict.kind === 'folder' ? 'moveFolderNameTaken' : 'moveCanvasNameTaken',
                name: conflict.name
            };
            this.#notifyChange();
            return false;
        }
        this.#isBusy = true;
        this.#notifyChange();
        try {
            const moved = await this.#commitTreeOnly(moveNode(this.#tree, id, parentId));
            if (moved) {
                this.#expandContainers(parentId);
            }
            return moved;
        } catch (error) {
            console.warn('CanvasLibrary: 移動で予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#isBusy = false;
            this.#notifyChange();
        }
    }

    /**
     * ドラッグの落とし先の照会（状態を変えない）。`CanvasTreeRules.resolveDropParent`に構成と一覧のキャンバスの識別子を渡した結果。
     * @param {string} draggedId 動かす物（フォルダかキャンバス）の識別子
     * @param {string|null} targetId ポインターの下の行の識別子
     * @returns {string|null} 落とし先の入れ物の識別子。落とせなければ`null`
     */
    resolveDropParent(draggedId, targetId) {
        return resolveDropParent({
            tree: this.#tree, canvasIds: Array.from(this.#summaries.keys()), draggedId, targetId
        });
    }

    /**
     * 入れ物（プロジェクト・フォルダ）の種類・名前と、その属するプロジェクトの全部を開いた一覧の行の照会（状態を変えない。zipで保存の手順が使う）。
     * `#isBusy`・`#isSwitching`・保留・未保存・`issue`に触れず、自動保存・切り替え・書き込みを起こさない。`'unavailable'`でも答える（メモリ上の構成）。
     * `rows`は`buildCanvasTreeRows`で作った新しい配列（閉じている印に関係なく全部を開いた行）。構成`#tree`そのものは渡さない。
     * @param {string} containerId プロジェクトかフォルダの識別子
     * @returns {{kind: string, id: string, name: string, rows: Array<import('./CanvasTreeRules.js').CanvasTreeRow>}|null}
     *     読み込み中、またはプロジェクト・フォルダでない（キャンバス・無い識別子）ときは`null`
     */
    describeContainer(containerId) {
        if (this.#isLoading) {
            return null;
        }
        const kind = getContainerKind(this.#tree, containerId);
        if (kind === null) {
            return null;
        }
        const container = this.#tree.projects.find((project) => project.id === containerId)
            ?? this.#tree.folders.find((folder) => folder.id === containerId);
        return {
            kind,
            id: containerId,
            name: container.name,
            rows: buildCanvasTreeRows({
                tree: this.#tree,
                canvases: this.#namedCanvases(),
                collapsedIds: [],
                openCanvasId: this.#openCanvasId,
                projectId: resolveProjectId(this.#tree, containerId)
            })
        };
    }

    /**
     * ブラウザ内の記録を読んで`DocumentSerializer.deserialize`した結果を返す（読むだけ。状態を変えない）。
     * `#isBusy`・`#isSwitching`・保留・未保存・`issue`に触れず、書き込み・自動保存・切り替えを起こさない。読み込み中・処理中でも受ける。
     * 開いているキャンバスの記録は画面より古いことがある（自動保存の前の編集を含まない）ので、開いているキャンバスの中身には使わず
     * `model.getItems()`を使うこと（呼ぶ側の決まり）。rejectしない。
     * @param {string} id キャンバスの識別子
     * @returns {Promise<import('../io/DocumentSerializer.js').DeserializeResult|null>}
     *     `deserialize`の結果（`ok`が偽でもそのまま）。`'unavailable'`（保存先を呼ばない）・記録が無い・読み出しの失敗は`null`
     */
    async readCanvasDocument(id) {
        if (this.#issue === 'unavailable') {
            return null;
        }
        let record;
        try {
            record = await this.#storage.getRecord(id);
        } catch (error) {
            console.warn('CanvasLibrary: キャンバスの記録を読み出せませんでした。', id, error);
            return null;
        }
        if (!record) {
            console.warn('CanvasLibrary: キャンバスの記録が見つかりません。', id);
            return null;
        }
        return DocumentSerializer.deserialize(record.document);
    }

    /**
     * 履歴によらない自動保存を予約する（折りたたみの変化用。`#scheduleSave()`を呼ぶだけ。書き出していない変更の印には触れない）。
     * 予約しない条件・保留・失敗の扱いは`historyManager.onChange`での予約と同じ（開いているキャンバスが無い・切り替え中・`'unavailable'`では予約しない）。
     * @returns {void}
     */
    requestSave() {
        this.#scheduleSave();
    }

    /**
     * 保留中の自動保存・書き込み中の自動保存を確定する（main.jsがページ非表示時に呼ぶ。切り替え処理の手順2・確定手順でも使う）。
     *   - 保留（`#pendingSaveCanvasId`が非`null`。タイマー待ち、または失敗後の再試行待ち・記録を書けずに開いたキャンバス）があれば、
     *     タイマーの有無によらず直ちに`#saveOpenCanvasNow()`で保存し、その結果を返す（作業データの取得と書き込みの呼び出しは
     *     本メソッド内で同期的に行われる。ページ非表示時の確定はこれに依存する）。
     *   - 保留が無く書き込み中の保存（`#inFlightSave`）があれば、その完了を待って成否を返す（書き込み中の
     *     保存の失敗でも、切り替え処理が切り替えを中止できるようにするため）。
     *   - どちらも無ければ`true`で解決する。
     * rejectしない。
     * @returns {Promise<boolean>} 保存が成功した（または保存すべきものが無かった）か
     */
    flushPendingSave() {
        if (this.#pendingSaveCanvasId !== null) {
            return this.#saveOpenCanvasNow();
        }
        if (this.#inFlightSave !== null) {
            return this.#inFlightSave;
        }
        return Promise.resolve(true);
    }

    /**
     * ページを離れると失われる変更があるか（保存に失敗した変更・記録を書けずに開いたキャンバス・`'unavailable'`での編集）。
     * タイマー待ちの変更は`pagehide`の`flushPendingSave()`で書かれるため含めない。main.jsの`beforeunload`が使う。
     * @returns {boolean}
     */
    hasUnsavedChanges() {
        return this.#hasUnsaved;
    }

    /**
     * 現在の状態を返す（毎回新しいオブジェクト）。
     * @returns {CanvasLibraryState}
     */
    getState() {
        const openSummary = this.#openCanvasId !== null ? this.#summaries.get(this.#openCanvasId) : undefined;
        const openProjectId = this.#resolveOpenProjectId();
        const projects = this.#isLoading ? [] : listProjects({ tree: this.#tree, openProjectId });
        const openProject = projects.find((project) => project.isOpen);
        return {
            loading: this.#isLoading,
            busy: this.#isBusy,
            canManage: this.#issue !== 'unavailable',
            openCanvasId: this.#openCanvasId,
            openCanvasName: openSummary ? openSummary.name : null,
            canvases: this.#sortedSummaries().map((summary) => ({
                id: summary.id,
                name: summary.name,
                updatedAt: summary.updatedAt,
                isOpen: summary.id === this.#openCanvasId
            })),
            issue: this.#issue,
            hasSaveProblem: this.#issue === 'unavailable' || this.#issue === 'writeFailed',
            rows: this.#isLoading ? [] : buildCanvasTreeRows({
                tree: this.#tree,
                canvases: this.#namedCanvases(),
                collapsedIds: this.#collapsedIds,
                openCanvasId: this.#openCanvasId,
                projectId: openProjectId,
                unexportedIds: this.#unexportedIds
            }),
            project: openProject ? { id: openProject.id, name: openProject.name, deletable: openProject.deletable } : null,
            projects,
            treeNotice: this.#treeNotice
        };
    }

    /**
     * 書き出していない変更の印のあるキャンバスを、「保存データをすべて消去する」の確認に並べる順で返す（照会。状態を変えない）。
     * 読み込み中は空。並べ方は`UnexportedMarkRules.listUnexportedCanvases`。
     * @returns {Array<{projectName: string, canvasName: string}>} 印のあるキャンバスのプロジェクト名・キャンバス名
     */
    listUnexportedCanvases() {
        if (this.#isLoading) {
            return [];
        }
        return listUnexportedCanvases({
            tree: this.#tree, canvases: this.#namedCanvases(), unexportedIds: this.#unexportedIds
        });
    }

    /**
     * 書き出した時点（開いているキャンバスの識別子と、履歴の今の状態の識別）を返す（同期・照会。状態を変えない）。
     * 呼ぶ側の決まり：書き出す中身（`model.getItems()`）を取るのと同じ同期区間で呼ぶ。
     * @returns {ExportPoint} 書き出した時点
     */
    captureExportPoint() {
        return { canvasId: this.#openCanvasId, historyToken: this.#historyManager.getStateToken() };
    }

    /**
     * 書き出しに成功したキャンバスの印を付け外しする（同期）。読み込み中は何もしない。一覧にある識別子ごとに
     * `UnexportedMarkRules.resolveExportedMark`の結果を当てるだけ（`'setOpen'`：基準を`point`の時点にして印は今の状態で決める、`'clear'`：印を外す、`'keep'`：変えない）。
     * 印が変わったら1回通知する。rejectしない・例外を投げない。記録の書き込み・自動保存の状態は読み書きしない。
     * 呼ぶ側の決まり：書き出しに成功したときだけ呼ぶ。処理中は切り替え・名前の変更を受け付けないことに頼る。
     * @param {Array<string|null>} canvasIds 書き出したキャンバスの識別子（一覧に無いもの・`null`は無視する）
     * @param {ExportPoint} point `captureExportPoint()`で取った書き出した時点
     * @returns {void}
     */
    markExported(canvasIds, point) {
        if (this.#isLoading || !Array.isArray(canvasIds) || point === null || typeof point !== 'object') {
            return;
        }
        const currentToken = this.#historyManager.getStateToken();
        let changed = false;
        for (const canvasId of canvasIds) {
            if (!this.#summaries.has(canvasId)) {
                continue;
            }
            const result = resolveExportedMark({
                canvasId, openCanvasId: this.#openCanvasId, point, currentToken
            });
            if (result.action === 'setOpen') {
                this.#exportBaseline = result.baselineToken;
                changed = this.#setCanvasMark(canvasId, result.unexported) || changed;
            } else if (result.action === 'clear') {
                changed = this.#setCanvasMark(canvasId, false) || changed;
            }
        }
        if (changed) {
            this.#notifyChange();
        }
    }

    /**
     * プロジェクト・フォルダの開閉を反転する（クラスJSDocの「プロジェクト・フォルダの構成」参照）。
     * 受理条件：読み込み中でない、`id`が構成のプロジェクトかフォルダ（`'unavailable'`・処理中でも受け付ける。表示だけの操作のため）。
     * 反転して通知し、`'unavailable'`でなければ保存先へ書く（完了は待たない。失敗は`console.warn`のみ）。自動保存の契機にしない。
     * @param {string} id プロジェクトかフォルダの識別子
     * @returns {boolean} 開閉を変えたか
     */
    toggleNodeCollapsed(id) {
        if (this.#isLoading || getContainerKind(this.#tree, id) === null) {
            return false;
        }
        if (this.#collapsedIds.has(id)) {
            this.#collapsedIds.delete(id);
        } else {
            this.#collapsedIds.add(id);
        }
        this.#notifyChange();
        if (this.#issue !== 'unavailable') {
            this.#saveCollapsed();
        }
        return true;
    }

    /**
     * 状態（一覧・開いているキャンバス・読み込み中・処理中・issue）の変化時に呼び出されるリスナーを登録する。
     * @param {Function} listener 登録するリスナー（関数以外は無視する）
     */
    onChange(listener) {
        if (typeof listener === 'function') {
            this.#listeners.push(listener);
        }
    }

    /**
     * 開く・新規作成・開く（ファイル）・上書き・プロジェクトの切り替え・名前の変更・削除、プロジェクト／フォルダの操作（作成・名前の変更・削除・移動）、およびドロップの読み込みの口（`ensureFolder`・`createCanvasWithoutOpening`・`overwriteCanvasInPlace`）を受理できるか（読み込み中・処理中・`'unavailable'`でない）。
     * @returns {boolean}
     */
    #canAcceptOperation() {
        return !this.#isLoading && !this.#isBusy && this.#issue !== 'unavailable';
    }

    /**
     * 新しいキャンバスの識別子を採番する（`canvas-<Date.now()の36進>-<Math.randomの36進8文字>`）。
     * キャンバス一覧に同じidがあれば採り直す。形式の知識は本メソッドに閉じる。
     * @returns {string}
     */
    #issueCanvasId() {
        let id;
        do {
            const randomPart = Math.random().toString(36).slice(2).padEnd(8, '0').slice(0, 8);
            id = `canvas-${Date.now().toString(36)}-${randomPart}`;
        } while (this.#summaries.has(id));
        return id;
    }

    /**
     * プロジェクト・フォルダの識別子を採番する（`<prefix>-<Date.now()の36進>-<Math.randomの36進8文字>`）。
     * 構成に同じ識別子があれば採り直す。形式の知識は本メソッドに閉じる。
     * @param {'project'|'folder'} prefix 識別子の接頭辞
     * @returns {string}
     */
    #issueNodeId(prefix) {
        let id;
        do {
            const randomPart = Math.random().toString(36).slice(2).padEnd(8, '0').slice(0, 8);
            id = `${prefix}-${Date.now().toString(36)}-${randomPart}`;
        } while (getContainerKind(this.#tree, id) !== null);
        return id;
    }

    /**
     * 保存先から読んだ構成を検証して`#tree`へ入れる。読めなければ移行（「プロジェクト 1」の直下に`canvasIds`すべてを入れた構成を作って書く）。
     * 書き込みの失敗は`console.warn`のみ（構成はメモリ上にあり、書かれないまま再読み込みしても同じ移行がやり直されるだけ）。rejectしない。
     * @param {*} rawTree 保存先から読んだ構成（無ければ`null`）
     * @param {string[]} canvasIds 検証を通ったキャンバスの識別子
     * @returns {Promise<void>}
     */
    async #loadTree(rawTree, canvasIds) {
        const tree = readCanvasTree(rawTree);
        if (tree !== null) {
            this.#tree = tree;
            return;
        }
        if (rawTree !== null && rawTree !== undefined) {
            console.warn('CanvasLibrary: キャンバスの一覧の構成の形式が正しくないため、作り直します。', rawTree);
        }
        this.#tree = createInitialTree(
            this.#issueNodeId('project'),
            nextProjectName({ projects: [], folders: [], canvasParents: {} }),
            canvasIds
        );
        try {
            await this.#storage.commitTreeChange({ tree: this.#tree });
        } catch (error) {
            console.warn('CanvasLibrary: キャンバスの一覧の構成を書き込めませんでした。', error);
        }
    }

    /**
     * 閉じているプロジェクト・フォルダの識別子（構成にあるものだけ）を保存先へ書く。完了は待たない。
     * 失敗は`console.warn`のみ（表示だけの状態のため`issue`を立てない）。
     * @returns {void}
     */
    #saveCollapsed() {
        const ids = Array.from(this.#collapsedIds).filter((id) => getContainerKind(this.#tree, id) !== null);
        try {
            Promise.resolve(this.#storage.setCollapsedNodeIds(ids)).catch((error) => {
                console.warn('CanvasLibrary: プロジェクト・フォルダの開閉を保存できませんでした。', error);
            });
        } catch (error) {
            console.warn('CanvasLibrary: プロジェクト・フォルダの開閉を保存できませんでした。', error);
        }
    }

    /**
     * キャンバス1つの印を付ける・外す（メモリを変え、変わったら`#saveUnexportedIds()`で書く）。通知は呼び出し側。
     * @param {string} id キャンバスの識別子
     * @param {boolean} value 印を付けるなら真
     * @returns {boolean} 印が変わったか
     */
    #setCanvasMark(id, value) {
        if (this.#unexportedIds.has(id) === value) {
            return false;
        }
        if (value) {
            this.#unexportedIds.add(id);
        } else {
            this.#unexportedIds.delete(id);
        }
        this.#saveUnexportedIds();
        return true;
    }

    /**
     * `createCanvasFromShapes`・`createCanvasWithoutOpening`の`options`から、ファイルから求めた名前を取り出して正規化する。
     * 文字列でなければ`null`（新しい空のキャンバスと同じ扱い＝印が付く）。
     * @param {{fileCanvasName?: *}} [options] 呼び出しの`options`
     * @returns {string|null} 正規化したファイル由来の名前。無ければ`null`
     */
    static #readFileCanvasName(options) {
        const raw = options && typeof options === 'object' ? options.fileCanvasName : null;
        return typeof raw === 'string' ? normalizeName(raw) : null;
    }

    /**
     * 開いているキャンバスを「ファイルと同じ中身」とする（上書きの直後）：印を外し、基準を今の履歴の状態の識別にする。通知は呼び出し側。
     * @returns {void}
     */
    #markOpenCanvasAsFile() {
        if (this.#openCanvasId === null) {
            return;
        }
        this.#setCanvasMark(this.#openCanvasId, false);
        this.#exportBaseline = this.#historyManager.getStateToken();
    }

    /**
     * 開いているキャンバスの印を、基準と履歴の今の状態の識別から決め直す（`resolveOpenCanvasMark`）。変わったら通知する。
     * 開いているキャンバスが無い・`#isSwitching`が真のときは何もしない。記録の書き込み・自動保存の状態は読み書きしない。
     * @returns {void}
     */
    #refreshOpenCanvasMark() {
        if (this.#openCanvasId === null || this.#isSwitching) {
            return;
        }
        const value = resolveOpenCanvasMark({
            baselineToken: this.#exportBaseline,
            currentToken: this.#historyManager.getStateToken()
        });
        if (this.#setCanvasMark(this.#openCanvasId, value)) {
            this.#notifyChange();
        }
    }

    /**
     * 印のあるキャンバスの識別子（`#summaries`にあるものだけ）の全体を保存先の`meta`の1キーへ書く。完了は待たない。
     * `'unavailable'`・`#isErasing`が真のときは書かない（メモリだけ）。失敗（同期の例外・reject）は`console.warn`のみ（`issue`を立てない）。
     * 記録の書き込み・自動保存の状態に触れない。
     * @returns {void}
     */
    #saveUnexportedIds() {
        if (this.#issue === 'unavailable' || this.#isErasing) {
            return;
        }
        const ids = Array.from(this.#unexportedIds).filter((id) => this.#summaries.has(id));
        try {
            Promise.resolve(this.#storage.setUnexportedCanvasIds(ids)).catch((error) => {
                console.warn('CanvasLibrary: 書き出していない変更の印を保存できませんでした。', error);
            });
        } catch (error) {
            console.warn('CanvasLibrary: 書き出していない変更の印を保存できませんでした。', error);
        }
    }

    /**
     * プロジェクトごとの最後に開いていたキャンバスの識別子（構成にあるプロジェクトの値だけ）を保存先へ書く。完了は待たない。
     * 失敗は`console.warn`のみ（`issue`を立てない。覚えが古くても、切り替えたときに最終更新日時の新しいものが開くだけで作品は失われないため）。
     * @returns {void}
     */
    #saveProjectLastOpened() {
        /** @type {Object<string, string>} */
        const ids = {};
        for (const [projectId, canvasId] of this.#projectLastOpenedIds) {
            if (getContainerKind(this.#tree, projectId) === 'project') {
                ids[projectId] = canvasId;
            }
        }
        try {
            Promise.resolve(this.#storage.setProjectLastOpenedIds(ids)).catch((error) => {
                console.warn('CanvasLibrary: プロジェクトごとの最後に開いていたキャンバスを保存できませんでした。', error);
            });
        } catch (error) {
            console.warn('CanvasLibrary: プロジェクトごとの最後に開いていたキャンバスを保存できませんでした。', error);
        }
    }

    /**
     * 保存先から読んだ「プロジェクトごとの最後に開いていたキャンバス」の値を`Map`にする。
     * プレーンなオブジェクトの自分のキーのうち値が文字列のものだけを使う（配列・数・`null`などは空。検証は本メソッドの1か所）。
     * @param {unknown} raw 保存先から読んだ値
     * @returns {Map<string, string>} プロジェクトの識別子 → キャンバスの識別子
     */
    static #readProjectLastOpenedIds(raw) {
        const result = new Map();
        if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
            return result;
        }
        for (const key of Object.keys(raw)) {
            const value = raw[key];
            if (typeof value === 'string') {
                result.set(key, value);
            }
        }
        return result;
    }

    /**
     * 入れ物とその上の連なりを開く（閉じていれば除く）。変わったら保存先へ書く。使い手は新しい物を作った後・移した後に見えるようにする操作。
     * 通知は呼び出し側が行う。
     * @param {string} containerId プロジェクトかフォルダの識別子
     * @returns {void}
     */
    #expandContainers(containerId) {
        let changed = false;
        for (const id of listContainerChainIds(this.#tree, containerId)) {
            if (this.#collapsedIds.delete(id)) {
                changed = true;
            }
        }
        if (changed && this.#issue !== 'unavailable') {
            this.#saveCollapsed();
        }
    }

    /**
     * 新しく作る物の置き場所（プロジェクトかフォルダの識別子）の1か所：開いているキャンバスが一覧にあればその実際の親（みなしを含む）、
     * 無ければ一番目のプロジェクト。使い手：新規作成・開く（ファイル）の名前の判定と「無題 n」、新規作成の置き場所、
     * `checkNewCanvasName`、`createFolder`、`getCreationParentId`（ドロップの読み込みの入れる先）。
     * @returns {string|null} プロジェクトが1つも無ければ`null`
     */
    #resolveCreationParentId() {
        if (this.#openCanvasId !== null && this.#summaries.has(this.#openCanvasId)) {
            return resolveParentId(this.#tree, this.#openCanvasId);
        }
        return resolveFirstProjectId(this.#tree);
    }

    /**
     * 開いているプロジェクトの識別子の1か所（一覧に出すプロジェクト・プロジェクトの行・▾ の一覧の✓）：
     * `resolveProjectId(構成, #resolveCreationParentId())`（開いているキャンバスが一覧にあればその属するプロジェクト、無ければ一番目のプロジェクト）。
     * 別に状態を持たない：新規作成・開く（ファイル）の置き場所（`#resolveCreationParentId`）と同じ1か所から出るので、置き場所と一覧に出る
     * プロジェクトが食い違わない。
     * @returns {string|null} プロジェクトが1つも無ければ`null`
     */
    #resolveOpenProjectId() {
        const parentId = this.#resolveCreationParentId();
        return parentId === null ? null : resolveProjectId(this.#tree, parentId);
    }

    /**
     * 名前の規則へ渡すキャンバスの一覧（識別子と名前だけ）。
     * @returns {Array<{id: string, name: string}>}
     */
    #namedCanvases() {
        return Array.from(this.#summaries.values(), ({ id, name }) => ({ id, name }));
    }

    /**
     * 自動保存を予約する（`historyManager.onChange`の通知ごとに呼ばれる）。保留中のタイマーを解除して張り直す。
     * 予約しない条件：開いているキャンバスが無い／`#isSwitching`が真／`#isErasing`が真（予約も未保存の印も立てない）／
     * `'unavailable'`（この場合は保存せず、未保存だけを真にする）。
     * @returns {void}
     */
    #scheduleSave() {
        if (this.#openCanvasId === null || this.#isSwitching || this.#isErasing) {
            return;
        }
        if (this.#issue === 'unavailable') {
            this.#hasUnsaved = true;
            return;
        }
        if (this.#pendingSaveTimer !== null) {
            clearTimeout(this.#pendingSaveTimer);
        }
        this.#pendingSaveCanvasId = this.#openCanvasId;
        this.#pendingSaveTimer = setTimeout(() => {
            void this.#saveOpenCanvasNow();
        }, AUTOSAVE_DELAY_MS);
    }

    /**
     * 保留中の自動保存を直ちに実行する。タイマーを解除し、予約時点のキャンバスidが開いているキャンバスと一致しなければ
     * 破棄して`true`（別のキャンバスの記録へ書かない防御）。一致すれば同期的に記録を組み立てて書き込みを呼び
     * （トランザクションはこの時点で生成される）、要約の最終更新日時を更新して通知する。
     * 保留（`#pendingSaveCanvasId`）はこの開始時に解除する。完了時は`#isCurrentWrite`が真の場合のみ状態へ反映する：
     * 書き込み成功で未保存を偽にし`'writeFailed'`を解除して通知、失敗で`console.warn`＋保留を設定し直す（タイマーは張らない。
     * 再試行の契機は次の編集・切り替え・ページ非表示時）＋未保存を真＋`'writeFailed'`＋通知（`console.warn`は常に出す）。rejectしない。
     * 記録の組み立て（`getItems`・`serialize`）で例外が起きた場合も`putRecord`の失敗と同じ扱いにする（同期で例外を投げない）。
     * 書く先のキャンバスが`#unplacedCanvasIds`にあれば、`putRecord`の代わりに`putRecordWithTreeUpdate`（`placeCanvasIfMissing`）で記録と置き場所を
     * 同じトランザクションで書く。分岐は書き込みの呼び出しだけで、成功・失敗の扱いは1つの続きを通る。書けたら（`#isCurrentWrite`によらず）控えから除く
     * （失敗では控えを残す）。トランザクションはどちらもこの呼び出し時点で同期的に生成される。
     * 書き込みを開始したときに、その完了を表す`Promise`を`#inFlightSave`へ設定し、完了時（成功・失敗とも）に`#inFlightSave`が
     * それ自身である場合のみ`null`へ戻す（`flushPendingSave()`が書き込み中の保存の完了を待てるようにするため）。
     * 書くべきものが無く破棄した場合は`#inFlightSave`に触れない。
     * @returns {Promise<boolean>} 書き込みに成功した（または書くべきものが無かった）か
     */
    #saveOpenCanvasNow() {
        if (this.#pendingSaveTimer !== null) {
            clearTimeout(this.#pendingSaveTimer);
            this.#pendingSaveTimer = null;
        }
        const canvasId = this.#pendingSaveCanvasId;
        this.#pendingSaveCanvasId = null;
        if (canvasId === null || canvasId !== this.#openCanvasId) {
            return Promise.resolve(true);
        }
        const summary = this.#summaries.get(canvasId);
        if (!summary) {
            return Promise.resolve(true);
        }

        const updatedAt = Date.now();
        let writing;
        try {
            const record = {
                id: canvasId,
                name: summary.name,
                updatedAt,
                document: DocumentSerializer.serialize(this.#model.getItems())
            };
            if (this.#unplacedCanvasIds.has(canvasId)) {
                // 置き場所がまだ書かれていない：記録と置き場所を同じトランザクションで書く（呼んだ時点のメモリの置き場所）
                const parentId = resolveParentId(this.#tree, canvasId);
                writing = this.#storage.putRecordWithTreeUpdate(
                    record,
                    (raw) => placeCanvasIfMissing(raw, canvasId, parentId)
                );
            } else {
                writing = this.#storage.putRecord(record);
            }
        } catch (error) {
            writing = Promise.reject(error);
        }
        this.#summaries.set(canvasId, { ...summary, updatedAt });
        this.#notifyChange();

        const saving = writing.then(
            () => {
                const isCurrent = this.#isCurrentWrite(saving, canvasId);
                this.#finishInFlightSave(saving);
                this.#unplacedCanvasIds.delete(canvasId);
                if (isCurrent) {
                    this.#hasUnsaved = false;
                    if (this.#issue === 'writeFailed') {
                        this.#setIssue(null);
                        this.#notifyChange();
                    }
                }
                return true;
            },
            (error) => {
                const isCurrent = this.#isCurrentWrite(saving, canvasId);
                this.#finishInFlightSave(saving);
                console.warn('CanvasLibrary: キャンバスの自動保存に失敗しました。', canvasId, error);
                if (isCurrent) {
                    this.#pendingSaveCanvasId = canvasId;
                    this.#hasUnsaved = true;
                    this.#setIssue('writeFailed');
                    this.#notifyChange();
                }
                return false;
            }
        );
        this.#inFlightSave = saving;
        return saving;
    }

    /**
     * 書き込みの完了結果を開いているキャンバスの状態へ反映してよいか（最新の書き込みで、開いているキャンバス宛てで、切り替え中でなく、
     * 保存データの消去中でない。消去中は書き込み中だった保存の結果で`'writeFailed'`・未保存を立てない）。
     * 古い書き込みの結果で新しい結果を打ち消さない・削除の`await`中に保留を記録して削除した記録を復活させない・
     * 別のキャンバス宛ての結果で状態を変えないための判定。`#finishInFlightSave`より前に評価すること（後だと常に偽になる）。
     * @param {Promise<boolean>} saving 完了した書き込みの`Promise`
     * @param {string} canvasId 書き込み先のキャンバスの識別子
     * @returns {boolean} 反映してよいか
     */
    #isCurrentWrite(saving, canvasId) {
        return this.#inFlightSave === saving && canvasId === this.#openCanvasId && !this.#isSwitching && !this.#isErasing;
    }

    /**
     * 書き込み中の自動保存の完了時に呼ぶ：`#inFlightSave`が完了した保存自身である場合のみ`null`へ戻す
     * （後から開始した保存で上書きされていれば、そちらの完了を待てるよう残す）。
     * @param {Promise<boolean>} saving 完了した保存の`Promise`（`#saveOpenCanvasNow()`の戻り値）
     * @returns {void}
     */
    #finishInFlightSave(saving) {
        if (this.#inFlightSave === saving) {
            this.#inFlightSave = null;
        }
    }

    /**
     * 構成だけを書き換える操作（作る・名前の変更・移す）の書き込み（`#isBusy`の設定・解除と最後の通知は呼び出し側）。
     * `commitTreeChange({ tree })`が成功してからメモリの構成を`nextTree`にして通知する。失敗は`console.warn`＋`'writeFailed'`でメモリは元のまま。
     * @param {import('./CanvasTreeRules.js').CanvasTree} nextTree 書き込む構成
     * @returns {Promise<boolean>} 書けたか
     */
    async #commitTreeOnly(nextTree) {
        try {
            await this.#storage.commitTreeChange({ tree: nextTree });
        } catch (error) {
            console.warn('CanvasLibrary: キャンバスの一覧の構成の書き込みに失敗しました。', error);
            this.#setIssue('writeFailed');
            return false;
        }
        this.#tree = nextTree;
        this.#notifyChange();
        return true;
    }

    /**
     * 開いていないキャンバス（複数可）を削除する（`deleteCanvas`の一部。`#isBusy`の設定・解除と最後の通知は呼び出し側）。
     * 記録の削除と構成の書き込みを`commitTreeChange`の1回で行い、成功してから要約を除き構成を`nextTree`にして通知する
     * （`#unplacedCanvasIds`からも除く）。失敗なら`console.warn`＋`'writeFailed'`で、一覧・構成はそのまま。
     * 開いているキャンバス・図形一式・履歴・自動保存には触れない。
     * @param {string[]} canvasIds 削除するキャンバスの識別子（開いているキャンバスを含まないこと）
     * @param {import('./CanvasTreeRules.js').CanvasTree} nextTree 削除後の構成
     * @returns {Promise<boolean>} 削除したか
     */
    async #deleteClosedCanvases(canvasIds, nextTree) {
        try {
            await this.#storage.commitTreeChange({ tree: nextTree, deleteRecordIds: canvasIds });
        } catch (error) {
            console.warn('CanvasLibrary: キャンバスの削除に失敗しました。', canvasIds, error);
            this.#setIssue('writeFailed');
            return false;
        }
        this.#forgetCanvases(canvasIds);
        this.#tree = nextTree;
        this.#notifyChange();
        return true;
    }

    /**
     * 開いているキャンバスを含むキャンバス（複数可）を削除し、残りのキャンバスへ切り替える（`deleteCanvas`の一部。`#isBusy`の設定・解除と最後の通知は呼び出し側）。
     * 手順：(1)`prepareSwitch()` (2)保留中の保存と未保存（`#hasUnsaved`）を破棄（確定しない）(3)`#isSwitching = true`（削除後の切り替え処理の手順5の終わり
     * （`#enterCanvas`内）で`false`に戻る）(4)記録の削除と構成の書き込み（`commitTreeChange`の1回）。失敗したら`#isSwitching = false`へ戻して中止し、`'writeFailed'`とし、
     * 未保存を元へ戻し（キャンバスが開いたまま残るため）、破棄した保留分と`await`中の編集を保存するため`#scheduleSave()`で予約し直す (5)成功したら一覧から除き構成を`nextTree`にし、残りを最終更新日時の
     * 新しい順に`#openFirstLoadable`で開く（作業データは保存先から取得。読めるものが無ければ`fallbackParentId`へ新しい空のキャンバスを作成して開く）。
     * 開く候補は`projectId`のプロジェクトの中のキャンバスだけで（別のプロジェクトへは飛ばない）、`preferredId`があれば先頭にする（`#orderCandidates`）。
     * @param {string[]} canvasIds 削除するキャンバスの識別子（開いているキャンバスを含むこと）
     * @param {import('./CanvasTreeRules.js').CanvasTree} nextTree 削除後の構成
     * @param {Object} destination 削除の後に開く先
     * @param {string|null} destination.projectId 候補を絞るプロジェクトの識別子（キャンバス・フォルダの削除は消す物の属するプロジェクト、プロジェクトの削除は残りの名前順の先頭）
     * @param {string|null} destination.preferredId 候補の先頭へ出すキャンバスの識別子（プロジェクトの削除は切り替え先で最後に開いていたキャンバス。無ければ`null`）
     * @param {string|null} destination.fallbackParentId 新しい空のキャンバスを作るときの置き場所
     * @returns {Promise<boolean>} 削除したか
     */
    async #deleteOpenCanvases(canvasIds, nextTree, { projectId, preferredId, fallbackParentId }) {
        // (1)
        this.#prepareSwitch();
        // (2)
        const hadUnsaved = this.#hasUnsaved;
        if (this.#pendingSaveTimer !== null) {
            clearTimeout(this.#pendingSaveTimer);
            this.#pendingSaveTimer = null;
        }
        this.#pendingSaveCanvasId = null;
        this.#hasUnsaved = false;
        // (3)
        this.#isSwitching = true;
        // (4)
        try {
            await this.#storage.commitTreeChange({ tree: nextTree, deleteRecordIds: canvasIds });
        } catch (error) {
            this.#isSwitching = false;
            console.warn('CanvasLibrary: キャンバスの削除に失敗しました。', canvasIds, error);
            this.#setIssue('writeFailed');
            this.#hasUnsaved = hadUnsaved;
            this.#scheduleSave();
            this.#refreshOpenCanvasMark();
            return false;
        }
        // (5)
        this.#forgetCanvases(canvasIds);
        this.#tree = nextTree;
        await this.#openFirstLoadable(this.#orderCandidates(projectId, preferredId), async (summary) => {
            const record = await this.#storage.getRecord(summary.id);
            return record ? record.document : null;
        }, fallbackParentId);
        return true;
    }

    /**
     * 削除したキャンバスを要約・`#unplacedCanvasIds`・印から除く（印が変わったら書く。構成・通知は呼び出し側）。
     * @param {string[]} canvasIds 削除したキャンバスの識別子
     * @returns {void}
     */
    #forgetCanvases(canvasIds) {
        let markChanged = false;
        for (const canvasId of canvasIds) {
            this.#summaries.delete(canvasId);
            this.#unplacedCanvasIds.delete(canvasId);
            if (this.#unexportedIds.delete(canvasId)) {
                markChanged = true;
            }
        }
        if (markChanged) {
            this.#saveUnexportedIds();
        }
    }

    /**
     * 切り替え処理の手順1〜2：進行中の入力操作を中断して選択モードへ切り替え、切り替え前のキャンバスの保留中の保存を確定する。
     * 保留（タイマー待ち・失敗後の再試行待ち・記録を書けずに開いたキャンバスの再書き込み）は直ちに書き、
     * 保留が無く書き込み中の保存があればその完了を待つ（`flushPendingSave()`）。
     * 保存に失敗した場合は`false`（呼び出し側は切り替えを中止する。`'writeFailed'`は`#saveOpenCanvasNow()`が設定済み）。
     * @returns {Promise<boolean>} 切り替えを続けてよいか
     */
    async #prepareLeave() {
        this.#prepareSwitch();
        return this.flushPendingSave();
    }

    /**
     * 切り替え処理の手順3の完了後・手順4の直前の確定手順と、手順4〜6（`#enterCanvas`）をまとめて行う（開く・新規作成・開く（ファイル）・プロジェクトの切り替え・プロジェクト新規作成が通る）。
     * `prepareSwitch()`のうえ保留中の保存・書き込み中の保存が無くなるまで`flushPendingSave()`で確定し（保存の失敗、または確定手順内の
     * 予期しない例外で中止して`false`。`'writeFailed'`は`#saveOpenCanvasNow()`が設定済み）、確定手順を抜けたら`await`を挟まずに
     * `#enterCanvas`を呼ぶ（確定手順と手順4の間に`await`を挟むと、その間の編集が切り替え前のキャンバスへ書かれなくなるため、分けてはならない）。
     * `#enterCanvas`の例外は捕捉せず呼び出し側へ渡す。
     * @param {CanvasSummary} summary 開くキャンバスの要約（キャンバス一覧に登録済みであること）
     * @param {Array<Object>} items 開くアイテムの入れ子（`deserialize`の`items`）
     * @param {CanvasIssue} loadIssue 開いた後に残す読み込みの問題
     * @param {boolean} [isRecordWritten=true] 開くキャンバスの記録が保存先に書き込み済みか
     * @returns {Promise<boolean>} 開いたか（中止なら`false`）
     */
    async #settleAndEnter(summary, items, loadIssue, isRecordWritten = true) {
        try {
            for (;;) {
                this.#prepareSwitch();
                if (this.#pendingSaveCanvasId === null && this.#inFlightSave === null) {
                    break;
                }
                if (!(await this.flushPendingSave())) {
                    return false;
                }
            }
        } catch (error) {
            console.warn('CanvasLibrary: 切り替え前の保存の確定で予期しないエラーが発生しました。', error);
            return false;
        }
        this.#enterCanvas(summary, items, loadIssue, isRecordWritten);
        return true;
    }

    /**
     * 切り替え処理の手順4〜6（`await`を挟まない同期区間）。
     * 手順4：もう一度`prepareSwitch()`を呼び（例外は`console.warn`して続行する。削除の後は戻る先が無いため）、
     * `#isSwitching = true`として図形一式を入れ替える（切り替え前の保存の確定は
     * 呼び出し側の`#settleAndEnter`が済ませている。起動時の復元・削除後の切り替えは確定すべき保留が無い）。
     * 手順5：履歴のリセット → ビュー変換の初期化 → `#isSwitching = false`。
     * 手順6：開いているキャンバスを更新し、残っていた自動保存のタイマーを解除し、保留・未保存を更新する
     * （記録を書けずに開いた場合は保留（タイマー無し）・未保存とし、それ以外は保留なし・未保存でない）。
     * 入ったキャンバスの属するプロジェクトの「最後に開いていたキャンバス」をメモリで更新して書き込み（`#saveProjectLastOpened`。`'unavailable'`では書かない。
     * 完了は待たない。失敗は`console.warn`のみ）、
     * 最後に開いていたキャンバスの識別子を書き込み（`'unavailable'`では書かない。完了は待たない）、
     * `'loadFailed'`/`'partialLoad'`を解除したうえで`loadIssue`があれば設定し、記録を書けずに開いた場合は最後に`'writeFailed'`を設定し直し
     * （確定手順での保存成功による解除を打ち消す）、変更通知する。
     * @param {CanvasSummary} summary 開くキャンバスの要約（キャンバス一覧に登録済みであること）
     * @param {Array<Object>} items 開くキャンバスのアイテムの入れ子（`deserialize`の`items`。新規作成なら空配列、開く（ファイル）ならファイルから読めたアイテム）
     * @param {CanvasIssue} [loadIssue=null] 開いた後に残す読み込みの問題（`'loadFailed'`/`'partialLoad'`。無ければ`null`）
     * @param {boolean} [isRecordWritten=true] 開くキャンバスの記録が保存先に書き込み済みか（偽なら保留・未保存として開く）
     * @returns {void}
     */
    #enterCanvas(summary, items, loadIssue = null, isRecordWritten = true) {
        // 手順4
        try {
            this.#prepareSwitch();
        } catch (error) {
            console.warn('CanvasLibrary: 切り替え時の入力操作の中断で例外が発生しました。', error);
        }
        this.#isSwitching = true;
        try {
            this.#model.replaceAllShapes(items);
            // 手順5
            this.#historyManager.clear();
            this.#resetView();
        } finally {
            this.#isSwitching = false;
        }

        // 手順6
        this.#openCanvasId = summary.id;
        this.#exportBaseline = this.#unexportedIds.has(summary.id) ? null : this.#historyManager.getStateToken();
        this.#treeNotice = null;
        if (this.#pendingSaveTimer !== null) {
            clearTimeout(this.#pendingSaveTimer);
            this.#pendingSaveTimer = null;
        }
        this.#pendingSaveCanvasId = isRecordWritten ? null : summary.id;
        this.#hasUnsaved = !isRecordWritten;
        const enteredProjectId = resolveProjectId(this.#tree, summary.id);
        if (enteredProjectId !== null) {
            this.#projectLastOpenedIds.set(enteredProjectId, summary.id);
            if (this.#issue !== 'unavailable') {
                this.#saveProjectLastOpened();
            }
        }
        if (this.#issue !== 'unavailable') {
            let writing;
            try {
                writing = this.#storage.setLastOpenedId(summary.id);
            } catch (error) {
                writing = Promise.reject(error);
            }
            writing.catch((error) => {
                console.warn('CanvasLibrary: 最後に開いていたキャンバスの記録に失敗しました。', error);
                this.#setIssue('writeFailed');
                this.#notifyChange();
            });
        }
        if (this.#issue === 'loadFailed' || this.#issue === 'partialLoad') {
            this.#setIssue(null);
        }
        if (loadIssue !== null) {
            this.#setIssue(loadIssue);
        }
        if (!isRecordWritten) {
            // 確定手順で切り替え前のキャンバスの保存が成功すると'writeFailed'が解除されるため、未保存で開いたここで設定し直す
            this.#setIssue('writeFailed');
        }
        this.#notifyChange();
    }

    /**
     * 候補を先頭から順に読み込み、全体として読めた最初の1枚を開く（切り替え処理の手順3〜6。起動時・削除後・プロジェクトの切り替えの共通。プロジェクト新規作成は空の新規作成だけなので通らない）。
     * 作業データの取得失敗・`null`・`ok: false`は`console.warn`して次の候補へ進み、開いた後に`'loadFailed'`を残す。
     * 一部の図形がスキップされた場合は読めた図形で開き`'partialLoad'`を残す。読めた候補が無ければ新しい空のキャンバスを作成して開く。
     * @param {CanvasSummary[]} candidates 開く候補（試す順）
     * @param {(summary: CanvasSummary) => (Object|null|Promise<Object|null>)} loadDocument
     *     候補の作業データを取得する関数（起動時は読み出し済みの記録から、削除後・プロジェクトの切り替えは保存先から取得。記録が無ければ`null`）
     * @param {string|null} fallbackParentId 新しい空のキャンバスを作るときの置き場所（起動時は一番目のプロジェクト、削除後は消した物の親、プロジェクトの切り替えは切り替え先）
     * @param {Object} [options] 動きの指定
     * @param {boolean} [options.isUserOperation=false] 利用者の操作（プロジェクトの切り替え）か。偽（起動時・削除後）は`#enterCanvas`で開き、
     *     読めなければ確認しない`#createAndEnter`（常に開く）。真は呼び出し側が先に`#prepareLeave`を済ませていること。読めた候補は確定手順を通る
     *     `#settleAndEnter`で開き、読めなければ確認する作成（`#createAndEnter(..., true)`）で開く。どちらも中止なら`false`
     * @returns {Promise<boolean>} 開いたか
     */
    async #openFirstLoadable(candidates, loadDocument, fallbackParentId, { isUserOperation = false } = {}) {
        let hadFailure = false;
        for (const summary of candidates) {
            let documentData;
            try {
                documentData = await loadDocument(summary);
            } catch (error) {
                console.warn('CanvasLibrary: キャンバスの記録を読み出せませんでした。', summary.id, error);
                hadFailure = true;
                continue;
            }
            if (documentData === null || documentData === undefined) {
                console.warn('CanvasLibrary: キャンバスの記録が見つかりません。', summary.id);
                hadFailure = true;
                continue;
            }
            const result = DocumentSerializer.deserialize(documentData);
            if (!result.ok) {
                console.warn('CanvasLibrary: キャンバスの作業データを読み込めませんでした。', summary.id, result.error);
                hadFailure = true;
                continue;
            }
            const current = this.#summaries.get(summary.id);
            if (!current) {
                continue;
            }
            let loadIssue = hadFailure ? 'loadFailed' : null;
            if (result.skipped.length > 0) {
                console.warn('CanvasLibrary: 一部の図形を読み込めませんでした。', summary.id, result.skipped);
                loadIssue = 'partialLoad';
            }
            if (isUserOperation) {
                return await this.#settleAndEnter(current, result.items, loadIssue);
            }
            this.#enterCanvas(current, result.items, loadIssue);
            return true;
        }
        if (isUserOperation) {
            return await this.#createAndEnter(hadFailure ? 'loadFailed' : null, fallbackParentId, null, [], true);
        }
        return await this.#createAndEnter(hadFailure ? 'loadFailed' : null, fallbackParentId);
    }

    /**
     * 開くキャンバスの候補を、最終更新日時の新しい順（`#sortedSummaries`）の要約として`CanvasTreeRules.orderOpenCandidates`で並べて返す
     * （並べ方と絞り込みは規則の1か所。最終更新日時の順は`#sortedSummaries`の1か所）。起動時は`projectId`を`null`にして絞らない。
     * @param {string|null} projectId 絞るプロジェクトの識別子（`null`なら絞らない）
     * @param {*} preferredId 先頭へ出すキャンバスの識別子（文字列でなければ無視される）
     * @returns {CanvasSummary[]}
     */
    #orderCandidates(projectId, preferredId) {
        return orderOpenCandidates({
            tree: this.#tree,
            canvasIds: this.#sortedSummaries().map((summary) => summary.id),
            projectId,
            preferredId
        }).map((id) => this.#summaries.get(id));
    }

    /**
     * 指定の名前・図形で新しいキャンバスを作成して開く（切り替え処理の手順3〜6）。記録を一覧へ加え、メモリの構成へ置き場所（`parentId`）を入れ、
     * 記録と構成を`commitTreeChange`の1回で書き、`items`のアイテム一式で切り替える（既定は空の図形一式＝新しい空のキャンバス）。
     * 「無題 n」は`parentId`の属するプロジェクトで数える。
     * 書き込みに失敗した場合（`'writeFailed'`。このとき`loadIssue`より後に起きた問題として`'writeFailed'`を残す）：
     *   - 利用者の操作（`isUserOperation`）：`confirmOpenUnsaved`で確認し、「いいえ」（例外を含む）なら要約と構成の置き場所を除いて`false`
     *     （開いているキャンバス・図形一式・履歴はそのまま）。「はい」なら記録の無いまま開き、未保存として保持し、`#unplacedCanvasIds`に控える。
     *   - 起動時・削除後（`isUserOperation`が偽）：開く先が他に無いため確認せず、記録の無いまま開いて未保存として保持し、`#unplacedCanvasIds`に控える。
     * 利用者の操作では切り替え前の保存の確定（`#settleAndEnter`）に失敗すると中止し、要約と置き場所を除き（控えも除く）、書き込み済みの記録を
     * 構成から除いたうえで`commitTreeChange`で削除して`false`（削除の失敗は`console.warn`のみ）。
     * @param {CanvasIssue} loadIssue 開いた後に残す読み込みの問題（無ければ`null`）
     * @param {string|null} parentId 新しいキャンバスの置き場所（プロジェクトかフォルダの識別子。`null`なら構成へ入れない）
     * @param {*} [rawName=null] キャンバス名の候補（`CanvasNameRules.normalizeName`で正規化し、空なら「無題 n」）
     * @param {Array<*>} [items=[]] 開くアイテムの配列（不透明。`serialize`で記録の作業データにし、`replaceAllShapes`へ渡す）
     * @param {boolean} [isUserOperation=false] 利用者の操作（新規作成・開く（ファイル）・プロジェクトの切り替え・プロジェクト新規作成）か（起動時・削除後は偽）
     * @param {string|null} [fileCanvasName=null] ファイルから求めた正規化済みの名前（`null`なら新しい空のキャンバス）。要約の登録の直後に
     *   `resolveCreatedCanvasMark`で印を決める（`#enterCanvas`の基準より前）。中止したときは`#discardCreatedCanvas`が印も除く
     * @returns {Promise<boolean>} 開いたか
     */
    async #createAndEnter(loadIssue, parentId, rawName = null, items = [], isUserOperation = false, fileCanvasName = null) {
        const projectId = resolveProjectId(this.#tree, parentId);
        const summary = {
            id: this.#issueCanvasId(),
            name: normalizeName(rawName) || nextUntitledCanvasName({
                tree: this.#tree, canvases: this.#namedCanvases(), projectId, toNameKey: toCanvasNameKey
            }),
            updatedAt: Date.now()
        };
        this.#summaries.set(summary.id, summary);
        this.#setCanvasMark(summary.id, resolveCreatedCanvasMark({ createdName: summary.name, fileCanvasName }));
        const placedTree = parentId !== null ? moveNode(this.#tree, summary.id, parentId) : this.#tree;
        this.#tree = placedTree;
        let isRecordWritten = true;
        let issueAfterEnter = loadIssue;
        try {
            await this.#storage.commitTreeChange({
                tree: placedTree,
                putRecords: [{
                    id: summary.id,
                    name: summary.name,
                    updatedAt: summary.updatedAt,
                    document: DocumentSerializer.serialize(items)
                }]
            });
        } catch (error) {
            console.warn('CanvasLibrary: 新しいキャンバスの記録に失敗しました。', summary.id, error);
            this.#setIssue('writeFailed');
            issueAfterEnter = null;
            isRecordWritten = false;
        }
        if (!isUserOperation) {
            // 起動時・削除後：開く先が他に無いため確認せずに開き、未保存として保持する
            if (!isRecordWritten) {
                this.#unplacedCanvasIds.add(summary.id);
            }
            this.#enterCanvas(summary, items, issueAfterEnter, isRecordWritten);
            return true;
        }
        if (!isRecordWritten && !this.#askOpenUnsaved()) {
            this.#discardCreatedCanvas(summary.id);
            return false;
        }
        if (!isRecordWritten) {
            this.#unplacedCanvasIds.add(summary.id);
        }
        if (await this.#settleAndEnter(summary, items, issueAfterEnter, isRecordWritten)) {
            return true;
        }
        // 確定手順で中止：登録した要約と置き場所を除き、書き込み済みの新しい記録を削除する
        this.#discardCreatedCanvas(summary.id);
        if (isRecordWritten) {
            try {
                await this.#storage.commitTreeChange({ tree: this.#tree, deleteRecordIds: [summary.id] });
            } catch (error) {
                console.warn('CanvasLibrary: 中止したキャンバスの記録を削除できませんでした。', summary.id, error);
            }
        }
        return false;
    }

    /**
     * 作りかけで中止したキャンバスを、要約・メモリの構成の置き場所・`#unplacedCanvasIds`の控え・印から除く（記録の保存先には触れない。印が変わったときだけ印を書く）。
     * @param {string} canvasId 中止したキャンバスの識別子
     * @returns {void}
     */
    #discardCreatedCanvas(canvasId) {
        this.#summaries.delete(canvasId);
        this.#unplacedCanvasIds.delete(canvasId);
        this.#tree = removeCanvases(this.#tree, [canvasId]);
        this.#setCanvasMark(canvasId, false);
    }

    /**
     * 新しいキャンバスの記録を書けなかったとき、保存しないまま開くかを注入関数`confirmOpenUnsaved`で確認する。
     * 例外は`console.warn`して`false`（「いいえ」と同じ）とする。
     * @returns {boolean} 保存しないまま開くなら`true`
     */
    #askOpenUnsaved() {
        try {
            return this.#confirmOpenUnsaved() === true;
        } catch (error) {
            console.warn('CanvasLibrary: 保存しないまま開くかの確認で予期しないエラーが発生しました。', error);
            return false;
        }
    }

    /**
     * 保存・読み込みの問題を設定する（最後に起きたもの1つを保持）。`'unavailable'`は解除・上書きしない。
     * 変更通知は呼び出し側が行う。
     * @param {CanvasIssue} issue 設定する問題（解除は`null`）
     * @returns {void}
     */
    #setIssue(issue) {
        if (this.#issue === 'unavailable') {
            return;
        }
        this.#issue = issue;
    }

    /**
     * キャンバス一覧を最終更新日時の新しい順（同値はid順）に並べた配列を返す。
     * @returns {CanvasSummary[]}
     */
    #sortedSummaries() {
        return Array.from(this.#summaries.values()).sort((a, b) => {
            if (a.updatedAt !== b.updatedAt) {
                return b.updatedAt - a.updatedAt;
            }
            return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
        });
    }

    /**
     * 登録されたすべてのリスナーに変更を通知する。リスナーごとに例外を捕捉して`console.warn`し、残りのリスナーへの通知を続ける。
     * @returns {void}
     */
    #notifyChange() {
        for (const listener of this.#listeners) {
            try {
                listener();
            } catch (error) {
                console.warn('CanvasLibrary: 変更通知のリスナーで例外が発生しました。', error);
            }
        }
    }

    /**
     * キャンバス記録の形式を検証する（`id`・`name`が文字列、`updatedAt`が有限の数値）。作業データの中身は検証しない。
     * @param {*} record 検証する値
     * @returns {boolean} 一覧に含めてよい記録か
     */
    static #isValidRecord(record) {
        return record !== null
            && typeof record === 'object'
            && typeof record.id === 'string'
            && typeof record.name === 'string'
            && Number.isFinite(record.updatedAt);
    }
}
