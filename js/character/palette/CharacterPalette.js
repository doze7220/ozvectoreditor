/**
 * 責務：キャラクターパレット（キャラクターエディタの右のパネル`#character-list-panel`。開いているプロジェクトの行とプロジェクトの一覧（▾）・キャラクターの一覧・開く・名前の変更（名前のダブルクリックで出る行の中の名前の欄）・書き出し（📤）・削除・＋キャラクター・書き出していない変更の印・保存の問題と一覧の管理と書き出し・開くの知らせの表示・開く（ファイルを選ぶ欄）・名前の入力）のDOM操作を担う自己完結UI部品。
 * 操作の実行・ロックの判定・名前の欄のキーと2回の押下の判定は、注入されたコールバック・規則の関数へ委譲する。
 */

/**
 * 保存・読み込みの問題（`issue`）ごとの、パネル内の状態表示（`#character-notice`）の文言。
 * `unavailable`は、キャラクターの保存先が開けないときと、ベクターエディタの保存先が開けないとき（`CharacterLibrary`が`issue`を合わせて返す）の両方で同じ文を出す。
 * 対応表はこのファイルにのみ持つ（`CharacterLibrary`は種類のみを返し、文言を知らない）。
 * @type {Readonly<Record<string, string>>}
 */
const ISSUE_MESSAGES = Object.freeze({
    unavailable: 'キャラクターをブラウザに保存できません。キャラクターの作成・名前の変更・削除はできません。',
    writeFailed: '保存に失敗しました。最新の変更は保存されていない可能性があります。'
});

/**
 * 一覧の管理の知らせ（`notice`）の種類ごとの、パネル内の表示（`#character-name-notice`）の文言を作る関数の対応表。
 * 対応表はこのファイルにのみ持つ（`CharacterLibrary`は種類と名前のみを返し、文言を知らない）。
 * @type {Readonly<Record<string, (notice: CharacterNotice) => string>>}
 */
const NOTICE_MESSAGES = Object.freeze({
    characterNameTaken: () => '同じプロジェクトに同じ名前のキャラクターがあります。',
    projectSwitchFailed: () => 'プロジェクトを切り替えられませんでした。',
    savedDataEraseFailed: () => '保存データを消去できませんでした。'
});

/**
 * 書き出しの知らせ（`fileNotice`）の文を作る。空でない並びの文を順に「。」でつなぐ（末尾には付けない）。
 * 並びは`CanvasPalette`の`zipIncomplete`の文と同じ：キャンバス（`canvasNames`）→同じ名前で除いたキャラクター（`blockedCharacters`）→絵が無いパーツ（`missingParts`）。
 * 並びが配列でない・空の文は出さない。どれも出ないときは空文字列。
 * `CanvasPalette`の`zipIncomplete`の文と同じ文を二重に持つ（パレットは何もimportしないため）。文を変えるときは両方を揃えること。
 * @param {FileNotice} notice `kind`が`zipIncomplete`の知らせ
 * @returns {string} 表示用の文
 */
function buildZipIncompleteMessage(notice) {
    const sentences = [];
    if (Array.isArray(notice.canvasNames) && notice.canvasNames.length > 0) {
        sentences.push(`読めなかったため、次のキャンバスはzipに全部を入れられませんでした：${joinNoticeNames(notice.canvasNames)}`);
    }
    const blocked = joinNoticeCharacters(notice.blockedCharacters, 'canvasNames');
    if (blocked !== '') {
        sentences.push(`同じ名前のキャンバスがあるため書き出せません：${blocked}`);
    }
    const missing = joinNoticeCharacters(notice.missingParts, 'partNames');
    if (missing !== '') {
        sentences.push(`絵が無いため、描かれないパーツがあります：${missing}`);
    }
    return sentences.join('。');
}

/**
 * キャラクターだけ・一式の書き出しの知らせ`characterExportIncomplete`の文を作る。絵が無いパーツ（`missingPartNames`）→読めなかったキャンバス（`canvasNames`。一式のみ）の順に「。」でつなぐ。
 * @param {FileNotice} notice `kind`が`characterExportIncomplete`の知らせ
 * @returns {string} 表示用の文
 */
function buildCharacterIncompleteMessage(notice) {
    const sentences = [];
    if (Array.isArray(notice.missingPartNames) && notice.missingPartNames.length > 0) {
        sentences.push(`絵が無いため、描かれないパーツがあります：${joinNoticeNames(notice.missingPartNames)}`);
    }
    if (Array.isArray(notice.canvasNames) && notice.canvasNames.length > 0) {
        sentences.push(`読めなかったため、次のキャンバスはzipに全部を入れられませんでした：${joinNoticeNames(notice.canvasNames)}`);
    }
    return sentences.join('。');
}

/**
 * キャラクターファイルを開いたときの知らせ`characterReadIncomplete`の文を作る。見つからないパーツ（`missingPartNames`）→読めずに捨てたパーツ（`droppedCount`）→読めずに捨てたアンカー（`droppedCharacterAnchorCount`）の順に「。」でつなぐ。
 * 「読み込みませんでした」の文（捨てた物の文）が1つでもあれば、最後に「。」を付ける（見つからないパーツの文だけのときは付けない。今の文字列を変えないため）。どれも無ければ空文字列。
 * @param {FileNotice} notice `kind`が`characterReadIncomplete`の知らせ
 * @returns {string} 表示用の文
 */
function buildCharacterReadIncompleteMessage(notice) {
    const sentences = [];
    let hasDroppedSentence = false;
    if (Array.isArray(notice.missingPartNames) && notice.missingPartNames.length > 0) {
        sentences.push(`見つからないパーツがあります：${joinNoticeNames(notice.missingPartNames)}`);
    }
    if (typeof notice.droppedCount === 'number' && notice.droppedCount > 0) {
        sentences.push(`読めないパーツ（${notice.droppedCount}個）を読み込みませんでした`);
        hasDroppedSentence = true;
    }
    if (typeof notice.droppedCharacterAnchorCount === 'number' && notice.droppedCharacterAnchorCount > 0) {
        sentences.push(`読めないアンカー（${notice.droppedCharacterAnchorCount}個）を読み込みませんでした`);
        hasDroppedSentence = true;
    }
    const message = sentences.join('。');
    return hasDroppedSentence ? `${message}。` : message;
}

/** 書き出しの知らせに並べる名前の上限（超えた分は「ほかn個」にまとめる。`CanvasPalette`のzipの知らせの上限と同じ値にすること）。 */
const NOTICE_NAME_LIMIT = 5;

/**
 * 書き出しの知らせに出す名前の並びを作る。名前を「、」でつなぎ、`NOTICE_NAME_LIMIT`個を超えるときは先頭の上限個の後ろに「、ほかn個」（n＝残りの数）を続ける。配列でなければ空文字列。
 * @param {unknown} names 名前の並び
 * @returns {string} 表示用の名前の並び
 */
function joinNoticeNames(names) {
    if (!Array.isArray(names)) {
        return '';
    }
    if (names.length <= NOTICE_NAME_LIMIT) {
        return names.join('、');
    }
    return `${names.slice(0, NOTICE_NAME_LIMIT).join('、')}、ほか${names.length - NOTICE_NAME_LIMIT}個`;
}

/**
 * キャラクターごとの名前の並び（`{characterName, <namesKey>}`）を「キャラクター名（名前、…）」の形で「、」でつなぐ。名前の並び・キャラクターの並びとも`NOTICE_NAME_LIMIT`個まで。配列でない・空なら空文字列。
 * @param {unknown} entries `notice.blockedCharacters`・`notice.missingParts`
 * @param {'canvasNames'|'partNames'} namesKey 名前の並びのキー
 * @returns {string} 表示用の並び
 */
function joinNoticeCharacters(entries, namesKey) {
    if (!Array.isArray(entries) || entries.length === 0) {
        return '';
    }
    return joinNoticeNames(entries.map((entry) => `${entry.characterName}（${joinNoticeNames(entry[namesKey])}）`));
}

/**
 * 書き出しの知らせ（`fileNotice`）の種類ごとの、パネル内の表示（`#character-file-notice`）の文言を作る関数の対応表。
 * `zipIncomplete`・`zipExportFailed`と、キャンバスのファイルを開いたときの写し（`readFailed`・`partialRead`）・キャラクターを開けなかった知らせ（`characterVersionUnsupported`・`characterUnavailable`・`characterOpenFailed`）の文は
 * `CanvasPalette`の同じ種類の文と同じ（二重に持つ。文を変えるときは両方を揃えること）。
 * 対応表はこのファイルにのみ持つ（`CharacterFileOperations`は種類と名前の並びのみを返し、文言を知らない）。
 * @type {Readonly<Record<string, (notice: FileNotice) => string>>}
 */
const FILE_NOTICE_MESSAGES = Object.freeze({
    characterReadIncomplete: (notice) => buildCharacterReadIncompleteMessage(notice),
    readFailed: (notice) => `${notice.fileName ?? ''} を読み込めませんでした。本アプリで出力したJS（.js）か確認してください。`,
    partialRead: (notice) => `${notice.fileName ?? ''} の一部の図形（${notice.skippedCount}個）を読み込めませんでした。`,
    characterVersionUnsupported: (notice) => `${notice.fileName ?? ''} は新しい版のキャラクターのファイルのため、読み込めません。エディタを新しくしてください。`,
    characterUnavailable: (notice) => `ブラウザに保存できないため、${notice.fileName ?? ''} のキャラクターを開けません。`,
    characterOpenFailed: (notice) => `${notice.fileName ?? ''} のキャラクターを開けませんでした。`,
    characterExportBlocked: (notice) => `同じ名前のキャンバスがあるため書き出せません：${joinNoticeNames(notice.canvasNames)}`,
    characterExportIncomplete: (notice) => buildCharacterIncompleteMessage(notice),
    characterExportFailed: () => 'キャラクターの書き出しに失敗しました。',
    zipExportFailed: () => 'zipで保存できませんでした。',
    zipIncomplete: (notice) => buildZipIncompleteMessage(notice)
});

/** 読み込み中に一覧の代わりに表示する文言。 */
const LOADING_TEXT = '読み込み中…';

/**
 * 一覧の管理の知らせ。`js/character/edit/CharacterLibrary.js`のtypedef`CharacterNotice`と同じ内容であり、形を変える場合は両方を揃えること。
 * @typedef {Object} CharacterNotice
 * @property {'characterNameTaken'|'projectSwitchFailed'|'savedDataEraseFailed'} kind 知らせの種類
 * @property {string} [name] 文言に入れる名前（`characterNameTaken`のみ。本クラスの今の文言は使わない）
 */

/**
 * 書き出し・開くの知らせ。`js/character/edit/CharacterFileOperations.js`のtypedef`CharacterFileNotice`と同じ内容であり、形を変える場合は両方を揃えること。
 * @typedef {Object} FileNotice
 * @property {'characterExportBlocked'|'characterExportIncomplete'|'characterExportFailed'|'zipIncomplete'|'zipExportFailed'|'characterReadIncomplete'|'readFailed'|'partialRead'|'characterVersionUnsupported'|'characterUnavailable'|'characterOpenFailed'} kind 知らせの種類
 * @property {string} [fileName] 開いたファイルの名前（`characterReadIncomplete`以外の「開く」の知らせ）
 * @property {number} [skippedCount] 読めなかった図形の数（`partialRead`のみ）
 * @property {number} [droppedCount] 読めずに捨てたパーツの数（`characterReadIncomplete`のみ）
 * @property {number} [droppedCharacterAnchorCount] 読めずに捨てたアンカーの数（`characterReadIncomplete`のみ）
 * @property {string[]} [canvasNames] 書き出せない・全部を入れられなかったキャンバスの名前
 * @property {string[]} [missingPartNames] 絵が読めず描かれないパーツの名前（`characterExportIncomplete`）、または見つからないパーツの名前（`characterReadIncomplete`）
 * @property {Array<{characterName: string, canvasNames: string[]}>} [blockedCharacters] 同じ名前のキャンバスがあってzipに入れなかったキャラクター（`zipIncomplete`のみ）
 * @property {Array<{characterName: string, partNames: string[]}>} [missingParts] 入れたキャラクターのうち、絵が読めず描かれないパーツ（`zipIncomplete`のみ）
 */

/**
 * キャラクターの一覧の管理と書き出しの状態（`characterFileOperations.getState()`の合成した状態）。
 * `js/character/edit/CharacterFileOperations.js`のtypedef`CharacterFileOperationsState`の写しであり、形を変える場合は両方を揃えること。
 * 本クラスが直接読むのは`loading`・`canSwitchProject`・`characters`（`unexported`を含む）・`project`・`projects`・`issue`・`notice`・`fileNotice`のみ（`busy`・`canManage`は注入の`isManageLocked`が読む）。
 * @typedef {Object} CharacterPaletteState
 * @property {boolean} loading `CharacterLibrary`か`CanvasLibrary`が読み込み中か
 * @property {boolean} busy `CharacterLibrary`・`CanvasLibrary`の処理中か、ファイル操作（書き出し・読み込み）の処理中か
 * @property {boolean} canManage キャラクターの作成・名前の変更・削除ができるか
 * @property {boolean} canSwitchProject プロジェクトの切り替えを受理できるか（`CharacterLibrary`の受理に加えて、書き出し・読み込みの処理中でないこと。`CharacterFileOperations.switchProject`の受理と同じ条件）
 * @property {string|null} openCharacterId 開いているキャラクターの識別子（本クラスでは使わない。開いている行は`characters`の`isOpen`）
 * @property {string|null} openCharacterName 開いているキャラクターの名前（本クラスでは使わない）
 * @property {Array<{id: string, name: string, isOpen: boolean, unexported: boolean}>} characters 今のプロジェクトのキャラクター（名前順。本クラスはこの順のまま表示する）。`unexported`は書き出していない変更の印
 * @property {{id: string, name: string}|null} project 今のプロジェクト（決まっていなければ`null`）
 * @property {Array<{id: string, name: string}>} projects プロジェクトの一覧
 * @property {null|'unavailable'|'writeFailed'} issue 保存・読み込みの問題（無ければ`null`）
 * @property {CharacterNotice|null} notice 一覧の管理の知らせ（無ければ`null`）
 * @property {FileNotice|null} fileNotice 書き出しの知らせ（無ければ`null`）
 */

/**
 * 名前の押下の記録（ダブルクリックの見分けに使う）。`js/common/core/DoublePressRules.js`のtypedef`PressRecord`と同じ内容であり、形を変える場合は両方を揃えること。
 * @typedef {Object} PressRecord
 * @property {string} id 押した物の識別子（キャラクターの識別子）
 * @property {number} time 押下の`event.timeStamp`（ミリ秒）
 * @property {number} x クライアントX（px）
 * @property {number} y クライアントY（px）
 */

/**
 * キャラクターパレットの操作コールバック群（`CharacterEditorSetup`から注入される）。戻り値（`Promise`）は待たない
 * （例外：`onOpen`の戻り値は、名前のダブルクリックで欄を出すのを自分の開く処理の終わりまで待つためだけに使う）。
 * @typedef {Object} CharacterPaletteActions
 * @property {(id: string) => *} onOpen 一覧の行の名前が押されたとき、そのキャラクターを開く（`CharacterEditorSetup`が`CharacterFileOperations.openCharacter`へ渡す。書き出しの処理中はそこで断り、ほかは`CharacterLibrary.openCharacter`へ渡す）。戻り値（`Promise`）は、名前のダブルクリックの2回目で
 *     名前の欄を出すのをこの開く処理の終わり（成功・失敗・`false`のどれでも）まで待つためだけに使う（ほかでは待たない）
 * @property {(id: string, name: string) => *} onRename 名前の欄で確定した文字列（未加工）を渡す（`CharacterLibrary.renameCharacter`）
 * @property {(id: string) => *} onDelete 削除の確認の小窓で「OK」が押されたとき、そのキャラクターを削除する（`CharacterLibrary.deleteCharacter`）
 * @property {() => *} onCreate 下端の「＋キャラクター」が押されたとき、キャラクターを作る（`CharacterLibrary.createCharacter`。メニューの新規キャラクターと同じ処理）
 * @property {(id: string) => *} onSwitchProject プロジェクトの一覧（▾）で開いているもの以外の項目が押されたとき、そのプロジェクトへ切り替える（`CharacterEditorSetup`が`CharacterFileOperations.switchProject`へ渡す。書き出しの処理中はそこで断り、ほかは`CharacterLibrary.switchProject`へ渡す）
 * @property {(file: File) => *} onOpenFile 「開く」のファイル選択（`#character-open-file-input`）でファイルが選ばれたとき、そのファイルを開く（`CharacterEditorSetup`が`CharacterFileOperations.openFile`へ渡す）。戻り値は待たない
 * @property {(id: string) => *} onExport 行の📤が押されたとき、そのキャラクターをJS（.js）で書き出す（`CharacterFileOperations.exportCharacter`）。戻り値は待たない
 * @property {(state: CharacterPaletteState) => boolean} isManageLocked ＋キャラクター・行の📤・🗑・名前の欄を押せない状態にするかを決める規則
 *     （`CharacterEditorSetup`が`core/MenuItemRules.isCanvasManageLocked`を渡す。メニューの新規キャラクターと同じ関数。名前の欄を出すか（名前のダブルクリックから）も直近の`render`のこの結果で決める）
 * @property {(key: string, isComposing: boolean) => ('commit'|'cancel'|null)} resolveNameEditKey 名前の欄のキーを確定・取りやめ・無関係（`null`）に対応づける規則
 *     （`CharacterEditorSetup`が`core/ItemListRules.resolveNameEditKey`を渡す。判定を2か所に書かない）
 * @property {(previous: (PressRecord|null), current: PressRecord) => boolean} isDoublePress 2回の名前の押下が1回のダブルクリックかを決める規則
 *     （`CharacterEditorSetup`が`core/DoublePressRules.isDoublePress`を渡す。`previous`は直前の名前の押下で、無ければ`null`。判定を本クラスに書かない）
 */

/**
 * 名前の欄を出している間の控え（`#nameEdit`）。
 * @typedef {Object} NameEdit
 * @property {string} id 対象のキャラクターの識別子
 * @property {HTMLInputElement} input 名前の欄
 * @property {HTMLElement} nameElement 欄を出している間`hidden`にしている名前のボタン
 */

/**
 * キャラクターパレット（キャラクターエディタの右のパネルの列のキャラクターのパネル`#character-list-panel`）の自己完結UI部品。importを持たず、
 * `CharacterLibrary`・IndexedDBを参照しない（受け取るのは`render(state)`の状態とコールバックのみ）。
 * `CanvasPalette`の部品化はしない（名前の欄・プロジェクトの一覧の開閉は、あちらのフォルダ・行のドラッグ・欄を出したままの作り直しと絡んでおり、切り出すとベクターエディタの動きを変えかねないため）。
 * 判定の規則（`resolveNameEditKey`・`isDoublePress`・`isManageLocked`）は`CanvasPalette`と同じ物を注入で使い、見た目は同じCSSのクラスを使う。DOMの出し入れだけを写している。
 *
 * ■ 操作
 *   - 一覧（`#character-list`）のクリックは1本のイベント委譲で扱う。行の要素（`.canvas-row`）に`data-node-id`、行内のボタンに`data-action`（`'open'`＝名前のボタン・`'delete'`＝🗑）を持たせる。
 *     行は［名前のボタン］［📤］［🗑］（`data-action`は`'open'`・`'export'`・`'delete'`）。名前は`textContent`と`title`だけで書き、押したボタンは`blur()`する。開いているキャラクターの行に`.current`を付ける。
 *     書き出していない変更の印（`character.unexported`）が真の行は、名前のボタンの文字を`'*' + 名前`にしてクラス`is-unexported`を付ける（`title`・名前の欄の初めの値は名前のまま）。
 *   - 📤：`onExport(id)`（戻り値は待たない）。押せないのは`isManageLocked`が真のとき（🗑と同じ）。📤の上の押下は名前の欄の判定に入れない（🗑と同じ）。
 *   - 🗑：`window.confirm('キャラクター「<名前>」を削除しますか？この操作は取り消せません。')`で「OK」の場合のみ`onDelete(id)`。
 *   - 名前の変更（行の中の名前の欄。`window.prompt`は使わない）：`CanvasPalette`と同じ操作。名前のダブルクリック（`isDoublePress`で見分ける）が`#startNameEdit(id)`を呼ぶ。
 *     配線していない・直近の`render`のロック（`#isLocked`）が真・対象の行が無いときは何もしない。欄は`input type="text"`（`.canvas-row-name-input`。`spellcheck`・`autocomplete`を切り、`maxlength`は付けない）で、
 *     名前のボタンを`hidden`にしてその直後に入れ、`focus()`・`select()`する。キーは注入の`resolveNameEditKey`で決め、確定・取りやめのときは`preventDefault()`・`stopPropagation()`する
 *     （欄を除いた後の`Esc`が`KeyboardShortcuts`の取りやめへ届かないようにするため）。欄の`blur`で確定する。出口は`#finishNameEdit(shouldCommit)`の1つ（確定なら未加工の文字列で`onRename(id, text)`）。
 *   - 名前のダブルクリックで欄を出すときは、ブラウザの`dblclick`を購読せず、一覧の`mousedown`・`mouseup`で見分ける（理由は`CanvasPalette`と同じ。開く処理の間に`render`が行を作り直すため）。
 *     2回目の`mousedown`で`preventDefault()`して予約し、`mouseup`で（行の識別子が同じなら）欄を出す。1回目の`click`で呼んだ`onOpen`の戻り値がまだ終わっていなければ、その終わり（成功・失敗・`false`のどれでも）を待ってから出す
 *     （待つ間に別の押下があれば待ちは捨てる）。一覧の`mouseleave`は予約を捨てる。
 *   - 欄を出している間の`render`は、行を動かさず、欄を閉じるまで一覧の作り直しを延ばす（フォルダとドラッグが無いので、これで足りる）。対象の行が無くなった・`loading`が真なら、確定せずに欄を除いてから作り直す（何も呼ばない）。
 *     延ばした作り直しは、欄を閉じるとき（出口の`#finishNameEdit`）に、最後に受け取った状態で行う。一覧以外（プロジェクトの行・知らせ・＋キャラクター）は延ばさない。
 *   - 下端の「＋キャラクター」（`#character-list-add`）：`click`で`blur()`してから`onCreate()`。
 *   - 「開く」：公開メソッド`openFilePicker()`が非表示の`#character-open-file-input`の`click()`を呼ぶ（メニューの項目から同期的に呼ばれる）。`change`で選ばれたファイルを取り出して`onOpenFile(file)`へ渡す（`CanvasPalette`と同じ）。
 *     名前の入力は公開メソッド`promptCharacterName(initialName)`（`window.prompt`。取りやめは`null`）。判定・手順は持たない。
 *   - 上のプロジェクトの行（`#character-project-bar`。［▾名前］だけ。📤・🗑・名前の欄は無い）：`state.project`から名前（`#character-project-label`の`textContent`と名前のボタンの`title`。`null`なら空）を書く。
 *     名前のボタンは`project`が`null`のときだけ押せない。
 *
 * ■ プロジェクトの一覧（▾。DOMの開閉だけを持つ。切り替えの規則・手順は`CharacterLibrary`。書き出しの処理中に断るのは`CharacterFileOperations`）
 *   - 名前のボタン（`#character-project-name`）の`click`で開閉を反転する。開くとき直近の`render`の`state.projects`から項目（`button.menu-item[data-project-id]`＝`.menu-item-check`（開いているものだけ✓）＋`.menu-item-label`（名前は`textContent`））を作り、
 *     `#character-project-bar`の`getBoundingClientRect()`から`#character-project-menu`の`top`・`left`・`minWidth`を書いて一覧と覆い（`#character-project-backdrop`）の`hidden`を外す。
 *     ルートに`is-project-menu-open`を付ける（CSSが開いている間だけ右のパネルの列の重なりを上げ、覆いが画面全体の押下を受ける）。
 *     項目はプロジェクトだけ（「プロジェクト新規作成」は出さない）。
 *   - 項目を押す：開いているプロジェクトなら閉じるだけ。ほかなら閉じてから`onSwitchProject(id)`（`disabled`の項目は無視）。
 *   - 覆いの`mousedown`は`preventDefault()`して閉じる（押下はキャンバスへ届かない）。
 *   - `Esc`：開いている間だけ`document`のcaptureの`keydown`で受ける（開くときに登録し、閉じるときに外す）。`event.defaultPrevented`・`event.target`が`<dialog>`の中・`event.isComposing`・`Escape`以外は何もしない。
 *     それ以外は`preventDefault()`・`stopPropagation()`して閉じる（`KeyboardShortcuts`の取りやめへ届かない）。
 *   - 開いているもの以外の項目の`disabled`は、`state.canSwitchProject`が偽の間（注入の`onSwitchProject`の先の受理と同じ条件。`CharacterFileOperations.switchProject`が書き出しの処理中に断り、ほかは`CharacterLibrary.switchProject`の受理）。`isManageLocked`は使わない：
 *     `CanvasPalette`は`isManageLocked`で止めているが、それを写すと、キャラクターの保存先だけが開けないとき（`isManageLocked`は真・`canSwitchProject`は真）にプロジェクトを切り替えられなくなるため。
 *     `isManageLocked`で止めるのは、＋キャラクター・📤・🗑・名前の欄。▾は`CanvasPalette`と同じく`project`が`null`のときだけ押せない（開いて見られる）。読み込み中（`state.project`が`null`）は`render`で開いていれば閉じる。開いている間の`render`は項目を作り直す。
 *
 * ■ 表示の規則（`render(state)`）
 *   - `loading`：一覧の代わりに「読み込み中…」を表示する。
 *   - `state.characters`の行を並びのまま作る。名前は`textContent`のみで設定し、`innerHTML`は使わない（利用者の入力した名前をHTMLとして解釈しないため）。
 *   - 注入の`isManageLocked(state)`が真：各行の📤・🗑と＋キャラクターを`disabled`属性で押せない状態にし、名前の欄を出さない。名前のボタン（開く）は`isManageLocked`では止めない（開くかの受理は注入の`onOpen`の先。書き出しの処理中は`CharacterFileOperations`、ほかは`CharacterLibrary`。パレットに判定は足さない）。
 *   - `issue`に応じた文言（`ISSUE_MESSAGES`）を`#character-notice`へ、`notice`に応じた文言（`NOTICE_MESSAGES`）を`#character-name-notice`へ、`fileNotice`に応じた文言（`FILE_NOTICE_MESSAGES`）を`#character-file-notice`へ表示し、`null`（または未知の種類・空の文）なら`hidden`にする。互いに隠さない。
 *   - 案内（`#character-empty-notice`）はキャンバスの領域の中央に出す物で、本クラスの持ち物ではない（`CharacterViewWiring`）。
 *
 * ■ 持たないもの
 *   - パネルの開閉・高さ・`×`は持たない。見出しの折りたたみ・境目は`SidePanelColumn`・`SidePanelWiring`、一覧の高さは`index.html`のCSS。
 */
export class CharacterPalette {
    /**
     * @type {HTMLElement|null} 一覧の表示先（`#character-list`）。見つからなければnull。
     * @private
     */
    #listElement = null;

    /**
     * @type {HTMLElement|null} 保存の問題の表示先（`#character-notice`）。見つからなければnull。
     * @private
     */
    #noticeElement = null;

    /**
     * @type {HTMLElement|null} 一覧の管理の知らせの表示先（`#character-name-notice`）。見つからなければnull。
     * @private
     */
    #nameNoticeElement = null;

    /**
     * @type {HTMLElement|null} 書き出しの知らせの表示先（`#character-file-notice`）。見つからなければnull。
     * @private
     */
    #fileNoticeElement = null;

    /**
     * @type {HTMLButtonElement|null} 下端の「＋キャラクター」（`#character-list-add`）。見つからなければnull。
     * @private
     */
    #addButton = null;

    /**
     * @type {HTMLInputElement|null} 「開く」の非表示の`input type="file"`（`#character-open-file-input`）。見つからなければnull。
     * @private
     */
    #openFileInput = null;

    /**
     * @type {HTMLElement|null} プロジェクトの行（`#character-project-bar`）。見つからなければnull。
     * @private
     */
    #projectBar = null;

    /**
     * @type {HTMLButtonElement|null} プロジェクトの名前のボタン（`#character-project-name`）。見つからなければnull。
     * @private
     */
    #projectNameButton = null;

    /**
     * @type {HTMLElement|null} プロジェクトの名前の表示先（`#character-project-label`。`textContent`だけで設定）。見つからなければnull。
     * @private
     */
    #projectLabel = null;

    /**
     * @type {HTMLElement|null} プロジェクトの一覧（`#character-project-menu`）。見つからなければnull。
     * @private
     */
    #projectMenu = null;

    /**
     * @type {HTMLElement|null} プロジェクトの一覧の覆い（`#character-project-backdrop`）。見つからなければnull。
     * @private
     */
    #projectBackdrop = null;

    /**
     * @type {HTMLElement|null} ルート要素（`#character-list-panel`。開いている間`is-project-menu-open`を付ける先）。
     * @private
     */
    #rootElement = null;

    /**
     * @type {CharacterPaletteActions} 操作コールバック群。
     * @private
     */
    #actions;

    /**
     * @type {boolean} 必要な要素がすべて見つかり配線したか（falseなら`render`は何もしない）。
     * @private
     */
    #isWired = false;

    /**
     * @type {{id: string, name: string}|null} 直近の`render`の`state.project`の控え。
     * @private
     */
    #projectInfo = null;

    /**
     * @type {Array<{id: string, name: string}>} 直近の`render`の`state.projects`の控え（一覧の項目の元）。
     * @private
     */
    #projects = [];

    /**
     * @type {boolean} 直近の`render`の`state.canSwitchProject`（開いているもの以外の項目を押せるか）。
     * @private
     */
    #canSwitchProject = false;

    /**
     * @type {boolean} プロジェクトの一覧を開いているか。
     * @private
     */
    #isProjectMenuOpen = false;

    /**
     * @type {boolean} 直近の`render`の注入の`isManageLocked`の結果（＋キャラクター・📤・🗑・名前の欄を止めるか）。
     * @private
     */
    #isLocked = false;

    /**
     * @type {NameEdit|null} 名前の欄を出している間の控え（出していなければ`null`）。出口は`#finishNameEdit`の1つ。
     * @private
     */
    #nameEdit = null;

    /**
     * @type {CharacterPaletteState|null} 名前の欄を出している間に延ばした一覧の作り直しの、最後の状態（無ければ`null`）。
     * @private
     */
    #deferredState = null;

    /**
     * @type {Map<string, {name: string}>} 直近の`render`で表示した行の識別子→名前（小窓の文言・欄の初めの値に使う）。
     * @private
     */
    #rowsById = new Map();

    /**
     * @type {Map<string, HTMLButtonElement>} 直近の`render`で作った行の識別子→名前のボタン（名前の欄を出すとき隠す先）。
     * @private
     */
    #rowNameButtons = new Map();

    /**
     * @type {PressRecord|null} 直前の名前の押下の記録。名前の押下でない押下・ダブルクリックと見分けた押下で`null`にする。
     * @private
     */
    #lastNamePress = null;

    /**
     * @type {string|null} ダブルクリックと見分けた押下の行の識別子（続く`mouseup`で欄を出す。無ければ`null`）。
     * @private
     */
    #pendingNameEdit = null;

    /**
     * @type {{id: string, promise: Promise<*>}|null} 名前のクリックで呼んだ`onOpen`の戻り値（終われば`null`）。ダブルクリックの欄を出すのを開く処理の終わりまで待つために使う。
     * @private
     */
    #openingCharacter = null;

    /**
     * @type {string|null} 自分の開く処理の終わりを待って欄を出す行の識別子（待ちを捨てるときは`null`）。
     * @private
     */
    #waitingNameEditId = null;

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
     * ルート要素内の`#character-list`・`#character-notice`・`#character-name-notice`・`#character-file-notice`・`#character-list-add`と、
     * プロジェクトの行（`#character-project-bar`・`#character-project-name`・`#character-project-label`）・プロジェクトの一覧（`#character-project-menu`・`#character-project-backdrop`）を解決し、
     * 一覧のクリック・`mousedown`・`mouseup`・`mouseleave`・＋キャラクターのクリック・名前のボタンのクリック（一覧の開閉）・覆いの`mousedown`・一覧の項目のクリックを配線する
     * （`Esc`の`document`の購読は一覧を開くときに登録する）。
     * コールバックが関数でなければ`Error`を投げる。要素が1つでも欠ける場合は`console.warn`で報告し、配線しない。
     * @param {HTMLElement|null} rootElement キャラクターパレットのルート要素（`#character-list-panel`）
     * @param {CharacterPaletteActions} actions 操作コールバック群
     * @throws {Error} `onOpen`・`onRename`・`onDelete`・`onCreate`・`onSwitchProject`・`onOpenFile`・`onExport`・`isManageLocked`・`resolveNameEditKey`・`isDoublePress`のいずれかが関数でない場合
     */
    constructor(rootElement, actions) {
        const { onOpen, onRename, onDelete, onCreate, onSwitchProject, onOpenFile, onExport, isManageLocked, resolveNameEditKey, isDoublePress } = actions || {};
        const callbacks = { onOpen, onRename, onDelete, onCreate, onSwitchProject, onOpenFile, onExport, isManageLocked, resolveNameEditKey, isDoublePress };
        if (Object.values(callbacks).some((callback) => typeof callback !== 'function')) {
            throw new Error('CharacterPalette: onOpen / onRename / onDelete / onCreate / onSwitchProject / onOpenFile / onExport / isManageLocked / resolveNameEditKey / isDoublePress には関数を指定してください。');
        }
        this.#actions = callbacks;

        if (rootElement) {
            this.#listElement = rootElement.querySelector('#character-list');
            this.#noticeElement = rootElement.querySelector('#character-notice');
            this.#nameNoticeElement = rootElement.querySelector('#character-name-notice');
            this.#fileNoticeElement = rootElement.querySelector('#character-file-notice');
            this.#addButton = rootElement.querySelector('#character-list-add');
            this.#openFileInput = rootElement.querySelector('#character-open-file-input');
            this.#projectBar = rootElement.querySelector('#character-project-bar');
            this.#projectNameButton = rootElement.querySelector('#character-project-name');
            this.#projectLabel = rootElement.querySelector('#character-project-label');
            this.#projectMenu = rootElement.querySelector('#character-project-menu');
            this.#projectBackdrop = rootElement.querySelector('#character-project-backdrop');
        }
        if (!this.#listElement || !this.#noticeElement || !this.#nameNoticeElement || !this.#fileNoticeElement || !this.#addButton || !this.#openFileInput
            || !this.#projectBar || !this.#projectNameButton || !this.#projectLabel || !this.#projectMenu || !this.#projectBackdrop) {
            console.warn('CharacterPalette: キャラクターパレットの要素（#character-list / #character-notice / #character-name-notice / #character-file-notice / #character-list-add / #character-open-file-input / #character-project-bar / #character-project-name / #character-project-label / #character-project-menu / #character-project-backdrop）が見つかりません。配線しません。');
            return;
        }

        this.#rootElement = rootElement;
        this.#listElement.addEventListener('click', (event) => this.#handleListClick(event));
        this.#listElement.addEventListener('mousedown', (event) => this.#handleListMouseDown(event));
        this.#listElement.addEventListener('mouseup', (event) => this.#handleListMouseUp(event));
        this.#listElement.addEventListener('mouseleave', () => {
            this.#pendingNameEdit = null;
        });
        this.#addButton.addEventListener('click', () => {
            this.#addButton.blur();
            void this.#actions.onCreate();
        });
        this.#openFileInput.addEventListener('change', () => {
            const input = this.#openFileInput;
            const file = input.files?.[0] ?? null;
            // 同じファイルを続けて選んでも毎回changeが起きるよう空にする（Fileはリセット後も有効。CanvasPaletteと同じ）
            input.value = '';
            input.blur();
            if (file) {
                void this.#actions.onOpenFile(file);
            }
        });
        this.#projectNameButton.addEventListener('click', () => {
            this.#projectNameButton.blur();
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
            this.#lastNamePress = null;
        });
        this.#projectMenu.addEventListener('click', (event) => this.#handleProjectMenuClick(event));
        this.#isWired = true;
    }

    /**
     * 状態からキャラクターパレットの表示（一覧・行のボタンの押せる/押せない・プロジェクトの行・知らせ）を作り直す。
     * 規則はクラスJSDocの「表示の規則」を参照。配線していない場合は何もしない。
     * 名前の欄を出している間は一覧の作り直しだけを延ばす（対象の行が無くなった・`loading`が真なら、欄を除いてから作り直す）。
     * @param {CharacterPaletteState} state パレットの表示に必要な状態（`characterFileOperations.getState()`の合成した状態）
     * @returns {void}
     */
    render(state) {
        if (!this.#isWired || !state) {
            return;
        }
        const isLocked = Boolean(this.#actions.isManageLocked(state));
        const characters = Array.isArray(state.characters) ? state.characters : [];
        const editing = this.#nameEdit;
        if (editing && (state.loading || !characters.some((character) => character.id === editing.id))) {
            this.#finishNameEdit(false);
        }
        this.#isLocked = isLocked;
        if (this.#nameEdit) {
            this.#deferredState = state;
        } else {
            this.#deferredState = null;
            this.#renderList(state, isLocked);
        }

        this.#projectInfo = state.project ? { id: state.project.id, name: state.project.name } : null;
        const projectName = state.project ? state.project.name : '';
        this.#projectLabel.textContent = projectName;
        this.#projectNameButton.title = projectName;
        this.#projectNameButton.disabled = !state.project;
        this.#projects = Array.isArray(state.projects) ? state.projects : [];
        this.#canSwitchProject = state.canSwitchProject === true;
        if (this.#isProjectMenuOpen) {
            if (this.#projectInfo) {
                this.#renderProjectMenuItems();
            } else {
                this.#closeProjectMenu();
            }
        }
        this.#addButton.disabled = isLocked;

        const issueMessage = state.issue != null && Object.hasOwn(ISSUE_MESSAGES, state.issue) ? ISSUE_MESSAGES[state.issue] : null;
        this.#noticeElement.textContent = issueMessage ?? '';
        this.#noticeElement.hidden = issueMessage === null;

        const notice = state.notice;
        const noticeMessage = notice != null && Object.hasOwn(NOTICE_MESSAGES, notice.kind) ? NOTICE_MESSAGES[notice.kind](notice) : null;
        this.#nameNoticeElement.textContent = noticeMessage ?? '';
        this.#nameNoticeElement.hidden = noticeMessage === null;

        const fileNotice = state.fileNotice;
        const fileMessage = fileNotice != null && Object.hasOwn(FILE_NOTICE_MESSAGES, fileNotice.kind) ? FILE_NOTICE_MESSAGES[fileNotice.kind](fileNotice) : '';
        this.#fileNoticeElement.textContent = fileMessage;
        this.#fileNoticeElement.hidden = fileMessage === '';
    }

    /**
     * 「開く」のファイル選択の小窓を開く（非表示の`#character-open-file-input`の`click()`を同期的に呼ぶだけ。`accept`はキャンバスの「開く」と同じ）。
     * ブラウザの利用者操作の中で呼ぶこと（メニューの項目の`click`から同期的に呼ばれる）。配線していなければ何もしない。
     * 選ばれたファイルは`change`で取り出し、`onOpenFile(file)`へ渡す（戻り値は待たない。キャンセルでは何も呼ばない）。
     * @returns {void}
     */
    openFilePicker() {
        if (!this.#isWired) {
            return;
        }
        this.#openFileInput.click();
    }

    /**
     * キャラクターの名前の入力欄（`window.prompt`）を出す。ファイルから開くとき名前がぶつかって［リネーム］を選んだときの新しい名前の入力に使う。
     * @param {string} initialName 欄の初めの値（提案する名前）
     * @returns {string|null} 入力された文字列（未加工）。取りやめなら`null`
     */
    promptCharacterName(initialName) {
        return window.prompt('キャラクター名を入力してください', initialName);
    }

    /**
     * 一覧を作り直す（`loading`なら「読み込み中…」だけ）。行の控え（`#rowsById`・`#rowNameButtons`）も作り直す。
     * @param {CharacterPaletteState} state 今回の状態
     * @param {boolean} isLocked 注入の`isManageLocked`の結果（📤・🗑を押せない状態にするか）
     * @private
     */
    #renderList(state, isLocked) {
        this.#rowsById = new Map();
        this.#rowNameButtons = new Map();
        const fragment = document.createDocumentFragment();
        if (state.loading) {
            const loadingElement = document.createElement('div');
            loadingElement.className = 'canvas-list-loading';
            loadingElement.textContent = LOADING_TEXT;
            fragment.appendChild(loadingElement);
        } else {
            for (const character of Array.isArray(state.characters) ? state.characters : []) {
                const { element, nameButton } = CharacterPalette.#createRow(character, isLocked);
                this.#rowsById.set(character.id, { name: character.name });
                this.#rowNameButtons.set(character.id, nameButton);
                fragment.appendChild(element);
            }
        }
        this.#listElement.replaceChildren(fragment);
    }

    /**
     * 一覧の1行を作る（［名前のボタン］［📤］［🗑］）。名前は`textContent`と`title`で設定する。開いているキャラクターなら`.current`を付ける。
     * 書き出していない変更の印（`unexported`）が真なら、名前のボタンの文字を`'*' + 名前`にして`.is-unexported`を付ける（`title`は名前のまま）。
     * @param {{id: string, name: string, isOpen: boolean, unexported?: boolean}} character 一覧の1行
     * @param {boolean} isLocked 📤・🗑を押せない状態にするか
     * @returns {{element: HTMLElement, nameButton: HTMLButtonElement}} 行の要素（`.canvas-row`。`data-node-id`を持つ）と、その中の名前のボタン
     * @private
     */
    static #createRow(character, isLocked) {
        const element = document.createElement('div');
        element.className = 'canvas-row';
        element.dataset.nodeId = character.id;
        element.classList.toggle('current', Boolean(character.isOpen));
        const isUnexported = character.unexported === true;
        const nameButton = CharacterPalette.#createButtonElement('tool-btn canvas-row-open', 'open', isUnexported ? `*${character.name}` : character.name, character.name, false);
        nameButton.classList.toggle('is-unexported', isUnexported);
        const exportButton = CharacterPalette.#createButtonElement('tool-btn canvas-row-btn canvas-row-export', 'export', '📤', 'JS（.js）で書き出す', isLocked);
        const deleteButton = CharacterPalette.#createButtonElement('tool-btn canvas-row-btn canvas-row-delete', 'delete', '🗑', '削除', isLocked);
        element.append(nameButton, exportButton, deleteButton);
        return { element, nameButton };
    }

    /**
     * 一覧の行に置くボタンを作る。
     * @param {string} className 付けるクラス（空白区切り）
     * @param {'open'|'export'|'delete'} action `data-action`に設定する操作の種類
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
     * プロジェクトの一覧を開く（項目を作り、`#character-project-bar`の位置から`top`・`left`・`minWidth`を書き、一覧と覆いを出し、`Esc`の購読を登録する）。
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
     * 開いているもの（`#projectInfo`と同じ識別子）に✓を付け、`canSwitchProject`が偽の間は開いているもの以外を`disabled`にする。
     * `isManageLocked`は見ない（理由はクラスJSDocの「プロジェクトの一覧」）。
     * @private
     */
    #renderProjectMenuItems() {
        const openId = this.#projectInfo ? this.#projectInfo.id : null;
        const items = this.#projects.map((project) => {
            const isOpen = project.id === openId;
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'menu-item';
            item.dataset.projectId = project.id;
            item.disabled = !this.#canSwitchProject && !isOpen;
            const check = document.createElement('span');
            check.className = 'menu-item-check';
            check.textContent = isOpen ? '✓' : '';
            const label = document.createElement('span');
            label.className = 'menu-item-label';
            label.textContent = project.name;
            item.append(check, label);
            return item;
        });
        this.#projectMenu.replaceChildren(...items);
    }

    /**
     * プロジェクトの一覧のクリックのイベント委譲。`disabled`の項目は無視する。開いているプロジェクトなら閉じるだけ、ほかなら閉じてから`onSwitchProject(id)`を呼ぶ。
     * @param {MouseEvent} event 一覧で発生したclickイベント
     * @private
     */
    #handleProjectMenuClick(event) {
        const target = event.target instanceof Element ? event.target : null;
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
     * 一覧の`mousedown`のイベント委譲。順は(1)名前の欄を出す予約・待ちを捨てる、(2)欄の中・📤・🗑の上・行の外なら直前の名前の押下を捨てて終わる、
     * (3)名前の押下（左ボタンで、対象を含むボタンがその行の名前のボタン、または対象が行の要素そのものでその行の名前のボタンが`disabled`）なら
     * 注入の`isDoublePress`で直前と比べ、真ならダブルクリックの2回目として`preventDefault()`・予約（`#pendingNameEdit`）をして終わる、偽なら今の押下を控える。名前の押下でなければ直前の押下を捨てる。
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
        if (!isNamePress) {
            this.#lastNamePress = null;
            return;
        }
        const press = CharacterPalette.#createPressRecord(id, event);
        if (this.#actions.isDoublePress(this.#lastNamePress, press)) {
            event.preventDefault();
            this.#lastNamePress = null;
            this.#pendingNameEdit = id;
            return;
        }
        this.#lastNamePress = press;
    }

    /**
     * 一覧の`mouseup`のイベント委譲。ダブルクリックと見分けた押下の予約（`#pendingNameEdit`）があれば取り出して消し、左ボタンで対象を含む行の識別子が同じときだけ名前の欄を出す。
     * 1回目のクリックで呼んだ開く処理（`#openingCharacter`）がまだ終わっていなければ、その終わり（成功・失敗・`false`のどれでも）を待ってから出す
     * （待つ間に別の押下があれば`#waitingNameEditId`が替わり、待ちは捨てられる）。予約が無ければ何もしない。
     * @param {MouseEvent} event 一覧で発生したmouseupイベント
     * @private
     */
    #handleListMouseUp(event) {
        const pendingId = this.#pendingNameEdit;
        if (pendingId === null) {
            return;
        }
        this.#pendingNameEdit = null;
        if (event.button !== 0) {
            return;
        }
        const target = event.target instanceof Element ? event.target : null;
        const row = target ? target.closest('[data-node-id]') : null;
        if (!row || !this.#listElement.contains(row) || row.dataset.nodeId !== pendingId) {
            return;
        }
        const opening = this.#openingCharacter;
        if (opening && opening.id === pendingId) {
            this.#waitingNameEditId = pendingId;
            const resume = () => {
                if (this.#waitingNameEditId === pendingId) {
                    this.#waitingNameEditId = null;
                    this.#startNameEdit(pendingId);
                }
            };
            opening.promise.then(resume, resume);
            return;
        }
        this.#startNameEdit(pendingId);
    }

    /**
     * 一覧のクリックのイベント委譲。押されたボタンの`data-action`と行の`data-node-id`から操作を決め、押されたボタンのフォーカスを外してから処理する。
     * `'open'`は`onOpen(id)`を呼び、その戻り値を`#openingCharacter`に控える（名前のダブルクリックの待ち用）。`'export'`は`onExport(id)`を呼ぶ（戻り値は待たない）。`'delete'`は小窓で確定した場合のみ`onDelete(id)`を呼ぶ。
     * @param {MouseEvent} event 一覧で発生したclickイベント
     * @private
     */
    #handleListClick(event) {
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
        const name = this.#rowsById.get(id)?.name ?? '';
        switch (button.dataset.action) {
            case 'open': {
                // 戻り値は、名前のダブルクリックの2回目で欄を出すのを開く処理の終わりまで待つためだけに控える
                const promise = Promise.resolve(this.#actions.onOpen(id));
                this.#openingCharacter = { id, promise };
                const clear = () => {
                    if (this.#openingCharacter && this.#openingCharacter.promise === promise) {
                        this.#openingCharacter = null;
                    }
                };
                promise.then(clear, clear);
                break;
            }
            case 'export':
                void this.#actions.onExport(id);
                break;
            case 'delete':
                if (window.confirm(`キャラクター「${name}」を削除しますか？この操作は取り消せません。`)) {
                    void this.#actions.onDelete(id);
                }
                break;
            default:
                break;
        }
    }

    /**
     * 行の中の名前の欄を出す。配線していない・直近の`render`のロック（`#isLocked`）が真・対象の行が無い（`#rowsById`・`#rowNameButtons`に無い）ときは何もしない。
     * 編集中の欄があれば先に確定する（確定が一覧を作り直して行の要素を取り替えるので、ロックと対象の行は確定の後に取り直す）。欄は`input type="text"`（`spellcheck`・`autocomplete`を切り、`maxlength`は付けない。長さは`CharacterLibrary`の受理の決まり）で、
     * 名前のボタンを`hidden`にしてその直後に入れ、`focus()`・`select()`する。キーと`blur`の扱いはクラスJSDocの「名前の変更」。
     * @param {string} id 対象のキャラクターの識別子
     * @private
     */
    #startNameEdit(id) {
        if (!this.#isWired) {
            return;
        }
        this.#finishNameEdit(true);
        if (this.#isLocked) {
            return;
        }
        const info = this.#rowsById.get(id);
        const nameElement = this.#rowNameButtons.get(id);
        if (!info || !nameElement) {
            return;
        }

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'canvas-row-name-input';
        input.spellcheck = false;
        input.autocomplete = 'off';
        input.value = info.name;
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
        this.#nameEdit = { id, input, nameElement };
        input.focus();
        input.select();
    }

    /**
     * 名前の欄の唯一の出口。控えを先に`null`にし（欄を除いたときの`blur`で二重に確定しない）、欄の`value`を取ってから欄を除き、名前のボタンの`hidden`を外す。
     * 欄を出している間に延ばした一覧の作り直し（`#deferredState`）があれば、ここで最後の状態で行う（確定のコールバックを呼ぶより前）。
     * 確定なら未加工の文字列を`onRename(id, text)`へ渡す（戻り値は待たない）。取りやめでは何も呼ばない。編集中でなければ何もしない。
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
        const deferred = this.#deferredState;
        this.#deferredState = null;
        if (deferred) {
            this.#renderList(deferred, this.#isLocked);
        }
        if (shouldCommit) {
            void this.#actions.onRename(editing.id, text);
        }
    }
}
