/**
 * 責務: 音のエンジン（`oz/sound.js` の `Assets`・`Sound`）の呼び出しを薄く包む。
 * 判断・状態を持たない。
 */

/**
 * ■ この決まりを守る側は本ファイル
 *   - `oz/sound.js` を import してよいのは本ファイルだけ。ほかは、`createSoundEngine()` が返す口を注入で受ける。
 *   - 起動のときに読み込む形（ふつうの `import`）にする。後から読み込むと、それより前の入力が数えられず、
 *     最初の1回が鳴らないおそれがある（`oz/ENGINE_API.md` 21章「最初の入力まで」）。
 *   - 判断・状態を置かない（`window` が要るため `node --test` から import できず、テストが無い）。
 */

import { Assets, Sound } from '../../../oz/sound.js';

/**
 * 音のエンジンの口。
 * @typedef {Object} SoundEngine
 * @property {(name: string, source: (string|Object)) => Promise<void>} load 名前に音をロードする
 * @property {(data: *) => Promise<{kind: (string|null), error: (string|null)}>} inspectChip ピコピコ音のデータの種類と誤りを調べる
 * @property {(name: string) => void} playOnce 1回鳴らす
 * @property {() => void} stopOnce 1回鳴らした音をすべて止める
 * @property {(name: string, options: {beforeLoopEndMs?: number}) => void} playLoop ループで流す
 * @property {() => void} stopLoop ループで流している音を止める
 * @property {(ratio: number) => void} setVolume 全体の音量（0〜1）を変える
 */

/**
 * 音のエンジンの口を作る。
 * @returns {SoundEngine}
 */
export function createSoundEngine() {
    return {
        /**
         * 名前に音をロードする（20章「`Assets.load`」）。
         * @param {string} name 音の名前
         * @param {string|Object} source 音声ファイルの URL か、ピコピコ音のデータ
         * @returns {Promise<void>}
         */
        load: (name, source) => Assets.load({ sounds: { [name]: source } }),
        /**
         * 種類と誤りを調べる（20章「データを調べる（`Assets.chipInfo`）」）。
         * @param {*} data ピコピコ音のデータ
         * @returns {Promise<{kind: (string|null), error: (string|null)}>}
         */
        inspectChip: (data) => Assets.chipInfo(data),
        /**
         * 1回鳴らす（21章「SE」）。
         * @param {string} name 音の名前
         * @returns {void}
         */
        playOnce: (name) => Sound.playSe(name),
        /**
         * 1回鳴らした音を止める（21章「SE」）。
         * @returns {void}
         */
        stopOnce: () => Sound.stopSe(),
        /**
         * ループで流す（21章「BGM」）。
         * @param {string} name 音の名前
         * @param {{beforeLoopEndMs?: number}} options 鳴らし始める位置
         * @returns {void}
         */
        playLoop: (name, options) => Sound.playBgm(name, options),
        /**
         * ループで流している音を止める（21章「BGM」）。
         * @returns {void}
         */
        stopLoop: () => Sound.stopBgm(),
        /**
         * 全体の音量を変える（21章「音量」）。
         * @param {number} ratio 0〜1の音量
         * @returns {void}
         */
        setVolume: (ratio) => {
            Sound.masterVolume = ratio;
        }
    };
}
