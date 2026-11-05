import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileText,
  Layers2,
  Sparkles,
  TerminalSquare,
  Users,
  Workflow,
} from "lucide-react";
import Brand from "@/components/Brand";
const features = [
  {
    title: "Every document, a little easier.",
    body: "Write a first draft, convert a file, or bring your PDFs into order. Your everyday document tools, all in one place.",
    icon: FileText,
    href: "/documents",
    tone: "violet",
  },
  {
    title: "See the bigger picture.",
    body: "Map an idea with a flowchart, design a data model, or bring your software architecture into focus.",
    icon: Workflow,
    href: "/diagrams",
    tone: "blue",
  },
  {
    title: "A thought is all it takes.",
    body: "Describe a system in your own words and let the AI assistant help you turn it into an editable diagram.",
    icon: Sparkles,
    href: "/ai",
    tone: "amber",
  },
  {
    title: "Better, together.",
    body: "Keep your team’s projects, shared diagrams, and version history connected in a single workspace.",
    icon: Users,
    href: "/team",
    tone: "teal",
  },
];
const plans = [
  [
    "Free",
    "$0",
    ["50 documents a month", "5 saved diagrams", "Community support"],
  ],
  [
    "Pro",
    "$19",
    [
      "Unlimited conversions",
      "AI credits included",
      "Version history",
      "Priority processing",
    ],
  ],
  [
    "Enterprise",
    "$49",
    ["Single sign-on", "Audit logs", "Dedicated workers", "Custom retention"],
  ],
] as const;
const faqs = [
  [
    "What can I do with DocuFlow?",
    "Create and export documents, convert files, work with PDFs, and design diagrams, data models, and software architectures.",
  ],
  [
    "Can I work with a team?",
    "Yes. Create a team, invite your collaborators, and share diagrams with roles and version history.",
  ],
  [
    "Which file formats are supported?",
    "PDF, DOCX, XLSX, PPTX, CSV, Markdown, and common image formats. Supported conversions and layout fidelity depend on the source and target formats.",
  ],
];
export const metadata = {
  title: "Documents, diagrams, and a little more flow",
};
export default function Welcome() {
  return (
    <div className="welcome-page">
      <header className="welcome-nav">
        <Brand />
        <nav aria-label="Site navigation">
          <a href="#features">The toolkit</a>
          <a href="#pricing">Plans</a>
          <a href="#faq">Questions?</a>
          <Link href="/login" className="button-primary">
            Open workspace <ArrowUpRight size={14} />
          </Link>
        </nav>
      </header>
      <section className="welcome-hero">
        <span className="welcome-eyebrow">
          <Sparkles size={14} /> MAKE ROOM FOR WHAT MATTERS
        </span>
        <h1>
          Less busywork.
          <br />
          More <span>possibilities.</span>
        </h1>
        <p>
          Your documents, diagrams, and next great idea.
          <br />
          One thoughtful workspace to bring it all together.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/login" className="button-primary">
            Find your flow <ArrowRight size={15} />
          </Link>
          <Link href="#features" className="button-secondary">
            Explore the toolkit <ArrowUpRight size={14} />
          </Link>
        </div>
        <div
          className="welcome-preview"
          aria-label="Illustrative workspace preview"
        >
          <div className="welcome-preview-bar">
            <span className="flex gap-1.5">
              <i />
              <i />
              <i />
            </span>
            <span>docuflow / your workspace</span>
            <span>✳</span>
          </div>
          <div className="welcome-preview-content">
            <span className="welcome-preview-greeting">
              GOOD IDEAS LIVE HERE
            </span>
            <h2>Your next chapter starts here.</h2>
            <div className="welcome-preview-tools">
              {[
                ["Write it.", FileText, "violet"],
                ["Map it.", Workflow, "blue"],
                ["Build it.", TerminalSquare, "teal"],
              ].map(([label, Icon, tone]) => {
                const Tool = Icon as typeof FileText;
                return (
                  <div key={label as string}>
                    <span className={`tool-icon tone-${tone}`}>
                      <Tool size={22} />
                    </span>
                    <strong>{label as string}</strong>
                    <span>Make something worth sharing.</span>
                  </div>
                );
              })}
            </div>
            <div className="welcome-flow-line">
              <span>
                <Check size={12} /> One place for your work
              </span>
              <span>
                <Check size={12} /> A clear path for your ideas
              </span>
            </div>
          </div>
        </div>
      </section>
      <section className="welcome-features" id="features">
        <div className="welcome-section-intro">
          <span className="welcome-eyebrow">
            A SMALLER TOOLBAR. A BIGGER PICTURE.
          </span>
          <h2>
            Everything you need.
            <br />
            Room to do more.
          </h2>
          <p>
            From a first draft to a finished diagram, keep the work moving
            without switching tools.
          </p>
        </div>
        <div className="welcome-feature-grid">
          {features.map(({ title, body, icon: Icon, href, tone }) => (
            <Link key={title} href={href}>
              <span className={`tool-icon tone-${tone}`}>
                <Icon size={23} />
              </span>
              <h3>{title}</h3>
              <p>{body}</p>
              <span className="small-link mt-5">
                Take a look <ArrowUpRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section id="pricing" className="welcome-pricing">
        <div className="welcome-section-intro text-center">
          <span className="welcome-eyebrow justify-center">
            A LITTLE ROOM TO GROW
          </span>
          <h2>A plan for your next chapter.</h2>
          <p className="mx-auto">
            Start small. Make something great. Find the space that fits your
            work.
          </p>
        </div>
        <div className="welcome-plan-grid">
          {plans.map(([name, price, items]) => (
            <div
              key={name}
              className={`welcome-plan ${name === "Pro" ? "featured" : ""}`}
            >
              <div className="flex items-center justify-between">
                <h3>{name}</h3>
                {name === "Pro" && (
                  <span className="plan-badge">MORE POSSIBILITIES</span>
                )}
              </div>
              <p className="plan-price">
                {price}
                <span> / month</span>
              </p>
              <ul>
                {items.map((item) => (
                  <li key={item}>
                    <Check size={13} />
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                href="/login"
                className={`${name === "Pro" ? "button-primary" : "button-secondary"} mt-6 w-full`}
              >
                Get started <ArrowRight size={14} />
              </Link>
            </div>
          ))}
        </div>
      </section>
      <section id="faq" className="welcome-faq">
        <span className="welcome-eyebrow">A FEW GOOD QUESTIONS</span>
        <h2>Before you find your flow.</h2>
        {faqs.map(([question, answer]) => (
          <details key={question}>
            <summary>
              {question}
              <span>+</span>
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>
      <footer className="welcome-footer">
        <Brand />
        <span>Your ideas, connected.</span>
        <span>© {new Date().getFullYear()} DocuFlow</span>
      </footer>
    </div>
  );
}
