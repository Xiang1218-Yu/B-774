import gsap from "gsap";

/**
 * 中奖结果弹窗
 * 聚光灯 + 大字体居中展示
 */
export class WinnerModal {
  constructor() {
    this.modal = document.getElementById("winner-modal");
    this.backdrop = document.getElementById("winner-backdrop");
    this.content = document.getElementById("winner-content");
    this.cardsContainer = document.getElementById("winner-cards");
    this.prizeElement = document.getElementById("winner-prize");
    this.namesElement = document.getElementById("winner-names");
    this.closeButton = document.getElementById("close-winner");
    this.nextRoundButton = document.getElementById("next-round-btn");
    this.viewHistoryButton = document.getElementById("view-history-btn");
    this.buttonContainer = document.getElementById("winner-buttons");

    this.onNextRound = null;
    this.onViewHistory = null;

    this.isOpen = false;
    this.timeline = null;

    this.bindEvents();
  }

  bindEvents() {
    this.closeButton.addEventListener("click", () => this.hide());
    this.backdrop.addEventListener("click", () => this.hide());
    if (this.nextRoundButton) {
      this.nextRoundButton.addEventListener("click", () => {
        if (this.onNextRound) {
          this.onNextRound();
        }
        this.hide();
      });
    }
    if (this.viewHistoryButton) {
      this.viewHistoryButton.addEventListener("click", () => {
        if (this.onViewHistory) {
          this.onViewHistory();
        }
      });
    }
  }

  /**
   * 显示中奖弹窗
   * @param {string} prizeName - 奖项名称
   * @param {Array} winners - 获奖者列表 [{ name: string }]
   * @param {Object} options - 可选配置 { hasNextRound, onNextRound, onViewHistory }
   */
  show(prizeName, winners, options = {}) {
    if (this.isOpen) return;

    this.isOpen = true;

    this.onNextRound = options.onNextRound || null;
    this.onViewHistory = options.onViewHistory || null;

    if (this.nextRoundButton) {
      if (options.hasNextRound) {
        this.nextRoundButton.classList.remove("hidden");
      } else {
        this.nextRoundButton.classList.add("hidden");
      }
    }

    // 设置奖项名称
    this.prizeElement.textContent = prizeName;

    // 清空并创建新的展示方式
    this.cardsContainer.innerHTML = "";
    const winnerNames = winners.map((w) => w.name);
    this.namesElement.textContent = "";

    // 创建聚光灯容器
    const spotlightContainer = document.createElement("div");
    spotlightContainer.className = "spotlight-container";

    // 为每个获奖者创建展示元素
    winners.forEach((winner, index) => {
      const winnerEl = this.createWinnerDisplay(winner.name, index, winners.length);
      spotlightContainer.appendChild(winnerEl);
    });

    this.cardsContainer.appendChild(spotlightContainer);

    // 显示弹窗
    this.modal.classList.remove("hidden");

    // 入场动画
    this.playEntranceAnimation(winners.length);
  }

  createWinnerDisplay(name, index, total) {
    const wrapper = document.createElement("div");
    wrapper.className = "winner-spotlight-item";

    // 聚光灯光束效果
    const spotlight = document.createElement("div");
    spotlight.className = "spotlight-beam";

    // 获奖者名字 - 大字居中
    const nameEl = document.createElement("div");
    nameEl.className = "winner-name-display";
    nameEl.textContent = name;

    // 装饰性光环
    const halo = document.createElement("div");
    halo.className = "winner-halo";

    // 粒子效果容器
    const particles = document.createElement("div");
    particles.className = "winner-particles";
    for (let i = 0; i < 12; i++) {
      const particle = document.createElement("div");
      particle.className = "particle";
      particle.style.setProperty("--i", i);
      particles.appendChild(particle);
    }

    wrapper.appendChild(spotlight);
    wrapper.appendChild(halo);
    wrapper.appendChild(nameEl);
    wrapper.appendChild(particles);

    return wrapper;
  }

  playEntranceAnimation(winnerCount) {
    const items = this.cardsContainer.querySelectorAll(".winner-spotlight-item");
    const names = this.cardsContainer.querySelectorAll(".winner-name-display");
    const beams = this.cardsContainer.querySelectorAll(".spotlight-beam");
    const halos = this.cardsContainer.querySelectorAll(".winner-halo");

    // 创建时间线
    this.timeline = gsap.timeline();

    // 背景淡入
    this.timeline.fromTo(
      this.backdrop,
      { opacity: 0 },
      { opacity: 1, duration: 0.4 }
    );

    // 聚光灯光束从上方射入
    this.timeline.fromTo(
      beams,
      { scaleY: 0, opacity: 0 },
      {
        scaleY: 1,
        opacity: 1,
        duration: 0.6,
        stagger: 0.15,
        ease: "power2.out",
      },
      "-=0.2"
    );

    // 光环展开
    this.timeline.fromTo(
      halos,
      { scale: 0, opacity: 0 },
      {
        scale: 1,
        opacity: 1,
        duration: 0.5,
        stagger: 0.15,
        ease: "back.out(1.7)",
      },
      "-=0.3"
    );

    // 名字从下方弹入
    this.timeline.fromTo(
      names,
      { y: 80, opacity: 0, scale: 0.5 },
      {
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 0.8,
        stagger: 0.2,
        ease: "elastic.out(1, 0.5)",
      },
      "-=0.4"
    );

    // 奖项名称动画
    this.timeline.fromTo(
      this.prizeElement,
      { opacity: 0, scale: 0.5, y: -30 },
      { opacity: 1, scale: 1, y: 0, duration: 0.6, ease: "back.out(1.7)" },
      "-=0.5"
    );

    // 确认按钮
    this.timeline.fromTo(
      this.closeButton,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.3 },
      "-=0.2"
    );

    // 添加持续的光芒效果
    this.addGlowEffect();
  }

  addGlowEffect() {
    const names = this.cardsContainer.querySelectorAll(".winner-name-display");
    const halos = this.cardsContainer.querySelectorAll(".winner-halo");

    // 名字发光脉冲
    names.forEach((name) => {
      gsap.to(name, {
        textShadow:
          "0 0 40px rgba(255, 215, 0, 1), 0 0 80px rgba(255, 165, 0, 0.8), 0 0 120px rgba(255, 100, 0, 0.6)",
        duration: 1.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    });

    // 光环旋转
    halos.forEach((halo) => {
      gsap.to(halo, {
        rotation: 360,
        duration: 8,
        repeat: -1,
        ease: "none",
      });
    });
  }

  hide() {
    if (!this.isOpen) return;

    // 退出动画
    gsap.to(this.content, {
      opacity: 0,
      scale: 0.9,
      duration: 0.3,
      ease: "power2.in",
    });

    gsap.to(this.backdrop, {
      opacity: 0,
      duration: 0.3,
      onComplete: () => {
        this.modal.classList.add("hidden");
        this.isOpen = false;

        // 清理
        if (this.timeline) {
          this.timeline.kill();
        }
        gsap.set(this.content, { opacity: 1, scale: 1 });
      },
    });
  }
}
