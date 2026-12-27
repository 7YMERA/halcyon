var CardHover=pc.createScript("cardHover");

CardHover.attributes.add("uiCamera", {
  type:"entity",title:"UI Camera",description:"The camera that captures the deck (the one with screenRenderTarget.js). Required for picking."
}),CardHover.attributes.add("hoverStart", {
  type:"number",default:.57,min:0,max:1,precision:4,title:"Hover Start (progress)",description:"Enable hover only from this scroll progress — the start of the full-screen SceneUI hold."
}),CardHover.attributes.add("hoverEnd", {
  type:"number",default:.72,min:0,max:1,precision:4,title:"Hover End (progress)",description:"Disable hover past this progress (the monitor stops being full-screen / the deck leaves)."
}),CardHover.prototype.initialize=function() {
  this._mx=0,this._my=0,this._hasMouse=!1,this._progress=0,this._current=null,this._origin=new pc.Vec3,this._far=new pc.Vec3,this._dir=new pc.Vec3,this._min=new pc.Vec3,this._max=new pc.Vec3,this._hit=new pc.Vec3,this._canvas=this.app.graphicsDevice.canvas,this._onMove=function(e) {
    var t=this._canvas.getBoundingClientRect();
    this._mx=e.clientX-t.left,this._my=e.clientY-t.top,this._hasMouse=this._mx>=0&&this._my>=0&&this._mx<=t.width&&this._my<=t.height
  }
  .bind(this),window.addEventListener("mousemove",this._onMove,!0),"undefined"!=typeof EventBus&&EventBus.on&&(this._onProgress=function(e) {
    this._progress=e
  }
  .bind(this),EventBus.on("scroll:progress",this._onProgress)),this.on("destroy",this._destroy,this)
},CardHover.prototype.update=function() {
  var e=this.uiCamera&&this.uiCamera.camera;
  e&&e.enabled&&this._hasMouse&&this._progress>=this.hoverStart&&this._progress<=this.hoverEnd?this._pick(e):this._clear()
},CardHover.prototype._pick=function(e) {
  var t=this.uiCamera;
  this._origin.copy(t.getPosition()),e.screenToWorld(this._mx,this._my,e.farClip,this._far),this._dir.copy(this._far).sub(this._origin).normalize();
  for(var r=("undefined"!=typeof CardSystem&&CardSystem.instance&&CardSystem.instance.entity?CardSystem.instance.entity:this.entity).children,i=null,s=1/0,n=0;n<r.length;n++) {
    var o=r[n];
    if(o.enabled) {
      var a=o.script&&o.script.CardDesign;
      if(a) {
        var h=o.render||o.model;
        if(h&&h.meshInstances)for(var c=0;c<h.meshInstances.length;c++) {
          var d=h.meshInstances[c].aabb,_=d.center,p=d.halfExtents;
          this._min.set(_.x-p.x,_.y-p.y,_.z-p.z-.02),this._max.set(_.x+p.x,_.y+p.y,_.z+p.z+.02);
          var v=this._rayAabb(this._origin,this._dir,this._min,this._max);
          v>=0&&v<s&&(s=v,i=a)
        }
      }
    }
  }
  i&&(this._hit.copy(this._dir).mulScalar(s).add(this._origin),i.setHoverPoint(this._hit)),i!==this._current&&(this._current&&this._current.setHovered(!1),i&&i.setHovered(!0),this._current=i)
},CardHover.prototype._rayAabb=function(e,t,r,i) {
  for(var s=-1/0,n=1/0,o=["x","y","z"],a=0;a<3;a++) {
    var h=o[a];
    if(Math.abs(t[h])<1e-8) {
      if(e[h]<r[h]||e[h]>i[h])return-1
    }
    else {
      var c=1/t[h],d=(r[h]-e[h])*c,_=(i[h]-e[h])*c;
      if(d>_) {
        var p=d;
        d=_,_=p
      }
      if(d>s&&(s=d),_<n&&(n=_),s>n)return-1
    }
  }
  return s>=0?s:n>=0?n:-1
},CardHover.prototype._clear=function() {
  this._current&&(this._current.setHovered(!1),this._current=null)
},CardHover.prototype._destroy=function() {
  this._onMove&&window.removeEventListener("mousemove",this._onMove,!0),this._onProgress&&"undefined"!=typeof EventBus&&EventBus.off&&EventBus.off("scroll:progress",this._onProgress),this._clear()
};
