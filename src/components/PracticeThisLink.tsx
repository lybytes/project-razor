import { Link } from "react-router-dom";
import { useCourseProgress } from "@/contexts/CourseProgressContext";
import { getLessonForConcept } from "@/data/courseData";

const lessonLabel = (id: string) => `Lesson ${id.replace("-", ".")}`;

/* The Library-to-course link at the foot of a tactic page. It points at the
   lesson that teaches the tactic when the learner can open it, and says
   plainly where to start when they can't yet, rather than letting the
   lesson route silently redirect them somewhere else. */
export const PracticeThisLink = ({ slug }: { slug: string }) => {
  const { isLessonUnlocked } = useCourseProgress();
  const lesson = getLessonForConcept(slug);

  if (!lesson) {
    return (
      <div className="pg-practise">
        <p>This one isn&apos;t in a lesson yet.</p>
        <Link className="rz-btn" to="/train">Explore the course</Link>
      </div>
    );
  }

  if (isLessonUnlocked(lesson.id)) {
    return (
      <Link className="rz-btn" to={`/train/lesson/${lesson.id}`}>Practice this in {lessonLabel(lesson.id)}</Link>
    );
  }

  return (
    <div className="pg-practise">
      <p>
        You&apos;ll practise this in {lessonLabel(lesson.id)}: {lesson.title}. Lessons unlock in order.
      </p>
      <Link className="rz-btn" to="/train">Go to the course</Link>
    </div>
  );
};
