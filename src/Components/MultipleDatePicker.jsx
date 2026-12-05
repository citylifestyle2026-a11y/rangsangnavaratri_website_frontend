import { useEffect, useRef, useState } from "react";
import { FaRegCalendarAlt } from "react-icons/fa";
import { DayPicker } from "react-day-picker";
import "react-day-picker/dist/style.css";
import "../assets/CSS/MultipleDatePicker.css";
import { format, isSameDay, startOfDay } from "date-fns";
const MultipleDatePicker = ({
    value = [],
    onChange,
    placeholder = "Select Allow Dates",
    // Optional native range constraint (react-day-picker Date objects).
    // Left undefined, the picker behaves exactly as before.
    minDate = null,
    maxDate = null,
    // When true, the picker cannot be opened at all (e.g. while the bounds
    // it needs haven't loaded yet).
    disabled = false,
}) => {
    const [open, setOpen] = useState(false);

    const wrapperRef = useRef(null);
    const [tempDates, setTempDates] = useState(value);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(event.target)
            ) {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () =>
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );
    }, []);

    const dateDisabledMatcher = (date) =>
        ((minDate && startOfDay(date) < startOfDay(minDate)) ||
            (maxDate && startOfDay(date) > startOfDay(maxDate))) &&
        !tempDates.some(selected => isSameDay(selected, date));

    return (
        <div
            className="multipleDatePicker"
            ref={wrapperRef}
        >
            <div
                className={`multipleDatePicker-input${disabled ? " multipleDatePicker-input--disabled" : ""}`}
                onClick={() => {
                    if (disabled || open) return;
                    setTempDates(value);
                    setOpen(true);
                }}
            >
                <input
                    type="text"
                    readOnly
                    disabled={disabled}
                    value={
                        value.length
                            ? value.map((date) => format(date, "dd/MM/yyyy")).join(", ")
                            : ""
                    }
                    placeholder={placeholder}
                />

                <FaRegCalendarAlt className="calendarIcon" />
            </div>

            {open && !disabled && (
                <div className="multipleDatePicker-popup">

                    <DayPicker
                        mode="multiple"
                        defaultMonth={value[0] || minDate || undefined}
                        selected={tempDates}
                        onSelect={(dates) => setTempDates(dates || [])}
                        showOutsideDays
                        disabled={dateDisabledMatcher}
                    />
                    <div className="multipleDatePicker-footer">
                        <button
                            type="button"
                            className="multipleDatePicker-cancel"
                            onClick={() => setOpen(false)}
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            className="multipleDatePicker-apply"
                            onClick={() => {
                                onChange(tempDates);
                                setOpen(false);
                            }}
                        >
                            Apply
                        </button>
                    </div>
                </div>
            )}

        </div>
    );
};

export default MultipleDatePicker;
