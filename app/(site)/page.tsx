import { Hero } from "@/components/home/hero";
import { TrustStrip } from "@/components/home/trust-strip";
import { HowItWorks } from "@/components/home/how-it-works";
import { ServiceShowcase } from "@/components/home/service-showcase";
import { ServicesGrid } from "@/components/home/services-grid";
import { BeforeAfter } from "@/components/home/before-after";
import { Testimonials } from "@/components/home/testimonials";
import { Faq } from "@/components/home/faq";
import { CtaFinale } from "@/components/home/cta-finale";
import { JsonLd } from "@/components/seo/json-ld";
import { getHomeData } from "@/lib/home/data";
import { localBusinessLd } from "@/lib/seo/json-ld";

// Static + revalidated. Admin edits call revalidatePath, so changes are
// immediate; this is just a safety net.
export const revalidate = 3600;

// Title and description come from the root layout's defaults.
export const metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const { services, featured, heroSlides, showcase } = await getHomeData();

  return (
    <>
      <JsonLd data={localBusinessLd()} />
      <Hero slides={heroSlides} />
      <TrustStrip />
      <HowItWorks />
      <ServiceShowcase panels={showcase} />
      <ServicesGrid services={services} />
      <BeforeAfter items={featured} />
      <Testimonials />
      <Faq />
      <CtaFinale />
    </>
  );
}
