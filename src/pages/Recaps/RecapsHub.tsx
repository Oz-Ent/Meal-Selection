import RecapLogo from '../../assets/recap/26RecapLabel.webp';
import { useNavigate } from 'react-router-dom';
import NavBar from '../../components/NavBar/NavBar';
import PageHeader from '../../components/PageHeader/PageHeader';
import { ArrowRight } from 'lucide-react';
import { primeRecapAudio } from './wrapped/personalityMusic';
import { requestDeviceSensorPermissions } from './wrapped/useDeviceTilt';

interface RecapYearEntry {
  year: number;
  title: string;
  subtitle: string;
  badge: string;
  gradientClass: string;
  buttonLabel: string;
}

const RECAP_YEARS: RecapYearEntry[] = [
  {
    year: 2026,
    title: '2026 Recap',
    subtitle: 'Your 2026 plates, favorite pairings, and office taste ranking.',
    badge: 'Latest',
    gradientClass: 'from-[#004e2b] via-[#134025] to-[#00a832]',
    buttonLabel: 'View 2026 Recap',
  },
];

/** Central hub displaying the 2026 Edziban Wrapped recap card. */
export function RecapsHub() {
  const navigate = useNavigate();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col bg-app-bg pb-12 text-text-primary font-sans">
      <NavBar
        title="Recaps"
        backUrl="/account"
        onBackClick={() => navigate('/account')}
      />

      <div className="flex flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <PageHeader
          title="Your Yearly Recaps"
          description="Pick a year below to replay your Edziban Wrapped story."
        />

        <section
          aria-label="Yearly recaps"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {RECAP_YEARS.map((entry) => (
            <button
              key={entry.year}
              type="button"
              data-testid={`recap-year-card-${entry.year}`}
              aria-label={entry.buttonLabel}
              onClick={() => {
                primeRecapAudio();
                void requestDeviceSensorPermissions();
                navigate(`/account/recaps/${entry.year}`);
              }}
              className={`group relative flex flex-col justify-between gap-6 border border-border rounded-2xl  p-6 text-left text-white shadow-sm transition-all hover:shadow-md active:scale-[0.99] cursor-pointer`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
              >
                <span className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/10 blur-xl transition-transform duration-300 group-hover:scale-125" />
              </span>

              <img
                src={RecapLogo}
                alt=""
                aria-hidden="true"
                draggable={false}
                data-testid={`recap-year-logo-${entry.year}`}
                className="pointer-events-none absolute right-2 bottom-0 z-20 h-[115%] w-auto select-none object-contain drop-shadow-xl "
              />

              <div className="relative z-10 max-w-[65%] space-y-1.5">
                <h2 className="text-xl font-bold tracking-tight text-text-primary">
                  {entry.title}
                </h2>
                <p className="text-xs leading-relaxed text-text-secondary flex flex-row items-center gap-1">
                  {entry.buttonLabel} <ArrowRight size={12}/>
                </p>
              </div>
            </button>
          ))}
        </section>
      </div>
    </main>
  );
}

export default RecapsHub;
