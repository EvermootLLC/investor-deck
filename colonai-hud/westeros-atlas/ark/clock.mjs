// Browser-local lifecycle state. IndexedDB serializes updates from concurrent tabs.
const DATABASE='evermoot.westeros.clock.v2';
export async function openClock(configurations,schedule){
  const database=await new Promise((resolve,reject)=>{
    const r=indexedDB.open(DATABASE,2);
    r.onupgradeneeded=()=>{
      for(const store of ['sessions','receipts'])if(!r.result.objectStoreNames.contains(store))r.result.createObjectStore(store);
    };
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  });
  return function update(id,action='read',wall=Date.now()){
    const end=configurations.find(c=>c.id===id).duration;
    return new Promise((resolve,reject)=>{
      const tx=database.transaction(['sessions','receipts'],'readwrite'),store=tx.objectStore('sessions'),read=store.get(id);
      let state;
      read.onsuccess=()=>{
        const previous=read.result;
        state=previous?{...previous}:{hour:0,anchor:wall,paused:end===0,version:2};
        const oldHour=previous?.hour??-1;
        const reset=action==='restart'||!state.run;
        if(!state.paused){
          const ticks=Math.max(0,Math.floor((wall-state.anchor)/5000));
          state.hour=Math.min(end,state.hour+ticks);state.anchor+=ticks*5000;
          if(state.hour===end)state.paused=true;
        }
        if(action==='restart')state={hour:0,anchor:wall,paused:end===0,version:2};
        if(action==='step'){state.hour=Math.min(end,state.hour+1);state.anchor=wall;if(state.hour===end)state.paused=true}
        if(action==='toggle'&&state.hour<end){state.paused=!state.paused;state.anchor=wall}
        if(reset)state.run=crypto.randomUUID();
        if(reset||oldHour<state.hour){
          for(const e of schedule(id,state.hour)){
            if(!reset&&e.hour<=oldHour)continue;
            const key=[id,state.run,e.id];
            tx.objectStore('receipts').put({event:e.id,hour:e.hour,sequence:e.seq,module:e.module,cause:e.cause},key);
          }
        }
        if(!previous||JSON.stringify(previous)!==JSON.stringify(state))store.put(state,id);
      };
      tx.oncomplete=()=>resolve(Object.freeze(state));tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Clock update aborted'));
    });
  };
}
