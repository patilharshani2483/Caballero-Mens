import { PageHeader, useSeo } from './ui';

const LegalPage = ({ title, updated, sections }) => {
  useSeo(title);
  return (
    <main className="pb-24">
      <PageHeader eyebrow={`Last updated: ${updated}`} title={title} />
      <div className="frame grid border-t border-line pt-12 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7 lg:col-start-4">
          {sections.map((s) => (
            <section key={s.title}>
              <h2 className="font-display text-2xl">{s.title}</h2>
              <p className="mt-3 leading-relaxed text-walnut">{s.body}</p>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
};

export default LegalPage;
