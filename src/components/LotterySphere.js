import * as THREE from "three";
import {
  CSS3DRenderer,
  CSS3DObject,
} from "three/addons/renderers/CSS3DRenderer.js";
import gsap from "gsap";

/**
 * 3D 抽奖球体
 * 使用 Three.js CSS3DRenderer 渲染人名标签
 * 采用斐波那契球面分布算法确保均匀分布
 */
export class LotterySphere {
  constructor(containerId, onWinnerSelected) {
    this.container = document.getElementById(containerId);
    this.onWinnerSelected = onWinnerSelected;

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.sphere = null;
    this.labels = [];
    this.names = [];

    this.isSpinning = false;
    this.spinSpeed = 0;
    this.targetSpeed = 0;
    this.maxSpeed = 0.15;
    this.deceleration = 0.995;

    this.radius = 400;
    this.animationId = null;
    this.excludedNames = new Set();

    this.init();
  }

  init() {
    // 创建场景
    this.scene = new THREE.Scene();

    // 创建相机
    const fov = 60;
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(fov, aspect, 1, 5000);
    this.camera.position.z = 1000;

    // 创建 CSS3D 渲染器
    this.renderer = new CSS3DRenderer();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.domElement.style.position = "absolute";
    this.renderer.domElement.style.top = "0";
    this.container.appendChild(this.renderer.domElement);

    // 创建球体容器
    this.sphere = new THREE.Object3D();
    this.scene.add(this.sphere);

    // 绑定事件
    window.addEventListener("resize", () => this.onResize());

    // 启动渲染循环
    this.animate();
  }

  /**
   * 斐波那契球面分布算法
   * 确保点在球面上均匀分布
   */
  fibonacciSphere(numPoints, radius) {
    const points = [];
    const phi = Math.PI * (3 - Math.sqrt(5)); // 黄金角

    for (let i = 0; i < numPoints; i++) {
      const y = 1 - (i / (numPoints - 1)) * 2; // y 从 1 到 -1
      const radiusAtY = Math.sqrt(1 - y * y);

      const theta = phi * i;

      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;

      points.push(new THREE.Vector3(x * radius, y * radius, z * radius));
    }

    return points;
  }

  /**
   * 设置参与者名单
   */
  setNames(names) {
    // 清除现有标签
    this.clearLabels();

    this.names = names;
    if (names.length === 0) return;

    // 计算球面分布点
    const points = this.fibonacciSphere(names.length, this.radius);

    // 创建标签
    names.forEach((name, index) => {
      const element = document.createElement("div");
      element.className = "name-label";
      element.textContent = name;
      element.dataset.index = index;

      if (this.excludedNames.has(name)) {
        element.classList.add("excluded");
      }

      const object = new CSS3DObject(element);
      object.position.copy(points[index]);

      // 让标签始终面向球心
      object.lookAt(new THREE.Vector3(0, 0, 0));
      object.rotateY(Math.PI);

      this.sphere.add(object);
      this.labels.push({ object, element, name, index });
    });
  }

  clearLabels() {
    this.labels.forEach(({ object }) => {
      this.sphere.remove(object);
    });
    this.labels = [];
  }

  /**
   * 设置需要排除的名字（已中奖者）
   */
  setExcludedNames(names) {
    this.excludedNames = new Set(names);
    this.labels.forEach(({ element, name }) => {
      if (this.excludedNames.has(name)) {
        element.classList.add("excluded");
      } else {
        element.classList.remove("excluded");
      }
    });
  }

  /**
   * 清除排除标记
   */
  clearExcludedNames() {
    this.excludedNames.clear();
    this.labels.forEach(({ element }) => {
      element.classList.remove("excluded");
    });
  }

  /**
   * 开始高速旋转
   */
  startSpin() {
    if (this.isSpinning) return;

    this.isSpinning = true;
    this.targetSpeed = this.maxSpeed;

    // 使用 GSAP 平滑加速
    gsap.to(this, {
      spinSpeed: this.maxSpeed,
      duration: 1,
      ease: "power2.out",
    });
  }

  /**
   * 减速并选中获奖者
   */
  stopAndSelect(winnerCount = 1) {
    if (!this.isSpinning) return Promise.resolve([]);

    return new Promise((resolve) => {
      // 减速动画
      gsap.to(this, {
        spinSpeed: 0,
        duration: 3,
        ease: "power3.out",
        onComplete: () => {
          this.isSpinning = false;

          // 选择获奖者
          const winners = this.selectWinners(winnerCount);
          resolve(winners);
        },
      });
    });
  }

  /**
   * 随机选择获奖者
   */
  selectWinners(count) {
    const availableLabels = this.labels.filter(
      (l) => !l.element.classList.contains("winner") && !l.element.classList.contains("excluded"),
    );

    if (availableLabels.length === 0) return [];

    const actualCount = Math.min(count, availableLabels.length);
    const winners = [];

    // 随机选择
    const shuffled = [...availableLabels].sort(() => Math.random() - 0.5);

    for (let i = 0; i < actualCount; i++) {
      const winner = shuffled[i];
      winner.element.classList.add("winner");
      winners.push(winner);

      // 保存原始位置
      winner.originalPosition = winner.object.position.clone();

      // 飞到球心并放大的动画
      const delay = i * 0.2;

      // 先闪烁几次
      gsap.to(winner.element, {
        opacity: 0.3,
        duration: 0.1,
        repeat: 5,
        yoyo: true,
        delay: delay,
      });

      // 飞向球心
      gsap.to(winner.object.position, {
        x: 0,
        y: 0,
        z: 0,
        duration: 0.8,
        delay: delay + 0.5,
        ease: "power2.inOut",
      });

      // 放大
      gsap.to(winner.object.scale, {
        x: 1.5,
        y: 1.5,
        z: 1.5,
        duration: 0.8,
        delay: delay + 0.5,
        ease: "back.out(1.7)",
      });

      // 添加发光效果类
      setTimeout(
        () => {
          winner.element.classList.add("winner-center");
        },
        (delay + 0.5) * 1000,
      );
    }

    return winners;
  }

  /**
   * 将中奖者移回原位
   */
  resetWinnerPositions() {
    this.labels.forEach(({ element, object, originalPosition }) => {
      if (originalPosition) {
        gsap.to(object.position, {
          x: originalPosition.x,
          y: originalPosition.y,
          z: originalPosition.z,
          duration: 0.5,
          ease: "power2.out",
        });
      }
      element.classList.remove("winner-center");
    });
  }

  /**
   * 重置抽奖状态
   */
  reset() {
    this.isSpinning = false;
    this.spinSpeed = 0;

    this.labels.forEach(({ element, object, originalPosition }) => {
      element.classList.remove("winner");
      element.classList.remove("winner-center");
      element.classList.remove("excluded");

      // 恢复原始位置
      if (originalPosition) {
        gsap.to(object.position, {
          x: originalPosition.x,
          y: originalPosition.y,
          z: originalPosition.z,
          duration: 0.5,
          ease: "power2.out",
        });
      }

      gsap.to(object.scale, {
        x: 1,
        y: 1,
        z: 1,
        duration: 0.3,
      });
    });

    this.excludedNames.clear();

    // 重置球体旋转
    gsap.to(this.sphere.rotation, {
      x: 0,
      y: 0,
      z: 0,
      duration: 1,
      ease: "power2.out",
    });
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  animate() {
    this.animationId = requestAnimationFrame(() => this.animate());

    // 旋转球体
    if (this.spinSpeed > 0.001) {
      this.sphere.rotation.y += this.spinSpeed;
      this.sphere.rotation.x += this.spinSpeed * 0.3;
    }

    // 标签始终面向相机 (Billboarding) - 保持文字正向不颠倒
    const cameraWorldPos = new THREE.Vector3();
    this.camera.getWorldPosition(cameraWorldPos);

    this.labels.forEach(({ object }) => {
      // 获取标签的世界位置
      const worldPos = new THREE.Vector3();
      object.getWorldPosition(worldPos);

      // 创建一个临时矩阵让对象面向相机
      const lookAtMatrix = new THREE.Matrix4();
      lookAtMatrix.lookAt(cameraWorldPos, worldPos, new THREE.Vector3(0, 1, 0));

      // 从矩阵提取旋转
      const quaternion = new THREE.Quaternion();
      quaternion.setFromRotationMatrix(lookAtMatrix);

      // 应用旋转到对象（需要补偿父级球体的旋转）
      const parentQuaternion = new THREE.Quaternion();
      this.sphere.getWorldQuaternion(parentQuaternion);
      parentQuaternion.invert();

      object.quaternion.copy(quaternion).premultiply(parentQuaternion);
    });

    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    this.clearLabels();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
