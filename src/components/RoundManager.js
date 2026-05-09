const RoundManager = (function () {
  let instance = null

  function createInstance() {
    return {
      rounds: [],
      currentRoundIndex: -1,
      excludedNames: new Set(),
      roundHistory: [],

      addRound(prizeName, winnerCount) {
        this.rounds.push({
          prizeName: prizeName || `第${this.rounds.length + 1}轮`,
          winnerCount: winnerCount || 1,
          completed: false,
          winners: []
        })
      },

      removeRound(index) {
        if (index < 0 || index >= this.rounds.length) return
        if (this.rounds[index].completed) {
          const roundWinners = this.rounds[index].winners
          roundWinners.forEach(w => this.excludedNames.delete(w))
        }
        this.rounds.splice(index, 1)
        if (this.currentRoundIndex >= this.rounds.length) {
          this.currentRoundIndex = this.rounds.length - 1
        }
      },

      updateRound(index, prizeName, winnerCount) {
        if (index < 0 || index >= this.rounds.length) return
        if (this.rounds[index].completed) return
        this.rounds[index].prizeName = prizeName
        this.rounds[index].winnerCount = winnerCount
      },

      startNextRound() {
        const nextIndex = this.currentRoundIndex + 1
        if (nextIndex >= this.rounds.length) return null
        this.currentRoundIndex = nextIndex
        return this.getCurrentRound()
      },

      getCurrentRound() {
        if (this.currentRoundIndex < 0 || this.currentRoundIndex >= this.rounds.length) return null
        return this.rounds[this.currentRoundIndex]
      },

      completeCurrentRound(winners) {
        const round = this.getCurrentRound()
        if (!round) return
        round.completed = true
        round.winners = winners.map(w => w.name)
        winners.forEach(w => this.excludedNames.add(w.name))
        this.roundHistory.push({
          roundIndex: this.currentRoundIndex,
          prizeName: round.prizeName,
          winners: [...round.winners],
          timestamp: Date.now()
        })
      },

      getAvailableNames(allNames) {
        return allNames.filter(n => !this.excludedNames.has(n))
      },

      hasMoreRounds() {
        return this.currentRoundIndex + 1 < this.rounds.length
      },

      isAllRoundsCompleted() {
        return this.rounds.length > 0 && this.rounds.every(r => r.completed)
      },

      getCompletedRoundsCount() {
        return this.rounds.filter(r => r.completed).length
      },

      reset() {
        this.rounds = []
        this.currentRoundIndex = -1
        this.excludedNames.clear()
        this.roundHistory = []
      }
    }
  }

  return {
    getInstance() {
      if (!instance) {
        instance = createInstance()
      }
      return instance
    }
  }
})()

export { RoundManager }
