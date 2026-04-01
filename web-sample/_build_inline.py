from pathlib import Path

base = Path(__file__).resolve().parent
css = (base / "styles.css").read_text(encoding="utf-8")
js = (base / "app.js").read_text(encoding="utf-8")
idx = (base / "index.html").read_text(encoding="utf-8")
idx = idx.replace(
    '<link rel="stylesheet" href="./styles.css" />',
    "<style>\n" + css + "\n</style>",
)
idx = idx.replace(
    '<script src="./app.js" defer></script>',
    "<script defer>\n" + js + "\n</script>",
)
(base / "index.html").write_text(idx, encoding="utf-8", newline="\n")
print("OK: inlined styles.css + app.js into index.html")
