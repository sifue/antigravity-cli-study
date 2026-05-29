import { describe, it, expect } from 'vitest';
import { rotateY3D, clamp, clampVector3D } from '../../src/utils/math';

describe('math utilities', () => {
  describe('clamp', () => {
    it('範囲内の値はそのまま返す', () => {
      expect(clamp(5, 0, 10)).toBe(5);
    });

    it('最小値未満の値は最小値を返す', () => {
      expect(clamp(-5, 0, 10)).toBe(0);
    });

    it('最大値を超える値は最大値を返す', () => {
      expect(clamp(15, 0, 10)).toBe(10);
    });
  });

  describe('rotateY3D', () => {
    it('回転角0のときは座標が変わらない', () => {
      const result = rotateY3D(100, 200, 300, 0);
      expect(result.x).toBeCloseTo(100);
      expect(result.y).toBeCloseTo(200);
      expect(result.z).toBeCloseTo(300);
    });

    it('Y軸まわりに90度(PI/2)回転させたときに座標が正しく射影される', () => {
      // 90度回転: x_new = x*cos(90) - z*sin(90) = -z
      //          z_new = x*sin(90) + z*cos(90) = x
      const result = rotateY3D(100, 200, 300, Math.PI / 2);
      expect(result.x).toBeCloseTo(-300);
      expect(result.y).toBeCloseTo(200);
      expect(result.z).toBeCloseTo(100);
    });
  });

  describe('clampVector3D', () => {
    it('すべての軸が境界内にあるときはそのまま返す', () => {
      const pos = { x: 10, y: 20, z: 30 };
      const result = clampVector3D(pos, 100, 100, 100);
      expect(result).toEqual({ x: 10, y: 20, z: 30 });
    });

    it('バッファ値と境界条件を超えた値が適切にクランプされる', () => {
      const pos = { x: 120, y: -150, z: 50 };
      // 境界: 100, 100, 100, バッファ: 10
      // xは上限が 100 - 10 = 90 にクランプされる
      // yは下限が -100 + 10 = -90 にクランプされる
      // zは範囲内なので 50 のまま
      const result = clampVector3D(pos, 100, 100, 100, 10);
      expect(result.x).toBe(90);
      expect(result.y).toBe(-90);
      expect(result.z).toBe(50);
    });
  });
});
