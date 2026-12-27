window.TypeWriter=function(t,i) {
  i=i|| {
    
  },this.el=t,this.cps=i.charsPerSecond||26,this.cursor=null!=i.cursor?i.cursor:"_",this.blinkHz=i.blinkHz||2,this.linePause=null!=i.linePause?i.linePause:.3,this.blinkWhileTyping=!!i.blinkWhileTyping,this._tick=this._tick.bind(this),this._buildDom(),this.reset()
},TypeWriter.prototype._buildDom=function() {
  this.el.textContent="",this._textNode=document.createTextNode(""),this._cursorEl=document.createElement("span"),this._cursorEl.textContent=this.cursor,this._cursorEl.style.opacity="0",this.el.appendChild(this._textNode),this.el.appendChild(this._cursorEl)
},TypeWriter.prototype.reset=function() {
  this.stop(),this._text="",this._index=0,this._acc=0,this._last=null,this._textNode&&(this._textNode.nodeValue=""),this._cursorEl&&(this._cursorEl.style.opacity="0")
},TypeWriter.prototype.play=function(t) {
  this.stop(),this._textNode&&this._textNode.parentNode===this.el||this._buildDom(),this._text=String(t),this._index=0,this._acc=0,this._last=null,this._cursorEl.style.opacity="1",this._raf=requestAnimationFrame(this._tick)
},TypeWriter.prototype.stop=function() {
  this._raf&&(cancelAnimationFrame(this._raf),this._raf=null)
},TypeWriter.prototype.destroy=function() {
  this.stop()
},TypeWriter.prototype._tick=function(t) {
  null==this._last&&(this._last=t);
  var i=Math.min(.1,(t-this._last)/1e3);
  this._last=t,this._acc+=i;
  for(var s=1/this.cps;this._index<this._text.length;) {
    var e=s+("\n"===this._text.charAt(this._index)?this.linePause:0);
    if(!(this._acc>=e))break;
    this._acc-=e,this._index++
  }
  this._textNode.nodeValue=this._text.slice(0,this._index);
  var h=this._index<this._text.length,r=Math.floor(t/(500/this.blinkHz))%2==0;
  this._cursorEl.style.opacity=h&&!this.blinkWhileTyping||r?"1":"0",this._raf=requestAnimationFrame(this._tick)
};
