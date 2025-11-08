// test.js
const fs = require("fs");
const path = require("path");
const indexPath = path.join(__dirname, "dist", "index.html");
console.log("File exists:", fs.existsSync(indexPath));
