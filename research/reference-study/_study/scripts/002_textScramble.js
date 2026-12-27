!function(t) {
  if(!t.TextScramble) {
    var e="ts-scramble-style";
    TextScramble.prototype.setText=function(t) {
      !function ensureStyle() {
        if("undefined"!=typeof document&&!document.getElementById(e)) {
          var t=document.createElement("style");
          t.id=e,t.textContent=".ts-char{position:relative;display:inline-block;}.ts-ghost{visibility:hidden;}.ts-over{position:absolute;left:0;top:0;width:100%;height:100%;text-align:center;}",(document.head||document.documentElement).appendChild(t)
        }
      }
      ();
      var s,r=this.el.querySelector&&this.el.querySelector(".ts-char")?this.currentPlain||"":this.el.innerText||"",a=Math.max(r.length,t.length),n=this,i=new Promise((function(t) {
        n.resolve=t
      }));
      this.queue=[];
      for(var o=0;o<a;o++) {
        var h=r[o]||"",l=t[o]||"";
        if(" "!==(s=l)&&"\n"!==s&&"\t"!==s&&"\r"!==s) {
          var c=Math.floor(30*Math.random()),u=c+Math.floor(40*Math.random());
          this.queue.push( {
            from:h,to:l,start:c,end:u
          })
        }
        else this.queue.push( {
          from:h,to:l,start:0,end:0
        })
      }
      return this.currentPlain=t,cancelAnimationFrame(this.frameRequest),this.frame=0,this.lastTime=null,this.update(),i
    },TextScramble.prototype.cell=function(t,e) {
      return'<span class="ts-char"><span class="ts-ghost">'+esc(t)+"</span>"+e+"</span>"
    },TextScramble.prototype.update=function() {
      for(var t="",e=0,s=0;s<this.queue.length;s++) {
        var r=this.queue[s],a=r.to||r.from;
        if(this.frame>=r.end)e++,t+=esc(r.to);
        else if(this.frame>=r.start) {
          (!r.char||Math.random()<.28)&&(r.char=this.randomChar());
          var n=r.end-r.start||1,i=(this.frame-r.start)/n;
          i<0?i=0:i>1&&(i=1),""===r.to&&(i=1-i),t+=this.cell(a,'<span class="ts-over dud" style="opacity:'+i.toFixed(3)+'">'+esc(r.char)+"</span>")
        }
        else {
          var o=r.from?'<span class="ts-over" style="opacity:1">'+esc(r.from)+"</span>":"";
          t+=this.cell(a,o)
        }
      }
      if(this.el.innerHTML=t,e!==this.queue.length) {
        var h="undefined"!=typeof performance&&performance.now?performance.now():Date.now(),l=null==this.lastTime?16.6667:Math.min(h-this.lastTime,100);
        this.lastTime=h,this.frame+=this.speed*(l/16.6667),this.frameRequest=requestAnimationFrame(this.update)
      }
      else this.resolve()
    },TextScramble.prototype.randomChar=function() {
      return this.chars[Math.floor(Math.random()*this.chars.length)]
    },t.TextScramble=TextScramble
  }
  function esc(t) {
    return"<"===t?"&lt;":">"===t?"&gt;":"&"===t?"&amp;":t
  }
  function TextScramble(t,e) {
    this.el=t,this.chars="!<>-_\\/[]{}—=+*^?#________",this.speed=e||1,this.currentPlain=null,this.update=this.update.bind(this)
  }
}
(window);
