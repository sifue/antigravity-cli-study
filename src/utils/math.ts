/**
 * 3Dグラフィックスや物理シミュレーションに関する純粋な数学的ユーティリティ関数群
 */

/**
 * 3次元ベクトルを表すシンプルなインターフェース
 */
export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

/**
 * Y軸まわりの回転（カメラ回転など）を適用して、2D投影面と奥行きから3D座標を計算する
 * @param x 投影面のX座標
 * @param y 投影面のY座標
 * @param z 奥行き（Z方向の揺らぎ）
 * @param angle Y軸まわりの回転角度（ラジアン）
 */
export function rotateY3D(x: number, y: number, z: number, angle: number): Vector3D {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  
  // Y軸まわりの回転公式
  // X = x * cos(a) - z * sin(a)
  // Z = x * sin(a) + z * cos(a)
  // Y = y
  return {
    x: x * cosA - z * sinA,
    y: y,
    z: x * sinA + z * cosA
  };
}

/**
 * 値を指定した境界内にクランプ（制限）する
 * @param val 対象の値
 * @param min 最小値
 * @param max 最大値
 */
export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * 3Dベクトルを指定した範囲内にクランプする
 * @param pos 対象の3D座標
 * @param boundaryX X方向の境界（絶対値）
 * @param boundaryY Y方向の境界（絶対値）
 * @param boundaryZ Z方向의 境界（絶対値）
 * @param buffer 境界の壁から残すバッファ値
 */
export function clampVector3D(
  pos: Vector3D,
  boundaryX: number,
  boundaryY: number,
  boundaryZ: number,
  buffer: number = 0
): Vector3D {
  return {
    x: clamp(pos.x, -boundaryX + buffer, boundaryX - buffer),
    y: clamp(pos.y, -boundaryY + buffer, boundaryY - buffer),
    z: clamp(pos.z, -boundaryZ + buffer, boundaryZ - buffer)
  };
}
