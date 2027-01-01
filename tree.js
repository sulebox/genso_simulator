// UIから独立した、職業ごとの振り分けルール。起点は0 SPで常に有効。
class SkillTree {
  static gear = typeof module !== 'undefined' ? require('./costume.js') : CostumeSkills
  static equipment = typeof module !== 'undefined' ? require('./attack-gear.js') : AttackGear
  static attackKeys = ['attackSpeed', 'baseAttackSpeed', 'rightAttackSpeed']

  constructor(job, inheritance = null) {
    this.inheritance = inheritance
    this.base = inheritance?.paths(job.id)[0]
    this.links = []
    this.costumes = []
    this.actionTime = SkillTree.gear.defaultTime
    this.swapTime = SkillTree.gear.defaultTime
    this.costumeInterval = SkillTree.gear.defaultInterval
    inheritance?.trees.set(job.id, this)
    this.job = job
    this.nodes = job.nodes
    this.byId = new Map([job.root, ...job.nodes].map(n => [n.id, n]))
    if (this.byId.size !== job.nodes.length + 1) throw new Error('マスのIDが重複しています')
    for (const node of job.nodes) this.path(node)
    this.levels = {}
    this.lowHp = false
    this.maxHits = false
    this.stealthSkills = []
    this.critSpeed = 0
    this.castSpeed = 100
    this.cooldownSpeed = 100
    for (const key of SkillTree.attackKeys) this[key] = null
    this.attackGear = null
    this.damageStats = {}
    this.stances = this.nodes.filter(n => n.stance)
    this.stance = null
    this.waitForCast = false
    this.includeCasts = false
    this.history = []
  }

  // 元の職業の振り分けだけを参照する。継承したものの再継承はしない。
  get equipped() { return this.inheritance?.resolve(this, this) || [] }
  get linkedShield() {
    // 継承した属性盾は、最後にセットしたものを優先。外すと直前の盾に戻る。
    return this.equipped.filter(n => n.stance).at(-1)
  }
  get hasBuild() { return this.spent > 0 || this.equipped.length > 0 || this.costumes.length > 0 || this.stealthSkills.length > 0 }
  shareable(node) { return !!this.inheritance?.skills.has(this.job.id + ':' + node.id) }

  // 未解放のプレビューでも指定できる。選択継承は必ずLv.1の効果を使う。
  static supportsStealth(n, level) {
    return !!(n.ambush || n.stealthDrain || (n.stealthHits && level === n.max) || (n.stealthUntil && level <= n.stealthUntil))
  }

  stealthOptions(build = this) {
    const linked = this.inheritance?.resolve(this, build, true) || []
    return [...this.nodes, ...linked].filter(n =>
      SkillTree.supportsStealth(n, 1) || (!n.source && SkillTree.supportsStealth(n, n.max)))
  }

  // 旧版で職業全体に隠密を指定した構成は、当時の対象スキルすべてをオンにする。
  stealthIds(build) {
    if (build.stealthSkills) return build.stealthSkills
    return build.stealth ? this.stealthOptions(build).map(n => n.id) : []
  }

  setSkillStealth(id, enabled) {
    const build = this.snapshot()
    if (typeof enabled !== 'boolean' || this.stealthSkills.includes(id) === enabled) return false
    if (!this.stealthOptions(build).some(n => n.id === id)) return false
    const ids = build.stealthSkills || []
    build.stealthSkills = enabled ? [...ids, id] : ids.filter(key => key !== id)
    return this.apply(build)
  }

  // 継承元で解除されたり、セットから外れたりした技の設定を残さない。
  pruneStealth(build) {
    if (build.stealthSkills) {
      build.stealthSkills = build.stealthSkills.filter(id => this.byId.has(id) || build.links?.includes(id))
    }
    return build
  }

  switchBase(base) {
    if (!this.inheritance || this.base === base) return false
    const sources = this.inheritance.sources(this, base)
    const links = this.equipped.filter(n => sources.includes(n.source)).map(n => n.id)
    return this.apply(this.pruneStealth({ ...this.snapshot(), base, links }))
  }

  linkPlan(key) {
    const build = this.snapshot()
    if (!this.inheritance) return null
    if (build.links.includes(key)) build.links = build.links.filter(id => id !== key)
    else {
      const skill = this.inheritance.skills.get(key)
      if (!skill || !this.inheritance.unlocked(skill)) return null
      build.links.push(key)
    }
    return this.inheritance.valid(this, build) ? this.pruneStealth(build) : null
  }

  toggleLink(key) {
    const plan = this.linkPlan(key)
    return !!plan && this.apply(plan)
  }

  path(node) {
    const path = []
    while (node !== this.job.root) {
      if (!node || path.includes(node)) throw new Error('マスの接続に誤りがあります')
      path.push(node)
      node = this.byId.get(node.parent)
    }
    return path.reverse()
  }

  level(node) { return node.source ? 1 : this.levels[node.id] || 0 }
  get spent() { return Object.values(this.levels).reduce((sum, n) => sum + n, 0) }

  status(node) {
    if (node === this.job.root) return 'root'
    if (this.level(node)) return 'learned'
    return this.canRaise(node) ? 'available' : 'locked'
  }

  // 途中に未取得の能力マスだけがある場合は、対象と一緒に1回の操作で解放する。
  raisePlan(node) {
    if (node === this.job.root || this.byId.get(node.id) !== node || this.level(node) >= node.max) return null
    const via = this.path(node).slice(0, -1).filter(n => !this.level(n))
    if (via.some(n => !n.stat || n.max !== 1)) return null
    const { levels } = this.snapshot()
    for (const n of via) levels[n.id] = 1
    levels[node.id] = this.level(node) + 1
    return { ...this.withCondition(levels, node), via, cost: via.length + 1 }
  }

  canRaise(node) { return !!this.raisePlan(node) }

  learnedChildren(node) {
    return this.nodes.filter(child => child.parent === node.id && this.level(child))
  }

  canLower(node) {
    return this.level(node) > 1 || (this.level(node) === 1 && !this.learnedChildren(node).length)
  }

  learnedBranch(node) {
    return this.nodes.filter(n => this.level(n) && this.path(n).includes(node))
  }

  removeBranch(node) {
    if (this.level(node) !== 1 || node !== this.byId.get(node.id)) return false
    const { levels } = this.snapshot()
    for (const n of this.learnedBranch(node)) delete levels[n.id]
    return this.apply(this.withCondition(levels))
  }

  change(node, delta) {
    if (delta === 1) {
      const plan = this.raisePlan(node)
      return !!plan && this.apply(plan)
    }
    if (delta !== -1 || this.byId.get(node.id) !== node || !this.canLower(node)) return false
    return this.apply(this.withCondition({ ...this.levels, [node.id]: this.level(node) - 1 }, node))
  }

  // モンクはLv.5になるとかまえを併用できる。竜職の強化・属性盾は全レベル択一。
  exclusive(node, level) {
    return node.stance && level > 0 && (this.job.exclusiveAtMax || level < node.max)
  }

  stanceChoices(levels = this.levels) {
    return this.stances.filter(n => this.exclusive(n, levels[n.id]))
  }

  activeStance(levels, preferred) {
    const choices = this.stanceChoices(levels)
    return choices.find(n => n.id === preferred)?.id ?? choices[0]?.id ?? null
  }

  setStance(id) {
    if (id === this.stance || !this.stanceChoices().some(n => n.id === id)) return false
    return this.apply({ ...this.snapshot(), stance:id })
  }

  // 職業に対応する試算条件だけを保存し、旧版の保存データもそのまま読み込む。
  withCondition(levels, changed) {
    const build = { levels }
    if (this.costumeInterval !== SkillTree.gear.defaultInterval) build.costumeInterval = this.costumeInterval
    if (this.costumes.length) build.costumes = [...this.costumes]
    if (this.actionTime !== SkillTree.gear.defaultTime) build.actionTime = this.actionTime
    if (this.swapTime !== SkillTree.gear.defaultTime) build.swapTime = this.swapTime
    // 等倍のときは旧形式のまま。保存スロットごとに個別の速度を保持する。
    if (this.castSpeed !== 100) build.castSpeed = this.castSpeed
    if (this.cooldownSpeed !== 100) build.cooldownSpeed = this.cooldownSpeed
    for (const key of SkillTree.attackKeys) if (this[key] !== null) build[key] = this[key]
    if (this.attackGear) build.attackGear = {...this.attackGear}
    if (Object.keys(this.damageStats).length) build.damageStats = { ...this.damageStats }
    if (this.inheritance) {
      build.base = this.base
      build.links = this.equipped.map(n => n.id)
    }
    if (this.job.hpCondition) build.lowHp = this.lowHp
    if (this.job.hitCondition) build.maxHits = this.maxHits
    if (this.stealthSkills.length) {
      build.stealthSkills = [...this.stealthSkills]
      this.pruneStealth(build)
    }
    if (this.job.speedCondition) build.critSpeed = this.critSpeed
    if (this.stances.length) {
      const preferred = changed && this.exclusive(changed, levels[changed.id]) ? changed.id : this.stance
      build.stance = this.activeStance(levels, preferred)
    }
    if (this.inheritance || this.job.dpsMode === 'bestCast') build.waitForCast = this.waitForCast
    if (this.job.optionalCasts) build.includeCasts = this.includeCasts
    return build
  }
  snapshot() { return this.withCondition({ ...this.levels }) }

  setLowHp(lowHp) {
    if (!this.job.hpCondition || lowHp === this.lowHp) return false
    return this.apply({ ...this.withCondition(this.levels), lowHp })
  }

  setMaxHits(maxHits) {
    if (!this.job.hitCondition || maxHits === this.maxHits) return false
    return this.apply({ ...this.withCondition(this.levels), maxHits })
  }

  get customSpeeds() { return this.castSpeed !== 100 || this.cooldownSpeed !== 100 }

  setSpeeds(castSpeed, cooldownSpeed, checkpoint = null) {
    if (castSpeed === this.castSpeed && cooldownSpeed === this.cooldownSpeed) return false
    if (castSpeed == null || cooldownSpeed == null) return false
    return this.applyInput({ ...this.snapshot(), castSpeed, cooldownSpeed }, checkpoint)
  }

  // 装備を替えてもゲームのステータス表示値を保つ。矛盾がある間は通常攻撃を計算しない。
  static attackSpeeds({attackSpeed:total = null, baseAttackSpeed:base = null, rightAttackSpeed:right = null, attackGear}) {
    if (attackGear) {
      base = SkillTree.equipment.base(attackGear)
      right = total !== null && base !== null && base < 500 && total >= base ? total - base : null
      return {attackSpeed:total, baseAttackSpeed:base, rightAttackSpeed:right}
    }
    // 旧形式では合計・基礎・右手のどの組み合わせでも保存できた。
    if (total === 0 && base === null && right === null) base = right = 0
    if (base !== null && right !== null) total = base + right
    else if (total !== null && base !== null) right = total - base
    else if (total !== null && right !== null) base = total - right
    return {attackSpeed:total, baseAttackSpeed:base, rightAttackSpeed:right}
  }

  static attackSpeedError(build) {
    const keys = SkillTree.attackKeys.filter(key => build[key] !== undefined)
    if (keys.length > 2) return '攻撃速度は3項目のうち2つを指定してください。'
    if (keys.some(key => !Number.isSafeInteger(build[key]) || build[key] < 0)) return '攻撃速度は0以上の整数で入力してください。'
    if (build.attackGear) return build.baseAttackSpeed !== undefined || build.rightAttackSpeed !== undefined
      ? '装備と旧形式の内訳は併用できません。' : ''
    const {attackSpeed, baseAttackSpeed, rightAttackSpeed} = SkillTree.attackSpeeds(build)
    if (baseAttackSpeed < 0 || rightAttackSpeed < 0) return '基礎と右手はそれぞれ攻撃速度の合計以下にしてください。'
    if (baseAttackSpeed >= 500) return '基礎攻撃速度は500未満で入力してください。'
    if (attackSpeed > Number.MAX_SAFE_INTEGER) return '攻撃速度の合計が大きすぎます。'
    return ''
  }

  get attackEquipment() {
    // 旧データの基礎値は武器を推測せず手入力として表示する。
    if (this.attackGear) return this.attackGear
    const weapon = this.rightAttackSpeed === null ? this.baseAttackSpeed : SkillTree.attackSpeeds(this).baseAttackSpeed
    return {weapon, left:'none', costume:'none'}
  }

  setAttackGear(slot, choice, checkpoint = null) {
    const gear = this.attackEquipment
    if (!SkillTree.equipment.slots.includes(slot) || gear[slot] === choice) return false
    const build = this.snapshot()
    const total = SkillTree.attackSpeeds(build).attackSpeed
    if (total !== null) build.attackSpeed = total
    delete build.baseAttackSpeed
    delete build.rightAttackSpeed
    build.attackGear = {...gear, [slot]:choice}
    if (build.attackGear.weapon === null && build.attackGear.left === 'none' && build.attackGear.costume === 'none') {
      delete build.attackGear
    }
    return this.applyInput(build, checkpoint)
  }

  attackPlan(key, value) {
    const build = this.snapshot()
    // 旧形式の「右手」から復元した基礎値も、次に合計を編集したときに固定する。
    if (key === 'attackSpeed' && build.rightAttackSpeed !== undefined && this.attackEquipment.weapon !== null) {
      build.baseAttackSpeed = this.attackEquipment.weapon
      delete build.rightAttackSpeed
    }
    if (value === null) delete build[key]
    else {
      build[key] = value
      // 旧形式での更新は武器の基礎値を優先する。
      if (SkillTree.attackKeys.every(k => build[k] !== undefined)) {
        if (key === 'rightAttackSpeed') delete build.attackSpeed
        else delete build.rightAttackSpeed
      }
    }
    return build
  }

  setAttackSpeed(value, checkpoint = null, key = 'attackSpeed') {
    if (!SkillTree.attackKeys.includes(key) || value === undefined) return false
    if (value === (key === 'attackSpeed' ? SkillTree.attackSpeeds(this).attackSpeed : this[key])) return false
    return this.applyInput(this.attackPlan(key, value), checkpoint)
  }

  clearAttackSpeeds() {
    if (!this.attackGear && SkillTree.attackKeys.every(key => this[key] === null)) return false
    const build = this.snapshot()
    for (const key of SkillTree.attackKeys) delete build[key]
    delete build.attackGear
    return this.apply(build)
  }

  static magicDivisor = 25.5
  // 通常ダメージに上乗せする割合（%）。下限30%とゲーム内の最大値の中点で近似する。
  static expectedCritBonusPercent(max) {
    return max == null ? null : (30 + max) / 2
  }

  static damageLabels = {
    attack:'攻撃力', magicAttack:'魔法攻撃力', intellect:'知力', physicalCrit:'MAX物理クリ倍率', magicCrit:'MAX魔法クリ倍率'
  }

  // 空欄は現在の値を残し、速度と攻撃ステータスを1回で取り消せるようにする。
  importStats(values) {
    const build = this.snapshot()
    let changed = false
    for (const [key, value] of Object.entries(values)) {
      if (Object.hasOwn(SkillTree.damageLabels, key)) {
        if (this.damageStats[key] === value) continue
        build.damageStats ??= {}
        build.damageStats[key] = value
      } else if (key === 'attackSpeed') {
        // 画像から読めるのは合計のみ。選択中の装備は残し、旧形式の内訳は両立する場合に引き継ぐ。
        if (!Number.isSafeInteger(value) || value < 0) return false
        if (SkillTree.attackSpeeds(build).attackSpeed === value) continue
        const base = this.attackEquipment.weapon
        build.attackSpeed = value
        if (!build.attackGear && base !== null) {
          build.baseAttackSpeed = base
          delete build.rightAttackSpeed
        }
        if (SkillTree.attackSpeedError(build)) {
          delete build.baseAttackSpeed
          delete build.rightAttackSpeed
        }
      } else if (['castSpeed','cooldownSpeed'].includes(key)) {
        if (this[key] === value) continue
        build[key] = value
      } else return false
      changed = true
    }
    return !changed || this.apply(build)
  }

  setDamageStat(key, value, checkpoint = null) {
    if (!Object.hasOwn(SkillTree.damageLabels, key) || (this.damageStats[key] ?? null) === value) return false
    const damageStats = { ...this.damageStats }
    if (value === null) delete damageStats[key]
    else damageStats[key] = value
    return this.applyInput({ ...this.snapshot(), damageStats }, checkpoint)
  }

  applyInput(build, checkpoint) {
    // 1つの入力欄を編集中は、1文字ずつ再計算しても取り消しは1回。
    const merge = checkpoint && this.history.at(-1) === checkpoint
    if (!this.apply(build)) return false
    if (merge) {
      this.history.pop()
      if (this.castSpeed === (checkpoint.castSpeed ?? 100) && this.cooldownSpeed === (checkpoint.cooldownSpeed ?? 100)
        && SkillTree.attackKeys.every(key => this[key] === (checkpoint[key] ?? null))
        && SkillTree.equipment.slots.every(slot => this.attackGear?.[slot] === checkpoint.attackGear?.[slot])
        && Object.keys(SkillTree.damageLabels).every(key => this.damageStats[key] === checkpoint.damageStats?.[key])) this.history.pop()
    }
    return true
  }

  setCritSpeed(critSpeed) {
    if (!this.job.speedCondition || critSpeed === this.critSpeed) return false
    return this.apply({ ...this.snapshot(), critSpeed })
  }

  setIncludeCasts(includeCasts) {
    if (!this.job.optionalCasts || includeCasts === this.includeCasts) return false
    return this.apply({ ...this.snapshot(), includeCasts })
  }

  setWaitForCast(waitForCast) {
    if ((!this.inheritance && this.job.dpsMode !== 'bestCast') || waitForCast === this.waitForCast) return false
    return this.apply({ ...this.withCondition(this.levels), waitForCast })
  }

  valid(build) {
    // 旧形式に含まれるSP上限は無視し、解放経路と個別レベルだけを検証する。
    const levels = build?.levels
    if (!levels || typeof levels !== 'object' || Array.isArray(levels)) return false
    if (!SkillTree.gear.valid(build)) return false
    if (this.inheritance && !this.inheritance.valid(this, build)) return false
    if (build.castSpeed !== undefined && (!Number.isSafeInteger(build.castSpeed) || build.castSpeed <= 50)) return false
    if (build.cooldownSpeed !== undefined && (!Number.isSafeInteger(build.cooldownSpeed) || build.cooldownSpeed <= 0)) return false
    if (build.attackGear !== undefined && !SkillTree.equipment.valid(build.attackGear, this.job.id)) return false
    if (SkillTree.attackSpeedError(build)) return false
    if (build.damageStats !== undefined) {
      const stats = build.damageStats
      if (!stats || typeof stats !== 'object' || Array.isArray(stats)) return false
      for (const [key, value] of Object.entries(stats)) {
        if (!Object.hasOwn(SkillTree.damageLabels, key) || !Number.isFinite(value) || value > Number.MAX_SAFE_INTEGER) return false
        if (key.endsWith('Crit') ? value < 0.01 : value < 0 || !Number.isInteger(value)) return false
      }
    }
    if (build.critSpeed !== undefined && (!Number.isSafeInteger(build.critSpeed) || build.critSpeed < 0)) return false
    if (build.stealth !== undefined && typeof build.stealth !== 'boolean') return false
    if (build.stealthSkills !== undefined) {
      const ids = build.stealthSkills
      if (!Array.isArray(ids) || new Set(ids).size !== ids.length) return false
      const options = this.stealthOptions(build)
      if (ids.some(id => !options.some(n => n.id === id))) return false
    }
    if (build.stance != null && !this.stanceChoices(levels).some(n => n.id === build.stance)) return false
    if (build.maxHits !== undefined && typeof build.maxHits !== 'boolean') return false
    if (build.lowHp !== undefined && typeof build.lowHp !== 'boolean') return false
    if (build.includeCasts !== undefined && typeof build.includeCasts !== 'boolean') return false
    if (build.waitForCast !== undefined && typeof build.waitForCast !== 'boolean') return false
    for (const [id, level] of Object.entries(levels)) {
      const n = this.byId.get(id)
      if (!n || n === this.job.root || !Number.isInteger(level) || level < 0 || level > n.max) return false
      if (level && n.parent !== this.job.root.id && !levels[n.parent]) return false
    }
    return true
  }

  apply(build) {
    if (!this.valid(build)) return false
    if (this.inheritance && this.inheritance.resolve(this, build).length !== (build.links?.length || 0)) return false
    this.history.push(this.snapshot())
    if (this.inheritance) {
      this.base = build.base ?? this.base
      this.links = [...(build.links || [])]
    }
    this.lowHp = !!this.job.hpCondition && !!build.lowHp
    this.maxHits = !!this.job.hitCondition && !!build.maxHits
    this.stealthSkills = [...this.stealthIds(build)]
    this.castSpeed = build.castSpeed ?? 100
    this.cooldownSpeed = build.cooldownSpeed ?? 100
    for (const key of SkillTree.attackKeys) this[key] = build[key] ?? null
    this.attackGear = build.attackGear ? {...build.attackGear} : null
    this.costumes = [...(build.costumes || [])]
    this.actionTime = build.actionTime ?? SkillTree.gear.defaultTime
    this.swapTime = build.swapTime ?? SkillTree.gear.defaultTime
    this.costumeInterval = build.costumeInterval ?? SkillTree.gear.defaultInterval
    this.damageStats = { ...build.damageStats }
    this.critSpeed = this.job.speedCondition ? build.critSpeed || 0 : 0
    this.stance = this.activeStance(build.levels, build.stance)
    this.includeCasts = !!this.job.optionalCasts && !!build.includeCasts
    this.waitForCast = (this.job.dpsMode === 'bestCast' || this.equipped.some(n => n.power && n.cast)) && !!build.waitForCast
    this.levels = Object.fromEntries(Object.entries(build.levels).filter(([, lv]) => lv))
    return true
  }

  undo() {
    const previous = this.history.pop()
    if (previous) Object.assign(this, {
      castSpeed:100, cooldownSpeed:100, attackSpeed:null, baseAttackSpeed:null, rightAttackSpeed:null, attackGear:null,
      damageStats:{}, costumes:[], stealthSkills:[],
      actionTime:SkillTree.gear.defaultTime, swapTime:SkillTree.gear.defaultTime, costumeInterval:SkillTree.gear.defaultInterval
    }, previous)
  }

  reset() {
    if (this.hasBuild) {
      const empty = this.withCondition({})
      delete empty.costumes
      delete empty.stealthSkills
      if (this.inheritance) empty.links = []
      this.apply(empty)
    }
  }

  // 現在の取得レベルで、強化魔法を自分にかけたときの内訳。
  statEffects() {
    const effects = []
    const auto = this.inheritance?.automatic(this) || []
    for (const n of [...this.nodes, ...this.equipped, ...auto]) {
      const level = this.level(n)
      if (!level || (!n.source && this.exclusive(n, level) && n.id !== this.stance)) continue
      if (n.source && n.stance && n !== this.linkedShield) continue
      const bonus = n.stat ? { flat: { [n.stat]: n.amount } } : n.statBonus?.(level - 1, this.lowHp, this.critSpeed, this.stealthSkills.includes(n.id))
      if (bonus) effects.push({ node: n, level, ...bonus })
    }
    return effects
  }

  bonuses(effects = this.statEffects()) {
    const sum = { flat: {}, percent: {} }
    for (const effect of effects) {
      for (const kind of ['flat', 'percent']) {
        for (const [stat, amount] of Object.entries(effect[kind] || {})) {
          sum[kind][stat] = (sum[kind][stat] || 0) + amount
        }
      }
    }
    return sum
  }

  // 採用する魔法の比較と集計は、表示用に丸める前の値で行う。
  dps(levels = this.levels, lowHp = this.lowHp, maxHits = this.maxHits, waitForCast = this.waitForCast) {
    return this.dpsForBuild({...this.snapshot(), levels, lowHp, maxHits, waitForCast})
  }

  // 詳細ステータスの最終値から1回の発動分を試算。参考DPSの補正は重ねない。
  // power・magicPower・delayed は全段合計。単発も合計も表示時だけ丸める。
  damage(detail) {
    const { power = 0, magicPower = 0, delayed = 0 } = detail
    if (!power && !delayed) return null
    if (detail.defenseBased || detail.defensePower) return { unsupported:true }
    const { attack, magicAttack, intellect, physicalCrit, magicCrit } = this.damageStats
    const physical = power - magicPower
    const magic = magicPower + delayed
    const hits = (delayed ? detail.delayedHits : detail.hits) || 1
    const missing = []
    if (physical && attack == null) missing.push('攻撃力')
    if (magic && magicAttack == null) missing.push('魔法攻撃力')
    if (magic && intellect == null) missing.push('知力')
    if (missing.length) return { hits, missing }
    const physicalDamage = physical ? attack * physical / 1000 : 0
    // 魔法は実測に合わせて25.5で補正。威力50はシート上の0.5に対応する。
    const magicDamage = magic ? ((intellect + 250) * 5 + magicAttack + 250) * magic / (100 * SkillTree.magicDivisor) : 0
    const normal = physicalDamage + magicDamage
    const physicalBonus = physical ? SkillTree.expectedCritBonusPercent(physicalCrit) : 0
    const magicBonus = magic ? SkillTree.expectedCritBonusPercent(magicCrit) : 0
    const critical = physicalBonus == null || magicBonus == null ? null :
      normal + (physicalDamage * physicalBonus + magicDamage * magicBonus) / 100
    return { hits, normal, critical }
  }

  normalAttack() { return this.damage({ power:100, hits:1 }) }

  // うにうにさん「攻撃間隔の計算方法」 https://note.com/genso_uni/n/n9b7bc70c6233
  static attackInterval(base, right) {
    const error = SkillTree.attackSpeedError({baseAttackSpeed:base, rightAttackSpeed:right})
    if (error || base == null || right == null) throw new RangeError(error || '基礎と右手の攻撃速度が必要です')
    return (5 - base / 100) / (1 + right / 100)
  }

  // 通常攻撃はスキルの採否・詠唱・再使用に干渉しないものとして、集計後に1回だけ加える。
  dpsForBuild(build, previewSaved = false) {
    const report = this.skillDpsForBuild(build, previewSaved)
    const attackSpeeds = SkillTree.attackSpeeds(build)
    const {baseAttackSpeed:base, rightAttackSpeed:right} = attackSpeeds
    const attackInterval = base === null || right === null ? null : SkillTree.attackInterval(base, right)
    const normalFactor = report.factor * (1 + (this.job.normalAttackBonus?.(build.levels) ?? 0) / 100)
    const normalDps = attackInterval === null ? 0 : 100 * normalFactor / attackInterval
    const costume = SkillTree.gear.rotation(SkillTree, report, build)
    const baseDps = report.skillTotal + normalDps
    return { ...report, attackSpeeds, attackInterval, normalFactor, normalDps, costume, baseDps, combinedDps:baseDps + costume.gain }
  }

  // 保存スロットの試算にも、その構成で選んだ条件だけを使う。
  skillDpsForBuild(build, previewSaved = false) {
    const {levels, base, links, lowHp = false, maxHits = false, waitForCast = false,
      critSpeed = 0, stance = null, includeCasts = false, castSpeed = 100, cooldownSpeed = 100} = build
    const stealthSkills = this.stealthIds(build)
    const equipped = this.inheritance?.resolve(this, {base, links}, previewSaved) || []
    const buffs = this.nodes.filter(n => n.dpsBonus && levels[n.id] === (n.dpsLevel || n.max)
      && (!n.dpsRequiresLowHp || lowHp))
    const modifiers = this.job.dpsModifiers?.(levels, critSpeed, stealthSkills, this.activeStance(levels, stance)) || {physical:0, magic:0, critical:0}
    for (const n of equipped) {
      const pct = n.statBonus?.(0, lowHp, critSpeed, stealthSkills.includes(n.id))?.percent
      if (!pct) continue
      modifiers.physical += pct.攻撃力 || 0
      modifiers.magic += pct.魔法威力 || 0
      modifiers.defense = (modifiers.defense || 0) + (pct.防御力 || 0)
    }
    const factor = buffs.reduce((m, n) => m * (1 + n.dpsBonus), 1) * (1 + modifiers.physical / 100) * (1 + modifiers.critical)
    const magicFactor = buffs.filter(n => n.affectsMagic).reduce((m, n) => m * (1 + n.dpsBonus), 1) * (1 + modifiers.magic / 100) * (1 + modifiers.critical)
    const defenseFactor = 1 + (modifiers.defense || 0) / 100
    const skills = []
    for (const n of [...this.nodes, ...equipped]) {
      const level = n.source ? 1 : levels[n.id]
      if (!level || !n.power) continue
      const d = SkillTree.details(n, level, lowHp, maxHits, stealthSkills.includes(n.id), {castSpeed, cooldownSpeed})
      if (!d.power) continue // フリーズブレスはLv.5で初めて攻撃になる
      const base = d.baseInterval ? d.power / d.baseInterval : 0
      skills.push({ node:n, name:d.name, level, power:d.power, hits:d.hits, magicPower:d.magicPower, followUp:d.followUp,
        baseCast:d.baseCast, cast:d.cast, cooldown:d.cooldown, interval:d.interval,
        repeatable:d.repeatable, instant:d.instant, defenseBased:d.defenseBased, base,
        sharedGun:!!n.sharedGun && level < n.max,
        value:SkillTree.perSecond(d, factor, magicFactor, defenseFactor) })
    }

    // 詠唱するのは1つ。詠唱なしの攻撃はそれぞれ独立した再使用時間で加算する。
    const report = { skills, buffs, factor, magicFactor, defenseFactor, modifiers, equipped }
    if (this.job.dpsMode === 'bestCast' || equipped.some(n => n.power && n.cast)) {
      let bestCast = null
      for (const row of skills) {
        if (row.repeatable && (!bestCast || row.value > bestCast.value)) bestCast = row
      }
      // 魔導銃の共有枠から1種類。連発があるときは詠唱を中断しない無詠唱攻撃に限る。
      // 詠唱の合間に使うときは、実際の間隔で比較する。
      function useInterval(row) {
        if (!waitForCast || !bestCast || !row.instant) return row.interval
        // 秒やミリ秒に丸めると、同時に終わる詠唱と再使用待ちが1回分ずれる。
        const cycles = row.interval / bestCast.interval
        const nearest = Math.round(cycles)
        if (nearest > 0 && Math.abs(cycles - nearest) <= Number.EPSILON * cycles * 4) return row.interval
        return SkillTree.castSeconds(bestCast.baseCast, castSpeed, Math.ceil(cycles))
      }
      let sharedGun = null
      const contribution = row => row.value * (row.interval / useInterval(row))
      for (const row of skills) {
        if (!row.sharedGun || (bestCast && !row.instant)) continue
        if (!sharedGun || contribution(row) > contribution(sharedGun)) sharedGun = row
      }
      const instants = skills.filter(row => row.instant && (!row.sharedGun || row === sharedGun))
      let instantTotal = 0
      for (const row of instants) {
        row.useInterval = useInterval(row)
        row.contribution = contribution(row)
        instantTotal += row.contribution
      }
      // 連発がない場合、詠唱と再使用待ちがある継承技は最も高い1つを使う。
      // 魔導銃は同じ共有枠にある別の銃と重複させない。
      let sharedCast = sharedGun && !sharedGun.instant ? sharedGun : null
      let fallback = null
      if (!bestCast) {
        for (const row of skills) {
          if (!row.node.source || row.instant || row.sharedGun || row.value <= (sharedCast?.value || 0)) continue
          if (!fallback || row.value > fallback.value) fallback = row
        }
        if (fallback && sharedCast) {
          sharedCast = null
          sharedGun = null
        }
      }
      const primary = bestCast || sharedCast || fallback
      if (primary) primary.contribution = primary.value
      // マジックナイトの任意詠唱は連発のないときだけ足す。
      let castTotal = primary?.value || 0
      if (this.job.optionalCasts && includeCasts && !primary) {
        for (const row of skills.filter(r => !r.instant && !r.node.source)) {
          row.contribution = row.value
          castTotal += row.value
        }
      }
      return { ...report, bestCast, sharedGun, sharedCast, fallback, instants, instantTotal, castTotal, skillTotal:castTotal + instantTotal }
    }
    if (this.job.optionalCasts) {
      // 連発魔法がない職業。詠唱してから再使用待ちに入る攻撃は時間をずらして使う。
      const instantTotal = skills.filter(r => r.instant).reduce((sum,r) => sum + r.value,0)
      const castTotal = skills.filter(r => !r.instant).reduce((sum,r) => sum + r.value,0)
      for (const row of skills) if (row.instant || includeCasts) row.contribution = row.value
      return {...report, instantTotal, castTotal, skillTotal:instantTotal + (includeCasts ? castTotal : 0)}
    }
    const skillTotal = skills.reduce((sum, row) => sum + row.value, 0)
    for (const row of skills) row.contribution = row.value
    return { ...report, skillTotal }
  }

  // 複合攻撃や黒龍の隠密追撃も、各成分ごとに強化をかける。
  static perSecond(detail, factor = 1, magicFactor = 1, defenseFactor = 1) {
    const { power, interval, magicPower, defensePower = 0 } = detail
    if (!power || !interval) return 0
    if (detail.defenseBased) return power / interval * defenseFactor
    return (power - magicPower - defensePower) / interval * factor +
      magicPower / interval * magicFactor + defensePower / interval * defenseFactor
  }

  static castSeconds(base, speed, times = 1) {
    // 基本値をミリ秒でまとめ、速度補正後の詠唱時間は丸めない。
    return (base * 1000 * times) * 50 / ((speed - 50) * 1000)
  }

  // 画面のプレビューでも、継承元に関係なく使用する職業の最終ステータスを使う。
  details(node, level) {
    return SkillTree.details(node, level, this.lowHp, this.maxHits, this.stealthSkills.includes(node.id), this)
  }

  static details(node, level, lowHp = false, maxHits = false, stealth = false, {castSpeed = 100, cooldownSpeed = 100} = {}) {
    if (!Number.isInteger(level) || level < 1 || level > node.max) throw new RangeError('レベル範囲外')
    const index = level - 1, final = level === node.max
    const at = v => Array.isArray(v) ? v[index] : v
    const effect = final && node.finalEffect ? node.finalEffect : node.effect
    const type = final && node.finalType ? node.finalType : node.type
    const extra = maxHits && at(node.extra)
    const basePower = extra?.power || at(node.power)
    const baseHits = extra?.hits || at(node.hits) || 1
    // 追撃の威力が明記されていない連撃だけ、本体と同じ1撃分で試算。
    const bonusHits = final && (node.stealthHits?.[maxHits ? 1 : 0] || node.lowHpBonusHits)
    const ambush = (final && node.finalAmbush) || node.ambush
    const groups = ambush ? [{perHit:ambush,hits:1}]
      : bonusHits ? [{perHit:node.stealthPower ?? basePower / baseHits,hits:bonusHits}]
      : final && node.lowHpExtra
    const followUp = groups ? {
      active:ambush || node.stealthHits ? stealth : lowHp,
      hits:groups.reduce((sum, g) => sum + g.hits, 0),
      power:groups.reduce((sum, g) => sum + g.perHit * g.hits, 0)
    } : null
    const hits = baseHits + (followUp?.active ? followUp.hits : 0)
    const power = followUp?.active ? basePower + followUp.power : basePower
    // 影斬りの毒は確率発動のため、直接攻撃とは別に全回発生時の参考値を出す。
    const poison = at(node.poison)
    const baseCast = type === 'パッシブ' ? 0 : at(node.cast) || 0
    const baseCooldown = at(node.cooldown) || 0
    const cast = SkillTree.castSeconds(baseCast, castSpeed)
    // クールダウン速度は仮式。詠唱と再使用を別々に補正してから足す。
    const cooldown = cooldownSpeed === 100 ? baseCooldown : baseCooldown * 100 / cooldownSpeed
    const baseInterval = baseCast + baseCooldown
    const interval = cast + cooldown
    return {
      name: final && node.finalName ? node.finalName : node.name,
      type, level, power, magicPower:node.magical ? basePower : at(node.magicPower) || 0, followUp,
      poison:poison && { ...poison, power:poison.perHit * poison.hits, magicPower:poison.perHit * poison.hits },
      hits, mp: at(node.mp), hpCostPercent:at(node.hpCostPercent), defensePower:at(node.defensePower) || 0, defenseBased:final && !!node.finalDefense,
      threat:at(node.threat), counterPower:at(node.counterPower),
      recovery: at(node.recovery), recoveryTicks: at(node.recoveryTicks) || 1,
      baseCast, baseCooldown, baseInterval, cast, strength: at(node.strength), cooldown, interval, delayed:at(node.delayed), delayedHits:at(node.delayedHits) || 1,
      repeatable:power > 0 && cast > 0 && cooldown === 0,
      instant:power > 0 && cast === 0 && cooldown > 0,
      dps: power && interval ? (power / interval).toFixed(1) : null,
      effect: (typeof effect === 'function' ? effect(index) : effect) +
        (ambush ? '隠密時は威力' + ambush + 'の闇属性物理追撃が1回入ります。' : '') +
        (node.stealthDrain ? '隠密時は与えたダメージの' + node.stealthDrain + '%分のHPを追加で回復します。' : ''),
      extraRecovery:stealth && node.stealthDrain ? node.stealthDrain : 0
    }
  }
}

if (typeof module !== 'undefined') module.exports = SkillTree
