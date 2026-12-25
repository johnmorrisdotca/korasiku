import { termFinder } from "@johnmorrisdotca/korasiku";

document.querySelector("#out").innerHTML = termFinder(["cat"]).highlight("a cat");
