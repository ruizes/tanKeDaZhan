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
  // 坦克对象 - 玩家1
  Tank: Tank
  // 坦克对象 - 玩家2
  Tank2: Tank
  // 当前是否在移动状态 - 玩家1
  isMove: boolean
  // 当前是否在移动状态 - 玩家2
  isMove2: boolean
  // 方向 - 玩家1
  dir: '上' | '下' | '左' | '右'
  // 方向 - 玩家2
  dir2: '上' | '下' | '左' | '右'
  // 发射子弹的定时器ID(防抖效果) - 玩家1
  bulletTimeID: NodeJS.Timer | null
  // 发射子弹的定时器ID(防抖效果) - 玩家2
  bulletTimeID2: NodeJS.Timer | null

  constructor() {
    this.CreateMap = new CreateMap()

    const { config } = this.CreateMap
    this.Tank = new Tank(config.myTankSeed, config.myTankColor, 0)
    this.Tank2 = new Tank(config.myTank2Seed, config.myTank2Color, 0)
    this.Bullet = new Bullet()
    this.Enemy = new Enemy()
    this.isMove = false
    this.isMove2 = false
    this.dir = '下'
    this.dir2 = '下'
    this.bulletTimeID = null
    this.bulletTimeID2 = null
    this.controllerHandle()
    this.redraw()
  }

  start(level: number) {
    // 初始化
    this.Tank.isFinish = false
    this.Tank2.isFinish = false
    this.Tank.level = level
    this.Tank2.level = level
    this.Tank.enemyVanishNum = 0
    this.Tank2.enemyVanishNum = 0
    this.CreateMap.create()
    this.Tank.lifeVal = this.CreateMap.levelParams.myTankLife
    this.Tank2.lifeVal = this.CreateMap.levelParams.myTankLife
    this.Tank.enemyAll.forEach(v => {
      clearInterval(v.bulletId)
      clearInterval(v.turnToId)
    })
    this.Tank.enemyAll = []
    this.Tank.bulletAll = []
    
    // 玩家1位置 - 左下角
    this.Tank.tankX = 0
    this.Tank.tankY = (this.CreateMap.canvas.height - (this.Tank.config.tankHeight * devicePixelRatio)) / devicePixelRatio
    
    // 玩家2位置 - 右下角
    this.Tank2.tankX = (this.CreateMap.canvas.width - (this.Tank.config.tankWidth * devicePixelRatio)) / devicePixelRatio
    this.Tank2.tankY = (this.CreateMap.canvas.height - (this.Tank.config.tankHeight * devicePixelRatio)) / devicePixelRatio
    
    // 将两个玩家都加入enemyAll数组
    this.Tank.enemyAll.push({
      tankObj: this.Tank
    })
    this.Tank.enemyAll.push({
      tankObj: this.Tank2
    })
    
    this.Enemy.create()
    this.Tank.updateStatus()
  }

  // 键盘控制操作
  controllerHandle() {
    window.onkeydown = (e) => {
      switch (e.key) {
        // 玩家1控制 - 方向键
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
          break;
        
        // 玩家2控制 - WASD
        case 'w':
        case 'W': {
          this.dir2 = '上'
          this.move2()
        }
          break;
        case 's':
        case 'S': {
          this.dir2 = '下'
          this.move2()
        }
          break;
        case 'a':
        case 'A': {
          this.dir2 = '左'
          this.move2()
        }
          break;
        case 'd':
        case 'D': {
          this.dir2 = '右'
          this.move2()
        }
          break;
        case 'Enter': {
          this.launchBullet2()
        }
          break;
      }
    }

    // 键盘抬起
    window.onkeyup = (e) => {
      // 只有在移动状态下、并且抬起的上下左右四个按钮，才会执行该方法 - 玩家1
      if (this.isMove && (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowUp')) {
        this.isMove = false
      }
      // 只有在移动状态下、并且抬起的WASD四个按钮，才会执行该方法 - 玩家2
      if (this.isMove2 && (e.key === 's' || e.key === 'S' || e.key === 'd' || e.key === 'D' || e.key === 'a' || e.key === 'A' || e.key === 'w' || e.key === 'W')) {
        this.isMove2 = false
      }
    }
  }

  // 控制移动 - 玩家1
  move = () => {
    // 防止多次执行
    if (!this.isMove && !this.Tank.isSuspend) {
      this.isMove = true
      this.moveHandle()
    }
  }
  
  // 控制移动 - 玩家2
  move2 = () => {
    // 防止多次执行
    if (!this.isMove2 && !this.Tank2.isSuspend) {
      this.isMove2 = true
      this.moveHandle2()
    }
  }

  // 重绘
  redraw = () => {
    if (!this.Tank.isSuspend) {
      const { ctx, canvas  } = this.Tank
      // 清除
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // 调用绘制方法
      this.CreateMap.drawMap()
      this.Enemy.move()
      this.Bullet.move()
      this.Enemy.draw()
      this.Bullet.drawHitEffects()
    }
    window.requestAnimationFrame(this.redraw)
  }

  // 移动操作 - 玩家1
  moveHandle = () => {
    // 只有当键盘为按下状态的时候才会执行该方法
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
  }
  
  // 移动操作 - 玩家2
  moveHandle2 = () => {
    // 只有当键盘为按下状态的时候才会执行该方法
    if (this.isMove2) {
      // 更改主角2坦克的方向状态
      this.Tank.enemyAll = this.Tank.enemyAll.map(v => {
        // 判断主角2坦克
        if (v.tankObj === this.Tank2) {
          v.tankObj.dir = this.dir2
          return v
        }
        return v
      })
      this.Tank2.move()
      window.requestAnimationFrame(this.moveHandle2)
    }
  }

  //  发射子弹 - 玩家1
  launchBullet() {
    // 如果游戏状态结束不允许发射子弹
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
  
  //  发射子弹 - 玩家2
  launchBullet2() {
    // 如果游戏状态结束不允许发射子弹
    if (this.Tank2.isFinish) return
    // 防抖
    if (this.bulletTimeID2 !== null) clearTimeout(this.bulletTimeID2)
    this.bulletTimeID2 = setTimeout(() => {
      const { tankW, tankH, tankX, tankY, config } = this.Tank2
      this.Bullet.bulletAll.push({
        dir: this.dir2,
        x: tankX + tankW / 2,
        y: tankY + tankH / 2,
        seed: config.myTank2BulletSeed,
        color: config.myTank2Color
      })
    }, 100)
  }

}
