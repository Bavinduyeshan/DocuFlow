import Link from "next/link";
import { Layers2 } from "lucide-react";

export default function Brand() {
  return (
    <Link href="/" className="brand" aria-label="DocuFlow home">
      <span className="brand-symbol">
        <Layers2 size={21} strokeWidth={2} />
      </span>
      <span>
        docu<span className="font-normal">flow</span>
        <span className="brand-period">.</span>
      </span>
    </Link>
  );
}
