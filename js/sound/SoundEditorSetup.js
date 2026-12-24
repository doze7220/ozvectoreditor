/**
 * 責務: サウンドの部品の生成・依存の注入・購読の登録と、既存のAPIを決められた順に呼ぶ連携（サウンドの組み立て）。
 */

/**
 * ここは生成・注入・つなぎだけを行う（判定・計算を書かない）。操作の受理はSoundLibrary（edit/）が持ち、ここは操作を渡すだけにする。
 * ほかのエディタの部品は参照しない。共通の部品の生成とエディタをまたぐつなぎはmain.jsが注入する。
 *
 * 部品の持ち主：音の保存先はSoundStorage（io/）、ファイルの中身の読み切りはSoundFileReader（io/）、音の一覧・選択・知らせ・受理・保存の手順はSoundLibrary（edit/）、
 * 読み込みの手順はSoundImporter（edit/）、選んでいる音の覚え書きはSoundDetail（edit/）、右のパネルはSoundPalette（palette/）、中央はSoundDetailView（palette/）、
 * メニューの定義はSoundMenuItemRules（core/）、音のエンジンの呼び出しはSoundEngine（io/）、.chip.jsonの種類と誤りはSoundChipInspector（edit/）、
 * ロードはSoundLoader（edit/。描画の待ちはcore/PaintWait）、鳴らす・止める手順はSoundPlayer（edit/）、
 * 音量の今の値はSoundVolumeSettings（core/）、保存先はSoundVolumeStorage（io/）、オプションバーの欄はSoundVolumeField（palette/）。
 *
 * 生成の順：保存先 → SoundLibrary → SoundImporter・SoundDetail → SoundEngine → 音量の保存先・今の値（エンジンへ1回渡す） → SoundLoader・SoundChipInspector → SoundPlayer →
 * 右の列（SidePanelWiring） → 3つのUI部品 → MenuBarWiring → KeyboardShortcuts → 購読と1回の同期。
 * KeyboardShortcutsは、開いているメニューの照会にMenuBarWiringを使うので、その後に作る。
 */

import { EDITOR_MODE } from '../common/core/EditorModeRules.js';
import { KeyboardShortcuts } from '../common/core/KeyboardShortcuts.js';
import { SidePanelWiring } from '../common/wiring/SidePanelWiring.js';
import { MenuBarWiring } from '../common/wiring/MenuBarWiring.js';
import { readDroppedFolder } from '../common/io/DroppedItemReader.js';
import { isDoublePress } from '../common/core/DoublePressRules.js';
import { SOUND_MENU_DEFINITIONS, resolveSoundMenuItemStates } from './core/SoundMenuItemRules.js';
import { SoundLibrary } from './edit/SoundLibrary.js';
import { SoundImporter } from './edit/SoundImporter.js';
import { SoundDetail } from './edit/SoundDetail.js';
import { SoundChipInspector } from './edit/SoundChipInspector.js';
import { SoundLoader } from './edit/SoundLoader.js';
import { SoundPlayer } from './edit/SoundPlayer.js';
import { resolveSoundPlayView, resolveSoundRowMark } from './edit/SoundPlayRules.js';
import { createPaintWaiter } from './core/PaintWait.js';
import { createSoundEngine } from './io/SoundEngine.js';
import { SoundVolumeSettings } from './core/SoundVolumeSettings.js';
import { toSoundVolumeRatio } from './core/SoundVolumeRules.js';
import { SoundVolumeStorage } from './io/SoundVolumeStorage.js';
import { SoundVolumeField } from './palette/SoundVolumeField.js';
import { SoundStorage } from './io/SoundStorage.js';
import { readSoundContent } from './io/SoundFileReader.js';
import { SoundPalette } from './palette/SoundPalette.js';
import { SoundDetailView } from './palette/SoundDetailView.js';

/**
 * createSoundEditorが受ける部品と関数。
 * @typedef {Object} SoundEditorDeps
 * @property {import('../common/edit/CanvasLibrary.js').CanvasLibrary} canvasLibrary プロジェクトの切り替え
 * @property {import('../common/edit/CanvasFileOperations.js').CanvasFileOperations} canvasFileOperations 処理中と、開いているプロジェクトの状態
 * @property {{isSound: () => boolean, onChange: (callback: () => void) => void}} editorModeState 今のモードの照会（サウンドのキーを働かせるか・音を調べてよいか）と、モードの変化の購読
 * @property {{getFileName: (file: Object) => string}} fileIO ファイルの名前の取り出し
 * @property {(report: import('./edit/SoundImportRules.js').SoundImportReport) => Promise<*>} showReport 読み込みの結果の一覧の小窓
 * @property {() => *} eraseSavedData 保存データをすべて消去する（起動後のメニューの操作でだけ呼ぶ）
 */

/**
 * createSoundEditorが返す口（main.jsが、エディタをまたぐつなぎに使う）。
 * @typedef {Object} SoundEditor
 * @property {SoundLibrary} soundLibrary 音の一覧の持ち主
 * @property {SoundStorage} soundStorage 音の保存先
 * @property {SoundVolumeStorage} soundVolumeStorage 音量の保存先
 * @property {(captured: import('./edit/SoundImporter.js').SoundCapturedDrop) => Promise<void>} importDrop 落とした物を読み込む
 * @property {() => boolean} isDragging サウンドの画面がドラッグ中か
 * @property {() => void} start 音の一覧の読み込みを始める
 * @property {() => void} leave サウンドのモードを離れるときに、鳴っている音と待っている要求を止める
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
        switchProject: (projectId) => canvasLibrary.switchProject(projectId),
        /**
         * 中の音の記録を消せなかったことを、ベクターエディタの右のパネルへ知らせる。
         * @returns {void}
         */
        reportProjectSoundsDeleteFailed: () => canvasFileOperations.reportProjectSoundsDeleteFailed()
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

    const soundEngine = createSoundEngine();
    const soundVolumeStorage = new SoundVolumeStorage();
    const soundVolumeSettings = new SoundVolumeSettings(soundVolumeStorage.load());
    soundEngine.setVolume(toSoundVolumeRatio(soundVolumeSettings.getVolume()));
    const soundLoader = new SoundLoader({
        engine: soundEngine,
        /**
         * 音の中身を読む。
         * @param {string} id 音の識別子
         * @returns {Promise<*>}
         */
        readContent: (id) => soundLibrary.readContent(id),
        waitForPaint: createPaintWaiter({
            /**
             * 次の描画の枠で呼ぶ。
             * @param {FrameRequestCallback} callback 呼ぶ関数
             * @returns {number}
             */
            requestFrame: (callback) => requestAnimationFrame(callback),
            /**
             * 時間をおいて呼ぶ。
             * @param {() => void} callback 呼ぶ関数
             * @param {number} delay ミリ秒
             * @returns {*}
             */
            setTimer: (callback, delay) => setTimeout(callback, delay)
        }),
        /**
         * `blob:` の URL を作る。
         * @param {Blob} blob 中身
         * @returns {string}
         */
        createObjectUrl: (blob) => URL.createObjectURL(blob),
        /**
         * `blob:` の URL を解放する。
         * @param {string} url 解放する URL
         * @returns {void}
         */
        revokeObjectUrl: (url) => URL.revokeObjectURL(url)
    });
    const soundInspector = new SoundChipInspector({
        /**
         * 音の一覧の今の状態を返す。
         * @returns {import('./edit/SoundLibrary.js').SoundLibraryState}
         */
        getState: () => soundLibrary.getState(),
        /**
         * 今がサウンドのモードか。
         * @returns {boolean}
         */
        isActive: () => editorModeState.isSound(),
        /**
         * 音の中身を読む。
         * @param {string} id 音の識別子
         * @returns {Promise<*>}
         */
        readContent: (id) => soundLibrary.readContent(id),
        /**
         * ピコピコ音のデータの種類と誤りを調べる。
         * @param {*} data データ
         * @returns {Promise<{kind: (string|null), error: (string|null)}>}
         */
        inspectChip: (data) => soundEngine.inspectChip(data)
    });
    const soundPlayer = new SoundPlayer({
        engine: soundEngine,
        loader: soundLoader,
        /**
         * 音の一覧の今の状態を返す。
         * @returns {import('./edit/SoundLibrary.js').SoundLibraryState}
         */
        getState: () => soundLibrary.getState(),
        /**
         * 調べた結果を返す。
         * @param {import('./edit/SoundPlayRules.js').SoundPlayTarget} sound 一覧の音
         * @returns {import('./edit/SoundPlayRules.js').SoundInspection}
         */
        getInspection: (sound) => soundInspector.getInspection(sound),
        /**
         * 音を次に調べるよう頼む。
         * @param {string} id 音の識別子
         * @returns {void}
         */
        requestInspection: (id) => soundInspector.request(id)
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
        onImportFiles: (files) => soundImporter.importFiles(files),
        /**
         * 行のダブルクリック。鳴らすか止める（何をするかはSoundPlayerが決める）。
         * @param {string} id 音の識別子
         * @returns {void}
         */
        onActivate: (id) => soundPlayer.activate(id),
        isDoublePress
    });
    const soundDetailView = new SoundDetailView(document.getElementById('sound-detail'), {
        /**
         * 「1回鳴らす」。
         * @returns {void}
         */
        onPlayOnce: () => soundPlayer.playOnce(),
        /**
         * 「ループで流す」。流れていれば止める。
         * @returns {void}
         */
        onToggleLoop: () => soundPlayer.toggleLoop(),
        /**
         * 「つなぎ目を聞く」。
         * @returns {void}
         */
        onPlaySeam: () => soundPlayer.playSeam(),
        /**
         * 「止める」。
         * @returns {void}
         */
        onStop: () => soundPlayer.stopAll()
    });

    const soundVolumeField = new SoundVolumeField(document.getElementById('sound-volume-group'), {
        /**
         * 音量の欄の操作。
         * @param {string} text 欄の文字列
         * @returns {number}
         */
        onInput: (text) => soundVolumeSettings.applyInput(text)
    });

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
         * Escの操作。鳴っている音と待っている要求を止める（開いているメニューを閉じるのは受理判定の側）。
         * @returns {boolean} 常に`true`
         */
        cancel: () => {
            soundPlayer.stopAll();
            return true;
        },
        /**
         * Spaceの操作。選んでいる音があれば、鳴らすか止める（何をするかはSoundPlayerが決める）。
         * @returns {boolean} 常に`true`
         */
        toggleSoundPlay: () => {
            const { selectedSound } = soundLibrary.getState();
            if (selectedSound) {
                soundPlayer.activate(selectedSound.id);
            }
            return true;
        },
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
     * 一覧の行の印を、規則で作る。
     * @param {import('./edit/SoundLibrary.js').SoundLibraryState} state 音の一覧の状態
     * @returns {Map<string, import('./edit/SoundPlayRules.js').SoundRowMark>} 音の識別子ごとの印
     */
    const resolveRowMarks = (state) => {
        const { loopingSound } = soundPlayer.getState();
        return new Map(state.sounds.map((sound) => [
            sound.id,
            resolveSoundRowMark({ sound, inspection: soundInspector.getInspection(sound), loopingSound })
        ]));
    };
    /**
     * 行を作り直さずに、行の印だけを描き直す。
     * @returns {void}
     */
    const renderRowMarks = () => soundPalette.renderMarks(resolveRowMarks(soundLibrary.getState()));
    /**
     * 中央の表示を、規則で作って描き直す。
     * @returns {void}
     */
    const renderDetail = () => {
        const state = soundLibrary.getState();
        const { selectedSound } = state;
        const playView = resolveSoundPlayView({
            state,
            inspection: selectedSound ? soundInspector.getInspection(selectedSound) : null,
            player: soundPlayer.getState()
        });
        soundDetailView.render(state, soundDetail.getMemo(), playView);
    };
    /**
     * 音の一覧の状態を画面へ出し、パネルの高さを測り直す。
     * @returns {void}
     */
    const renderSound = () => {
        // 消えた音を止めてから、まだ調べていない音を調べ始める
        soundPlayer.handleLibraryChange();
        void soundInspector.update();
        const state = soundLibrary.getState();
        soundDetail.handleLibraryChange(state);
        soundPalette.render(state, resolveRowMarks(state));
        renderDetail();
        soundSidePanelWiring.relayout();
    };
    /**
     * 開いているプロジェクトと処理中に追いつく。
     * @returns {void}
     */
    const followFileState = () => soundLibrary.handleFileStateChange(canvasFileOperations.getState());

    soundVolumeSettings.onChange(() => {
        const volume = soundVolumeSettings.getVolume();
        soundEngine.setVolume(toSoundVolumeRatio(volume));
        soundVolumeStorage.save(volume);
        soundVolumeField.render(volume);
    });
    soundVolumeField.render(soundVolumeSettings.getVolume());
    soundLibrary.onChange(renderSound);
    // 覚え書きを読み終えたときは中央だけを描き直す
    soundDetail.onChange(renderDetail);
    canvasFileOperations.onChange(followFileState);
    soundInspector.onChange(() => {
        soundPlayer.handleInspectionChange();
        renderRowMarks();
        renderDetail();
    });
    soundPlayer.onChange(() => {
        renderRowMarks();
        renderDetail();
    });
    // モードを開いたときに調べ始める
    editorModeState.onChange(() => void soundInspector.update());
    // 1回の同期（handleFileStateChangeは必ず通知するので、描画もここで1回行われる）
    followFileState();

    return {
        soundLibrary,
        soundStorage,
        soundVolumeStorage,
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
        },
        /**
         * サウンドのモードを離れるときに、鳴っている音と待っている要求を止める。
         * @returns {void}
         */
        leave: () => soundPlayer.stopAll()
    };
}
