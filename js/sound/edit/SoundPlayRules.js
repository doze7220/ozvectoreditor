/**
 * 責務: 鳴らす操作の規則（押せるボタン・`Space` とダブルクリックの動き・一覧の行の印・中央の表示）を、状態を持たない関数として提供する。
 * 鳴らす状態と種類の調べの結果は持たず、引数で受ける。引数は書き換えない。
 */

/**
 * `.chip.json` の種類と誤りを調べた結果。`null` は、まだ調べていない・`.chip.json` でない。
 * `'outdated'` は、保存先の中身が一覧より新しく、一覧の音としては使えないことを表す。
 * 渡す側は、今の一覧の `revision` の音を調べた結果だけを渡す（本ファイルは新旧を比べない）。
 * 中身が一覧より新しいと分かった `'outdated'` は例外で、一覧が追いつくまで渡す。
 * @typedef {{status: 'ok', chipKind: string}
 *   | {status: 'error', reason: string}
 *   | {status: 'unreadable'}
 *   | {status: 'outdated'}
 *   | null} SoundInspection
 */

/**
 * 音の中身を見分ける組。
 * @typedef {Object} SoundKey
 * @property {string} id - 音の識別子
 * @property {number} revision - 中身を書くたびに1増える数
 */

/**
 * 規則が見る音（一覧の音 `SoundListItem` のうち使う値）。
 * @typedef {Object} SoundPlayTarget
 * @property {string} id - 音の識別子
 * @property {number} revision - 中身を書くたびに1増える数
 * @property {string} kind - 音のファイルの種類（`'chip'`・`'mp3'`・`'wav'`）
 */

/**
 * 鳴らすボタンが押せるか（「止める」はいつも押せるので含まない）。
 * @typedef {Object} SoundPlayButtons
 * @property {boolean} once - 「1回鳴らす」
 * @property {boolean} loop - 「ループで流す」
 * @property {boolean} seam - 「つなぎ目を聞く」
 */

/**
 * 一覧の行の印。
 * @typedef {Object} SoundRowMark
 * @property {string} displayKind - 札に出す種類（調べ終わった `.chip.json` はその中の種類、ほかは音のファイルの種類）
 * @property {boolean} hasError - 誤りの札を出すか
 * @property {boolean} isLooping - 流れている音の印を出すか
 */

/**
 * 中央の表示に使う、鳴らす側の状態。
 * @typedef {Object} SoundPlayerState
 * @property {SoundKey|null} loopingSound - ループで流れている音の組
 * @property {boolean} isLoading - 鳴らす要求が待っているか（調べ中と読み込み中）
 * @property {SoundKey|null} unreadableSound - 中身を読み出せなかった音の組
 */

/**
 * 中央の表示。
 * @typedef {Object} SoundPlayView
 * @property {SoundPlayButtons} buttons - 押せるボタン
 * @property {boolean} isLoopPressed - 「ループで流す」を押し込むか
 * @property {string|null} displayKind - 種類の表示。選んでいなければ `null`
 * @property {string|null} errorReason - 誤りの理由
 * @property {'loading'|'unreadable'|null} status - 状況の1行に出す物
 */

/** 「つなぎ目を聞く」で、ループの終わりから手前へ戻る長さ（ミリ秒）。 */
export const LOOP_SEAM_LEAD_MS = 3000;

/**
 * 2つの組が同じ音の同じ中身か。
 * @param {SoundKey|null} a - 組
 * @param {SoundKey|null} b - 組
 * @returns {boolean} どちらかが `null` なら `false`
 */
export function isSameSoundKey(a, b) {
    return Boolean(a) && Boolean(b) && a.id === b.id && a.revision === b.revision;
}

/**
 * 鳴らすボタンが押せるか。ボタンの表示も、鳴らす操作の受理もこの関数で決める。
 * @param {Object} params
 * @param {SoundPlayTarget|null} params.sound - 選んでいる音
 * @param {SoundInspection} params.inspection - その音を調べた結果
 * @param {boolean} params.isLocked - 一覧が読み込み中か処理中か
 * @returns {SoundPlayButtons} 知らない種類は「1回鳴らす」だけ押せる
 */
export function resolveSoundPlayButtons({ sound, inspection, isLocked }) {
    if (!sound || isLocked) return { once: false, loop: false, seam: false };
    if (sound.kind === 'mp3' || sound.kind === 'wav') return { once: true, loop: true, seam: true };
    if (sound.kind === 'chip') {
        if (inspection?.status !== 'ok') return { once: false, loop: false, seam: false };
        const isSong = inspection.chipKind === 'song';
        return { once: true, loop: isSong, seam: isSong };
    }
    return { once: true, loop: false, seam: false };
}

/**
 * `Space`・ダブルクリックで何をするか。
 * @param {Object} params
 * @param {SoundPlayTarget|null} params.sound - 対象の音（一覧に無ければ `null`）
 * @param {SoundInspection} params.inspection - その音を調べた結果
 * @param {boolean} params.isLooping - その音がループで流れているか
 * @param {boolean} params.isLocked - 一覧が読み込み中か処理中か
 * @returns {'stop'|'none'|'once'|'loop'|'inspect'} `'inspect'` は、調べ（直し）てから `resolveInspectedAction` で決める
 */
export function resolveSoundActivation({ sound, inspection, isLooping, isLocked }) {
    if (isLooping) return 'stop';
    if (isLocked || !sound) return 'none';
    if (sound.kind !== 'chip') return 'once';
    if (inspection?.status === 'error') return 'none';
    return resolveInspectedAction(inspection) ?? 'inspect';
}

/**
 * 調べ終わった `.chip.json` の要求を、どう鳴らすか。
 * @param {SoundInspection} inspection - 調べた結果
 * @returns {'once'|'loop'|null} 鳴らせない結果（未調査・誤り・取り出せない・`'outdated'`）は `null`
 */
export function resolveInspectedAction(inspection) {
    if (inspection?.status !== 'ok') return null;
    return inspection.chipKind === 'song' ? 'loop' : 'once';
}

/**
 * 一覧の行の印。
 * @param {Object} params
 * @param {SoundPlayTarget} params.sound - 行の音
 * @param {SoundInspection} params.inspection - その音を調べた結果
 * @param {SoundKey|null} params.loopingSound - ループで流れている音の組
 * @returns {SoundRowMark}
 */
export function resolveSoundRowMark({ sound, inspection, loopingSound }) {
    const chipInspection = sound.kind === 'chip' ? inspection : null;
    return {
        displayKind: chipInspection?.status === 'ok' ? chipInspection.chipKind : sound.kind,
        hasError: chipInspection?.status === 'error',
        isLooping: isSameSoundKey(sound, loopingSound)
    };
}

/**
 * 中央の表示。
 * @param {Object} params
 * @param {{loading: boolean, busy: boolean, selectedSound: SoundPlayTarget|null}} params.state - 一覧の状態
 * @param {SoundInspection} params.inspection - 選んでいる音を調べた結果
 * @param {SoundPlayerState} params.player - 鳴らす側の状態
 * @returns {SoundPlayView} 状況は「読み込み中」を先に見る。「読み込み中」は選んでいる音によらない
 */
export function resolveSoundPlayView({ state, inspection, player }) {
    const sound = state.selectedSound;
    const buttons = resolveSoundPlayButtons({ sound, inspection, isLocked: state.loading || state.busy });
    const mark = sound ? resolveSoundRowMark({ sound, inspection, loopingSound: player.loopingSound }) : null;

    let status = null;
    if (player.isLoading) {
        status = 'loading';
    } else if (sound && (isSameSoundKey(sound, player.unreadableSound)
        || (sound.kind === 'chip' && inspection?.status === 'unreadable'))) {
        status = 'unreadable';
    }

    return {
        buttons,
        isLoopPressed: mark !== null && mark.isLooping,
        displayKind: mark === null ? null : mark.displayKind,
        errorReason: mark !== null && mark.hasError ? inspection.reason : null,
        status
    };
}
