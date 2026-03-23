import './global.css';
import { Providers } from './providers';

export const metadata = {
  title: 'Maps Discovery — Find Places with AI',
  description:
    'Ask your local AI assistant to find restaurants, attractions, and more. Powered by a local LLM and Google Maps.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
