window.EventBus=function() {
  var n= {
    
  };
  return {
    on:function(t,i) {
      return(n[t]=n[t]||[]).push(i),this
    },once:function(n,t) {
      var i=this,wrap=function(r) {
        t(r),i.off(n,wrap)
      };
      return this.on(n,wrap)
    },off:function(t,i) {
      return n[t]&&(n[t]=n[t].filter((function(n) {
        return n!==i
      }))),this
    },emit:function(t,i) {
      return(n[t]||[]).slice().forEach((function(n) {
        n(i)
      })),this
    }
  }
}
();
