import { useEffect, useRef, useState } from "react";
import { getLessonData, FIRST_LESSON_ID, VERDICT_OPTIONS, type WarzonePost } from "@/data/courseData";

/* Three illustrative posts from lesson 1.1, one per verdict. The verdict stays
   hidden until asked for, so the page doesn't give away the lesson. */
const posts = getLessonData(FIRST_LESSON_ID)!.warzonePosts;

const Exhibit = ({ post }: { post: WarzonePost }) => {
  const [shown, setShown] = useState(false);
  const verdictRef = useRef<HTMLParagraphElement>(null);
  // The button goes away once pressed, so hand its focus to what it revealed.
  useEffect(() => {
    if (shown) verdictRef.current?.focus({ preventScroll: true });
  }, [shown]);
  const verdict = VERDICT_OPTIONS.find(v => v.value === post.verdict)?.label;
  return (
    <li>
      <div className="rz-author">
        <i aria-hidden="true">{post.username.replace("@", "")[0].toUpperCase()}</i>
        <p><strong>{post.username}</strong><span>{post.platform}, illustrative</span></p>
      </div>
      <div>
        <p className="rz-exhibit-context">{post.context}</p>
        <blockquote>&ldquo;{post.comment}&rdquo;</blockquote>
        <div className="rz-verdict" aria-live="polite">
          {shown ? (
            <p ref={verdictRef} tabIndex={-1}><strong>{verdict}.</strong> {post.verdictWhy}</p>
          ) : (
            <button type="button" className="rz-textlink" onClick={() => setShown(true)}>Show Razor&rsquo;s verdict</button>
          )}
        </div>
      </div>
    </li>
  );
};

export const Exhibits = () => (
  <ul className="rz-exhibits">{posts.map(p => <Exhibit key={p.id} post={p} />)}</ul>
);
