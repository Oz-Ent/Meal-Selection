import { render, screen, fireEvent } from '@testing-library/react';
import { CalendarPicker } from './CalendarPicker';

describe('CalendarPicker Component', () => {
  it('renders month label, weekday headers, and day buttons', () => {
    const handleChange = jest.fn();
    render(
      <CalendarPicker
        selectedDates={[]}
        onChange={handleChange}
        initialYear={2026}
        initialMonth={9} // October 2026
      />,
    );

    expect(screen.getByText('October 2026')).toBeInTheDocument();
    expect(screen.getByText('Sun')).toBeInTheDocument();
    expect(screen.getByText('Fri')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Select 2026-10-15' })).toBeInTheDocument();
  });

  it('toggles date selection and supports filling a range between endpoints when range is at least 2 days', () => {
    const handleChange = jest.fn();
    const { rerender } = render(
      <CalendarPicker
        selectedDates={['2026-10-10', '2026-10-12']}
        onChange={handleChange}
        initialYear={2026}
        initialMonth={9}
      />,
    );

    const fillRangeBtn = screen.getByRole('button', {
      name: /Fill range \(2026-10-10 → 2026-10-12\)/i,
    });
    fireEvent.click(fillRangeBtn);

    expect(handleChange).toHaveBeenCalledWith(['2026-10-10', '2026-10-11', '2026-10-12']);

    rerender(
      <CalendarPicker
        selectedDates={['2026-10-10']}
        onChange={handleChange}
        initialYear={2026}
        initialMonth={9}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Select 2026-10-10' }));
    expect(handleChange).toHaveBeenCalledWith([]);
  });

  it('does NOT render Fill range button when range is less than 2 days', () => {
    // 2 consecutive days: diff is 1 day (< 2 days)
    render(
      <CalendarPicker
        selectedDates={['2026-10-10', '2026-10-11']}
        onChange={jest.fn()}
        initialYear={2026}
        initialMonth={9}
      />,
    );

    expect(screen.queryByRole('button', { name: /Fill range/i })).not.toBeInTheDocument();
  });

  it('navigates between previous and next months', () => {
    render(
      <CalendarPicker
        selectedDates={[]}
        onChange={jest.fn()}
        initialYear={2026}
        initialMonth={0} // January 2026
      />,
    );

    expect(screen.getByText('January 2026')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous Month' }));
    expect(screen.getByText('December 2025')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next Month' }));
    expect(screen.getByText('January 2026')).toBeInTheDocument();
  });

  it('renders within a modal with "Save" button when isOpen is true', () => {
    const handleSave = jest.fn();
    const handleClose = jest.fn();

    render(
      <CalendarPicker
        isOpen={true}
        onClose={handleClose}
        onSave={handleSave}
        saveLabel="Save"
        title="Manage Availability"
        selectedDates={['2026-10-10']}
        onChange={jest.fn()}
        initialYear={2026}
        initialMonth={9}
      />,
    );

    expect(screen.getByText('Manage Availability')).toBeInTheDocument();
    const saveBtn = screen.getByRole('button', { name: 'Save' });
    expect(saveBtn).toBeInTheDocument();
    fireEvent.click(saveBtn);
    expect(handleSave).toHaveBeenCalledTimes(1);

    const cancelBtn = screen.getByRole('button', { name: 'Cancel' });
    fireEvent.click(cancelBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});
