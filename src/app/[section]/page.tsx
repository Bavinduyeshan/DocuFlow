export default async function Section({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return (<div className="mx-auto max-w-xl pt-24 text-center"><h1 className="text-2xl font-bold capitalize text-ink">{section.replace(/-/g, " ")}</h1>
    <p className="mt-2 text-slate-500">This studio is not built yet. Use Documents or PDF Tools in the meantime.</p></div>);
}
