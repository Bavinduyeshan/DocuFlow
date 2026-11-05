import { getUser } from "@/lib/auth";
import "./globals.css";
import WorkspaceShell from "@/components/WorkspaceShell";
export const metadata = {
  title: {
    default: "DocuFlow — A workspace for your ideas",
    template: "%s · DocuFlow",
  },
  description:
    "Create documents, convert files, and bring your ideas together with diagrams and engineering tools.",
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  return (
    <html lang="en">
      <body>
        <WorkspaceShell user={user}>{children}</WorkspaceShell>
      </body>
    </html>
  );
}
