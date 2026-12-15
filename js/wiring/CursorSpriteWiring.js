/**
 * 責務：`asset/sprite/`のカーソルの絵のスプライトJSを読み込み、`<canvas>`へ描いて`cursor`の値にして控え、場面ごとの絵の値を引く配線。
 * 判定・計算の規則は持たない（`CursorSpriteRules`・`CursorSpriteImageRules`・`SpriteIconRules`）。
 */
import {
    listCursorSpriteNames,
    isTurnedCursorSprite,
    resolveSceneSpriteCursor,
} from '../core/CursorSpriteRules.js';
import {
    CURSOR_SPRITE_SIZE,
    resolveCursorSpriteFrame,
    computeCursorSpriteTransform,
    hasVisiblePixel,
    toCursorImageValue,
    resolveImageSetName,
} from '../core/CursorSpriteImageRules.js';
import { pickDrawableSprite, computeSpriteCanvasLayout } from '../core/SpriteIconRules.js';

/**
 * 控えた1つの絵のファイル。`images`は度 → 作った絵（`value`が`null`は、その`scale`で作れなかったことを控えたもの）。
 * @typedef {{sprite: {draw: function(CanvasRenderingContext2D): void}, frame: {left: number, top: number, hotspot: {x: number, y: number}}, images: Map<number, {scale: number, value: string|null}>}} CursorSpriteEntry
 */

/**
 * `CursorSpriteWiring`：カーソルの絵の読み込み・描画・控え。
 * 置いていないファイル・使えない絵は控えに入れず、`resolveCursor`は落ちる順に次の候補・今の形へ進む。
 * 起動時に`load()`を1回だけ呼ぶ。読めて使えると分かるたびに`requestCursorRefresh()`を呼ぶ。
 */
export class CursorSpriteWiring {
    /** @type {function(string): Promise<Object|null>} */
    #loadSpriteModule;
    /** @type {function(function(): void): void} */
    #watchDevicePixelRatio;
    /** @type {function(): void} */
    #requestCursorRefresh;
    /** `cursor`で使う`image-set`の書き方の名前。使えない・`CSS.supports`が無いときは`null`（等倍の`url(…)`）。 @type {string|null} */
    #imageSetName = null;
    /** ファイル名 → 控えた絵のファイル。 @type {Map<string, CursorSpriteEntry>} */
    #entries = new Map();
    /** `console.warn`を出したファイル名（1つのファイルにつき1回）。 @type {Set<string>} */
    #warned = new Set();

    /**
     * 受け取った関数を控え、`CSS.supports`があれば`image-set`の書き方を決める。読み込みは始めない。
     * @param {{loadSpriteModule: function(string): Promise<Object|null>, watchDevicePixelRatio: function(function(): void): void, requestCursorRefresh: function(): void}} deps 注入する関数。
     */
    constructor({ loadSpriteModule, watchDevicePixelRatio, requestCursorRefresh }) {
        this.#loadSpriteModule = loadSpriteModule;
        this.#watchDevicePixelRatio = watchDevicePixelRatio;
        this.#requestCursorRefresh = requestCursorRefresh;
        if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
            this.#imageSetName = resolveImageSetName((value) => CSS.supports('cursor', value));
        }
    }

    /**
     * カーソルの絵を全部並行して読みにいき、`devicePixelRatio`の変化を購読する。起動時に1回だけ呼ぶ。
     * 無いファイルは知らせない。`devicePixelRatio`が変わったら`requestCursorRefresh()`を呼ぶだけで、作り直しは使うときに行う。
     * @returns {void}
     */
    load() {
        for (const name of listCursorSpriteNames()) {
            this.#loadOne(name);
        }
        this.#watchDevicePixelRatio(() => this.#requestCursorRefresh());
    }

    /**
     * 場面の`cursor`の値を求める。読み込みの前・途中でも呼んでよい（控えが無ければ`baseCursor`）。
     * @param {import('../core/CursorSceneRules.js').CursorScene|null} scene カーソルの場面
     * @param {string} baseCursor 今の形（`resolveSceneCursor`の戻り値）
     * @returns {string} CSSの`cursor`の値
     */
    resolveCursor(scene, baseCursor) {
        return resolveSceneSpriteCursor(scene, baseCursor, (name, degrees) => this.#findImage(name, degrees));
    }

    /**
     * 使えない絵のファイル名を、1つのファイルにつき1回だけ1行`console.warn`する。
     * @param {string} name ファイル名
     * @param {string} reason 理由
     * @returns {void}
     */
    #warnOnce(name, reason) {
        if (this.#warned.has(name)) return;
        this.#warned.add(name);
        console.warn(`CursorSpriteWiring: ${name}.js ${reason}。カーソルの絵に使いません。`);
    }

    /**
     * 今の`<canvas>`の配置（`scale`・`pixelSize`）。`image-set`が使えない書き方のときは等倍（`devicePixelRatio`を1とみなす）。
     * @returns {{scale: number, pixelSize: number}}
     */
    #currentLayout() {
        const dpr = this.#imageSetName === null ? 1 : window.devicePixelRatio;
        return computeSpriteCanvasLayout(CURSOR_SPRITE_SIZE, dpr);
    }

    /**
     * 1つのファイルを読み、使える絵なら0°の絵を1枚作って控えに入れ、`requestCursorRefresh()`を呼ぶ。
     * 使えないと分かったら`console.warn`を1行出して控えに入れない。
     * @param {string} name ファイル名
     * @returns {Promise<void>}
     */
    async #loadOne(name) {
        const moduleNamespace = await this.#loadSpriteModule(name);
        if (moduleNamespace === null) return;
        const sprite = pickDrawableSprite(moduleNamespace);
        if (sprite === null) {
            this.#warnOnce(name, 'は描ける形ではありません');
            return;
        }
        const turned = isTurnedCursorSprite(name);
        const frame = resolveCursorSpriteFrame(sprite.bounds, turned);
        if (frame === null) {
            this.#warnOnce(name, 'の bounds が読めません');
            return;
        }
        const entry = { sprite, frame, images: new Map() };
        const layout = this.#currentLayout();
        const scale = layout.scale;
        const value = this.#createImageValue(entry, 0, layout);
        if (value === null) {
            this.#warnOnce(name, 'を描けない、または何も描かれません');
            return;
        }
        entry.images.set(0, { scale, value });
        this.#entries.set(name, entry);
        this.#requestCursorRefresh();
    }

    /**
     * 控えから絵の値を引く（`resolveSceneSpriteCursor`へ渡す関数）。
     * 今の`scale`の控えがあればそれ。無ければ作る。作れないときは前の`scale`の絵があればそれ、無ければ`null`を、今の`scale`の結果として控える。
     * @param {string} name ファイル名
     * @param {number} degrees 絵の向き（度）
     * @returns {string|null} `cursor`の絵の値。使えなければ`null`
     */
    #findImage(name, degrees) {
        const entry = this.#entries.get(name);
        if (entry === undefined) return null;
        const layout = this.#currentLayout();
        const scale = layout.scale;
        const cached = entry.images.get(degrees);
        if (cached !== undefined && cached.scale === scale) return cached.value;
        const created = this.#createImageValue(entry, degrees, layout);
        if (created !== null) {
            entry.images.set(degrees, { scale, value: created });
            return created;
        }
        this.#warnOnce(name, `を${degrees}°で描けない、または何も描かれません`);
        const value = cached !== undefined ? cached.value : null;
        entry.images.set(degrees, { scale, value });
        return value;
    }

    /**
     * DOMに入れない`<canvas>`へ絵を描き、`cursor`の値（絵の部分）にする。
     * 描く途中で例外が出る・32×32のどの画素も透明なときは`null`。空の判定は画素の座標で行うので、`draw`が変えた変換に左右されない。
     * @param {CursorSpriteEntry} entry 控えた絵のファイル
     * @param {number} degrees 絵の向き（度）
     * @param {{scale: number, pixelSize: number}} layout 呼び出し側が1回求めた`<canvas>`の配置（`scale`と`pixelSize`は同じ計算から来る）
     * @returns {string|null} `cursor`の絵の値。作れなければ`null`
     */
    #createImageValue(entry, degrees, layout) {
        const scale = layout.scale;
        try {
            const canvas = document.createElement('canvas');
            canvas.width = layout.pixelSize;
            canvas.height = layout.pixelSize;
            const ctx = canvas.getContext('2d');
            const t = computeCursorSpriteTransform(entry.frame, degrees, scale);
            ctx.setTransform(t.a, t.b, t.c, t.d, t.e, t.f);
            entry.sprite.draw(ctx);
            const data = ctx.getImageData(0, 0, layout.pixelSize, layout.pixelSize).data;
            if (!hasVisiblePixel(data)) return null;
            return toCursorImageValue({
                dataUrl: canvas.toDataURL('image/png'),
                hotspot: entry.frame.hotspot,
                scale,
                imageSetName: this.#imageSetName,
            });
        } catch (error) {
            return null;
        }
    }
}
