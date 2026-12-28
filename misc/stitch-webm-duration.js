// Repair only the index-free, single-video-track WebM emitted by this page.
// EBML sizes: RFC 8794; timestamps/Duration: RFC 9559, Matroska elements.
// Never alter the encoded blocks. An unknown last-frame duration uses the
// minimum coded extent (one timestamp tick), not a guessed wall-clock time.
const MAX_BYTES=64*1024*1024, MAX_ELEMENTS=20000;
export async function finiteRecorderWebm(blob) {
  if(!blob||blob.size<16||blob.size>MAX_BYTES)throw Error('unsupported recording size');
  const b=new Uint8Array(await blob.arrayBuffer()), dv=new DataView(b.buffer);
  let elements=0;
  const bad=()=>{throw Error('unsupported recording structure')};
  function vint(p,end,id=false) {
    if(p>=end||!b[p])bad();
    let n=1,mask=0x80;
    while(!(b[p]&mask)){n++;mask>>=1}
    if(n>(id?4:8)||p+n>end)bad();
    let value=BigInt(id?b[p]:b[p]&(mask-1));
    for(let j=1;j<n;j++)value=value*256n+BigInt(b[p+j]);
    return {n,value,unknown:!id&&value===(1n<<BigInt(7*n))-1n};
  }
  function elem(p,end) {
    if(++elements>MAX_ELEMENTS)bad();
    const id=vint(p,end,true),size=vint(p+id.n,end);
    const data=p+id.n+size.n;
    if(!size.unknown&&size.value>BigInt(end-data))bad();
    return {id:Number(id.value),start:p,data,end:size.unknown?end:data+Number(size.value),unknown:size.unknown,idBytes:id.n,sizeBytes:size.n};
  }
  function finiteChildren(parent) {
    if(parent.unknown)bad();
    const result=[];
    for(let p=parent.data;p<parent.end;) {
      const e=elem(p,parent.end);if(e.unknown||e.end<=p)bad();
      result.push(e);p=e.end;
    }
    return result;
  }
  function uint(e) {
    if(!e||e.unknown||e.end-e.data<1||e.end-e.data>8)bad();
    let value=0n;for(let i=e.data;i<e.end;i++)value=value*256n+BigInt(b[i]);
    if(value>BigInt(Number.MAX_SAFE_INTEGER))bad();
    return Number(value);
  }
  function unique(list,id,required=false) {
    const matches=list.filter(e=>e.id===id);
    if(matches.length>1||(required&&!matches.length))bad();
    return matches[0];
  }
  const text=e=>String.fromCharCode(...b.subarray(e.data,e.end));
  const header=elem(0,b.length);
  if(header.id!==0x1a45dfa3||header.unknown)bad();
  const docType=unique(finiteChildren(header),0x4282,true);
  if(docType.end-docType.data!==4||text(docType)!=='webm')bad();
  const segment=elem(header.end,b.length);
  if(segment.id!==0x18538067||segment.end!==b.length)bad();
  let info=null,track=null,max=-1,clusters=0,frames=0,scale=1000000,tailTicks=1;
  let durationElement=null;
  for(let p=segment.data;p<segment.end;){
    const e=elem(p,segment.end);
    if(e.id===0x1549a966) {
      if(info||clusters||e.unknown)bad();info=e;
      const children=finiteChildren(e);
      const scaleEl=unique(children,0x2ad7b1);
      if(scaleEl)scale=uint(scaleEl);
      if(!Number.isSafeInteger(scale)||scale<1||scale>1000000000)bad();
      durationElement=unique(children,0x4489);
      if(durationElement) {
        const len=durationElement.end-durationElement.data;
        const d=len===8?dv.getFloat64(durationElement.data):len===4?dv.getFloat32(durationElement.data):NaN;
        if(!Number.isFinite(d)||d<=0)bad();
        // Already finite; no rewrite, even if other indexed metadata follows.
        return blob;
      }
      // Appending bytes changes Info's checksum; unsupported rather than corrupt.
      if(children.some(c=>c.id===0xbf))bad();
    } else if(e.id===0x1654ae6b) {
      if(!info||track||clusters||e.unknown)bad();
      const entries=finiteChildren(e);
      if(entries.length!==1||entries[0].id!==0xae)bad();
      const fields=finiteChildren(entries[0]);
      track=uint(unique(fields,0xd7,true));
      if(track<1||uint(unique(fields,0x83,true))!==1)bad();
      const code=unique(fields,0x86,true);
      if(code.end-code.data>12||!['V_VP8','V_VP9','V_AV1'].includes(text(code)))bad();
      if(fields.some(f=>[0x23314f,0x537f,0x56aa,0x56bb,0x6d80].includes(f.id)))bad();
      const defaultDuration=unique(fields,0x23e383);
      if(defaultDuration){tailTicks=uint(defaultDuration)/scale;if(!(tailTicks>0))bad()}
    } else if(e.id===0x1f43b675) {
      if(!info||!track)bad();clusters++;
      let stamp=null,q=e.data,haveFrame=false;
      while(q<e.end){
        const child=elem(q,e.end);
        if(e.unknown&&child.id===0x1f43b675)break;
        if(child.unknown||child.end<=q)bad();
        if(child.id===0xe7) {
          if(stamp!==null||haveFrame)bad();stamp=uint(child);
        } else if(child.id===0xa3) {
          if(stamp===null)bad();
          const t=vint(child.data,child.end);
          const h=child.data+t.n;
          if(t.unknown||Number(t.value)!==track||h+3>=child.end||(b[h+2]&6))bad();
          const ts=stamp+dv.getInt16(h);
          if(!Number.isSafeInteger(ts)||ts<0||ts<max)bad();
          max=ts;frames++;haveFrame=true;
        } else if(child.id!==0xec) {
          // BlockGroup, cluster offsets, CRC and other layouts are unsupported.
          bad();
        }
        q=child.end;
      }
      if(stamp===null||!haveFrame||q<=e.data)bad();
      p=q;continue;
    } else if(e.id!==0xec||e.unknown) {
      // SeekHead/Cues and any unknown segment metadata may contain offsets.
      bad();
    }
    if(e.unknown||e.end<=p)bad();
    p=e.end;
  }
  if(!info||!track||!clusters||!frames||max<0)bad();
  const duration=max+tailTicks;
  if(!Number.isFinite(duration)||duration<=0||duration*scale/1e9>60)bad();
  function encodedSize(value,minimum=1) {
    const v=BigInt(value);let n=minimum;
    while(n<=8&&v>=(1n<<BigInt(7*n))-1n)n++;
    if(n>8)bad();
    let z=v|(1n<<BigInt(7*n)),out=new Uint8Array(n);
    for(let i=n-1;i>=0;i--){out[i]=Number(z&255n);z>>=8n}
    return out;
  }
  const added=new Uint8Array(11);added.set([0x44,0x89,0x88]);
  new DataView(added.buffer).setFloat64(3,duration);
  const newSize=encodedSize(info.end-info.data+added.length,info.sizeBytes);
  const infoDelta=added.length+newSize.length-info.sizeBytes;
  const parts=[];
  // Known Segment length can be extended; unknown length is retained verbatim.
  if(segment.unknown)parts.push(blob.slice(0,info.start+info.idBytes));
  else{
    parts.push(blob.slice(0,segment.start+segment.idBytes),
      encodedSize(segment.end-segment.data+infoDelta,segment.sizeBytes),
      blob.slice(segment.data,info.start+info.idBytes));
  }
  parts.push(newSize,blob.slice(info.data,info.end),added,blob.slice(info.end));
  return new Blob(parts,{type:blob.type});
}
