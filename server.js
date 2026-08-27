const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const root = __dirname;

app.use("/pdfjs", express.static(path.join(root, "node_modules/pdfjs-dist/build")));
app.use("/pdfjs-web", express.static(path.join(root, "node_modules/pdfjs-dist/web")));
app.use("/pdfjs-cmaps", express.static(path.join(root, "node_modules/pdfjs-dist/cmaps")));
app.use(
  "/pdfjs-fonts",
  express.static(path.join(root, "node_modules/pdfjs-dist/standard_fonts"))
);
app.use("/shell", express.static(path.join(root, "shell")));
app.use("/webapp1", express.static(path.join(root, "webapp1")));

app.get("/", (_req, res) => {
  res.redirect("/shell/");
});

app.listen(PORT, () => {
  console.log(`Shell:    http://localhost:${PORT}/shell/`);
  console.log(`Webapp1:  http://localhost:${PORT}/webapp1/`);
});
