import BattleCity from './BattleCity'

// 地图、类
export default class CreateMap extends BattleCity{
  // 关卡数
  levelSum: number
  // 当前 关卡
  currentLevel: number

  constructor() {
    super()

    this.levelSum = mapObj.length
    this.currentLevel = -1
  }

  create() {
    // 需要减去像素比
    this.barrierObj = []
    this.currentLevel = this.level
    this.levelParams = mapObj[this.level]
    this.backgroundColor = mapObj[this.level].background || this.config.defaultBackground
    // 当前地图
    const cm = mapObj[this.level].map
    // 绘画格子宽度
    const dw = this.cw / cm[0].length
    // 绘画格子高度
    const dh = this.ch / cm.length
    // 循环当前地图
    cm.forEach((v1, i1) => {
      // 遍历字符串
      for (let i2 = 0; i2 < v1.length; i2 ++) {
        const x = (dw * i2) / devicePixelRatio, y = (dh * i1) / devicePixelRatio
        if (v1[i2] !== ' ') {
          this.barrierObj.push({
            x,
            y,
            w: (dw / devicePixelRatio),
            h: (dh / devicePixelRatio),
            type: v1[i2]
          })
        }
      }
    })
    this.drawMap()
  }

  // 绘制地图
  drawMap = () => {
    this.barrierObj.forEach(v => {
      v.type === 'q' ? this.drawWall(v.x, v.y, v.w, v.h, this.config.wallColor) : false
      v.type === 'j' ? this.drawFamily(v.x, v.y, v.w, v.h) : false
      v.type === 'z' ? this.drawBarrier(v.x, v.y, v.w, v.h) : false
      v.type === 'h' ? this.drawSea(v.x, v.y, v.w, v.h) : false
      v.type === 'v' ? this.drawVine(v.x, v.y, v.w, v.h) : false
      v.type === 's' ? this.drawSnow(v.x, v.y, v.w, v.h) : false
    })
  }

  // 绘制藤蔓
  drawVine(x: number, y: number, w: number, h: number) {
    const { ctx } = this
    ctx.beginPath()
    ctx.save()
    ctx.fillStyle = this.config.vineColor
    ctx.fillRect(x, y, w, h)
    ctx.strokeStyle = '#1a6b1a'
    ctx.lineWidth = 1
    ctx.moveTo(x + w * 0.2, y)
    ctx.bezierCurveTo(x + w * 0.1, y + h * 0.33, x + w * 0.3, y + h * 0.66, x + w * 0.2, y + h)
    ctx.moveTo(x + w * 0.5, y)
    ctx.bezierCurveTo(x + w * 0.6, y + h * 0.33, x + w * 0.4, y + h * 0.66, x + w * 0.5, y + h)
    ctx.moveTo(x + w * 0.8, y)
    ctx.bezierCurveTo(x + w * 0.7, y + h * 0.33, x + w * 0.9, y + h * 0.66, x + w * 0.8, y + h)
    ctx.stroke()
    ctx.restore()
    ctx.closePath()
  }

  // 绘制雪地
  drawSnow(x: number, y: number, w: number, h: number) {
    const { ctx } = this
    ctx.beginPath()
    ctx.save()
    ctx.fillStyle = this.config.snowGroundColor
    ctx.fillRect(x, y, w, h)
    ctx.strokeStyle = this.config.snowLineColor
    ctx.lineWidth = 1
    for (let i = 0; i < 3; i++) {
      const offsetY = y + (h / 4) * (i + 1)
      ctx.moveTo(x, offsetY)
      ctx.lineTo(x + w, offsetY)
    }
    ctx.stroke()
    ctx.restore()
    ctx.closePath()
  }

  // 绘制墙壁
  // 该方法会根据canvas的宽高进行计算、并且平铺
  drawWall(x: number, y: number, w: number, h: number, color: string) {
    const { ctx } = this

    ctx.fillStyle = color
    // 墙的主体绘制
    ctx.beginPath()
    ctx.fillRect(x, y, w, h)
    ctx.closePath()

    // 墙里面的线绘制
    const num = h / 2
    ctx.strokeStyle = this.config.wallLineColor
    ctx.lineWidth = 2
    for (let i = 1; i <= 2; i ++) {
      if (i % 2 === 1) {
        // 这里 加1、减1是为了让线贴合到墙里面，不让它超出
        ctx.beginPath()
        ctx.strokeRect(x, y + (num * i) - num, (w - w / 2), num)
        ctx.moveTo((x) + (w - w / 2), y + num * i)
        ctx.lineTo(x + w, y + num * i)
        ctx.moveTo((x) + (w - w / 2), y + (num * i) - num)
        ctx.lineTo(x + w, y + (num * i) - num)
        ctx.stroke()
        ctx.closePath()
      } else {
        ctx.beginPath()
        ctx.moveTo(x + w / 4, y + (num * i))
        ctx.lineTo(x + w / 4, y + (num * i) - num)
        ctx.moveTo(x + (w / 2) + (w / 4), y + (num * i))
        ctx.lineTo(x + (w / 2) + (w / 4), y + (num * i) - num)
        ctx.stroke()
        ctx.closePath()
      }
    }
  }

  // 绘制海
  drawSea(x: number, y: number, w: number, h: number) {
    const { ctx } = this
    ctx.beginPath()
    ctx.save()
    ctx.fillStyle = '#0022ff'
    ctx.fillRect(x, y, w, h)
    ctx.strokeStyle = "#a5a5a5"
    ctx.moveTo(x + (w / 5), y + (h / 4))
    ctx.lineTo(x + (w / 2.5), y + (h / 4))
    ctx.moveTo(x + (w / 1.5), y + (h / 4))
    ctx.lineTo(x + (w / 2), y + (h / 4))
    ctx.moveTo(x + (w / 5), y + (h / 1.5))
    ctx.lineTo(x + (w / 2), y + (h / 1.5))
    ctx.moveTo(x + (w / 1.6), y + (h / 1.5))
    ctx.lineTo(x + (w / 1.1), y + (h / 1.5))
    ctx.stroke()
    ctx.restore()
    ctx.closePath()
  }

  // 绘制家
  drawFamily(x: number, y: number, w: number, h: number) {
    const { ctx } = this
    ctx.beginPath()
    ctx.strokeStyle = 'red'
    ctx.font=`${parseInt(String((w / 1.5)))}px Arial`;
    ctx.fillText('家',x,y + h)
    ctx.closePath()
  }

  // 绘制 障碍
  drawBarrier(x: number, y: number, w: number, h: number) {
    const { ctx } = this
    ctx.beginPath()
    ctx.save()
    ctx.fillStyle = '#fff'
    ctx.fillRect(x, y, w, h)
    ctx.restore()
    ctx.closePath()
  }
}

/**
*  ---------地图位置----------
*  @q = 墙
*  @j = 家
*  @z = 障碍（铁块，不可破坏）
*  @h = 海（不可通过）
*  @v = 藤蔓（可破坏，丛林地图特色）
*  @s = 雪地（打滑，有惯性效果）
*  -------关卡参数----------
*  @enemySeed 敌人速度
*  @enemyCeiling 敌人上限(地图最多可以出现多少敌人)
*  @enemyAmount 敌人数量
*  @enemyLife 敌人生命
*  @myTankLife 主角生命
*  @enemyCreateSeed 敌人创建速度(毫秒)
*  @background 背景色
* */
const mapObj = [
  {
    enemySeed: 2,
    enemyAmount: 10,
    enemyCeiling: 5,
    enemyLife: 2,
    myTankLife: 4,
    enemyCreateSeed: 1500,
    map: [
      '                                ',
      '                                ',
      '                                ',
      '                                ',
      '                                ',
      '   hhh                    hhh   ',
      '   hhh    q         q     hhh   ',
      '         q q       q q          ',
      '        q   q     q   q         ',
      '       q     q   q     q        ',
      'q     q       q q       q      q',
      'qq     q       q       q      qq',
      'qqq     q             q      qqq',
      'qqqq     q           q      qqqq',
      'qqqqq     q         q      qqqqq',
      '           q       q            ',
      '            q     q             ',
      '             q   q              ',
      '              q q               ',
      '               q                ',
      '    zzzzz              zzzzz    ',
      '    zzzzz              zzzzz    ',
      '                                ',
      '            qqqqqqq             ',
      '            qqjjjqq             ',
      '            qqjjjqq             ',
    ]
  },
  {
    enemySeed: 2.5,
    enemyAmount: 100,
    enemyCeiling: 20,
    enemyLife: 3,
    myTankLife: 5,
    enemyCreateSeed: 800,
    map: [
      '                                ',
      '                                ',
      '                                ',
      '     qqqzzqqqqqqqqqqqqzzqqq     ',
      '     qqq  q   qqqq   q  qqq     ',
      '     qqq  q          q  qqq     ',
      '     qqq  q          q  qqq     ',
      '     qqq  q          q  qqq     ',
      '     qqq  qqqqqqq    q  qqq     ',
      '     qqq  q          q  qqq     ',
      '          q          q          ',
      '    hhhh  q    qqqqqqq  hhhh    ',
      '    hhhh  q          q  hhhh    ',
      '          q           q         ',
      '     qqq  qqqqqqq    q  qqq     ',
      '     qqq  q          q  qqq     ',
      '     qqq  q          q  qqq     ',
      '     qqq  q    qqqqqqq  qqq     ',
      '     qqq  q          q  qqq     ',
      '     qqq  q          q  qqq     ',
      '     qqq  qqqqqqqqqqqq  qqq     ',
      '      q                  q      ',
      '       zz              zz       ',
      '    z       qqqqqqq        z    ',
      '    z       qqjjjqq        z    ',
      '            qqjjjqq             ',
    ]
  },
  {
    enemySeed: 3,
    enemyAmount: 200,
    enemyCeiling: 50,
    enemyLife: 4,
    myTankLife: 10,
    enemyCreateSeed: 500,
    map: [
      '                                ',
      '                                ',
      '         zzz       zzz          ',
      '         zzz       zzz          ',
      '                                ',
      '                                ',
      '    qqqqqqqqqqqqqqqqqqqqqqqqqqqq',
      '    qqqqqqqqqqqqqqqqqqqqqqqqqqqq',
      '              hhh               ',
      '              hhh               ',
      'qqqqqqqqqqqqqqhhhqqqqqqqqqqq    ',
      'qqqqqqqqqqqqqqhhhqqqqqqqqqqq    ',
      '  hhh                      hhh  ',
      '  hhh                      hhh  ',
      '   qqqqqqqqqqqqqqqqqqqqqqqqqqqqq',
      '   qqqqqqqqqqqqqqqqqqqqqqqqqqqqq',
      '                                ',
      '                                ',
      '    zzz     qqqqqqqq     zzz    ',
      '    zzz     qqqqqqqq     zzz    ',
      '                                ',
      'qqqqqqqqq              qqqqqqqqq',
      '            qqqqqqq             ',
      '            qqqqqqq             ',
      '            qqjjjqq             ',
      '            qqjjjqq             ',
    ]
  },
  {
    enemySeed: 2.5,
    enemyAmount: 50,
    enemyCeiling: 10,
    enemyLife: 3,
    myTankLife: 6,
    enemyCreateSeed: 1200,
    background: '#0d260d',
    map: [
      '                                ',
      '  vvvvvvv          vvvvvvvvvv   ',
      '  v  vvvv  vvvv  vv  vvv   v   ',
      '  v  v  v  v  v  v   v  v  v   ',
      '  v  v  v  v  v  v   v  v  v   ',
      '  vvvv  v  v  v  v   v  vvvv   ',
      '                                ',
      '    qqqq              qqqq      ',
      '    q  q              q  q      ',
      '    q  q    vvvvvv    q  q      ',
      '    q  q    v    v    q  q      ',
      '    qqqq    v    v    qqqq      ',
      '            vvvvvv              ',
      '                                ',
      '  vvvv        vv        vvvv    ',
      '  v  v  vv  v  v  vv  v  v    ',
      '  v  v  vv  v  v  vv  v  v    ',
      '  vvvv        vv        vvvv    ',
      '                                ',
      '      qqqqq          qqqqq      ',
      '      q   q   vvvv   q   q      ',
      '      q   q   v  v   q   q      ',
      '      qqqqq   vvvv   qqqqq      ',
      '                                ',
      '            qqqqqqq             ',
      '            qqjjjqq             ',
      '            qqjjjqq             ',
    ]
  },
  {
    enemySeed: 2,
    enemyAmount: 30,
    enemyCeiling: 8,
    enemyLife: 2,
    myTankLife: 5,
    enemyCreateSeed: 1000,
    background: '#e8e8e8',
    map: [
      '                                ',
      '                                ',
      '  ssssssssssssssssssssssssss    ',
      '  s                          s  ',
      '  s   qqqq              qqqq  s  ',
      '  s   q  q              q  q  s  ',
      '  s   q  q              q  q  s  ',
      '  s   qqqq              qqqq  s  ',
      '  s                          s  ',
      '  s  ssss          ssss      s  ',
      '  s  s  s          s  s      s  ',
      '  s  s  s          s  s      s  ',
      '  s  ssss          ssss      s  ',
      '  s                          s  ',
      '  s      qqqq        qqqq    s  ',
      '  s      q  q  ssss  q  q    s  ',
      '  s      q  q  s  s  q  q    s  ',
      '  s      qqqq  ssss  qqqq    s  ',
      '  s                          s  ',
      '  ssssssssssssssssssssssssss    ',
      '                                ',
      '        ssssssssssssss          ',
      '        s                s       ',
      '        s   qqqqqqq    s       ',
      '        s   qqjjjqq    s       ',
      '        s   qqjjjqq    s       ',
      '        ssssssssssssss          ',
    ]
  }
]
