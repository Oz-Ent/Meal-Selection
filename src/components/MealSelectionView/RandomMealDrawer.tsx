import Modal from '../Modal/Modal';
import SpinWheel from '../SpinWheel/SpinWheel';
import type { MenuDayMeal } from '../../api/Services/MenuServices';

export interface RandomMealDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  dayMeals: MenuDayMeal[];
  onSelectMeal: (dayMealId: number) => void;
}

export function RandomMealDrawer({
  isOpen,
  onClose,
  dayMeals,
  onSelectMeal,
}: RandomMealDrawerProps) {
  const options = dayMeals.map((item) => ({
    value: item.id,
    label: item.meal.name,
  }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      variant="bottom"
      showCloseButton={true}
    >
      <div className="p-4 flex flex-col gap-4 text-text-primary h-full font-sans">
        <h2 className="text-base font-bold text-text-primary">Random Meal</h2>
        <div className="flex flex-1 flex-col items-center py-8">
          <SpinWheel
            options={options}
            onSpinComplete={(selectedValue) => {
              onSelectMeal(Number(selectedValue));
            }}
          />
        </div>
        {options.length === 0 && (
          <div className="p-4 text-center text-text-muted">No meals available for this day.</div>
        )}
      </div>
    </Modal>
  );
}

export default RandomMealDrawer;
