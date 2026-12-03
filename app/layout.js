import './globals.css';

export const metadata = {
  title: 'Notes - Simple Voice-Enabled Notebook',
  description: 'Create, pin, favorite, search, and dictate notes in a clean focused workspace.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="light">
      <body>{children}</body>
    </html>
  );
}