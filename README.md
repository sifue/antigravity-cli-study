# Deep Blue Aquarium - 3D Generative Art 技術仕様書

p5.js の WebGL モードを活用し、3次元の深海アクアリウムを表現したインタラクティブなジェネラティブアート作品です。
黒く深い水槽の中を100体以上の魚たちが魚群（マグロのような旋回魚群）を成してダイナミックに泳ぎ回り、マウスクリックで神秘的な光る餌を与えることで魚たちが集まります。

背景には、Perlin Noise（パーリンノイズ）によって美しくゆらゆらと揺らめく3層のオーロラが広がっています。

---

## 🛠️ システムアーキテクチャ

プロジェクトは TypeScript および Vite に最適化されたオブジェクト指向設計で構成されています。

```
src/
├── main.ts              # アプリケーションエントリーポイント（p5.js スケッチ定義・起動）
├── style.css            # ガラスモーフィズムHUD、ローディング画面などのスタイリング
├── utils/
│   └── math.ts          # p5.jsから独立した純粋な3D数学・ベクトル処理ユーティリティ
└── art/
    ├── aurora.ts        # 背景のゆらめく3次元オーロラの描画ロジック
    ├── boid.ts          # 魚（Boid）の個別エージェント定義とステアリング物理計算
    ├── flock.ts         # 魚群管理、3D空間分割グリッドの実装、水槽の描画
    └── food.ts          # 餌オブジェクトのライフサイクルと明滅描画ロジック
```

---

## 📐 詳細技術仕様

### 1. 自律型エージェント（Boids）とステアリング制御 (`src/art/boid.ts`)

魚（Boid）の移動は Craig Reynolds の操舵理論（Steering Behavior）に基づいています。毎フレーム、以下の力が合成されて加速度が決定されます。

$$\vec{F}_{\text{total}} = w_1\vec{F}_{\text{sep}} + w_2\vec{F}_{\text{ali}} + w_3\vec{F}_{\text{coh}} + w_4\vec{F}_{\text{orbit}} + w_5\vec{F}_{\text{food}} + w_6\vec{F}_{\text{boundary}}$$

#### A. 魚群形成の3大ルール
- **分離 (Separation)**: 近接する魚との衝突を回避する力。距離の反比例として力を加えます。
  $$\vec{F}_{\text{sep}} = \sum \frac{\vec{p}_{\text{self}} - \vec{p}_{\text{other}}}{d^2}$$
- **整列 (Alignment)**: 近接する魚群の平均速度ベクトルに自身の速度を合わせる力。
  $$\vec{F}_{\text{ali}} = \vec{v}_{\text{average}} - \vec{v}_{\text{self}}$$
- **結合 (Cohesion)**: 近接する魚群の重心に向かって進む力。
  $$\vec{F}_{\text{coh}} = (\vec{p}_{\text{average}} - \vec{p}_{\text{self}}) - \vec{v}_{\text{self}}$$

#### B. マグロの旋回流（Orbit Force）
水槽内を綺麗に周回（マグロの回遊）させるため、Y軸を中心とした時計回りの接線力と、拡散を防ぐための微弱な中心吸い込み力を合成して適用しています。
$$\vec{v}_{\text{tangent}} = (-z, 0, x)$$
$$\vec{v}_{\text{toCenter}} = (-x, -0.2y, -z)$$
$$\vec{F}_{\text{orbit}} = (\vec{v}_{\text{tangent}} + \vec{v}_{\text{toCenter}}) - \vec{v}_{\text{self}}$$

#### C. ガラス壁の境界回避（Boundary Avoidance）
水槽の境界サイズ（幅800, 高さ450, 奥行き800）を想定し、壁から 80px 以内に近づいた場合、反対方向への強いステアリング力（$2.0 \times \text{maxForce}$）を加えることで衝突を防ぎます。

---

### 2. 3D空間分割グリッドによる計算量最適化 (`src/art/flock.ts`)

魚の数が $N=100$ 体のとき、愚直な二重ループによる近傍探索は $O(N^2)$ すなわち毎フレーム 10,000 回の距離計算を必要とします。本システムでは **3D Grid Spatial Partitioning** を導入し、描画パフォーマンスを最大化しています。

#### A. グリッド分割アルゴリズム
- 3D空間全体を $60 \text{px} \times 60 \text{px} \times 60 \text{px}$ のセルに分割します。
- 各魚の位置座標 $(x,y,z)$ から所属するグリッドの3次元インデックス $(i_x, i_y, i_z)$ を求め、一意の文字列キー `"ix,iy,iz"` としてハッシュマップに登録します。
  $$i_x = \lfloor \frac{x + \text{boundaryX}}{\text{cellSize}} \rfloor$$

#### B. 近傍取得アルゴリズム
- 各魚は、自身が所属するセルと、それに隣接する26個のセル（計27セル）内に所属する魚だけをループ処理の対象とします。
- これにより近傍探索が $O(N)$ の線形時間処理へと低減され、モバイル端末や低スペックブラウザでもフレームレートを低下させることなく動作します。

---

### 3. パーリンノイズによる3次元オーロラの波形制御 (`src/art/aurora.ts`)

背景のオーロラは、WEBGLの `QUAD_STRIP` トポロジを用いて立体的なカーテンとして描画されます。

- **メッシュ生成**: X軸方向に 3000px の幅を持ち、60のセグメントに分割されたリボン状のメッシュを生成。
- **波形制御**: 頂点 $(x, y, z)$ の高さとうねりを、X座標と時間発展（`time`）からなる2次元 Perlin Noise で制御します。
  $$z_{\text{offset}} = (\text{noise}(x \times 0.005, \text{time} \times 0.002) - 0.5) \times 400$$
- **グラデーション**: レイヤーごとにエメラルドグリーン、ディープブルー、バイオレットの異なる基調色を設定。上部の頂点は完全に透明（$\alpha=0$）、下部になるほど半透明になるよう頂点カラーを設定することで、無限に広がる深海オーロラを演出しています。

---

### 4. カメラ旋回を考慮した3Dマウスクリック逆投影 (`src/utils/math.ts`)

カメラがY軸まわりに常に回転（角度 $\theta$）している3D空間において、ユーザーが画面をクリックした位置に正確に餌を配置するため、2Dのマウス座標からカメラの回転行列を逆算して3Dの座標を求めています。

```
              [ 2D Screen Click ]
                     │ (Scale & Centering)
                     ▼
             [ clickX, clickY, clickZ ]
                     │
                     ├─► Rotate by -θ (camera angle)
                     ▼
             [ 3D Space Coordinates ]
```

#### 座標変換の数式
カメラがY軸まわりに $\theta$ 回転しているため、投影面で得られた座標 $(x_c, y_c, z_c)$ に対して以下の回転公式を適用して空間上の真の座標 $(X, Y, Z)$ を算出します。
$$X = x_c \cos\theta - z_c \sin\theta$$
$$Y = y_c$$
$$Z = x_c \sin\theta + z_c \cos\theta$$

この座標変換処理は **`src/utils/math.ts`** に切り出され、単体テストによる厳密な検証が行われています。

---

### 5. ダイナミックライティング

WEBGLの強力なライティングシステムを利用して、深海と発光アセットの対比を演出します。
- **環境光 (Ambient Light)**: 深海全体のベーストーンとして薄暗い紺色の光を設定（`rgb(25, 38, 58)`）。
- **並行光源 (Directional Light)**: 水面からの太陽光を模した神秘的なシアンブルーとエメラルドの光を斜め上方から投影。
- **点光源 (Point Light)**: 投げ入れられた餌（`Food`）の位置に、明滅するゴールドの点光源（`pointLight`）を設定。魚群が餌に群がるとき、魚の体がゴールドに美しく照らし出されます。

---

## 💻 セットアップと実行方法

### 1. 依存関係のインストール
```bash
npm install
```

### 2. 開発サーバーの起動 (ローカルデバッグ)
```bash
npm run dev
```
起動後、ターミナルに出力される `http://localhost:5173` にアクセスします。

### 3. プロダクションビルドの実行
静的ファイルを `dist/` ディレクトリにバンドルします。
```bash
npm run build
```

---

## 🧪 テスト設計

ビジネスロジックの品質を担保するため、`Vitest` による単体テストを導入しています。

### テスト対象ロジック
- `clamp()`: 最小・最大境界値への丸め処理。
- `rotateY3D()`: カメラ角度に応じた3D座標への逆投影。
- `clampVector3D()`: 魚や餌が水槽外へはみ出さないためのクランプ境界処理。

### テストの実行方法
```bash
npm run test
```
テストファイルは **`tests/utils/math.test.ts`** に配置されています。

---

## ☁️ Cloudflare Pages へのデプロイ

Wrangler を使用して、ビルドされた `dist` ディレクトリを直接 Cloudflare Pages にデプロイ可能です。

```bash
# 1. ログイン
npx wrangler login

# 2. ビルドおよびデプロイ
npm run build
npx wrangler pages deploy dist
```
指示に従ってプロジェクト名を入力すると、公開URLが自動発行されます。
