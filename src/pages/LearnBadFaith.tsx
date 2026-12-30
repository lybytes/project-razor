import ConceptLibraryList from "@/components/ConceptLibraryList";
import badFaith from "@/data/bad-faith.json";
import type { Concept } from "@/data/concepts";

const LearnBadFaith = () => (
  <ConceptLibraryList
    title="Bad-Faith Tactics"
    noun="tactics"
    description="Manipulative strategies used in dishonest debate."
    concepts={badFaith as Concept[]}
    basePath="/learn/bad-faith-arguments"
  />
);

export default LearnBadFaith;
