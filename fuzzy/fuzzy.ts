import MiniSearch from "minisearch";

const search = new MiniSearch({
  fields: ["title"], // fields to index
  storeFields: ["title", "id"],
  searchOptions: {
    prefix: true, // "lam" -> "lambda", "fun" -> "functions"
    fuzzy: 0.2, // "lamda" -> "lambda" (typo tolerance)
    combineWith: "AND", // every word must match something
  },
});

search.addAll([
  { id: 1, title: "Lambda Functions" },
  { id: 2, title: "Python Basics" },
]);

const res1 = search.search("lamda"); // matches "Lambda Functions"
const res2 = search.search("lam fun"); // matches "Lambda Functions"
const res3 = search.search("lamfun"); // matches "Lambda Functions"
const res4 = search.search("py cs");

console.log("res1", res1);
console.log("res2", res2);
console.log("res3", res3);
console.log("res4", res4);
