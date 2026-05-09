import './styles/main.css'
import { Starfield } from './utils/starfield.js'
import { GestureDetector } from './utils/gestureDetector.js'
import { LotterySphere } from './components/LotterySphere.js'
import { WinnerModal } from './components/WinnerModal.js'
import { HistoryModal } from './components/HistoryModal.js'
import { LotteryManager } from './managers/LotteryManager.js'

class LotteryApp {
  constructor() {
    this.isReady = false
    this.isProcessing = false
    this.currentState = 'idle'
    this.useMultiRound = false

    this.config = {
      prizeName: '一等奖',
      winnerCount: 1,
      names: this.getDefaultNames()
    }

    this.lotteryManager = LotteryManager.getInstance()

    this.starfield = null
    this.sphere = null
    this.gestureDetector = null
    this.winnerModal = null
    this.historyModal = null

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
      addRoundBtn: document.getElementById('add-round-btn'),
      roundsList: document.getElementById('rounds-list'),
      progressBar: document.getElementById('progress-bar'),
      progressText: document.getElementById('progress-text'),
      currentRoundIndicator: document.getElementById('current-round-indicator'),
      currentRoundText: document.getElementById('current-round-text'),
      startNextRoundBtn: document.getElementById('start-next-round-btn'),
      viewHistoryBtnPanel: document.getElementById('view-history-btn-panel')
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
      this.historyModal = new HistoryModal()

      this.initConfigPanel()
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

    this.elements.addRoundBtn.addEventListener('click', () => {
      this.addNewRound()
    })

    this.elements.startNextRoundBtn.addEventListener('click', () => {
      this.startNextRound()
    })

    this.elements.viewHistoryBtnPanel.addEventListener('click', () => {
      this.showHistory()
    })
  }

  addNewRound() {
    const prizeName = this.elements.prizeInput.value.trim()
    const winnerCount = parseInt(this.elements.winnerCountInput.value, 10)

    if (this.useMultiRound && this.lotteryManager.rounds.length === 0) {
      this.lotteryManager.setOriginalNames(this.config.names)
    }

    this.useMultiRound = true
    const result = this.lotteryManager.addRound({
      prizeName,
      winnerCount
    })

    if (!result.success) {
      this.showToast(result.error)
      return
    }

    this.updateRoundsUI()
    this.showToast(`已添加轮次: ${result.round.prizeName}`)
  }

  updateRoundsUI() {
    const rounds = this.lotteryManager.rounds
    const progress = this.lotteryManager.getRoundsProgress()

    this.elements.progressBar.style.width = `${progress.percentage}%`
    this.elements.progressText.textContent = `${progress.completed} / ${progress.total} 轮`

    this.elements.roundsList.innerHTML = ''

    rounds.forEach((round, index) => {
      const isCurrent = index === this.lotteryManager.currentRoundIndex
      const roundItem = document.createElement('div')
      roundItem.className = `round-item ${round.status} ${isCurrent ? 'current' : ''}`
      roundItem.dataset.roundId = round.id

      const statusIcon = this.getStatusIcon(round.status)

      let winnersText = ''
      if (round.winners && round.winners.length > 0) {
        winnersText = `<div class="round-winners">中奖: ${round.winners.map(w => w.name).join('、')}</div>`
      }

      roundItem.innerHTML = `
        <span class="round-status-icon">${statusIcon}</span>
        <div class="round-info">
          <div class="round-prize">第 ${index + 1} 轮 · ${round.prizeName}</div>
          <div class="round-meta">${round.winnerCount} 人中奖</div>
          ${winnersText}
        </div>
        <div class="round-actions">
          ${round.status === 'pending' ? `
            <button class="round-edit-btn" data-round-id="${round.id}">编辑</button>
            <button class="round-delete-btn" data-round-id="${round.id}">删除</button>
          ` : ''}
        </div>
      `

      this.elements.roundsList.appendChild(roundItem)
    })

    this.elements.roundsList.querySelectorAll('.round-edit-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation()
        const roundId = parseInt(btn.dataset.roundId, 10)
        this.editRound(roundId)
      })
    })

    this.elements.roundsList.querySelectorAll('.round-delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation()
        const roundId = parseInt(btn.dataset.roundId, 10)
        this.deleteRound(roundId)
      })
    })

    this.updateCurrentRoundIndicator()

    if (rounds.length > 0) {
      const currentRound = this.lotteryManager.getCurrentRound()
      if (!currentRound && !this.lotteryManager.isAllCompleted()) {
        this.elements.startNextRoundBtn.classList.remove('hidden')
      } else {
        this.elements.startNextRoundBtn.classList.add('hidden')
      }

      const completedCount = rounds.filter(r => r.status === 'completed').length
      if (completedCount > 0) {
        this.elements.viewHistoryBtnPanel.classList.remove('hidden')
      }
    }
  }

  getStatusIcon(status) {
    const icons = {
      pending: '○',
      active: '●',
      completed: '✓'
    }
    return icons[status] || '○'
  }

  editRound(roundId) {
    const round = this.lotteryManager.rounds.find(r => r.id === roundId)
    if (!round || round.status !== 'pending') return

    const newPrizeName = prompt('输入奖项名称:', round.prizeName)
    if (newPrizeName === null) return

    const newCountStr = prompt('输入中奖人数:', round.winnerCount.toString())
    if (newCountStr === null) return

    const result = this.lotteryManager.updateRound(roundId, {
      prizeName: newPrizeName,
      winnerCount: newCountStr
    })

    if (!result.success) {
      this.showToast(result.error)
      return
    }

    this.updateRoundsUI()
    this.showToast('轮次已更新')
  }

  deleteRound(roundId) {
    if (!confirm('确定要删除这个轮次吗？')) return

    this.lotteryManager.removeRound(roundId)

    if (this.lotteryManager.rounds.length === 0) {
      this.useMultiRound = false
      this.elements.startNextRoundBtn.classList.add('hidden')
      this.elements.viewHistoryBtnPanel.classList.add('hidden')
      this.elements.currentRoundIndicator.classList.add('hidden')
    }

    this.updateRoundsUI()
    this.showToast('轮次已删除')
  }

  updateCurrentRoundIndicator() {
    const currentRound = this.lotteryManager.getCurrentRound()
    if (currentRound) {
      this.elements.currentRoundIndicator.classList.remove('hidden')
      this.elements.currentRoundText.textContent = `当前: 第 ${this.lotteryManager.currentRoundIndex + 1} 轮 · ${currentRound.prizeName}`
    } else {
      this.elements.currentRoundIndicator.classList.add('hidden')
    }
  }

  startNextRound() {
    const round = this.lotteryManager.startNextRound()
    if (!round) {
      this.showToast('没有更多轮次了')
      return
    }

    const availableNames = this.lotteryManager.getAvailableNames()
    if (availableNames.length === 0) {
      this.showToast('没有可参与抽奖的人员')
      return
    }

    if (round.winnerCount > availableNames.length) {
      this.showToast(`剩余人数不足，最多可抽取 ${availableNames.length} 人`)
      return
    }

    this.config.prizeName = round.prizeName
    this.config.winnerCount = round.winnerCount
    this.config.names = availableNames

    this.sphere.setExcludedNames([...this.lotteryManager.allWinners])
    this.sphere.setNames(this.config.names)

    this.updateRoundsUI()
    this.updateStatus(`准备就绪 - 第 ${this.lotteryManager.currentRoundIndex + 1} 轮: ${round.prizeName} (剩余 ${availableNames.length} 人)`)
    this.showToast(`开始第 ${this.lotteryManager.currentRoundIndex + 1} 轮: ${round.prizeName}`)
  }

  showHistory() {
    const history = this.lotteryManager.getWinningHistory()
    this.historyModal.show(history)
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

    this.lotteryManager.setOriginalNames(nameList)
    this.sphere.clearExcludedNames()
    this.sphere.setNames(nameList)

    this.showToast('配置已应用')
    this.updateStatus('准备就绪 - 张开手掌开始抽奖')
  }

  resetLottery() {
    if (this.currentState !== 'idle') {
      this.showToast('请等待当前抽奖结束')
      return
    }

    if (confirm('确定要重置所有抽奖吗？这将清除所有轮次和中奖记录。')) {
      this.lotteryManager.resetAll()
      this.lotteryManager.rounds = []
      this.useMultiRound = false
      this.sphere.reset()
      this.sphere.setNames(this.config.names)

      this.elements.startNextRoundBtn.classList.add('hidden')
      this.elements.viewHistoryBtnPanel.classList.add('hidden')
      this.elements.currentRoundIndicator.classList.add('hidden')

      this.updateRoundsUI()
      this.updateStatus('已重置 - 张开手掌开始抽奖')
      this.showToast('抽奖已重置')
    }
  }

  onGestureChange(gesture) {
    if (!this.isReady || this.isProcessing) return

    switch (gesture) {
      case 'open':
        this.updateGestureStatus('open', '检测到张开手掌')
        if (this.currentState === 'idle') {
          if (this.useMultiRound) {
            const currentRound = this.lotteryManager.getCurrentRound()
            if (!currentRound) {
              this.showToast('请先点击"开始下一轮"按钮')
              return
            }
          }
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
        await this.delay(500)

        if (this.useMultiRound) {
          this.lotteryManager.completeCurrentRound(winners)
          this.sphere.setExcludedNames([...this.lotteryManager.allWinners])
        }

        const hasNextRound = this.useMultiRound && this.lotteryManager.hasMoreRounds()

        this.winnerModal.show(this.config.prizeName, winners, {
          hasNextRound,
          onNextRound: () => {
            this.startNextRound()
          },
          onViewHistory: () => {
            this.showHistory()
          }
        })

        this.updateStatus(`🎉 恭喜 ${winners.map(w => w.name).join('、')} 中奖！`)

        if (this.useMultiRound) {
          this.updateRoundsUI()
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
