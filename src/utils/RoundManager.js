/**
 * 多轮抽奖管理器 - 单例模式
 * 管理多轮抽奖状态、轮次配置和中奖历史
 */
export class RoundManager {
  static instance = null

  constructor() {
    if (RoundManager.instance) {
      return RoundManager.instance
    }

    this.rounds = []
    this.currentRoundIndex = 0
    this.winnerHistory = []
    this.allWinners = new Set()
    this.isInitialized = false

    RoundManager.instance = this
  }

  static getInstance() {
    if (!RoundManager.instance) {
      RoundManager.instance = new RoundManager()
    }
    return RoundManager.instance
  }

  init(defaultNames) {
    if (this.isInitialized) return

    this.rounds = [
      {
        id: 1,
        name: '第一轮',
        prizeName: '一等奖',
        winnerCount: 1,
        status: 'pending',
        availableNames: [...defaultNames]
      }
    ]
    this.currentRoundIndex = 0
    this.winnerHistory = []
    this.allWinners = new Set()
    this.isInitialized = true
  }

  addRound(prizeName = '新奖项', winnerCount = 1) {
    const newId = this.rounds.length > 0 ? Math.max(...this.rounds.map(r => r.id)) + 1 : 1
    const round = {
      id: newId,
      name: `第${newId}轮`,
      prizeName,
      winnerCount,
      status: 'pending',
      availableNames: []
    }
    this.rounds.push(round)
    return round
  }

  updateRound(roundId, updates) {
    const round = this.rounds.find(r => r.id === roundId)
    if (round) {
      Object.assign(round, updates)
    }
  }

  removeRound(roundId) {
    if (this.rounds.length <= 1) return false

    const index = this.rounds.findIndex(r => r.id === roundId)
    if (index > -1) {
      this.rounds.splice(index, 1)
      if (this.currentRoundIndex >= this.rounds.length) {
        this.currentRoundIndex = this.rounds.length - 1
      }
      return true
    }
    return false
  }

  getCurrentRound() {
    return this.rounds[this.currentRoundIndex] || null
  }

  getRoundById(roundId) {
    return this.rounds.find(r => r.id === roundId)
  }

  getAllRounds() {
    return [...this.rounds]
  }

  startCurrentRound(allNames) {
    const round = this.getCurrentRound()
    if (!round) return false

    round.availableNames = allNames.filter(name => !this.allWinners.has(name))
    round.status = 'active'
    return true
  }

  recordWinners(winners) {
    const round = this.getCurrentRound()
    if (!round) return

    const winnerNames = winners.map(w => w.name)

    const historyEntry = {
      roundId: round.id,
      roundName: round.name,
      prizeName: round.prizeName,
      winners: winnerNames,
      timestamp: Date.now()
    }
    this.winnerHistory.push(historyEntry)

    winnerNames.forEach(name => this.allWinners.add(name))

    round.status = 'completed'
  }

  canStartNextRound() {
    return this.currentRoundIndex < this.rounds.length - 1
  }

  startNextRound(allNames) {
    if (!this.canStartNextRound()) return false

    this.currentRoundIndex++
    return this.startCurrentRound(allNames)
  }

  getProgress() {
    const completed = this.rounds.filter(r => r.status === 'completed').length
    return {
      completed,
      total: this.rounds.length,
      percentage: this.rounds.length > 0 ? (completed / this.rounds.length) * 100 : 0
    }
  }

  getAvailableNames(allNames) {
    return allNames.filter(name => !this.allWinners.has(name))
  }

  getWinnerHistory() {
    return [...this.winnerHistory]
  }

  isWinner(name) {
    return this.allWinners.has(name)
  }

  reset() {
    this.rounds.forEach(round => {
      round.status = 'pending'
      round.availableNames = []
    })
    this.currentRoundIndex = 0
    this.winnerHistory = []
    this.allWinners = new Set()
  }

  fullReset(defaultNames) {
    this.rounds = []
    this.currentRoundIndex = 0
    this.winnerHistory = []
    this.allWinners = new Set()
    this.isInitialized = false
    this.init(defaultNames)
  }
}
