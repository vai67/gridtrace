import type MapView from '@arcgis/core/views/MapView'
import type { ClickEvent } from '@arcgis/core/views/input/types'
import type { AssetId } from '@/network/types'
import type { MapAssetKind } from './layers'

export interface AssetHit {
  kind: MapAssetKind
  id: AssetId
}

/**
 * Resolves a view click event to the topmost recognized asset graphic, if
 * any. hitTest returns results ordered front-to-back, so results[0] is what
 * the user visually clicked — this is why valves/nodes (added to layers
 * added later, rendered on top) win over the pipe line beneath them.
 */
export async function resolveAssetHit(
  view: MapView,
  event: ClickEvent,
): Promise<AssetHit | null> {
  const response = await view.hitTest(event)
  for (const result of response.results) {
    if (result.type !== 'graphic') continue
    const attributes = result.graphic.attributes as
      | { assetKind?: MapAssetKind; assetId?: AssetId }
      | undefined
    if (attributes?.assetKind && attributes.assetId) {
      return { kind: attributes.assetKind, id: attributes.assetId }
    }
  }
  return null
}
