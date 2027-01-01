import { getAllLongGuides, getLongGuideCount } from "@/lib/long-guides-reader";
import GuideLibraryCtaForm from "@/components/marketing/guide-library-cta-form";

// The homepage's "Get every Guide — free" band (Main.dc.html). Starts the
// same account-creation flow as the Long Guide gate's email step
// (components/marketing/deep-dive-gate.tsx), just with no specific guide
// slug attached - app/api/docs/account-gate/route.ts accepts that and sends
// the visitor to /account/library once they finish. Headline count and the
// three preview-card columns are pulled live from Strapi.
export default async function GuideLibraryCta() {
  const [count, guides] = await Promise.all([getLongGuideCount(), getAllLongGuides()]);
  const previewTitles = guides.slice(0, 9).map((g) => g.title);
  const columns = [previewTitles.slice(0, 3), previewTitles.slice(3, 6), previewTitles.slice(6, 9)];

  return (
    <div className="bg-brand-gradient py-20 text-white sm:py-24">
      <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-12 px-4 sm:px-8 lg:grid-cols-2">
        <div>
          <h2 className="font-heading text-3xl font-medium tracking-tight">
            {count > 0
              ? `${count} guides on everything from meltdowns to teen autonomy — all free, the second you sign up.`
              : "Guides on everything from meltdowns to teen autonomy — all free, the second you sign up."}
          </h2>
          <p className="mt-4 max-w-md text-sm text-white/80">
            Create a free account and unlock the full research-backed library: a Long Guide and a
            Quick Guide for every topic, from ADHD to teen autonomy.
          </p>
          <GuideLibraryCtaForm />
        </div>

        {previewTitles.length > 0 && (
          <div className="hidden grid-cols-3 gap-5 lg:grid">
            {columns.map((column, col) => (
              <div key={col} className="flex flex-col gap-5">
                {column.map((title) => (
                  <div
                    key={title}
                    className="rounded-xl bg-white/10 p-6 text-base font-bold leading-snug text-white"
                  >
                    {title}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
