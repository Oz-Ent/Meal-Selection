import { useContext, useMemo } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { NavBar } from '../../components/NavBar/NavBar';
import { BottomNavbar } from '../../components/BottomNavbar/BottomNavbar';
import Button from '../../components/Button/Button';
import { AuthContext } from '../Auth/AuthContext/AuthContext';
import { WrappedPlayer } from './wrapped/WrappedPlayer';
import { resolveRecapYear, useRecapStoryData } from './useRecapStoryData';
import './wrapped/wrapped.css';

export { RecapCard, type RecapCardProps } from './RecapCard';
export { WrappedPlayer, type WrappedPlayerProps } from './wrapped/WrappedPlayer';
export { GradientBackground, type GradientBackgroundProps } from './components/GradientBackground';

export interface RecapsProps {
  year?: number;
  backUrl?: string;
}

export function Recaps({ year: propYear, backUrl = '/activities' }: RecapsProps = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { year: yearParam } = useParams<{ year?: string }>();
  const [searchParams] = useSearchParams();
  const auth = useContext(AuthContext);

  const year = useMemo(
    () => resolveRecapYear(yearParam ?? searchParams.get('year'), propYear),
    [yearParam, searchParams, propYear],
  );

  const resolvedBackUrl =
    (location.state as { backUrl?: string } | null)?.backUrl ?? backUrl;

  const { cards, history, resolveMealImage, isLoading, isError } = useRecapStoryData(year);

  const close = () => navigate(resolvedBackUrl);

  if (!isLoading && (isError || cards.length === 0)) {
    const backLabel = resolvedBackUrl.startsWith('/account/recaps')
      ? 'Back to Recaps'
      : 'Back to Home';

    return (
      <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col bg-app-bg pb-28 text-text-primary font-sans">
        <NavBar title={`Edziban Wrapped ${year}`} backUrl={resolvedBackUrl} onBackClick={close} />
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
                label={backLabel}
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
      isLoading={isLoading}
    />
  );
}

export default Recaps;
