export class HistoryModal {
  constructor() {
    this.modal = document.getElementById('history-modal')
    this.backdrop = document.getElementById('history-backdrop')
    this.listContainer = document.getElementById('history-list')
    this.closeButton = document.getElementById('close-history')

    this.isOpen = false
    this.bindEvents()
  }

  bindEvents() {
    this.closeButton.addEventListener('click', () => this.hide())
    this.backdrop.addEventListener('click', () => this.hide())
  }

  show(history) {
    this.isOpen = true
    this.renderHistory(history)
    this.modal.classList.remove('hidden')
  }

  renderHistory(history) {
    this.listContainer.innerHTML = ''

    if (!history || history.length === 0) {
      const emptyEl = document.createElement('div')
      emptyEl.className = 'history-empty'
      emptyEl.textContent = '暂无中奖记录'
      this.listContainer.appendChild(emptyEl)
      return
    }

    history.forEach((item, index) => {
      const itemEl = document.createElement('div')
      itemEl.className = 'history-item'

      const prizeEl = document.createElement('div')
      prizeEl.className = 'history-prize'
      prizeEl.textContent = `第 ${index + 1} 轮 - ${item.prizeName}`

      const winnersEl = document.createElement('div')
      winnersEl.className = 'history-winners'

      item.winners.forEach(winner => {
        const winnerTag = document.createElement('span')
        winnerTag.className = 'history-winner-tag'
        winnerTag.textContent = winner.name
        winnersEl.appendChild(winnerTag)
      })

      itemEl.appendChild(prizeEl)
      itemEl.appendChild(winnersEl)
      this.listContainer.appendChild(itemEl)
    })
  }

  hide() {
    if (!this.isOpen) return
    this.isOpen = false
    this.modal.classList.add('hidden')
  }
}
