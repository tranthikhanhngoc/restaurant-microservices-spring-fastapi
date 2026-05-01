import React from 'react';
import MenuSlider from '../components/shared/MenuSlider';
import FoodStories from '../components/home/FoodStories';
import FounderQuote from '../components/home/FounderQuote';
import OurCommitment from '../components/home/OurCommitment';
import GuestTestimonials from '../components/home/GuestTestimonials';
import JoinUs from '../components/home/JoinUs';
import ScrollReveal from '../components/shared/ScrollReveal';

const Home = () => {
  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <main className="overflow-hidden">
      {/* Hero slider – không cần animation (đã có hiệu ứng riêng) */}
      <MenuSlider onScrollToSection={scrollToSection} />

      {/* FoodStories – trượt lên từ dưới */}
      <ScrollReveal variant="fadeUp" duration={0.75} distance={48}>
        <FoodStories />
      </ScrollReveal>

      {/* FounderQuote – trượt từ phải sang */}
      <ScrollReveal variant="fadeRight" duration={0.8} distance={60} delay={0.05}>
        <FounderQuote />
      </ScrollReveal>

      {/* OurCommitment – scale + fade */}
      <ScrollReveal variant="scaleUp" duration={0.75} delay={0.05}>
        <OurCommitment />
      </ScrollReveal>

      {/* GuestTestimonials – trượt lên */}
      {/* <ScrollReveal variant="fadeUp" duration={0.75} distance={40} delay={0.05}>
        <GuestTestimonials />
      </ScrollReveal> */}

      {/* JoinUs – trượt từ trái */}
      {/* <ScrollReveal variant="fadeLeft" duration={0.8} distance={56} delay={0.05}>
        <JoinUs />
      </ScrollReveal> */}
    </main>
  );
};

export default Home;
