/**
 * Exact OpenCV ArUco DICT_4X4_50 marker bitmaps for IDs 0..3.
 *
 * Derived directly from OpenCV 4.x `DICT_4X4_1000_BYTES` (rows 0..3, rotation 0):
 *   ID 0: { 181, 50 }  -> 1011 0101 0011 0010
 *   ID 1: { 15,  154 } -> 0000 1111 1001 1010
 *   ID 2: { 51,  45 }  -> 0011 0011 0010 1101
 *   ID 3: { 153, 70 }  -> 1001 1001 0100 0110
 *
 * Bit convention (matches cv2.aruco.generateImageMarker):
 *   1 = white cell, 0 = black cell, surrounded by a 1-cell black (0) border -> 6x6 grid.
 */

export type ArucoMarkerId = 0 | 1 | 2 | 3

const DICT_4X4_50_BYTES: Record<ArucoMarkerId, readonly [number, number]> = {
  0: [181, 50],
  1: [15, 154],
  2: [51, 45],
  3: [153, 70],
}

/**
 * Returns a 6x6 binary matrix (rows top-to-bottom, cols left-to-right)
 * where `0` = black cell and `1` = white cell.
 */
export function getAruco4x4Matrix(id: ArucoMarkerId): number[][] {
  const [b0, b1] = DICT_4X4_50_BYTES[id]
  const bits: number[] = []

  for (const byte of [b0, b1]) {
    for (let mask = 1 << 7; mask > 0; mask >>= 1) {
      bits.push((byte & mask) !== 0 ? 1 : 0)
    }
  }

  const matrix: number[][] = []
  for (let r = 0; r < 6; r++) {
    const row: number[] = []
    for (let c = 0; c < 6; c++) {
      if (r === 0 || r === 5 || c === 0 || c === 5) {
        row.push(0)
      } else {
        row.push(bits[(r - 1) * 4 + (c - 1)] ?? 0)
      }
    }
    matrix.push(row)
  }

  return matrix
}
