export class LotteryManager {
  static instance = null

  constructor() {
    if (LotteryManager.instance) {
      return LotteryManager.instance
    }

    this.rounds = []
    this.currentRoundIndex = -1
    this.allWinners = new Set()
    this.originalNames = []
    this.idCounter = 0

    LotteryManager.instance = this
  }

  static getInstance() {
    if (!LotteryManager.instance) {
      LotteryManager.instance = new LotteryManager()
    }
    return LotteryManager.instance
  }

  generateUniqueId() {
    this.idCounter++
    return `${Date.now()}-${this.idCounter}-${Math.random().toString(36).substr(2, 9)}`
  }

  setOriginalNames(names) {
    this.originalNames = [...names]
    this.allWinners.clear()
  }

  addRound(roundConfig) {
    if (!roundConfig || typeof roundConfig !== 'object') {
      return { success: false, error: '无效的轮次配置' }
    }

    const { prizeName, winnerCount } = roundConfig
    const validation = this.validateRoundConfig(prizeName, winnerCount)

    if (!validation.isValid) {
      return { success: false, error: validation.error }
    }

    const round = {
      id: this.generateUniqueId(),
      prizeName: validation.prizeName,
      winnerCount: validation.winnerCount,
      status: 'pending',
      winners: []
    }
    this.rounds.push(round)
    return { success: true, round }
  }

  updateRound(roundId, roundConfig) {
    if (!roundConfig || typeof roundConfig !== 'object') {
      return { success: false, error: '无效的轮次配置' }
    }

    const round = this.rounds.find(r => r.id === roundId)
    if (!round || round.status !== 'pending') {
      return { success: false, error: '轮次不存在或不可编辑' }
    }

    const { prizeName, winnerCount } = roundConfig
    const validation = this.validateRoundConfig(prizeName, winnerCount)

    if (!validation.isValid) {
      return { success: false, error: validation.error }
    }

    round.prizeName = validation.prizeName
    round.winnerCount = validation.winnerCount
    return { success: true, round }
  }

  validateRoundConfig(prizeName, winnerCount) {
    const trimmedPrizeName = typeof prizeName === 'string' ? prizeName.trim() : ''
    const parsedCount = typeof winnerCount === 'number' ? winnerCount : parseInt(winnerCount, 10)

    if (!trimmedPrizeName) {
      return { isValid: false, error: '奖项名称不能为空' }
    }

    if (trimmedPrizeName.length > 50) {
      return { isValid: false, error: '奖项名称不能超过50个字符' }
    }

    if (isNaN(parsedCount) || !isFinite(parsedCount)) {
      return { isValid: false, error: '中奖人数必须是有效数字' }
    }

    if (!Number.isInteger(parsedCount)) {
      return { isValid: false, error: '中奖人数必须是整数' }
    }

    if (parsedCount < 1) {
      return { isValid: false, error: '中奖人数至少为1人' }
    }

    if (parsedCount > 100) {
      return { isValid: false, error: '中奖人数不能超过100人' }
    }

    return {
      isValid: true,
      prizeName: trimmedPrizeName,
      winnerCount: parsedCount
    }
  }

  removeRound(roundId) {
    const index = this.rounds.findIndex(r => r.id === roundId)
    if (index > -1) {
      const round = this.rounds[index]
      if (round.status === 'completed') {
        round.winners.forEach(w => this.allWinners.delete(w.name))
      }
      if (this.currentRoundIndex > index) {
        this.currentRoundIndex--
      } else if (this.currentRoundIndex === index) {
        this.currentRoundIndex = -1
      }
      this.rounds.splice(index, 1)
    }
  }

  getCurrentRound() {
    if (this.currentRoundIndex >= 0 && this.currentRoundIndex < this.rounds.length) {
      return this.rounds[this.currentRoundIndex]
    }
    return null
  }

  startNextRound() {
    const nextIndex = this.currentRoundIndex + 1
    if (nextIndex < this.rounds.length) {
      this.currentRoundIndex = nextIndex
      this.rounds[this.currentRoundIndex].status = 'active'
      return this.rounds[this.currentRoundIndex]
    }
    return null
  }

  completeCurrentRound(winners) {
    const round = this.getCurrentRound()
    if (round) {
      round.status = 'completed'
      round.winners = winners.map(w => ({
        name: w.name,
        time: new Date().toLocaleString()
      }))
      winners.forEach(w => this.allWinners.add(w.name))
    }
    return round
  }

  getAvailableNames() {
    return this.originalNames.filter(name => !this.allWinners.has(name))
  }

  isNameWinner(name) {
    return this.allWinners.has(name)
  }

  hasMoreRounds() {
    return this.currentRoundIndex < this.rounds.length - 1
  }

  isAllCompleted() {
    return this.rounds.length > 0 && this.rounds.every(r => r.status === 'completed')
  }

  resetAll() {
    this.allWinners.clear()
    this.currentRoundIndex = -1
    this.rounds.forEach(r => {
      r.status = 'pending'
      r.winners = []
    })
  }

  resetRound(roundId) {
    const round = this.rounds.find(r => r.id === roundId)
    if (round) {
      round.winners.forEach(w => this.allWinners.delete(w.name))
      round.status = 'pending'
      round.winners = []
    }
  }

  getWinningHistory() {
    return this.rounds
      .filter(r => r.status === 'completed')
      .map(r => ({
        prizeName: r.prizeName,
        winners: r.winners
      }))
  }

  getRoundsProgress() {
    const total = this.rounds.length
    const completed = this.rounds.filter(r => r.status === 'completed').length
    return {
      total,
      completed,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0
    }
  }
}
