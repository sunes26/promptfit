import { Button } from "@/components/ui/Button";
import { Container } from "@/components/layout/Container";

export interface NextStepBandProps {
  title: string;
  text: string;
  href: string;
  label: string;
}

/** 목록 아래 "다음에 할 일" 띠: 처음 해 볼 것 한 가지와 이어지는 가이드 버튼. */
export function NextStepBand({ title, text, href, label }: NextStepBandProps) {
  return (
    <section aria-labelledby="next-step-title" className="mt-16 bg-accent-weak py-10">
      <Container className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="next-step-title" className="text-h4 font-bold text-text-primary">
            {title}
          </h2>
          <p className="mt-1 text-body text-text-secondary">{text}</p>
        </div>
        <Button href={href} size="lg" className="shrink-0">
          {label}
        </Button>
      </Container>
    </section>
  );
}
