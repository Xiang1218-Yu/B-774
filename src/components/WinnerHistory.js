import { RoundManager } from './RoundManager.js'

const WinnerHistory = (function () {
  let instance = null

  function createInstance() {
    return {
      modal: null,
      isOpen: false,

      init() {
        this.modal = document.getElementById('history-modal')
        this.bindEvents()
      },

      bindEvents() {
        const closeBtn = document.getElementById('close-history')
        const backdrop = document.getElementById('history-backdrop')
        if (closeBtn) closeBtn.addEventListener('click', () => this.hide())
        if (backdrop) backdrop.addEventListener('click', () => this.hide())
      },

      show() {
        if (this.isOpen || !this.modal) return
        this.isOpen = true
        this.render()
        this.modal.classList.remove('hidden')
      },

      hide() {
        if (!this.isOpen || !this.modal) return
        this.isOpen = false
        this.modal.classList.add('hidden')
      },

      render() {
        const listEl = document.getElementById('history-list')
        if (!listEl) return

        const roundManager = RoundManager.getInstance()
        const history = roundManager.roundHistory

        if (history.length === 0) {
          listEl.innerHTML = '<div class="history-empty">暂无中奖记录</div>'
          return
        }

        listEl.innerHTML = history.map((record, idx) => {
          const time = new Date(record.timestamp)
          const timeStr = `${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}:${time.getSeconds().toString().padStart(2, '0')}`
          return `
            <div class="history-item">
              <div class="history-item-header">
                <span class="history-round-badge">第${record.roundIndex + 1}轮</span>
                <span class="history-prize">${record.prizeName}</span>
                <span class="history-time">${timeStr}</span>
              </div>
              <div class="history-winners">
                ${record.winners.map(w => `<span class="history-winner-tag">${w}</span>`).join('')}
              </div>
            </div>
          `
        }).join('')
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

export { WinnerHistory }
