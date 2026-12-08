import Fuse from "fuse.js";

const items = [
  { id: 1, title: "Lambda Functions" },
  { id: 2, title: "Python Basics" },
];

const fuse = new Fuse(items, {
  keys: ["title"],
  threshold: 0.6,
  ignoreLocation: true,
  includeScore: true,
});

console.log(fuse.search("lamda"));
console.log(fuse.search("lam fun"));
console.log(fuse.search("py cs"));
console.log(fuse.search("lamda"));
console.log(fuse.search("abc"));
