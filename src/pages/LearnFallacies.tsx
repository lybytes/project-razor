import ConceptLibraryList from "@/components/ConceptLibraryList";
import fallacies from "@/data/fallacies.json";
import type { Concept } from "@/data/concepts";

const LearnFallacies = () => (
  <ConceptLibraryList
    title="Logical Fallacies"
    noun="fallacies"
    description="Errors in reasoning that undermine logic."
    concepts={fallacies as Concept[]}
    basePath="/learn/logical-fallacies"
  />
);

export default LearnFallacies;
