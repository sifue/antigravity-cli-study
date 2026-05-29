import p5 from 'p5';
import { Flock } from './art/flock';
import { Aurora } from './art/aurora';
import { rotateY3D, clampVector3D } from './utils/math';
import './style.css';

// p5 インスタンスモードでのスケッチ定義
const sketch = (p: p5) => {
  let flock: Flock;
  let aurora: Aurora;
  const numBoids = 100; // 魚の数（100匹の要件を満たす）

  p.setup = () => {
    // WEBGLモードでキャンバスを作成し、HTMLの#app要素内に配置
    const canvas = p.createCanvas(p.windowWidth, p.windowHeight, p.WEBGL);
    canvas.parent('app');
    
    // 遠くのオーロラが切り取られないように視野角と深度（far面）を調整
    p.perspective(p.PI / 3, p.width / p.height, 10, 3200);
    
    // 魚群とオーロラの初期化
    flock = new Flock(p, numBoids);
    aurora = new Aurora(p);
    
    // UIの魚の数表示を更新
    const boidCountEl = document.getElementById('boid-count');
    if (boidCountEl) {
      boidCountEl.innerText = numBoids.toString();
    }
    
    // ローディング画面を非表示にする
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.style.opacity = '0';
      setTimeout(() => {
        loadingOverlay.style.display = 'none';
      }, 1200);
    }
  };

  p.draw = () => {
    // 深海を想わせる、極めて濃いブルーの背景
    p.background(2, 4, 12);
    
    // カメラの自動巡回ワーク
    // Y軸を中心に穏やかに回転させ、上下にも波打たせて立体感を演出
    const angle = p.frameCount * 0.0015;
    const camX = p.sin(angle) * 1150;
    const camZ = p.cos(angle) * 1150;
    const camY = p.sin(p.frameCount * 0.0008) * 180 - 80;
    p.camera(camX, camY, camZ, 0, 0, 0, 0, 1, 0);
    
    // --- 1. 背景のオーロラの描画 (ライト影響外で自発光的に見せる) ---
    p.noLights();
    p.ambientLight(160, 180, 220);
    aurora.draw(p.frameCount);
    
    // --- 2. 3Dライティングの設定（魚群の立体感用） ---
    p.noLights();
    // 深海全体の環境光
    p.ambientLight(25, 38, 58);
    
    // 上方の水面から射し込む神秘的な光
    p.directionalLight(0, 170, 255, 0, 1, -0.4);
    p.directionalLight(0, 220, 180, 0.35, 1, 0);
    
    // 餌が光っているため、餌の位置にポイントライトを置いて魚を照らす
    for (const food of flock.foods) {
      p.pointLight(255, 190, 80, food.position.x, food.position.y, food.position.z);
    }
    
    // --- 3. 魚群と餌の更新と描画 ---
    flock.updateAndDraw();
  };

  // マウスクリック時の餌やりインタラクション
  p.mousePressed = () => {
    // HUDコントロールパネル上のクリック時は餌を投げないようにする
    const hud = document.getElementById('hud-panel');
    if (hud) {
      const rect = hud.getBoundingClientRect();
      if (
        p.mouseX >= rect.left &&
        p.mouseX <= rect.right &&
        p.mouseY >= rect.top &&
        p.mouseY <= rect.bottom
      ) {
        return;
      }
    }

    // カメラの回転角度を取得
    const angle = p.frameCount * 0.0015;
    
    // マウスのスクリーン座標をキャンバス中央基準の3D投影平面にマップ
    const scale = 1.35;
    const clickX = (p.mouseX - p.width / 2) * scale;
    const clickY = (p.mouseY - p.height / 2) * scale;
    const clickZ = p.random(-150, 150); // 奥行きに少しの広がりを持たせる
    
    // カメラのY軸回転に合わせて逆算し、3D空間上の真の座標を特定（共通数学ユーティリティを使用）
    const rotated = rotateY3D(clickX, clickY, clickZ, angle);
    
    // 水槽のガラスの内側にきっちり収まるよう座標をクランプ（共通数学ユーティリティを使用）
    const clamped = clampVector3D(rotated, flock.boundaryX, flock.boundaryY, flock.boundaryZ, 100);
    
    flock.addFood(clamped.x, clamped.y, clamped.z);
  };

  p.windowResized = () => {
    p.resizeCanvas(p.windowWidth, p.windowHeight);
  };
};

// p5スケッチの起動
new p5(sketch);
