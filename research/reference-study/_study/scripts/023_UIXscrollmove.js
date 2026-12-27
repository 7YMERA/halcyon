var UIXscrollmove=pc.createScript("UIXscrollmove");

UIXscrollmove.attributes.add("startX", {
  type:"number",default:3,title:"Start X (local)"
}),UIXscrollmove.attributes.add("endX", {
  type:"number",default:-9,title:"End X (local)"
}),UIXscrollmove.attributes.add("startProgress", {
  type:"number",default:.58,min:0,max:1,precision:4,title:"Progress at start (after SceneChip shrink)"
}),UIXscrollmove.attributes.add("endProgress", {
  type:"number",default:.66,min:0,max:1,precision:4,title:"Progress at end (camera hold must match)"
}),UIXscrollmove.attributes.add("hideAfterEnd", {
  type:"boolean",default:!1,title:"Hide entity after animation ends"
}),UIXscrollmove.attributes.add("useCardSystem", {
  type:"boolean",default:!1,title:"Use Card System pitch",description:"Travel = scrollSteps × CardSystem.P (responsive). Falls back to End X if CardSystem is not ready."
}),UIXscrollmove.attributes.add("startPitches", {
  type:"number",default:3,min:0,precision:2,title:"Start offset (card pitches)",description:"Where the group's FIRST card begins, in pitches to the RIGHT of the deck centre. 1 = adjacent to card #0 (no slide-in, just the normal gap). Higher = starts further off-screen and slides in. The initial EDGE gap between card #0 and card #1 = startPitches·P − W. Keep ≥ 1 so card #0 stays centred at rest."
}),UIXscrollmove.attributes.add("endPitches", {
  type:"number",default:0,min:0,precision:2,title:"End offset (card pitches, 0 = auto)",description:"Where the group's FIRST card ends, in pitches to the LEFT of the deck centre. 0 = AUTO: the group's LAST card finishes exactly centred (derived from the number of cards in the group). Set a value only to override that."
}),UIXscrollmove.prototype.initialize=function() {
  var t=this.entity.getLocalPosition();
  this._baseY=t.y,this._baseZ=t.z,this._tmpPos=new pc.Vec3,this._lastP=0,this._handler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._handler),this._layoutHandler=function() {
    this._onProgress(this._lastP)
  }
  .bind(this),EventBus.on("card:layout",this._layoutHandler),this._onProgress(0)
},UIXscrollmove.prototype._cs=function() {
  return this.useCardSystem&&"undefined"!=typeof CardSystem&&CardSystem.instance?CardSystem.instance:null
},UIXscrollmove.prototype._startX=function() {
  var t=this._cs();
  return t?t.centerX+this.startPitches*t.P:this.startX
},UIXscrollmove.prototype._endX=function() {
  var t=this._cs();
  if(!t)return this.endX;
  var e=this.endPitches>0?this.endPitches:Math.max(0,this.entity.children.length-1);
  return t.centerX-e*t.P
},UIXscrollmove.prototype._onProgress=function(t) {
  this._lastP=t;
  var e=this.endProgress-this.startProgress,s=e>0?(t-this.startProgress)/e:0;
  s=pc.math.clamp(s,0,1);
  var r=this._startX(),i=r+(this._endX()-r)*s;
  if(this._tmpPos.set(i,this._baseY,this._baseZ),this.entity.setLocalPosition(this._tmpPos),this.hideAfterEnd) {
    var a=t<this.endProgress;
    this.entity.enabled!==a&&(this.entity.enabled=a)
  }
},UIXscrollmove.prototype.destroy=function() {
  EventBus.off("scroll:progress",this._handler),this._layoutHandler&&EventBus.off("card:layout",this._layoutHandler)
};
