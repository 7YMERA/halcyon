var MapHud=pc.createScript("mapHud");

MapHud.attributes.add("holeMarginX", {
  type:"number",default:195,min:0,max:800,title:"Hole Side Margin (px)",description:"Gap from each screen side to the hole, BEFORE clamping. The hole width = viewport − 2×this, clamped to the min/max below."
}),MapHud.attributes.add("holeMarginY", {
  type:"number",default:337,min:0,max:800,title:"Hole Top/Bottom Margin (px)",description:"Gap from the top & bottom to the hole, BEFORE clamping."
}),MapHud.attributes.add("holeMinW", {
  type:"number",default:700,min:100,max:4e3,title:"Hole Min Width (px)"
}),MapHud.attributes.add("holeMaxW", {
  type:"number",default:1480,min:100,max:4e3,title:"Hole Max Width (px)"
}),MapHud.attributes.add("holeMinH", {
  type:"number",default:360,min:100,max:4e3,title:"Hole Min Height (px)"
}),MapHud.attributes.add("holeMaxH", {
  type:"number",default:700,min:100,max:4e3,title:"Hole Max Height (px)"
}),MapHud.attributes.add("chamferX", {
  type:"number",default:54.2,min:0,max:200,title:"Chamfer Width (px)"
}),MapHud.attributes.add("chamferY", {
  type:"number",default:31.7,min:0,max:200,title:"Chamfer Height (px)"
}),MapHud.attributes.add("refViewportW", {
  type:"number",default:1200,min:400,max:3e3,title:"Full-Size Min Width (px)",description:"Viewport width at/above which the HUD renders at 1:1. Narrower windows scale the whole HUD down proportionally so nothing overflows."
}),MapHud.attributes.add("refViewportH", {
  type:"number",default:780,min:300,max:2e3,title:"Full-Size Min Height (px)",description:"Viewport height at/above which the HUD renders at 1:1. Shorter windows scale the HUD down."
}),MapHud.attributes.add("minScale", {
  type:"number",default:.5,min:.2,max:1,precision:2,title:"Min HUD Scale",description:"The HUD never shrinks below this fraction of full size, however small the window."
}),MapHud.attributes.add("cornerMarginX", {
  type:"number",default:120,min:0,max:600,title:"Corner Cross Inset X (px)",description:"How far the corner registration crosses sit in from the left/right screen edges."
}),MapHud.attributes.add("cornerMarginY", {
  type:"number",default:120,min:0,max:600,title:"Corner Cross Inset Y (px)",description:"How far the corner crosses sit in from the top/bottom screen edges."
}),MapHud.attributes.add("lineColor", {
  type:"rgb",default:[1,1,1],title:"HUD Line / Block Colour"
}),MapHud.attributes.add("bgColor", {
  type:"rgb",default:[.004,.004,.004],title:"Backdrop Colour"
}),MapHud.attributes.add("bgOpacity", {
  type:"number",default:.35,min:0,max:1,title:"Backdrop Opacity"
}),MapHud.attributes.add("triggerProgress", {
  type:"number",default:.21,min:0,max:1,precision:4,title:"Reveal At (progress)",description:"Scroll progress at which the HUD fades in (match the text). Set both reveal/fade-out to keep it up for the whole map view."
}),MapHud.attributes.add("endProgress", {
  type:"number",default:.27,min:0,max:1,precision:4,title:"Fade Out After (progress)"
}),MapHud.attributes.add("fade", {
  type:"number",default:.015,min:1e-4,precision:4,title:"Fade Length (progress units)"
}),MapHud.attributes.add("activate", {
  type:"boolean",default:!0,title:"Activation Animation",description:'Play a one-shot "powering-on" animation when the HUD first appears (the target opens and the corner ticks blink in) instead of a plain fade. Replays each time it re-enters.'
}),MapHud.attributes.add("openDuration", {
  type:"number",default:.55,min:.05,max:3,precision:3,title:"Target Open Time (s)",description:"How long the hole + side line-work take to spread from contracted to full size."
}),MapHud.attributes.add("openScale", {
  type:"number",default:.82,min:.3,max:1,title:"Target Start Size",description:"How contracted the hole starts (fraction of full). 1 = no opening move; lower = the target opens from further in."
}),MapHud.attributes.add("blinkCount", {
  type:"number",default:2,min:1,max:6,precision:0,title:"Corner Tick Blinks",description:"How many times the 4 corner registration crosses blink as they switch on."
}),MapHud.attributes.add("blinkInterval", {
  type:"number",default:.12,min:.03,max:.5,precision:3,title:"Corner Blink Interval (s)",description:"On/off period of each corner-tick blink."
}),MapHud.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity",description:"Camera used to make the HUD stick to the map. With it, the HUD follows the map's on-screen movement and scrolls away with the scene instead of staying fixed under the next scene. Without it, the HUD stays fixed to the viewport."
}),MapHud.attributes.add("trackTarget", {
  type:"entity",title:"Track Target (the map)",description:"Entity the HUD sticks to (the map plane). Defaults to this entity."
}),MapHud.SVG_NS="http://www.w3.org/2000/svg",MapHud.prototype._groupDefs=function() {
  this.lineColor;
  return[ {
    role:"hole",anchor:[194.5,336.7],at:function(t) {
      return[t.L,t.T]
    },els:[ {
      t:"polyline",a: {
        points:"195.5,422.3 195.5,368.4 249.7,336.7","stroke-width":2
      }
    }, {
      t:"line",a: {
        x1:195.5,y1:449.8,x2:195.5,y2:466.4,"stroke-width":2
      }
    }]
  }, {
    role:"hole",anchor:[194.5,943.6],at:function(t) {
      return[t.L,t.B]
    },els:[ {
      t:"polyline",a: {
        points:"195.5,858 195.5,911.9 249.7,943.6","stroke-width":2
      }
    }, {
      t:"line",a: {
        x1:195.5,y1:830.5,x2:195.5,y2:813.9,"stroke-width":2
      }
    }]
  }, {
    role:"hole",anchor:[1505.5,336.7],at:function(t) {
      return[t.R,t.T]
    },els:[ {
      t:"polyline",a: {
        points:"1504.5,422.3 1504.5,368.4 1450.3,336.7","stroke-width":2
      }
    }, {
      t:"line",a: {
        x1:1504.5,y1:449.8,x2:1504.5,y2:466.4,"stroke-width":2
      }
    }]
  }, {
    role:"hole",anchor:[1505.5,943.6],at:function(t) {
      return[t.R,t.B]
    },els:[ {
      t:"polyline",a: {
        points:"1504.5,858 1504.5,911.9 1450.3,943.6","stroke-width":2
      }
    }, {
      t:"line",a: {
        x1:1504.5,y1:830.5,x2:1504.5,y2:813.9,"stroke-width":2
      }
    }]
  }, {
    role:"hole",anchor:[194.5,640.15],at:function(t) {
      return[t.L,t.MY]
    },els:[ {
      t:"path",fill:!0,a: {
        d:"M195.5,765 V515 l19.2,18.5 c1.2,1.2,1.9,2.5,1.9,3.9 v205.2 c0,1.4-0.7,2.7-1.9,3.9 L195.5,765 z"
      }
    }]
  }, {
    role:"hole",anchor:[1505.5,640.15],at:function(t) {
      return[t.R,t.MY]
    },els:[ {
      t:"path",fill:!0,a: {
        d:"M1504.9,515 V765 l-18.2-18.5 c-1.2-1.2-1.8-2.5-1.8-3.9 V537.4 c0-1.4,0.6-2.7,1.8-3.9 L1504.9,515 z"
      }
    }]
  }, {
    role:"hole",anchor:[194.5,336.7],at:function(t) {
      return[t.L,t.T]
    },els:[ {
      t:"line",a: {
        x1:227.5,y1:296.4,x2:196.8,y2:296.4,"stroke-width":1
      }
    }, {
      t:"line",a: {
        x1:212.1,y1:311.7,x2:212.1,y2:281.2,"stroke-width":1
      }
    }]
  }, {
    role:"hole",anchor:[1505.5,336.7],at:function(t) {
      return[t.R,t.T]
    },els:[ {
      t:"rect",a: {
        x:1494.6,y:331.7,width:9.9,height:9.9,"stroke-width":1
      }
    }, {
      t:"rect",fill:!0,a: {
        x:1480,y:331.7,width:9.9,height:9.9
      }
    }]
  }, {
    role:"corner",anchor:[195.5,189.1],at:function(t) {
      return[t.cmX,t.cmY]
    },els:[ {
      t:"line",a: {
        x1:152.4,y1:189.1,x2:181.9,y2:189.1,"stroke-width":1
      }
    }, {
      t:"line",a: {
        x1:195.5,y1:150.3,x2:195.5,y2:181.2,"stroke-width":1
      }
    }]
  }, {
    role:"corner",anchor:[1504.5,189.1],at:function(t) {
      return[t.vw-t.cmX,t.cmY]
    },els:[ {
      t:"line",a: {
        x1:1547.6,y1:189.1,x2:1518.1,y2:189.1,"stroke-width":1
      }
    }, {
      t:"line",a: {
        x1:1504.5,y1:150.3,x2:1504.5,y2:181.2,"stroke-width":1
      }
    }]
  }, {
    role:"corner",anchor:[195.5,1080.7],at:function(t) {
      return[t.cmX,t.vh-t.cmY]
    },els:[ {
      t:"line",a: {
        x1:152.4,y1:1080.7,x2:181.9,y2:1080.7,"stroke-width":1
      }
    }, {
      t:"line",a: {
        x1:195.5,y1:1119.5,x2:195.5,y2:1088.6,"stroke-width":1
      }
    }]
  }, {
    role:"corner",anchor:[1504.5,1080.7],at:function(t) {
      return[t.vw-t.cmX,t.vh-t.cmY]
    },els:[ {
      t:"line",a: {
        x1:1547.6,y1:1080.7,x2:1518.1,y2:1080.7,"stroke-width":1
      }
    }, {
      t:"line",a: {
        x1:1504.5,y1:1119.5,x2:1504.5,y2:1088.6,"stroke-width":1
      }
    }]
  }]
},MapHud.prototype.initialize=function() {
  this._lastProgress=0,this._vis=0,this._actState=0,this._actT=0,this._screen=new pc.Vec3,this._refX=0,this._refY=0,this._refSet=!1,this._build(),this._onResize=this._layout.bind(this),window.addEventListener("resize",this._onResize),this.app.graphicsDevice.on("resizecanvas",this._onResize),this._onProgressFn=this._onProgress.bind(this),EventBus.on("scroll:progress",this._onProgressFn),this._placedThisFrame=!1,this._onPostRender=this._place.bind(this),this.app.scene.on("postrender",this._onPostRender),this.on("enable",(function() {
    this._sceneOn=!0,this._onProgress(this._lastProgress)
  }),this),this.on("disable",(function() {
    this._sceneOn=!1,this._vis=0,this._refSet=!1,this._actState=0,this._root&&(this._root.style.opacity="0",this._root.style.transform="translate(0px,0px)")
  }),this),this.on("attr",(function() {
    this._rebuild()
  }),this),this.on("destroy",this._destroy,this),this._sceneOn=this.entity.enabled,this._layout(),this._onProgress(0)
},MapHud.prototype._rgb=function(t) {
  return"rgb("+Math.round(255*t.r)+","+Math.round(255*t.g)+","+Math.round(255*t.b)+")"
},MapHud.prototype._svg=function(t,e) {
  var i=document.createElementNS(MapHud.SVG_NS,t);
  for(var r in e)i.setAttribute(r,e[r]);
  return i
},MapHud.prototype._build=function() {
  var t=this._rgb(this.lineColor),e=document.createElement("div");
  e.style.cssText="position:fixed;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:90;opacity:0;transition:opacity 0.18s linear;";
  var i=this._svg("svg", {
    width:"100%",height:"100%",preserveAspectRatio:"none"
  });
  i.style.cssText="position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;",this._bg=this._svg("path", {
    fill:this._rgb(this.bgColor),"fill-opacity":this.bgOpacity,"fill-rule":"evenodd"
  }),i.appendChild(this._bg),this._groups=[];
  for(var r=this._groupDefs(),s=0;s<r.length;s++) {
    for(var o=r[s],a=this._svg("g", {
      
    }),n=0;n<o.els.length;n++) {
      var h=o.els[n],l= {
        
      };
      for(var p in h.a)l[p]=h.a[p];
      h.fill?l.fill=t:(l.fill="none",l.stroke=t,l["stroke-miterlimit"]=10,l["vector-effect"]="non-scaling-stroke"),a.appendChild(this._svg(h.t,l))
    }
    i.appendChild(a),this._groups.push( {
      at:o.at,anchor:o.anchor,g:a,role:o.role
    })
  }
  e.appendChild(i),document.body.appendChild(e),this._root=e,this._svgEl=i
},MapHud.prototype._rebuild=function() {
  this._root&&this._root.parentNode&&this._root.parentNode.removeChild(this._root),this._refSet=!1,this._build(),this._layout(),this._onProgress(this._lastProgress)
},MapHud.prototype._layout=function() {
  if(this._svgEl) {
    var t=window.innerWidth,e=window.innerHeight;
    this._lvw=t,this._lvh=e,this._svgEl.setAttribute("viewBox","0 0 "+t+" "+e),this._refSet=!1,this._setRootTf("translate(0px,0px)");
    var i=Math.min(1,t/Math.max(this.refViewportW,1),e/Math.max(this.refViewportH,1));
    i=Math.max(i,this.minScale),this._k=i;
    var r=pc.math.clamp(t-2*this.holeMarginX*i,this.holeMinW*i,this.holeMaxW*i),s=pc.math.clamp(e-2*this.holeMarginY*i,this.holeMinH*i,this.holeMaxH*i),o=Math.round((t-r)/2),a=Math.round((e-s)/2),n=o+r,h=a+s;
    this._base= {
      vw:t,vh:e,cmX:this.cornerMarginX*i,cmY:this.cornerMarginY*i
    },this._holeFinal= {
      L:o,R:n,T:a,B:h
    },1===this._actState?this._stepActivation(0):this._renderHole(o,n,a,h),MapHud.rect= {
      L:o,R:n,T:a,B:h,W:r,H:s,vw:t,vh:e,k:i
    },window.EventBus&&EventBus.emit("maphud:layout",MapHud.rect)
  }
},MapHud.prototype._renderHole=function(t,e,i,r) {
  if(this._bg&&this._base) {
    var s=this._base.vw,o=this._base.vh,a=this._k||1,n=this.chamferX*a,h=this.chamferY*a,l=2*Math.max(s,o),p="M"+-l+","+-l+" H"+(s+l)+" V"+(o+l)+" H"+-l+" Z",d="M"+(t+n)+","+i+" H"+(e-n)+" L"+e+","+(i+h)+" V"+(r-h)+" L"+(e-n)+","+r+" H"+(t+n)+" L"+t+","+(r-h)+" V"+(i+h)+" Z";
    this._bg.setAttribute("d",p+" "+d);
    for(var c= {
      vw:s,vh:o,L:t,R:e,T:i,B:r,MY:(i+r)/2,cmX:this._base.cmX,cmY:this._base.cmY
    },u=0;u<this._groups.length;u++) {
      var _=this._groups[u],f=_.at(c);
      _.g.setAttribute("transform","translate("+(f[0]-_.anchor[0]*a)+","+(f[1]-_.anchor[1]*a)+")"+(1!==a?" scale("+a+")":""))
    }
  }
},MapHud.prototype._startActivation=function() {
  this._actState=1,this._actT=0,this._blinkStart=this.openDuration,this._actTotal=this._blinkStart+Math.max(1,Math.round(this.blinkCount))*this.blinkInterval+.02,this._stepActivation(0)
},MapHud.prototype._stepActivation=function(t) {
  if(this._holeFinal) {
    this._actT+=t;
    var e=this._actT,i=this._holeFinal,r=pc.math.clamp(e/Math.max(this.openDuration,.001),0,1),s=this.openScale+(1-this.openScale)*(1-Math.pow(1-r,3)),o=.5*(i.L+i.R),a=.5*(i.R-i.L)*s;
    this._renderHole(o-a,o+a,i.T,i.B);
    var n,h=e>=.12?1:Math.floor(e/.04)%2==0?.85:.2,l=e-this._blinkStart,p=Math.max(1,Math.round(this.blinkCount));
    n=l<0?0:l>=p*this.blinkInterval||l%this.blinkInterval/this.blinkInterval<.55?1:0;
    for(var d=0;d<this._groups.length;d++) {
      var c=this._groups[d];
      c.g.setAttribute("opacity","corner"===c.role?n:h)
    }
    if(e>=this._actTotal) {
      this._actState=2,this._renderHole(i.L,i.R,i.T,i.B);
      for(var u=0;u<this._groups.length;u++)this._groups[u].g.setAttribute("opacity",1)
    }
  }
},MapHud.prototype.update=function(t) {
  1===this._actState&&this._stepActivation(t)
},MapHud.prototype._onProgress=function(t) {
  if(this._lastProgress=t,this._root) {
    if(this._vis=0,this._sceneOn) {
      var e,i=this.fade;
      e=t<this.triggerProgress-i||t>this.endProgress+i?0:t<this.triggerProgress?(t-(this.triggerProgress-i))/i:t<=this.endProgress?1:1-(t-this.endProgress)/i,this._vis=pc.math.clamp(e,0,1)
    }
    this._applyVis()
  }
},MapHud.prototype._applyVis=function() {
  if(this._root) {
    var t=!(!this.cameraEntity||!this.cameraEntity.camera)&&!this._refSet?0:this._vis;
    this._root.style.opacity=t,this.activate&&(t>.001?0===this._actState&&this._startActivation():this._actState=0)
  }
},MapHud.prototype.postUpdate=function() {
  this._root&&(window.innerWidth===this._lvw&&window.innerHeight===this._lvh||this._layout(),this._placedThisFrame=!1)
},MapHud.prototype._setRootTf=function(t) {
  this._root&&(this._root.style.transform=t),window.EventBus&&EventBus.emit("maphud:track",t)
},MapHud.prototype._place=function() {
  if(this._root&&!this._placedThisFrame&&(this._placedThisFrame=!0,this._sceneOn)) {
    var t=this.cameraEntity&&this.cameraEntity.camera,e=this.trackTarget||this.entity;
    if(t&&e) {
      if(t.worldToScreen(e.getPosition(),this._screen),!this._refSet) {
        if(!(this._lastProgress>=this.triggerProgress&&this._lastProgress<=this.endProgress))return;
        return this._refX=this._screen.x,this._refY=this._screen.y,this._refSet=!0,this._setRootTf("translate(0px,0px)"),void this._applyVis()
      }
      var i=this._screen.x-this._refX,r=this._screen.y-this._refY;
      this._setRootTf("translate("+i+"px,"+r+"px)")
    }
  }
},MapHud.prototype._destroy=function() {
  this._onResize&&(window.removeEventListener("resize",this._onResize),this.app&&this.app.graphicsDevice&&this.app.graphicsDevice.off("resizecanvas",this._onResize)),this._onProgressFn&&EventBus.off("scroll:progress",this._onProgressFn),this._onPostRender&&this.app&&this.app.scene&&this.app.scene.off("postrender",this._onPostRender),this._root&&this._root.parentNode&&this._root.parentNode.removeChild(this._root),this._root=this._svgEl=null
};
