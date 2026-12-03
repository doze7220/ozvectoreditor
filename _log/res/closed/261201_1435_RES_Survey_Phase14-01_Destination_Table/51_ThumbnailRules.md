# `51_ThumbnailRules.md`（`./_doc/arch/51_ThumbnailRules.md` 1〜9行の項目の行き先）

元の資料: `./_doc/arch/51_ThumbnailRules.md`
表が覆う行の範囲: 1〜9行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 51-001 | 1「図形の一覧のサムネイルの収め方」 | ThumbnailRules.jsの責務（収め方・線の太さの下限・描き直すかの判定を状態を持たない関数として提供する） | 消す:ソース | `js/core/ThumbnailRules.js` 先頭の責務定義（流れの参照は3章28.） |  |  |
| 51-002 | 1「（Phase 11-02で新設。」 | 新設のPhaseの記録 | 消す:経緯 |  |  |  |
| 51-003 | 2「**公開**：`THUMBNAIL_SIZE_PX`」 | 公開する定数・関数の一覧と、THUMBNAIL_SIZE_PXの値28 | 消す:ソース | `js/core/ThumbnailRules.js` `THUMBNAIL_SIZE_PX` JSDoc（コード） | 16_test.md:250 |  |
| 51-004 | 2「枠の正方形の1辺（CSSピクセル）の唯一の定義」 | THUMBNAIL_SIZE_PXは枠の1辺（CSSピクセル）の唯一の定義 | 消す:ソース | `js/core/ThumbnailRules.js` `THUMBNAIL_SIZE_PX` JSDoc |  |  |
| 51-005 | 2「`ItemListPanel`のサムネイルのCSS上の大きさと」 | THUMBNAIL_SIZE_PXはItemListPanelのサムネイルの大きさとThumbnailRendererの内部バッファの元になる | 消す:ソース | `js/wiring/ItemListWiring.js` `constructor`（`thumbnailSize: THUMBNAIL_SIZE_PX`）・`js/core/ThumbnailRenderer.js` `drawThumbnail`（コード） |  |  |
| 51-006 | 2「非公開の定数：余白2px・線の太さの下限1px」 | 非公開の定数（余白2px・線の太さの下限1px） | 消す:ソース | `js/core/ThumbnailRules.js` `THUMBNAIL_PADDING_PX`・`js/core/ThumbnailRules.js` `THUMBNAIL_MIN_STROKE_PX` JSDoc（コード） |  |  |
| 51-007 | 3「**`computeThumbnailFit(bounds)`**：」 | computeThumbnailFitはSpriteFitRules.computeSpriteFitTransform(bounds, 28, 28, 2)をそのまま使う（拡大も行う・大きさ0の向きは倍率の制約にしない・nullなら描かない） | 消す:ソース | `js/core/ThumbnailRules.js` `computeThumbnailFit`（コード）・`js/core/SpriteFitRules.js` `computeSpriteFitTransform` JSDoc |  |  |
| 51-008 | 3「`bounds`は`ShapeExtentReader.getShapeBounds(shape)`」 | boundsはShapeExtentReader.getShapeBounds(shape)（線の太さを含む外枠） | 消す:ソース | `js/core/ThumbnailRules.js` `computeThumbnailFit` JSDoc @param bounds・`js/wiring/ItemListWiring.js` `#drawVisibleThumbnails`（コード） |  |  |
| 51-009 | 3「小さい図形も枠いっぱいに大きく描く」 | 小さい図形も枠いっぱいに大きく描く | 移す:JSDoc | `js/core/ThumbnailRules.js` `computeThumbnailFit` |  |  |
| 51-010 | 3「（発注者の決定）」 | 決定の出どころを述べる語（発注者の決定） | 消す:経緯 |  |  |  |
| 51-011 | 4「**`resolveThumbnailStrokeWidth(strokeWidth, scale)`**」 | 枠の上でstrokeWidth×scaleが1px未満なら1/scale、それ以外はstrokeWidth。scaleが正の有限でない・1/scaleが有限でないときはstrokeWidthのまま | 消す:ソース | `js/core/ThumbnailRules.js` `resolveThumbnailStrokeWidth` JSDoc |  |  |
| 51-012 | 4「下限で太くした線は外枠より片側0.5pxまで広がるが」 | 下限で太くした線は外枠より片側0.5pxまで広がるが、余白2pxの内側に収まる | 移す:JSDoc | `js/core/ThumbnailRules.js` `resolveThumbnailStrokeWidth` |  |  |
| 51-013 | 5「**`buildThumbnailKey(shapeData, pixelRatio)`**：」 | buildThumbnailKeyは<pixelRatio>\|<JSON.stringify(shapeData)>の文字列 | 消す:ソース | `js/core/ThumbnailRules.js` `buildThumbnailKey`（コード） |  |  |
| 51-014 | 5「図形はドラッグ等でその場で書き換わるため」 | 鍵を図形の今の内容（toJSON()）とdevicePixelRatioから作る理由（図形はドラッグ等でその場で書き換わり、インスタンスの一致では描き直しを判定できない） | 移す:JSDoc | `js/core/ThumbnailRules.js` `buildThumbnailKey` |  |  |
| 51-015 | 5「`needsThumbnailRedraw(drawnKey, key)`は、最後に」 | needsThumbnailRedrawは、最後に描いた鍵が無い（undefined）か今の鍵と違うときに真 | 消す:ソース | `js/core/ThumbnailRules.js` `needsThumbnailRedraw` JSDoc |  |  |
| 51-016 | 5「鍵を持つのは`wiring/ItemListWiring`」 | 鍵を持つのはItemListWiring（WeakMap<HTMLCanvasElement, string>。行の要素が捨てられれば一緒に消える） | 消す:ソース | `js/wiring/ItemListWiring.js` `#drawnKeys` JSDoc |  |  |
| 51-017 | 6「**読むもの**：渡された値だけ。」 | 渡された値だけを読み、importはSpriteFitRulesのみ（core/の規則どうしで循環しない） | 消す:ソース | `js/core/ThumbnailRules.js` import（コード） |  |  |
| 51-018 | 7「**知らないこと**：DOM・図形クラス」 | DOM・図形クラス・図形種別・VectorModelを知らず、状態を持たない | 消す:ソース | `js/core/ThumbnailRules.js` 先頭の責務定義・import（コード） |  |  |
| 51-019 | 8「**使う側**：`core/ThumbnailRenderer`」 | 使う側はThumbnailRenderer（THUMBNAIL_SIZE_PX・computeThumbnailFit・resolveThumbnailStrokeWidth）とItemListWiring（THUMBNAIL_SIZE_PX・buildThumbnailKey・needsThumbnailRedraw） | 消す:ソース | `js/core/ThumbnailRenderer.js`・`js/wiring/ItemListWiring.js` import（コード） |  |  |
| 51-020 | 9「**テスト**：`test/core/ThumbnailRules.test.js」 | ThumbnailRules.test.jsが規則を確かめている | 消す:ソース | `test/core/ThumbnailRules.test.js` 先頭の責務定義 |  |  |
| 51-021 | 9「（10件。`_doc/arch/16_test.md`）」 | テストの件数の記録 | 消す:経緯 |  |  |  |
