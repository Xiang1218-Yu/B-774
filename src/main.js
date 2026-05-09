import './styles/main.css'
import { Starfield } from './utils/starfield.js'
import { GestureDetector } from './utils/gestureDetector.js'
import { LotterySphere } from './components/LotterySphere.js'
import { WinnerModal } from './components/WinnerModal.js'

/**
 * 3D手势抽奖系统 主控制器
 */
class LotteryApp {
  constructor() {
    // 状态
    this.isReady = false
    this.isProcessing = false
    this.currentState = 'idle' // idle | spinning | selecting

    // 配置
    this.config = {
      prizeName: '一等奖',
      winnerCount: 1,
      names: this.getDefaultNames()
    }

    // 组件
    this.starfield = null
    this.sphere = null
    this.gestureDetector = null
    this.winnerModal = null

    // DOM 元素
    this.elements = {
      loading: document.getElementById('loading-overlay'),
      status: document.getElementById('lottery-status'),
      gestureIcon: document.getElementById('gesture-icon'),
      gestureText: document.getElementById('gesture-text'),
      prizeInput: document.getElementById('prize-name'),
      winnerCountInput: document.getElementById('winner-count'),
      nameListInput: document.getElementById('name-list'),
      applyBtn: document.getElementById('apply-config'),
      resetBtn: document.getElementById('reset-lottery'),
      togglePanelBtn: document.getElementById('toggle-panel'),
      controlPanel: document.getElementById('control-panel')
    }

    this.init()
  }

  getDefaultNames() {
    return [
      '张三', '李四', '王五', '赵六', '钱七',
      '孙八', '周九', '吴十', '郑十一', '王十二',
      '冯十三', '陈十四', '褚十五', '卫十六', '蒋十七',
      '沈十八', '韩十九', '杨二十', '朱二一', '秦二二',
      '尤二三', '许二四', '何二五', '吕二六', '施二七',
      '张二八', '孔二九', '曹三十', '严三一', '华三二'
    ]
  }

  async init() {
    try {
      // 初始化星空背景
      this.starfield = new Starfield('starfield')
      this.starfield.start()

      // 初始化3D球体
      this.sphere = new LotterySphere('lottery-container')
      this.sphere.setNames(this.config.names)

      // 初始化中奖弹窗
      this.winnerModal = new WinnerModal()

      // 初始化配置面板
      this.initConfigPanel()

      // 初始化手势识别
      await this.initGestureDetector()

      // 隐藏加载界面
      this.hideLoading()
      this.isReady = true

      this.updateStatus('准备就绪 - 张开手掌开始抽奖')
    } catch (error) {
      console.error('初始化失败:', error)
      this.updateStatus('初始化失败，请刷新页面重试')
    }
  }

  async initGestureDetector() {
    const video = document.getElementById('camera-feed')
    const canvas = document.getElementById('gesture-canvas')

    // 设置 canvas 尺寸
    canvas.width = 280
    canvas.height = 210

    this.gestureDetector = new GestureDetector(
      video,
      canvas,
      (gesture) => this.onGestureChange(gesture)
    )

    const success = await this.gestureDetector.init()

    if (!success) {
      this.updateGestureStatus('none', '摄像头初始化失败')
      throw new Error('摄像头初始化失败')
    }
  }

  initConfigPanel() {
    // 填充默认值
    this.elements.prizeInput.value = this.config.prizeName
    this.elements.winnerCountInput.value = this.config.winnerCount
    this.elements.nameListInput.value = this.config.names.join('\n')

    // 应用配置
    this.elements.applyBtn.addEventListener('click', () => {
      this.applyConfig()
    })

    // 重置抽奖
    this.elements.resetBtn.addEventListener('click', () => {
      this.resetLottery()
    })

    // 折叠面板
    this.elements.togglePanelBtn.addEventListener('click', () => {
      this.elements.controlPanel.classList.toggle('collapsed')
      this.elements.togglePanelBtn.textContent =
        this.elements.controlPanel.classList.contains('collapsed') ? '+' : '−'
    })
  }

  applyConfig() {
    const prizeName = this.elements.prizeInput.value.trim()
    const winnerCount = parseInt(this.elements.winnerCountInput.value, 10)
    const nameList = this.elements.nameListInput.value
      .split('\n')
      .map(n => n.trim())
      .filter(n => n.length > 0)

    if (nameList.length < 2) {
      this.showToast('请至少输入2个参与者')
      return
    }

    if (winnerCount < 1 || winnerCount > nameList.length) {
      this.showToast(`中奖人数应在 1 - ${nameList.length} 之间`)
      return
    }

    this.config.prizeName = prizeName || '一等奖'
    this.config.winnerCount = winnerCount
    this.config.names = nameList

    // 更新球体
    this.sphere.setNames(nameList)

    this.showToast('配置已应用')
    this.updateStatus('准备就绪 - 张开手掌开始抽奖')
  }

  resetLottery() {
    if (this.currentState !== 'idle') {
      this.showToast('请等待当前抽奖结束')
      return
    }

    this.sphere.reset()
    this.sphere.setNames(this.config.names)
    this.updateStatus('已重置 - 张开手掌开始抽奖')
    this.showToast('抽奖已重置')
  }

  onGestureChange(gesture) {
    if (!this.isReady || this.isProcessing) return

    switch (gesture) {
      case 'open':
        this.updateGestureStatus('open', '检测到张开手掌')
        if (this.currentState === 'idle') {
          this.startSpinning()
        }
        break

      case 'fist':
        this.updateGestureStatus('fist', '检测到握拳')
        if (this.currentState === 'spinning') {
          this.stopAndSelect()
        }
        break

      case 'none':
        this.updateGestureStatus('none', '等待手势...')
        break
    }
  }

  startSpinning() {
    this.currentState = 'spinning'
    this.sphere.startSpin()
    this.updateStatus('🌀 旋转中... 握拳停止抽奖')
  }

  async stopAndSelect() {
    if (this.isProcessing) return

    this.isProcessing = true
    this.currentState = 'selecting'
    this.updateStatus('⏳ 正在抽取...')

    try {
      const winners = await this.sphere.stopAndSelect(this.config.winnerCount)

      if (winners.length > 0) {
        // 延迟显示结果，增加悬念
        await this.delay(500)

        this.winnerModal.show(this.config.prizeName, winners)
        this.updateStatus(`🎉 恭喜 ${winners.map(w => w.name).join('、')} 中奖！`)
      } else {
        this.updateStatus('没有可抽取的参与者')
      }
    } finally {
      this.isProcessing = false
      this.currentState = 'idle'
    }
  }

  updateStatus(text) {
    this.elements.status.textContent = text
  }

  updateGestureStatus(gesture, text) {
    const icons = {
      open: '✋',
      fist: '✊',
      none: '👋'
    }

    this.elements.gestureIcon.textContent = icons[gesture] || '👋'
    this.elements.gestureText.textContent = text
  }

  showToast(message) {
    // 简单的 toast 实现
    const toast = document.createElement('div')
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 245, 255, 0.9);
      color: #000;
      padding: 12px 24px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 500;
      z-index: 9999;
      animation: fadeInOut 2s ease-in-out forwards;
    `
    toast.textContent = message

    // 添加动画样式
    const style = document.createElement('style')
    style.textContent = `
      @keyframes fadeInOut {
        0% { opacity: 0; transform: translateX(-50%) translateY(-10px); }
        15% { opacity: 1; transform: translateX(-50%) translateY(0); }
        85% { opacity: 1; transform: translateX(-50%) translateY(0); }
        100% { opacity: 0; transform: translateX(-50%) translateY(-10px); }
      }
    `
    document.head.appendChild(style)

    document.body.appendChild(toast)

    setTimeout(() => {
      toast.remove()
      style.remove()
    }, 2000)
  }

  hideLoading() {
    this.elements.loading.classList.add('hidden')
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

// 启动应用
document.addEventListener('DOMContentLoaded', () => {
  window.lotteryApp = new LotteryApp()
})
