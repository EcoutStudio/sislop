// Notas em cifra, da corda mais grave (número mais alto) para a mais aguda.
// Um "+" indica par oitavado (viola caipira): a corda fina soa uma oitava acima.
const T=(name,notes)=>({name,notes:notes.split(' ')});
export const instruments=[
 {id:'violao',name:'Violão e guitarra',tunings:[T('Padrão','E2 A2 D3 G3 B3 E4'),T('Meio tom abaixo','Eb2 Ab2 Db3 Gb3 Bb3 Eb4'),T('Um tom abaixo','D2 G2 C3 F3 A3 D4'),T('Drop D','D2 A2 D3 G3 B3 E4'),T('Drop C#','C#2 G#2 C#3 F#3 A#3 D#4'),T('Drop C','C2 G2 C3 F3 A3 D4'),T('DADGAD','D2 A2 D3 G3 A3 D4'),T('Sol aberto','D2 G2 D3 G3 B3 D4'),T('Ré aberto','D2 A2 D3 F#3 A3 D4')]},
 {id:'baixo',name:'Baixo 4 cordas',tunings:[T('Padrão','E1 A1 D2 G2'),T('Meio tom abaixo','Eb1 Ab1 Db2 Gb2'),T('Um tom abaixo','D1 G1 C2 F2'),T('Drop D','D1 A1 D2 G2'),T('Drop C','C1 G1 C2 F2')]},
 {id:'baixo5',name:'Baixo 5 cordas',tunings:[T('Padrão','B0 E1 A1 D2 G2'),T('Meio tom abaixo','Bb0 Eb1 Ab1 Db2 Gb2')]},
 {id:'sete',name:'7 cordas',tunings:[T('Guitarra','B1 E2 A2 D3 G3 B3 E4'),T('Violão, 7ª em dó','C2 E2 A2 D3 G3 B3 E4'),T('Drop A','A1 E2 A2 D3 G3 B3 E4')]},
 {id:'ukulele',name:'Ukulele',tunings:[T('Padrão','G4 C4 E4 A4'),T('Sol grave','G3 C4 E4 A4'),T('Barítono','D3 G3 B3 E4')]},
 {id:'cavaquinho',name:'Cavaquinho',tunings:[T('Padrão','D4 G4 B4 D5'),T('Natural (ré-sol-si-mi)','D4 G4 B4 E5')]},
 {id:'viola',name:'Viola caipira',tunings:[T('Cebolão em mi','B2+ E3+ G#3+ B3 E4'),T('Cebolão em ré','A2+ D3+ F#3+ A3 D4'),T('Rio abaixo','G2+ D3+ G3+ B3 D4')]},
 {id:'bandolim',name:'Bandolim',tunings:[T('Padrão','G3 D4 A4 E5')]},
 {id:'violino',name:'Violino',tunings:[T('Padrão','G3 D4 A4 E5')]},
 {id:'violoncelo',name:'Viola e violoncelo',tunings:[T('Violoncelo','C2 G2 D3 A3'),T('Viola de arco','C3 G3 D4 A4')]},
 {id:'cromatico',name:'Cromático',tunings:[T('Qualquer nota','')]}
];
instruments.at(-1).tunings[0].notes=[];
const base={C:0,D:2,E:4,F:5,G:7,A:9,B:11},solfa={C:'Dó',D:'Ré',E:'Mi',F:'Fá',G:'Sol',A:'Lá',B:'Si'},sharps=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export function parse(text){
 const [,letter,accidental,octave,pair]=/^([A-G])([#b]?)(\d)(\+?)$/.exec(text);
 return {letter,accidental:accidental==='#'?'♯':accidental==='b'?'♭':'',octave:Number(octave),pair:!!pair,midi:12*(Number(octave)+1)+base[letter]+(accidental==='#'?1:accidental==='b'?-1:0),spoken:solfa[letter]+(accidental==='#'?' sustenido':accidental==='b'?' bemol':'')};
}
export const fromMidi=midi=>parse(sharps[((midi%12)+12)%12]+Math.max(0,Math.floor(midi/12)-1));
export const hzOf=(midi,a4=440)=>a4*2**((midi-69)/12);
export const midiOf=(hz,a4=440)=>69+12*Math.log2(hz/a4);
// Corda mais próxima da nota tocada. locked fixa a corda escolhida pela pessoa.
export function match(hz,strings,a4=440,locked=-1){
 const midi=midiOf(hz,a4);
 if(!strings.length){const near=Math.round(midi);return {index:-1,note:fromMidi(near),cents:(midi-near)*100};}
 let found=null;
 strings.forEach((note,index)=>{
  if(locked>=0&&index!==locked)return;
  for(const target of note.pair?[note.midi,note.midi+12]:[note.midi]){const cents=(midi-target)*100;if(!found||Math.abs(cents)<Math.abs(found.cents)-.01)found={index,note:target===note.midi?note:{...note,octave:note.octave+1,midi:target},cents};}
 });
 return found;
}
