import { useState } from "react";
import { extractDominantColor } from "../lib/color.js";

export default function ColorPickerDemo(){
  const [preview, setPreview] = useState(null);
  const [color, setColor] = useState("#cccccc");

  async function onChange(e){
    const file = e.target.files?.[0];
    if(!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    const hex = await extractDominantColor(file);
    setColor(hex);
  }

  return (
    <div style={{display:"grid", gap:12, maxWidth:320}}>
      <input type="file" accept="image/*" onChange={onChange}/>
      {preview && (
        <img
          src={preview}
          alt="preview"
          
        />
      )}
      <div style={{display:"flex", alignItems:"center", gap:8}}>
        <div style={{width:28,height:28,borderRadius:6,background:color,border:"1px solid #ddd"}}/>
        <code>{color}</code>
      </div>
    </div>
  );
}