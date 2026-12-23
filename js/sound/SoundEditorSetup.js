/**
 * 責務: サウンドの部品の生成・依存の注入・購読の登録と、既存のAPIを決められた順に呼ぶ連携（サウンドの組み立て）。
 */

/**
 * ここは生成・注入・つなぎだけを行う（判定・計算を書かない）。操作の受理はSoundLibrary（edit/）が持ち、ここは操作を渡すだけにする。
 * ほかのエディタの部品は参照しない。共通の部品の生成とエディタをまたぐつなぎはmain.jsが注入する。
 *
 * 部品の持ち主：音の保存先はSoundStorage（io/）、ファイルの中身の読み切りはSoundFileReader（io/）、音の一覧・選択・知らせ・受理・保存の手順はSoundLibrary（edit/）、
 * 読み込みの手順はSoundImporter（edit/）、選んでいる音の覚え書きはSoundDetail（edit/）、右のパネルはSoundPalette（palette/）、中央はSoundDetailView（palette/）、
 * メニューの定義はSoundMenuItemRules（core/）。
 *
 * 生成の順：保存先 → SoundLibrary → SoundImporter・SoundDetail → 右の列（SidePanelWiring） → 2つのUI部品 → MenuBarWiring → KeyboardShortcuts → 購読と1回の同期。
 * KeyboardShortcutsは、開いているメニューの照会にMenuBarWiringを使うので、その後に作る。
 */

import { EDITOR_MODE } from '../common/core/EditorModeRules.js';
import { KeyboardShortcuts } from '../common/core/KeyboardShortcuts.js';
import { SidePanelWiring } from '../common/wiring/SidePanelWiring.js';
import { MenuBarWiring } from '../common/wiring/MenuBarWiring.js';
import { readDroppedFolder } from '../common/io/DroppedItemReader.js';
import { SOUND_MENU_DEFINITIONS, resolveSoundMenuItemStates } from './core/SoundMenuItemRules.js';
import { SoundLibrary } from './edit/SoundLibrary.js';
import { SoundImporter } from './edit/SoundImporter.js';
import { SoundDetail } from './edit/SoundDetail.js';
import { SoundStorage } from './io/SoundStorage.js';
import { readSoundContent } from './io/SoundFileReader.js';
import { SoundPalette } from './palette/SoundPalette.js';
import { SoundDetailView } from './palette/SoundDetailView.js';

/**
 * createSoundEditorが受ける部品と関数。
 * @typedef {Object} SoundEditorDeps
 * @property {import('../common/edit/CanvasLibrary.js').CanvasLibrary} canvasLibrary プロジェクトの切り替え
 * @property {import('../common/edit/CanvasFileOperations.js').CanvasFileOperations} canvasFileOperations 処理中と、開いているプロジェクトの状態
 * @property {{isSound: () => boolean}} editorModeState 今のモードの照会（サウンドのキーを働かせるか）
 * @property {{getFileName: (file: Object) => string}} fileIO ファイルの名前の取り出し
 * @property {(report: import('./edit/SoundImportRules.js').SoundImportReport) => Promise<*>} showReport 読み込みの結果の一覧の小窓
 * @property {() => *} eraseSavedData 保存データをすべて消去する（起動後のメニューの操作でだけ呼ぶ）
 */

/**
 * createSoundEditorが返す口（main.jsが、エディタをまたぐつなぎに使う）。
 * @typedef {Object} SoundEditor
 * @property {SoundLibrary} soundLibrary 音の一覧の持ち主
 * @property {SoundStorage} soundStorage 音の保存先
 * @property {(captured: import('./edit/SoundImporter.js').SoundCapturedDrop) => Promise<void>} importDrop 落とした物を読み込む
 * @property {() => boolean} isDragging サウンドの画面がドラッグ中か
 * @property {() => void} start 音の一覧の読み込みを始める
 */

/**
 * サウンドの部品を生成し、依存を注入して購読を登録する。呼ぶ順の決まりは本ファイルの先頭のコメント。
 * @param {SoundEditorDeps} deps 注入する部品と関数
 * @returns {SoundEditor} main.jsが使う口
 */
export function createSoundEditor({ canvasLibrary, canvasFileOperations, editorModeState, fileIO, showReport, eraseSavedData }) {
    const soundStorage = new SoundStorage();
    const soundLibrary = new SoundLibrary({
        storage: soundStorage,
        /**
         * 処理中を借りる。
         * @param {() => Promise<*>} task 処理中の間に行う手順
         * @returns {Promise<{accepted: boolean, value: *}>}
         */
        runExclusiveTask: (task) => canvasFileOperations.runExclusiveTask(task),
        /**
         * プロジェクトを切り替える。
         * @param {string} projectId 切り替え先
         * @returns {Promise<boolean>}
         */
        switchProject: (projectId) => canvasLibrary.switchProject(projectId)
    });

    const soundImporter = new SoundImporter({
        soundLibrary,
        /**
         * 処理中を借りる。
         * @param {() => Promise<*>} task 処理中の間に行う手順
         * @returns {Promise<{accepted: boolean, value: *}>}
         */
        runExclusiveTask: (task) => canvasFileOperations.runExclusiveTask(task),
        readDroppedFolder,
        readSoundContent,
        /**
         * ファイルの名前を返す。
         * @param {Object} file ファイル
         * @returns {string}
         */
        getFileName: (file) => fileIO.getFileName(file),
        showReport
    });
    const soundDetail = new SoundDetail({
        /**
         * 音の中身を読む。
         * @param {string} id 音の識別子
         * @returns {Promise<*>}
         */
        readContent: (id) => soundLibrary.readContent(id)
    });

    const soundSidePanelWiring = new SidePanelWiring({ columnElement: document.getElementById('sound-side-panel-column') });

    /**
     * 確認を挟んで音を削除する（行の🗑・メニューの「削除」が使う）。
     * @param {string} id 音の識別子
     * @returns {Promise<boolean>} 消したか
     */
    const deleteSound = (id) => soundLibrary.requestDelete(id, (name) => soundPalette.confirmDelete(name));
    const soundPalette = new SoundPalette(document.getElementById('sound-list-panel'), {
        /**
         * 音を選ぶ。
         * @param {string} id 音の識別子
         * @returns {boolean}
         */
        onSelect: (id) => soundLibrary.select(id),
        onDelete: deleteSound,
        /**
         * プロジェクトを切り替える。
         * @param {string} projectId 切り替え先
         * @returns {Promise<boolean>}
         */
        onSwitchProject: (projectId) => soundLibrary.switchProject(projectId),
        /**
         * 選んだファイルを読み込む。
         * @param {File[]} files 選んだファイル
         * @returns {Promise<void>}
         */
        onImportFiles: (files) => soundImporter.importFiles(files)
    });
    const soundDetailView = new SoundDetailView(document.getElementById('sound-detail'));

    // キーの操作の実体（メニューのcommandを持たない項目も、同じ名前のここを呼ぶ）
    const soundShortcutActions = {
        /**
         * サウンドの画面がドラッグ中か。
         * @returns {boolean}
         */
        isDragging: () => soundSidePanelWiring.isDragging(),
        /**
         * Escで中断できるドラッグの最中か。サウンドには無い。
         * @returns {boolean} 常に`false`
         */
        isCancelableDrag: () => false,
        /**
         * Escの操作。開いているメニューを閉じるのは受理判定の側で、ここでは何もしない。
         * @returns {boolean} 常に`false`
         */
        cancel: () => false,
        /**
         * 音の一覧の選択を1つ上か下へ移す。
         * @param {-1|1} direction `-1`は上、`1`は下
         * @returns {boolean} 常に`true`
         */
        moveSoundSelection: (direction) => {
            soundLibrary.moveSelection(direction);
            return true;
        },
        /**
         * 選んでいる音を削除する。結果は待たない。
         * @returns {boolean} 常に`true`
         */
        deleteSelection: () => {
            void deleteSound(soundLibrary.getState().selectedId);
            return true;
        }
    };

    const soundMenuBarWiring = new MenuBarWiring({
        hostElement: document.getElementById('toolbar'),
        barSelector: '#sound-menu-bar',
        backdropSelector: '#sound-menu-backdrop',
        itemSource: {
            menus: SOUND_MENU_DEFINITIONS,
            /**
             * 全項目の状態を求める。
             * @returns {Object<string, {enabled: boolean, checked: boolean}>}
             */
            resolveItemStates: () => resolveSoundMenuItemStates(soundLibrary.getState()),
            /**
             * 項目の状態が変わりうる通知を購読する。
             * @param {() => void} callback リスナー
             * @returns {void}
             */
            onChange: (callback) => soundLibrary.onChange(callback)
        },
        isDragging: soundShortcutActions.isDragging,
        /**
         * キーと同じ操作を名前で呼ぶ。
         * @param {string} action 操作の名前
         * @param {*} [arg] 操作の引数
         * @returns {*}
         */
        runShortcutAction: (action, arg) => soundShortcutActions[action](arg),
        commands: {
            /**
             * ファイルを選ぶ小窓を開く（利用者の操作の中で同期的に呼ぶ）。
             * @returns {void}
             */
            importSound: () => soundPalette.openFilePicker(),
            /**
             * 保存データをすべて消去する。
             * @returns {*}
             */
            eraseSavedData: () => eraseSavedData()
        }
    });

    new KeyboardShortcuts(soundShortcutActions, {
        /**
         * サウンドのメニューが開いているか。
         * @returns {boolean}
         */
        isMenuOpen: () => soundMenuBarWiring.isOpen(),
        /**
         * サウンドのメニューを閉じる。
         * @returns {void}
         */
        closeMenu: () => soundMenuBarWiring.close()
    }, {
        mode: EDITOR_MODE.SOUND,
        /**
         * 今がサウンドのモードか。
         * @returns {boolean}
         */
        isActive: () => editorModeState.isSound()
    });

    /**
     * 音の一覧の状態を画面へ出し、パネルの高さを測り直す。
     * @returns {void}
     */
    const renderSound = () => {
        const state = soundLibrary.getState();
        soundDetail.handleLibraryChange(state);
        soundPalette.render(state);
        soundDetailView.render(state, soundDetail.getMemo());
        soundSidePanelWiring.relayout();
    };
    /**
     * 開いているプロジェクトと処理中に追いつく。
     * @returns {void}
     */
    const followFileState = () => soundLibrary.handleFileStateChange(canvasFileOperations.getState());

    soundLibrary.onChange(renderSound);
    // 覚え書きを読み終えたときは中央だけを描き直す
    soundDetail.onChange(() => soundDetailView.render(soundLibrary.getState(), soundDetail.getMemo()));
    canvasFileOperations.onChange(followFileState);
    // 1回の同期（handleFileStateChangeは必ず通知するので、描画もここで1回行われる）
    followFileState();

    return {
        soundLibrary,
        soundStorage,
        /**
         * 落とした物を読み込む。
         * @param {import('./edit/SoundImporter.js').SoundCapturedDrop} captured 落とした物
         * @returns {Promise<void>}
         */
        importDrop: (captured) => soundImporter.importDrop(captured),
        isDragging: soundShortcutActions.isDragging,
        /**
         * 音の一覧の読み込みを始める（待たない。`start()`はrejectしない）。
         * @returns {void}
         */
        start: () => {
            soundLibrary.start();
        }
    };
}
