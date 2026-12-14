"use client";

import { useEffect, useState } from "react";
import type { Swiper as SwiperInstance } from "swiper";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import { tutorialSlides } from "../flow";
import { Artwork } from "./motion";

export function Tutorial({ slide, select, advance, reduced }: {
  slide: number;
  select: (index: number) => void;
  advance: () => void;
  reduced: boolean;
}) {
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);
  const duration = reduced ? 0 : 330;
  const isLast = slide === tutorialSlides.length - 1;

  useEffect(() => {
    if (swiper && !swiper.destroyed && swiper.activeIndex !== slide) {
      swiper.slideTo(slide, duration);
    }
  }, [duration, slide, swiper]);

  return (
    <>
      <div className="stage-main tutorial-main" role="region" aria-label="Walkthrough" aria-roledescription="carousel">
        <Swiper
          className="tutorial-swiper"
          initialSlide={slide}
          onSwiper={setSwiper}
          onSlideChange={(instance) => select(instance.activeIndex)}
          speed={duration}
          aria-live="polite"
        >
          {tutorialSlides.map(({ lead, detail }, index) => (
            <SwiperSlide key={lead} aria-hidden={slide !== index}>
              <Artwork variant="tutorial" reduced={reduced} />
              <h1 className="tutorial-heading" data-step-focus={slide === index ? "" : undefined} tabIndex={-1}>
                {lead} <span className="tutorial-detail">{detail}</span>
              </h1>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
      <footer className="stage-footer">
        <div className="pagination" role="group" aria-label="Walkthrough slides">
          {tutorialSlides.map((_, index) => (
            <button
              key={index}
              type="button"
              className="pagination-dot"
              aria-label={`Slide ${index + 1} of ${tutorialSlides.length}`}
              aria-current={slide === index ? "step" : undefined}
              onClick={() => select(index)}
            />
          ))}
        </div>
        <button
          className={`action ${isLast ? "action--light" : "action--outline"}`}
          type="button"
          onClick={advance}
        >
          {isLast ? "Get started" : "Continue"}
        </button>
      </footer>
    </>
  );
}
