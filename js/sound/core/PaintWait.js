/**
 * 責務: 画面が描かれるまで待つ関数を、注入されたフレームの予約とタイマーから作る。
 */

/** フレームの後、描画を済ませるために譲る時間（ミリ秒）。 */
const AFTER_FRAME_DELAY_MS = 0;

/** フレームが来ないときに先へ進むまでの時間（ミリ秒）。 */
const FALLBACK_DELAY_MS = 100;

/**
 * 画面が描かれるまで待つ関数を作る。
 * 画面が止まる処理（音の波形の組み立てなど）の前に待つと、直前に書いた表示が画面に出てから止まる。
 * フレームのコールバックは描画の前に呼ばれるので、その後にタイマーでもう一度譲る。
 * 裏のタブではフレームが来ないので、別のタイマーでも先へ進み、待ったまま止まらないようにする。
 * @param {Object} deps - 注入する依存
 * @param {(callback: () => void) => void} deps.requestFrame - 次の描画フレームにコールバックを呼ばせる関数
 * @param {(callback: () => void, delayMs: number) => void} deps.setTimer - 指定の時間の後にコールバックを呼ばせる関数
 * @returns {() => Promise<void>} 呼ぶたびに、描かれるまで待つ Promise を返す
 */
export function createPaintWaiter({ requestFrame, setTimer }) {
    return () => new Promise((resolve) => {
        requestFrame(() => setTimer(() => resolve(), AFTER_FRAME_DELAY_MS));
        setTimer(() => resolve(), FALLBACK_DELAY_MS);
    });
}
