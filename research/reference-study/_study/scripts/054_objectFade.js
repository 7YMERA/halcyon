var ObjectFade=pc.createScript("objectFade");

ObjectFade.attributes.add("startProgress", {
  type:"number",default:.28,min:0,max:1,precision:4,title:"Start (invisible before this)",description:"Set Start AND End to 0 for a fade-out-only object (visible from boot)."
}),ObjectFade.attributes.add("endProgress", {
  type:"number",default:.34,min:0,max:1,precision:4,title:"End (fully opaque after this)"
}),ObjectFade.attributes.add("fadeOutStart", {
  type:"number",default:1,min:0,max:1,precision:4,title:"Fade-Out Start (starts leaving here)",description:"1 = never fades out."
}),ObjectFade.attributes.add("fadeOutEnd", {
  type:"number",default:1,min:0,max:1,precision:4,title:"Fade-Out End (fully gone after this)"
}),ObjectFade.attributes.add("maxOpacity", {
  type:"number",default:1,min:0,max:1,precision:3,title:'Max Opacity (the "100%" the fade reaches)'
}),ObjectFade.attributes.add("ease", {
  type:"boolean",default:!0,title:"Ease the fade (smoothstep instead of linear)"
}),ObjectFade.prototype.initialize=function() {
  var t=this.entity.findComponents("render"),e=this.entity.findComponents("model");
  e&&e.length&&(t=t.concat(e)),this._slots=[],this._clones=[],this._showing="original",this._lastO=-1,this._shadowComps=[];
  var s= {
    
  };
  t.forEach((function(t) {
    "boolean"==typeof t.castShadows&&this._shadowComps.push( {
      comp:t,castShadows:t.castShadows
    }),t.meshInstances.forEach((function(t) {
      var e=t.material;if(e) {
        var i=s[e.id];i||((i=e.clone()).name=e.name+"_objectFade",i.blendType=pc.BLEND_NORMAL,i.depthWrite=!0,i.update(),s[e.id]=i,this._clones.push(i)),this._slots.push( {
          mi:t,original:e,clone:i
        })
      }
    }),this)
  }),this),this._slots.length?(this._handler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._handler),this._onProgress(0)):console.warn('[objectFade] Found NO mesh instances under "'+this.entity.name+'" — nothing to fade. Is the script on the mesh (or its container root)?')
},ObjectFade.prototype._ramp=function(t,e,s) {
  return s<=e?t>=s?1:0:pc.math.clamp((t-e)/(s-e),0,1)
},ObjectFade.prototype._onProgress=function(t) {
  if(this._slots&&this._slots.length) {
    var e=this._ramp(t,this.startProgress,this.endProgress),s=this.fadeOutStart>=1?1:1-this._ramp(t,this.fadeOutStart,this.fadeOutEnd);
    if(e>=1&&s>=1)this._assign("original");
    else {
      var i=Math.min(e,s);
      this.ease&&(i=i*i*(3-2*i)),this._assign("clone"),this._setOpacity(i*this.maxOpacity)
    }
  }
},ObjectFade.prototype._setOpacity=function(t) {
  if(t!==this._lastO) {
    this._lastO=t;
    for(var e=0;e<this._clones.length;e++) {
      var s=this._clones[e];
      s.opacity=t,s.update()
    }
  }
},ObjectFade.prototype._assign=function(t) {
  if(this._showing!==t) {
    for(var e="clone"===t,s=0;s<this._slots.length;s++) {
      var i=this._slots[s];
      i.mi.material=e?i.clone:i.original
    }
    for(var a=0;a<this._shadowComps.length;a++)this._shadowComps[a].comp.castShadows=!e&&this._shadowComps[a].castShadows;
    this._showing=t
  }
},ObjectFade.prototype.destroy=function() {
  this._handler&&EventBus.off("scroll:progress",this._handler),this._slots&&this._assign("original")
};
