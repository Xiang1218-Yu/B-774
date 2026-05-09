/**
 * 动态粒子星空背景
 * 使用 Canvas 2D 绘制流星和星星效果
 */
export class Starfield {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId)
    this.ctx = this.canvas.getContext('2d')
    this.stars = []
    this.shootingStars = []
    this.animationId = null

    this.config = {
      starCount: 200,
      starSpeed: 0.02,
      shootingStarInterval: 3000,
      maxShootingStars: 3
    }

    this.resize()
    this.init()
    this.bindEvents()
  }

  resize() {
    this.width = window.innerWidth
    this.height = window.innerHeight
    this.canvas.width = this.width
    this.canvas.height = this.height
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize())
  }

  init() {
    // 创建静态星星
    this.stars = []
    for (let i = 0; i < this.config.starCount; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: Math.random() * 1.5 + 0.5,
        opacity: Math.random() * 0.5 + 0.5,
        twinkleSpeed: Math.random() * 0.02 + 0.01,
        twinklePhase: Math.random() * Math.PI * 2
      })
    }

    // 定期生成流星
    this.shootingStarTimer = setInterval(() => {
      if (this.shootingStars.length < this.config.maxShootingStars) {
        this.createShootingStar()
      }
    }, this.config.shootingStarInterval)
  }

  createShootingStar() {
    const startX = Math.random() * this.width * 0.8
    const startY = Math.random() * this.height * 0.3

    this.shootingStars.push({
      x: startX,
      y: startY,
      length: Math.random() * 80 + 60,
      speed: Math.random() * 15 + 10,
      angle: Math.PI / 4 + (Math.random() - 0.5) * 0.3,
      opacity: 1,
      trail: []
    })
  }

  update() {
    // 更新星星闪烁
    this.stars.forEach(star => {
      star.twinklePhase += star.twinkleSpeed
      star.currentOpacity = star.opacity * (0.5 + 0.5 * Math.sin(star.twinklePhase))
    })

    // 更新流星
    this.shootingStars = this.shootingStars.filter(star => {
      star.x += Math.cos(star.angle) * star.speed
      star.y += Math.sin(star.angle) * star.speed
      star.opacity -= 0.01

      // 添加轨迹点
      star.trail.push({ x: star.x, y: star.y, opacity: star.opacity })
      if (star.trail.length > 20) {
        star.trail.shift()
      }

      return star.opacity > 0 && star.x < this.width && star.y < this.height
    })
  }

  draw() {
    // 清空画布
    this.ctx.fillStyle = 'rgba(10, 10, 26, 1)'
    this.ctx.fillRect(0, 0, this.width, this.height)

    // 绘制渐变背景
    const gradient = this.ctx.createRadialGradient(
      this.width / 2, this.height / 2, 0,
      this.width / 2, this.height / 2, this.width * 0.7
    )
    gradient.addColorStop(0, 'rgba(20, 20, 60, 0.3)')
    gradient.addColorStop(0.5, 'rgba(10, 10, 40, 0.2)')
    gradient.addColorStop(1, 'rgba(10, 10, 26, 0)')
    this.ctx.fillStyle = gradient
    this.ctx.fillRect(0, 0, this.width, this.height)

    // 绘制星星
    this.stars.forEach(star => {
      this.ctx.beginPath()
      this.ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2)
      this.ctx.fillStyle = `rgba(255, 255, 255, ${star.currentOpacity})`
      this.ctx.fill()

      // 星光效果
      if (star.radius > 1) {
        const glow = this.ctx.createRadialGradient(
          star.x, star.y, 0,
          star.x, star.y, star.radius * 4
        )
        glow.addColorStop(0, `rgba(0, 245, 255, ${star.currentOpacity * 0.3})`)
        glow.addColorStop(1, 'rgba(0, 245, 255, 0)')
        this.ctx.fillStyle = glow
        this.ctx.beginPath()
        this.ctx.arc(star.x, star.y, star.radius * 4, 0, Math.PI * 2)
        this.ctx.fill()
      }
    })

    // 绘制流星
    this.shootingStars.forEach(star => {
      // 绘制轨迹
      star.trail.forEach((point, index) => {
        const trailOpacity = (index / star.trail.length) * point.opacity * 0.5
        this.ctx.beginPath()
        this.ctx.arc(point.x, point.y, 2 * (index / star.trail.length), 0, Math.PI * 2)
        this.ctx.fillStyle = `rgba(0, 245, 255, ${trailOpacity})`
        this.ctx.fill()
      })

      // 绘制流星头部
      const headGradient = this.ctx.createRadialGradient(
        star.x, star.y, 0,
        star.x, star.y, 8
      )
      headGradient.addColorStop(0, `rgba(255, 255, 255, ${star.opacity})`)
      headGradient.addColorStop(0.3, `rgba(0, 245, 255, ${star.opacity * 0.8})`)
      headGradient.addColorStop(1, 'rgba(0, 245, 255, 0)')

      this.ctx.beginPath()
      this.ctx.arc(star.x, star.y, 8, 0, Math.PI * 2)
      this.ctx.fillStyle = headGradient
      this.ctx.fill()
    })
  }

  animate() {
    this.update()
    this.draw()
    this.animationId = requestAnimationFrame(() => this.animate())
  }

  start() {
    if (!this.animationId) {
      this.animate()
    }
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId)
      this.animationId = null
    }
    if (this.shootingStarTimer) {
      clearInterval(this.shootingStarTimer)
    }
  }
}
