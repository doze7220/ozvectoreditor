/**
 * 責務：キャンバスパレット（開いているプロジェクトの行とプロジェクトの一覧（▾）・その直下のフォルダ・キャンバスの木の一覧・開閉・名前の変更（名前のダブルクリックで出る行の中の名前の欄）・書き出しのボタン（📤。キャンバスの行はJS、フォルダ・プロジェクトの行はzip。注入のコールバックを呼ぶだけ）・削除・プロジェクト／フォルダを作る帯・ファイルを選ぶ小窓の入口・保存状態とファイル操作と名前の決まりの知らせの表示）の
 * DOM操作を担う自己完結UI部品。操作の実行・行のロックの判定は注入されたコールバック・規則の関数へ委譲する。
 * 出力（JS）・出力（PNG）・開いているプロジェクトをzipで保存する・開く・インポート・下絵を読み込むのメニューの項目のボタンは持たず（行の📤は持つ。下端の帯は＋キャンバス・＋フォルダだけ。プロジェクトを作るのはプロジェクトの一覧の最後の項目）、メニューの「ファイル」の項目から呼ばれる（新規はメニューと下端の＋キャンバスのどちらからも呼ぶ）。
 */

/**
 * 保存・読み込みの問題（`issue`）ごとの、パレット内の状態表示（`#canvas-notice`）の文言。
 * 対応表はこのファイルにのみ持つ（`CanvasLibrary`は種類のみを返し、文言を知らない）。
 * @type {Readonly<Record<string, string>>}
 */
const ISSUE_MESSAGES = Object.freeze({
    unavailable: 'このブラウザでは保存できません。再読み込みすると編集内容は失われます。',
    writeFailed: '保存に失敗しました。最新の変更は保存されていない可能性があります。「出力（JS）」でファイルに残せます。',
    loadFailed: 'キャンバスを読み込めませんでした。',
    partialLoad: '一部の図形を読み込めませんでした。編集すると、その図形は保存から失われます。'
});

/** zipの知らせ（`zipIncomplete`）に並べるキャンバス名の上限（超えた分は「ほかn個」にまとめる）。 */
const ZIP_NOTICE_NAME_LIMIT = 5;

/**
 * zipの知らせに出すキャンバス名の並びを作る。名前を「、」でつなぎ、`ZIP_NOTICE_NAME_LIMIT`個を超えるときは
 * 先頭の上限個の後ろに「、ほかn個」（n＝残りの数）を続ける。配列でなければ空文字列。
 * @param {unknown} names `notice.canvasNames`（zipの中の並び順）
 * @returns {string} 表示用の名前の並び
 */
function joinZipNoticeNames(names) {
    if (!Array.isArray(names)) {
        return '';
    }
    if (names.length <= ZIP_NOTICE_NAME_LIMIT) {
        return names.join('、');
    }
    return `${names.slice(0, ZIP_NOTICE_NAME_LIMIT).join('、')}、ほか${names.length - ZIP_NOTICE_NAME_LIMIT}個`;
}

/**
 * キャラクターごとの名前の並び（`{characterName, <namesKey>}`）を「キャラクター名（名前、…）」の形で「、」でつなぐ。
 * 名前の並び・キャラクターの並びとも`ZIP_NOTICE_NAME_LIMIT`個まで（超えた分は「、ほかn個」）。配列でない・空なら空文字列。
 * @param {unknown} entries `notice.blockedCharacters`・`notice.missingParts`
 * @param {'canvasNames'|'partNames'} namesKey 名前の並びのキー
 * @returns {string} 表示用の並び
 */
function joinZipNoticeCharacters(entries, namesKey) {
    if (!Array.isArray(entries) || entries.length === 0) {
        return '';
    }
    const texts = entries.map((entry) => `${entry.characterName}（${joinZipNoticeNames(entry[namesKey])}）`);
    return joinZipNoticeNames(texts);
}

/**
 * zipの知らせ（`zipIncomplete`）の文を作る。空でない並びの文を順に「。」でつなぐ（末尾には付けない）：
 * キャンバス（`canvasNames`）→同じ名前で除いたキャラクター（`blockedCharacters`）→絵が無いパーツ（`missingParts`）。
 * 並びが配列でない・空の文は出さない。どれも出ないときは空文字列。
 * @param {FileNotice} notice `kind`が`zipIncomplete`の知らせ
 * @returns {string} 表示用の文
 */
function buildZipIncompleteMessage(notice) {
    const sentences = [];
    if (Array.isArray(notice.canvasNames) && notice.canvasNames.length > 0) {
        sentences.push(`読めなかったため、次のキャンバスはzipに全部を入れられませんでした：${joinZipNoticeNames(notice.canvasNames)}`);
    }
    const blocked = joinZipNoticeCharacters(notice.blockedCharacters, 'canvasNames');
    if (blocked !== '') {
        sentences.push(`同じ名前のキャンバスがあるため書き出せません：${blocked}`);
    }
    const missing = joinZipNoticeCharacters(notice.missingParts, 'partNames');
    if (missing !== '') {
        sentences.push(`絵が無いため、描かれないパーツがあります：${missing}`);
    }
    return sentences.join('。');
}

/** 「保存データをすべて消去する」の確認に並べる、書き出していないキャンバス名の上限（超えた分は「ほかm個」にまとめる）。 */
const ERASE_UNEXPORTED_NAME_LIMIT = 10;

/**
 * 「保存データをすべて消去する」の1回目の確認の先頭に付ける、書き出していないキャンバスの知らせの文面を作る。
 * キャンバスの段・キャラクターの段の順に、1件以上ある段だけを`\n`でつないだ文字列（どちらも配列でない・0件なら空文字列）。引数は書き換えない。
 * キャンバスの段：「編集後に書き出していないキャンバスがあります（n個）。」・「プロジェクト名 / キャンバス名」（先頭から`ERASE_UNEXPORTED_NAME_LIMIT`個まで。1行に1つ）・上限を超えたときだけ「ほかm個」（m＝残りの数）。
 * キャラクターの段：「編集後に書き出していないキャラクターがあります（n個）。」・「プロジェクト名 / キャラクター名」・「ほかm個」（数え方・上限はキャンバスの段と同じ）。
 * @param {unknown} unexported `CanvasLibrary.listUnexportedCanvases()`の戻り値（`{ projectName, canvasName }`の並び）
 * @param {unknown} [unexportedCharacters] `CharacterExportMarks.listUnexportedCharacters()`の戻り値（`{ projectName, characterName }`の並び）
 * @returns {string} 文面（知らせることが無ければ空文字列）
 */
export function buildEraseUnexportedLead(unexported, unexportedCharacters) {
    const lines = [];
    if (Array.isArray(unexported) && unexported.length > 0) {
        lines.push(...buildEraseUnexportedSection('キャンバス', unexported.map((entry) => `${entry.projectName} / ${entry.canvasName}`)));
    }
    if (Array.isArray(unexportedCharacters) && unexportedCharacters.length > 0) {
        lines.push(...buildEraseUnexportedSection('キャラクター', unexportedCharacters.map((entry) => `${entry.projectName} / ${entry.characterName}`)));
    }
    return lines.join('\n');
}

/**
 * 消去の確認の1つの段（見出し・先頭から`ERASE_UNEXPORTED_NAME_LIMIT`個までの行・上限を超えたときだけ「ほかm個」）の行を作る。
 * @param {string} kindLabel 種類の名前（「キャンバス」・「キャラクター」）
 * @param {string[]} labels 1件1行の表示（1件以上）
 * @returns {string[]} 行の並び
 */
function buildEraseUnexportedSection(kindLabel, labels) {
    const lines = [`編集後に書き出していない${kindLabel}があります（${labels.length}個）。`, ...labels.slice(0, ERASE_UNEXPORTED_NAME_LIMIT)];
    if (labels.length > ERASE_UNEXPORTED_NAME_LIMIT) {
        lines.push(`ほか${labels.length - ERASE_UNEXPORTED_NAME_LIMIT}個`);
    }
    return lines;
}

/**
 * ファイル操作の通知（`fileNotice`）の種類ごとの、パレット内の表示（`#canvas-file-notice`）の文言を作る関数の対応表。
 * 対応表はこのファイルにのみ持つ（`CanvasFileOperations`は種類・ファイル名・件数のみを返し、文言を知らない）。
 * `zipIncomplete`・`zipExportFailed`・`readFailed`・`partialRead`・`characterVersionUnsupported`・`characterUnavailable`・`characterOpenFailed`の文は
 * `CharacterPalette`の同じ種類の文と同じ（二重に持つ。文を変えるときは両方を揃えること）。
 * `projectSoundsDeleteFailed`の文は`SoundPalette`の同じ種類の文と同じ（二重に持つ。文を変えるときは両方を揃えること）。
 * @type {Readonly<Record<string, (notice: FileNotice) => string>>}
 */
const FILE_NOTICE_MESSAGES = Object.freeze({
    readFailed: (notice) => `${notice.fileName ?? ''} を読み込めませんでした。本アプリで出力したJS（.js）か確認してください。`,
    partialRead: (notice) => `${notice.fileName ?? ''} の一部の図形（${notice.skippedCount}個）を読み込めませんでした。`,
    noShapes: (notice) => `${notice.fileName ?? ''} に追加できる図形がありませんでした。`,
    spriteExportFailed: () => 'JS（.js）の出力に失敗しました。',
    pngExportFailed: () => 'PNG（.png）の出力に失敗しました。',
    underlayReadFailed: () => '画像を読み込めませんでした。',
    underlaySaveFailed: () => '下絵をブラウザに保存できませんでした。',
    savedDataEraseFailed: () => '保存データを消去できませんでした。',
    projectSoundsDeleteFailed: () => 'プロジェクトは削除しましたが、中の音を削除できませんでした。残った音は一番目のプロジェクトに表示されます。',
    zipExportFailed: () => 'zipで保存できませんでした。',
    zipIncomplete: (notice) => buildZipIncompleteMessage(notice),
    characterVersionUnsupported: (notice) => `${notice.fileName ?? ''} は新しい版のキャラクターのファイルのため、読み込めません。エディタを新しくしてください。`,
    characterUnavailable: (notice) => `ブラウザに保存できないため、${notice.fileName ?? ''} のキャラクターを開けません。`,
    characterOpenFailed: (notice) => `${notice.fileName ?? ''} のキャラクターを開けませんでした。`,
    characterNotImportable: (notice) => `${notice.fileName ?? ''} はキャラクターのファイルのため、キャンバスへインポートできません（「開く」で開けます）。`
});

/**
 * キャンバスの一覧の管理の知らせ（`treeNotice`）の種類ごとの、パレット内の表示（`#canvas-tree-notice`）の文言を作る関数の対応表。
 * 対応表はこのファイルにのみ持つ（`CanvasLibrary`は種類と名前のみを返し、文言を知らない）。名前は`textContent`で設定する。
 * @type {Readonly<Record<string, (notice: TreeNotice) => string>>}
 */
const TREE_NOTICE_MESSAGES = Object.freeze({
    canvasNameTaken: () => '同じプロジェクトに同じ名前のキャンバスがあります。',
    folderNameTaken: () => '同じ場所に同じ名前のフォルダがあります。',
    projectNameTaken: () => '同じ名前のプロジェクトがあります。',
    moveCanvasNameTaken: (notice) => `移し先のプロジェクトに同じ名前のキャンバスがあります（${notice.name}）。`,
    moveFolderNameTaken: (notice) => `移し先に同じ名前のフォルダがあります（${notice.name}）。`
});

/** 開く（ファイル）の名前の小窓（`promptCanvasName`の`window.prompt`）の文言。 */
const CANVAS_NAME_PROMPT = 'キャンバス名を入力してください';

/** 読み込み中に一覧の代わりに表示する文言。 */
const LOADING_TEXT = '読み込み中…';

/**
 * 一覧の1行。`js/common/edit/CanvasTreeRules.js`のtypedef`CanvasTreeRow`と同じ内容であり、形を変える場合は両方を揃えること。
 * @typedef {Object} CanvasTreeRow
 * @property {string} id 項目の識別子
 * @property {'folder'|'canvas'} kind 行の種類（一覧の行にプロジェクトは来ない）
 * @property {string} name 名前
 * @property {number} depth 深さ（開いているプロジェクトの直下が0）
 * @property {string[]} ancestorIds 上の入れ物の識別子（本クラスでは使わない）
 * @property {boolean} collapsed 入れ物が閉じているか（キャンバスは偽）
 * @property {boolean} isEmpty 中に何も無いか（キャンバスは真）
 * @property {boolean} isOpen 開いているキャンバスか
 * @property {boolean} draggable ドラッグで移せるか（`draggable`の行の上の押下だけを`onRowPress`で知らせる）
 * @property {boolean} deletable 消せるか（偽なら🗑を押せない）
 * @property {boolean} unexported 書き出していない変更の印があるか（真のキャンバスの名前のボタンの頭に`*`と`is-unexported`を付ける。フォルダは偽）
 */

/**
 * キャンバスの一覧の管理の知らせ。`js/common/edit/CanvasLibrary.js`のtypedef`TreeNotice`と同じ内容であり、形を変える場合は両方を揃えること。
 * @typedef {Object} TreeNotice
 * @property {'canvasNameTaken'|'folderNameTaken'|'projectNameTaken'|'moveCanvasNameTaken'|'moveFolderNameTaken'} kind 知らせの種類
 * @property {string} name 文言に入れる名前
 */

/**
 * キャンバス一覧の管理の状態（`CanvasLibrary.getState()`の戻り値）。
 * `js/common/edit/CanvasLibrary.js`のtypedef`CanvasLibraryState`と同じ内容であり、形を変える場合は両方を揃えること。
 * 本クラスが直接読むのは`loading`・`project`・`rows`・`issue`・`treeNotice`・`fileNotice`のみ（`busy`・`canManage`は注入の`isManageLocked`が読む。`render`の引数は`CanvasPaletteState`）。
 * @typedef {Object} CanvasLibraryState
 * @property {boolean} loading 起動時の読み込み中か
 * @property {boolean} busy 開く・新規作成・開く（ファイル）・上書き・名前の変更・削除・プロジェクトの切り替え・プロジェクト新規作成・プロジェクト／フォルダの操作・保存データの消去・起動時の復元の処理中か（処理中は新たな操作を受け付けない）
 * @property {boolean} canManage キャンバスの管理操作ができるか（`'unavailable'`でない）
 * @property {string|null} openCanvasId 開いているキャンバスの識別子（読み込み完了前は`null`）
 * @property {string|null} openCanvasName 開いているキャンバスの名前（読み込み完了前と、開いているキャンバスの記録の削除に成功してから切り替えが完了するまでは`null`）
 * @property {Array<{id: string, name: string, updatedAt: number, isOpen: boolean}>} canvases
 *     キャンバス一覧（最終更新日時の新しい順。同値はid順）。一覧の表示は`rows`の並びで行い、本クラスは`canvases`を表示に使わない
 * @property {null|'unavailable'|'writeFailed'|'loadFailed'|'partialLoad'} issue 保存・読み込みの問題（無ければ`null`）
 * @property {boolean} hasSaveProblem 保存の問題があるか（本クラスでは使わない）
 * @property {{id: string, name: string, deletable: boolean}|null} project 開いているプロジェクト（読み込み中は`null`）
 * @property {Array<{id: string, name: string, isOpen: boolean, deletable: boolean}>} projects プロジェクトの一覧（名前順。読み込み中は空）
 * @property {Array<CanvasTreeRow>} rows 木の一覧の行（読み込み中は空。並び・閉じた入れ物の中の行を除く処理は済んでいる（`CanvasTreeRules.buildCanvasTreeRows`）。本クラスはこの順のまま表示する）
 * @property {TreeNotice|null} treeNotice 一覧の管理の知らせ（無ければ`null`）
 */

/**
 * ファイル操作の通知。`js/common/edit/CanvasFileOperations.js`のtypedef`FileNotice`と同じ内容であり、形を変える場合は両方を揃えること。
 * @typedef {Object} FileNotice
 * @property {'readFailed'|'partialRead'|'noShapes'|'spriteExportFailed'|'pngExportFailed'|'underlayReadFailed'|'underlaySaveFailed'|'savedDataEraseFailed'|'zipExportFailed'|'zipIncomplete'|'characterVersionUnsupported'|'characterUnavailable'|'characterOpenFailed'|'characterNotImportable'|'projectSoundsDeleteFailed'} kind 通知の種類
 * @property {string|null} fileName 対象のファイル名（出力（zipを含む）の失敗・下絵・保存データの消去・プロジェクトの音の削除の失敗の通知は`null`。キャラクターのファイルの4つの通知は持つ）
 * @property {number} skippedCount 読めなかった図形の数（`partialRead`以外は0）
 * @property {string[]} [canvasNames] zipに全部を入れられなかったキャンバスの名前（`zipIncomplete`のときだけ。zipの中の並び順）
 * @property {Array<{characterName: string, canvasNames: string[]}>} [blockedCharacters] 同じ名前のキャンバスがあってzipに入れなかったキャラクター（`zipIncomplete`のときだけ。空ならキーを持たない）
 * @property {Array<{characterName: string, partNames: string[]}>} [missingParts] 入れたキャラクターのうち、絵が読めず描かれないパーツ（`zipIncomplete`のときだけ。空ならキーを持たない）
 */

/**
 * パレットが`render`で受け取る状態（`CanvasFileOperations.getState()`の戻り値）。
 * `CanvasLibraryState`に`fileNotice`を加えたもので、`busy`はファイル操作の処理中も真になる。
 * @typedef {CanvasLibraryState & {fileNotice: (FileNotice|null)}} CanvasPaletteState
 */

/**
 * 名前の押下の記録（ダブルクリックの見分けに使う）。`js/common/core/DoublePressRules.js`のtypedef`PressRecord`と同じ内容であり、形を変える場合は両方を揃えること。
 * @typedef {Object} PressRecord
 * @property {string} id 押した物の識別子（一覧の行の識別子か、プロジェクトの識別子）
 * @property {number} time 押下の`event.timeStamp`（ミリ秒）
 * @property {number} x クライアントX（px）
 * @property {number} y クライアントY（px）
 */

/**
 * キャンバスパレットの操作コールバック群（`VectorEditorSetup`から注入される）。戻り値（`Promise`）は待たない
 * （例外：`onOpen`の戻り値は、名前のダブルクリックで欄を出すのを自分の開く処理の終わりまで待つためだけに使う）。
 * @typedef {Object} CanvasPaletteActions
 * @property {(id: string) => *} onOpen 一覧の行の名前が押されたとき、そのキャンバスを開く。戻り値（`Promise`）は、名前のダブルクリックの2回目で名前の欄を出すのを
 *     この開く処理の終わり（成功・失敗・`false`のどれでも）まで待つためだけに使う（ほかでは待たない）
 * @property {(id: string, name: string) => *} onRename キャンバスの行の名前の欄で確定した文字列（未加工）を渡す
 * @property {(id: string) => *} onExportCanvas キャンバスの行の📤が押されたとき、そのキャンバスをJS（.js）で書き出す（`VectorEditorSetup`が`CanvasFileOperations.exportCanvasSprite`へ渡す）
 * @property {(id: string) => *} onExportContainer フォルダの行・上のプロジェクトの行の📤が押されたとき、その入れ物をzipで書き出す（`VectorEditorSetup`が`CanvasFileOperations.exportContainerZip`へ渡す）
 * @property {(id: string) => *} onDelete 削除の確認の小窓で「OK」が押されたとき、そのキャンバスを削除する
 * @property {(file: File) => *} onOpenFile 「開く」（メニューの項目）でファイルが選ばれたとき、新しいキャンバスとして開く（`file`は不透明に渡す）
 * @property {(file: File) => *} onImportFile 「インポート」（メニューの項目）でファイルが選ばれたとき、開いているキャンバスへ追加する（`file`は不透明に渡す）
 * @property {(file: File) => *} onUnderlayFile 「下絵を読み込む」（メニューの項目）で画像が選ばれたとき、開いているキャンバスの下絵にする（`file`は不透明に渡す）
 * @property {(id: string) => *} onSwitchProject プロジェクトの一覧（▾）で開いているもの以外の項目が押されたとき、そのプロジェクトへ切り替える
 * @property {(id: string) => *} onToggle 一覧のフォルダの行の三角か名前が押されたとき、その開閉を切り替える
 * @property {(id: string, name: string) => *} onRenameNode フォルダ（一覧の行）・開いているプロジェクト（上のプロジェクトの行）の名前の欄で確定した文字列（未加工）を渡す
 * @property {(id: string) => *} onDeleteNode フォルダ（一覧の行）・開いているプロジェクト（上のプロジェクトの行）の中身ごとの削除の確認の小窓で「OK」が押されたとき、それを削除する
 * @property {(projectId: string) => (number|null)} countProjectCharacters プロジェクトの🗑が押されたとき、確認の文の前に呼んで、そのプロジェクトの中のキャラクターの数を求める（`main.js`が`characterLibrary.countProjectCharacters`を渡す）。
 *     `null`（数を知らせられない間）なら、確認の文も出さず何もしない。フォルダ・キャンバスの🗑では呼ばない
 * @property {(projectId: string) => (number|null)} countProjectSounds プロジェクトの🗑が押されたとき、確認の文の前に呼んで、そのプロジェクトの中の音の数を求める（`main.js`が`soundLibrary.countProjectSounds`を渡す）。
 *     `null`の扱いと呼ぶ対象は`countProjectCharacters`と同じ
 * @property {(id: string) => string} describeCanvasUsage キャンバス・フォルダの🗑が押されたとき、確認の文の前に呼んで、そのキャンバス（フォルダは中のキャンバス全部）を使っているキャラクターを知らせる文を求める
 *     （`main.js`が`characterEditor.describeCanvasUsage`を渡す。使っていなければ`''`。文の組み立て・判定は本クラスに書かない。プロジェクトの🗑では呼ばない）
 * @property {() => *} onCreateCanvas 下端の「＋キャンバス」が押されたとき、キャンバスを作る（`VectorEditorSetup`が`CanvasLibrary.createCanvas`へ渡す。メニューの「新規」と同じ処理）
 * @property {() => *} onCreateProject プロジェクトの一覧の最後の「プロジェクト新規作成」が押されたとき、一覧を閉じてからプロジェクトを作る
 * @property {() => *} onCreateFolder 下端の「＋フォルダ」が押されたとき、フォルダを作る
 * @property {(id: string, event: MouseEvent) => *} onRowPress `draggable`の行の上（📤・🗑のボタンの上を除く）で`mousedown`されたとき、行の識別子とイベントを渡す（行のドラッグの進行は`wiring/CanvasListRowDrag`。`preventDefault()`しない）。
 *     名前のダブルクリックと見分けた押下・名前の欄の中では呼ばない
 * @property {() => boolean} consumeSuppressedClick 行のドラッグの直後のclickを無視すべきなら、抑止を解いて真を返す（`click`の最初に呼ぶ）
 * @property {(state: CanvasPaletteState) => boolean} isManageLocked 一覧の行のボタン（開く・📤・🗑）・上のプロジェクトの行の📤・🗑・下端の2つのボタン・プロジェクトの一覧の「プロジェクト新規作成」を押せない状態にするかを決める規則
 *     （`VectorEditorSetup`が`core/MenuItemRules.isCanvasManageLocked`を渡す。メニューの新規・開くと同じ関数。三角とフォルダの名前のボタン（開閉）はロック中も押せる）。名前の欄を出すか（名前のダブルクリックから）も直近の`render`のこの結果で決める
 * @property {(key: string, isComposing: boolean) => ('commit'|'cancel'|null)} resolveNameEditKey 名前の欄のキーを確定・取りやめ・無関係（`null`）に対応づける規則
 *     （`VectorEditorSetup`が`core/ItemListRules.resolveNameEditKey`を渡す。図形の一覧の名前の欄と同じ関数。判定を2か所に書かない）
 * @property {(previous: (PressRecord|null), current: PressRecord) => boolean} isDoublePress 2回の名前の押下が1回のダブルクリックかを決める規則
 *     （`VectorEditorSetup`が`core/DoublePressRules.isDoublePress`を渡す。`previous`は直前の名前の押下で、無ければ`null`。判定を本クラスに書かない）
 */

/**
 * 名前の欄を出している間の控え（`#nameEdit`）。
 * @typedef {Object} NameEdit
 * @property {string} id 対象の識別子（一覧の行の識別子か、プロジェクトの識別子）
 * @property {'canvas'|'folder'|'project'} kind 対象の種類
 * @property {HTMLInputElement} input 名前の欄
 * @property {HTMLElement} nameElement 欄を出している間`hidden`にしている名前のボタン（一覧の行は`.canvas-row-open`、プロジェクトは`#canvas-project-name`）
 */

/**
 * キャンバスパレット（右のパネルの列のキャンバスの一覧のパネル`#canvas-list-panel`）の自己完結UI部品。importを持たず、
 * `CanvasLibrary`・`VectorModel`・図形データ・IndexedDBを参照しない（受け取るのは`render(state)`の状態とコールバックのみ）。
 *
 * ■ 操作
 *   - 一覧（`#canvas-list`）のクリックは1本のイベント委譲で扱う。行の要素に`data-node-id`・`data-node-kind`（`'folder'`・`'canvas'`）、
 *     行内のボタンに`data-action`（`'open'`＝キャンバスの名前部分・`'toggle'`＝三角とフォルダの名前部分・`'export'`＝📤（キャンバスの行は`onExportCanvas(id)`、フォルダの行は`onExportContainer(id)`）・`'delete'`＝🗑）を持たせる。
 *   - 開閉：`'toggle'`で`onToggle(id)`。
 *   - 開いているプロジェクトの行（`#canvas-project-bar`。一覧の外・見出しの下。［▾名前］［📤］［🗑］）：`render`の`state.project`から名前・押せるかを書く。
 *     🗑は一覧の行の🗑と同じ小窓・同じ文言・同じコールバック（種類`'project'`で`#requestDelete`を通る。文言・小窓の処理は2か所に持たない）。📤は`onExportContainer(プロジェクトの識別子)`を呼ぶ（`project`が`null`なら呼ばない。`click`で`blur()`してから）。名前の変更は名前のダブルクリックで出る行の中の欄（下の「名前の変更」）。
 *   - 名前の変更（行の中の名前の欄。`window.prompt`は使わない）：名前のダブルクリック（下）が`#startNameEdit(id, kind)`を呼ぶ（名前を変えるボタンは無い）。配線していない・直近の`render`のロック（`#isLocked`）が真・
 *     対象の行（プロジェクトは`#projectInfo`）が無いときは何もしない。編集中の欄があれば先に確定する。欄は`input type="text"`（`.canvas-row-name-input`。`spellcheck`・`autocomplete`を切り、`maxlength`は付けず、
 *     `value`は現在の名前）で、名前のボタンを`hidden`にしてその直後に入れ、`focus()`・`select()`する。`#nameEdit`に控える。
 *     キーは注入の`resolveNameEditKey(event.key, event.isComposing)`で決め（`null`＝変換中の`Enter`・`Esc`・それ以外は何もしない）、確定・取りやめのときは`preventDefault()`・`stopPropagation()`する
 *     （欄を除いた後の`Esc`が`KeyboardShortcuts`の取りやめへ届かないようにするため。図形の一覧と同じ）。欄の`blur`で確定する（控えが自分の欄のときだけ）。
 *     出口は`#finishNameEdit(shouldCommit)`の1つ：控えを先に`null`にし（欄を除いたときの`blur`で二重に確定しない）、`value`を取って欄を除き、名前のボタンの`hidden`を外す。確定なら未加工の文字列を、
 *     キャンバスは`onRename(id, text)`、プロジェクト・フォルダは`onRenameNode(id, text)`へ渡す（戻り値は待たない）。取りやめでは何も呼ばない。空文字・空白のみ・最大文字数・同じ名前の判定は`CanvasLibrary`側。
 *     欄にフォーカスがある間はショートカットが働かない（`input type="text"`なので`FocusKeyYieldRules.isTextInputElement`が真になる。ここに判定は持たない）。
 *     `render`は編集中の欄と入力中の文字を消さない：一覧の行を編集中で`loading`が偽かつ新しい`rows`に同じ識別子の行があれば、その行の要素はDOMの中で動かさず（除かない・入れ直さない。フォーカスが外れるため）、
 *     ほかの行だけを除いて新しい行を並びどおり前・後へ入れ、その行のクラス・深さ・欄のほかの子だけを書き直す。その行が無くなる・`loading`が真なら確定せずに欄を除く（何も呼ばない）。
 *     プロジェクトを編集中に`state.project`が`null`か識別子が違えば確定せずに終える。同じなら欄はそのまま。欄の中の`mousedown`は`onRowPress`を呼ばない。
 *   - 名前のダブルクリックで欄を出す（キャンバス・フォルダ・プロジェクトのどの行も。ブラウザの`dblclick`は購読しない。理由：キャンバスを開く処理の間は名前のボタンが`disabled`で、
 *     1回目と2回目の間に`render`が行を作り直すため`dblclick`が届かない・届く先が替わる。`disabled`のボタンにはクリックの類のイベントが届かないブラウザがある）。
 *     「名前の押下」＝一覧の`mousedown`で、左ボタンかつ、対象を含むボタンがその行の名前のボタン（キャンバスの`'open'`・フォルダの名前の`'toggle'`。`#rowNameButtons`と同じ要素）のとき、
 *     または対象が行の要素そのものでその行の名前のボタンが`disabled`のとき（`index.html`の`.canvas-row-open:disabled { pointer-events: none; }`で、押せない名前のボタンの上の押下がその下の行の要素へ届く。
 *     そのため押せない間は名前の`title`が出ない）。三角・フォルダの絵・📤・🗑・欄の上・名前のボタンが押せる行のボタンの間は名前の押下ではない。
 *     一覧の`mousedown`の順：(1)`#pendingNameEdit`・`#waitingNameEditId`を`null`にする。(2)対象が欄の中・📤・🗑の上・行の外なら`#lastNamePress`を`null`にして終わる。
 *     (3)名前の押下なら押下の記録（`PressRecord`。`id`・`event.timeStamp`・`clientX`・`clientY`）を作り、`#lastNamePress`と注入の`isDoublePress`で比べる。真なら`preventDefault()`
 *     （フォーカスを名前のボタンへ移さない・文字を選ばない）・`#lastNamePress = null`・`#pendingNameEdit = { id, kind }`にして終わる（`onRowPress`を呼ばない。ダブルクリックは行のドラッグにしない）。
 *     偽なら`#lastNamePress`をこの押下にする。名前の押下でなければ`#lastNamePress = null`。(4)`draggable`の行なら`onRowPress`。
 *     一覧の`mouseup`（`#handleListMouseUp`）：`#pendingNameEdit`があれば取り出して消し、左ボタンで対象を含む行の識別子が同じときだけ続ける（行が作り直されていても識別子で比べる）。
 *     キャンバスで、1回目の`'open'`の`click`で呼んだ`onOpen`の戻り値（`#openingCanvas`）がまだ終わっていなければ、`#waitingNameEditId`にしてその終わり（成功・失敗・`false`のどれでも。
 *     開けなかったときも欄を出す）を待ち、`#waitingNameEditId`がまだ同じなら欄を出す。待つ間に一覧・プロジェクトの名前・覆いで押下があれば待ちを捨てる。
 *     それ以外は`#startNameEdit`（ロック中・行が無ければ何もしない。ほかの理由でロックされていれば待った後も欄は出ない）。一覧の`mouseleave`は`#pendingNameEdit`を`null`にする。
 *     欄を`mouseup`で出すのは、続く2回目の`click`を今どおり働かせるため（フォルダの名前は2回目の`click`で2回目の開閉が起き、`render`は編集中の行を残すので欄は残る。
 *     開いているキャンバスの名前の2回目の`click`の`onOpen`は`openCanvas`が受理しないので何も起きない）。
 *     上のプロジェクトの行：1回目は`#canvas-project-name`の`mousedown`で押下を記録し、`click`で今どおり一覧（▾）が開く。2回目は一覧の覆い（画面全体）に当たるので、覆いの`mousedown`が
 *     今どおり`preventDefault()`して一覧を閉じ、加えて待ちを捨て、左ボタンで`#projectInfo`があれば押下の記録を作って`#lastNamePress`と比べ、`#lastNamePress = null`にしてから、
 *     真なら`#startNameEdit`で欄を出す（`mousedown`の既定は止めてあるので欄のフォーカスは外れない）。2回目が名前のボタンそのものに当たったとき（一覧が開いていなかった場合）は、名前のボタンの`mousedown`が
 *     まず`#ignoreProjectNameClick = false`・待ちを捨ててから同じく比べ、真なら`preventDefault()`・`#lastNamePress = null`・`#ignoreProjectNameClick = true`・一覧を閉じて欄を出す
 *     （ロック中で欄が出なくても控えは真にする。続く`click`で一覧を開かないため）。名前のボタンの`click`は、`#ignoreProjectNameClick`が真なら偽に戻して開閉せずに終わる
 *     （キーボードからの`click`（`event.detail === 0`）は偽に戻したうえで今どおり開閉する。`event`が無いときはキーボードとみなさない）。
 *     この控えは次の名前のボタンの`mousedown`の始めにも偽に戻すので、続く`click`が名前のボタンへ届かないブラウザでも次のクリックは働く。
 *     欄を出すのは`#startNameEdit`が`#isLocked`を見るので📤が押せる状態のときだけ（例外：キャンバスの1回目で自分の開く処理の間は、終わるのを待ってから出す）。
 *     1回目のクリックの反応は遅らせない（`'open'`の`click`で`onOpen`を呼び、その戻り値を`#openingCanvas`に控え、終われば消す）。
 *   - 書き出し（📤）：一覧の行の📤は`title`がキャンバス「JS（.js）で書き出す」・フォルダ「zipで書き出す」。押したとき、キャンバスの行は`onExportCanvas(id)`、フォルダの行は`onExportContainer(id)`、
 *     上のプロジェクトの行の📤は`onExportContainer(#projectInfo.id)`を呼ぶ（戻り値は待たない。押したボタンの`blur()`が先）。押せない条件は`isManageLocked`が真のとき（上のプロジェクトの行はさらに`project`が`null`のとき）。
 *     ロックの式は持たない。📤の上の`mousedown`は`onRowPress`を呼ばない。
 *   - 削除：種類ごとに`window.confirm`（キャンバス「キャンバス「<名前>」を削除しますか？この操作は取り消せません。」・
 *     フォルダ／プロジェクト「フォルダ「<名前>」／プロジェクト「<名前>」を中身ごと削除しますか？この操作は取り消せません。」。空でも同じ。
 *     キャンバス・フォルダは、確認の前に`describeCanvasUsage(id)`を呼び、返った文（使っていなければ`''`）を「…削除しますか？」の後・「この操作は取り消せません。」の前に入れる。
 *     プロジェクトだけは、確認の前に`countProjectCharacters(id)`と`countProjectSounds(id)`を呼び、どちらかが`null`なら確認も削除もしない、1件以上の物があれば「…中身ごと削除しますか？」の後に「キャラクター n件・音 m件も消えます。」を足す（0件の物は出さない））で「OK」の場合のみ
 *     キャンバスは`onDelete(id)`、プロジェクト・フォルダは`onDeleteNode(id)`（一覧の行の🗑・上のプロジェクトの行の🗑が共通の`#requestDelete`を呼ぶ）。
 *   - 下端の帯（`#canvas-list-add-canvas`・`#canvas-list-add-folder`）：`click`で`blur()`してから`onCreateCanvas()`／`onCreateFolder()`。
 *   - 新しいキャンバスの記録を書けないとき（公開メソッド`confirmOpenUnsaved()`）：`window.confirm('新しいキャンバスを保存できませんでした。保存しないまま開きますか？')`を表示し、結果を返す
 *     （`CanvasLibrary`の注入関数から呼ばれる。配線の有無によらず動く）。
 *   - 保存データをすべて消去するとき（公開メソッド`confirmEraseSavedData()`）：`window.confirm`を2回まで表示する（1回目「…すべて消去します。必要なプロジェクトは、先に「ファイル」→「開いているプロジェクトをzipで保存する」で、プロジェクトごとに書き出してください。音はzipに入りません（元のファイルを残しておいてください）。消去しますか？」がOKのときだけ
 *     2回目「本当に消去しますか？この操作は取り消せません。」）。両方OKで`true`（`SavedDataEraser`の注入関数から呼ばれる。配線の有無によらず動く）。
 *     引数`unexported`（書き出していないキャンバスの並び）・`unexportedCharacters`（書き出していないキャラクターの並び）のどちらかが1件以上なら、1回目の文面の先頭に`buildEraseUnexportedLead`の戻り値と空行を足す（両方0件・省略なら今のまま。2回目は変わらない）。
 *   - ドロップで落としたバラのファイルが11個以上のとき（公開メソッド`confirmDropFiles({ count, isImport })`）：`window.confirm`で「n個のファイルを開きます／今のキャンバスへインポートします。よろしいですか？」を表示し、結果を返す
 *     （`CanvasDropImporter`の注入関数から呼ばれる。配線の有無によらず動く）。
 *   - 開く（ファイル）で名前がぶつかって［リネーム］が選ばれたとき（公開メソッド`promptCanvasName(initialName)`）：`window.prompt('キャンバス名を入力してください', initialName)`の結果を返す
 *     （`CanvasFileOperations`の注入関数から呼ばれる。配線の有無によらず動く）。
 *   - 押されたボタンにフォーカスが残ると`Enter`で再度押されるため、操作の処理前に押されたボタンの`blur()`を呼ぶ。
 *   - ファイルを選ぶ`input`を「開く」用・「インポート」用・「下絵を読み込む」用（画像だけ）の3つに分けるのは、どちらの項目から開いた小窓かを覚える状態を持たずに済むため。
 *   - 非表示の`input type="file"`（`#canvas-open-file-input`・`#canvas-import-file-input`・`#canvas-underlay-file-input`）の`change`で選ばれたファイルを取り出し、
 *     `input.value`を空にして（同じファイルを続けて選んでも毎回`change`が起きるように）`input`を`blur()`したのち、
 *     ファイルがあれば`onOpenFile(file)`／`onImportFile(file)`／`onUnderlayFile(file)`を呼ぶ。小窓のキャンセルでは`change`が起きず、何も呼ばない。`file`の中身・名前は読まない。
 *   - 公開メソッド`openFilePicker()`・`openImportPicker()`・`openUnderlayPicker()`は、`input`の`click()`を同期的に呼んで小窓を開く（メニューの項目から呼ばれる。配線していなければ何もしない）。選ばれたファイルの扱いは上と同じ。
 *
 * ■ 行のドラッグの表示（進行は`wiring/CanvasListRowDrag`。本クラスはクラスを書くだけ）
 *   - 一覧の`mousedown`で、`draggable`の行の上（📤・🗑のボタンの上・名前の欄の中・名前のダブルクリックと見分けた押下を除く）なら`onRowPress(id, event)`を呼ぶ（`preventDefault()`しない）。一覧の`click`は最初に`consumeSuppressedClick()`を聞き、真なら何もしない。
 *   - `setDraggedRows(ids)`（行の`dragging`）・`showDropTarget(id)`（行の`drop-target`。`null`で消す）はクラスだけを書き、控えを持って`render`で行を作り直したときも当て直す。
 *   - `getListArea()`・`setScrollTop(top)`・`findRowIdAt(clientX, clientY)`は、自動スクロールと落とし先の行を求めるための照会・操作（判定・計算は持たない）。
 *     `findRowIdAt`は一覧の中の行に加えて、上のプロジェクトの行（`#canvas-project-bar`。`data-node-id`は開いているプロジェクトの識別子）も返す。`showDropTarget`の`drop-target`はこの行にも当てる。
 *
 * ■ プロジェクトの一覧（▾。DOMの開閉だけを持つ。切り替えの規則・手順は`CanvasLibrary`）
 *   - 名前のボタン（`#canvas-project-name`）の`click`で開閉を反転する。開くとき直近の`render`の`state.projects`（名前順）から項目（`button.menu-item[data-project-id]`＝`.menu-item-check`（開いているものだけ✓）＋`.menu-item-label`（名前は`textContent`））を作り、
 *     `#canvas-project-bar`の`getBoundingClientRect()`から`#canvas-project-menu`の`top`（行の下端）・`left`・`minWidth`を書いて一覧と覆い（`#canvas-project-backdrop`）の`hidden`を外す
 *     （表示の計算だけ。寸法の値は書かない）。ルートに`is-project-menu-open`を付ける（CSSが開いている間だけ右のパネルの列の重なりを上げ、覆いが画面全体の押下を受ける）。
 *   - 項目を押す：開いているプロジェクトなら閉じるだけ。ほかなら閉じてから`onSwitchProject(id)`（`disabled`の項目は無視）。
 *   - 最後の項目：プロジェクトの項目の下に区切り（`.menu-separator`）と「プロジェクト新規作成」（`button.menu-item[data-action="create-project"]`。✓の欄は空・`data-project-id`・`data-node-id`は付けない）を、プロジェクトが1つだけのときも出す。
 *     押すと閉じてから`onCreateProject()`。注入の`isManageLocked`が真のとき（`#isLocked`）は`disabled`で、押しても閉じず何も呼ばない。
 *   - 覆いの`mousedown`は`preventDefault()`して閉じる（押下はキャンバスへ届かない）。加えて、名前のダブルクリックの2回目ならプロジェクトの名前の欄を出す（上の「名前のダブルクリック」）。
 *   - `Esc`：開いている間だけ`document`のcaptureの`keydown`で受ける（開くときに登録し、閉じるときに外す）。`event.defaultPrevented`・`event.target`が`<dialog>`の中・`event.isComposing`・`Escape`以外は何もしない。
 *     それ以外は`preventDefault()`・`stopPropagation()`して閉じる（`KeyboardShortcuts`の取りやめへ届かない。前例は`FillSettingsPanel`の「Esc」）。
 *   - ロック中（注入の`isManageLocked`が真）：▾は押せる（開いて見られる）が、開いているもの以外の項目と「プロジェクト新規作成」は`disabled`。読み込み中（`state.project`が`null`）は▾も押せず、`render`で開いていれば閉じる。開いている間の`render`は項目を作り直す。
 *   - ドラッグ中は開かない：行のドラッグ中は`CanvasListRowDrag`が`window`のcaptureの`mousedown`を止め、動かした後の`click`を抑止するので▾の`click`は起きない（本クラスは追加の判定を持たない）。
 *   - 項目には`data-node-id`を使わない（`findRowIdAt`が行と見なさないよう`data-project-id`を使う。「プロジェクト新規作成」はどちらも付けない）。
 *
 * ■ 持たないもの
 *   - 読み込みの判定（ファイルの形式・版の判定）は`CanvasFileOperations`が持ち、本クラスは持たない（空の名前などの受理判定は`CanvasPaletteActions`の`onRename`のとおり`CanvasLibrary`側）。
 *   - パネルの開閉・高さ・`×`は持たない。見出しの折りたたみ・境目は`SidePanelColumn`・`SidePanelWiring`、
 *     一覧の初期の高さと最小の高さは`index.html`のCSSの変数（`--canvas-list-initial-rows`・`--list-row-height`。数は`index.html`にだけ書く）、
 *     決めた後の高さは`SidePanelColumn.setScrollHeights`が書く。
 *
 * ■ 表示の規則（`render(state)`）
 *   - `loading`：一覧の代わりに「読み込み中…」を表示する。
 *   - `state.project`から上のプロジェクトの行を書く：名前（`#canvas-project-label`の`textContent`と名前のボタンの`title`。`null`なら空）・`data-node-id`（`null`なら消す）。
 *     名前のボタンは`project`が`null`のとき押せず、📤は`isManageLocked`が真か`project`が`null`のとき押せず、🗑はそれに加えて`deletable`が偽のとき押せない。
 *   - `state.rows`の行を並びのまま作る（一覧の行はフォルダ・キャンバスだけ）。フォルダ＝［三角］［フォルダの絵］［名前］［📤］［🗑］、
 *     キャンバス＝［名前］［📤］［🗑］。字下げは行に深さを`--canvas-row-depth`として書くだけ（段の幅・上限は`index.html`の`:root`）。
 *     三角は`▸`（閉）／`▾`（開）で、中身が空なら`.is-empty`（見えない）、閉じているとき`.is-collapsed`（CSSが絵を選ぶための印）。
 *     三角・フォルダの絵・📤・🗑は、`asset/sprite/`に一覧のアイコンの絵があれば`index.html`のCSSがその絵に替えて見せる（この部品は知らない。文字とクラスを書くだけ）。
 *   - 注入の`isManageLocked(state)`が真：各行のボタン（開く・📤・🗑）・上のプロジェクトの行の📤・🗑と下端の2つのボタンを`disabled`属性で押せない状態にする（見た目は既存の`.tool-btn:disabled`・帯のボタンはCSS）。
 *     三角とフォルダの名前のボタン（開閉）は押せるまま。`deletable`が偽の行の🗑は常に`disabled`。
 *     判定は`core/MenuItemRules.isCanvasManageLocked`の1か所で、本クラスはロックの式を持たない（メニューの新規・開くと同じ関数）。
 *   - 開いているキャンバス（`isOpen`）の行に`.current`を付ける。行の名前ボタンの`title`に名前全体を設定する。
 *   - 書き出していない変更の印（`row.unexported`が真のキャンバスの行）：名前のボタンの`textContent`を`'*' + 名前`（頭に付ける）にし、クラス`is-unexported`を足す（斜体はCSS。`title`・名前の欄の初めの値は名前のまま）。フォルダの行は変えない。
 *   - `treeNotice`に応じた文言（`TREE_NOTICE_MESSAGES`。名前は`textContent`のみで設定）を`#canvas-tree-notice`へ表示し、`null`（または未知の種類）なら`hidden`にする。
 *   - 名前は`textContent`のみで設定し、`innerHTML`は使わない（利用者の入力した名前をHTMLとして解釈しないため）。
 *   - `issue`に応じた文言（`ISSUE_MESSAGES`）を`#canvas-notice`へ表示し、`null`（または未知の値）なら`hidden`にする。
 *   - `fileNotice`に応じた文言（`FILE_NOTICE_MESSAGES`。ファイル名は`textContent`のみで設定）を`#canvas-file-notice`へ表示し、
 *     `null`（または未知の種類）なら`hidden`にする。`issue`の表示とは独立で、互いに隠さない。
 */
export class CanvasPalette {
    /**
     * @type {HTMLElement|null} 一覧の表示先（`#canvas-list`）。見つからなければnull。
     * @private
     */
    #listElement = null;

    /**
     * @type {HTMLElement|null} 状態表示（`#canvas-notice`）。見つからなければnull。
     * @private
     */
    #noticeElement = null;

    /**
     * @type {HTMLInputElement|null} 開く（ファイル）の非表示の`input type="file"`（`#canvas-open-file-input`）。見つからなければnull。
     * @private
     */
    #openFileInput = null;

    /**
     * @type {HTMLInputElement|null} インポートの非表示の`input type="file"`（`#canvas-import-file-input`）。見つからなければnull。
     * @private
     */
    #importFileInput = null;

    /**
     * @type {HTMLInputElement|null} 下絵を読み込むの非表示の`input type="file"`（`#canvas-underlay-file-input`）。見つからなければnull。
     * @private
     */
    #underlayFileInput = null;

    /**
     * @type {HTMLElement|null} ファイル操作の通知の表示先（`#canvas-file-notice`）。見つからなければnull。
     * @private
     */
    #fileNoticeElement = null;

    /**
     * @type {CanvasPaletteActions} 操作コールバック群。
     * @private
     */
    #actions;

    /**
     * @type {boolean} 必要な要素がすべて見つかり配線したか（falseなら`render`は何もしない）。
     * @private
     */
    #isWired = false;

    /**
     * @type {HTMLElement|null} 名前の決まりの知らせの表示先（`#canvas-tree-notice`）。見つからなければnull。
     * @private
     */
    #treeNoticeElement = null;

    /**
     * @type {HTMLButtonElement|null} 下端の「＋キャンバス」（`#canvas-list-add-canvas`）。見つからなければnull。
     * @private
     */
    #addCanvasButton = null;

    /**
     * @type {HTMLButtonElement|null} 下端の「＋フォルダ」（`#canvas-list-add-folder`）。見つからなければnull。
     * @private
     */
    #addFolderButton = null;

    /**
     * @type {HTMLElement|null} 開いているプロジェクトの行（`#canvas-project-bar`）。見つからなければnull。
     * @private
     */
    #projectBar = null;

    /**
     * @type {HTMLButtonElement|null} プロジェクトの名前のボタン（`#canvas-project-name`）。見つからなければnull。
     * @private
     */
    #projectNameButton = null;

    /**
     * @type {HTMLElement|null} プロジェクトの名前の表示先（`#canvas-project-label`。`textContent`だけで設定）。見つからなければnull。
     * @private
     */
    #projectLabel = null;

    /**
     * @type {HTMLButtonElement|null} プロジェクトの行の📤（`#canvas-project-export`）。見つからなければnull。
     * @private
     */
    #projectExportButton = null;

    /**
     * @type {HTMLButtonElement|null} プロジェクトの行の🗑（`#canvas-project-delete`）。見つからなければnull。
     * @private
     */
    #projectDeleteButton = null;

    /**
     * @type {{id: string, name: string, deletable: boolean}|null} 直近の`render`の`state.project`の控え（プロジェクトの行の📤・🗑が使う。`null`なら何も呼ばない）。
     * @private
     */
    #projectInfo = null;

    /**
     * @type {HTMLElement|null} キャンバスパレットのルート要素（`#canvas-list-panel`。開いている間`is-project-menu-open`を付ける先）。
     * @private
     */
    #rootElement = null;

    /**
     * @type {HTMLElement|null} プロジェクトの一覧（`#canvas-project-menu`）。見つからなければnull。
     * @private
     */
    #projectMenu = null;

    /**
     * @type {HTMLElement|null} プロジェクトの一覧の覆い（`#canvas-project-backdrop`）。見つからなければnull。
     * @private
     */
    #projectBackdrop = null;

    /**
     * @type {boolean} プロジェクトの一覧を開いているか。
     * @private
     */
    #isProjectMenuOpen = false;

    /**
     * @type {Array<{id: string, name: string, isOpen: boolean, deletable: boolean}>} 直近の`render`の`state.projects`の控え（一覧の項目の元）。
     * @private
     */
    #projects = [];

    /**
     * @type {boolean} 直近の`render`の注入の`isManageLocked`の結果（一覧の項目を押せなくするか）。
     * @private
     */
    #isLocked = false;

    /**
     * @type {NameEdit|null} 名前の欄を出している間の控え（出していなければ`null`）。出口は`#finishNameEdit`の1つ。
     * @private
     */
    #nameEdit = null;

    /**
     * @type {Map<string, HTMLButtonElement>} 直近の`render`で作った一覧の行の識別子→名前のボタン（`.canvas-row-open`。名前の欄を出すとき隠す先）。
     * @private
     */
    #rowNameButtons = new Map();

    /**
     * @type {PressRecord|null} 直前の名前の押下の記録（一覧の行は行の識別子、プロジェクトはプロジェクトの識別子）。名前の押下でない押下・ダブルクリックと見分けた押下で`null`にする。
     * @private
     */
    #lastNamePress = null;

    /**
     * @type {{id: string, kind: 'canvas'|'folder'}|null} ダブルクリックと見分けた一覧の行の押下から、続く`mouseup`まで（そこで欄を出す）。
     * @private
     */
    #pendingNameEdit = null;

    /**
     * @type {{id: string, promise: Promise<*>}|null} 名前のクリックで呼んだ`onOpen`の戻り値（終われば`null`）。ダブルクリックの欄を出すのを開く処理の終わりまで待つために使う。
     * @private
     */
    #openingCanvas = null;

    /**
     * @type {string|null} 自分の開く処理の終わりを待って欄を出す行の識別子（待ちを捨てるときは`null`）。
     * @private
     */
    #waitingNameEditId = null;

    /**
     * @type {boolean} `#canvas-project-name`の`mousedown`でダブルクリックと見分けたとき真。続く1回の`click`を一覧（▾）の開閉に使わないための控え。
     * @private
     */
    #ignoreProjectNameClick = false;

    /**
     * @type {(event: KeyboardEvent) => void} 開いている間だけ`document`のcaptureに登録する`Esc`の受け手（登録・解除に同じ関数を使う）。
     * @private
     */
    #handleDocumentKeyDown = (event) => {
        if (!this.#isProjectMenuOpen || event.defaultPrevented || event.key !== 'Escape' || event.isComposing) {
            return;
        }
        const target = event.target;
        if (target && typeof target.closest === 'function' && target.closest('dialog')) {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        this.#closeProjectMenu();
    };

    /**
     * @type {Map<string, {name: string, kind: string, deletable: boolean, draggable: boolean}>} 直近の`render`で表示した行の識別子→名前・種類・消せるか・移せるか（小窓の文言・初期値・行の押下の通知に使う）。
     * @private
     */
    #rowsById = new Map();

    /**
     * @type {Set<string>} うすく見せている行（`dragging`）の識別子の控え。`render`で行を作り直したときも当て直す。
     * @private
     */
    #draggedIds = new Set();

    /**
     * @type {Map<string, HTMLElement>} 直近の`render`で作った行の識別子→行の要素（`dragging`・`drop-target`を当て直す先）。
     * @private
     */
    #rowElements = new Map();

    /**
     * @type {string|null} 落とし先として目立たせている行（`drop-target`）の識別子の控え。`render`で行を作り直したときも当て直す。
     * @private
     */
    #dropTargetId = null;

    /**
     * ルート要素内の`#canvas-list`・`#canvas-notice`・`#canvas-open-file-input`・`#canvas-import-file-input`・`#canvas-underlay-file-input`・`#canvas-file-notice`・
     * `#canvas-tree-notice`・`#canvas-list-add-canvas`・`#canvas-list-add-folder`と、
     * プロジェクトの行（`#canvas-project-bar`・`#canvas-project-name`・`#canvas-project-label`・`#canvas-project-export`・`#canvas-project-delete`）を解決し、
     * プロジェクトの一覧（`#canvas-project-menu`・`#canvas-project-backdrop`）も解決する。
     * 隠したファイルの入力欄の`change`・一覧のクリック・下端の2つのボタンのクリック・プロジェクトの行の📤・🗑のクリック・名前のボタンのクリック（一覧の開閉）・
     * 覆いの`mousedown`・一覧の項目のクリック・一覧の`mouseup`・`mouseleave`・プロジェクトの名前のボタンの`mousedown`（名前のダブルクリックの見分け）を配線する（`Esc`の`document`の購読は一覧を開くときに登録する）。
     * コールバックが関数でなければ`Error`を投げる。要素が1つでも欠ける場合は`console.warn`で報告し、配線しない。
     * @param {HTMLElement|null} rootElement キャンバスパレットのルート要素（`#canvas-list-panel`。右のパネルの列のキャンバスの一覧のパネル）
     * @param {CanvasPaletteActions} actions 操作コールバック群
     * @throws {Error} `onOpen`・`onRename`・`onExportCanvas`・`onExportContainer`・`onDelete`・`onSwitchProject`・`onToggle`・`onRenameNode`・`onDeleteNode`・`countProjectCharacters`・`countProjectSounds`・`describeCanvasUsage`・`onCreateCanvas`・`onCreateProject`・`onCreateFolder`・`onRowPress`・`consumeSuppressedClick`・`onOpenFile`・`onImportFile`・`onUnderlayFile`・`isManageLocked`・`resolveNameEditKey`・`isDoublePress`のいずれかが関数でない場合
     */
    constructor(rootElement, actions) {
        const {
            onOpen, onRename, onExportCanvas, onExportContainer, onDelete, onSwitchProject, onToggle, onRenameNode, onDeleteNode, countProjectCharacters, countProjectSounds, describeCanvasUsage, onCreateCanvas, onCreateProject, onCreateFolder,
            onRowPress, consumeSuppressedClick, onOpenFile, onImportFile, onUnderlayFile, isManageLocked, resolveNameEditKey, isDoublePress
        } = actions || {};
        const callbacks = {
            onOpen, onRename, onExportCanvas, onExportContainer, onDelete, onSwitchProject, onToggle, onRenameNode, onDeleteNode, countProjectCharacters, countProjectSounds, describeCanvasUsage, onCreateCanvas, onCreateProject, onCreateFolder,
            onRowPress, consumeSuppressedClick, onOpenFile, onImportFile, onUnderlayFile, isManageLocked, resolveNameEditKey, isDoublePress
        };
        if (Object.values(callbacks).some((callback) => typeof callback !== 'function')) {
            throw new Error('CanvasPalette: onOpen / onRename / onExportCanvas / onExportContainer / onDelete / onSwitchProject / onToggle / onRenameNode / onDeleteNode / countProjectCharacters / countProjectSounds / describeCanvasUsage / onCreateCanvas / onCreateProject / onCreateFolder / onRowPress / consumeSuppressedClick / onOpenFile / onImportFile / onUnderlayFile / isManageLocked / resolveNameEditKey / isDoublePress には関数を指定してください。');
        }
        this.#actions = callbacks;

        let openFileInput = null;
        let importFileInput = null;
        let underlayFileInput = null;
        if (rootElement) {
            this.#listElement = rootElement.querySelector('#canvas-list');
            this.#noticeElement = rootElement.querySelector('#canvas-notice');
            openFileInput = rootElement.querySelector('#canvas-open-file-input');
            importFileInput = rootElement.querySelector('#canvas-import-file-input');
            underlayFileInput = rootElement.querySelector('#canvas-underlay-file-input');
            this.#fileNoticeElement = rootElement.querySelector('#canvas-file-notice');
            this.#treeNoticeElement = rootElement.querySelector('#canvas-tree-notice');
            this.#addCanvasButton = rootElement.querySelector('#canvas-list-add-canvas');
            this.#addFolderButton = rootElement.querySelector('#canvas-list-add-folder');
            this.#projectBar = rootElement.querySelector('#canvas-project-bar');
            this.#projectNameButton = rootElement.querySelector('#canvas-project-name');
            this.#projectLabel = rootElement.querySelector('#canvas-project-label');
            this.#projectExportButton = rootElement.querySelector('#canvas-project-export');
            this.#projectDeleteButton = rootElement.querySelector('#canvas-project-delete');
            this.#projectMenu = rootElement.querySelector('#canvas-project-menu');
            this.#projectBackdrop = rootElement.querySelector('#canvas-project-backdrop');
        }
        if (!this.#listElement || !this.#noticeElement
            || !openFileInput || !importFileInput || !underlayFileInput || !this.#fileNoticeElement
            || !this.#treeNoticeElement || !this.#addCanvasButton || !this.#addFolderButton
            || !this.#projectBar || !this.#projectNameButton || !this.#projectLabel || !this.#projectExportButton || !this.#projectDeleteButton
            || !this.#projectMenu || !this.#projectBackdrop) {
            console.warn('CanvasPalette: キャンバスパレットの要素（#canvas-list / #canvas-notice / #canvas-open-file-input / #canvas-import-file-input / #canvas-underlay-file-input / #canvas-file-notice / #canvas-tree-notice / #canvas-list-add-canvas / #canvas-list-add-folder / #canvas-project-bar / #canvas-project-name / #canvas-project-label / #canvas-project-export / #canvas-project-delete / #canvas-project-menu / #canvas-project-backdrop）が見つかりません。配線しません。');
            return;
        }

        this.#openFileInput = openFileInput;
        this.#importFileInput = importFileInput;
        this.#underlayFileInput = underlayFileInput;
        this.#bindFileInput(openFileInput, (file) => this.#actions.onOpenFile(file));
        this.#bindFileInput(importFileInput, (file) => this.#actions.onImportFile(file));
        this.#bindFileInput(underlayFileInput, (file) => this.#actions.onUnderlayFile(file));
        this.#listElement.addEventListener('click', (event) => this.#handleListClick(event));
        this.#listElement.addEventListener('mousedown', (event) => this.#handleListMouseDown(event));
        this.#listElement.addEventListener('mouseup', (event) => this.#handleListMouseUp(event));
        this.#listElement.addEventListener('mouseleave', () => {
            this.#pendingNameEdit = null;
        });
        this.#addCanvasButton.addEventListener('click', () => {
            this.#addCanvasButton.blur();
            void this.#actions.onCreateCanvas();
        });
        this.#addFolderButton.addEventListener('click', () => {
            this.#addFolderButton.blur();
            void this.#actions.onCreateFolder();
        });
        this.#projectExportButton.addEventListener('click', () => {
            this.#projectExportButton.blur();
            if (this.#projectInfo) {
                void this.#actions.onExportContainer(this.#projectInfo.id);
            }
        });
        this.#projectDeleteButton.addEventListener('click', () => {
            this.#projectDeleteButton.blur();
            if (this.#projectInfo) {
                this.#requestDelete(this.#projectInfo.id, 'project', this.#projectInfo.name, this.#projectInfo.deletable);
            }
        });
        this.#rootElement = rootElement;
        this.#projectNameButton.addEventListener('mousedown', (event) => this.#handleProjectNameMouseDown(event));
        this.#projectNameButton.addEventListener('click', (event) => {
            this.#projectNameButton.blur();
            if (this.#ignoreProjectNameClick) {
                this.#ignoreProjectNameClick = false;
                // キーボードからのclick（detail === 0）は取りこぼさない（ダブルクリックの続くclickが届かず控えが残った場合に備える）
                if (!(event && event.detail === 0)) {
                    return;
                }
            }
            if (this.#isProjectMenuOpen) {
                this.#closeProjectMenu();
            } else {
                this.#openProjectMenu();
            }
        });
        this.#projectBackdrop.addEventListener('mousedown', (event) => {
            event.preventDefault();
            this.#closeProjectMenu();
            this.#pendingNameEdit = null;
            this.#waitingNameEditId = null;
            const previous = this.#lastNamePress;
            this.#lastNamePress = null;
            if (event.button === 0 && this.#projectInfo) {
                const projectId = this.#projectInfo.id;
                if (this.#actions.isDoublePress(previous, CanvasPalette.#createPressRecord(projectId, event))) {
                    this.#startNameEdit(projectId, 'project');
                }
            }
        });
        this.#projectMenu.addEventListener('click', (event) => this.#handleProjectMenuClick(event));
        this.#isWired = true;
    }

    /**
     * 「開く」のファイル選択の小窓を開く（非表示の`#canvas-open-file-input`の`click()`を同期的に呼ぶだけ）。
     * ブラウザの利用者操作の中で呼ぶこと（メニューの項目の`click`から同期的に呼ばれる）。配線していなければ何もしない。
     * 選ばれたファイルの扱い（`change`・`value`を空に・`blur()`・`onOpenFile`）は`#bindFileInput`の側。
     * @returns {void}
     */
    openFilePicker() {
        if (!this.#isWired) {
            return;
        }
        this.#openFileInput.click();
    }

    /**
     * 「インポート」のファイル選択の小窓を開く（非表示の`#canvas-import-file-input`の`click()`を同期的に呼ぶだけ）。
     * 呼び方・配線していないときの扱い・選ばれたファイルの扱いは`openFilePicker()`と同じ（`onImportFile`へ渡す）。
     * @returns {void}
     */
    openImportPicker() {
        if (!this.#isWired) {
            return;
        }
        this.#importFileInput.click();
    }

    /**
     * 「下絵を読み込む」のファイル選択の小窓を開く（非表示の`#canvas-underlay-file-input`の`click()`を同期的に呼ぶだけ）。
     * 呼び方・配線していないときの扱い・選ばれたファイルの扱いは`openFilePicker()`と同じ（`onUnderlayFile`へ渡す）。
     * @returns {void}
     */
    openUnderlayPicker() {
        if (!this.#isWired) {
            return;
        }
        this.#underlayFileInput.click();
    }

    /**
     * 新しいキャンバスの記録を書けなかったとき、保存しないまま開くかを利用者に確認する（`window.confirm`）。
     * 配線の有無（`#isWired`）によらず動く。
     * @returns {boolean} 保存しないまま開くなら`true`
     */
    confirmOpenUnsaved() {
        return window.confirm('新しいキャンバスを保存できませんでした。保存しないまま開きますか？');
    }

    /**
     * 保存データをすべて消去する前に、2段階で利用者に確認する（`window.confirm`）。
     * 1回目（何が消えるか・先に「開いているプロジェクトをzipで保存する」でプロジェクトごとに書き出すこと）がOKのときだけ2回目（取り消せないこと）を出す。
     * 書き出していないキャンバス・キャラクターがあるとき、1回目の文面の先頭に`buildEraseUnexportedLead(unexported, unexportedCharacters)`の戻り値と空行を足す（文面の組み立ては`buildEraseUnexportedLead`）。
     * 配線の有無（`#isWired`）によらず動く。
     * @param {Array<{ projectName: string, canvasName: string }>} [unexported] 書き出していないキャンバス（`CanvasLibrary.listUnexportedCanvases()`の戻り値。省略・空なら今の文面のまま）
     * @param {Array<{ projectName: string, characterName: string }>} [unexportedCharacters] 書き出していないキャラクター（`CharacterExportMarks.listUnexportedCharacters()`の戻り値。省略・空ならキャンバスの段だけ）
     * @returns {boolean} 2回とも「OK」なら`true`
     */
    confirmEraseSavedData(unexported, unexportedCharacters) {
        const lead = buildEraseUnexportedLead(unexported, unexportedCharacters);
        const message = 'ブラウザに保存しているキャンバス・キャラクター・音・プロジェクト・フォルダ・下絵・覚えている設定をすべて消去します。必要なプロジェクトは、先に「ファイル」→「開いているプロジェクトをzipで保存する」で、プロジェクトごとに書き出してください。音はzipに入りません（元のファイルを残しておいてください）。消去しますか？';
        if (!window.confirm(lead === '' ? message : `${lead}\n\n${message}`)) {
            return false;
        }
        return window.confirm('本当に消去しますか？この操作は取り消せません。');
    }

    /**
     * ドロップで落としたバラのファイルが多いとき、読み込む前に利用者に確認する（`window.confirm`）。
     * 配線の有無（`#isWired`）によらず動く。
     * @param {{ count: number, isImport: boolean }} options `count`＝バラのファイルの数、`isImport`＝`true`なら今のキャンバスへインポート・それ以外は開く
     * @returns {boolean} 「OK」なら`true`
     */
    confirmDropFiles({ count, isImport }) {
        return window.confirm(isImport === true
            ? `${count}個のファイルを今のキャンバスへインポートします。よろしいですか？`
            : `${count}個のファイルを開きます。よろしいですか？`);
    }

    /**
     * 開く（ファイル）で名前がぶつかって［リネーム］が選ばれたとき、新しいキャンバス名を利用者に尋ねる（`window.prompt('キャンバス名を入力してください', 初めの値)`）。
     * 配線の有無（`#isWired`）によらず動く。
     * @param {string|null} initialName 欄の初めの値（ぶつからない名前の案）
     * @returns {string|null} 入力された文字列（加工しない）。欄のキャンセルは`null`
     */
    promptCanvasName(initialName) {
        return window.prompt(CANVAS_NAME_PROMPT, initialName);
    }

    /**
     * 動かしている行のクラス（`dragging`）を書き換える（今までの分は消す）。空なら全部消す。一覧に無い行のidは飛ばす。
     * 控えを持ち、`render`で行を作り直したときも当て直す。
     * @param {string[]} ids 動かしている行（動かす行とその中の行）のid
     * @returns {void}
     */
    setDraggedRows(ids) {
        this.#draggedIds = new Set(ids);
        this.#applyDragClasses();
    }

    /**
     * 落とし先として目立たせる行のクラス（`drop-target`）を切り替える（今までの分は消す）。`null`・一覧に無い行なら消すだけ。
     * 控えを持ち、`render`で行を作り直したときも当て直す。
     * @param {string|null} id 目立たせる行（プロジェクト・フォルダ）のid
     * @returns {void}
     */
    showDropTarget(id) {
        this.#dropTargetId = id ?? null;
        this.#applyDragClasses();
    }

    /**
     * 一覧の箱の位置と寸法を返す（クライアント座標px。自動スクロールの量を求める材料）。
     * @returns {{left: number, right: number, top: number, height: number, scrollTop: number, maxScrollTop: number, rowHeight: number}} 配線されていなければ全て0
     */
    getListArea() {
        if (!this.#isWired) {
            return { left: 0, right: 0, top: 0, height: 0, scrollTop: 0, maxScrollTop: 0, rowHeight: 0 };
        }
        const list = this.#listElement;
        const rect = list.getBoundingClientRect();
        const first = list.firstElementChild;
        return {
            left: rect.left,
            right: rect.right,
            top: rect.top,
            height: list.clientHeight,
            scrollTop: list.scrollTop,
            maxScrollTop: Math.max(0, list.scrollHeight - list.clientHeight),
            rowHeight: first ? first.offsetHeight : 0
        };
    }

    /**
     * 一覧のスクロール位置を設定する。
     * @param {number} top 設定するスクロール位置（px）
     * @returns {void}
     */
    setScrollTop(top) {
        if (!this.#isWired) {
            return;
        }
        this.#listElement.scrollTop = top;
    }

    /**
     * クライアント座標の下にある、一覧の中の行か上のプロジェクトの行（`#canvas-project-bar`）の識別子を返す（`document.elementFromPoint`の要素から求める）。
     * @param {number} clientX クライアントX
     * @param {number} clientY クライアントY
     * @returns {string|null} 行が無い（一覧とプロジェクトの行の外）なら`null`
     */
    findRowIdAt(clientX, clientY) {
        if (!this.#isWired) {
            return null;
        }
        const element = document.elementFromPoint(clientX, clientY);
        const row = element instanceof Element ? element.closest('[data-node-id]') : null;
        if (!row || !(row === this.#projectBar || this.#listElement.contains(row))) {
            return null;
        }
        return row.dataset.nodeId ?? null;
    }

    /**
     * 状態からキャンバスパレットの表示（一覧・行のボタンの押せる/押せない・状態表示）を作り直す。
     * 規則はクラスJSDocの「表示の規則」を参照。配線していない場合は何もしない。
     * @param {CanvasPaletteState} state パレットの表示に必要な状態（`CanvasFileOperations.getState()`の戻り値）
     */
    render(state) {
        if (!this.#isWired || !state) {
            return;
        }
        const isLocked = Boolean(this.#actions.isManageLocked(state));

        const rows = !state.loading && Array.isArray(state.rows) ? state.rows : [];
        const keptRowId = this.#settleNameEdit(state, rows);
        const keptElement = keptRowId === null ? null : (this.#rowElements.get(keptRowId) ?? null);

        this.#rowsById = new Map();
        this.#rowElements = new Map();
        this.#rowNameButtons = new Map();
        if (keptElement) {
            this.#renderRowsKeepingEdit(rows, keptRowId, keptElement, isLocked);
        } else {
            const fragment = document.createDocumentFragment();
            if (state.loading) {
                const loadingElement = document.createElement('div');
                loadingElement.className = 'canvas-list-loading';
                loadingElement.textContent = LOADING_TEXT;
                fragment.appendChild(loadingElement);
            } else {
                for (const row of rows) {
                    const { element, nameButton } = CanvasPalette.#createRow(row, isLocked);
                    this.#registerRow(row, element, nameButton);
                    fragment.appendChild(element);
                }
            }
            this.#listElement.replaceChildren(fragment);
        }
        this.#renderProjectBar(state.project ?? null, isLocked);
        this.#projects = Array.isArray(state.projects) ? state.projects : [];
        this.#isLocked = isLocked;
        if (this.#isProjectMenuOpen) {
            if (this.#projectInfo) {
                this.#renderProjectMenuItems();
            } else {
                this.#closeProjectMenu();
            }
        }
        this.#applyDragClasses();
        this.#addCanvasButton.disabled = isLocked;
        this.#addFolderButton.disabled = isLocked;

        const treeNotice = state.treeNotice;
        const treeMessage = treeNotice != null && Object.hasOwn(TREE_NOTICE_MESSAGES, treeNotice.kind)
            ? TREE_NOTICE_MESSAGES[treeNotice.kind](treeNotice)
            : null;
        this.#treeNoticeElement.textContent = treeMessage ?? '';
        this.#treeNoticeElement.hidden = treeMessage === null;

        const message = state.issue != null && Object.hasOwn(ISSUE_MESSAGES, state.issue)
            ? ISSUE_MESSAGES[state.issue]
            : null;
        this.#noticeElement.textContent = message ?? '';
        this.#noticeElement.hidden = message === null;

        const fileNotice = state.fileNotice;
        const fileMessage = fileNotice != null && Object.hasOwn(FILE_NOTICE_MESSAGES, fileNotice.kind)
            ? FILE_NOTICE_MESSAGES[fileNotice.kind](fileNotice)
            : null;
        this.#fileNoticeElement.textContent = fileMessage ?? '';
        this.#fileNoticeElement.hidden = fileMessage === null;
    }

    /**
     * `render`の初めに、編集中の名前の欄をこの状態で残せるかを決める。残せないときは確定せずに欄を除く（何も呼ばない）。
     * 一覧の行：`loading`が偽で新しい`rows`に同じ識別子があり、その行の要素がまだあれば残す。プロジェクト：`state.project`が同じ識別子なら残す。
     * @param {CanvasPaletteState} state 今回の状態
     * @param {Array<CanvasTreeRow>} rows 今回表示する行（`loading`なら空）
     * @returns {string|null} 要素を動かさずに残す一覧の行の識別子（残すものが無ければ`null`。プロジェクトを残すときも`null`）
     * @private
     */
    #settleNameEdit(state, rows) {
        const editing = this.#nameEdit;
        if (!editing) {
            return null;
        }
        if (editing.kind === 'project') {
            if (!state.project || state.project.id !== editing.id) {
                this.#finishNameEdit(false);
            }
            return null;
        }
        if (!state.loading && rows.some((row) => row.id === editing.id) && this.#rowElements.has(editing.id)) {
            return editing.id;
        }
        this.#finishNameEdit(false);
        return null;
    }

    /**
     * 作った一覧の行を控える（`#rowsById`・`#rowElements`・`#rowNameButtons`）。
     * @param {CanvasTreeRow} row 一覧の1行
     * @param {HTMLElement} element 行の要素
     * @param {HTMLButtonElement} nameButton 行の名前のボタン
     * @private
     */
    #registerRow(row, element, nameButton) {
        this.#rowsById.set(row.id, { name: row.name, kind: row.kind, deletable: Boolean(row.deletable), draggable: row.draggable === true });
        this.#rowElements.set(row.id, element);
        this.#rowNameButtons.set(row.id, nameButton);
    }

    /**
     * 名前の欄を出している一覧の行の要素をDOMの中で動かさずに、一覧を作り直す（動かすとフォーカスが外れて欄が消えるため）。
     * 編集中の行の要素のほかを除き、新しい行を並びどおり編集中の行の前・後へ入れる。編集中の行の要素は、クラス（`current`）・深さを書き直し、
     * 子は欄のほかを除いて、新しい行と同じ作り方（`#createRowParts`）の子を欄の前（三角・絵・名前のボタン）と後（📤・🗑）へ入れ直す（名前のボタンは`hidden`のまま。控えの`nameElement`を新しい名前のボタンに替える）。
     * @param {Array<CanvasTreeRow>} rows 新しい行（編集中の行を含む）
     * @param {string} keptRowId 編集中の行の識別子
     * @param {HTMLElement} keptElement 編集中の行の要素（動かさない）
     * @param {boolean} isLocked 注入の`isManageLocked`の結果
     * @private
     */
    #renderRowsKeepingEdit(rows, keptRowId, keptElement, isLocked) {
        for (const child of Array.from(this.#listElement.children)) {
            if (child !== keptElement) {
                child.remove();
            }
        }
        const beforeNodes = [];
        const afterNodes = [];
        let passedKept = false;
        for (const row of rows) {
            if (row.id === keptRowId) {
                passedKept = true;
                const parts = CanvasPalette.#createRowParts(row, isLocked);
                CanvasPalette.#applyRowAttributes(keptElement, row);
                const { input } = this.#nameEdit;
                for (const child of Array.from(keptElement.children)) {
                    if (child !== input) {
                        child.remove();
                    }
                }
                parts.nameButton.hidden = true;
                input.before(...parts.before);
                input.after(...parts.after);
                this.#nameEdit.nameElement = parts.nameButton;
                this.#registerRow(row, keptElement, parts.nameButton);
                continue;
            }
            const { element, nameButton } = CanvasPalette.#createRow(row, isLocked);
            this.#registerRow(row, element, nameButton);
            (passedKept ? afterNodes : beforeNodes).push(element);
        }
        keptElement.before(...beforeNodes);
        keptElement.after(...afterNodes);
    }

    /**
     * 上のプロジェクトの行を書く（名前は`textContent`と`title`だけ。`project`が`null`なら名前を空にし、`data-node-id`を消して3つのボタンを押せなくする）。
     * @param {{id: string, name: string, deletable: boolean}|null} project 開いているプロジェクト（読み込み中は`null`）
     * @param {boolean} isLocked 注入の`isManageLocked`の結果（📤・🗑を押せない状態にするか）
     * @private
     */
    #renderProjectBar(project, isLocked) {
        this.#projectInfo = project ? { id: project.id, name: project.name, deletable: Boolean(project.deletable) } : null;
        const name = project ? project.name : '';
        this.#projectLabel.textContent = name;
        this.#projectNameButton.title = name;
        if (project) {
            this.#projectBar.dataset.nodeId = project.id;
        } else {
            delete this.#projectBar.dataset.nodeId;
        }
        this.#projectNameButton.disabled = !project;
        this.#projectExportButton.disabled = isLocked || !project;
        this.#projectDeleteButton.disabled = isLocked || !project || !project.deletable;
    }

    /**
     * プロジェクトの一覧を開く（項目を作り、`#canvas-project-bar`の位置から`top`・`left`・`minWidth`を書き、一覧と覆いを出し、`Esc`の購読を登録する）。
     * 開いているプロジェクトが無い（読み込み中）・すでに開いているときは何もしない。
     * @private
     */
    #openProjectMenu() {
        if (!this.#projectInfo || this.#isProjectMenuOpen) {
            return;
        }
        this.#isProjectMenuOpen = true;
        this.#renderProjectMenuItems();
        const rect = this.#projectBar.getBoundingClientRect();
        this.#projectMenu.style.top = `${rect.bottom}px`;
        this.#projectMenu.style.left = `${rect.left}px`;
        this.#projectMenu.style.minWidth = `${rect.width}px`;
        this.#projectMenu.hidden = false;
        this.#projectBackdrop.hidden = false;
        this.#rootElement.classList.toggle('is-project-menu-open', true);
        this.#projectNameButton.setAttribute('aria-expanded', 'true');
        document.addEventListener('keydown', this.#handleDocumentKeyDown, true);
    }

    /**
     * プロジェクトの一覧を閉じる（一覧の中にフォーカスがあれば`blur()`し、`Esc`の購読を外す）。閉じているときは何もしない。
     * @private
     */
    #closeProjectMenu() {
        if (!this.#isProjectMenuOpen) {
            return;
        }
        this.#isProjectMenuOpen = false;
        const active = document.activeElement;
        if (active && typeof active.blur === 'function' && this.#projectMenu.contains(active)) {
            active.blur();
        }
        this.#projectMenu.hidden = true;
        this.#projectBackdrop.hidden = true;
        this.#rootElement.classList.toggle('is-project-menu-open', false);
        this.#projectNameButton.setAttribute('aria-expanded', 'false');
        document.removeEventListener('keydown', this.#handleDocumentKeyDown, true);
    }

    /**
     * プロジェクトの一覧の項目を、直近の`render`の`state.projects`から作り直す（名前は`textContent`のみ）。
     * 開いているもの（`isOpen`）に✓を付け、ロック中は開いているもの以外を`disabled`にする。
     * 最後に区切り（`.menu-separator`）と「プロジェクト新規作成」（`data-action="create-project"`。✓の欄は空。ロック中は`disabled`）を足す。
     * @private
     */
    #renderProjectMenuItems() {
        const items = this.#projects.map((project) => {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'menu-item';
            item.dataset.projectId = project.id;
            item.disabled = this.#isLocked && !project.isOpen;
            const check = document.createElement('span');
            check.className = 'menu-item-check';
            check.textContent = project.isOpen ? '✓' : '';
            const label = document.createElement('span');
            label.className = 'menu-item-label';
            label.textContent = project.name;
            item.append(check, label);
            return item;
        });
        const separator = document.createElement('div');
        separator.className = 'menu-separator';
        const createItem = document.createElement('button');
        createItem.type = 'button';
        createItem.className = 'menu-item';
        createItem.dataset.action = 'create-project';
        createItem.disabled = this.#isLocked;
        const createCheck = document.createElement('span');
        createCheck.className = 'menu-item-check';
        const createLabel = document.createElement('span');
        createLabel.className = 'menu-item-label';
        createLabel.textContent = 'プロジェクト新規作成';
        createItem.append(createCheck, createLabel);
        this.#projectMenu.replaceChildren(...items, separator, createItem);
    }

    /**
     * プロジェクトの一覧のクリックのイベント委譲。`disabled`の項目は無視する。開いているプロジェクトなら閉じるだけ、ほかなら閉じてから`onSwitchProject(id)`を呼ぶ。
     * 「プロジェクト新規作成」（`button[data-action="create-project"]`）なら閉じてから`onCreateProject()`を呼ぶ（`disabled`なら何もせず閉じない）。
     * @param {MouseEvent} event 一覧で発生したclickイベント
     * @private
     */
    #handleProjectMenuClick(event) {
        const target = event.target instanceof Element ? event.target : null;
        const createItem = target ? target.closest('button[data-action="create-project"]') : null;
        if (createItem) {
            if (!createItem.disabled) {
                this.#closeProjectMenu();
                void this.#actions.onCreateProject();
            }
            return;
        }
        const item = target ? target.closest('button[data-project-id]') : null;
        if (!item || item.disabled) {
            return;
        }
        const id = item.dataset.projectId;
        if (typeof id !== 'string' || id === '') {
            return;
        }
        const isOpenProject = this.#projectInfo !== null && this.#projectInfo.id === id;
        this.#closeProjectMenu();
        if (!isOpenProject) {
            void this.#actions.onSwitchProject(id);
        }
    }

    /**
     * 一覧の1行を作る（フォルダ＝三角・絵・名前・📤・🗑、キャンバス＝名前・📤・🗑。一覧の行にプロジェクトは来ない）。名前は`textContent`と`title`で設定する。
     * 三角と、フォルダの名前のボタン（`'toggle'`）は`isLocked`によらず押せる。
     * @param {CanvasTreeRow} row 一覧の1行
     * @param {boolean} isLocked 開く・📤・🗑を押せない状態にするか
     * 行の要素と子の並びの作り方は`#applyRowAttributes`・`#createRowParts`の1か所（名前の欄を出している行の作り直しも同じものを使う）。
     * @returns {{element: HTMLElement, nameButton: HTMLButtonElement}} 行の要素（`.canvas-row`。開いているキャンバスなら`.current`。`data-node-id`・`data-node-kind`・`--canvas-row-depth`を持つ）と、その中の名前のボタン
     * @private
     */
    static #createRow(row, isLocked) {
        const element = document.createElement('div');
        element.className = 'canvas-row';
        element.dataset.nodeId = row.id;
        element.dataset.nodeKind = row.kind;
        CanvasPalette.#applyRowAttributes(element, row);
        const parts = CanvasPalette.#createRowParts(row, isLocked);
        element.append(...parts.before, ...parts.after);
        return { element, nameButton: parts.nameButton };
    }

    /**
     * 行の要素のクラス（`current`）と深さ（`--canvas-row-depth`）を書く（新しい行も、名前の欄を出している行の書き直しも同じ）。
     * @param {HTMLElement} element 行の要素
     * @param {CanvasTreeRow} row 一覧の1行
     * @private
     */
    static #applyRowAttributes(element, row) {
        element.classList.toggle('current', Boolean(row.isOpen));
        element.style.setProperty('--canvas-row-depth', String(row.depth));
    }

    /**
     * 行の子の並びを作る（フォルダ＝三角・絵・名前・📤・🗑、キャンバス＝名前・📤・🗑）。名前の欄は名前のボタンの直後に入るので、名前のボタンまでを`before`、📤・🗑を`after`に分けて返す。
     * @param {CanvasTreeRow} row 一覧の1行
     * @param {boolean} isLocked 開く・📤・🗑を押せない状態にするか
     * @returns {{before: HTMLElement[], nameButton: HTMLButtonElement, after: HTMLButtonElement[]}} 名前のボタンまでの子（名前のボタンを最後に含む）・名前のボタン・名前のボタンの後の子
     * @private
     */
    static #createRowParts(row, isLocked) {
        const before = [];
        const isContainer = row.kind === 'folder';
        if (isContainer) {
            const toggleButton = CanvasPalette.#createButtonElement(
                'canvas-row-toggle', 'toggle', row.collapsed ? '▸' : '▾', row.collapsed ? '開く' : '閉じる', false
            );
            toggleButton.classList.toggle('is-empty', Boolean(row.isEmpty));
            toggleButton.classList.toggle('is-collapsed', Boolean(row.collapsed));
            const icon = document.createElement('span');
            icon.className = 'item-row-folder-icon';
            before.push(toggleButton, icon);
        }
        // 書き出していない変更の印（キャンバスの行だけ）：表示の文字の頭に`*`を足し（長い名前が「…」で省略されても`*`が隠れない）、クラス`is-unexported`を付ける（`title`・名前の欄の初めの値は名前のまま）
        const isMarked = !isContainer && Boolean(row.unexported);
        const nameButton = isContainer
            ? CanvasPalette.#createButtonElement('tool-btn canvas-row-open', 'toggle', row.name, row.name, false)
            : CanvasPalette.#createButtonElement(
                isMarked ? 'tool-btn canvas-row-open is-unexported' : 'tool-btn canvas-row-open', 'open', isMarked ? `*${row.name}` : row.name, row.name, isLocked
            );
        before.push(nameButton);
        const exportButton = CanvasPalette.#createButtonElement(
            'tool-btn canvas-row-btn canvas-row-export', 'export', '📤', isContainer ? 'zipで書き出す' : 'JS（.js）で書き出す', isLocked
        );
        const deleteButton = CanvasPalette.#createButtonElement('tool-btn canvas-row-btn canvas-row-delete', 'delete', '🗑', '削除', isLocked || !row.deletable);
        return { before, nameButton, after: [exportButton, deleteButton] };
    }

    /**
     * 一覧の行に置くボタンを作る。
     * @param {string} className 付けるクラス（空白区切り）
     * @param {'open'|'toggle'|'export'|'delete'} action `data-action`に設定する操作の種類
     * @param {string} text ボタンの表示文字列（`textContent`で設定）
     * @param {string} title ボタンの`title`
     * @param {boolean} isDisabled 押せない状態にするか
     * @returns {HTMLButtonElement}
     * @private
     */
    static #createButtonElement(className, action, text, title, isDisabled) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = className;
        button.dataset.action = action;
        button.textContent = text;
        button.title = title;
        button.disabled = isDisabled;
        return button;
    }

    /**
     * 非表示の`input type="file"`の`change`を配線する。
     * `input`の`change`でファイルを取り出し、`input.value`を空にし（同じファイルを続けて選んでも毎回`change`が起きるように。
     * `File`はリセット後も有効）、`input.blur()`ののち、ファイルがあれば`onFile(file)`を呼ぶ（戻り値は待たない）。
     * キャンセルでは`change`が起きないため何も呼ばない。
     * @param {HTMLInputElement} input 非表示の`input type="file"`
     * @param {(file: File) => *} onFile 選ばれたファイルを渡すコールバック
     * @private
     */
    #bindFileInput(input, onFile) {
        input.addEventListener('change', () => {
            const file = input.files?.[0] ?? null;
            input.value = '';
            input.blur();
            if (file) {
                void onFile(file);
            }
        });
    }

    /**
     * 控えた`dragging`・`drop-target`を、今の行へ当て直す（今までの分は消してから）。一覧に無い行のidは飛ばす。
     * 上のプロジェクトの行には`drop-target`だけを当てる（`data-node-id`が落とし先のidと同じとき）。
     * @private
     */
    #applyDragClasses() {
        if (!this.#isWired) {
            return;
        }
        for (const [id, element] of this.#rowElements) {
            element.classList.toggle('dragging', this.#draggedIds.has(id));
            element.classList.toggle('drop-target', id === this.#dropTargetId);
        }
        const projectId = this.#projectBar.dataset.nodeId;
        this.#projectBar.classList.toggle('drop-target', typeof projectId === 'string' && projectId === this.#dropTargetId);
    }

    /**
     * 名前の押下の記録を作る（`id`・`event.timeStamp`・クライアント座標）。
     * @param {string} id 押した物の識別子
     * @param {MouseEvent} event `mousedown`イベント
     * @returns {PressRecord}
     * @private
     */
    static #createPressRecord(id, event) {
        return { id, time: event.timeStamp, x: event.clientX, y: event.clientY };
    }

    /**
     * 一覧の`mousedown`のイベント委譲。順は(1)名前の欄を出す予約・待ちを捨てる、(2)欄の中・📤・🗑の上・行の外なら直前の名前の押下を捨てて終わる、
     * (3)名前の押下なら注入の`isDoublePress`で直前と比べ、真ならダブルクリックの2回目として`preventDefault()`・予約（`#pendingNameEdit`）をして終わる（`onRowPress`を呼ばない）、偽なら今の押下を控える
     * （名前の押下でなければ直前の押下を捨てる）、(4)`draggable`の行なら`onRowPress(id, event)`（`preventDefault()`しない）。
     * 名前の押下の定義はクラスJSDocの「名前のダブルクリック」。
     * @param {MouseEvent} event 一覧で発生したmousedownイベント
     * @private
     */
    #handleListMouseDown(event) {
        this.#pendingNameEdit = null;
        this.#waitingNameEditId = null;
        const target = event.target instanceof Element ? event.target : null;
        if (!target) {
            this.#lastNamePress = null;
            return;
        }
        const actionButton = target.closest('button[data-action]');
        const action = actionButton ? actionButton.dataset.action : undefined;
        if (target.closest('.canvas-row-name-input') || action === 'export' || action === 'delete') {
            this.#lastNamePress = null;
            return;
        }
        const row = target.closest('[data-node-id]');
        const id = row ? row.dataset.nodeId : undefined;
        if (typeof id !== 'string' || id === '' || !this.#listElement.contains(row)) {
            this.#lastNamePress = null;
            return;
        }
        const info = this.#rowsById.get(id);
        const nameButton = this.#rowNameButtons.get(id);
        const isNamePress = event.button === 0 && info !== undefined && nameButton !== undefined
            && (actionButton ? actionButton === nameButton : (target === row && nameButton.disabled === true));
        if (isNamePress) {
            const press = CanvasPalette.#createPressRecord(id, event);
            if (this.#actions.isDoublePress(this.#lastNamePress, press)) {
                event.preventDefault();
                this.#lastNamePress = null;
                this.#pendingNameEdit = { id, kind: info.kind === 'folder' ? 'folder' : 'canvas' };
                return;
            }
            this.#lastNamePress = press;
        } else {
            this.#lastNamePress = null;
        }
        if (info?.draggable !== true) {
            return;
        }
        void this.#actions.onRowPress(id, event);
    }

    /**
     * 一覧の`mouseup`のイベント委譲。ダブルクリックと見分けた押下の予約（`#pendingNameEdit`）があれば取り出して消し、左ボタンで対象を含む行の識別子が同じときだけ名前の欄を出す。
     * キャンバスで、1回目のクリックで呼んだ開く処理（`#openingCanvas`）がまだ終わっていなければ、その終わり（成功・失敗・`false`のどれでも）を待ってから出す
     * （待つ間に別の押下があれば`#waitingNameEditId`が替わり、待ちは捨てられる）。予約が無ければ何もしない。
     * @param {MouseEvent} event 一覧で発生したmouseupイベント
     * @private
     */
    #handleListMouseUp(event) {
        const pending = this.#pendingNameEdit;
        if (!pending) {
            return;
        }
        this.#pendingNameEdit = null;
        if (event.button !== 0) {
            return;
        }
        const target = event.target instanceof Element ? event.target : null;
        const row = target ? target.closest('[data-node-id]') : null;
        if (!row || !this.#listElement.contains(row) || row.dataset.nodeId !== pending.id) {
            return;
        }
        const opening = this.#openingCanvas;
        if (pending.kind === 'canvas' && opening && opening.id === pending.id) {
            this.#waitingNameEditId = pending.id;
            const resume = () => {
                if (this.#waitingNameEditId === pending.id) {
                    this.#waitingNameEditId = null;
                    this.#startNameEdit(pending.id, 'canvas');
                }
            };
            opening.promise.then(resume, resume);
            return;
        }
        this.#startNameEdit(pending.id, pending.kind);
    }

    /**
     * 上のプロジェクトの名前のボタンの`mousedown`。まず`#ignoreProjectNameClick`・予約・待ちを捨て、左ボタンで`#projectInfo`があれば押下の記録を作って直前の名前の押下と注入の`isDoublePress`で比べる。
     * 真（一覧が開いていなかったときの2回目）なら`preventDefault()`・直前の押下を捨てる・`#ignoreProjectNameClick = true`（続く`click`で一覧を開かない）・一覧を閉じて名前の欄を出す
     * （ロック中で欄が出なくても控えは真にする）。偽なら今の押下を控える（`click`は今どおり一覧を開く）。
     * @param {MouseEvent} event 名前のボタンで発生したmousedownイベント
     * @private
     */
    #handleProjectNameMouseDown(event) {
        this.#ignoreProjectNameClick = false;
        this.#pendingNameEdit = null;
        this.#waitingNameEditId = null;
        if (event.button !== 0 || !this.#projectInfo) {
            this.#lastNamePress = null;
            return;
        }
        const projectId = this.#projectInfo.id;
        const press = CanvasPalette.#createPressRecord(projectId, event);
        if (this.#actions.isDoublePress(this.#lastNamePress, press)) {
            event.preventDefault();
            this.#lastNamePress = null;
            this.#ignoreProjectNameClick = true;
            this.#closeProjectMenu();
            this.#startNameEdit(projectId, 'project');
            return;
        }
        this.#lastNamePress = press;
    }

    /**
     * 一覧のクリックのイベント委譲。最初に`consumeSuppressedClick()`が真（行のドラッグの直後）なら何もしない。押されたボタンの`data-action`と行の`data-node-id`から操作を決め、
     * 押されたボタンのフォーカスを外してから処理する。`'open'`は`onOpen(id)`を呼び、その戻り値を`#openingCanvas`に控える（名前のダブルクリックの待ち用）。📤はキャンバスの行なら`onExportCanvas(id)`・フォルダの行なら`onExportContainer(id)`（戻り値は待たない）を呼び、🗑は小窓で確定した場合のみコールバックを呼ぶ（共通の`#requestDelete`）。
     * @param {MouseEvent} event 一覧で発生したclickイベント
     * @private
     */
    #handleListClick(event) {
        if (this.#actions.consumeSuppressedClick()) {
            return;
        }
        const target = event.target instanceof Element ? event.target : null;
        const button = target ? target.closest('button[data-action]') : null;
        if (!button || !this.#listElement.contains(button) || button.disabled) {
            return;
        }
        const row = button.closest('[data-node-id]');
        const id = row ? row.dataset.nodeId : undefined;
        if (typeof id !== 'string' || id === '') {
            return;
        }
        button.blur();

        const info = this.#rowsById.get(id);
        const name = info?.name ?? '';
        const kind = info?.kind ?? 'canvas';
        switch (button.dataset.action) {
            case 'open': {
                // 戻り値は、名前のダブルクリックの2回目で欄を出すのを開く処理の終わりまで待つためだけに控える
                const promise = Promise.resolve(this.#actions.onOpen(id));
                this.#openingCanvas = { id, promise };
                const clear = () => {
                    if (this.#openingCanvas && this.#openingCanvas.promise === promise) {
                        this.#openingCanvas = null;
                    }
                };
                promise.then(clear, clear);
                break;
            }
            case 'toggle':
                void this.#actions.onToggle(id);
                break;
            case 'export':
                if (kind === 'folder') {
                    void this.#actions.onExportContainer(id);
                } else {
                    void this.#actions.onExportCanvas(id);
                }
                break;
            case 'delete':
                this.#requestDelete(id, kind, name, Boolean(info?.deletable));
                break;
            default:
                break;
        }
    }

    /**
     * 行の中の名前の欄を出す。配線していない・直近の`render`のロック（`#isLocked`）が真・対象が無い（一覧の行は`#rowsById`・`#rowNameButtons`に無い、
     * プロジェクトは`#projectInfo`が無いか識別子が違う）ときは何もしない。編集中の欄があれば先に確定する。
     * 欄は`input type="text"`（`spellcheck`・`autocomplete`を切り、`maxlength`は付けない。長さは`CanvasLibrary`の受理の決まり）で、
     * 名前のボタンを`hidden`にしてその直後に入れ、`focus()`・`select()`する。キーと`blur`の扱いはクラスJSDocの「名前の変更」。
     * @param {string} id 対象の識別子（一覧の行の識別子か、プロジェクトの識別子）
     * @param {'project'|'folder'|'canvas'} kind 対象の種類
     * @private
     */
    #startNameEdit(id, kind) {
        if (!this.#isWired || this.#isLocked) {
            return;
        }
        let name;
        let nameElement;
        if (kind === 'project') {
            if (!this.#projectInfo || this.#projectInfo.id !== id) {
                return;
            }
            name = this.#projectInfo.name;
            nameElement = this.#projectNameButton;
        } else {
            const info = this.#rowsById.get(id);
            const button = this.#rowNameButtons.get(id);
            if (!info || !button) {
                return;
            }
            name = info.name;
            nameElement = button;
        }
        this.#finishNameEdit(true);

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'canvas-row-name-input';
        input.spellcheck = false;
        input.autocomplete = 'off';
        input.value = name;
        input.addEventListener('keydown', (event) => {
            const action = this.#actions.resolveNameEditKey(event.key, event.isComposing);
            if (action !== 'commit' && action !== 'cancel') {
                return;
            }
            // 欄を除くとフォーカスが外れ、同じkeydownがdocumentへ届いた時点でテキスト入力中でなくなり、Escが取りやめを起こしてしまうため、伝播を止める
            event.preventDefault();
            event.stopPropagation();
            this.#finishNameEdit(action === 'commit');
        });
        input.addEventListener('blur', () => {
            if (this.#nameEdit && this.#nameEdit.input === input) {
                this.#finishNameEdit(true);
            }
        });
        nameElement.hidden = true;
        nameElement.after(input);
        this.#nameEdit = { id, kind, input, nameElement };
        input.focus();
        input.select();
    }

    /**
     * 名前の欄の唯一の出口。控えを先に`null`にし（欄を除いたときの`blur`で二重に確定しない）、欄の`value`を取ってから欄を除き、名前のボタンの`hidden`を外す。
     * 確定なら未加工の文字列を、キャンバスは`onRename(id, text)`、フォルダ・プロジェクトは`onRenameNode(id, text)`へ渡す（戻り値は待たない）。取りやめでは何も呼ばない。
     * 編集中でなければ何もしない。
     * @param {boolean} shouldCommit 真なら欄の文字列でコールバックを呼ぶ
     * @private
     */
    #finishNameEdit(shouldCommit) {
        const editing = this.#nameEdit;
        if (!editing) {
            return;
        }
        this.#nameEdit = null;
        const text = editing.input.value;
        editing.input.remove();
        editing.nameElement.hidden = false;
        if (shouldCommit) {
            void (editing.kind === 'canvas' ? this.#actions.onRename(editing.id, text) : this.#actions.onRenameNode(editing.id, text));
        }
    }

    /**
     * 削除の確認の小窓（`window.confirm`）を出し、「OK」のときだけ削除のコールバックを呼ぶ。
     * 一覧の行の🗑と上のプロジェクトの行の🗑の共通の1か所。キャンバスは`onDelete`、プロジェクト・フォルダは`deletable`のときだけ確認して`onDeleteNode`。
     * キャンバス・フォルダの確認の文には、`describeCanvasUsage(id)`の文（使っていなければ`''`）を「…削除しますか？」の後・「この操作は取り消せません。」の前に入れる（文の組み立て・判定は持たない）。
     * @param {string} id 対象の識別子
     * @param {'project'|'folder'|'canvas'} kind 対象の種類
     * @param {string} name 確認の文言に入れる名前
     * @param {boolean} deletable 消せるか（プロジェクト・フォルダ。偽なら何もしない）
     * @private
     */
    #requestDelete(id, kind, name, deletable) {
        if (kind === 'canvas') {
            const usageNote = this.#actions.describeCanvasUsage(id);
            if (window.confirm(`キャンバス「${name}」を削除しますか？${usageNote}この操作は取り消せません。`)) {
                void this.#actions.onDelete(id);
            }
        } else if (deletable) {
            let contentNote = '';
            if (kind === 'folder') {
                contentNote = this.#actions.describeCanvasUsage(id);
            } else if (kind === 'project') {
                const characterCount = this.#actions.countProjectCharacters(id);
                const soundCount = this.#actions.countProjectSounds(id);
                if (characterCount === null || soundCount === null) {
                    return;
                }
                const notes = [];
                if (characterCount >= 1) {
                    notes.push(`キャラクター ${characterCount}件`);
                }
                if (soundCount >= 1) {
                    notes.push(`音 ${soundCount}件`);
                }
                contentNote = notes.length > 0 ? `${notes.join('・')}も消えます。` : '';
            }
            if (window.confirm(`${kind === 'project' ? 'プロジェクト' : 'フォルダ'}「${name}」を中身ごと削除しますか？${contentNote}この操作は取り消せません。`)) {
                void this.#actions.onDeleteNode(id);
            }
        }
    }
}
