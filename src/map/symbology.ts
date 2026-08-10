import SimpleLineSymbol from '@arcgis/core/symbols/SimpleLineSymbol'
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol'
import type Symbol from '@arcgis/core/symbols/Symbol'

/**
 * Visual vocabulary for the map, shared by every layer builder. Kept in one
 * place so "what does affected/isolated actually look like" is a single
 * source of truth instead of scattered magic colors.
 */
export const COLORS = {
  normalPipe: [96, 125, 139] as const, // slate blue-grey
  affectedPipe: [217, 48, 37] as const, // red
  failedAsset: [183, 28, 28] as const, // dark red, the exact failure point
  normalNode: [69, 90, 100] as const,
  source: [21, 101, 192] as const, // blue
  affectedNode: [217, 48, 37] as const,
  normalCustomer: [67, 160, 71] as const, // green
  affectedCustomer: [239, 108, 0] as const, // amber
  valveOpen: [56, 142, 60] as const,
  valveClosed: [183, 28, 28] as const,
  hydrant: [251, 140, 0] as const,
}

export type AssetVisualState = 'normal' | 'affected' | 'failed'

export function pipeSymbol(state: AssetVisualState): SimpleLineSymbol {
  if (state === 'failed') {
    return new SimpleLineSymbol({
      color: [...COLORS.failedAsset, 1],
      width: 5,
      style: 'short-dash',
    })
  }
  if (state === 'affected') {
    return new SimpleLineSymbol({
      color: [...COLORS.affectedPipe, 0.85],
      width: 3,
      style: 'dash',
    })
  }
  return new SimpleLineSymbol({
    color: [...COLORS.normalPipe, 0.9],
    width: 3,
  })
}

export function nodeSymbol(
  kind: 'junction' | 'source' | 'hydrant',
  state: AssetVisualState,
): SimpleMarkerSymbol {
  if (state === 'failed') {
    return new SimpleMarkerSymbol({
      color: COLORS.failedAsset,
      size: 16,
      style: 'x',
      outline: { color: COLORS.failedAsset, width: 2 },
    })
  }
  if (kind === 'source') {
    return new SimpleMarkerSymbol({
      color: state === 'affected' ? COLORS.affectedNode : COLORS.source,
      size: 14,
      style: 'diamond',
      outline: { color: [255, 255, 255], width: 1.5 },
    })
  }
  if (kind === 'hydrant') {
    return new SimpleMarkerSymbol({
      color: state === 'affected' ? COLORS.affectedNode : COLORS.hydrant,
      size: 10,
      style: 'triangle',
      outline: { color: [255, 255, 255], width: 1 },
    })
  }
  return new SimpleMarkerSymbol({
    color: state === 'affected' ? COLORS.affectedNode : COLORS.normalNode,
    size: 8,
    style: 'circle',
    outline: { color: [255, 255, 255], width: 1 },
  })
}

export function customerSymbol(state: AssetVisualState): SimpleMarkerSymbol {
  return new SimpleMarkerSymbol({
    color: state === 'affected' ? COLORS.affectedCustomer : COLORS.normalCustomer,
    size: 7,
    style: 'circle',
    outline: { color: [255, 255, 255], width: 1 },
  })
}

export function valveSymbol(
  isOpen: boolean,
  state: AssetVisualState,
): SimpleMarkerSymbol {
  return new SimpleMarkerSymbol({
    color: state === 'failed'
      ? COLORS.failedAsset
      : isOpen
        ? COLORS.valveOpen
        : COLORS.valveClosed,
    size: 11,
    style: 'square',
    outline: { color: [255, 255, 255], width: 1.5 },
  })
}

export type AnySymbol = Symbol
