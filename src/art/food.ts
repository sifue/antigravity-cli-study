import p5 from 'p5';

/**
 * 魚の餌を表現するクラス
 */
export class Food {
  private p: p5;
  public position: p5.Vector;
  public size: number;
  public maxLife = 600; // 餌のライフ（食べられると減る）
  public life: number;
  private pulseSpeed = 0.05; // 餌の光の明滅速度

  constructor(p: p5, x: number, y: number, z: number) {
    this.p = p;
    this.position = p.createVector(x, y, z);
    this.size = 20;
    this.life = this.maxLife;
  }

  /**
   * 餌の更新
   */
  public update(): void {
    // 餌自体は静止しているか、微小に浮き沈みする
    const p = this.p;
    this.position.y += p.sin(p.frameCount * 0.02) * 0.1;
  }

  /**
   * 魚に食べられたときの処理
   * @param amount 食べられる量
   */
  public eat(amount: number): void {
    this.life -= amount;
    if (this.life < 0) {
      this.life = 0;
    }
  }

  /**
   * 餌が消滅したかどうか
   */
  public isDead(): boolean {
    return this.life <= 0;
  }

  /**
   * 餌を描画する
   * @param frameCount フレーム数
   */
  public draw(frameCount: number): void {
    const p = this.p;
    p.push();
    p.translate(this.position.x, this.position.y, this.position.z);
    
    // 脈動するサイズと輝き
    const pulse = p.sin(frameCount * this.pulseSpeed) * 0.25 + 1.0;
    const currentSize = this.size * (this.life / this.maxLife) * pulse;
    
    p.noStroke();
    
    // 外側の光の輪（グロー効果）
    p.fill(255, 215, 0, 30); // ゴールドのグロー
    p.sphere(currentSize * 2.2);
    
    // 中間の光
    p.fill(255, 230, 100, 80);
    p.sphere(currentSize * 1.4);
    
    // 中心核
    p.fill(255, 255, 220, 210);
    p.sphere(currentSize * 0.8);
    
    p.pop();
  }
}
