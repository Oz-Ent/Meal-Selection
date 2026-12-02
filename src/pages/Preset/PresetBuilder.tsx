import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { NavBar } from '../../components/NavBar/NavBar';
import { MealSelectionView, type DaySelectionValue } from '../../components/MealSelectionView/MealSelectionView';
import { BottomToast, type ToastType } from '../../components/BottomToast/BottomToast';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import Modal from '../../components/Modal/Modal';
import Button from '../../components/Button/Button';
import InputField from '../../components/InputField/InputField';
import EmptyState from '../../components/EmptyState/EmptyState';

import {
  useCreatePresetMutation,
  useMenuDaysQuery,
  useMenuMealsQuery,
  useMenuQuery,
} from '../../api/useApiQueries';
import { useAuth } from '../Auth/useAuth/useAuth';
import type { MenuDay } from '../../api/Services/MenuServices';

export function PresetBuilder() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{ menuId?: string }>();
  const [searchParams] = useSearchParams();
  const menuId = Number(params.menuId) || Number(searchParams.get('menuId')) || 0;
  const { profile } = useAuth();
  const userId = profile?.user?.id;
  const [currentDayIndex, setCurrentDayIndex] = useState(0);
  const [selections, setSelections] = useState<Record<number, DaySelectionValue>>({});

  const presetDraftKey = `draft_preset_selections_${userId || 'user'}_${menuId}`;
  const hasRestoredDraftRef = useRef(false);

  useEffect(() => {
    if (hasRestoredDraftRef.current) return;
    try {
      const saved = localStorage.getItem(presetDraftKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          setSelections((prev) => (Object.keys(prev).length === 0 ? parsed : prev));
        }
      }
    } catch {
      // Ignore
    }
    hasRestoredDraftRef.current = true;
  }, [presetDraftKey]);

  useEffect(() => {
    if (!hasRestoredDraftRef.current) return;
    try {
      if (Object.keys(selections).length > 0) {
        localStorage.setItem(presetDraftKey, JSON.stringify(selections));
      } else {
        localStorage.removeItem(presetDraftKey);
      }
    } catch {
      // Ignore
    }
  }, [presetDraftKey, selections]);
  const [isNameModalOpen, setIsNameModalOpen] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{
    isOpen: boolean;
    type: ToastType;
    message: string;
  }>({
    isOpen: false,
    type: 'success',
    message: '',
  });

  const menuQuery = useMenuQuery(menuId);
  const menuDaysQuery = useMenuDaysQuery(menuId);
  const menuDayMealsQuery = useMenuMealsQuery(menuId, userId);
  const createPresetMutation = useCreatePresetMutation();

  const menu = menuQuery.data;
  const menuDays: MenuDay[] = menuDaysQuery.data ?? [];
  const menuDayMeals = menuDayMealsQuery.data ?? [];

  const handleSelectionChange = (menuDayId: number, value: DaySelectionValue | undefined) => {
    setSelections((prev) => {
      const next = { ...prev };
      if (value === undefined) {
        delete next[menuDayId];
      } else {
        next[menuDayId] = value;
      }
      return next;
    });
  };

  const handleClearDaySelection = (menuDayId: number) => {
    setSelections((prev) => {
      const next = { ...prev };
      delete next[menuDayId];
      return next;
    });
  };

  const handleClearAllSelections = () => {
    try {
      localStorage.removeItem(presetDraftKey);
    } catch {
      // Ignore
    }
    setSelections({});
  };

  const handleOpenNameModal = () => {
    if (Object.keys(selections).length === 0) {
      setToast({
        isOpen: true,
        type: 'error',
        message: 'Please select at least one meal before saving the preset.',
      });
      return;
    }
    setPresetNameInput('');
    setIsNameModalOpen(true);
  };

  const handleCreatePreset = async () => {
    const trimmedName = presetNameInput.trim();
    if (!userId || !menuId || !trimmedName) {
      return;
    }

    setIsSaving(true);
    try {
      const formattedItems = Object.entries(selections).map(([mDayId, dMealId]) => ({
        menuDayId: Number(mDayId),
        dayMealId: Number(dMealId),
      }));

      const createdPreset = await createPresetMutation.mutateAsync({
        name: trimmedName,
        menuId,
        userId,
        presetItems: formattedItems,
      });

      try {
        localStorage.removeItem(presetDraftKey);
      } catch {
        // Ignore
      }
      setIsNameModalOpen(false);
      navigate(`/preset-meals/${createdPreset.id}`, {
        state: {
          presetName: createdPreset.name || trimmedName,
          toastMessage: 'Preset meal created successfully',
        },
      });
    } catch (error) {
      console.error('Failed to create preset:', error);
      setIsNameModalOpen(false);
      setToast({
        isOpen: true,
        type: 'error',
        message: 'Something went wrong while creating preset meal. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const isLoading =
    menuQuery.isLoading || menuDaysQuery.isLoading || menuDayMealsQuery.isLoading;

  const passedMenuTitle = location.state?.menuTitle;
  const menuTitle = menu?.title || passedMenuTitle || (menuQuery.isLoading ? '' : 'New Preset');

  return (
    <div className="min-h-screen w-full max-w-5xl mx-auto bg-app-bg text-text-primary flex flex-col font-sans relative pb-28">
      {/* Page Header */}
      <NavBar
        title={menuTitle}
        backUrl="/preset-meals"
        actionButton={{
          label: 'Save',
          icon: <Check size={14} strokeWidth={2.5} />,
          onClick: handleOpenNameModal,
          disabled: Object.keys(selections).length === 0 || isLoading,
        }}
      />

      {/* Loading Progress Indicator */}
      {isLoading && (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 py-16">
          <div className="h-8 w-8">
            <LoadingSpinner />
          </div>
          <p className="text-sm text-text-secondary">Loading meals...</p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && menuDays.length === 0 && (
        <div className="p-8">
          <EmptyState
            title="No Meals Configured"
            description="No days or meals configured for this menu."
          />
        </div>
      )}

      {/* Reusable Meal Selection View Component */}
      {!isLoading && menuDays.length > 0 && (
        <MealSelectionView
          menuDays={menuDays}
          menuDayMeals={menuDayMeals}
          selections={selections}
          onSelectionChange={handleSelectionChange}
          onClearDaySelection={handleClearDaySelection}
          onClearAllSelections={handleClearAllSelections}
          currentDayIndex={currentDayIndex}
          onDayIndexChange={setCurrentDayIndex}
          showPresetButton={false}
          showOtherOptions={false}
          mode="select"
          dimDisabledMeals={false}
          onToast={(type, message) => setToast({ isOpen: true, type, message })}
        />
      )}

      {/* Modal: New preset menu */}
      <Modal
        isOpen={isNameModalOpen}
        onClose={() => setIsNameModalOpen(false)}
        variant="bottom"
        showCloseButton={true}
      >
        <div className="p-4 pt-2 flex flex-col text-text-primary font-sans w-full gap-4">
          <h2 className="text-base font-bold text-text-primary text-left">New preset menu</h2>

          <InputField
            value={presetNameInput}
            onChange={(e) => setPresetNameInput(e.target.value)}
            placeholder="Enter preset menu name"
            autoFocus
          />

          <Button
            variant="primary"
            className="w-full"
            disabled={!presetNameInput.trim() || isSaving}
            pending={isSaving}
            icon={<Check size={18} />}
            label="Create preset menu"
            onClick={handleCreatePreset}
          />
        </div>
      </Modal>

      {/* Bottom Toast Banner */}
      <BottomToast
        isOpen={toast.isOpen}
        type={toast.type}
        message={toast.message}
        onClose={() => setToast((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}

export default PresetBuilder;
