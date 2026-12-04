import '../../globals.css';
import { draftMode } from 'next/headers';
import Bootstrap from 'src/Bootstrap';

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ site: string; locale: string }>;
}) {
  const { site, locale } = await params;
  const { isEnabled } = await draftMode();

  return (
    <html lang={locale}>
      <body>
        <Bootstrap siteName={site} isPreviewMode={isEnabled} />
        {children}
      </body>
    </html>
  );
}