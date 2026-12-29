import ConceptLibraryList from "@/components/ConceptLibraryList";
import biases from "@/data/biases.json";

// Biases still use the older data shape, with one longer explanation.
const concepts = biases.map(b => ({ name: b.name, slug: b.slug, oneLiner: b.explanation, aka: [] }));

const LearnBiases = () => (
  <ConceptLibraryList
    title="Cognitive Biases"
    noun="biases"
    description="Systematic patterns of deviation from rationality."
    concepts={concepts}
    basePath="/learn/cognitive-biases"
  />
);

export default LearnBiases;
