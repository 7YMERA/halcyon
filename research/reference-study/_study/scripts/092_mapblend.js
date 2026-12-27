var MapBlend3D=pc.createScript("mapblend");

MapBlend3D.attributes.add("fadeSpace", {
  type:"string",default:"world",enum:[ {
    "World mesh footprint":"world"
  }, {
    "UV border":"uv"
  }],title:"Fade Source",description:"World = fade the mesh's bounding-box footprint (no UVs needed, best default). UV = fade near the UV border (only if the mesh has a tidy 0..1 UV)."
}),MapBlend3D.attributes.add("upAxis", {
  type:"string",default:"y",enum:[ {
    "Y up":"y"
  }, {
    "Z up":"z"
  }, {
    "X up":"x"
  }],title:"Up Axis (World mode)",description:'Which world axis is the map\'s "up". The fade is measured in the OTHER two axes (the footprint). Y-up = a map lying flat in the X-Z plane, like terrain.'
}),MapBlend3D.attributes.add("edgeFade", {
  type:"number",default:.3,min:.001,max:1,precision:3,title:"Edge Fade (border width)",description:"Fraction of the map (from the edge inward) over which it fades to transparent. 0.3 = the outer 30% dissolves; small = only a thin rim; 1 = fades all the way from the centre."
}),MapBlend3D.attributes.add("roundness", {
  type:"number",default:.35,min:0,max:1,precision:3,title:"Roundness",description:"0 = a rectangular border fade (uniform width on all four sides). 1 = a radial/elliptical falloff that also rounds the corners away. In between blends the two."
}),MapBlend3D.attributes.add("opacity", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Opacity",description:"Overall opacity of the map (the uOpacity sink). Drop shaderFade.js on this entity to drive it from scroll instead."
}),MapBlend3D.attributes.add("writeDepth", {
  type:"boolean",default:!0,title:"Write Depth",description:"ON = the map writes the depth buffer, so objects placed INSIDE its 3D relief (e.g. the infraGrid plane above the land but below the peaks) are correctly occluded by the terrain. OFF = the transparent rim never occludes anything behind it — use only if the faded edge clips/halos other transparent objects."
}),MapBlend3D.prototype._opacityChunk=function() {
  var t;
  "uv"===this.fadeSpace?t="    vec2 c = abs(vUv0 - 0.5) * 2.0;":t="    vec2 c = abs((vPositionW."+("x"===this.upAxis?"yz":"z"===this.upAxis?"xy":"xz")+" - uCenter) / max(uHalf, vec2(1e-4)));";
  return["uniform float uEdge;","uniform float uRound;","uniform float uOpacity;","uv"===this.fadeSpace?"":"uniform vec2 uCenter;\nuniform vec2 uHalf;","void getOpacity() {","    dAlpha = uOpacity;",t,"    float box = max(c.x, c.y);","    float rad = length(c);","    float d = mix(box, rad, uRound);","    float e = clamp(uEdge, 1e-4, 1.0);","    dAlpha *= 1.0 - smoothstep(1.0 - e, 1.0, d);","}"].join("\n")
},MapBlend3D.prototype.initialize=function() {
  this._materials=[],this._sourceMats=[],this._meshInstances=[],this._collectAndApply(),this._materials.length?("world"===this.fadeSpace&&(this._lastC=null,this._updateBounds()),this._pushParams(),this.on("attr",(function(t) {
    if("fadeSpace"!==t&&"upAxis"!==t||(this._reapplyChunk(),"world"===this.fadeSpace&&(this._lastC=null,this._updateBounds())),"writeDepth"===t)for(var e=0;e<this._materials.length;e++)this._materials[e].depthWrite=this.writeDepth,this._materials[e].update();this._pushParams()
  }),this),this.on("destroy",(function() {
    for(var t=0;t<this._materials.length;t++)this._materials[t].destroy()
  }),this)):console.warn('[mapblend] No StandardMaterial mesh found under "'+this.entity.name+'" — attach to the imported map mesh (or its container).')
},MapBlend3D.prototype._collectAndApply=function() {
  var t=this.entity.findComponents("render");
  !t.length&&this.entity.render&&(t=[this.entity.render]);
  for(var e=0;e<t.length;e++) {
    var a=t[e];
    a.castShadows=!1;
    for(var i=a.meshInstances||[],s=0;s<i.length;s++) {
      var n=i[s],r=n.material;
      if(r&&r instanceof pc.StandardMaterial) {
        this._meshInstances.push(n);
        var o,h=this._sourceMats.indexOf(r);
        -1===h?(o=r.clone(),this._setupMaterial(o),this._sourceMats.push(r),this._materials.push(o)):o=this._materials[h],n.material=o,n.castShadow=!1
      }
      else console.warn("[mapblend] Skipped a non-StandardMaterial mesh (edge fade needs a StandardMaterial).")
    }
  }
},MapBlend3D.prototype._setupMaterial=function(t) {
  t.shaderChunkAPIVersion=1.65,t.getShaderChunks(pc.SHADERLANGUAGE_GLSL).set("opacityPS",this._opacityChunk()),t.blendType=pc.BLEND_NORMAL,t.depthWrite=this.writeDepth,t.update()
},MapBlend3D.prototype._reapplyChunk=function() {
  for(var t=this._opacityChunk(),e=0;e<this._materials.length;e++)this._materials[e].getShaderChunks(pc.SHADERLANGUAGE_GLSL).set("opacityPS",t),this._materials[e].update()
},MapBlend3D.prototype._pushParams=function() {
  for(var t=0;t<this._materials.length;t++) {
    var e=this._materials[t];
    e.setParameter("uEdge",this.edgeFade),e.setParameter("uRound",this.roundness),e.setParameter("uOpacity",this.opacity)
  }
},MapBlend3D.prototype.update=function() {
  "world"===this.fadeSpace&&this._materials.length&&this._updateBounds()
},MapBlend3D.prototype._updateBounds=function() {
  if(this._meshInstances.length) {
    var t,e,a,i,s=this._tmpMin||(this._tmpMin=new pc.Vec3),n=this._tmpMax||(this._tmpMax=new pc.Vec3),r=this._meshInstances[0].aabb;
    s.copy(r.getMin()),n.copy(r.getMax());
    for(var o=1;o<this._meshInstances.length;o++) {
      var h=this._meshInstances[o].aabb,d=h.getMin(),p=h.getMax();
      s.x=Math.min(s.x,d.x),s.y=Math.min(s.y,d.y),s.z=Math.min(s.z,d.z),n.x=Math.max(n.x,p.x),n.y=Math.max(n.y,p.y),n.z=Math.max(n.z,p.z)
    }
    "x"===this.upAxis?(t=.5*(s.y+n.y),e=.5*(s.z+n.z),a=.5*(n.y-s.y),i=.5*(n.z-s.z)):"z"===this.upAxis?(t=.5*(s.x+n.x),e=.5*(s.y+n.y),a=.5*(n.x-s.x),i=.5*(n.y-s.y)):(t=.5*(s.x+n.x),e=.5*(s.z+n.z),a=.5*(n.x-s.x),i=.5*(n.z-s.z));
    var l=this._lastC;
    if(!l||l[0]!==t||l[1]!==e||l[2]!==a||l[3]!==i) {
      this._lastC=[t,e,a,i];
      for(var u=0;u<this._materials.length;u++)this._materials[u].setParameter("uCenter",[t,e]),this._materials[u].setParameter("uHalf",[a,i])
    }
  }
};
