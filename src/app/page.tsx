import {
  getHomepageSections, getActiveHeroBanner, getProducts, getBestSellers,
  getGiftSets, getFeaturedReviews,
} from '@/lib/queries';
import { Hero } from '@/components/home/hero';
import { ShopTheWorld } from '@/components/home/shop-the-world';
import { ProductRail } from '@/components/home/product-rail';
import { CampaignBand } from '@/components/home/campaign-band';
import { GiftSetsBand } from '@/components/home/gift-sets-band';
import { TrustBand } from '@/components/home/trust-band';
import { StoryBand } from '@/components/home/story-band';
import { ReviewsBand } from '@/components/home/reviews-band';
import { NewsletterBand } from '@/components/home/newsletter-band';
import { SetupNotice } from '@/components/home/setup-notice';


const CAMPAIGN_CATEGORY: Record<string, string> = {
  watches: 'watches', fragrance: 'fragrance', attar: 'attar', eyewear: 'eyewear',
};

export default async function HomePage() {
  const [sections, banner] = await Promise.all([getHomepageSections(), getActiveHeroBanner()]);

  // No sections at all means the database is unreachable or unseeded — say so
  // plainly rather than serving an empty page.
  if (!sections.length) return <SetupNotice />;

  const by = (k: string) => sections.find((s) => s.key === k);

  // Every section is CMS-driven: disabled sections simply never load their data.
  const [featured, newArrivals, best, giftSets, reviews, watches, fragrance, attar, eyewear] =
    await Promise.all([
      by('featured') ? getProducts({ featured: true, limit: by('featured')!.config?.limit ?? 8 }) : null,
      by('new') ? getProducts({ newArrival: true, sort: 'newest', limit: by('new')!.config?.limit ?? 8 }) : null,
      by('best') ? getBestSellers(by('best')!.config?.limit ?? 8) : null,
      by('giftsets') ? getGiftSets(3) : null,
      by('reviews') ? getFeaturedReviews(by('reviews')!.config?.limit ?? 6) : null,
      by('watches') ? getProducts({ categorySlug: 'watches', limit: 4 }) : null,
      by('fragrance') ? getProducts({ categorySlug: 'fragrance', limit: 4 }) : null,
      by('attar') ? getProducts({ categorySlug: 'attar', limit: 4 }) : null,
      by('eyewear') ? getProducts({ categorySlug: 'eyewear', limit: 4 }) : null,
    ]);

  const campaignData: Record<string, typeof watches> = { watches, fragrance, attar, eyewear };

  return (
    <>
      {sections.map((s, idx) => {
        switch (s.key) {
          case 'hero':
            return <Hero key={s.id} section={s} banner={banner} />;
          case 'shop_world':
            return <ShopTheWorld key={s.id} section={s} />;
          case 'featured':
            return <ProductRail key={s.id} kicker={s.kicker} title={s.title} subtitle={s.subtitle}
              ctaLabel={s.cta_label} ctaUrl={s.cta_url} products={featured?.products ?? []} priority />;
          case 'watches': case 'fragrance': case 'attar': case 'eyewear': {
            const data = campaignData[CAMPAIGN_CATEGORY[s.key]];
            return <CampaignBand key={s.id} section={s} products={data?.products ?? []} flip={idx % 2 === 1} />;
          }
          case 'new':
            return <ProductRail key={s.id} kicker={s.kicker} title={s.title} subtitle={s.subtitle}
              ctaLabel={s.cta_label} ctaUrl={s.cta_url} products={newArrivals?.products ?? []} />;
          case 'best':
            return <ProductRail key={s.id} kicker={s.kicker} title={s.title} subtitle={s.subtitle}
              ctaLabel={s.cta_label} ctaUrl={s.cta_url} products={best ?? []} />;
          case 'giftsets':
            return <GiftSetsBand key={s.id} section={s} sets={giftSets ?? []} />;
          case 'story':
            return <StoryBand key={s.id} section={s} />;
          case 'trust':
            return <TrustBand key={s.id} section={s} />;
          case 'reviews':
            return <ReviewsBand key={s.id} section={s} reviews={reviews ?? []} />;
          case 'newsletter':
            return <NewsletterBand key={s.id} section={s} />;
          default:
            return null;
        }
      })}
    </>
  );
}
