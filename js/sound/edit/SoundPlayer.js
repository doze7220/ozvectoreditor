/**
 * 責務: 鳴っている音・待っている鳴らす要求の状態を持ち、鳴らす・流す・止める手順を決まった順で実行する。
 * エンジン・ロード・一覧の状態・種類の調べは注入で受け、DOM を知らない。
 */

import {
    LOOP_SEAM_LEAD_MS,
    isSameSoundKey,
    resolveSoundPlayButtons,
    resolveSoundActivation,
    resolveInspectedAction
} from './SoundPlayRules.js';
import { SOUND_NAME } from './SoundLoader.js';

/** @typedef {import('./SoundPlayRules.js').SoundKey} SoundKey */
/** @typedef {import('./SoundPlayRules.js').SoundPlayTarget} SoundPlayTarget */
/** @typedef {import('./SoundPlayRules.js').SoundInspection} SoundInspection */
/** @typedef {import('./SoundPlayRules.js').SoundPlayerState} SoundPlayerState */

/**
 * 鳴らし方。`'once'` は1回、`'loop'` は頭からループ、`'seam'` はループの終わりの手前からループ。
 * @typedef {'once'|'loop'|'seam'} SoundPlayMode
 */

/**
 * 待っている鳴らす要求。
 * @typedef {Object} SoundPlayRequest
 * @property {SoundKey} key - 鳴らす音の組
 * @property {SoundPlayMode|null} mode - 鳴らし方。種類を調べている間は `null`
 * @property {'inspecting'|'loading'} phase - 種類を調べている途中か、ロードの途中か
 */

/**
 * 一覧の状態（`SoundLibrary.getState()`）のうち、本クラスが使うもの。
 * @typedef {Object} SoundPlayerLibraryState
 * @property {boolean} loading - 一覧が読み込み中か
 * @property {boolean} busy - 処理中か
 * @property {boolean} erasing - 全消去中か
 * @property {SoundPlayTarget[]} sounds - 開いているプロジェクトの音
 * @property {SoundPlayTarget|null} selectedSound - 選んでいる音
 */

/**
 * 鳴らす手順の持ち主。公開メソッドは例外を外へ出さない。
 *
 * ■ 手順の要点
 *   - 鳴らす前に、必ず `stopOnce` と `stopLoop` の両方を呼ぶ。鳴る音は1つだけにするためと、流れている曲と同じ名前の
 *     `playBgm` は何もしないため（`oz/ENGINE_API.md` 21章「BGM」）。名前は1つだけなので、別の音でも同じ名前になる。
 *   - ロードしてある音は、呼ばれたその場（同期）で鳴らす。ほかは、止めてから「読み込み中」を通知し、ロードの後に鳴らす。
 *   - `Space`・ダブルクリックで種類を調べ終えていない `.chip.json` は、調べ終わるまで前の音を止めずに待つ
 *     （誤りのある音では、鳴っている音もそのままにするため）。
 *   - 待ちの後で結果を使ってよいかは、`#isCurrent` の1か所で確かめる。鳴らす操作1回ごとに新しい要求のオブジェクトを
 *     作り、今の要求でなければ結果を捨てる。
 *   - 1回鳴らした音が鳴り終わったことは分からないので、次の操作か、その音が一覧から消えるまで覚え続ける。
 *
 * ■ 呼ぶ側
 *   - 一覧が変わるたびに `handleLibraryChange()` を、調べた結果が変わるたびに `handleInspectionChange()` を呼ぶ。
 *     自分では状態の変化を知らない。モードを離れるときは `stopAll()` を呼ぶ。
 */
export class SoundPlayer {
    /** @type {{playOnce: Function, stopOnce: Function, playLoop: Function, stopLoop: Function}} 音のエンジンの口 */
    #engine;

    /** @type {{isLoaded: (key: SoundKey) => boolean, load: Function}} ロードの持ち主 */
    #loader;

    /** @type {() => SoundPlayerLibraryState} 一覧の今の状態 */
    #getState;

    /** @type {(sound: SoundPlayTarget) => SoundInspection} 調べた結果を返す口 */
    #getInspection;

    /** @type {(id: string) => void} 音を次に調べるよう頼む口 */
    #requestInspection;

    /** @type {{key: SoundKey, isLoop: boolean}|null} 最後に鳴らした音 */
    #played = null;

    /** @type {SoundPlayRequest|null} 待っている要求 */
    #request = null;

    /** @type {SoundKey|null} 中身を読み出せなかった音の組 */
    #unreadableKey = null;

    /** @type {Function[]} 変更通知のリスナー */
    #listeners = [];

    /**
     * @param {Object} deps - 注入する依存
     * @param {{playOnce: Function, stopOnce: Function, playLoop: Function, stopLoop: Function}} deps.engine - 音のエンジンの口
     * @param {{isLoaded: (key: SoundKey) => boolean, load: Function}} deps.loader - `SoundLoader`
     * @param {() => SoundPlayerLibraryState} deps.getState - 一覧の今の状態（`soundLibrary.getState()`）
     * @param {(sound: SoundPlayTarget) => SoundInspection} deps.getInspection - 調べた結果を返す口
     * @param {(id: string) => void} deps.requestInspection - 音を次に調べるよう頼む口
     */
    constructor({ engine, loader, getState, getInspection, requestInspection }) {
        this.#engine = engine;
        this.#loader = loader;
        this.#getState = getState;
        this.#getInspection = getInspection;
        this.#requestInspection = requestInspection;
    }

    /**
     * 鳴らす側の今の状態。
     * @returns {SoundPlayerState} 毎回新しいオブジェクト
     */
    getState() {
        return {
            loopingSound: this.#played?.isLoop ? { ...this.#played.key } : null,
            isLoading: this.#request !== null,
            unreadableSound: this.#unreadableKey ? { ...this.#unreadableKey } : null
        };
    }

    /**
     * 選んでいる音を1回鳴らす（押せないときは何もしない）。
     * @returns {void}
     */
    playOnce() {
        const { sound, buttons } = this.#resolveSelected();
        if (buttons.once) {
            this.#start(sound, 'once');
        }
    }

    /**
     * 選んでいる音をループで流す。その音が流れていれば止める（押せないときは何もしない）。
     * @returns {void}
     */
    toggleLoop() {
        const { sound, buttons } = this.#resolveSelected();
        if (!buttons.loop) {
            return;
        }
        if (this.#isLooping(sound)) {
            this.stopAll();
        } else {
            this.#start(sound, 'loop');
        }
    }

    /**
     * 選んでいる音を、ループの終わりの手前から流す（押せないときは何もしない）。
     * @returns {void}
     */
    playSeam() {
        const { sound, buttons } = this.#resolveSelected();
        if (buttons.seam) {
            this.#start(sound, 'seam');
        }
    }

    /**
     * `Space`・ダブルクリックの操作。
     * @param {string} id - 対象の音の識別子
     * @returns {void}
     */
    activate(id) {
        const state = this.#getState();
        const sound = state.sounds.find((candidate) => candidate.id === id) ?? null;
        const action = resolveSoundActivation({
            sound,
            inspection: sound ? this.#getInspection(sound) : null,
            isLooping: sound !== null && this.#isLooping(sound),
            isLocked: state.loading || state.busy
        });
        if (action === 'stop') {
            this.stopAll();
        } else if (action === 'inspect') {
            this.#waitForInspection(sound);
        } else if (action !== 'none') {
            this.#start(sound, action);
        }
    }

    /**
     * 待っている要求を捨てて、鳴っている音を止める。
     * @returns {void}
     */
    stopAll() {
        this.#request = null;
        this.#unreadableKey = null;
        this.#halt();
        this.#notifyChange();
    }

    /**
     * 一覧の変化に合わせて、消えた音を止める・待っている要求を捨てる。全消去中はすべて止める。
     * 状態が変わらなければ通知しない。
     * @returns {void}
     */
    handleLibraryChange() {
        const { sounds, erasing } = this.#getState();
        /**
         * その組の音が、今の一覧にあるか。
         * @param {SoundKey} key - 音の組
         * @returns {boolean}
         */
        const isListed = (key) => sounds.some((sound) => isSameSoundKey(sound, key));
        /**
         * その組の音を、止める・捨てる対象にするか（全消去中か、一覧に無い）。
         * @param {SoundKey} key - 音の組
         * @returns {boolean}
         */
        const isGone = (key) => erasing || !isListed(key);
        let changed = false;
        if (this.#request && isGone(this.#request.key)) {
            this.#request = null;
            changed = true;
        }
        if (this.#unreadableKey && isGone(this.#unreadableKey)) {
            this.#unreadableKey = null;
            changed = true;
        }
        if (this.#played && isGone(this.#played.key)) {
            this.#halt();
            changed = true;
        } else if (erasing) {
            this.#halt();
        }
        if (changed) {
            this.#notifyChange();
        }
    }

    /**
     * 種類を調べるのを待っている要求があり、結果が出ていれば、鳴らすか、要求を終える。
     * @returns {void}
     */
    handleInspectionChange() {
        const request = this.#request;
        if (request?.phase !== 'inspecting') {
            return;
        }
        const sound = this.#getState().sounds.find((candidate) => isSameSoundKey(candidate, request.key));
        const inspection = sound ? this.#getInspection(sound) : null;
        if (inspection === null) {
            return;
        }
        const action = resolveInspectedAction(inspection);
        if (action === null) {
            this.#request = null;
            this.#notifyChange();
        } else {
            this.#start(sound, action);
        }
    }

    /**
     * 状態が変わったときに呼ばれるリスナーを登録する。
     * @param {Function} listener - 登録するリスナー（関数以外は無視する）
     * @returns {void}
     */
    onChange(listener) {
        if (typeof listener === 'function') {
            this.#listeners.push(listener);
        }
    }

    /**
     * 選んでいる音と、押せるボタン。
     * @returns {{sound: SoundPlayTarget|null, buttons: {once: boolean, loop: boolean, seam: boolean}}}
     */
    #resolveSelected() {
        const { loading, busy, selectedSound: sound } = this.#getState();
        const buttons = resolveSoundPlayButtons({
            sound,
            inspection: sound ? this.#getInspection(sound) : null,
            isLocked: loading || busy
        });
        return { sound, buttons };
    }

    /**
     * その音がループで流れているか。
     * @param {SoundKey} sound - 音
     * @returns {boolean}
     */
    #isLooping(sound) {
        return Boolean(this.#played?.isLoop) && isSameSoundKey(this.#played.key, sound);
    }

    /**
     * 前の要求を捨て、前の音は止めずに、種類の調べを待つ要求を置く。
     * @param {SoundPlayTarget} sound - 一覧の音
     * @returns {void}
     */
    #waitForInspection(sound) {
        this.#request = { key: { id: sound.id, revision: sound.revision }, mode: null, phase: 'inspecting' };
        this.#unreadableKey = null;
        // 頼むと同期で結果の通知が来ることがあるので、要求を置いた後に呼ぶ。
        this.#requestInspection(sound.id);
        this.#notifyChange();
    }

    /**
     * 前の要求と音を止め、ロードしてあればすぐ鳴らし、なければロードしてから鳴らす。
     * @param {SoundPlayTarget} sound - 一覧の音
     * @param {SoundPlayMode} mode - 鳴らし方
     * @returns {void}
     */
    #start(sound, mode) {
        const key = { id: sound.id, revision: sound.revision };
        this.#request = null;
        this.#unreadableKey = null;
        this.#halt();
        if (this.#loader.isLoaded(key)) {
            this.#play(key, mode);
            this.#notifyChange();
            return;
        }
        const request = { key, mode, phase: 'loading' };
        this.#request = request;
        // 画面が止まる前に「読み込み中」を出せるように、ロードを頼む前に通知する。
        this.#notifyChange();
        this.#loadAndPlay(request);
    }

    /**
     * ロードを待ち、要求がまだ今のものなら、鳴らすか、要求を終える。rejectしない。
     * @param {SoundPlayRequest} request - 待っている要求
     * @returns {Promise<void>}
     */
    async #loadAndPlay(request) {
        let result;
        try {
            result = await this.#loader.load(request.key, () => this.#isCurrent(request));
        } catch (error) {
            console.warn('SoundPlayer: 音を読み込めませんでした。', error);
        }
        if (!this.#isCurrent(request)) {
            return;
        }
        this.#request = null;
        // `'dropped'` が今の要求に返るのは、中身が一覧と違うとき。通知が来るとは限らないので、ここで終える。
        if (result === 'ready') {
            this.#play(request.key, request.mode);
        } else if (result === 'unreadable') {
            this.#unreadableKey = request.key;
        }
        this.#notifyChange();
    }

    /**
     * 待った後の結果を使ってよいか（今の要求か）。
     * @param {SoundPlayRequest} request - 要求
     * @returns {boolean}
     */
    #isCurrent(request) {
        return this.#request === request;
    }

    /**
     * ロードしてある音を鳴らす。
     * @param {SoundKey} key - 音の組
     * @param {SoundPlayMode} mode - 鳴らし方
     * @returns {void}
     */
    #play(key, mode) {
        try {
            if (mode === 'once') {
                this.#engine.playOnce(SOUND_NAME);
            } else {
                const options = mode === 'seam' ? { beforeLoopEndMs: LOOP_SEAM_LEAD_MS } : {};
                this.#engine.playLoop(SOUND_NAME, options);
            }
            this.#played = { key, isLoop: mode !== 'once' };
        } catch (error) {
            console.warn('SoundPlayer: 音を鳴らせませんでした。', error);
        }
    }

    /**
     * 1回鳴らした音とループの音の両方を止める。
     * @returns {void}
     */
    #halt() {
        this.#played = null;
        try {
            this.#engine.stopOnce();
            this.#engine.stopLoop();
        } catch (error) {
            console.warn('SoundPlayer: 音を止められませんでした。', error);
        }
    }

    /**
     * 登録されたすべてのリスナーに通知する。リスナーの例外は1件ずつ捕捉して残りを続ける。
     * @returns {void}
     */
    #notifyChange() {
        for (const listener of this.#listeners) {
            try {
                listener();
            } catch (error) {
                console.warn('SoundPlayer: 変更通知のリスナーで例外が発生しました。', error);
            }
        }
    }
}
