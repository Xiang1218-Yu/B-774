import './styles/main.css'
import { Starfield } from './utils/starfield.js'
import { GestureDetector } from './utils/gestureDetector.js'
import { LotterySphere } from './components/LotterySphere.js'
import { WinnerModal } from './components/WinnerModal.js'
import { RoundManager } from './components/RoundManager.js'
import { RoundEditor } from './components/RoundEditor.js'
import { WinnerHistory } from './components/WinnerHistory.js'

class LotteryApp {
  constructor() {
    this.isReady = false
    this.isProcessing = false
    this.currentState = 'idle'
    this.multiRoundMode = false

    this.config = {
      prizeName: '一等奖',
      winnerCount: 1,
      names: this.getDefaultNames()
    }

    this.starfield = null
    this.sphere = null
    this.gestureDetector = null
    this.winnerModal = null
    this.roundManager = null
    this.roundEditor = null
    this.winnerHistory = null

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
      controlPanel: document.getElementById('control-panel'),
      openManagementBtn: document.getElementById('open-management-btn'),
      managementPanel: document.getElementById('management-panel'),
      managementBackdrop: document.getElementById('management-backdrop'),
      closeManagementBtn: document.getElementById('close-management'),
      startRoundsBtn: document.getElementById('start-rounds-btn'),
      resetRoundsBtn: document.getElementById('reset-rounds-btn'),
      roundIndicatorBar: document.getElementById('round-indicator-bar'),
      currentRoundLabel: document.getElementById('current-round-label'),
      currentRoundPrize: document.getElementById('current-round-prize'),
      roundProgressFillMini: document.getElementById('round-progress-fill-mini'),
      nextRoundBtn: document.getElementById('next-round-btn'),
      viewHistoryBtn: document.getElementById('view-history-btn')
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
      this.starfield = new Starfield('starfield')
      this.starfield.start()

      this.sphere = new LotterySphere('lottery-container')
      this.sphere.setNames(this.config.names)

      this.winnerModal = new WinnerModal()

      this.roundManager = RoundManager.getInstance()
      this.roundEditor = RoundEditor.getInstance()
      this.winnerHistory = WinnerHistory.getInstance()

      this.initConfigPanel()
      this.initManagementPanel()
      this.initRoundIndicatorBar()

      this.winnerHistory.init()

      await this.initGestureDetector()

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
    this.elements.prizeInput.value = this.config.prizeName
    this.elements.winnerCountInput.value = this.config.winnerCount
    this.elements.nameListInput.value = this.config.names.join('\n')

    this.elements.applyBtn.addEventListener('click', () => {
      this.applyConfig()
    })

    this.elements.resetBtn.addEventListener('click', () => {
      this.resetLottery()
    })

    this.elements.togglePanelBtn.addEventListener('click', () => {
      this.elements.controlPanel.classList.toggle('collapsed')
      this.elements.togglePanelBtn.textContent =
        this.elements.controlPanel.classList.contains('collapsed') ? '+' : '−'
    })

    this.elements.openManagementBtn.addEventListener('click', () => {
      this.openManagementPanel()
    })
  }

  initManagementPanel() {
    this.roundEditor.init('round-editor', () => {
      this.onRoundsChange()
    })

    this.elements.closeManagementBtn.addEventListener('click', () => {
      this.closeManagementPanel()
    })

    this.elements.managementBackdrop.addEventListener('click', () => {
      this.closeManagementPanel()
    })

    this.elements.startRoundsBtn.addEventListener('click', () => {
      this.startMultiRoundLottery()
    })

    this.elements.resetRoundsBtn.addEventListener('click', () => {
      this.resetAllRounds()
    })
  }

  initRoundIndicatorBar() {
    this.elements.nextRoundBtn.addEventListener('click', () => {
      this.startNextRound()
    })

    this.elements.viewHistoryBtn.addEventListener('click', () => {
      this.winnerHistory.show()
    })
  }

  openManagementPanel() {
    this.elements.managementPanel.classList.remove('hidden')
    this.roundEditor.render()
  }

  closeManagementPanel() {
    this.elements.managementPanel.classList.add('hidden')
  }

  onRoundsChange() {
    // no-op for now, just a hook
  }

  startMultiRoundLottery() {
    const roundManager = this.roundManager
    if (roundManager.rounds.length === 0) {
      this.showToast('请先添加轮次')
      return
    }

    for (let i = 0; i < roundManager.rounds.length; i++) {
      const round = roundManager.rounds[i]
      if (!round.completed && (!round.prizeName || round.winnerCount < 1)) {
        this.showToast(`第${i + 1}轮配置不完整，请填写奖项名称和人数`)
        return
      }
    }

    this.closeManagementPanel()
    this.multiRoundMode = true

    const firstRound = roundManager.startNextRound()
    if (!firstRound) {
      this.showToast('无法启动轮次')
      return
    }

    this.elements.roundIndicatorBar.classList.remove('hidden')
    this.updateRoundIndicator()
    this.applyCurrentRoundConfig()
    this.showToast(`多轮抽奖开始！第1轮：${firstRound.prizeName}`)
    this.updateStatus(`第1轮 - ${firstRound.prizeName} | 张开手掌开始抽奖`)
  }

  applyCurrentRoundConfig() {
    const round = this.roundManager.getCurrentRound()
    if (!round) return

    const availableNames = this.roundManager.getAvailableNames(this.config.names)

    if (availableNames.length === 0) {
      this.showToast('没有可参与的候选人了')
      return
    }

    if (round.winnerCount > availableNames.length) {
      this.showToast(`剩余候选人(${availableNames.length})不足本轮所需(${round.winnerCount})`)
      return
    }

    this.elements.prizeInput.value = round.prizeName
    this.elements.winnerCountInput.value = round.winnerCount

    this.config.prizeName = round.prizeName
    this.config.winnerCount = round.winnerCount

    this.sphere.setNames(availableNames)
  }

  startNextRound() {
    if (!this.multiRoundMode) return

    if (!this.roundManager.hasMoreRounds()) {
      this.showToast('所有轮次已完成！')
      this.updateStatus('🎉 所有轮次抽奖已完成！')
      this.elements.nextRoundBtn.disabled = true
      return
    }

    if (this.currentState !== 'idle') {
      this.showToast('请等待当前抽奖结束')
      return
    }

    const nextRound = this.roundManager.startNextRound()
    if (!nextRound) return

    this.sphere.reset()
    this.applyCurrentRoundConfig()
    this.updateRoundIndicator()

    const roundNum = this.roundManager.currentRoundIndex + 1
    this.showToast(`第${roundNum}轮开始：${nextRound.prizeName}`)
    this.updateStatus(`第${roundNum}轮 - ${nextRound.prizeName} | 张开手掌开始抽奖`)
    this.elements.nextRoundBtn.disabled = true
  }

  updateRoundIndicator() {
    const roundManager = this.roundManager
    const currentIdx = roundManager.currentRoundIndex
    const round = roundManager.getCurrentRound()

    if (!round) return

    const roundNum = currentIdx + 1
    const total = roundManager.rounds.length
    const completed = roundManager.getCompletedRoundsCount()

    this.elements.currentRoundLabel.textContent = `第 ${roundNum}/${total} 轮`
    this.elements.currentRoundPrize.textContent = round.prizeName

    const progressPercent = total > 0 ? (completed / total) * 100 : 0
    this.elements.roundProgressFillMini.style.width = `${progressPercent}%`

    this.elements.nextRoundBtn.disabled = !round.completed
  }

  resetAllRounds() {
    if (this.currentState !== 'idle') {
      this.showToast('请等待当前抽奖结束')
      return
    }

    this.roundManager.reset()
    this.roundEditor.render()
    this.multiRoundMode = false
    this.elements.roundIndicatorBar.classList.add('hidden')

    this.sphere.reset()
    this.sphere.setNames(this.config.names)
    this.updateStatus('已重置 - 张开手掌开始抽奖')
    this.showToast('所有轮次已重置')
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

    this.sphere.setNames(nameList)

    this.showToast('配置已应用')
    this.updateStatus('准备就绪 - 张开手掌开始抽奖')
  }

  resetLottery() {
    if (this.currentState !== 'idle') {
      this.showToast('请等待当前抽奖结束')
      return
    }

    if (this.multiRoundMode) {
      this.resetAllRounds()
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
      const currentWinnerCount = this.multiRoundMode
        ? this.roundManager.getCurrentRound().winnerCount
        : this.config.winnerCount

      const winners = await this.sphere.stopAndSelect(currentWinnerCount)

      if (winners.length > 0) {
        await this.delay(500)

        this.winnerModal.show(this.config.prizeName, winners)
        this.updateStatus(`🎉 恭喜 ${winners.map(w => w.name).join('、')} 中奖！`)

        if (this.multiRoundMode) {
          this.roundManager.completeCurrentRound(winners)
          this.updateRoundIndicator()

          if (this.roundManager.hasMoreRounds()) {
            this.elements.nextRoundBtn.disabled = false
            this.updateStatus(`🎉 第${this.roundManager.currentRoundIndex + 1}轮完成！点击"开始下一轮"继续`)
          } else {
            this.elements.nextRoundBtn.disabled = true
            this.updateStatus('🎉 所有轮次抽奖已完成！')
          }
        }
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

document.addEventListener('DOMContentLoaded', () => {
  window.lotteryApp = new LotteryApp()
})
