import { InlineMarkdown } from "@/components/InlineMarkdown";
import type { WarzonePost } from "@/data/courseData";

/* The source, context and social post shown above an In the Wild or Gauntlet
   question. Shared so both stages present posts identically. */
export const PostHeader = ({ post }: { post: WarzonePost }) => (
  <>
    <p className="cs-source">Source: {post.source}</p>
    <p className="cs-context"><strong>Context.</strong> <InlineMarkdown text={post.context} /></p>
    <div className="cs-post">
      <p className="cs-by">
        <i aria-hidden="true">{post.username.replace("@", "")[0].toUpperCase()}</i>
        {post.username}
        <span>{post.platform}</span>
      </p>
      <p>&ldquo;<InlineMarkdown text={post.comment} />&rdquo;</p>
    </div>
  </>
);

export const PostCounter = ({ counter }: { counter: string | null }) =>
  counter ? (
    <div className="cs-counter">
      <strong>What you could say back</strong>
      <p>&ldquo;<InlineMarkdown text={counter} />&rdquo;</p>
    </div>
  ) : null;
