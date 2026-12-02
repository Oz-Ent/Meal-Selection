import { render, screen, fireEvent } from '@testing-library/react';
import { ButtonCluster } from './ButtonCluster';
import { Eye, Pencil, Sparkles } from 'lucide-react';

describe('ButtonCluster Component', () => {
  it('renders nothing when empty buttons list is passed', () => {
    const { container } = render(<ButtonCluster buttons={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders two buttons sharing a central border with appropriate corner radius', () => {
    const handleClick1 = jest.fn();
    const handleClick2 = jest.fn();

    render(
      <ButtonCluster
        buttons={[
          {
            key: 'btn1',
            icon: <Eye data-testid="eye-icon" />,
            'aria-label': 'View',
            onClick: handleClick1,
          },
          {
            key: 'btn2',
            icon: <Pencil data-testid="pencil-icon" />,
            'aria-label': 'Edit',
            onClick: handleClick2,
          },
        ]}
      />,
    );

    const btn1 = screen.getByRole('button', { name: 'View' });
    const btn2 = screen.getByRole('button', { name: 'Edit' });

    expect(btn1).toBeInTheDocument();
    expect(btn2).toBeInTheDocument();

    expect(btn1).toHaveClass('rounded-l-xl', 'rounded-r-none', 'border-r-0');
    expect(btn2).toHaveClass('rounded-r-xl', 'rounded-l-none');

    fireEvent.click(btn1);
    expect(handleClick1).toHaveBeenCalledTimes(1);

    fireEvent.click(btn2);
    expect(handleClick2).toHaveBeenCalledTimes(1);
  });

  it('renders three buttons with middle button having rounded-none border-r-0', () => {
    render(
      <ButtonCluster
        buttons={[
          { key: '1', label: 'First' },
          { key: '2', label: 'Middle' },
          { key: '3', label: 'Last' },
        ]}
      />,
    );

    const first = screen.getByRole('button', { name: 'First' });
    const middle = screen.getByRole('button', { name: 'Middle' });
    const last = screen.getByRole('button', { name: 'Last' });

    expect(first).toHaveClass('rounded-l-xl', 'rounded-r-none', 'border-r-0');
    expect(middle).toHaveClass('rounded-none', 'border-r-0');
    expect(last).toHaveClass('rounded-r-xl', 'rounded-l-none');
  });

  it('handles isEnabled false, disabled, and pending loading states', () => {
    render(
      <ButtonCluster
        buttons={[
          {
            key: 'disabled-btn',
            label: 'Disabled',
            isEnabled: false,
          },
          {
            key: 'loading-btn',
            label: 'Loading',
            pending: true,
          },
          {
            key: 'active-btn',
            label: 'Active',
            icon: <Sparkles />,
            isEnabled: true,
          },
        ]}
      />,
    );

    const disabledBtn = screen.getByRole('button', { name: 'Disabled' });
    const loadingBtn = screen.getByRole('button', { name: 'Loading' });
    const activeBtn = screen.getByRole('button', { name: 'Active' });

    expect(disabledBtn).toBeDisabled();
    expect(loadingBtn).toBeDisabled();
    expect(activeBtn).not.toBeDisabled();
  });
});
