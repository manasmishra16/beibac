import React from "react";
import { HeroSection } from "@/components/sections/HeroSection";
import { PhilosophySection } from "@/components/sections/PhilosophySection";
import { CollectionsSection } from "@/components/sections/CollectionsSection";
import { JourneySection } from "@/components/sections/JourneySection";
import { EventsSection } from "@/components/sections/EventsSection";
import { ImpactSection } from "@/components/sections/ImpactSection";
import { MomentsSection } from "@/components/sections/MomentsSection";
import { CollaborationSection } from "@/components/sections/CollaborationSection";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <PhilosophySection />
      <CollectionsSection />
      <JourneySection />
      <EventsSection />
      <ImpactSection />
      <MomentsSection />
      <CollaborationSection />
    </>
  );
}
