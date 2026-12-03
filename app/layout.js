import './globals.css';

export const metadata = {
  title: 'Notes - Simple Voice-Enabled Notebook',
  description: 'Create, pin, favorite, search, and dictate notes in a clean focused workspace.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#eef3fa' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0f18' },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="light">
      <body>{children}</body>
    </html>
  );
}