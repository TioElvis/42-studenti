import type { Metadata } from "next";

import { StudentStats } from "@/components/students/student-stats";

export const metadata: Metadata = {
  robots: { index: false },
};

/** Classifiche — the students' leaderboards. */
export default function ClassifichePage() {
  return <StudentStats />;
}
