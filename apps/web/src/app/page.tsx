import { Navbar } from '@/components/public/Navbar';
import { Footer } from '@/components/public/Footer';
import { HomeClient } from '@/components/public/HomeClient';

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <HomeClient />
      <Footer />
    </div>
  );
}
