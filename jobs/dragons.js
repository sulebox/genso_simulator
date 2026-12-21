// 竜職の共通マス。攻撃の power は1回の発動で敵1体に当たる全段の合計。
const dragonSkills = (() => {
  const art = {
    最大HP:['assets/cleric-stats.svg',1],精神:['assets/cleric-stats.svg',2],
    最大MP:['assets/wizard-stats.svg',0],知力:['assets/wizard-stats.svg',1],
    攻撃力:['assets/skills-ink.svg',12],速さ:['assets/skills-ink.svg',13],器用:['assets/monk-ink.svg',12]
  }
  function stat(id, parent, x, y, key, amount = 40, inherited = false, estimated = false) {
    const [atlas,icon] = inherited ? ['assets/skills-ink.svg',14] : art[key]
    return {id,parent,x,y,atlas,icon,max:1,stat:key,amount,inherited,estimated,type:'パッシブ',
      name:(inherited ? '[継承]' : '') + key.replace('最大','') + '+' + amount,
      effect:key + 'が' + amount + '上がります。' + (inherited ? '転職後も効果が続きます。' : 'この職業の間は常に有効です。') +
        (estimated ? '「骨までしゃぶって」の報酬値は、他職の同じ能力を参考にした仮の値です。' : '')}
  }
  function mixed(physical, magic, magicHits = 1) {
    const magicPower = magic.map(p => p * magicHits)
    return {type:'物理・魔法攻撃', magicPower, magicHits, power:physical.map((p,i) => p + magicPower[i]),
      hits:magic.map(p => p ? 1 + magicHits : 1)}
  }
  function tree(options, skills) {
    return {dragon:true,minWidth:950,minHeight:755,minNarrowWidth:450,narrowRatio:1.68,
      ...options,root:{id:'root',icon:15,name:options.name,x:options.center[0],y:options.center[1]},
      nodes:skills.map(n => ({max:5,cast:0,cooldown:0,...n}))}
  }
  return {stat, mixed, tree}
})()
if (typeof module !== 'undefined') module.exports = dragonSkills
