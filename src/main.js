import './styles/main.css'
import { Starfield } from './utils/starfield.js'
import { GestureDetector } from './utils/gestureDetector.js'
import { LotterySphere } from './components/LotterySphere.js'
import { WinnerModal } from './components/WinnerModal.js'
import { RoundManager } from './utils/RoundManager.js'

class LotteryApp {
  constructor() {
    this.isReady = false
    this.isProcessing = false
    this.currentState = 'idle'

    this.config = {
      names: this.getDefaultNames()
    }

    this.starfield = null
    this.sphere = null
    this.gestureDetector = null
    this.winnerModal = null
    this.roundManager = RoundManager.getInstance()

    this.elements = {
      loading: document.getElementById('loading-overlay'),
      status: document.getElementById('lottery-status'),
      gestureIcon: document.getElementById('gesture-icon'),
      gestureText: document.getElementById('gesture-text'),
      nameListInput: document.getElementById('name-list'),
      applyBtn: document.getElementById('apply-config'),
      resetBtn: document.getElementById('reset-lottery'),
      togglePanelBtn: document.getElementById('toggle-panel'),
      controlPanel: document.getElementById('control-panel'),
      roundsList: document.getElementById('rounds-list'),
      addRoundBtn: document.getElementById('add-round'),
      nextRoundBtn: document.getElementById('next-round'),
      viewHistoryBtn: document.getElementById('view-history'),
      progressFill: document.getElementById('progress-fill'),
      progressLabel: document.getElementById('progress-label'),
      currentRoundBadge: document.getElementById('current-round-badge'),
      currentPrize: document.getElementById('current-prize'),
      remainingCount: document.getElementById('remaining-count'),
      historyModal: document.getElementById('history-modal'),
      historyBackdrop: document.getElementById('history-backdrop'),
      historyList: document.getElementById('history-list'),
      closeHistoryBtn: document.getElementById('close-history'),
      exportHistoryBtn: document.getElementById('export-history'),
      winnersList: document.getElementById('winners-list'),
      winnersCount: document.getElementById('winners-count')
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

      this.winnerModal = new WinnerModal()

      this.roundManager.init(this.getDefaultNames())

      this.initConfigPanel()
      this.initRoundControls()
      this.initHistoryModal()

      await this.initGestureDetector()

      this.updateRoundUI()
      this.updateSphereNames()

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
    this.elements.nameListInput.value = this.config.names.join('\n')

    this.elements.applyBtn.addEventListener('click', () => {
      this.applyNameList()
    })

    this.elements.resetBtn.addEventListener('click', () => {
      this.resetAll()
    })

    this.elements.togglePanelBtn.addEventListener('click', () => {
      this.elements.controlPanel.classList.toggle('collapsed')
      this.elements.togglePanelBtn.textContent =
        this.elements.controlPanel.classList.contains('collapsed') ? '+' : '−'
    })
  }

  initRoundControls() {
    this.elements.addRoundBtn.addEventListener('click', () => {
      this.addNewRound()
    })

    this.elements.nextRoundBtn.addEventListener('click', () => {
      this.startNextRound()
    })

    this.elements.viewHistoryBtn.addEventListener('click', () => {
      this.showHistoryModal()
    })
  }

  initHistoryModal() {
    this.elements.closeHistoryBtn.addEventListener('click', () => {
      this.hideHistoryModal()
    })

    this.elements.historyBackdrop.addEventListener('click', () => {
      this.hideHistoryModal()
    })

    this.elements.exportHistoryBtn.addEventListener('click', () => {
      this.exportHistory()
    })
  }

  applyNameList() {
    const nameList = this.elements.nameListInput.value
      .split('\n')
      .map(n => n.trim())
      .filter(n => n.length > 0)

    if (nameList.length < 2) {
      this.showToast('请至少输入2个参与者')
      return
    }

    this.config.names = nameList
    this.roundManager.fullReset(nameList)

    this.updateRoundUI()
    this.updateSphereNames()

    this.showToast('名单已应用，轮次已重置')
    this.updateStatus('准备就绪 - 张开手掌开始抽奖')
  }

  addNewRound() {
    const round = this.roundManager.addRound('新奖项', 1)
    this.updateRoundUI()
    this.showToast(`已添加 ${round.name}`)
  }

  editRound(roundId) {
    const round = this.roundManager.getRoundById(roundId)
    if (!round || round.status === 'active') {
      this.showToast('无法编辑当前进行中的轮次')
      return
    }

    const modal = this.createRoundEditModal(round)
    document.body.appendChild(modal)
  }

  createRoundEditModal(round) {
    const modal = document.createElement('div')
    modal.className = 'round-edit-modal'

    modal.innerHTML = `
      <h3>编辑轮次</h3>
      <div class="form-group">
        <label>轮次名称</label>
        <input type="text" id="edit-round-name" value="${round.name}">
      </div>
      <div class="form-group">
        <label>奖项名称</label>
        <input type="text" id="edit-prize-name" value="${round.prizeName}">
      </div>
      <div class="form-group">
        <label>中奖人数</label>
        <input type="number" id="edit-winner-count" value="${round.winnerCount}" min="1">
      </div>
      <div class="modal-actions">
        <button id="cancel-edit" class="btn-secondary">取消</button>
        <button id="save-edit" class="btn-primary">保存</button>
      </div>
    `

    const backdrop = document.createElement('div')
    backdrop.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.7);
      z-index: 1999;
    `

    backdrop.addEventListener('click', () => {
      modal.remove()
      backdrop.remove()
    })

    modal.querySelector('#cancel-edit').addEventListener('click', () => {
      modal.remove()
      backdrop.remove()
    })

    modal.querySelector('#save-edit').addEventListener('click', () => {
      const name = modal.querySelector('#edit-round-name').value.trim()
      const prizeName = modal.querySelector('#edit-prize-name').value.trim()
      const winnerCount = parseInt(modal.querySelector('#edit-winner-count').value, 10)

      if (name && prizeName && winnerCount > 0) {
        this.roundManager.updateRound(round.id, {
          name,
          prizeName,
          winnerCount
        })
        this.updateRoundUI()
        this.showToast('轮次已更新')
      }

      modal.remove()
      backdrop.remove()
    })

    document.body.appendChild(backdrop)
    return modal
  }

  deleteRound(roundId) {
    const round = this.roundManager.getRoundById(roundId)
    if (!round) return

    if (round.status === 'active') {
      this.showToast('无法删除当前进行中的轮次')
      return
    }

    if (this.roundManager.removeRound(roundId)) {
      this.updateRoundUI()
      this.showToast('轮次已删除')
    } else {
      this.showToast('至少保留一个轮次')
    }
  }

  startNextRound() {
    if (this.currentState !== 'idle') {
      this.showToast('请等待当前抽奖结束')
      return
    }

    if (!this.roundManager.canStartNextRound()) {
      this.showToast('已经是最后一轮')
      return
    }

    this.sphere.reset()

    if (this.roundManager.startNextRound(this.config.names)) {
      this.updateRoundUI()
      this.updateSphereNames()
      this.showToast('已开始下一轮')
      this.updateStatus('准备就绪 - 张开手掌开始抽奖')
    }
  }

  updateRoundUI() {
    const rounds = this.roundManager.getAllRounds()
    const currentRound = this.roundManager.getCurrentRound()
    const progress = this.roundManager.getProgress()

    this.elements.roundsList.innerHTML = ''
    rounds.forEach(round => {
      const item = this.createRoundItem(round, round.id === currentRound?.id)
      this.elements.roundsList.appendChild(item)
    })

    this.elements.progressFill.style.width = `${progress.percentage}%`
    this.elements.progressLabel.textContent = `${progress.completed} / ${progress.total} 轮完成`

    if (currentRound) {
      this.elements.currentRoundBadge.textContent = currentRound.name
      this.elements.currentPrize.textContent = currentRound.prizeName

      const availableNames = this.roundManager.getAvailableNames(this.config.names)
      this.elements.remainingCount.textContent = `剩余 ${availableNames.length} 人`
    }

    this.elements.nextRoundBtn.disabled = !this.roundManager.canStartNextRound() ||
      currentRound?.status !== 'completed'

    this.updateWinnersList()
  }

  updateWinnersList() {
    const history = this.roundManager.getWinnerHistory()
    const allWinners = []

    history.forEach(entry => {
      entry.winners.forEach(name => {
        allWinners.push({
          name,
          prizeName: entry.prizeName,
          roundName: entry.roundName
        })
      })
    })

    this.elements.winnersCount.textContent = `${allWinners.length} 人`

    if (allWinners.length === 0) {
      this.elements.winnersList.innerHTML = '<div class="winners-empty">暂无中奖人员</div>'
      return
    }

    this.elements.winnersList.innerHTML = ''
    allWinners.forEach(winner => {
      const item = this.createWinnerItem(winner)
      this.elements.winnersList.appendChild(item)
    })
  }

  createWinnerItem(winner) {
    const item = document.createElement('div')
    item.className = 'winner-item'

    const firstChar = winner.name.charAt(0)

    item.innerHTML = `
      <div class="winner-avatar">${firstChar}</div>
      <div class="winner-info">
        <div class="winner-name">${winner.name}</div>
        <div class="winner-prize">${winner.prizeName}</div>
      </div>
    `

    return item
  }

  createRoundItem(round, isActive) {
    const item = document.createElement('div')
    item.className = `round-item ${round.status} ${isActive ? 'active' : ''}`

    const statusIcons = {
      pending: '⏳',
      active: '🎯',
      completed: '✅'
    }

    item.innerHTML = `
      <div class="round-status-icon">${statusIcons[round.status]}</div>
      <div class="round-info">
        <span class="round-name">${round.name}</span>
        <span class="round-prize">${round.prizeName}</span>
        <span class="round-count">${round.winnerCount} 人中奖</span>
      </div>
      <div class="round-actions">
        <button class="round-edit-btn" title="编辑">✏️</button>
        <button class="round-delete-btn" title="删除">🗑️</button>
      </div>
    `

    item.querySelector('.round-edit-btn').addEventListener('click', (e) => {
      e.stopPropagation()
      this.editRound(round.id)
    })

    item.querySelector('.round-delete-btn').addEventListener('click', (e) => {
      e.stopPropagation()
      this.deleteRound(round.id)
    })

    return item
  }

  updateSphereNames() {
    const availableNames = this.roundManager.getAvailableNames(this.config.names)
    const excludedNames = Array.from(this.roundManager.allWinners)
    this.sphere.setNames(this.config.names, excludedNames)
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
    const currentRound = this.roundManager.getCurrentRound()
    const availableNames = this.roundManager.getAvailableNames(this.config.names)

    if (availableNames.length === 0) {
      this.showToast('没有可参与抽奖的人员')
      return
    }

    if (availableNames.length < currentRound.winnerCount) {
      this.showToast(`剩余人数不足 ${currentRound.winnerCount} 人`)
      return
    }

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
      const currentRound = this.roundManager.getCurrentRound()
      const winners = await this.sphere.stopAndSelect(currentRound.winnerCount)

      if (winners.length > 0) {
        await this.delay(500)

        this.roundManager.recordWinners(winners)

        this.winnerModal.show(currentRound.prizeName, winners)
        this.updateStatus(`🎉 恭喜 ${winners.map(w => w.name).join('、')} 中奖！`)

        this.updateRoundUI()
        this.sphere.updateExcludedNames(Array.from(this.roundManager.allWinners))
      } else {
        this.updateStatus('没有可抽取的参与者')
      }
    } finally {
      this.isProcessing = false
      this.currentState = 'idle'
    }
  }

  showHistoryModal() {
    const history = this.roundManager.getWinnerHistory()
    this.elements.historyList.innerHTML = ''

    if (history.length === 0) {
      this.elements.historyList.innerHTML = '<div class="history-empty">暂无中奖记录</div>'
    } else {
      history.reverse().forEach(entry => {
        const item = document.createElement('div')
        item.className = 'history-item'

        const time = new Date(entry.timestamp).toLocaleString('zh-CN')

        item.innerHTML = `
          <div class="history-round">
            <span class="history-round-name">${entry.roundName}</span>
            <span class="history-prize">${entry.prizeName}</span>
          </div>
          <div class="history-winners">
            ${entry.winners.map(w => `<span class="history-winner-tag">${w}</span>`).join('')}
          </div>
        `

        this.elements.historyList.appendChild(item)
      })
    }

    this.elements.historyModal.classList.remove('hidden')
  }

  hideHistoryModal() {
    this.elements.historyModal.classList.add('hidden')
  }

  exportHistory() {
    const history = this.roundManager.getWinnerHistory()
    if (history.length === 0) {
      this.showToast('暂无记录可导出')
      return
    }

    let text = '中奖历史记录\n'
    text += '=' .repeat(40) + '\n\n'

    history.forEach(entry => {
      const time = new Date(entry.timestamp).toLocaleString('zh-CN')
      text += `${entry.roundName} - ${entry.prizeName}\n`
      text += `时间: ${time}\n`
      text += `中奖者: ${entry.winners.join('、')}\n`
      text += '-'.repeat(40) + '\n\n'
    })

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `中奖历史_${new Date().toLocaleDateString('zh-CN')}.txt`
    a.click()
    URL.revokeObjectURL(url)

    this.showToast('记录已导出')
  }

  resetAll() {
    if (this.currentState !== 'idle') {
      this.showToast('请等待当前抽奖结束')
      return
    }

    this.sphere.reset()
    this.roundManager.fullReset(this.config.names)

    this.updateRoundUI()
    this.updateSphereNames()

   this.updateStatus('已重置 - 张开手掌开始抽奖')
    this.showToast('全部已重置')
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
