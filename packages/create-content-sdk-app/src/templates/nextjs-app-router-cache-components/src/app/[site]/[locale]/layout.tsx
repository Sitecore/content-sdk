import '../../globals.css';
import { draftMode } from 'next/headers';
import { Suspense } from 'react';
import Bootstrap from 'src/Bootstrap';

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ site: string; locale: string }>;
}) {
  const { site, locale } = await params;

  return (
    <html lang={locale}>
      <body>
        <Suspense fallback={null}>
          <Bootstrap siteName={site} isPreviewMode={(await draftMode()).isEnabled} />
        </Suspense>
        {children}
      </body>
    </html>
  );
}