export async function extractDominantColor(file) {
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await img.decode();

  const canvas = document.createElement("canvas");
  canvas.width = 80; canvas.height = 80; // 축소해서 빠르게
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, 80, 80);
  const { data } = ctx.getImageData(0, 0, 80, 80);

  let r=0,g=0,b=0,c=0;
  for (let i=0;i<data.length;i+=4) {
    r+=data[i]; g+=data[i+1]; b+=data[i+2]; c++;
  }
  r=Math.round(r/c); g=Math.round(g/c); b=Math.round(b/c);
  URL.revokeObjectURL(img.src); // 메모리 회수

  return `#${[r,g,b].map(x=>x.toString(16).padStart(2,"0")).join("")}`;
}