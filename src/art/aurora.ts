import p5 from 'p5';

/**
 * 背景のオーロラを表現するクラス
 */
export class Aurora {
  private p: p5;
  private numLayers = 3; // オーロラのレイヤー数
  private timeScale = 0.002; // 時間経過の速度
  private noiseScaleX = 0.005; // X方向のノイズの細かさ
  
  constructor(p: p5) {
    this.p = p;
  }

  /**
   * オーロラを描画する
   * @param time 進行時間
   */
  public draw(time: number): void {
    const p = this.p;
    p.push();
    
    // ライトとデプス設定の調整（半透明の重ね合わせのため）
    p.noStroke();
    
    // 各レイヤーの描画
    for (let l = 0; l < this.numLayers; l++) {
      // レイヤーごとに色合いを変える
      // 0 = 緑ベース, 1 = 青ベース, 2 = 紫ベース
      let baseColor: p5.Color;
      if (l === 0) {
        baseColor = p.color(0, 255, 150, 35); // エメラルドグリーン
      } else if (l === 1) {
        baseColor = p.color(0, 150, 255, 25); // ディープブルー
      } else {
        baseColor = p.color(180, 50, 255, 20); // バイオレット
      }

      p.push();
      // 奥行き方向にずらして配置
      p.translate(0, -150, -800 + l * 100);
      
      const segments = 60;
      const width = 3000;
      const height = 500;
      const step = width / segments;
      
      p.beginShape(p.QUAD_STRIP);
      for (let i = 0; i <= segments; i++) {
        const x = -width / 2 + i * step;
        
        // 2次元ノイズによるうねりの計算
        // X座標とレイヤー固有のシード、および時間からうねりを作る
        const noiseVal = p.noise(
          (x + 5000) * this.noiseScaleX, 
          time * this.timeScale + l * 2.5
        );
        
        // Z方向（手前・奥）の揺らぎ
        const zOffset = (noiseVal - 0.5) * 400;
        
        // 高さ方向の揺らぎ
        const yTop = -height / 2 + (noiseVal - 0.5) * 200;
        const yBottom = height / 2 + (noiseVal - 0.5) * 150;
        
        // グラデーション（上部は透明、下部は中程度のアルファ）
        const alphaTop = 0;
        const alphaMid = p.alpha(baseColor);
        
        // QUAD_STRIPで上と下の頂点を交互に登録
        // まず上側の頂点
        p.fill(p.red(baseColor), p.green(baseColor), p.blue(baseColor), alphaTop);
        p.vertex(x, yTop, zOffset);
        
        // 下側の頂点
        p.fill(p.red(baseColor), p.green(baseColor), p.blue(baseColor), alphaMid);
        p.vertex(x, yBottom, zOffset);
      }
      p.endShape();
      p.pop();
    }
    
    p.pop();
  }
}
