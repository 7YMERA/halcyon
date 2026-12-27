var CardZeroFollow=pc.createScript("cardZeroFollow");

CardZeroFollow.attributes.add("cardsGroup", {
  type:"entity",title:"Cards Group (cards 1..N)",description:"The scrolling deck group this card locks onto once card #1 is one pitch away. Must share a parent with card #0."
}),CardZeroFollow.attributes.add("followPitches", {
  type:"number",default:1,min:0,precision:2,title:"Follow gap (pitches)",description:"How many card pitches card #1 sits ahead of card #0 at lock. 1 = one card+gap (card #1 is the group's first child). Change only if card #1 is not the group's first slot."
}),CardZeroFollow.attributes.add("sizeToDeck", {
  type:"boolean",default:!0,title:"Size to deck (W × H)",description:"Scale card #0 to the deck's responsive card size so it matches cards 1..N. Uses the same width/height axes as CardSystem."
}),CardZeroFollow.attributes.add("autoCenter", {
  type:"boolean",default:!1,title:"Auto-centre under UI camera",description:"Ignore the authored X and rest card #0 exactly on the deck's centre (the UICamera's central axis), so it can't be placed slightly off. On = the fix for a card that rests a few px off-centre. Assumes the UI camera looks straight down its forward axis."
});

var CZ_AXIS=["x","y","z"];

CardZeroFollow.prototype.initialize=function() {
  var t=this.entity.getLocalPosition();
  this._restX=t.x,this._baseY=t.y,this._baseZ=t.z,this._tmp=new pc.Vec3,this._base=void 0,this._lastW=-1
},CardZeroFollow.prototype.update=function() {
  var t="undefined"!=typeof CardSystem&&CardSystem.instance;
  if(t) {
    if(this.cardsGroup) {
      var e=this.autoCenter?this._deckCenterX(t):this._restX,s=this.cardsGroup.getLocalPosition().x-this.followPitches*t.P,a=Math.min(e,s);
      this._tmp.set(a,this._baseY,this._baseZ),this.entity.setLocalPosition(this._tmp)
    }
    this.sizeToDeck&&t.W!==this._lastW&&(this._applySize(t),this._lastW=t.W)
  }
},CardZeroFollow.prototype._deckCenterX=function(t) {
  return null!=t.centerX?t.centerX:this._restX
},CardZeroFollow.prototype._applySize=function(t) {
  if(void 0===this._base&&this._captureBase(t),this._base) {
    var e=CZ_AXIS[null!=t.cardWidthAxis?t.cardWidthAxis:0],s=CZ_AXIS[null!=t.cardHeightAxis?t.cardHeightAxis:2],a=this.entity.getLocalScale().clone();
    a[e]=this._base.lsW*(t.W/this._base.w),a[s]=this._base.lsH*(t.H/this._base.h),this.entity.setLocalScale(a)
  }
},CardZeroFollow.prototype._captureBase=function(t) {
  var e=this.entity.render||this.entity.model;
  if(e&&e.meshInstances&&0!==e.meshInstances.length) {
    var s=CZ_AXIS[null!=t.cardWidthAxis?t.cardWidthAxis:0],a=CZ_AXIS[null!=t.cardHeightAxis?t.cardHeightAxis:2],i=this.entity.getWorldTransform().getScale(new pc.Vec3),r=this.entity.getLocalScale(),o=e.meshInstances[0].mesh&&e.meshInstances[0].mesh.aabb?e.meshInstances[0].mesh.aabb.halfExtents:null,c=o?Math.abs(2*o[s]):1,l=o?Math.abs(2*o[a]):1,h=Math.abs(c*i[s]),n=Math.abs(l*i[a]);
    this._base=h>1e-5&&n>1e-5? {
      lsW:r[s],lsH:r[a],w:h,h:n
    }
    :null
  }
  else this._base=null
};
