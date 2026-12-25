import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MaskText, Reveal, RevealImage, useSeo } from '../components/ui';
import { findArticle, JOURNAL } from '../lib/journal';
import { unsplash, unsplashSet } from '../lib/images';

const JournalArticle = () => {
  const { slug } = useParams();
  const article = findArticle(slug);
  useSeo(article?.title, article?.dek);
  if (!article) return <Navigate to="/" replace />;
  const next = JOURNAL[(JOURNAL.indexOf(article) + 1) % JOURNAL.length];

  return (
    <main className="pb-24">
      <header className="frame pb-12 pt-36 lg:pt-44">
        <p className="eyebrow">The Style Journal · {article.kicker} · {article.read}</p>
        <MaskText as="h1" lines={[article.title]} className="display-lg mt-6 max-w-4xl" animateOnMount />
        <p className="mt-6 max-w-xl text-lg text-walnut">{article.dek}</p>
      </header>
      <RevealImage src={unsplash(article.image, 1800)} srcSet={unsplashSet(article.image, [800, 1200, 1800])} sizes="100vw" alt={article.title} className="frame aspect-[16/9] !px-0 lg:aspect-[21/9]" eager />
      <article className="frame mt-16 grid lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7 lg:col-start-4">
          {article.body.map((p, i) => (
            <Reveal key={i}>
              <p className={`leading-[1.85] text-espresso/85 ${i === 0 ? 'font-display text-2xl leading-snug text-espresso' : 'text-[1.05rem]'}`}>{p}</p>
            </Reveal>
          ))}
          <Link to={article.shop} className="btn-primary mt-6">Shop the edit <ArrowRight size={15} /></Link>
        </div>
      </article>
      <section className="frame mt-24 border-t border-line pt-12">
        <p className="eyebrow">Read next</p>
        <Link to={`/journal/${next.slug}`} className="group mt-4 flex items-center justify-between gap-6">
          <span className="display-md transition-colors group-hover:text-mocha">{next.title}</span>
          <ArrowRight size={28} strokeWidth={1} className="shrink-0 transition-transform duration-500 group-hover:translate-x-2" />
        </Link>
      </section>
    </main>
  );
};

export default JournalArticle;
