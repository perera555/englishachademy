import { Shell } from "@/components/shell";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/courses", label: "Courses" },
  { href: "/practice", label: "🎤 Practice Studio" },
  { href: "/exams", label: "Examination Centre" },
  { href: "/results-sheet", label: "Result Sheet" },
  { href: "/plan", label: "My Improvement Plan" },
  { href: "/history", label: "Learning Record" },
  { href: "/reports", label: "Reports" },
  { href: "/certificates", label: "Certificates" },
  { href: "/homework", label: "Homework" },
  { href: "/profile", label: "Profile" },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return <Shell nav={NAV} area="Student">{children}</Shell>;
}
