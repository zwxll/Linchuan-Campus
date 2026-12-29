// Positive offsets put the backing behind coplanar finishes. A small slope
// offset also separates long triangles viewed obliquely along stairs and walls.
const layers = new Map([
 ['白模 · 主体','灰白幕墙'],
 ['陶砖','食堂暖陶砖','浅灰 · 暂估体块'],
 ['教室内墙','楼梯间陶砖隔墙','若士楼白框'],
 ['走廊内墙','若士楼地砖','教室地砖','方格吊顶','柱脚瓷砖','阶梯讲台木','礼堂窗框','铺装'],
 ['米白石材','若士楼红梯','食堂红台阶','礼堂天蓝顶'],
 ['教室门木','楼梯侧帮','屋顶石板','深灰金属'],
 ['梯间墙裙','楼梯踢面','北场白线']
].flatMap((names,i)=>names.map(name=>[name,i-3])))

export function applyFinishDepth(material){
 const layer=layers.get(material.name)
 if(!layer)return
 material.polygonOffset=true
 material.polygonOffsetUnits=-3*layer
 material.polygonOffsetFactor=-.12*layer
}
