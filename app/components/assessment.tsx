"use client";

import { useEffect, useReducer, useRef, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import wordmark from "../../public/juicebox-wordmark.png";
import { initialFlow, updateFlow } from "../flow";
import { Field } from "./field";
import { Artwork, useReducedMotion, useSmoothScroll } from "./motion";

const loadTutorial = () => import("./tutorial").then((module) => module.Tutorial);
const Tutorial = dynamic(loadTutorial);

function preloadTutorial() {
  void loadTutorial().catch(() => {
    // A speculative request should not interrupt the current screen.
  });
}

export function Assessment() {
  const [flow, send] = useReducer(updateFlow, initialFlow);
  const [showSummary, setShowSummary] = useState(false);
  const [isTutorialPending, startTutorialTransition] = useTransition();
  const stage = useRef<HTMLElement>(null);
  const focusedScreen = useRef("home");
  const reduced = useReducedMotion();
  const smoothScroll = useSmoothScroll(reduced);

  const { step, slide, answers, error } = flow;

  useEffect(() => {
    const current = stage.current;
    if (!current) return;

    const screen = showSummary ? "summary" : step;
    if (focusedScreen.current !== screen) {
      focusedScreen.current = screen;
      if (smoothScroll.current) smoothScroll.current.scrollTo(0);
      else window.scrollTo(0, 0);
      current.querySelector<HTMLElement>("[data-step-focus]")?.focus({ preventScroll: true });
    }
  }, [step, showSummary, smoothScroll]);

  function restart() {
    setShowSummary(false);
    send({ type: "reset" });
  }

  function back() {
    if (showSummary) setShowSummary(false);
    else send({ type: "back" });
  }

  return (
    <div className={`experience experience--${step}`} data-tutorial-slide={step === "tutorial" ? slide : undefined}>
      <header className="topbar">
        {step !== "home" && (
          <button className="icon-button back-button" type="button" onClick={back} aria-label="Back">
            <span className="arrow arrow--left" aria-hidden="true" />
          </button>
        )}
        <Image className="wordmark" src={wordmark} alt="juicebox" width={124} height={30} loading="eager" unoptimized />
        <button className="icon-button restart-button" type="button" onClick={restart} aria-label="Restart">
          <span className="restart-icon" aria-hidden="true"><span /><span /></span>
        </button>
      </header>

      <main className="stage" ref={stage} id="assessment" aria-label="Technology reality check">
        {step === "home" && (
          <>
            <div className="stage-main home-main">
              <Artwork variant="home" reduced={reduced} />
              <h1 className="home-heading" tabIndex={-1} data-step-focus>
                Compare your thoughts on <em>technology</em> with current industry opinions.
              </h1>
            </div>
            <footer className="stage-footer">
              <button
                className="action action--primary"
                type="button"
                onPointerEnter={preloadTutorial}
                onFocus={preloadTutorial}
                onClick={() => startTutorialTransition(() => send({ type: "start" }))}
                aria-busy={isTutorialPending}
                disabled={isTutorialPending}
              >
                {isTutorialPending ? "Loading…" : "Get a reality check"}
              </button>
            </footer>
          </>
        )}

        {step === "tutorial" && (
          <Tutorial
            slide={slide}
            select={(selected) => send({ type: "select-slide", slide: selected })}
            advance={() => send({ type: "next" })}
            reduced={reduced}
          />
        )}

        {(step === "name" || step === "email") && (
          <Field
            key={step}
            field={step}
            value={answers[step]}
            error={error}
            onEdit={(value) => send({ type: "edit", value })}
            onSubmit={(value) => send({ type: "submit", value })}
            reduced={reduced}
          />
        )}

        {step === "result" && (
          <>
            <div className="stage-main compact-main">
              <Artwork variant="result" reduced={reduced} />
              {showSummary ? (
                <>
                  <h1 className="compact-heading" tabIndex={-1} data-step-focus>Your details</h1>
                  <dl className="summary">
                    <div><dt>First name</dt><dd>{answers.name}</dd></div>
                    <div><dt>Email address</dt><dd>{answers.email}</dd></div>
                  </dl>
                </>
              ) : (
                <>
                  <h1 className="compact-heading" tabIndex={-1} data-step-focus>
                    Thanks, {answers.name}! Now, it’s time to get a reality check.
                  </h1>
                  <p className="result-note">This will take 2–3 minutes.</p>
                </>
              )}
            </div>
            <footer className="stage-footer">
              <button className="action action--light" type="button" onClick={showSummary ? restart : () => setShowSummary(true)}>
                {showSummary ? "Start over" : "Continue"}
              </button>
            </footer>
          </>
        )}
      </main>
    </div>
  );
}
