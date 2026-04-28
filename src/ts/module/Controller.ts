import CreateMap from './CreateMap'
import Tank from './Tank'
import Bullet from "./Bullet";
import Enemy from "./Enemy";

// 控制器、将所有类连接起来的桥梁
export default class Controller{
  // 敌人对象
  Enemy: Enemy
  // 子弹对象
  Bullet: Bullet
  // 地图对象
  CreateMap: CreateMap
  // 坦克对象
  Tank: Tank
  // 当前是否在移动状态（按键按下）
  isMove: boolean
  // 当前是否有惯性移动
  isInertiaMove: boolean
  // 方向
  dir: '上' | '下' | '左' | '右'
  // 惯性方向
  inertiaDir: '上' | '下' | '左' | '右'
  // 惯性速度
  inertiaSpeed: number
  // 发射子弹的定时器ID(防抖效果)
  bulletTimeID: NodeJS.Timer | null

  constructor() {
    this.CreateMap = new CreateMap()

    const { config } = this.CreateMap
    this.Tank = new Tank(config.myTankSeed, config.myTankColor, 0)
    this.Bullet = new Bullet()
    this.Enemy = new Enemy()
    this.isMove = false
    this.isInertiaMove = false
    this.dir = '下'
    this.inertiaDir = '下'
    this.inertiaSpeed = 0
    this.bulletTimeID = null
    this.controllerHandle()
    this.redraw()
  }

  start(level: number) {
    // 初始化
    this.Tank.isFinish = false
    this.Tank.level = level
    this.Tank.enemyVanishNum = 0
    this.CreateMap.create()
    this.Tank.lifeVal = this.CreateMap.levelParams.myTankLife
    this.Tank.enemyAll.forEach(v => {
      clearInterval(v.bulletId)
      clearInterval(v.turnToId)
    })
    this.Tank.enemyAll = []
    this.Tank.bulletAll = []
    this.Tank.tankX = 0
    this.Tank.tankY = (this.CreateMap.canvas.height - (this.Tank.config.tankHeight * devicePixelRatio)) / devicePixelRatio
    this.Tank.enemyAll.push({
      tankObj: this.Tank
    })
    this.Enemy.create()
    this.Tank.updateStatus()
  }

  // 键盘控制操作
  controllerHandle() {
    window.onkeydown = (e) => {
      switch (e.key) {
        case 'ArrowUp': {
          this.dir = '上'
          this.move()
        }
          break;
        case 'ArrowDown': {
          this.dir = '下'
          this.move()
        }
          break;
        case 'ArrowLeft': {
          this.dir = '左'
          this.move()
        }
          break;
        case 'ArrowRight': {
          this.dir = '右'
          this.move()
        }
          break;
        case ' ': {
          this.launchBullet()
        }
      }
    }

    // 键盘抬起
    window.onkeyup = (e) => {
      // 只有在移动状态下、并且抬起的上下左右四个按钮，才会执行该方法
      if (this.isMove && (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowUp')) {
        this.isMove = false
        // 如果在雪地上，启动惯性移动
        if (this.Tank.isOnSnow) {
          this.isInertiaMove = true
          this.inertiaDir = this.dir
          this.inertiaSpeed = this.Tank.seed
          // 启动惯性移动循环
          if (!this.isMove) {
            this.moveHandle()
          }
        }
      }
    }
  }

  // 控制移动
  move = () => {
    // 防止多次执行
    if (!this.isMove && !this.Tank.isSuspend) {
      this.isMove = true
      // 按键按下时，清除惯性
      this.isInertiaMove = false
      this.moveHandle()
    }
  }

  // 重绘
  redraw = () => {
    if (!this.Tank.isSuspend) {
      const { ctx, canvas  } = this.Tank
      // 绘制背景色
      const bgColor = this.Tank.backgroundColor || this.Tank.config.defaultBackground
      ctx.fillStyle = bgColor
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // 调用绘制方法
      this.CreateMap.drawMap()
      this.Enemy.move()
      this.Bullet.move()
      this.Enemy.draw()
      this.Bullet.drawHitEffects()
    }
    window.requestAnimationFrame(this.redraw)
  }

  // 移动操作
  moveHandle = () => {
    // 正常移动（按键按下）
    if (this.isMove) {
      // 更改主角坦克的方向状态
      this.Tank.enemyAll = this.Tank.enemyAll.map(v => {
        // 判断主角坦克
        if (v.tankObj === this.Tank) {
          v.tankObj.dir = this.dir
          return v
        }
        return v
      })
      this.Tank.move()
      window.requestAnimationFrame(this.moveHandle)
    }
    // 惯性移动（雪地打滑）
    else if (this.isInertiaMove) {
      // 检查是否还在雪地上，且惯性速度足够
      if (!this.Tank.isOnSnow || this.inertiaSpeed < this.Tank.config.snowMinSpeed) {
        this.isInertiaMove = false
        this.inertiaSpeed = 0
        return
      }

      // 保存原始位置和速度
      const originalSeed = this.Tank.seed
      const originalX = this.Tank.tankX
      const originalY = this.Tank.tankY

      // 使用惯性速度
      this.Tank.seed = this.inertiaSpeed

      // 设置惯性方向
      this.Tank.enemyAll = this.Tank.enemyAll.map(v => {
        if (v.tankObj === this.Tank) {
          v.tankObj.dir = this.inertiaDir
          return v
        }
        return v
      })

      // 执行移动（同步计算位置）
      let hasCollision = false
      const { canvas, tankW, tankH, hitDetection } = this.Tank
      const cw = canvas.width
      const ch = canvas.height
      const mapBottom = (ch - (tankH * devicePixelRatio)) / devicePixelRatio
      const mapRight = (cw - (tankW * devicePixelRatio)) / devicePixelRatio

      let tankX = this.Tank.tankX
      let tankY = this.Tank.tankY

      // 计算移动后的位置
      if (tankX > 0) this.inertiaDir === '左' ? tankX -= this.inertiaSpeed : false
      if (tankX < mapRight) this.inertiaDir === '右' ? tankX += this.inertiaSpeed : false
      if (tankY > 0) this.inertiaDir === '上' ? tankY -= this.inertiaSpeed : false
      if (tankY < mapBottom) this.inertiaDir === '下' ? tankY += this.inertiaSpeed : false

      // 检测碰撞（忽略雪地和海）
      const collisionResult = this.Tank.barrierObj.find(v => {
        if (v.type === 's' || v.type === 'h') return false
        return hitDetection({
          x: tankX,
          y: tankY,
          w: tankW,
          h: tankH
        }, v)
      })

      // 检测是否还在雪地上
      const isStillOnSnow = this.Tank.barrierObj.find(v => {
        return v.type === 's' && hitDetection({
          x: tankX,
          y: tankY,
          w: tankW,
          h: tankH
        }, v)
      })

      if (!collisionResult && isStillOnSnow) {
        // 没有碰撞且还在雪地上，继续移动
        this.Tank.tankX = tankX
        this.Tank.tankY = tankY
        this.Tank.isOnSnow = true
        // 惯性速度衰减
        this.inertiaSpeed *= this.Tank.config.snowInertia
        // 继续惯性移动循环
        window.requestAnimationFrame(this.moveHandle)
      } else {
        // 碰撞或离开雪地，停止惯性
        this.Tank.isOnSnow = !!isStillOnSnow
        this.isInertiaMove = false
        this.inertiaSpeed = 0
      }

      // 恢复原始速度
      this.Tank.seed = originalSeed
    }
  }

  //  发射子弹
  launchBullet() {
    // 如果游戏状态结束不郧西发射子弹
    if (this.Tank.isFinish) return
    // 防抖
    if (this.bulletTimeID !== null) clearTimeout(this.bulletTimeID)
    this.bulletTimeID = setTimeout(() => {
      const { tankW, tankH, tankX, tankY, config } = this.Tank
      this.Bullet.bulletAll.push({
        dir: this.dir,
        x: tankX + tankW / 2,
        y: tankY + tankH / 2,
        seed: config.myBulletSeed,
        color: config.myTankColor
      })
    }, 100)
  }

}
