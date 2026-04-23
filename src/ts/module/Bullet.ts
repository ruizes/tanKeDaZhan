import BattleCity from './BattleCity'
import { PowerUp } from './BattleCity'

// 我的、坦克
export default class Bullet extends BattleCity{
  // 特效对象 -- 存放所以子弹碰撞后的特效
  effectsAll: Array<{
    x: number,
    y: number,
    radius: 0,
    color: string
  }>

  constructor() {
    super();

    this.effectsAll = []
    this.move()
  }
  // 子弹移动
  move = () => {
    const { canvas } = this
    // 子弹超出边界就会删除
    this.bulletAll = this.bulletAll?.filter(v => {
      return !(v.x < 0 || v.x > canvas.width || v.y < 0 || v.y > canvas.height)
    })

    // 根据方向改变子弹位置
    this.bulletAll = this.bulletAll?.map(v => {
      switch (v.dir) {
        case '上' : v.y -= v.seed; break;
        case '下' : v.y += v.seed; break;
        case '左' : v.x -= v.seed; break;
        case '右' : v.x += v.seed; break;
      }
      return v
    }) || []

    this.isBulletHit()
    this.redrawBullet()
  }

  // 生成道具
  spawnPowerUp(x: number, y: number) {
    const powerUpTypes: Array<'shield' | 'bomb' | 'shovel' | 'star' | 'heart' | 'freeze' | 'hat'> = 
      ['shield', 'bomb', 'shovel', 'star', 'heart', 'freeze', 'hat']
    const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)]
    const size = this.config.powerUpSize
    
    this.powerUpAll.push({
      x: x - size / 2,
      y: y - size / 2,
      type,
      w: size,
      h: size,
      flashTimer: 0
    })
  }

  // 应用道具效果
  applyPowerUp(type: string) {
    const myTank = this.myTanke
    if (!myTank) return

    switch (type) {
      // 护盾：无敌一段时间
      case 'shield':
        myTank.tankObj.invincible(this.config.powerUpDuration.shield)
        break
      // 炸弹：消灭所有敌人
      case 'bomb':
        this.enemyAll = this.enemyAll.filter((v) => {
          if (v.tankObj.color === this.config.myTankColor) return true
          this.enemyVanishNum ++
          if (v.bulletId) clearTimeout(v.bulletId)
          if (v.turnToId) clearTimeout(v.turnToId)
          this.effectsAll.push({
            x: v.tankObj.tankX + v.tankObj.tankW / 2,
            y: v.tankObj.tankY + v.tankObj.tankH / 2,
            radius: 0,
            color: v.tankObj.color
          })
          return false
        })
        this.updateStatus()
        break
      // 铲子：加固基地
      case 'shovel':
        this.protectBase()
        break
      // 星星：火力升级
      case 'star':
        if (this.firePowerLevel < 3) {
          this.firePowerLevel++
        }
        break
      // 生命：增加生命值
      case 'heart':
        myTank.tankObj.lifeVal++
        this.updateStatus()
        break
      // 冻结：暂停敌人移动
      case 'freeze':
        this.isEnemyFrozen = true
        setTimeout(() => {
          this.isEnemyFrozen = false
        }, this.config.powerUpDuration.freeze)
        break
      // 帽子：降低敌人速度
      case 'hat':
        // 清除之前的定时器
        if (this.enemySlowTimer) {
          clearTimeout(this.enemySlowTimer)
        }
        // 设置全局减速状态
        this.isEnemySlowed = true
        // 减速当前存在的所有敌人
        this.enemyAll.forEach((v) => {
          if (v.tankObj.color !== this.config.myTankColor) {
            v.tankObj.seed = this.levelParams.enemySeed * 0.5
          }
        })
        // 一段时间后恢复
        this.enemySlowTimer = setTimeout(() => {
          this.isEnemySlowed = false
          this.enemyAll.forEach((v) => {
            if (v.tankObj.color !== this.config.myTankColor) {
              v.tankObj.seed = this.levelParams.enemySeed
            }
          })
        }, this.config.powerUpDuration.power)
        break
    }
  }

  // 加固基地
  protectBase() {
    // 清除之前的定时器
    if (this.baseProtectTimer) {
      clearTimeout(this.baseProtectTimer)
    }
    
    this.isBaseProtected = true
    
    // 找到家的位置
    const homeObj = this.barrierObj.find(v => v.type === 'j')
    if (homeObj) {
      const gridW = homeObj.w
      const gridH = homeObj.h
      
      // 在家的周围添加铁墙（z类型）
      const positions = [
        { x: homeObj.x - gridW, y: homeObj.y - gridH },
        { x: homeObj.x, y: homeObj.y - gridH },
        { x: homeObj.x + gridW, y: homeObj.y - gridH },
        { x: homeObj.x - gridW, y: homeObj.y },
        { x: homeObj.x + gridW, y: homeObj.y },
        { x: homeObj.x - gridW, y: homeObj.y + gridH },
        { x: homeObj.x, y: homeObj.y + gridH },
        { x: homeObj.x + gridW, y: homeObj.y + gridH },
      ]
      
      // 移除原来的普通墙（如果有）
      this.barrierObj = this.barrierObj.filter(v => {
        if (v.type === 'j') return true
        return !positions.some(p => Math.abs(v.x - p.x) < 1 && Math.abs(v.y - p.y) < 1)
      })
      
      // 添加铁墙
      positions.forEach(p => {
        this.barrierObj.push({
          x: p.x,
          y: p.y,
          w: gridW,
          h: gridH,
          type: 'z'
        })
      })
    }
    
    // 20秒后恢复（如果有普通墙的话）
    this.baseProtectTimer = setTimeout(() => {
      this.isBaseProtected = false
    }, 20000)
  }

  // 检测道具拾取
  checkPowerUpPickup() {
    const myTank = this.myTanke
    if (!myTank) return

    this.powerUpAll = this.powerUpAll.filter(powerUp => {
      const isHit = this.hitDetection(
        {
          x: myTank.tankObj.tankX,
          y: myTank.tankObj.tankY,
          w: myTank.tankObj.tankW,
          h: myTank.tankObj.tankH
        },
        {
          x: powerUp.x,
          y: powerUp.y,
          w: powerUp.w,
          h: powerUp.h
        }
      )
      
      if (isHit) {
        this.applyPowerUp(powerUp.type)
        return false
      }
      return true
    })
  }

  // 更新道具闪烁效果
  updatePowerUps() {
    this.powerUpAll = this.powerUpAll.map(v => {
      v.flashTimer++
      // 道具30秒后消失
      if (v.flashTimer > 1800) {
        return null as any
      }
      return v
    }).filter(v => v !== null)
    
    this.checkPowerUpPickup()
    this.drawPowerUps()
  }

  // 绘制道具
  drawPowerUps() {
    const { ctx } = this
    this.powerUpAll.forEach(v => {
      // 闪烁效果（每秒闪烁几次）
      if (Math.floor(v.flashTimer / 10) % 2 === 0 && v.flashTimer > 1200) return
      
      const color = this.config.powerUpColors[v.type]
      ctx.beginPath()
      ctx.save()
      
      // 绘制道具背景
      ctx.fillStyle = '#333'
      ctx.fillRect(v.x, v.y, v.w, v.h)
      
      // 绘制道具图标
      ctx.fillStyle = color
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      
      const cx = v.x + v.w / 2
      const cy = v.y + v.h / 2
      const size = v.w * 0.35
      
      switch (v.type) {
        case 'shield':
          // 盾牌形状
          ctx.beginPath()
          ctx.moveTo(cx, cy - size)
          ctx.lineTo(cx + size, cy - size * 0.5)
          ctx.lineTo(cx + size, cy + size * 0.5)
          ctx.lineTo(cx, cy + size)
          ctx.lineTo(cx - size, cy + size * 0.5)
          ctx.lineTo(cx - size, cy - size * 0.5)
          ctx.closePath()
          ctx.fill()
          break
        case 'bomb':
          // 炸弹形状
          ctx.beginPath()
          ctx.arc(cx, cy + size * 0.2, size * 0.7, 0, Math.PI * 2)
          ctx.fill()
          ctx.beginPath()
          ctx.moveTo(cx, cy - size * 0.5)
          ctx.lineTo(cx + size * 0.2, cy - size)
          ctx.stroke()
          break
        case 'shovel':
          // 铲子形状
          ctx.beginPath()
          ctx.fillRect(cx - size * 0.2, cy - size, size * 0.4, size * 1.5)
          ctx.fillRect(cx - size * 0.5, cy - size * 0.8, size, size * 0.5)
          break
        case 'star':
          // 星星形状
          this.drawStar(cx, cy, 5, size, size * 0.5)
          break
        case 'heart':
          // 心形
          this.drawHeart(cx, cy, size * 0.8)
          break
        case 'freeze':
          // 雪花/冻结
          this.drawSnowflake(cx, cy, size)
          break
        case 'hat':
          // 帽子/减速
          ctx.beginPath()
          ctx.fillRect(cx - size, cy - size * 0.3, size * 2, size * 0.6)
          ctx.fillRect(cx - size * 0.5, cy - size, size, size * 0.8)
          break
      }
      
      ctx.restore()
      ctx.closePath()
    })
  }

  // 绘制星星
  drawStar(cx: number, cy: number, spikes: number, outerRadius: number, innerRadius: number) {
    const { ctx } = this
    let rot = Math.PI / 2 * 3
    let x = cx
    let y = cy
    const step = Math.PI / spikes

    ctx.beginPath()
    ctx.moveTo(cx, cy - outerRadius)
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerRadius
      y = cy + Math.sin(rot) * outerRadius
      ctx.lineTo(x, y)
      rot += step

      x = cx + Math.cos(rot) * innerRadius
      y = cy + Math.sin(rot) * innerRadius
      ctx.lineTo(x, y)
      rot += step
    }
    ctx.lineTo(cx, cy - outerRadius)
    ctx.closePath()
    ctx.fill()
  }

  // 绘制心形
  drawHeart(cx: number, cy: number, size: number) {
    const { ctx } = this
    ctx.beginPath()
    ctx.moveTo(cx, cy + size * 0.3)
    ctx.bezierCurveTo(cx - size, cy - size * 0.3, cx - size, cy - size, cx, cy - size * 0.5)
    ctx.bezierCurveTo(cx + size, cy - size, cx + size, cy - size * 0.3, cx, cy + size * 0.3)
    ctx.fill()
  }

  // 绘制雪花
  drawSnowflake(cx: number, cy: number, size: number) {
    const { ctx } = this
    const arms = 6
    ctx.beginPath()
    for (let i = 0; i < arms; i++) {
      const angle = (Math.PI * 2 / arms) * i
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + Math.cos(angle) * size, cy + Math.sin(angle) * size)
      // 分支
      const midX = cx + Math.cos(angle) * size * 0.5
      const midY = cy + Math.sin(angle) * size * 0.5
      const perpAngle = angle + Math.PI / 4
      ctx.moveTo(midX, midY)
      ctx.lineTo(midX + Math.cos(perpAngle) * size * 0.3, midY + Math.sin(perpAngle) * size * 0.3)
      ctx.moveTo(midX, midY)
      ctx.lineTo(midX + Math.cos(perpAngle + Math.PI / 2) * size * 0.3, midY + Math.sin(perpAngle + Math.PI / 2) * size * 0.3)
    }
    ctx.stroke()
  }

  // 判断子弹碰撞
  isBulletHit() {
    const mc = this.config.myTankColor
    // 第一层遍历 遍历子弹
    this.bulletAll = this.bulletAll.filter((v1) => {
      const bulletHitObj = {
        x: v1.x,
        y: v1.y,
        w: 5,
        h: 5,
      }
      // 是否删除子弹
      let isRemoveBullet = false
      // 是否删除敌人
      let isRemoveEnemy = false
      // 是否删除我的坦克
      let isRemoveMyTanke = false

      // 遍历墙
      this.barrierObj = this.barrierObj.filter(v2 => {
        // 子弹是否撞到墙
        let isHit = this.hitDetection(bulletHitObj, v2)
        // 撞上了就会删除这个子弹
        // 火力等级3时可以穿过普通墙(q)
        if (isHit && v2.type !== 'h') {
          if (v2.type === 'z' || this.firePowerLevel < 3) {
            isRemoveBullet = true
          }
          // 火力等级2+可以破坏普通墙
          if (this.firePowerLevel >= 2 && v2.type !== 'z' && v2.type !== 'j') {
            // 允许破坏
            return false
          }
        }

        // 如果撞上了会返回一个false，本次循环会被过滤掉
        // 如果是障碍物不会删除
        return v2.type === 'z' || v2.type === 'h' ? true : !isHit
      })

      // 家没了
      if (this.barrierObj.filter(v2 => v2.type === 'j').length <= 0 && !this.isFinish) {
        this.isFinish = true
        // 删除主角坦克
        this.enemyAll = this.enemyAll.filter(v => v.tankObj.color !== mc)
        this.dialog.alert({
          content: '家没了，大侠请重新来过',
          buttons: {
            ok(){
              return true;
            },
          }
        })
        return
      }

      // 主角子弹判断
      if (v1.color === mc) {
        // 遍历敌人
        this.enemyAll = this.enemyAll.filter((v2, i2) => {
          if (v2.tankObj.color === mc) return true
          // 子弹对敌人的碰撞检测
          let isHit = this.hitDetection(bulletHitObj, {
            x: v2.tankObj.tankX,
            y: v2.tankObj.tankY,
            w: v2.tankObj.tankW,
            h: v2.tankObj.tankH,
          })
          // 撞上了
          if (isHit) {
            // 火力等级2+ 不删除子弹（可以穿透）
            if (this.firePowerLevel < 3) {
              isRemoveBullet = true
            }
            // 坦克不在无敌状态才可以扣除生命值
            if (!v2.tankObj.isInvincible) {
              // 根据火力等级扣除生命值
              const damage = this.firePowerLevel
              this.enemyAll[i2].tankObj.lifeVal -= damage
            }
            // 击中扣除生命值
            // 判断生命值是否小于0
            if (this.enemyAll[i2].tankObj.lifeVal <= 0) {
              // 如果小于0删除敌人 将敌人的计时器清除
              isRemoveEnemy = true
              
              // 记录敌人位置和颜色，用于判断是否掉落道具
              const currentEnemy = v2
              const enemyX = currentEnemy.tankObj.tankX + currentEnemy.tankObj.tankW / 2
              const enemyY = currentEnemy.tankObj.tankY + currentEnemy.tankObj.tankH / 2
              const enemyColor = currentEnemy.tankObj.color as string
              
              // 判断是否是特殊颜色敌人（会掉落道具）
              const specialColors: string[] = this.config.specialEnemyColors
              if (specialColors.indexOf(enemyColor) !== -1) {
                this.spawnPowerUp(enemyX, enemyY)
              }
              
              clearTimeout(v2.bulletId)
              clearTimeout(v2.turnToId)
              // 消灭敌人数 +1
              this.enemyVanishNum ++
              if (this.enemyVanishNum >= this.levelParams.enemyAmount) {
                this.dialog.alert( {
                  content:
                    this.level === 0 ? '胜利了，你可以开始下一关' :
                    this.level === 1 ? '你居然过了第二关，有点实力' :
                    this.level === 2 ? '牛啊，给你个大拇指' : '',
                  buttons: {
                    ok(){
                      return true;
                    },
                  }
                })
              }
              this.updateStatus()
            }
          } else {
            // 没撞上
            isRemoveEnemy = false
          }
          return !isRemoveEnemy
        })
      }
      else
      // 敌人子弹判断
      if (v1.color !== mc) {
        this.enemyAll = this.enemyAll.filter((v2, i2) => {
          // 不是主角坦克的会被过滤
          if (v2.tankObj.color !== mc) return v2
          // 敌人子弹对主角的碰撞检测
          let isHit = this.hitDetection(bulletHitObj, {
            x: v2.tankObj.tankX,
            y: v2.tankObj.tankY,
            w: v2.tankObj.tankW,
            h: v2.tankObj.tankH,
          })
          // 撞到了
          if (isHit) {
            // 坦克不在无敌状态才可以扣除生命值
            if (!v2.tankObj.isInvincible) {
              // 击中扣除生命值
              this.enemyAll[i2].tankObj.lifeVal -= 1
              // 主角扣除生命值会有1秒的无敌时间
              v2.tankObj.invincible(500)
            }
            isRemoveBullet = true
            this.updateStatus()
            // 游戏失败
            if (this.enemyAll[i2].tankObj.lifeVal <= 0) {
              this.isFinish = true
              isRemoveMyTanke = true
              this.dialog.alert( {
                content: '失败，坦克没了，大侠请重新来过',
                buttons: {
                  ok(){
                    return true;
                  },
                }
              })
            }
          }
          return !isRemoveMyTanke
        })
      }

      // 如果要删除子弹就在这个位置加上一个子弹碰撞特效
      if (isRemoveBullet) this.effectsAll.push({
        x: v1.x,
        y: v1.y,
        radius: 0,
        color: v1.color
      })
      // 将这个子弹过滤
      return !isRemoveBullet
    })
  }

  // 子弹碰撞效果绘制
  drawHitEffects() {
    // 半径递增
    this.effectsAll = this.effectsAll.map(v => {
      v.radius ++
      this.drawFires(v.x, v.y, 12, v.radius, v.color)
      return v
    })

    // 过滤半径超过某个值的
    this.effectsAll = this.effectsAll.filter(v => v.radius <= 13)
  }

  // 绘制烟花效果
  drawFires(x: number, y: number, count: number, radius: number, color: string) {
    const { ctx } = this

    for (let i1 = 0; i1 <= 2; i1 ++) {
      for (let i2 = 0; i2 < count; i2++) {
        // 渲染出当前数据
        let angle = 360 / (count / i1) * i2;
        let radians = angle * Math.PI / 180;
        let moveX = x + Math.cos(radians) * radius / i1
        let moveY = y + Math.sin(radians) * radius / i1
        // 开始路径
        ctx.beginPath();
        ctx.arc(moveX, moveY, 1.3, Math.PI * 2, 0, false);
        // 结束
        ctx.closePath();
        ctx.fillStyle = color
        ctx.fill();
      }
    }
  }

  // 绘制子弹
  redrawBullet() {
    const { ctx } = this
    this.bulletAll?.forEach(v => {
      ctx.beginPath()
      ctx.save()
      ctx.fillStyle = v.color
      ctx.arc(v.x, v.y, 3, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      ctx.closePath()
    })
  }
}