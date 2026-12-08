import fuzzysort from "fuzzysort";

const items = [
  { id: 1, title: "Lambda Functions" },
  { id: 2, title: "Python Basics" },
];

const res = fuzzysort.go("lamfun", items, { key: "title" }); // Lambda Functions
const res2 = fuzzysort.go("lam fun", items, { key: "title" }); // Lambda Functions
const res3 = fuzzysort.go("py cs", items, { key: "title" }); // Python Basics (p-y ... c-s in order)
const res4 = fuzzysort.go("lamda", items, { key: "title" }); // Lambda Functions? see note below

console.log("res", res);
console.log("res2", res2);
console.log("res3", res3);
console.log("res4", res4);
