/* Idle-triggered global visual randomization, with no audio-thread work. */
(() => {
  'use strict';
  function create({now=()=>performance.now(),delayMs=60000,onReset=()=>{},disabled=false}={}){
    let delay=Math.max(1000,Number(delayMs)||60000),last=now(),off=!!disabled;
    return {
      activity(){last=now();},
      setDelay(ms){delay=Math.max(1000,Number(ms)||60000);last=now();},
      setDisabled(value){off=!!value;last=now();},
      remaining(){return off?Infinity:Math.max(0,delay-(now()-last));},
      tick(){if(off||now()-last<delay)return false;last=now();onReset();return true;},
      get disabled(){return off;}
    };
  }
  window.aftertimeIdleReset={create};
})();
