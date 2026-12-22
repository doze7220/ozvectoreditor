/**
 * 責務: ListIconRules（一覧のアイコンのファイル名の一覧・一辺・根へ書く名前と値の形）の規則を確かめる。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    LIST_ICON_SIZE,
    LIST_ICON_NAMES,
    toListIconClassName,
    toListIconPropertyName,
    toListIconImageValue,
} from '../../../js/common/core/ListIconRules.js';
import { isSpriteIconFileName, computeSpriteCanvasLayout } from '../../../js/common/core/SpriteIconRules.js';

test('LIST_ICON_NAMES: 15個・重複なし・凍結・list- で始まる・ファイル名として受理できる', () => {
    assert.equal(LIST_ICON_NAMES.length, 15);
    assert.equal(new Set(LIST_ICON_NAMES).size, LIST_ICON_NAMES.length);
    assert.ok(Object.isFrozen(LIST_ICON_NAMES));
    for (const name of LIST_ICON_NAMES) {
        assert.ok(name.startsWith('list-'), name);
        assert.ok(isSpriteIconFileName(name), name);
    }
});

test('LIST_ICON_SIZE は 16', () => {
    assert.equal(LIST_ICON_SIZE, 16);
});

test('クラス名・プロパティ名・画像の値の形', () => {
    assert.equal(toListIconClassName('list-export'), 'has-list-export');
    assert.equal(toListIconPropertyName('list-export'), '--sprite-list-export');
    assert.equal(toListIconImageValue('data:image/png;base64,AAAA'), 'url("data:image/png;base64,AAAA")');
});

test('computeSpriteCanvasLayout(LIST_ICON_SIZE, dpr) の画素数', () => {
    assert.equal(computeSpriteCanvasLayout(LIST_ICON_SIZE, 1).pixelSize, 16);
    assert.equal(computeSpriteCanvasLayout(LIST_ICON_SIZE, 1.25).pixelSize, 20);
    assert.equal(computeSpriteCanvasLayout(LIST_ICON_SIZE, 2).pixelSize, 32);
});
