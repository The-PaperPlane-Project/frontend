import React from 'react';
import {
  getSeatNumber,
  isSeatCell,
  seatClassLabels,
  seatClassShortLabels,
} from '../../data/admin';
import type { CabinCellType, Plane } from '../../types/cabin';
import './SeatMap.css';

interface SeatMapProps {
  plane: Plane;
  bookedSeats?: string[];
  selectedSeat?: string;
  activeTool?: CabinCellType;
  editable?: boolean;
  onCellChange?: (rowIndex: number, colIndex: number) => void;
  onSeatSelect?: (seatNumber: string) => void;
}

const getCellLabel = (type: CabinCellType, seatNumber: string) => {
  if (isSeatCell(type)) {
    return {
      label: seatNumber,
      subLabel: seatClassShortLabels[type],
      title: `${seatNumber}, ${seatClassLabels[type]}`,
    };
  }

  if (type === 'toilet') {
    return {
      label: 'WC',
      subLabel: 'сервис',
      title: 'Туалет',
    };
  }

  return {
    label: '—',
    subLabel: 'пусто',
    title: 'Пустая ячейка',
  };
};

const SeatMap: React.FC<SeatMapProps> = ({
  plane,
  bookedSeats = [],
  selectedSeat,
  activeTool,
  editable = false,
  onCellChange,
  onSeatSelect,
}) => {
  const bookedSeatSet = new Set(bookedSeats);

  return (
    <div className="seat-map" aria-label={`Схема салона ${plane.name}`}>
      {plane.cabinMatrix.map((row, rowIndex) => (
        <div className="seat-map-row" key={`${plane.id}-${rowIndex}`}>
          <span className="seat-map-row-number">{rowIndex + 1}</span>
          {row.map((cell, colIndex) => {
            const seatNumber = getSeatNumber(rowIndex, colIndex);
            const isSeat = isSeatCell(cell.type);
            const isBooked = isSeat && bookedSeatSet.has(seatNumber);
            const isSelected = selectedSeat === seatNumber;
            const cellLabel = getCellLabel(cell.type, seatNumber);

            const className = [
              'seat-map-cell',
              `seat-map-cell-${cell.type}`,
              isSeat ? 'seat-map-cell-seat' : '',
              isBooked ? 'booked' : '',
              isSelected ? 'selected' : '',
              editable && activeTool === cell.type ? 'matches-active-tool' : '',
            ]
              .filter(Boolean)
              .join(' ');

            const handleClick = () => {
              if (editable) {
                onCellChange?.(rowIndex, colIndex);
                return;
              }

              if (isSeat && !isBooked) {
                onSeatSelect?.(seatNumber);
              }
            };

            return (
              <button
                type="button"
                className={className}
                key={`${plane.id}-${rowIndex}-${colIndex}`}
                title={cellLabel.title}
                aria-pressed={isSelected}
                disabled={!editable && (!isSeat || isBooked)}
                onClick={handleClick}
              >
                <span>{cellLabel.label}</span>
                <small>{isBooked ? 'занято' : cellLabel.subLabel}</small>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default SeatMap;
