import Link from "next/link";
import { ArrowUpRight, Workflow } from "lucide-react";
import { CATALOG, DESCRIPTIONS } from "@/lib/templates";
export const metadata = { title: "Templates" };
export default function Templates() {
  const href = (template: (typeof CATALOG)[number]) =>
    `${template.kind === "erd" ? "/erd" : "/diagrams"}?template=${encodeURIComponent(template.key)}`;
  return (
    <div className="studio-page">
      <header className="studio-heading">
        <div>
          <div className="studio-eyebrow">
            YOUR NEXT IDEA, WITH A HEAD START
          </div>
          <h1>Skip the blank page.</h1>
          <p>
            Thoughtful starting points for clearer diagrams and better data
            models.
            <br />
            Make one your own. Nothing is saved until you choose to save it.
          </p>
        </div>
        <span className="tool-icon tone-violet">
          <Workflow size={21} />
        </span>
      </header>
      <div className="template-library">
        {CATALOG.map((template, index) => (
          <Link
            key={template.kind + template.key}
            href={href(template)}
            className="library-card"
          >
            <div className="library-art">
              <svg viewBox="0 0 170 100" fill="none" aria-hidden="true">
                {template.kind === "erd" ? (
                  <>
                    {[10, 98].map((x) => (
                      <g key={x}>
                        <rect
                          x={x}
                          y="15"
                          width="60"
                          height="70"
                          rx="5"
                          fill="white"
                          stroke="#c5b0dc"
                        />
                        <path
                          d={`M${x} 36h60M${x + 10} 48h25m-25 10h37m-37 10h30`}
                          stroke="#c5b0dc"
                          strokeWidth="2"
                        />
                      </g>
                    ))}
                    <path d="M70 51h28" stroke="#b599d1" strokeWidth="1.5" />
                  </>
                ) : index % 2 === 0 ? (
                  <>
                    <path
                      d="M85 29v19H34v20m51-20h51v20"
                      stroke="#bda4d7"
                      strokeWidth="1.5"
                    />
                    <rect
                      x="55"
                      y="9"
                      width="60"
                      height="22"
                      rx="5"
                      fill="#e9dff6"
                      stroke="#cab7e0"
                    />
                    <rect
                      x="10"
                      y="67"
                      width="49"
                      height="22"
                      rx="5"
                      fill="white"
                      stroke="#cab7e0"
                    />
                    <rect
                      x="111"
                      y="67"
                      width="49"
                      height="22"
                      rx="5"
                      fill="white"
                      stroke="#cab7e0"
                    />
                  </>
                ) : (
                  <>
                    <path
                      d="M34 29v60m51-60v60m51-60v60"
                      stroke="#c9b3df"
                      strokeDasharray="4 4"
                    />
                    <path
                      d="M34 49h51m0 24h51"
                      stroke="#b89bd1"
                      strokeWidth="1.5"
                    />
                    {[14, 65, 116].map((x) => (
                      <rect
                        key={x}
                        x={x}
                        y="10"
                        width="40"
                        height="22"
                        rx="4"
                        fill="#eee5f8"
                        stroke="#cbb6e1"
                      />
                    ))}
                  </>
                )}
              </svg>
            </div>
            <div className="library-card-copy">
              <span>
                {template.kind === "erd" ? "DATA MODEL" : "DIAGRAM TEMPLATE"}
              </span>
              <h2>
                {template.key}
                <ArrowUpRight size={15} />
              </h2>
              <p>{DESCRIPTIONS[template.key]}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
