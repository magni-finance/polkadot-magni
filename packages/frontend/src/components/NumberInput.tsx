import React from 'react';

interface NumberInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  balance?: string;
  balanceLabel?: string;
  onMaxClick?: () => void;
  showMaxButton?: boolean;
  disabled?: boolean;
  clickableBalance?: boolean;
}

const NumberInput: React.FC<NumberInputProps> = ({
  value,
  onChange,
  placeholder = '0.0',
  className = '',
  balance,
  balanceLabel = 'Balance',
  onMaxClick,
  showMaxButton = true,
  disabled = false,
  clickableBalance = false,
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    // Allow only numbers and a single decimal point
    if (inputValue === '' || /^\d*\.?\d*$/.test(inputValue)) {
      // Prevent multiple leading zeros
      if (inputValue.length > 1 && inputValue[0] === '0' && inputValue[1] !== '.') {
        onChange(inputValue.substring(1));
      } else {
        onChange(inputValue);
      }
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {balance && (
        <div className="flex flex-row justify-between items-center w-full">
          <span className="font-inter font-normal text-sm text-white/60">{balanceLabel}</span>
          {clickableBalance && onMaxClick ? (
            <button
              className="font-inter font-normal text-sm text-white/60 hover:text-white/80 transition-colors cursor-pointer"
              onClick={onMaxClick}
              disabled={disabled}
            >
              {balance}
            </button>
          ) : (
            <span className="font-inter font-normal text-sm text-white/60">{balance}</span>
          )}
        </div>
      )}
      <div className="flex flex-row items-center gap-4 w-full">
        <input
          type="text"
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          className={`flex-1 bg-white/10 rounded-xl px-4 py-3 text-white text-lg font-inter placeholder-white/30 border border-white/20 focus:border-white/40 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        />
        {showMaxButton && onMaxClick && !clickableBalance && (
          <button
            className="px-4 py-2 bg-white/10 rounded-lg text-white text-sm font-inter hover:bg-white/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={onMaxClick}
            disabled={disabled}
          >
            MAX
          </button>
        )}
      </div>
    </div>
  );
};

export default NumberInput;
