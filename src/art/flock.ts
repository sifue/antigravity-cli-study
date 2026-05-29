import p5 from 'p5';
import { Boid } from './boid';
import { Food } from './food';

/**
 * 魚群（Flock）および空間分割グリッド、餌の管理を行うクラス
 */
export class Flock {
  private p: p5;
  public boids: Boid[] = [];
  public foods: Food[] = [];
  
  // 水槽のサイズ境界値（中心から各壁までの距離）
  public boundaryX = 800;
  public boundaryY = 450;
  public boundaryZ = 800;
  
  // 空間分割（3D Grid Partitioning）用の設定
  private cellSize = 60;
  private grid: Map<string, Boid[]> = new Map();

  constructor(p: p5, numBoids: number) {
    this.p = p;
    
    // 魚群の生成
    for (let i = 0; i < numBoids; i++) {
      // 水槽の内側のランダムな座標に配置
      const x = p.random(-this.boundaryX + 80, this.boundaryX - 80);
      const y = p.random(-this.boundaryY + 80, this.boundaryY - 80);
      const z = p.random(-this.boundaryZ + 80, this.boundaryZ - 80);
      this.boids.push(new Boid(p, x, y, z));
    }
  }

  /**
   * 3D空間分割グリッドの再構築
   */
  private rebuildGrid(): void {
    this.grid.clear();
    
    for (const boid of this.boids) {
      // 座標からグリッドセルインデックスを算出
      const ix = Math.floor((boid.position.x + this.boundaryX) / this.cellSize);
      const iy = Math.floor((boid.position.y + this.boundaryY) / this.cellSize);
      const iz = Math.floor((boid.position.z + this.boundaryZ) / this.cellSize);
      
      const key = `${ix},${iy},${iz}`;
      if (!this.grid.has(key)) {
        this.grid.set(key, []);
      }
      this.grid.get(key)!.push(boid);
    }
  }

  /**
   * 指定した魚の周囲27セルに存在する他の魚たちを取得
   * @param boid 対象の魚
   */
  private getNeighbors(boid: Boid): Boid[] {
    const neighbors: Boid[] = [];
    
    const ix = Math.floor((boid.position.x + this.boundaryX) / this.cellSize);
    const iy = Math.floor((boid.position.y + this.boundaryY) / this.cellSize);
    const iz = Math.floor((boid.position.z + this.boundaryZ) / this.cellSize);
    
    // 自身のセルおよび隣接する26セルを探索
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const key = `${ix + dx},${iy + dy},${iz + dz}`;
          const cellBoids = this.grid.get(key);
          if (cellBoids) {
            neighbors.push(...cellBoids);
          }
        }
      }
    }
    
    return neighbors;
  }

  /**
   * 餌の追加
   * @param x X座標
   * @param y Y座標
   * @param z Z座標
   */
  public addFood(x: number, y: number, z: number): void {
    this.foods.push(new Food(this.p, x, y, z));
  }

  /**
   * 魚群と餌の全体更新および描画処理
   */
  public updateAndDraw(): void {
    const p = this.p;
    
    // 空間分割グリッドの再構築
    this.rebuildGrid();
    
    // 餌の更新と描画
    for (let i = this.foods.length - 1; i >= 0; i--) {
      const food = this.foods[i];
      food.update();
      food.draw(p.frameCount);
      
      // 食べ尽くされた餌を削除
      if (food.isDead()) {
        this.foods.splice(i, 1);
      }
    }
    
    // 魚たちの更新と描画
    for (const boid of this.boids) {
      // グリッド空間から隣接セル内の魚だけを抽出（近傍探索の超高速化）
      const neighbors = this.getNeighbors(boid);
      
      // Boids群れルールの適用
      boid.flock(neighbors);
      
      // マグロの渦を成す定常的な旋回力の適用
      const orbitForce = boid.orbit();
      boid.applyForce(orbitForce);
      
      // 餌があれば引き寄せ力を適用
      if (this.foods.length > 0) {
        const foodForce = boid.seekFood(this.foods);
        boid.applyForce(foodForce);
      }
      
      // 水槽のガラス壁での境界回避力の適用
      const boundaryForce = boid.boundaries(this.boundaryX, this.boundaryY, this.boundaryZ);
      boid.applyForce(boundaryForce);
      
      // 物理パラメータの更新と3D描画
      boid.update();
      boid.draw();
    }
    
    // 水槽の外枠ワイヤーフレームを描画
    this.drawTankOutline();
  }

  /**
   * 3次元水槽の外枠ライン（アクアブルーの細い線）を描画
   */
  private drawTankOutline(): void {
    const p = this.p;
    p.push();
    p.noFill();
    
    // 微かに光るネオンブルーのワイヤーフレーム
    p.stroke(0, 160, 255, 30);
    p.strokeWeight(1.0);
    
    // 直方体で水槽の枠を描画
    p.box(this.boundaryX * 2, this.boundaryY * 2, this.boundaryZ * 2);
    
    p.pop();
  }
}
