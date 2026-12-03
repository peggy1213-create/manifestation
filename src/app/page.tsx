import { getTranslations } from 'next-intl/server';

export default async function Home() {
  const t = await getTranslations('placeholder');

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-bold sm:text-4xl">
        <span className="highlight-honey">{t('headline')}</span>
      </h1>
      <p className="text-base text-ink/80">{t('note')}</p>
    </main>
  );
}
