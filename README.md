# 3D手势抽奖系统

基于 Three.js 和 MediaPipe Hands 的沉浸式3D手势抽奖应用，通过摄像头识别手势控制抽奖流程。

## 🛠 技术栈

- **Frontend**: Vite + Three.js (CSS3DRenderer) + Tailwind CSS
- **手势识别**: MediaPipe Hands
- **动画引擎**: GSAP
- **容器化**: Docker + Nginx

## 🚀 启动指南 (How to Run)

1. 确保 Docker Desktop 已启动

2. 在项目根目录执行：

```bash
docker compose up -d --build
```

3. 等待容器启动完成（首次构建约需2-3分钟）

4. 浏览器访问应用

## 🔗 服务地址 (Services)

| 服务     | 地址                  |
| -------- | --------------------- |
| Frontend | http://localhost:3000 |

## ✨ 功能特性

### 3D 球体展示

- **斐波那契球面分布**: 所有人名均匀分布在球面上，确保视觉效果正圆美观
- **Billboarding**: 文字标签始终面向摄像机，保持可读性
- **CSS3D 渲染**: 高清文字渲染，支持复杂样式

### 手势控制

- **张开手掌 ✋**: 触发球体高速旋转
- **握拳 ✊**: 触发减速动画并锁定中奖者

### 视觉效果

- **动态粒子星空**: Canvas 绘制的流星和闪烁星星背景
- **科技霓虹风 UI**: 赛博朋克风格界面，渐变色和光晕效果
- **3D 卡牌开奖**: 中奖结果以3D翻转卡牌形式呈现

### 配置面板

- 自定义奖项名称
- 设置中奖人数（1-10人）
- 编辑参与者名单
- 一键重置抽奖

## 🎮 使用说明

1. **配置名单**: 在右上角配置面板中输入参与者名单（每行一人）
2. **设置奖项**: 填写奖项名称和中奖人数
3. **应用配置**: 点击"应用配置"按钮更新球体
4. **开始抽奖**: 对着摄像头张开手掌，球体开始旋转
5. **抽取结果**: 握拳停止旋转，系统自动抽取获奖者
6. **查看结果**: 获奖者以3D卡牌动画展示

## 📁 项目结构

```
774/
├── src/
│   ├── components/
│   │   ├── LotterySphere.js   # 3D球体组件
│   │   └── WinnerModal.js     # 中奖弹窗组件
│   ├── utils/
│   │   ├── starfield.js       # 星空背景
│   │   └── gestureDetector.js # 手势识别
│   ├── styles/
│   │   └── main.css           # 主样式文件
│   └── main.js                # 应用入口
├── public/
├── index.html
├── Dockerfile
├── docker-compose.yml
├── nginx.conf
├── package.json
├── vite.config.js
├── tailwind.config.js
└── README.md
```

## ⚠️ 注意事项

1. **摄像头权限**: 首次使用需要授权摄像头访问权限
2. **光线条件**: 确保环境光线充足，手势识别效果更佳
3. **浏览器兼容**: 推荐使用 Chrome/Edge 等现代浏览器
4. **HTTPS**: 部分浏览器要求 HTTPS 才能访问摄像头（本地 localhost 除外）

## 🔧 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

## 📄 License

MIT
