import { Shell } from "@/components/shell";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/portal", label: "Student Portal" },
  { href: "/admin/students", label: "Students" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/courses", label: "Courses" },
  { href: "/admin/assessments", label: "Examinations" },
  { href: "/admin/questions", label: "Question Bank" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/classes", label: "Classes & Attendance" },
  { href: "/admin/certificates", label: "Certificates" },
  { href: "/admin/settings", label: "Settings" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <Shell nav={NAV} area="Admin">{children}</Shell>;
}
