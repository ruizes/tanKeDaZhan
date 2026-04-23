import Tank from "./Tank";
import config from './config'
// @ts-ignore
import Modal from "custom-dialog"

type hitObj = {
  x: number,
  y: number,
  w: number,
  h: number
}

type powerUpType = 'shield' | 'bomb' | 'shovel' | 'star' | 'heart' | 'freeze' | 'hat'

export interface PowerUp {
  x: number,
  y: number,
  type: powerUpType,
  w: number,
  h: number,
  flashTimer: number
}

// 坦克大战、类，所有类的父亲
const canvas = document.querySelector('canvas') as HTMLCanvasElement
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D

export default class BattleCity {
  // canvas 元素
  canvas: HTMLCanvasElement
  // canvas绘画的上下文对象
  ctx: CanvasRenderingContext2D
  // canvas的宽度
  cw: number
  // cnavas的高度
  ch: number
  // 配置信息
  config: any
  // 弹框
  dialog = Modal

  // 地图对象
  static barrierObj_: Array<{
    x: number,
    y: number,
    w: number,
    h: number,
    type: string
  }> = []
  // 敌人对象
  static enemyAll_: Array<{
    // 子弹的定时器ID
    bulletId?: NodeJS.Timer,
    // 转向的定时器ID
    turnToId?: NodeJS.Timer,
    tankObj: Tank
  }> = []
  // 子弹对象
  static bulletAll_: Array<{
    x: number,
    y: number,
    dir: string,
    seed: number,
    color: string,
    powerLevel?: number
  }> = []
  // 关卡参数
  static levelParams_: {
    enemySeed: number,
    enemyAmount: number,
    enemyCeiling: number,
    enemyLife: number,
    myTankLife: number,
    enemyCreateSeed: number,
  }
  // 关卡关数
  static level_: number = 0
  // 消灭敌人
  static enemyVanishNum_: number = 0
  // 游戏是否结束
  static isFinish_: Boolean
  // 游戏是否暂停
  static isSuspend_: boolean = false
  // 道具数组
  static powerUpAll_: Array<PowerUp> = []
  // 主角火力等级
  static firePowerLevel_: number = 1
  // 敌人是否被冻结
  static isEnemyFrozen_: boolean = false
  // 敌人是否被减速
  static isEnemySlowed_: boolean = false
  // 基地是否被加固
  static isBaseProtected_: boolean = false
  // 基地加固定时器
  static baseProtectTimer_: NodeJS.Timer | null = null
  // 敌人加固定时器
  static enemySlowTimer_: NodeJS.Timer | null = null

  constructor() {
    this.canvas = canvas
    this.cw = this.canvas.width
    this.ch = this.canvas.height
    this.ctx = ctx
    this.config = config
    this.dialog = new Modal()

    // console.log(this)
  }

  // 绘制边框矩形
  borderRect(x: number, y: number, w: number, h: number) {
    const { ctx } = this
    ctx.beginPath()
    ctx.fillRect(x, y, w, h)
    ctx.strokeRect(x, y, w, h)
    ctx.closePath()
  }

  // 根据图形中心旋转
  // x、y、宽、高、角度
  rotate(x: number, y: number, w: number, h: number, r: number) {
    let xx = x + (w / 2)
    let yy = y + (h / 2)

    const { ctx } = this
    ctx.translate(xx, yy);
    ctx.rotate((r * Math.PI) / 180);
    ctx.translate(- xx, - yy)
  }

  // 碰撞检测
  hitDetection(hitObj1: hitObj, hitObj2: hitObj) {
    return hitObj1.x + hitObj1.w >= hitObj2.x &&
        hitObj1.x <= hitObj2.x + hitObj2.w &&
        hitObj1.y + hitObj1.h >= hitObj2.y &&
        hitObj1.y <= hitObj2.y + hitObj2.h;
  }

  // 更新游戏状态的页面元素
  updateStatus() {
    (<Element>document.querySelector('#myLife')).innerHTML = String(this.myTanke?.tankObj.lifeVal);
    (<Element>document.querySelector('#enemyNum')).innerHTML = String(this.levelParams.enemyAmount - this.enemyVanishNum)
  }

  // 暂停事件
  suspend() {
    // 如果已经暂停不用重复暂停
    if (this.isSuspend) return

    // 暂停状态
    this.isSuspend = true;
    // 暂停方法
    this.dialog.alert({
      content: `
      操作：↑↓←→<br>Space：发射子弹<br>点击选择关卡，每一关难度不同<br>
      我设置了三个关卡<br>第一关：简单，第二关：困难，第三关：地狱<br>
      胜利条件：消灭所有敌人<br>
      失败条件：家全部被毁灭，或主角生命&lt;=0<br><br>
      <strong>道具系统说明：</strong><br>
      击毁<span style="color:#ff8c00">橙色</span>、<span style="color:#9932cc">紫色</span>、<span style="color:#00ced1">青色</span>的特殊敌人会掉落道具<br><br>
      <span style="color:#00ff00">🛡️ 护盾</span>：获得10秒无敌时间<br>
      <span style="color:#ff0000">💣 炸弹</span>：消灭屏幕上所有敌人<br>
      <span style="color:#8b4513">🔧 铲子</span>：基地周围用铁墙加固20秒<br>
      <span style="color:#ffff00">⭐ 星星</span>：火力升级（最高3级）<br>
      <span style="color:#ff69b4">❤️ 生命</span>：生命值+1<br>
      <span style="color:#00bfff">❄️ 冻结</span>：所有敌人暂停5秒<br>
      <span style="color:#ffd700">👒 帽子</span>：敌人速度降低50%，持续15秒<br><br>
      <strong>火力升级效果：</strong><br>
      1级（默认）：普通子弹<br>
      2级：可以破坏普通砖墙<br>
      3级：可以穿透普通墙，一枪击杀敌人
    `,
      buttons: {
        ok: () => {
          this.isSuspend = false;
          return true;
        },
      }
    })
  }

  // 地图对象
  get barrierObj() {
    return BattleCity.barrierObj_
  }
  set barrierObj(val) {
    BattleCity.barrierObj_ = val
  }
  // 敌人对象
  get enemyAll() {
    return BattleCity.enemyAll_
  }
  set enemyAll(val) {
    BattleCity.enemyAll_ = val
  }
  // 子弹对象
  get bulletAll() {
    return BattleCity.bulletAll_
  }
  set bulletAll(val) {
    BattleCity.bulletAll_ = val
  }
  // 关卡参数
  get levelParams() {
    return BattleCity.levelParams_
  }
  set levelParams(val) {
    BattleCity.levelParams_ = val
  }
  // 游戏是否暂停
  get isSuspend() {
    return BattleCity.isSuspend_
  }
  set isSuspend(val) {
    BattleCity.isSuspend_ = val
  }
  // 消灭敌人数量
  get enemyVanishNum() {
    return BattleCity.enemyVanishNum_
  }
  set enemyVanishNum(val) {
    BattleCity.enemyVanishNum_ = val
  }
  // 关卡关数
  get level(){
    return BattleCity.level_
  }
  set level(val) {
    BattleCity.level_ = val
  }
  // 游戏是否结束
  get isFinish(){
    return BattleCity.isFinish_
  }
  set isFinish(val) {
    BattleCity.isFinish_ = val
  }
  // 道具数组
  get powerUpAll() {
    return BattleCity.powerUpAll_
  }
  set powerUpAll(val) {
    BattleCity.powerUpAll_ = val
  }
  // 火力等级
  get firePowerLevel() {
    return BattleCity.firePowerLevel_
  }
  set firePowerLevel(val) {
    BattleCity.firePowerLevel_ = val
  }
  // 敌人是否被冻结
  get isEnemyFrozen() {
    return BattleCity.isEnemyFrozen_
  }
  set isEnemyFrozen(val) {
    BattleCity.isEnemyFrozen_ = val
  }
  // 敌人是否被减速
  get isEnemySlowed() {
    return BattleCity.isEnemySlowed_
  }
  set isEnemySlowed(val) {
    BattleCity.isEnemySlowed_ = val
  }
  // 敌人加固定时器
  get enemySlowTimer() {
    return BattleCity.enemySlowTimer_
  }
  set enemySlowTimer(val) {
    BattleCity.enemySlowTimer_ = val
  }
  // 基地是否被加固
  get isBaseProtected() {
    return BattleCity.isBaseProtected_
  }
  set isBaseProtected(val) {
    BattleCity.isBaseProtected_ = val
  }
  // 基地加固定时器
  get baseProtectTimer() {
    return BattleCity.baseProtectTimer_
  }
  set baseProtectTimer(val) {
    BattleCity.baseProtectTimer_ = val
  }

  // 主角坦克
  get myTanke() {
    return BattleCity.enemyAll_.find(v => v.tankObj.color === this.config.myTankColor) as { tankObj: Tank, lifeVal: number }
  }
}
