'use client';
import { useState } from 'react';
import { HeroSection } from './HeroSection';
import { FeaturedGames } from './FeaturedGames';
import { TrustBadges } from './TrustBadges';

export function HomeClient() {
  const [search, setSearch] = useState('');
  return (
    <>
      <HeroSection />
      <FeaturedGames search={search} onSearchChange={setSearch} />
      <TrustBadges />
    </>
  );
}
