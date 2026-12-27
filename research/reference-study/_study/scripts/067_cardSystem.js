var CardSystem=pc.createScript("cardSystem");

CardSystem.attributes.add("uiCamera", {
  type:"entity",title:"UI Camera",description:"The perspective camera that captures the deck (the one with screenRenderTarget.js). Required — its FOV + distance to the deck set the world scale."
}),CardSystem.attributes.add("cardAspect", {
  type:"number",default:1.7778,min:.1,precision:4,title:"Card Aspect (W ÷ H)",description:"Locked card shape as width÷height. 16:9 = 1.7778. Height is derived from the responsive width."
}),CardSystem.attributes.add("cardCount", {
  type:"number",default:5,min:1,precision:0,title:"Card Count (incl. SceneChip #0)",description:"Total slots in the deck, counting the SceneChip card as #0. Consumers use this for centring and the scroll extent."
}),CardSystem.attributes.add("mobileMaxCss", {
  type:"number",default:640,min:1,precision:0,title:"Mobile breakpoint (css px)",description:"Canvas CSS width at/below which the Mobile width fraction & gap apply."
}),CardSystem.attributes.add("tabletMaxCss", {
  type:"number",default:1024,min:1,precision:0,title:"Tablet breakpoint (css px)",description:"Canvas CSS width at/below which the Tablet width fraction applies (above Mobile)."
}),CardSystem.attributes.add("widthFracMobile", {
  type:"number",default:.85,min:.05,max:1,precision:3,title:"Card width — Mobile (vw)",description:"Card width as a fraction of viewport width on phones. 0.85 leaves a peek of the neighbouring cards."
}),CardSystem.attributes.add("widthFracTablet", {
  type:"number",default:.7,min:.05,max:1,precision:3,title:"Card width — Tablet (vw)"
}),CardSystem.attributes.add("widthFracDesktop", {
  type:"number",default:.32,min:.05,max:1,precision:3,title:"Card width — Desktop (vw)",description:"Desktop width as a fraction of viewport width, capped by the max below (i.e. min(cap, vw))."
}),CardSystem.attributes.add("desktopMaxCss", {
  type:"number",default:520,min:1,precision:0,title:"Card width — Desktop cap (css px)",description:"Upper bound on desktop card width in CSS px, so the card never gets huge on wide monitors (min(this, vw))."
}),CardSystem.attributes.add("gapMobilePx", {
  type:"number",default:16,min:0,precision:1,title:"Gap — Mobile (css px)",description:"Constant pixel gap between cards on phones. Converted to world units per screen so it stays a fixed on-screen distance."
}),CardSystem.attributes.add("gapDesktopPx", {
  type:"number",default:24,min:0,precision:1,title:"Gap — Tablet/Desktop (css px)"
}),CardSystem.attributes.add("autoPosition", {
  type:"boolean",default:!0,title:"Auto-position children on X",description:"Set each direct child card's local X to i·P (Y/Z preserved) on init and every resize. Turn off to place cards yourself and only consume the metrics."
}),CardSystem.attributes.add("sizeCards", {
  type:"boolean",default:!0,title:"Size children to W × H",description:"Scale each direct child card to the responsive card width W and height H, so the whole deck (and the SceneChip card) reads as one size. Off = position only; you apply sizing yourself from the card:layout event."
}),CardSystem.attributes.add("cardWidthAxis", {
  type:"number",default:0,enum:[ {
    X:0
  }, {
    Y:1
  }, {
    Z:2
  }],title:"Card width axis (local)",description:"Which LOCAL axis of each card is its width. Standard PlayCanvas plane (lies in XZ) → X."
}),CardSystem.attributes.add("cardHeightAxis", {
  type:"number",default:2,enum:[ {
    X:0
  }, {
    Y:1
  }, {
    Z:2
  }],title:"Card height axis (local)",description:"Which LOCAL axis is height. Standard PlayCanvas plane (XZ) → Z. A camera-facing plane (XY) → Y. Must match how your card meshes are built."
}),CardSystem.attributes.add("debug", {
  type:"boolean",default:!1,title:"Debug (console)"
}),CardSystem.prototype.initialize=function() {
  CardSystem.instance=this,this.W=1,this.H=1,this.G=0,this.P=1,this.worldPerPx=1,this.wFrac=.5,this.hFrac=.5,this.centerX=0,this._tmp=new pc.Vec3,this._tmpC=new pc.Vec3,this._invPar=new pc.Mat4,this._recompute(),this._onResize=this._recompute.bind(this),this.app.graphicsDevice.on("resizecanvas",this._onResize),this._settleFrames=2,this.on("attr",this._recompute,this),this.on("destroy",(function() {
    this.app.graphicsDevice.off("resizecanvas",this._onResize),CardSystem.instance===this&&(CardSystem.instance=null)
  }),this)
},CardSystem.prototype.update=function() {
  this._settleFrames>0&&(this._settleFrames--,this._recompute())
},CardSystem.prototype._recompute=function() {
  var t=this.uiCamera&&this.uiCamera.camera;
  if(t) {
    var e=this.app.graphicsDevice.canvas,i=e.getBoundingClientRect?e.getBoundingClientRect():null,s=i&&i.width||e.clientWidth||e.width,a=i&&i.height||e.clientHeight||e.height,r=s/a,d=this.uiCamera.getPosition(),o=this.uiCamera.forward;
    this._tmp.copy(this.entity.getPosition()).sub(d);
    var n,h,c,l,p=Math.max(.001,Math.abs(this._tmp.dot(o))),m=t.fov*pc.math.DEG_TO_RAD;
    t.horizontalFov?n=(h=2*p*Math.tan(.5*m))/r:h=(n=2*p*Math.tan(.5*m))*r,this.worldPerPx=h/s,s<=this.mobileMaxCss?(c=this.widthFracMobile,l=this.gapMobilePx):s<=this.tabletMaxCss?(c=this.widthFracTablet,l=this.gapDesktopPx):(c=this.widthFracDesktop,l=this.gapDesktopPx);
    var u=c*h;
    s>this.tabletMaxCss&&(u=Math.min(u,this.desktopMaxCss*this.worldPerPx)),this.W=u,this.H=u/this.cardAspect,this.G=l*this.worldPerPx,this.P=this.W+this.G,this.wFrac=this.W/h,this.hFrac=this.H/n,this._tmpC.set(d.x,d.y,this.entity.getPosition().z);
    var y=this.entity.parent;
    y&&y.getWorldTransform&&(this._invPar.copy(y.getWorldTransform()).invert(),this._invPar.transformPoint(this._tmpC,this._tmpC)),this.centerX=this._tmpC.x,this.autoPosition&&this._layoutChildren();
    var C= {
      W:this.W,H:this.H,G:this.G,P:this.P,worldPerPx:this.worldPerPx,wFrac:this.wFrac,hFrac:this.hFrac,centerX:this.centerX,count:this.cardCount
    };
    if("undefined"!=typeof EventBus&&EventBus.emit&&EventBus.emit("card:layout",C),this.debug) {
      var b="undefined"!=typeof window&&window.devicePixelRatio||1,w=this.G/this.worldPerPx;
      console.log("[cardSystem] css",s.toFixed(0)+"x"+a.toFixed(0),"· dpr",b,"· rect",i?i.width.toFixed(0)+"x"+i.height.toFixed(0):"n/a","· clientW",e.clientWidth,"· canvas.width",e.width,"· d",p.toFixed(2),"· W",this.W.toFixed(3),"· H",this.H.toFixed(3),"· P",this.P.toFixed(3),"· gap(csspx)",w.toFixed(1),"· gap(devpx)",(w*b).toFixed(0),"· wFrac",this.wFrac.toFixed(3),"· hFrac",this.hFrac.toFixed(3))
    }
  }
  else this.debug&&console.warn("[cardSystem] uiCamera not set / has no Camera component — cannot compute layout.")
},CardSystem.prototype.slot=function(t) {
  return t*this.P
},CardSystem.prototype._layoutChildren=function() {
  for(var t=this.entity.children,e=0;e<t.length;e++) {
    var i=t[e];
    if(i.setLocalPosition) {
      var s=i.getLocalPosition();
      i.setLocalPosition(this.slot(e),s.y,s.z),this.sizeCards&&this._sizeChild(i)
    }
  }
};

var AXIS=["x","y","z"];

CardSystem.prototype._sizeChild=function(t) {
  void 0===t._cardBase&&this._captureChildBase(t);
  var e=t._cardBase;
  if(e) {
    var i=AXIS[this.cardWidthAxis],s=AXIS[this.cardHeightAxis],a=t.getLocalScale().clone();
    a[i]=e.lsW*(this.W/e.w),a[s]=e.lsH*(this.H/e.h),t.setLocalScale(a)
  }
},CardSystem.prototype._captureChildBase=function(t) {
  var e=t.render||t.model;
  if(e&&e.meshInstances&&0!==e.meshInstances.length) {
    var i=AXIS[this.cardWidthAxis],s=AXIS[this.cardHeightAxis],a=t.getWorldTransform().getScale(new pc.Vec3),r=t.getLocalScale(),d=e.meshInstances[0].mesh&&e.meshInstances[0].mesh.aabb?e.meshInstances[0].mesh.aabb.halfExtents:null,o=d?Math.abs(2*d[i]):1,n=d?Math.abs(2*d[s]):1,h=Math.abs(o*a[i]),c=Math.abs(n*a[s]);
    t._cardBase=h>1e-5&&c>1e-5? {
      lsW:r[i],lsH:r[s],w:h,h:c
    }
    :null
  }
  else t._cardBase=null
};
