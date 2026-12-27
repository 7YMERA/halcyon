var TransitionManager=pc.createScript("transitionManager");

TransitionManager.attributes.add("defaultDuration", {
  type:"number",default:.7
}),TransitionManager.attributes.add("defaultColor", {
  type:"string",default:"#000000"
}),TransitionManager.prototype.initialize=function() {
  this._overlay=this._createOverlay(),this._library= {
    
  },this._registerBuiltins(),EventBus.on("transition:play",this._play.bind(this)),EventBus.on("transition:register",function(t) {
    this._library[t.name]=t.fn
  }
  .bind(this))
},TransitionManager.prototype._createOverlay=function() {
  var t=document.createElement("div");
  return t.id="transition-overlay",Object.assign(t.style, {
    position:"fixed",inset:"0",background:this.defaultColor,opacity:"0",pointerEvents:"none",zIndex:"9998",transformOrigin:"bottom center"
  }),document.body.appendChild(t),t
},TransitionManager.prototype._registerBuiltins=function() {
  var t=this;
  this._library["fade-out"]=function(e) {
    var n=e.duration||t.defaultDuration;
    gsap.to(t._overlay, {
      opacity:1,duration:n,ease:e.ease||"power2.inOut",onComplete:function() {
        e.onComplete&&e.onComplete()
      }
    })
  },this._library["fade-in"]=function(e) {
    var n=e.duration||t.defaultDuration;
    gsap.to(t._overlay, {
      opacity:0,duration:n,ease:e.ease||"power2.inOut",onComplete:function() {
        e.onComplete&&e.onComplete()
      }
    })
  },this._library["wipe-up"]=function(e) {
    var n=e.duration||t.defaultDuration;
    gsap.fromTo(t._overlay, {
      scaleY:0,opacity:1,transformOrigin:"bottom center"
    }, {
      scaleY:1,duration:n,ease:e.ease||"expo.inOut",onComplete:function() {
        e.onComplete&&e.onComplete()
      }
    })
  },this._library["wipe-down"]=function(e) {
    var n=e.duration||t.defaultDuration;
    gsap.fromTo(t._overlay, {
      scaleY:1,opacity:1,transformOrigin:"bottom center"
    }, {
      scaleY:0,duration:n,ease:e.ease||"expo.inOut",onComplete:function() {
        e.onComplete&&e.onComplete()
      }
    })
  },this._library.slice=function(e) {
    var n=.5*(e.duration||t.defaultDuration);
    t._library["wipe-up"]( {
      duration:n,ease:e.ease||"expo.in",onComplete:function() {
        e.onMidpoint&&e.onMidpoint(),t._library["wipe-down"]( {
          duration:n,ease:"expo.out",onComplete:e.onComplete
        })
      }
    })
  }
},TransitionManager.prototype._play=function(t) {
  var e=this._library[t.type];
  if(!e)return console.warn("[TransitionManager] Unknown type:",t.type),void(t.onComplete&&t.onComplete());
  t.color&&(this._overlay.style.background=t.color),e(t)
};
