/**
 * 責務: エディタのモード（ベクターエディタ・キャラクターエディタ・サウンド）の名前・表示名・一覧の中身と開いている間のキー・覚えた値の読み取り・切り替えの受理・ページのタイトルの規則（状態を持たない）。
 * 状態（今のモード）は EditorModeState、保存先は EditorModeStorage が持つ。DOMには触れない。
 */

/**
 * エディタのモードの値（唯一の定義箇所）。
 *
 * ■ 新しいエディタを足す手順
 *   書き足す所の一覧。細かい決まりは、名前を挙げた先のコメントが持つ（ここへ写さない）。手本はキャラクターエディタ。
 *   `<エディタ>`はフォルダの名前とモードの値、`<Editor>`はその頭を大文字にした名前。
 *   キャンバスを持たないエディタの手本はサウンド（`SoundEditorSetup`の`createSoundEditor`）。「要らない場合」に当たる所は書き足さない。
 *
 *   1. フォルダ
 *      - `js/<エディタ>/`と、その中の要る役割のフォルダだけ（`core/`・`edit/`・`io/`・`palette/`・`shapes/`・`wiring/`。責務は`PROJECT_ARCHITECTURE.md`の1章）。
 *        テストは`test/<エディタ>/`の同じ形。空のフォルダは作らない。ファイル名は`js/`の中で重ならない名前にする（コメントの略記`core/X`が名前で引けるように）。
 *      - `js/common/`へ入れるのは、2つ以上のエディタが実際に使うものだけ。1つしか使わない間はそのエディタのフォルダに置き、
 *        2つ目が使うようになった時点で`js/common/`へ移す（ほかのエディタのフォルダから import しない）。
 *   2. 組み立てのファイルと`js/main.js`
 *      - `js/<エディタ>/<Editor>EditorSetup.js`に`create<Editor>Editor(deps)`を書き、部品の生成・注入・購読を持たせる。
 *        `js/main.js`が1回呼び、エディタの外から使う口を戻り値で返す（手本は`CharacterEditorSetup`の`createCharacterEditor`と`SoundEditorSetup`の`createSoundEditor`）。
 *      - 2段に分けるのは、共通の部品がそのエディタの部品を先に要るなど、1回では順を守れないときだけ（例と理由は`VectorEditorSetup`の先頭のコメント）。
 *      - 呼ぶ位置（同じ通知元・`window`・`document`への登録の順）は、`js/main.js`の`DOMContentLoaded`の直前と各呼び出しの直前のコメント、
 *        ほかの組み立てのファイルの先頭の順の決まり（`VectorEditorSetup`・`CharacterEditorSetup`の「守る順」、`SoundEditorSetup`の「生成の順」）に従い、足した組み立てのファイルの先頭にも順を書く。
 *      - エディタをまたぐつなぎは`js/main.js`だけに置く。ほかのエディタの部品は import せず、`js/main.js`が関数にくるんで`deps`で渡す（例：`switchToVector`）。
 *      - `js/main.js`のエディタごとに呼んでいる所にも足す：`cursorSpriteWiring`の`requestCursorRefresh`（カーソルの当て直し。要らない場合：キャンバスを持たないエディタ）、最後の`start()`（一覧の読み込み）。
 *   3. モードの登録
 *      - 本ファイル：`EDITOR_MODE`に値を足し（`@type`も）、表示名の表`EDITOR_MODE_NAMES`に1件足す（モードの一覧は`EDITOR_MODE`の順に並ぶ。判定・表示名・一覧は値と表から求めるので、関数は直さない）。
 *      - `EditorModeState`：`isCharacter`・`isSound`と同じ形の照会を足す。モードのボタンの一覧（`EditorModeMenu`）と覚えた値の保存（`EditorModeStorage`）は直さない。
 *      - `js/main.js`の`EditorModeWiring`の生成：`canSwitch`（`canSwitchEditorMode`へ渡す`states`・`draggings`の並びに、足すエディタの状態とドラッグ中かを1件ずつ足す）・`leaveHandlers`（離れるときの処理。無ければ空の関数）・`titleSources`（題名の元）。
 *        `leaveHandlers`・`titleSources`は`EDITOR_MODE`の全部の値の分が要る（欠けると起動時に`Error`）。`EditorModeWiring`のコンストラクタのJSDocの、この2つの型にもモードの値を足す。
 *      - `index.html`の画面の出し分け：要素に付ける属性の選び方は、CSSの塊「モードごとの出し分け」の直前のコメント。
 *        その塊の2つのルールに、足すモードのセレクタを1つずつ足す。共用の要素のうちそのエディタでも出す物は、属性の値にモードの値を足す。
 *        上端の2行目に置く物が無いエディタは、そのモードだけの空の`.toolbar-row`を置く（無いと1行目が帯の高さいっぱいに伸びる）。
 *        右のパネルの列を持つエディタで`Tab`のキーを働かせないときは、`body.float-windows-hidden .side-panel-column`の`:not()`にその列を足す。
 *        列にプロジェクトの一覧（▾）のあるパネルを置くときは、`.side-panel-column:has(…)`のルールの`:is()`にそのパネルを足す。
 *      - キー：`KeyboardShortcuts`の`SHORTCUT_BINDINGS`のエントリの`modes`（決まりはその表のJSDoc）。`CANVAS_EDITOR_MODES`はキャンバスを持つエディタのモードの並び（足すエディタがキャンバスを持つときだけ1件足す）。
 *        `ALL_EDITOR_MODES`はどのモードでも働くエントリ（`cancel`・`deleteSelection`）の並びで、`CANVAS_EDITOR_MODES`のモードは含まれる。キャンバスを持たないエディタはここへ1件足す（足さないとそのモードではEsc・Deleteが働かない）。
 *        そのエディタだけのツールの値は、`InputModes`の`CharacterOperationMode`と同じ形で足す。
 *        組み立てのファイルで、`mode`と`isActive`を渡して`KeyboardShortcuts`をもう1つ作る。
 *      - 入力の部品（`CharacterInputTracker`など）にも`isActive`を渡し、ほかのモードの間は働かせない。
 *      - 要らない場合：キャンバスを持たないエディタは、ツールの値と入力の部品を足さない。
 *   4. メニュー
 *      - 項目の定義と押せる／押せないの規則を`js/<エディタ>/core/`に置く（手本と項目の足し方は`CharacterMenuItemRules`の`CHARACTER_MENU_DEFINITIONS`の直前）。
 *      - `index.html`にメニューバーと覆いの要素（`#character-menu-bar`・`#character-menu-backdrop`と同じ形）を足し、出し分けの属性を付ける。
 *      - 組み立てのファイルで、`barSelector`・`backdropSelector`・`itemSource`・`commands`などを渡して`MenuBarWiring`をもう1つ作る（`KeyboardShortcuts`より前）。
 *   5. 保存
 *      - 保存先はエディタごとに別にする（`js/<エディタ>/io/`。手本と、データベースを分ける理由は`CharacterStorage`の`STORAGE_CONFIG`）。
 *      - プロジェクトの一覧は`CanvasLibrary`の1か所だけ。記録は属するプロジェクトを`projectId`で持ち、開いているプロジェクトへは`canvasLibrary.onChange`から追いつく（手本は`CharacterLibrary`の`handleCanvasLibraryChange`）。
 *        ファイル操作の処理中（`canvasFileOperations.runExclusiveTask`）を借りて読み書きするエディタは、`canvasFileOperations.onChange`から追いつく（`CanvasLibrary`の変化も中継する。手本は`SoundLibrary`の`handleFileStateChange`）。
 *      - 別のエディタのデータへのつながりは識別子で持つ（例：`CharacterPart`の`canvasId`）。中身を写さない。
 *      - すべて消す：`SavedDataEraser`の依存（`SavedDataEraserDeps`）・コンストラクタ・`eraseAll`（受理・`beginErase`・各保存先の消去）・`#recover`・クラスのJSDocと、`js/main.js`の生成。
 *        消去中にすることと、失敗の知らせを自分のパネルに出すことは、そのエディタの一覧とパネルが持つ（手本は`CharacterLibrary`の`beginErase`・`failErase`と、`CharacterPalette`の`NOTICE_MESSAGES`）。
 *      - プロジェクトのzipの書き出し：手順は`CanvasZipExporter`の`exportContainer`（今は`characterFiles`）、中のパスは`CanvasZipRules`の`listCanvasZipEntries`、
 *        書き出した印を外す口は`CanvasFileOperations`（今は`characterMarks`）と、`js/main.js`の2つの生成。
 *        読み込み（zipを展開したフォルダのドロップ）は`CanvasDropImporter`の`run`と、`js/main.js`の生成（今は`characterImporter`・`promptCharacterName`）。
 *        要らない場合：書き出し・「開く」が無いエディタは、zipの書き出しと読み込みを足さない。
 *   6. 画面を隠す・閉じるとき（`js/main.js`。要らない場合：遅れて書く保存が無いエディタ）
 *      - `visibilitychange`・`pagehide`で、そのエディタの保留中の自動保存を確定する（`flushPendingSave`）。
 *      - `beforeunload`の条件に、そのエディタの保存していない変更（`hasUnsavedChanges`）を足す。
 *   7. 削除と、確認に出す数・名前
 *      - プロジェクトを消すときに中の物も消すつなぎと、確認に出す数・文：`js/main.js`が`connectCanvasFiles`へ渡す`deleteNodeWithCharacters`・`countProjectCharacters`・`countProjectSounds`・`describeCanvasUsage`
 *        （フォルダも同じ経路を通る。キャラクターと音はプロジェクトの直下にだけあるので、フォルダでは消さない）。手順の決まりは`CharacterLibrary`の「プロジェクトの削除」。
 *        中の物を消すエディタが増えるときは、`deleteNodeWithCharacters`に渡す削除の関数をさらに入れ子にする（今は`SoundLibrary`の`deleteNodeWithSounds`）。
 *        受けるのは`VectorEditorSetup`の`createCanvasListPanel`、確認の文は`CanvasPalette`の`#requestDelete`。
 *      - すべて消すときの確認に出す、書き出していない物の名前：`js/main.js`の`SavedDataEraser`の`confirmErase`（今は`listUnexportedCharacters`）と、
 *        `VectorEditorSetup`の返り値の`confirmEraseSavedData`（引数を渡すだけ）、`CanvasPalette`の`confirmEraseSavedData`・`buildEraseUnexportedLead`。
 *        要らない場合：書き出しが無いエディタは、名前を足さない。キャンバスを使わないエディタは、`describeCanvasUsage`を足さない。
 *      - 消える物が増えるときは、すべて消すときの確認の文（`CanvasPalette`の`confirmEraseSavedData`）と、メニューの説明（`MENU_DEFINITIONS`の`eraseSavedData`の`title`）にも足す。
 *   8. ファイルの種類と、ファイル操作の知らせ（要らない場合：書き出し・「開く」が無いエディタ。読み込みの口と知らせの欄は、サウンドのように自分のパネルが持つ）
 *      - 書き足す所は`FileContentReader`の`FileKindReader`のJSDoc。読んだ後の受け口は`js/main.js`が`CanvasFileOperations`へ渡す（今は`characterReader`）。
 *      - 知らせの文は`CanvasPalette`の`FILE_NOTICE_MESSAGES`、名前のぶつかりの小窓の文は`CanvasNameConflictDialog`の`ITEM_KIND_TEXTS`。
 *      - そのエディタの「開く」・書き出し・プロジェクトのzipは`canvasFileOperations`を通し、そこの知らせは自分のパネルへ写す。写す所の手本は`CharacterFileOperations`（クラスのJSDocの「■ 開く」「■ プロジェクトのzip」）、
 *        そのパネルの文の表の手本は`CharacterPalette`の`FILE_NOTICE_MESSAGES`。
 *      - 開く・プロジェクトのzipに新しい種類の知らせを足すときは、各エディタの写す種類（手本は`COPIED_OPEN_NOTICE_KINDS`・`#copyZipNotice`）と、`CanvasPalette`と各エディタの文の表の両方に足す。
 *   9. ファイルのドロップ
 *      - モードごとの動作の値は`FileDropRules`の`resolveFileDropMode`に1件足し（足さないモードは`null`で、ドロップを受け付けない）、その値の行き先を`js/main.js`の`FileDropWiring`の生成の`onDrop`に足す。
 *        `FileDropRules`・`FileDropWiring`・`FileDropBand`のJSDocの、動作の値の並びにも足す。
 *      - そのモードの文：引いている間の帯は`FileDropBand`の`BAND_TEXTS`・`show`、読まなかった物の一覧は`DropReportDialog`の区分の表`REPORT_SECTIONS`（例：`characterModeImages`、音の`soundNotAudio`）。
 *        区分の型は読み込みの側と二重定義なので揃える（`DropReportDialog`の型の定義のコメント）。
 *      - そのエディタの種類のファイルをほかのモードで落としたときに案内するなら、見分けを`js/common/core/`に置き、`CanvasDropRules`の`planDropImport`に区分を足す（手本は`SoundFileRules`と`isSoundFileName`・`soundFiles`）。
 *   10. 検査の表
 *      - `PROJECT_ARCHITECTURE.md`の`import-rules`の表に行を足す：`js/main.js`から組み立てのファイルへの行（`先だけ:`）、組み立てのファイルから自分の役割のフォルダと`js/common/`への行（出元はフォルダではなくファイルで書く。例：`js/vector/VectorEditorSetup.js -> …`）、
 *        自分の役割のフォルダごとの行。`js/common/`とほかのエディタの行の先には足さない。書式は`tools/check-rules.js`の`parseRuleLine`、照らし方は`isImportAllowed`。
 *      - 組み立てのファイルの行の出元を、`js/<エディタ>/`のフォルダと`出元だけ:`で書かない。型参照には`出元だけ:`を当てないので（`isImportAllowed`）、
 *        `js/<エディタ>/`の中のどのファイルからの型参照も、向きが違っても検査で落ちなくなる。
 *   11. 資料とテスト
 *      - `PROJECT_ARCHITECTURE.md`：1章のフォルダの図、2章の「再描画・UI同期のきっかけ」「キャンバス要素の大きさ」など持ち主にエディタごとのファイルを挙げている行、3章の「テストを置かないもの」。`README.md`のフォルダの図。
 *      - 合わせて直すテスト：この手順で書き足し・書き直したファイルのテスト全部（`test/`の同じ位置の、`<ファイル名>.`で始まるもの。1つのファイルに複数あることがある。
 *        例：`EditorModeRules`・`KeyboardShortcuts`・`SavedDataEraser`・`FileDropRules`・`CanvasDropRules`・`CanvasDropImporter`・`CanvasFileOperations`）と、
 *        書き直したファイルを使う`EditorModeStorage`・`MenuItemRules`（メニューの項目とキーの突き合わせ）のテスト。
 * @type {{VECTOR: 'vector', CHARACTER: 'character', SOUND: 'sound'}}
 */
export const EDITOR_MODE = Object.freeze({
    VECTOR: 'vector',
    CHARACTER: 'character',
    SOUND: 'sound',
});

/** モードの値ごとの表示名。@type {Readonly<Object<string, string>>} */
const EDITOR_MODE_NAMES = Object.freeze({
    [EDITOR_MODE.VECTOR]: 'ベクターエディタ',
    [EDITOR_MODE.CHARACTER]: 'キャラクターエディタ',
    [EDITOR_MODE.SOUND]: 'サウンド',
});

/** ページのタイトルの基本部分。 */
const BASE_DOCUMENT_TITLE = 'OZ Vector Editor';

/**
 * 値がエディタのモードか判定する。
 * @param {*} mode 判定する値
 * @returns {boolean} 知っているモードなら true
 */
export function isEditorMode(mode) {
    return Object.values(EDITOR_MODE).includes(mode);
}

/**
 * モードの表示名（切り替えのボタンの文字）を返す。知らない値はベクターエディタとして扱う。
 * @param {string} mode EDITOR_MODE の値
 * @returns {string} 「モード：〈名前〉」
 */
export function getEditorModeLabel(mode) {
    return `モード：${EDITOR_MODE_NAMES[resolveStoredEditorMode(mode)]}`;
}

/**
 * モードの一覧の中身を返す。並びは`EDITOR_MODE`の順。知らない今のモードはベクターエディタとして扱う。
 * @param {string} currentMode 今のモード
 * @returns {Array<{mode: string, name: string, isCurrent: boolean}>} モードごとの値・表示名・今のモードか
 */
export function listEditorModeItems(currentMode) {
    const current = resolveStoredEditorMode(currentMode);
    return Object.values(EDITOR_MODE).map((mode) => ({ mode, name: EDITOR_MODE_NAMES[mode], isCurrent: mode === current }));
}

/**
 * モードの一覧を開いている間の`keydown`の扱いを判定する（判定は唯一ここ）。上から順に見る。
 * - `'ignore'`：`Alt`を含む。何もしない（`AltKeyGuard`の抑止を効かせるため）。
 * - `'pass'`：IMEの変換中・`F1`〜`F12`・`Ctrl`／`⌘`＋`R`。後ろへ届かせないだけで、ブラウザの動きは妨げない。
 * - `'close'`：`Escape`。一覧を閉じる。
 * - `'block'`：ほか。ブラウザの動きも止め、後ろへ届かせない（貼り付けと、`Tab`でのフォーカスの移動を防ぐ）。
 * @param {{key?: string, altKey?: boolean, ctrlKey?: boolean, metaKey?: boolean, isComposing?: boolean}} event `keydown`のイベント
 * @returns {'ignore'|'pass'|'close'|'block'} 扱い
 */
export function resolveModeMenuKey(event) {
    const key = event?.key ?? '';
    if (key === 'Alt' || event?.altKey) return 'ignore';
    if (event?.isComposing) return 'pass';
    if (key === 'Escape') return 'close';
    if (/^F([1-9]|1[0-2])$/.test(key)) return 'pass';
    if ((event?.ctrlKey || event?.metaKey) && key.toLowerCase() === 'r') return 'pass';
    return 'block';
}

/**
 * 覚えていた文字列からモードを読み取る。知らない値・`null`・文字列でない値はベクターエディタ。
 * @param {*} text 保存先から読んだ値
 * @returns {string} EDITOR_MODE の値
 */
export function resolveStoredEditorMode(text) {
    return isEditorMode(text) ? text : EDITOR_MODE.VECTOR;
}

/**
 * モードを切り替えてよいかを判定する（受理の規則は唯一ここ。`main.js` は値を渡すだけ）。
 * `states` のどれも `loading`・`busy` でなく、`draggings` がどれも偽のときだけ真。
 * @param {Object} params
 * @param {Array<{loading?: boolean, busy?: boolean}|undefined>} [params.states] 各エディタの一覧（キャンバスの側はファイル操作を含む）の状態
 * @param {boolean[]} [params.draggings] 各エディタでドラッグ中か
 * @returns {boolean} 切り替えてよければ true
 */
export function canSwitchEditorMode({ states = [], draggings = [] }) {
    if (states.some((state) => state?.loading || state?.busy)) return false;
    return !draggings.some(Boolean);
}

/**
 * ページのタイトルを返す。
 * @param {string|null} name 開いている物の名前。`null`（または空）なら基本のタイトルのみ
 * @returns {string} 「OZ Vector Editor」または「〈名前〉 - OZ Vector Editor」
 */
export function resolveDocumentTitle(name) {
    if (typeof name !== 'string' || name === '') return BASE_DOCUMENT_TITLE;
    return `${name} - ${BASE_DOCUMENT_TITLE}`;
}
