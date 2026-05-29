import p5 from 'p5';
import { Food } from './food';

/**
 * 3D空間の魚（Boid）を表現するクラス
 */
export class Boid {
  private p: p5;
  public position: p5.Vector;
  public velocity: p5.Vector;
  public acceleration: p5.Vector;
  
  // 個体差パラメータ
  public size: number;
  private maxSpeed: number;
  private maxForce: number;
  private tailWiggleSeed: number;
  private tailWiggleSpeed: number;
  
  // 色設定
  private backColor: p5.Color;
  private bellyColor: p5.Color;

  constructor(p: p5, x: number, y: number, z: number) {
    this.p = p;
    this.position = p.createVector(x, y, z);
    
    // 初期速度はランダムな3Dベクトル
    this.velocity = p5.Vector.random3D().mult(p.random(2, 4.5));
    this.acceleration = p.createVector(0, 0, 0);
    
    // 個体差の設定
    this.size = p.random(6, 12);
    this.maxSpeed = p.random(3.5, 5.0);
    this.maxForce = p.random(0.15, 0.25);
    this.tailWiggleSeed = p.random(1000);
    this.tailWiggleSpeed = p.random(0.18, 0.28);
    
    // マグロのような濃いブルーの背中とシルバーのお腹
    const hueShift = p.random(-15, 15);
    this.backColor = p.color(15 + hueShift, 60 + hueShift, 110 + hueShift * 2);
    this.bellyColor = p.color(200, 215, 225);
  }

  /**
   * 魚の運動状態の更新
   */
  public update(): void {
    this.velocity.add(this.acceleration);
    this.velocity.limit(this.maxSpeed);
    this.position.add(this.velocity);
    
    // 加速度のリセット
    this.acceleration.mult(0);
  }

  /**
   * 力の適用
   * @param force 適用する力
   */
  public applyForce(force: p5.Vector): void {
    this.acceleration.add(force);
  }

  /**
   * 境界（水槽の壁）からの回避力
   * @param boundaryX X方向の境界（一辺の半分）
   * @param boundaryY Y方向の境界（一辺の半分）
   * @param boundaryZ Z方向の境界（一辺の半分）
   */
  public boundaries(boundaryX: number, boundaryY: number, boundaryZ: number): p5.Vector {
    const p = this.p;
    const steer = p.createVector(0, 0, 0);
    const buffer = 80; // 壁からの警告距離
    
    // X方向
    if (this.position.x < -boundaryX + buffer) {
      steer.x = this.maxSpeed;
    } else if (this.position.x > boundaryX - buffer) {
      steer.x = -this.maxSpeed;
    }
    
    // Y方向
    if (this.position.y < -boundaryY + buffer) {
      steer.y = this.maxSpeed;
    } else if (this.position.y > boundaryY - buffer) {
      steer.y = -this.maxSpeed;
    }
    
    // Z方向
    if (this.position.z < -boundaryZ + buffer) {
      steer.z = this.maxSpeed;
    } else if (this.position.z > boundaryZ - buffer) {
      steer.z = -this.maxSpeed;
    }
    
    if (steer.magSq() > 0) {
      steer.normalize().mult(this.maxSpeed).sub(this.velocity).limit(this.maxForce * 2.0);
    }
    
    return steer;
  }

  /**
   * 水槽内をぐるぐる回るマグロのような旋回力 (Orbit Force)
   */
  public orbit(): p5.Vector {
    const p = this.p;
    
    // Y軸を中心とした旋回（xz平面上での回転）
    // (x, z) の接線ベクトル (-z, x) を計算
    const tangent = p.createVector(-this.position.z, 0, this.position.x);
    tangent.normalize().mult(this.maxSpeed);
    
    // 中心に引き寄せる弱い力を合成（拡散を防ぐ）
    const toCenter = p.createVector(-this.position.x, -this.position.y * 0.2, -this.position.z);
    toCenter.normalize().mult(this.maxSpeed * 0.25);
    
    const desired = p5.Vector.add(tangent, toCenter);
    desired.normalize().mult(this.maxSpeed);
    
    const steer = p5.Vector.sub(desired, this.velocity);
    steer.limit(this.maxForce * 0.35); // 旋回力はマイルドに適用
    return steer;
  }

  /**
   * 餌に向かう力 (Seek)
   * @param foods 餌のリスト
   */
  public seekFood(foods: Food[]): p5.Vector {
    const p = this.p;
    if (foods.length === 0) return p.createVector(0, 0, 0);

    // 最も近い餌を探す
    let closestFood: Food | null = null;
    let minDist = Infinity;
    
    for (const food of foods) {
      const d = this.position.dist(food.position);
      if (d < minDist) {
        minDist = d;
        closestFood = food;
      }
    }

    if (closestFood) {
      // 餌との距離が十分に近ければ食べる
      if (minDist < 25) {
        closestFood.eat(0.8); // 餌のライフを削る
        
        // 減速して餌に留まるような制動をかける
        const steer = p5.Vector.mult(this.velocity, -0.3);
        return steer;
      }

      // 餌の方向へ向かう力
      const desired = p5.Vector.sub(closestFood.position, this.position);
      desired.normalize().mult(this.maxSpeed);
      
      const steer = p5.Vector.sub(desired, this.velocity);
      steer.limit(this.maxForce * 2.0); // 餌への突進は強力
      return steer;
    }

    return p.createVector(0, 0, 0);
  }

  /**
   * Boids 操舵力の計算（隣接する魚たちから計算）
   * @param neighbors 近傍の魚の配列
   */
  public flock(neighbors: Boid[]): void {
    const p = this.p;
    
    let sepSum = p.createVector(0, 0, 0);
    let aliSum = p.createVector(0, 0, 0);
    let cohSum = p.createVector(0, 0, 0);
    
    let sepCount = 0;
    let aliCount = 0;
    let cohCount = 0;
    
    // 近傍認識距離の定義
    const sepDist = 22;
    const aliDist = 60;
    const cohDist = 60;
    
    for (const other of neighbors) {
      if (other === this) continue;
      
      const d = this.position.dist(other.position);
      
      // 1. Separation (衝突回避)
      if (d > 0 && d < sepDist) {
        const diff = p5.Vector.sub(this.position, other.position);
        diff.normalize().div(d); // 近いほど強い力
        sepSum.add(diff);
        sepCount++;
      }
      
      // 2. Alignment (整列)
      if (d > 0 && d < aliDist) {
        aliSum.add(other.velocity);
        aliCount++;
      }
      
      // 3. Cohesion (結合)
      if (d > 0 && d < cohDist) {
        cohSum.add(other.position);
        cohCount++;
      }
    }
    
    // 操舵力の算出
    const separation = p.createVector(0, 0, 0);
    if (sepCount > 0) {
      sepSum.div(sepCount);
      sepSum.normalize().mult(this.maxSpeed);
      separation.set(p5.Vector.sub(sepSum, this.velocity));
      separation.limit(this.maxForce * 1.6);
    }
    
    const alignment = p.createVector(0, 0, 0);
    if (aliCount > 0) {
      aliSum.div(aliCount);
      aliSum.normalize().mult(this.maxSpeed);
      alignment.set(p5.Vector.sub(aliSum, this.velocity));
      alignment.limit(this.maxForce);
    }
    
    const cohesion = p.createVector(0, 0, 0);
    if (cohCount > 0) {
      cohSum.div(cohCount);
      const desired = p5.Vector.sub(cohSum, this.position);
      desired.normalize().mult(this.maxSpeed);
      cohesion.set(p5.Vector.sub(desired, this.velocity));
      cohesion.limit(this.maxForce);
    }
    
    // 各力の重み付け適用
    separation.mult(1.5);
    alignment.mult(1.0);
    cohesion.mult(1.0);
    
    this.applyForce(separation);
    this.applyForce(alignment);
    this.applyForce(cohesion);
  }

  /**
   * 魚の描画
   */
  public draw(): void {
    const p = this.p;
    
    p.push();
    p.translate(this.position.x, this.position.y, this.position.z);
    
    // 進行方向（velocity）の向きに回転させる
    const headingY = p.atan2(this.velocity.x, this.velocity.z);
    const headingX = -p.asin(this.velocity.y / (this.velocity.mag() + 0.001));
    
    p.rotateY(headingY);
    p.rotateX(headingX);
    
    // 尾ひれのパタパタアニメーション
    const wiggle = p.sin(p.frameCount * this.tailWiggleSpeed + this.tailWiggleSeed) * 0.45;
    
    p.noStroke();
    
    const sz = this.size;
    
    // 頭の先端
    const head = p.createVector(0, 0, sz * 1.4);
    
    // 胴体のふくらみ（上下左右）
    const bodyTop = p.createVector(0, sz * 0.35, sz * 0.1);
    const bodyBottom = p.createVector(0, -sz * 0.35, sz * 0.1);
    const bodyLeft = p.createVector(sz * 0.22, 0, sz * 0.1);
    const bodyRight = p.createVector(-sz * 0.22, 0, sz * 0.1);
    
    // 尾の付け根
    const tailBase = p.createVector(0, 0, -sz * 0.9);
    
    // 尾ひれの先端（パタパタ揺らす）
    const tailTipTop = p.createVector(wiggle * sz * 0.3, sz * 0.35, -sz * 1.3);
    const tailTipBottom = p.createVector(wiggle * sz * 0.3, -sz * 0.35, -sz * 1.3);

    // 魚の3Dポリゴンの描画
    p.beginShape(p.TRIANGLES);
    
    // 1. 頭部（背中側）
    p.fill(this.backColor);
    p.vertex(head.x, head.y, head.z);
    p.vertex(bodyTop.x, bodyTop.y, bodyTop.z);
    p.vertex(bodyRight.x, bodyRight.y, bodyRight.z);
    
    p.vertex(head.x, head.y, head.z);
    p.vertex(bodyTop.x, bodyTop.y, bodyTop.z);
    p.vertex(bodyLeft.x, bodyLeft.y, bodyLeft.z);
    
    // 2. 頭部（お腹側）
    p.fill(this.bellyColor);
    p.vertex(head.x, head.y, head.z);
    p.vertex(bodyBottom.x, bodyBottom.y, bodyBottom.z);
    p.vertex(bodyRight.x, bodyRight.y, bodyRight.z);
    
    p.vertex(head.x, head.y, head.z);
    p.vertex(bodyBottom.x, bodyBottom.y, bodyBottom.z);
    p.vertex(bodyLeft.x, bodyLeft.y, bodyLeft.z);
    
    // 3. 胴体から尾の付け根（背中側）
    p.fill(this.backColor);
    p.vertex(bodyTop.x, bodyTop.y, bodyTop.z);
    p.vertex(bodyRight.x, bodyRight.y, bodyRight.z);
    p.vertex(tailBase.x, tailBase.y, tailBase.z);
    
    p.vertex(bodyTop.x, bodyTop.y, bodyTop.z);
    p.vertex(bodyLeft.x, bodyLeft.y, bodyLeft.z);
    p.vertex(tailBase.x, tailBase.y, tailBase.z);
    
    // 4. 胴体から尾の付け根（お腹側）
    p.fill(this.bellyColor);
    p.vertex(bodyBottom.x, bodyBottom.y, bodyBottom.z);
    p.vertex(bodyRight.x, bodyRight.y, bodyRight.z);
    p.vertex(tailBase.x, tailBase.y, tailBase.z);
    
    p.vertex(bodyBottom.x, bodyBottom.y, bodyBottom.z);
    p.vertex(bodyLeft.x, bodyLeft.y, bodyLeft.z);
    p.vertex(tailBase.x, tailBase.y, tailBase.z);

    // 5. 尾ひれ
    p.fill(p.red(this.backColor) * 0.7, p.green(this.backColor) * 0.7, p.blue(this.backColor) * 0.9, 180);
    p.vertex(tailBase.x, tailBase.y, tailBase.z);
    p.vertex(tailTipTop.x, tailTipTop.y, tailTipTop.z);
    p.vertex(tailTipBottom.x, tailTipBottom.y, tailTipBottom.z);
    
    p.endShape();
    
    p.pop();
  }
}
