"""Smoke test the recognition core with a PNG and its rasterized PDF equivalent."""
from pathlib import Path
import subprocess, tempfile, fitz
from PIL import Image
root=Path(__file__).resolve().parents[1]
png=root/'dist/sample-score.png'
with tempfile.TemporaryDirectory() as folder:
 pdf=Path(folder)/'score.pdf'
 with fitz.open() as out:
  page=out.new_page(width=1000,height=240)
  page.insert_image(page.rect,filename=str(png))
  out.save(pdf)
 with fitz.open(pdf) as doc:
  pm=doc[0].get_pixmap(matrix=fitz.Matrix(2,2),colorspace=fitz.csGRAY)
  for im in [Image.open(png).convert('L'),Image.frombytes('L',(pm.width,pm.height),pm.samples)]:
   subprocess.run(['node','-e',f"""
    const r=require('./dist/omr').recognize(require('fs').readFileSync(0),{im.width},{im.height});
    require('assert').deepStrictEqual(r.notes.map(n=>n.midi),[60,62,64,65,67,69,71,72]);
    console.log({im.width},r.notes.length);
   """],input=im.tobytes(),cwd=root,check=True)
