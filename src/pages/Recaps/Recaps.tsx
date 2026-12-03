import { useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { NavBar } from '../../components/NavBar/NavBar';
import { BottomNavbar } from '../../components/BottomNavbar/BottomNavbar';
import Button from '../../components/Button/Button';
import * as apiQueries from '../../api/useApiQueries';
import { AuthContext } from '../Auth/AuthContext/AuthContext';
import { WrappedPlayer } from './wrapped/WrappedPlayer';
import { DEMO_RECAP } from './wrapped/demoRecap';
import { buildMealImageResolver } from './wrapped/mealImages';
import { buildHistoryInsights } from './wrapped/history';
import { buildDemoHistory } from './wrapped/demoHistory';
import './wrapped/wrapped.css';

export { RecapCard, type RecapCardProps } from './RecapCard';
export { WrappedPlayer, type WrappedPlayerProps } from './wrapped/WrappedPlayer';

const DEV_TUNNEL_SUFFIXES = ['.ngrok-free.app', '.ngrok-free.dev', '.ngrok.app', '.ngrok.dev', '.ngrok.io'];

/** `?demo=wrapped` on a local dev host (or an ngrok tunnel to one) plays the demo story without real data. */
function isLocalDemo(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  const isLocal =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.localhost') ||
    DEV_TUNNEL_SUFFIXES.some((suffix) => host.endsWith(suffix));
  return isLocal && new URLSearchParams(window.location.search).get('demo') === 'wrapped';
}

function CookingLoader() {
  return (
    <div
      data-testid="recap-loading"
      role="status"
      className="wr-root fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-[#06281b] px-6 text-center text-[#F7F3E8]"
    >
      <div className="relative" aria-hidden="true">
        <div className="absolute -top-10 left-1/2 flex -translate-x-1/2 gap-3">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="wr-steam block h-8 w-1.5 rounded-full bg-white/60"
              style={{ animationDelay: `${i * 0.4}s` }}
            />
          ))}
        </div>
        <div className="wr-float text-7xl">🍲</div>
      </div>
      <div>
        <p className="wr-display text-3xl">Cooking up your year…</p>
        <p className="mt-2 text-sm text-[#F7F3E8]/70">Counting plates, weighing peppers, judging your choices.</p>
      </div>
    </div>
  );
}

export function Recaps() {
  const navigate = useNavigate();
  const auth = useContext(AuthContext);
  const year = useMemo(() => new Date().getFullYear(), []);
  const demo = useMemo(() => isLocalDemo(), []);

  const recapQuery = apiQueries.useTasteProfileRecapQuery({ year }, { enabled: !demo });
  // The meal library gives us real photos for every dish, including ones a card only names.
  // It never blocks the story: plates upgrade from illustrations as soon as it arrives.
  const mealsQuery = apiQueries.useMealsQuery();
  const meals = mealsQuery?.data?.meals;
  const resolveMealImage = useMemo(() => buildMealImageResolver(meals), [meals]);

  // Day-by-day selections power the extra photo scenes. If they fail, the story simply skips them.
  const historyQuery = apiQueries.useYearMealHistoryQuery(year, { enabled: !demo });
  const historyWeeks = historyQuery?.data;
  const history = useMemo(
    () => buildHistoryInsights(demo ? buildDemoHistory(year) : historyWeeks, year),
    [demo, historyWeeks, year],
  );

  const recapData = demo ? DEMO_RECAP : recapQuery?.data;
  // Wait for history too, so scenes don't appear mid-story
  const isLoading = !demo && (Boolean(recapQuery?.isLoading) || Boolean(historyQuery?.isLoading));
  const isError = !demo && Boolean(recapQuery?.isError);
  const cards = Array.isArray(recapData?.cards) ? recapData.cards : [];

  const close = () => navigate('/activities');

  if (isLoading) return <CookingLoader />;

  if (isError || cards.length === 0) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col bg-app-bg pb-28 text-text-primary font-sans">
        <NavBar title="Edziban Wrapped" backUrl="/activities" />
        <div className="flex flex-1 flex-col px-4 pt-4 sm:px-6">
          <div
            data-testid="recap-empty-state"
            className="mx-auto my-auto flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-border bg-surface p-8 text-center shadow-2xs"
          >
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary-light text-primary">
              <Sparkles size={28} />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-bold text-text-primary sm:text-xl">Your Wrapped is still cooking</h1>
              <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
                Keep selecting your weekly meals to unlock your {year} Wrapped: your taste personality, your taste
                twin and where you rank in the office.
              </p>
            </div>
            <div className="pt-2">
              <Button
                variant="primary"
                size="sm"
                icon={<ArrowLeft size={16} />}
                label="Back to Home"
                onClick={close}
              />
            </div>
          </div>
        </div>
        <BottomNavbar />
      </main>
    );
  }

  return (
    <WrappedPlayer
      cards={cards}
      year={year}
      userName={auth?.profile?.user?.name ?? null}
      onClose={close}
      resolveMealImage={resolveMealImage}
      history={history}
    />
  );
}

export default Recaps;
