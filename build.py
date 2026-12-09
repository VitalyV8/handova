# builds index.html from the files in src: the page head, then the script parts in order
import pathlib
root = pathlib.Path(__file__).parent
src = root / "src"
parts = ["engine.js", "photo.js", "share.js", "core.js", "reading.js", "pdfx.js", "pack.js", "ui1.js", "ui2.js", "quick.js", "ui3.js"]
js = "\n".join((src / p).read_text() for p in parts)
html = (src / "head.html").read_text() + js + "\n</script>\n</body>\n</html>\n"
(root / "index.html").write_text(html)
print(len(html), "bytes")
