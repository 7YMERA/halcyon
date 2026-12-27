var InfinityFloor=pc.createScript("infinityFloor");

InfinityFloor.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity",description:"Used to measure the fade distance. Defaults to the first camera in the scene."
}),InfinityFloor.attributes.add("fadeColor", {
  type:"rgb",default:[0,0,0],title:"Horizon Colour",description:"Colour the floor fades into at distance. Match your background so the horizon disappears."
}),InfinityFloor.attributes.add("fadeStart", {
  type:"number",default:25,min:0,title:"Fade Start (distance)",description:"Distance from the camera where the floor starts fading toward the horizon colour."
}),InfinityFloor.attributes.add("fadeEnd", {
  type:"number",default:90,min:0,title:"Fade End (distance)",description:"Distance where the floor is fully the horizon colour. Keep this NEARER than the plane's far edge."
}),InfinityFloor.attributes.add("horizontalOnly", {
  type:"boolean",default:!0,title:"Horizontal Distance Only",description:"Ignore the camera's height when measuring distance, so the fade rings are flat on the ground (recommended for floors)."
}),InfinityFloor.attributes.add("lift", {
  type:"number",default:.02,min:0,title:"Overlay Lift",description:"Tiny offset of the overlay above the floor (toward the camera) to avoid z-fighting. Raise it if you see the floor flicker; lower it if the overlay looks detached."
}),InfinityFloor.VS=["attribute vec3 aPosition;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec3 vWorld;","void main(void) {","    vec4 wp = matrix_model * vec4(aPosition, 1.0);","    vWorld = wp.xyz;","    gl_Position = matrix_viewProjection * wp;","}"].join("\n"),InfinityFloor.FS=["precision highp float;","uniform vec3  uFadeColor;","uniform vec3  uCamPos;","uniform float uFadeStart;","uniform float uFadeEnd;","uniform float uHorizontal;","varying vec3 vWorld;","void main(void) {","    vec3 d3 = vWorld - uCamPos;","    if (uHorizontal > 0.5) d3.y = 0.0;","    float d = length(d3);","    float a = smoothstep(uFadeStart, uFadeEnd, d);","    gl_FragColor = vec4(uFadeColor, a);","}"].join("\n"),InfinityFloor.prototype.initialize=function() {
  if(this.entity.render) {
    var t=this.cameraEntity||this.app.root.findComponent("camera");
    this._cam=t&&t.entity?t.entity:t;
    var e=new pc.ShaderMaterial( {
      uniqueName:"InfinityFloorShader",attributes: {
        aPosition:pc.SEMANTIC_POSITION
      },vertexGLSL:InfinityFloor.VS,fragmentGLSL:InfinityFloor.FS
    });
    e.blendType=pc.BLEND_NORMAL,e.depthWrite=!1,e.depthTest=!0,e.cull=pc.CULLFACE_NONE,e.update(),this._mat=e;
    var i=new pc.Entity("InfinityFloorFade");
    i.addComponent("render", {
      type:"plane"
    }),i.render.material=e,i.render.castShadows=!1,this.entity.render.layers&&(i.render.layers=this.entity.render.layers.slice()),this.entity.addChild(i),i.setLocalEulerAngles(0,0,0),i.setLocalScale(1,1,1);
    var o=1;
    if(this._cam) {
      var a=this._cam.getPosition().clone().sub(this.entity.getPosition());
      this.entity.up.dot(a)<0&&(o=-1)
    }
    i.setLocalPosition(0,this.lift*o,0),this._overlay=i,this._pushParams(),this.on("attr",this._onAttr,this),this.on("destroy",this._restore,this)
  }
  else console.warn("[infinityFloor] No render component on entity — attach to the floor plane.")
},InfinityFloor.prototype.update=function() {
  if(this._mat&&this._cam) {
    var t=this._cam.getPosition();
    this._mat.setParameter("uCamPos",[t.x,t.y,t.z])
  }
},InfinityFloor.prototype._onAttr=function(t) {
  if("lift"===t&&this._overlay&&this._cam) {
    var e=1,i=this._cam.getPosition().clone().sub(this.entity.getPosition());
    this.entity.up.dot(i)<0&&(e=-1),this._overlay.setLocalPosition(0,this.lift*e,0)
  }
  this._pushParams()
},InfinityFloor.prototype._pushParams=function() {
  if(this._mat) {
    var t=this._mat;
    t.setParameter("uFadeColor",[this.fadeColor.r,this.fadeColor.g,this.fadeColor.b]),t.setParameter("uFadeStart",this.fadeStart),t.setParameter("uFadeEnd",Math.max(this.fadeEnd,this.fadeStart+.001)),t.setParameter("uHorizontal",this.horizontalOnly?1:0)
  }
},InfinityFloor.prototype._restore=function() {
  this._overlay&&(this._overlay.destroy(),this._overlay=null),this._mat&&(this._mat.destroy(),this._mat=null)
};
