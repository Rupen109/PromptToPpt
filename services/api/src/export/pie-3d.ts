import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'

/**
 * A 3D pie, as PowerPoint makes it: the chart library writes flat pies only, so the pies that asked for 3D (chart-style.ts canThreeD) are turned into PowerPoint's own `pie3DChart` after
 * the file is built (`which`: the chart's number in the deck, as for scatter-trend.ts). The slices, colours and figures are the flat pie's own.
 */
export function pies3D(file: Buffer, which: ReadonlySet<number>): Buffer {
  if (!which.size) return file
  const files = unzipSync(new Uint8Array(file))
  const charts = Object.keys(files).filter((f) => /^ppt\/charts\/chart\d+\.xml$/.test(f)).sort((a, b) => Number(/(\d+)\.xml$/.exec(a)![1]) - Number(/(\d+)\.xml$/.exec(b)![1]))
  let changed = false
  for (const n of which) {
    const name = charts[n - 1]
    const xml = name && files[name] ? strFromU8(files[name]!) : null
    if (!name || !xml) continue
    const next = pie3DXml(xml)
    if (next !== xml) { files[name] = strToU8(next); changed = true }
  }
  return changed ? Buffer.from(zipSync(files)) : file
}

/** one pie chart's XML as a 3D pie: the chart element becomes `pie3DChart` (no first-slice angle) and the chart gets its 3D view (tilted, rotated so the first slice starts at the top) */
export function pie3DXml(xml: string): string {
  if (!/<c:pieChart>/.test(xml) || /<c:pie3DChart>/.test(xml)) return xml
  return xml
    .replace(/<c:pieChart>/, '<c:pie3DChart>').replace(/<\/c:pieChart>/, '</c:pie3DChart>')
    .replace(/<c:firstSliceAng[^>]*\/>/, '')
    .replace(/<c:plotArea>/, '<c:view3D><c:rotX val="40"/><c:rotY val="0"/><c:rAngAx val="0"/><c:perspective val="30"/></c:view3D><c:plotArea>')
}
