"use client";

import { useEffect, useState } from "react";
import HeartfeltHomePage from "@/components/classic/HeartfeltHomePage";
import PersonalizedHero from "@/components/classic/PersonalizedHero";
import TrackRecommendations from "@/components/classic/TrackRecommendations";
import { isCompleteProfile, type UserProfile } from "@/lib/profile";

/**
 * The homepage renders the "Heartfelt" layout — a rebuild of the lawfic.pro
 * homepage that was live on the morning of 10 Dec 2026, before the Sept 2026
 * redesign was deployed. When the user is signed in and has completed
 * onboarding, a personalised hero banner is layered on top that greets them
 * by name and surfaces the fastest routes for their exam/job track.
 */
export default function Home() {
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (alive && data && isCompleteProfile(data)) setProfile(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return (
    <>
      {profile && <PersonalizedHero profile={profile} />}
      <TrackRecommendations />
      <HeartfeltHomePage />
    </>
  );
}