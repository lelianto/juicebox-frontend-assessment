export const tutorialSlides = [
  {
    lead: "Professionals around the world shared how they feel about",
    detail: "technology and I’ve listened. Now it’s your turn.",
  },
  {
    lead: "I’ll ask you a handful of meaningful questions",
    detail: "and compare your responses with people in your industry.",
  },
  {
    lead: "You’ll get insights into current industry sentiments",
    detail: "and a reality check about technology in a few minutes. Deal? Great!",
  },
] as const;

type Step = "home" | "tutorial" | "name" | "email" | "result";
type Field = "name" | "email";

export type Flow = {
  step: Step;
  slide: number;
  answers: Record<Field, string>;
  error: string;
};

type FlowEvent =
  | { type: "start" | "next" | "back" | "reset" }
  | { type: "select-slide"; slide: number }
  | { type: "edit" | "submit"; value: string };

export const initialFlow: Flow = {
  step: "home",
  slide: 0,
  answers: { name: "", email: "" },
  error: "",
};

const lastSlide = tutorialSlides.length - 1;
const emailLocalPart = /^[a-z\d!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z\d!#$%&'*+/=?^_`{|}~-]+)*$/i;
const domainLabel = /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i;

function previousStep(flow: Flow): Flow {
  switch (flow.step) {
    case "home":
      return flow;
    case "tutorial":
      return flow.slide === 0
        ? { ...flow, step: "home" }
        : { ...flow, slide: flow.slide - 1 };
    case "name":
      return { ...flow, step: "tutorial", slide: lastSlide, error: "" };
    case "email":
      return { ...flow, step: "name", error: "" };
    case "result":
      return { ...flow, step: "email" };
  }
}

function validate(field: Field, value: string): string {
  if (field === "name") return value ? "" : "Enter your first name.";
  if (!value) return "Enter your email address.";

  const [local, domain = "", ...extraParts] = value.split("@");
  const labels = domain.split(".");
  const valid = extraParts.length === 0 && value.length <= 254 && local.length <= 64
    && emailLocalPart.test(local) && labels.length >= 2
    && labels.every((label) => domainLabel.test(label));

  return valid ? "" : "Enter a valid email address.";
}

export function updateFlow(flow: Flow, event: FlowEvent): Flow {
  switch (event.type) {
    case "reset":
      return initialFlow;
    case "start":
      return flow.step === "home" ? { ...flow, step: "tutorial" } : flow;
    case "back":
      return previousStep(flow);
    case "next":
      if (flow.step !== "tutorial") return flow;
      return flow.slide === lastSlide
        ? { ...flow, step: "name" }
        : { ...flow, slide: flow.slide + 1 };
    case "select-slide":
      return flow.step === "tutorial" &&
        Number.isInteger(event.slide) &&
        event.slide >= 0 &&
        event.slide <= lastSlide
        ? { ...flow, slide: event.slide }
        : flow;
    case "edit":
    case "submit": {
      const field = flow.step;
      if (field !== "name" && field !== "email") return flow;
      if (event.type === "edit") {
        return { ...flow, answers: { ...flow.answers, [field]: event.value }, error: "" };
      }

      const value = event.value.trim();
      const error = validate(field, value);
      const nextStep = field === "name" ? "email" : "result";
      return {
        ...flow,
        step: error ? field : nextStep,
        answers: { ...flow.answers, [field]: value },
        error,
      };
    }
  }
}
