// Shared note maps. Rows are numbered from the bottom of the Move pad grid.
const KEY_MODES=['MOVE CHROMATIC','PIANO','IN-KEY','LINEAR CHR','DRUM','OCTAVE','ZIGZAG','SCALE 4THS','CHROMA 5TH','SCALE 3RDS','SCALE OCT','CHROMA 5+'];
const KEY_ROOTS=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const KEY_SCALES=globalThis.aftertimeScales;
function rawMappedKey(index,mode,octave,root,scale){
 const row=Math.floor(index/8),col=index%8,base=(mode===0?57:48)+root+12*octave;
 if(mode===0)return base+col+row*5;
 if(mode===1){const n=(row%2?[1,3,null,6,8,10,null,null]:[0,2,4,5,7,9,11,12])[col];return n===null?-1:base+Math.floor(row/2)*12+n;}
 if(mode===2||mode===7){const notes=KEY_SCALES[scale]?.[1]||KEY_SCALES[0][1],degree=col+row*(mode===7?3:8);return base+Math.floor(degree/notes.length)*12+notes[degree%notes.length];}
 if(mode===3)return base+col+row*8;
 if(mode===5)return base+col+row*12;
 if(mode===6)return base+(row%2?7-col:col)+row*8;
 if(mode===8)return base+col+row*7;
 if(mode===9||mode===10){const notes=KEY_SCALES[scale]?.[1]||KEY_SCALES[0][1];
   const degree=col+row*(mode===9?2:notes.length);
   return base+Math.floor(degree/notes.length)*12+notes[degree%notes.length];}
 if(mode===11)return base+(row%2?7-col:col)+row*7;
 return -1;
}
function mappedKey(index,mode,octave,root,scale){const n=rawMappedKey(index,mode,octave,root,scale);return n>=0&&n<=127?n:-1;}
