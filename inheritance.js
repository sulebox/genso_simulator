'use strict'

// 転職できる職業は最初に選んだ基本職で決まる。竜職は転職クエスト達成済みを想定。
const jobPaths = {
  thief:['monk','assassin'], fighter:['magicKnight','guardian'],
  wizard:['magicKnight','warlock'], cleric:['monk','bishop']
}
const dragonJobs = ['dragLancer','dragSaber','dragBuster']

// 職業別スキル表の選択継承（金色の鎖マーク）。能力マスの自動継承は別に扱う。
const selectable = {
  thief:['shadow','seal','sleep','snare','vital','gale'],
  fighter:['stance','taunt','valor','cleave','shield','counter','physique'],
  cleric:['selfHeal','angel','cure','groupHeal','mercy','bubble','silence'],
  wizard:['fire','thunder','frost','firebolt','thunderBlast','frostStrike','guidance'],
  monk:['fist','tiger','meditate','qigong'],
  assassin:['flash','wave','venom','helm','cloak'],
  bishop:['selfRecover','protection','holyArrow','divineArrow','cureSilence'],
  magicKnight:['fireArrow','thunderArrow','frostArrow','thrust','wave'],
  guardian:['charge','roar','heavy','cover','wall','focus'],
  warlock:['iceBreath','iceBlaze','thunder','drain','armor','sword'],
  dragLancer:['pole','groundCharge','overstrike'],
  dragSaber:['dance','thunderCut','flameCut'],
  dragBuster:['magiBreath','magiBlaze','ground','wind','mystic']
}

class Inheritance {
  static limit = 3
  constructor(jobs) {
    this.trees = new Map()
    this.skills = new Map()
    this.passives = []
    for (const job of jobs) {
      for (const node of job.nodes) {
        if (!node.inherited && !selectable[job.id]?.includes(node.id)) continue
        const skill = { ...node, id:job.id + ':' + node.id, source:job.id, sourceName:job.name,
          localId:node.id, atlas:node.atlas || job.atlas }
        if (node.inherited) this.passives.push(skill)
        else this.skills.set(skill.id, skill)
      }
    }
  }

  paths(id) {
    return Object.keys(jobPaths).filter(base => base === id || jobPaths[base].includes(id) || dragonJobs.includes(id))
  }

  sources(target, base = target.base) {
    if (!this.paths(target.job.id).includes(base)) return []
    return [base, ...jobPaths[base], ...dragonJobs].filter(id => id !== target.job.id && this.trees.has(id))
  }

  unlocked(n) { return !!this.trees.get(n.source)?.levels[n.localId] }

  automatic(target) {
    const sources = this.sources(target)
    return this.passives.filter(n => sources.includes(n.source) && this.unlocked(n))
  }

  valid(target, build) {
    const base = build.base ?? target.base, keys = build.links ?? []
    if (!this.paths(target.job.id).includes(base) || !Array.isArray(keys) ||
        keys.length > Inheritance.limit || new Set(keys).size !== keys.length) return false
    const sources = this.sources(target, base)
    const nodes = keys.map(id => this.skills.get(id))
    return nodes.every(n => n && sources.includes(n.source))
  }

  resolve(target, build, previewSaved = false) {
    if (!build.links?.length || !this.valid(target, build)) return []
    return build.links.map(key => this.skills.get(key)).filter(n => previewSaved || this.unlocked(n))
  }

  // 保存した構成を読むときに不足する継承元のマスを集める。既存のレベルには触れない。
  missing(target, build) {
    const plans = new Map()
    if (!this.valid(target, build)) return plans
    for (const n of this.resolve(target, build, true)) {
      if (this.unlocked(n)) continue
      const source = this.trees.get(n.source)
      const missing = plans.get(source) || new Set()
      for (const step of source.path(source.byId.get(n.localId))) {
        if (!source.level(step)) missing.add(step.id)
      }
      plans.set(source, missing)
    }
    return plans
  }

  load(target, build) {
    if (!target.valid(build)) return false
    for (const [source, missing] of this.missing(target, build)) {
      const plan = source.snapshot()
      for (const id of missing) plan.levels[id] = 1
      source.apply(plan)
    }
    return target.apply(build)
  }
}

if (typeof module !== 'undefined') module.exports = Inheritance
