import { RoundManager } from './RoundManager.js'

const RoundEditor = (function () {
  let instance = null

  function createInstance() {
    return {
      container: null,
      onRoundsChange: null,

      init(containerId, onRoundsChange) {
        this.container = document.getElementById(containerId)
        this.onRoundsChange = onRoundsChange
        this.render()
      },

      render() {
        if (!this.container) return

        const roundManager = RoundManager.getInstance()
        const rounds = roundManager.rounds
        const currentIdx = roundManager.currentRoundIndex
        const completedCount = roundManager.getCompletedRoundsCount()
        const totalCount = rounds.length
        const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0

        let progressBarHtml = ''
        if (totalCount > 0) {
          progressBarHtml = `
            <div class="round-progress-bar">
              <div class="round-progress-fill" style="width: ${progressPercent}%"></div>
              <div class="round-progress-text">${completedCount}/${totalCount} 轮已完成</div>
            </div>
          `
        }

        let roundsListHtml = rounds.map((round, idx) => {
          const isCurrent = idx === currentIdx
          const isCompleted = round.completed
          let stateClass = 'round-item-pending'
          if (isCompleted) stateClass = 'round-item-completed'
          else if (isCurrent) stateClass = 'round-item-current'

          return `
            <div class="round-item ${stateClass}" data-index="${idx}">
              <div class="round-indicator">
                ${isCompleted ? '<span class="round-check">✓</span>' : isCurrent ? '<span class="round-active-dot"></span>' : `<span class="round-number">${idx + 1}</span>`}
              </div>
              <div class="round-info">
                ${isCompleted
                  ? `<span class="round-prize-text">${round.prizeName}</span><span class="round-winner-count-text">(${round.winners.join('、')})</span>`
                  : `<input class="round-prize-input" data-index="${idx}" data-field="prizeName" value="${round.prizeName}" placeholder="奖项名称" ${isCurrent ? 'disabled' : ''}/>
                     <input class="round-count-input" type="number" data-index="${idx}" data-field="winnerCount" value="${round.winnerCount}" min="1" max="50" ${isCurrent ? 'disabled' : ''}/>`
                }
              </div>
              <button class="round-delete-btn" data-index="${idx}" title="删除轮次" ${isCompleted ? 'disabled' : ''}>✕</button>
            </div>
          `
        }).join('')

        if (rounds.length === 0) {
          roundsListHtml = '<div class="round-empty">尚未添加轮次</div>'
        }

        this.container.innerHTML = `
          ${progressBarHtml}
          <div class="round-list">${roundsListHtml}</div>
          <button id="add-round-btn" class="btn-add-round">+ 添加轮次</button>
        `

        this.bindEvents()
      },

      bindEvents() {
        const addBtn = document.getElementById('add-round-btn')
        if (addBtn) {
          addBtn.addEventListener('click', () => {
            const roundManager = RoundManager.getInstance()
            roundManager.addRound('', 1)
            this.render()
            if (this.onRoundsChange) this.onRoundsChange()
          })
        }

        const deleteBtns = this.container.querySelectorAll('.round-delete-btn')
        deleteBtns.forEach(btn => {
          btn.addEventListener('click', (e) => {
            const idx = parseInt(e.currentTarget.dataset.index, 10)
            const roundManager = RoundManager.getInstance()
            roundManager.removeRound(idx)
            this.render()
            if (this.onRoundsChange) this.onRoundsChange()
          })
        })

        const prizeInputs = this.container.querySelectorAll('.round-prize-input')
        prizeInputs.forEach(input => {
          input.addEventListener('change', (e) => {
            const idx = parseInt(e.target.dataset.index, 10)
            const roundManager = RoundManager.getInstance()
            roundManager.updateRound(idx, e.target.value, roundManager.rounds[idx].winnerCount)
            if (this.onRoundsChange) this.onRoundsChange()
          })
        })

        const countInputs = this.container.querySelectorAll('.round-count-input')
        countInputs.forEach(input => {
          input.addEventListener('change', (e) => {
            const idx = parseInt(e.target.dataset.index, 10)
            const roundManager = RoundManager.getInstance()
            const val = parseInt(e.target.value, 10)
            roundManager.updateRound(idx, roundManager.rounds[idx].prizeName, val > 0 ? val : 1)
            if (this.onRoundsChange) this.onRoundsChange()
          })
        })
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

export { RoundEditor }
