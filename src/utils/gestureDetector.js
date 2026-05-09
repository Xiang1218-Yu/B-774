/**
 * 手势识别模块
 * 使用 MediaPipe Hands 识别张手和握拳手势
 * 通过 CDN 加载以确保在生产环境中正常工作
 */
export class GestureDetector {
  constructor(videoElement, canvasElement, onGestureChange) {
    this.video = videoElement;
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext("2d");
    this.onGestureChange = onGestureChange;

    this.currentGesture = "none";
    this.gestureHistory = [];
    this.historySize = 5;
    this.isInitialized = false;
    this.hands = null;
    this.animationId = null;

    // 手势阈值配置
    this.config = {
      openHandThreshold: 0.15,
      closedHandThreshold: 0.08,
      confidenceThreshold: 0.7,
    };
  }

  /**
   * 动态加载 MediaPipe 脚本
   */
  loadScript(src) {
    return new Promise((resolve, reject) => {
      // 检查是否已加载
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }

      const script = document.createElement("script");
      script.src = src;
      script.crossOrigin = "anonymous";
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  async init() {
    try {
      // 通过 CDN 加载 MediaPipe Hands
      await this.loadScript(
        "https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/hands.min.js"
      );

      // 等待全局对象可用
      await new Promise((resolve) => setTimeout(resolve, 100));

      if (typeof window.Hands === "undefined") {
        throw new Error("MediaPipe Hands 加载失败");
      }

      // 初始化 Hands
      this.hands = new window.Hands({
        locateFile: (file) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`;
        },
      });

      this.hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.5,
      });

      this.hands.onResults((results) => this.processResults(results));

      // 使用原生方式获取摄像头
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
      });

      this.video.srcObject = stream;
      await this.video.play();

      // 启动帧处理循环
      this.startProcessing();
      this.isInitialized = true;

      return true;
    } catch (error) {
      console.error("手势识别初始化失败:", error);
      return false;
    }
  }

  startProcessing() {
    const processFrame = async () => {
      if (this.hands && this.video.readyState >= 2) {
        try {
          await this.hands.send({ image: this.video });
        } catch (e) {
          // 忽略处理错误，继续下一帧
        }
      }
      this.animationId = requestAnimationFrame(processFrame);
    };
    processFrame();
  }

  processResults(results) {
    // 清空画布
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      const landmarks = results.multiHandLandmarks[0];

      // 绘制手部关键点
      this.drawHand(landmarks);

      // 识别手势
      const gesture = this.detectGesture(landmarks);
      this.updateGesture(gesture);
    } else {
      this.updateGesture("none");
    }
  }

  drawHand(landmarks) {
    // 绘制连接线
    const connections = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4], // 拇指
      [0, 5],
      [5, 6],
      [6, 7],
      [7, 8], // 食指
      [0, 9],
      [9, 10],
      [10, 11],
      [11, 12], // 中指
      [0, 13],
      [13, 14],
      [14, 15],
      [15, 16], // 无名指
      [0, 17],
      [17, 18],
      [18, 19],
      [19, 20], // 小指
      [5, 9],
      [9, 13],
      [13, 17], // 手掌
    ];

    this.ctx.strokeStyle = "rgba(0, 245, 255, 0.8)";
    this.ctx.lineWidth = 2;

    connections.forEach(([start, end]) => {
      const startPoint = landmarks[start];
      const endPoint = landmarks[end];

      this.ctx.beginPath();
      this.ctx.moveTo(
        startPoint.x * this.canvas.width,
        startPoint.y * this.canvas.height
      );
      this.ctx.lineTo(
        endPoint.x * this.canvas.width,
        endPoint.y * this.canvas.height
      );
      this.ctx.stroke();
    });

    // 绘制关键点
    landmarks.forEach((landmark, index) => {
      const x = landmark.x * this.canvas.width;
      const y = landmark.y * this.canvas.height;

      this.ctx.beginPath();
      this.ctx.arc(x, y, index === 0 ? 6 : 4, 0, Math.PI * 2);
      this.ctx.fillStyle = index < 5 ? "#ff00ff" : "#00f5ff";
      this.ctx.fill();
    });
  }

  detectGesture(landmarks) {
    // 计算每个手指是否伸展
    const fingerTips = [4, 8, 12, 16, 20];
    const fingerPIPs = [3, 6, 10, 14, 18];
    const fingerMCPs = [2, 5, 9, 13, 17];

    let extendedFingers = 0;

    // 检查每个手指
    for (let i = 0; i < 5; i++) {
      const tip = landmarks[fingerTips[i]];
      const pip = landmarks[fingerPIPs[i]];
      const mcp = landmarks[fingerMCPs[i]];

      let isExtended = false;

      if (i === 0) {
        // 拇指特殊处理 - 检查水平方向
        const thumbExtension = Math.abs(tip.x - mcp.x);
        isExtended = thumbExtension > this.config.openHandThreshold;
      } else {
        // 其他手指 - 检查垂直方向
        isExtended = tip.y < pip.y - 0.02;
      }

      if (isExtended) extendedFingers++;
    }

    // 判断手势
    if (extendedFingers >= 4) {
      return "open"; // 张开手掌
    } else if (extendedFingers <= 1) {
      return "fist"; // 握拳
    }

    return "none";
  }

  updateGesture(gesture) {
    // 添加到历史记录
    this.gestureHistory.push(gesture);
    if (this.gestureHistory.length > this.historySize) {
      this.gestureHistory.shift();
    }

    // 使用多数投票确定稳定手势
    const counts = { open: 0, fist: 0, none: 0 };
    this.gestureHistory.forEach((g) => counts[g]++);

    let stableGesture = "none";
    if (counts.open >= this.historySize * 0.6) {
      stableGesture = "open";
    } else if (counts.fist >= this.historySize * 0.6) {
      stableGesture = "fist";
    }

    // 仅在手势变化时触发回调
    if (stableGesture !== this.currentGesture) {
      this.currentGesture = stableGesture;
      if (this.onGestureChange) {
        this.onGestureChange(stableGesture);
      }
    }
  }

  getCurrentGesture() {
    return this.currentGesture;
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    if (this.video.srcObject) {
      this.video.srcObject.getTracks().forEach((track) => track.stop());
    }
    if (this.hands) {
      this.hands.close();
    }
    this.isInitialized = false;
  }
}
