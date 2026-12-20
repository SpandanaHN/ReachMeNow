import { useScrollAnimation } from '../hooks/useScrollAnimation';

export default function TrustedBy() {
  const anim = useScrollAnimation(0.1);

  const companies = [
    "TechCrunch",
    "Y Combinator",
    "Sequoia",
    "Accel",
    "Notion",
    "Stripe",
    "Vercel",
    "Linear"
  ];

  return (
    <section className="relative pt-16 pb-12 sm:pb-16 bg-[#FAF8F3] dark:bg-dark-bg">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-12">
        <div ref={anim.ref} className={`text-center mb-8 transition-all duration-700 ${anim.isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <p className="text-gray dark:text-text-secondary text-xs sm:text-sm font-medium uppercase tracking-widest">
            Trusted by 2,000+ professionals
          </p>
        </div>

        {/* Scrolling logos */}
        <div className="relative overflow-hidden">
          {/* Gradient masks */}
          <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-[#FAF8F3] dark:from-dark-bg to-transparent z-10"></div>
          <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-[#FAF8F3] dark:from-dark-bg to-transparent z-10"></div>

          {/* Scrolling container */}
          <div className="flex animate-scroll">
            {[...companies, ...companies].map((company, index) => (
              <div
                key={index}
                className="flex-shrink-0 mx-8 sm:mx-12"
              >
                <span className="text-dark/30 dark:text-text-secondary font-bold text-lg sm:text-xl whitespace-nowrap hover:text-dark/50 dark:hover:text-text-primary transition-colors">
                  {company}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
